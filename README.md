# PlaceHub: College Placement Management System

A full-stack MERN web application that manages the whole campus placement process: companies, jobs, applications, interviews, results and reports, for three roles (Admin, Placement Officer, Student).

> Final-year project. Stack: MongoDB, Express, React (Vite), Node.js.

---

## 1. Problem statement

Many colleges run placements with spreadsheets, e-mail threads and notice boards. Eligibility rules are checked by hand, students do not know where their application stands, duplicate or ineligible applications slip through, and the placement percentage is calculated at the end of the year from scattered files.

## 2. Objectives

- Give students, officers and administrators one shared system with role-based access.
- Check eligibility (CGPA, department, backlogs, deadline) automatically and explain the reason when a student does not qualify.
- Track every application through a fixed workflow with a full history.
- Schedule interviews and notify students automatically.
- Produce live placement statistics and exportable reports from real data.

## 3. Features

**Student**: register and log in, profile with academic details, skills, projects and certifications, photo and PDF resume upload, profile-completion indicator, browse companies and jobs, eligibility check with reasons, apply once per job, track applications with a timeline, interview schedule, placement results, announcements, notifications, change password.

**Placement officer**: dashboard of pending work, search and filter students, view academic details and download resumes, add and edit companies, create and manage jobs, create placement drives, review applications (under review, shortlist, reject, select), schedule and update interviews, publish results, send announcements, reports and CSV export.

**Admin**: everything above plus add, edit, delete students and placement officers, delete companies, full analytics dashboard (total, placed, unplaced, companies, jobs, applications, placement percentage; monthly, department-wise and status charts), manage any announcement.

**Cross-cutting**: global search, notification bell, pagination, search, filter and sort on every list, confirmation before delete, loading, empty and error states, responsive layout (sidebar becomes a drawer on mobile), CSV export, placement percentage calculator.

## 4. Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 18 (Vite), React Router 7, Tailwind CSS 3, Axios, React Hook Form, Recharts, React Icons, Sonner (toasts) |
| Backend | Node.js 20+, Express 4, Mongoose 8, JWT (httpOnly cookie), bcryptjs, Multer, express-validator, helmet, cors, express-rate-limit |
| Database | MongoDB (local or Atlas) |
| Testing | API smoke test (Node `fetch`), frontend tests (Vitest, Testing Library, jsdom) against the real API |
| Tools | Git and GitHub, Postman, VS Code, dotenv |
| Hosting | Vercel (frontend), Render (backend), MongoDB Atlas (database) |

## 5. System architecture

```
 Browser (React SPA)
   |  HTTPS, cookie "token" (httpOnly)            Vercel
   v
 /api/*  --- rewrite (vercel.json) --->  Express API (Render)
                                            |
                 helmet > cors > rate limit > cookie parser > query sanitiser
                                            |
              routes > protect (JWT) > authorize(role) > validate > controller
                                            |
                              services (eligibility, notifications, placement sync)
                                            |
                                  Mongoose models  ---> MongoDB Atlas
```

**Request flow for "student applies":** `POST /api/applications` > `protect` reads the JWT cookie and loads the user > `authorize("student")` > express-validator checks the body > controller loads the student and job > `checkEligibility()` > duplicate check > `Application.create` (a unique index on `job + student` is the final guard) > response.

**Key design decisions**

- Permissions are enforced on the server. The React route guards are only for user experience.
- Authentication data (`User`) is separate from academic data (`Student`), so admins and officers do not carry student fields.
- The eligibility rule lives in one function (`services/eligibility.service.js`) and is reused by the job list, job detail, apply endpoint and "eligible jobs" count.
- `Student.isPlaced` is derived from "Selected" applications by `syncPlacement()`, so deleting a job or changing a status can never leave the statistics wrong.
- Uploaded files are stored in MongoDB (`File` collection) because free hosts delete local disks on redeploy. Resumes are private; photos and logos are public.

## 6. Database schema overview

