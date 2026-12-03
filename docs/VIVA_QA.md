# Viva questions and answers

Answers are written for *this* project. File names are given so you can open the code while answering. Know the weak points too (marked **Limitation**): examiners respect honest answers.

---

## A. Project and design

**1. What problem does your project solve?**
Placement offices coordinate companies, eligibility, applications and interviews using spreadsheets and messages. PlaceHub puts this in one system: officers post jobs, the system checks eligibility automatically, students apply and track progress, and administrators see live statistics.

**2. Who are the users and what can each do?**
Admin (full control, manages students and officers, analytics), Placement Officer (companies, jobs, drives, applications, interviews, results, announcements, reports) and Student (profile, resume, eligible jobs, apply, track, interviews, results). Every route has an explicit role list, see `routes/*.js`.

**3. Why the MERN stack?**
One language (JavaScript) for browser, server and database queries, JSON end to end, a large ecosystem, and MongoDB's flexible documents fit nested data like projects, certifications and application history.

**4. Why MongoDB and not MySQL?**
Applications carry an embedded history array, students have lists (skills, projects) and the schema changed while I built it. Documents handle that naturally. **Limitation:** the data is quite relational, so SQL with joins and transactions would also be a good fit. I used references (`ObjectId`) and `populate()` where relationships matter.

**5. Draw your architecture.**
React SPA, Axios, Express API (middleware, routes, controllers, services), Mongoose models, MongoDB. In production Vercel serves the SPA and forwards `/api` to Render. See README section 5.

**6. Why separate `User` and `Student` collections?**
Authentication data (email, password, role) is common to all three roles. Academic data (roll number, CGPA, backlogs, skills) only applies to students. Separating them keeps admin and officer records clean and means login code never touches student fields.

## B. Authentication and security

**7. How does login work?**
`POST /auth/login` validates input, finds the user with the password field explicitly selected, compares with `bcrypt.compare`, then signs a JWT containing the user id and sends it in an httpOnly cookie. `protect` middleware verifies the token on every request and reloads the user, so a deactivated account stops working immediately.

**8. Why bcrypt?**
It is a deliberately slow, salted hash, so stolen hashes are hard to crack. I use cost factor 12. Passwords are never stored or returned in plain text (`select: false` plus a `toJSON` transform).

**9. Why a cookie instead of localStorage for the JWT?**
An `httpOnly` cookie cannot be read by JavaScript, so an XSS bug cannot steal the token. localStorage can be read by any script on the page. I also set `Secure` in production.

**10. What about CSRF, since cookies are sent automatically?**
The cookie is `SameSite=Lax`, so browsers do not attach it to cross-site POST requests. CORS only allows my frontend origin, and I removed the URL-encoded form parser. **Limitation:** if someone deploys with `SameSite=None` (frontend and API on different sites) they need a CSRF token; I documented that.

**11. How do you prevent a student from registering as admin?**
The register controller ignores any `role` in the request and always creates `role: "student"`. Admin accounts come from the seed script, which reads credentials from environment variables. My smoke test sends `role: "admin"` and checks that the result is still `student`.

**12. How is role-based access control implemented?**
`protect` identifies the user, then `authorize("admin","officer")` checks `req.user.role`. Ownership rules (a student can only read their own record or resume) are checked inside controllers. This runs on the server, the React route guards are only for user experience.

**13. How do you stop one student reading another student's data?**
`GET /students/:id` compares the record's user id with `req.user._id` and returns 403 for students who do not own it. The same check protects resume download and application details. These cases are in the test suite.

**14. What is NoSQL injection and how did you defend against it?**
Sending `{"email": {"$gt": ""}}` or `?department[$ne]=x` could turn a value into a query operator. I validate body fields with express-validator (an object fails `isEmail`), and a middleware in `app.js` rejects any query parameter that is not a plain string. Search text is regex-escaped so users cannot inject regex patterns.

