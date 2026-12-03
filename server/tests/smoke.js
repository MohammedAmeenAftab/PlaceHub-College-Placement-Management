// End-to-end API smoke test. Needs a running server + seeded demo data:
//   npm run seed:reset && npm run dev   (terminal 1)
//   npm run test:smoke                  (terminal 2)
const BASE = process.env.API_URL || "http://localhost:5000/api";
let passed = 0, failed = 0;

const actor = () => {
  let cookie = "";
  return async (method, path, body, raw) => {
    const headers = { cookie };
    let payload;
    if (body instanceof FormData) payload = body;
    else if (body) { headers["Content-Type"] = "application/json"; payload = JSON.stringify(body); }
    const res = await fetch(BASE + path, { method, headers, body: payload });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    if (raw) return { status: res.status, text: await res.text(), headers: res.headers };
    let json = {};
    try { json = await res.json(); } catch {}
    return { status: res.status, ...json };
  };
};

const check = (name, cond, extra = "") => {
  if (cond) { passed++; console.log(`  PASS  ${name}`); }
  else { failed++; console.log(`  FAIL  ${name} ${extra}`); }
};

const run = async () => {
  const anon = actor(), admin = actor(), officer = actor(), student = actor(), fresh = actor();
  const stamp = Date.now();

  console.log("\nAuthentication");
  check("health check", (await anon("GET", "/health")).status === 200);
  check("invalid login rejected (401)", (await anon("POST", "/auth/login", { email: "admin@college.edu", password: "wrong" })).status === 401);
  check("login validation (400)", (await anon("POST", "/auth/login", { email: "bad" })).status === 400);
  check("admin login", (await admin("POST", "/auth/login", { email: "admin@college.edu", password: "ChangeMe@123" })).status === 200);
  check("officer login", (await officer("POST", "/auth/login", { email: "officer@college.edu", password: "Officer@123" })).status === 200);
  const sLogin = await student("POST", "/auth/login", { email: "student@college.edu", password: "Student@123" });
  check("student login", sLogin.status === 200 && sLogin.data.student.rollNumber === "21CS001");
  check("password never returned", !JSON.stringify(sLogin).includes("password"));

  console.log("\nRegistration");
  const reg = await fresh("POST", "/auth/register", { name: "Test User", email: `t${stamp}@x.com`, password: "Passw0rd1", rollNumber: `T${stamp}`, department: "CSE", batch: 2025, cgpa: 8, role: "admin" });
  check("student registers", reg.status === 201);
  check("role forced to student (cannot self-register as admin)", reg.data?.user?.role === "student");
  check("duplicate email rejected (409)", (await anon("POST", "/auth/register", { name: "Dup", email: `t${stamp}@x.com`, password: "Passw0rd1", rollNumber: "ZZ1", department: "CSE", batch: 2025 })).status === 409);
  check("weak password rejected (400)", (await anon("POST", "/auth/register", { name: "W", email: "w@x.com", password: "abc", rollNumber: "ZZ2", department: "CSE", batch: 2025 })).status === 400);

  console.log("\nProtected routes & authorization");
  check("no cookie -> 401", (await anon("GET", "/students")).status === 401);
  check("student cannot list students (403)", (await student("GET", "/students")).status === 403);
  check("student cannot open admin dashboard (403)", (await student("GET", "/dashboard/admin")).status === 403);
  check("officer cannot manage officers (403)", (await officer("GET", "/officers")).status === 403);
  check("officer cannot delete company (403)", (await officer("DELETE", "/companies/000000000000000000000000")).status === 403);
  check("student cannot create job (403)", (await student("POST", "/jobs", {})).status === 403);

  console.log("\nInjection & hardening");
  check("operator injection in query rejected (400)", (await admin("GET", "/students?department[$ne]=x")).status === 400);
  check("repeated query params rejected (400)", (await admin("GET", "/jobs?company=a&company=b")).status === 400);
  check("object in login body rejected (400)", (await anon("POST", "/auth/login", { email: { $gt: "" }, password: "x" })).status === 400);

  console.log("\nStudent CRUD (admin)");
  const list = await admin("GET", "/students?limit=3&sort=cgpa:desc");
  check("list with pagination", list.status === 200 && list.data.length === 3 && list.pagination.total >= 8);
  check("search by name", (await admin("GET", "/students?search=diya")).data.length === 1);
  check("filter by department", (await officer("GET", "/students?department=ECE")).data.every((s) => s.department === "ECE"));
  const created = await admin("POST", "/students", { name: "New Student", email: `n${stamp}@x.com`, password: "Passw0rd1", rollNumber: `N${stamp}`, department: "IT", batch: 2025, cgpa: 7.5 });
  check("create student", created.status === 201);
  const sid = created.data?._id;
  check("update student", (await admin("PUT", `/students/${sid}`, { cgpa: 8.2, skills: "React, Node" })).data?.cgpa === 8.2);
  check("get student", (await admin("GET", `/students/${sid}`)).data?.skills?.length === 2);
  const other = (await admin("GET", "/students?search=diya")).data[0];
  check("student cannot read another student (403)", (await student("GET", `/students/${other._id}`)).status === 403);
  check("student cannot edit another student (403)", (await student("PUT", `/students/${other._id}`, { cgpa: 10 })).status === 403);
  check("student updates own profile", (await student("PUT", "/students/me", { address: "Chennai", skills: ["React", "Node.js"], projects: [{ title: "Portfolio" }] })).data?.projects?.length === 1);
  check("delete student", (await admin("DELETE", `/students/${sid}`)).status === 200);
  check("deleted student gone (404)", (await admin("GET", `/students/${sid}`)).status === 404);

  console.log("\nOfficers (admin)");
  const off = await admin("POST", "/officers", { name: "Temp Officer", email: `o${stamp}@x.com`, password: "Passw0rd1" });
  check("create officer", off.status === 201);
  check("update officer", (await admin("PUT", `/officers/${off.data._id}`, { designation: "Coordinator" })).data?.designation === "Coordinator");
  check("delete officer", (await admin("DELETE", `/officers/${off.data._id}`)).status === 200);

  console.log("\nCompany CRUD");
  const co = await officer("POST", "/companies", { name: `Acme ${stamp}`, industry: "Testing", website: "https://acme.example.com", hrEmail: "hr@acme.example.com" });
  check("officer creates company", co.status === 201);
  check("invalid website rejected", (await officer("POST", "/companies", { name: "Bad", website: "nope" })).status === 400);
  check("duplicate company name (409)", (await officer("POST", "/companies", { name: `Acme ${stamp}` })).status === 409);
  check("update company", (await officer("PUT", `/companies/${co.data._id}`, { location: "Mumbai" })).data?.location === "Mumbai");
  check("student can view companies", (await student("GET", "/companies")).status === 200);

  // tiny valid PNG for upload tests
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==", "base64");
  const fd = new FormData(); fd.append("logo", new Blob([png], { type: "image/png" }), "logo.png");
  check("logo upload", (await officer("PUT", `/companies/${co.data._id}`, fd)).data?.logo?.startsWith("/api/files/"));
  const fakeLogo = new FormData(); fakeLogo.append("logo", new Blob(["not an image"], { type: "image/png" }), "evil.png");
  check("fake image rejected (content check)", (await officer("PUT", `/companies/${co.data._id}`, fakeLogo)).status === 400);

  console.log("\nJob CRUD & eligibility");
  const deadline = new Date(Date.now() + 7 * 864e5).toISOString();
  const job = await officer("POST", "/jobs", { title: "QA Engineer", company: co.data._id, description: "Test things", location: "Remote", packageLpa: 8, minCgpa: 8.5, maxBacklogs: 0, eligibleDepartments: ["CSE"], deadline });
  check("create job", job.status === 201);
  check("job validation (400)", (await officer("POST", "/jobs", { title: "x" })).status === 400);
  const jid = job.data?._id;
  check("update job", (await officer("PUT", `/jobs/${jid}`, { packageLpa: 9 })).data?.packageLpa === 9);
  check("search jobs", (await student("GET", "/jobs?search=QA")).data.some((j) => j._id === jid));
  const elig = await student("GET", `/jobs/${jid}/eligibility`);
  check("eligible student passes check (CSE, 8.9 CGPA)", elig.data?.eligible === true);
  const low = actor(); await low("POST", "/auth/login", { email: "karthik@college.edu", password: "Student@123" });
  const lowElig = await low("GET", `/jobs/${jid}/eligibility`);
  check("ineligible student gets clear reasons", lowElig.data?.eligible === false && lowElig.data.reasons.length >= 2, JSON.stringify(lowElig.data));
  const lowApply = await low("POST", "/applications", { job: jid });
  check("ineligible apply blocked (400)", lowApply.status === 400 && /Not eligible/.test(lowApply.message));

  console.log("\nApplications");
  const ap = await student("POST", "/applications", { job: jid });
  check("eligible student applies", ap.status === 201);
  check("duplicate application blocked (409)", (await student("POST", "/applications", { job: jid })).status === 409);
  check("student sees own applications", (await student("GET", "/applications/my-applications")).data.some((a) => a.job._id === jid));
  check("student cannot list all applications (403)", (await student("GET", "/applications")).status === 403);
  const aid = ap.data._id;
  check("officer lists applications", (await officer("GET", `/applications?job=${jid}`)).data.length === 1);
  check("cannot set 'Interview Scheduled' directly (400)", (await officer("PUT", `/applications/${aid}/status`, { status: "Interview Scheduled" })).status === 400);
  check("under review", (await officer("PUT", `/applications/${aid}/status`, { status: "Under Review" })).status === 200);
  check("shortlist", (await officer("PUT", `/applications/${aid}/status`, { status: "Shortlisted", note: "Strong profile" })).status === 200);

  console.log("\nInterviews");
  check("past interview rejected (400)", (await officer("POST", "/interviews", { application: aid, scheduledAt: new Date(Date.now() - 864e5).toISOString() })).status === 400);
  const iv = await officer("POST", "/interviews", { application: aid, scheduledAt: new Date(Date.now() + 2 * 864e5).toISOString(), mode: "Online", location: "https://meet.example.com/x", round: "Technical" });
  check("schedule interview", iv.status === 201);
  check("application moved to Interview Scheduled", (await student("GET", `/applications/${aid}`)).data?.status === "Interview Scheduled");
  check("student sees interview", (await student("GET", "/interviews/my")).data.some((i) => i._id === iv.data._id));
  check("update interview result", (await officer("PUT", `/interviews/${iv.data._id}`, { status: "Completed", result: "Passed" })).data?.result === "Passed");

  console.log("\nSelection & placement stats");
  const before = (await admin("GET", "/dashboard/admin")).data.stats.placedStudents;
  check("select student", (await officer("PUT", `/applications/${aid}/status`, { status: "Selected" })).status === 200);
  const after = await admin("GET", "/dashboard/admin");
  check("placed count increased", after.data.stats.placedStudents === before + 1);
  check("history is kept", (await student("GET", `/applications/${aid}`)).data.history.length >= 5);
  check("results hidden until published", !(await student("GET", "/results?limit=100")).data.some((r) => r.job._id === jid));
  check("publish results", (await officer("POST", `/jobs/${jid}/publish-results`)).status === 200);
  check("results visible after publish", (await student("GET", "/results?limit=100")).data.some((r) => r.job._id === jid));
  check("student got notifications", (await student("GET", "/notifications")).unreadCount > 0);

  console.log("\nDashboards, drives, announcements, reports");
  const stats = after.data.stats;
  check("admin stats from DB", stats.totalStudents >= 8 && stats.totalCompanies >= 4 && typeof stats.placementPercentage === "number");
  check("admin charts present", after.data.charts.monthlyPlacements.length === 12 && after.data.charts.statusDistribution.length === 6);
  check("officer dashboard", (await officer("GET", "/dashboard/officer")).data?.stats?.pendingReviews !== undefined);
  const sd = await student("GET", "/dashboard/student");
  check("student dashboard", sd.status === 200 && sd.data.profileCompletion > 0);
  const drive = await officer("POST", "/drives", { title: "Test Drive", company: co.data._id, date: new Date(Date.now() + 5 * 864e5).toISOString(), eligibleDepartments: ["CSE"] });
  check("create drive", drive.status === 201);
  check("student views drives", (await student("GET", "/drives")).data.length >= 1);
  check("delete drive", (await officer("DELETE", `/drives/${drive.data._id}`)).status === 200);
  const an = await officer("POST", "/announcements", { title: "Test notice", message: "Hello students", audience: "Students" });
  check("create announcement", an.status === 201);
  check("admin can edit officer's announcement", (await admin("PUT", `/announcements/${an.data._id}`, { isPinned: true })).status === 200);
  check("student sees announcement", (await student("GET", "/announcements")).data.some((a) => a._id === an.data._id));
  check("student cannot post announcement (403)", (await student("POST", "/announcements", { title: "x", message: "y" })).status === 403);
  check("officer deletes own announcement", (await officer("DELETE", `/announcements/${an.data._id}`)).status === 200);
  const csv = await admin("GET", "/reports/students/export", null, true);
  check("students CSV export", csv.status === 200 && csv.text.includes("Roll Number") && csv.headers.get("content-type").includes("text/csv"));
  check("placements CSV export", (await officer("GET", "/reports/placements/export", null, true)).status === 200);
  check("report summary", (await admin("GET", "/reports/summary")).data?.departments?.length > 0);
  check("global search", (await officer("GET", "/search?q=Acme")).data.companies.length >= 1);

  console.log("\nFile uploads");
  const photo = new FormData(); photo.append("photo", new Blob([png], { type: "image/png" }), "me.png");
  check("profile photo upload", (await student("POST", "/auth/photo", photo)).data?.user?.photo?.startsWith("/api/files/"));
  const pdf = new FormData(); pdf.append("resume", new Blob(["%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF"], { type: "application/pdf" }), "cv.pdf");
  check("resume upload", (await student("POST", "/students/me/resume", pdf)).data?.resume?.originalName === "cv.pdf");
  const mine = (await student("GET", "/students/me")).data;
  const dl = await student("GET", `/students/${mine._id}/resume`, null, true);
  check("student downloads own resume", dl.status === 200 && dl.text.startsWith("%PDF"));
  check("officer downloads resume", (await officer("GET", `/students/${mine._id}/resume`, null, true)).status === 200);
  check("other student blocked from resume (403)", (await low("GET", `/students/${mine._id}/resume`, null, true)).status === 403);
  const logoPath = (await officer("GET", `/companies?search=Acme%20${stamp}`)).data[0]?.logo || "";
  const pubLogo = await anon("GET", logoPath.replace("/api", ""), null, true);
  check("logo is publicly viewable and served as an image", pubLogo.status === 200 && pubLogo.headers.get("content-type") === "image/png");
  const resumeId = (await student("GET", "/students/me")).data.resume.file;
  check("resume is NOT served by the public file route", (await anon("GET", `/files/${resumeId}`, null, true)).status === 404);
  check("random file id returns 404", (await anon("GET", "/files/000000000000000000000000", null, true)).status === 404);
  const badPdf = new FormData(); badPdf.append("resume", new Blob(["<script>alert(1)</script>"], { type: "application/pdf" }), "x.pdf");
  check("fake PDF rejected", (await student("POST", "/students/me/resume", badPdf)).status === 400);
  const txt = new FormData(); txt.append("resume", new Blob(["hello"], { type: "text/plain" }), "x.txt");
  check("wrong file type rejected", (await student("POST", "/students/me/resume", txt)).status === 400);

  console.log("\nPassword & logout");
  check("wrong current password (400)", (await fresh("PUT", "/auth/change-password", { currentPassword: "nope", newPassword: "Newpass123" })).status === 400);
  check("change password", (await fresh("PUT", "/auth/change-password", { currentPassword: "Passw0rd1", newPassword: "Newpass123" })).status === 200);
  check("login with new password", (await anon("POST", "/auth/login", { email: `t${stamp}@x.com`, password: "Newpass123" })).status === 200);
  await fresh("POST", "/auth/logout");
  check("job delete cascades + keeps stats right", (await officer("DELETE", `/jobs/${jid}`)).status === 200 && (await admin("GET", "/dashboard/admin")).data.stats.placedStudents === before);
  check("company delete (admin)", (await admin("DELETE", `/companies/${co.data._id}`)).status === 200);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
};

run().catch((e) => { console.error("Smoke test crashed:", e); process.exit(1); });