| Collection | Purpose | Key fields and relations |
|---|---|---|
| `users` | Login accounts for all roles | `name`, `email` (unique), `password` (bcrypt, hidden), `role`, `phone`, `designation`, `photo`, `isActive` |
| `students` | Academic profile | `user` (ref, unique), `rollNumber` (unique), `department`, `batch`, `cgpa`, `backlogs`, skills, projects, certifications, `resume`, `isPlaced`, `placedCompany` (ref), `placedPackage` |
| `companies` | Recruiters | `name` (unique), `industry`, `website`, `location`, HR contact, `logo` |
| `jobs` | Openings | `company` (ref), `requiredSkills`, `minCgpa`, `eligibleDepartments`, `maxBacklogs`, `packageLpa`, `deadline`, `status`, `resultsPublished` |
| `applications` | Student applies to job | `job` (ref), `student` (ref), `status`, `history[]`, `selectedAt`. **Unique index on (job, student)** |
| `interviews` | Scheduled rounds | `application`, `job`, `student` (refs), `scheduledAt`, `mode`, `location`, `round`, `status`, `result`, `feedback` |
| `placementdrives` | Campus events | `company` (ref), `date`, `venue`, `eligibleDepartments`, `status` |
| `announcements` | Notices | `title`, `message`, `audience` (All, Students, Officers), `isPinned`, `createdBy` |
| `notifications` | Per-user alerts | `user` (ref), `title`, `message`, `type`, `link`, `isRead` |
| `files` | Uploaded photo, logo, resume bytes | `kind`, `owner`, `contentType`, `data` (hidden by default) |

```
User 1---1 Student 1---* Application *---1 Job *---1 Company
                              |1
                              *
                          Interview            PlacementDrive *---1 Company
```

Indexes include: unique `email`, `rollNumber`, company `name`; compound unique `(job, student)`; `status`, `department`, `batch`, `isPlaced`, `scheduledAt`; `(user, isRead, createdAt)` for notifications.

## 7. Project structure

```
college-placement-management/
├── client/                    React app (Vite)
│   └── src/
│       ├── components/        ui kit, shell (search, bell, profile menu), charts
│       ├── context/           AuthContext
│       ├── hooks/             useFetch, useListParams, useDebounce
│       ├── layouts/           PublicLayout, DashboardLayout, navConfig
│       ├── pages/             auth, admin, officer, student, manage (shared pages)
│       ├── services/api.js    Axios instance
│       ├── test/              Vitest tests
│       └── utils/
├── server/
│   ├── config/  controllers/  middleware/  models/  routes/  services/  utils/
│   ├── seed/seed.js           admin + demo data
│   ├── tests/smoke.js         API smoke test
│   ├── app.js  server.js
├── docs/                      DEPLOYMENT.md, GITHUB_UPLOAD.md, VIVA_QA.md, screenshots/
├── render.yaml                Render blueprint
└── README.md
```

## 8. Installation

**Prerequisites:** Node.js 20 or newer, Git, and MongoDB (local install **or** a free MongoDB Atlas cluster).

```bash
git clone https://github.com/<your-username>/college-placement-management.git
cd college-placement-management
npm run install:all          # installs root, server and client dependencies
```

## 9. Environment variables

Copy the example files and edit them. **Never commit the real `.env` files.**

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

**server/.env**

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | yes | MongoDB connection string (local or Atlas) |
| `JWT_SECRET` | yes | Long random string used to sign login tokens |
| `JWT_EXPIRES_IN` | no | Token lifetime, default `7d` |
| `CLIENT_URL` | yes | Frontend origin(s) allowed by CORS, e.g. `http://localhost:5173` |
| `PORT` | no | Default `5000` |
| `NODE_ENV` | no | `development` or `production` |
| `TRUST_PROXY` | prod | Number of proxies in front of the API (`1` Render, `2` Vercel then Render) |
| `COOKIE_SAMESITE` | no | Leave unset (`lax`). Set `none` only for direct cross-site API calls |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | seed | First admin account created by `npm run seed` |

Generate a secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

**client/.env**