**15. How do you secure file uploads?**
Multer allow-lists MIME type and extension, caps size (2 MB images, 4 MB PDFs), and `middleware/upload.js` checks the file's real header bytes (`%PDF`, JPEG, PNG and WebP signatures), so a renamed script is rejected. Files get database ids, never the user's file name. SVG is not allowed because it can carry scripts. Resumes are only served through an authorised endpoint.

**16. What other protections are there?**
helmet security headers, strict CORS, rate limiting (stricter on login and register), a generic "invalid email or password" message so emails cannot be enumerated, no stack traces in production responses, and CSV export prefixes cells that start with `=`, `+`, `-` or `@` to stop spreadsheet formula injection.

**17. Where is validation done?**
Three layers: the browser (React Hook Form, quick feedback), the API (express-validator, the real gatekeeper) and the database (Mongoose required, enum, min and max, unique). The frontend can be bypassed, so the backend rules are what matter.

## C. Core logic

**18. How does the eligibility check work?**
`services/eligibility.service.js` returns `{ eligible, reasons[] }`. A student is ineligible if the job is closed, the deadline has passed, `cgpa < minCgpa`, the department is not listed (an empty list means all departments), or `backlogs > maxBacklogs`. Each failure adds a clear sentence, which the UI shows. The same function is used for job lists, job detail, the apply endpoint and the "eligible jobs" count, so the rule cannot drift.

**19. How do you prevent duplicate applications?**
Two ways: the controller checks first and returns a friendly 409, and the `applications` collection has a **unique compound index on (job, student)**, so even two simultaneous requests cannot create two records. The controller also catches the duplicate-key error (code 11000).

**20. Explain the application workflow.**
Applied, then Under Review, then Shortlisted, then Interview Scheduled, then Selected or Rejected. "Interview Scheduled" is only set by scheduling an interview (so there is always an interview record). Every change appends `{status, note, changedBy, changedAt}` to `history`, and the student is notified.

**21. How do "Selected" students appear in the statistics?**
`syncPlacement(studentId)` looks for a Selected application and sets `isPlaced`, `placedCompany` and `placedPackage` on the student, or clears them. It runs after each status change and after a job is deleted. Dashboards just count `isPlaced`, so numbers are always consistent.

**22. How are dashboard numbers calculated?**
With MongoDB aggregation, never hard-coded: `countDocuments` for totals, `$group` on `department` with `$cond` for placed versus unplaced per department, `$group` on `$year` and `$month` of `selectedAt` for the monthly chart, and `$group` on `status` for the pie chart. Placement percentage is placed divided by total.

**23. How does the notification system work?**
`notification.service.js` inserts documents in the `notifications` collection (status changes, interviews, new eligible jobs, announcements, results). The bell in the top bar polls `GET /notifications` every minute and shows the unread count. Failures in notifications are caught so they never break the main action. **Limitation:** polling, not real-time; WebSockets or SSE would be the upgrade.

**24. How does pagination, search and sorting work?**
`utils/pagination.js` reads `page`, `limit` (max 100) and `sort=field:asc|desc` (field must be in an allow-list so users cannot sort by internal fields) and uses `skip` and `limit`. Responses include `{page, limit, total, pages}`. The frontend hook `useListParams` debounces search by 400 ms.

**25. Why do you use `populate`, and what is its cost?**
It replaces ObjectId references with documents (for example application to student to user). It makes extra queries; I limit the fields with `select` and paginate. For heavy reports I use aggregation instead.

**26. Why no database transactions?**
A local standalone MongoDB cannot do multi-document transactions (they need a replica set). Where two documents must be created together (user and student) I use a compensating action: if the second insert fails, the first is deleted. **Limitation:** with Atlas (a replica set) I could use real transactions.

## D. Frontend

**27. How does the frontend protect pages?**
`ProtectedRoute` checks `AuthContext`. No user means redirect to login; wrong role means redirect to that user's own dashboard. After a reload `AuthContext` calls `/auth/me` to restore the session from the cookie.

**28. Why Context API and not Redux?**
Global state is small (the logged-in user). Everything else is server data loaded per page by the `useFetch` hook, so Redux would add complexity without benefit.

**29. How do you avoid duplicate code across three roles?**
Shared pages (jobs, companies, drives, announcements, results, interviews) read the role from context and show or hide actions. Navigation is data (`navConfig.js`). Reusable components: `DataTable`, `Pagination`, `Modal`, `ConfirmDialog`, `StatCard`, `Field`.

**30. How is the UI responsive?**
Tailwind breakpoints: the sidebar is fixed on large screens and becomes a slide-in drawer on small ones, grids collapse to one column, tables scroll horizontally, modals become bottom sheets on phones.

**31. How do you handle loading and errors in the UI?**
`useFetch` returns `loading` and `error`. Pages show skeleton rows or a spinner, an `ErrorState` with a retry button, or an `EmptyState` with a helpful action. Action errors appear as toast messages that show the API's message.

## E. Testing and quality

**32. How did you test the application?**
`server/tests/smoke.js` runs 99 checks against a live API and database: all three logins, invalid login, protected routes, role denial, CRUD, eligibility, duplicate prevention, the whole status workflow, interviews, analytics and uploads including fake files. `client/src/test/pages.test.jsx` renders every page for every role against the real API (46 tests). ESLint runs on the client. I also tested production mode (cookie flags, CORS, hidden stack traces). I also tested manually with Postman (it keeps the login cookie automatically).

**33. What bugs did testing find?**
Examples: unknown URLs inside a dashboard sent logged-in users to the public home page; a hardening review found that query parameters could carry MongoDB operators and that the production cookie was `SameSite=None`. All were fixed and covered by tests.

## F. Deployment

**34. How is it deployed?**
Atlas for the database, Render for the Express API, Vercel for the React build. Vercel forwards `/api/*` to Render (`vercel.json`), so the browser sees one site and the cookie stays first-party. Environment variables hold all secrets; `.env` is git-ignored.

**35. Why did you store uploads in MongoDB rather than the server's disk?**
Render's free disk is erased on every redeploy and restart, so uploaded files would vanish. Storing them in MongoDB means one service to manage and files that survive. **Limitation:** large files should go to object storage (S3 or Cloudinary), and GridFS would be needed above 16 MB per file.

**36. What is `TRUST_PROXY` for?**
Behind proxies, Express sees the proxy's IP unless told how many proxies to trust. A wrong value makes the rate limiter treat all users as one IP. It is 2 here (Vercel then Render).

**37. What are the limits of the free hosting?**
Render's free instance sleeps after 15 minutes of inactivity, so the first request is slow; Atlas M0 has 512 MB. For real use I would choose paid instances.

## G. Reflection

**38. What are the limitations of the project?**
No email or SMS notifications, notifications are polled, CGPA and backlogs are entered by students (an officer verification step would make eligibility more trustworthy), no CSRF token for cross-site deployments, files in the database instead of object storage, and no real-time updates.

**39. How would you scale it?**
Add indexes for the slowest queries (already on common filters), cache dashboard aggregations, move files to object storage, run multiple API instances behind a load balancer (stateless JWT makes this easy), add a queue for notifications and email, and use a replica set for transactions.

**40. What would you add next?**
Email notifications and calendar invites, a recruiter portal, CSV bulk import, resume parsing and job recommendations, password reset by email and audit logs for admin actions.

---

### Quick facts to remember

- 9 core collections plus `files`; unique index on `applications (job, student)`.
- 6 application statuses; interviews set "Interview Scheduled".
- Cookie: httpOnly, Secure, SameSite=Lax; bcrypt cost 12; JWT lifetime 7 days.
- Limits: images 2 MB, resume PDF 4 MB; login limit 20 attempts per 15 minutes in production.
- 99 API checks and 46 UI tests.