| Variable | Description |
|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` locally, `/api` on Vercel |
| `VITE_SHOW_DEMO` | `true` shows demo login buttons, set `false` in production |
| `VITE_CONTACT_EMAIL`, `VITE_CONTACT_PHONE`, `VITE_CONTACT_ADDRESS` | Shown on the Contact page |

## 10. How to run

```bash
npm run seed:demo      # admin + demo officer, 8 students, companies, jobs, applications
npm run dev            # starts API on :5000 and the app on http://localhost:5173
```

Other commands: `npm run seed` (admin only), `npm run seed:reset` (**wipes the database**, then re-seeds demo data; refuses to run when `NODE_ENV=production`).

## 11. Demo credentials

Created by `npm run seed:demo` (the admin comes from your `.env`):

| Role | Email | Password |
|---|---|---|
| Admin | `admin@college.edu` | `ChangeMe@123` |
| Placement officer | `officer@college.edu` | `Officer@123` |
| Student | `student@college.edu` | `Student@123` |

Other demo students (`diya@`, `rohan@`, `sneha@`, `karthik@`, `ananya@`, `vikram@`, `meera@college.edu`) share the password `Student@123`. **Change all passwords before any real use.**

## 12. API documentation

Base URL: `/api`. Responses use `{ success, data, message }`; lists add `pagination: { page, limit, total, pages }`. Errors use `{ success: false, message, errors[] }`. List endpoints accept `page`, `limit` (max 100), `search`, `sort=field:asc|desc` plus the filters shown. Authentication is the httpOnly `token` cookie set by `POST /auth/login`. In Postman, log in once and Postman's cookie jar sends the cookie on later requests automatically.

**Auth**

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | public | Student registration (role is always `student`) |
| POST | `/auth/login` | public | Log in, sets cookie |
| POST | `/auth/logout` | any | Clear cookie |
| GET | `/auth/me` | any | Current user (and student profile) |
| PUT | `/auth/change-password` | any | `{ currentPassword, newPassword }` |
| PUT | `/auth/profile` | any | Update name, phone, designation |
| POST | `/auth/photo` | any | Upload profile photo (`photo`, JPG/PNG/WebP, 2 MB) |

**Students**

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/students` | admin, officer | List. Filters: `department`, `batch`, `placed`, `minCgpa`, `search` |
| POST | `/students` | admin | Create student with login |
| GET | `/students/me`, PUT `/students/me` | student | Own profile |
| POST / DELETE | `/students/me/resume` | student | Upload (`resume`, PDF, 4 MB) or remove resume |
| GET | `/students/:id` | owner, admin, officer | Student details |
| PUT | `/students/:id` | admin, owner | Update (owners cannot change roll number or email) |
| DELETE | `/students/:id` | admin | Delete student and related data |
| GET | `/students/:id/resume` | owner, admin, officer | Download resume |

**Placement officers**: `GET/POST /officers`, `GET/PUT/DELETE /officers/:id` (admin only).

**Companies**

| Method | Endpoint | Access |
|---|---|---|
| GET | `/companies`, `/companies/:id` | all roles |
| POST, PUT | `/companies`, `/companies/:id` (multipart, optional `logo`) | admin, officer |
| DELETE | `/companies/:id` | admin (blocked while the company has jobs or drives) |

**Jobs**

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/jobs` | all | Filters: `search`, `company`, `status`, `employmentType`, `department`, `minPackage`, `openOnly`, `eligibleOnly` (students). Students also get `eligibility` and `applicationStatus` per job |
| GET | `/jobs/:id` | all | Job detail |
| POST, PUT, DELETE | `/jobs`, `/jobs/:id` | admin, officer | Delete also removes the job's applications and interviews |
| GET | `/jobs/:id/eligibility` | student | `{ eligible, reasons[] }` |
| POST | `/jobs/:id/publish-results` | admin, officer | Publish selected students |

**Applications**

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/applications` | student | `{ job }`. Checks eligibility, blocks duplicates |
| GET | `/applications` | admin, officer | Filters: `status`, `job`, `company`, `department`, `search` |
| GET | `/applications/my-applications` | student | Own applications |
| GET | `/applications/:id` | owner, admin, officer | With history |
| PUT | `/applications/:id/status` | admin, officer | `{ status, note }` where status is Under Review, Shortlisted, Selected or Rejected |
| GET | `/results` | all | Published placement results |

**Interviews**: `POST /interviews`, `GET /interviews`, `PUT/DELETE /interviews/:id` (admin, officer); `GET /interviews/my` (student). Scheduling moves the application to *Interview Scheduled*.

**Placement drives**: `GET /drives`, `GET /drives/:id` (all); `POST`, `PUT /drives/:id`, `DELETE /drives/:id` (admin, officer).

**Announcements**: `GET /announcements` (filtered by audience); `POST`, `PUT /:id`, `DELETE /:id` (admin; officers only their own).

**Notifications**: `GET /notifications`, `PUT /notifications/read-all`, `PUT /notifications/:id/read`, `DELETE /notifications/:id` (own only).

**Dashboards and reports**: `GET /dashboard/admin|officer|student` (matching role); `GET /reports/summary`, `/reports/students/export`, `/reports/placements/export` (CSV) for admin and officer.

**Misc**: `GET /search?q=`, `GET /meta` (public, dropdown values), `GET /health`, `GET /files/:id` (public photos and logos only).

## 13. Security

- Passwords hashed with bcrypt (cost 12), never returned by the API.
- JWT in an httpOnly, `Secure`, `SameSite=Lax` cookie, so scripts cannot read it and other sites cannot make it travel.
- Registration cannot create admins or officers; the admin is created by the seed script.
- Role checks run on the server for every route; students can only access their own records and resume.
- Input validated with express-validator and Mongoose; query parameters containing objects are rejected (NoSQL injection); search text is regex-escaped.
- Uploads: type allow-list, size limits, random storage, and the file's real header (magic bytes) is checked, not just its extension.
- helmet headers, strict CORS, rate limiting (stricter on login and register), generic login error message, production errors never include stack traces, CSV export guards against spreadsheet formula injection.

## 14. Testing

```bash
# terminal 1 (database running, demo data loaded)
npm run seed:reset && npm run dev
# terminal 2
npm run test:server      # 99 API checks: auth, roles, CRUD, eligibility, workflow, uploads, hardening
npm run test:client      # 46 UI tests: every page for every role rendered against the real API
npm run lint --prefix client
```

The checks cover: registration, login for all roles, invalid login, protected routes, unauthorized access, student, company and job CRUD, application submission, duplicate prevention, eligibility, status updates, interview scheduling, dashboard analytics, and file uploads.

## 15. Deployment

Vercel (frontend), Render (backend) and MongoDB Atlas (database). Step by step: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). GitHub upload steps: [docs/GITHUB_UPLOAD.md](docs/GITHUB_UPLOAD.md).

## 16. Screenshots

Add your own screenshots to `docs/screenshots/` and link them here before submitting.

| Page | Screenshot |
|---|---|
| Landing page | `docs/screenshots/landing.png` |
| Login | `docs/screenshots/login.png` |
| Admin dashboard | `docs/screenshots/admin-dashboard.png` |
| Student dashboard | `docs/screenshots/student-dashboard.png` |
| Jobs and eligibility | `docs/screenshots/jobs.png` |
| Application review | `docs/screenshots/review.png` |
| Reports | `docs/screenshots/reports.png` |

Markdown to use: `![Admin dashboard](docs/screenshots/admin-dashboard.png)`

## 17. Future enhancements

- Email and SMS notifications, and calendar invites (`.ics`) for interviews.
- Bulk student import from CSV and bulk status updates.
- Company login portal so recruiters can post jobs and see applicants.
- Resume parsing and skill-based job recommendations.
- Password reset by email, two-factor login, and a refresh-token flow.
- Move files to object storage (S3 or Cloudinary) and add a CSRF token for cross-site deployments.
- Dark mode, internationalisation, and PDF report generation.
- Audit log of admin actions.

## 18. Author

[Mohammed Ameen Aftab], [BCA], [Presidency College], [2024-2027]
Email: [mdameenaftab2006@gmail.com] | GitHub: [github.com/MohammedAmeenAftab] | LinkedIn: [linkedin.com/in/mdameenaftab/]

