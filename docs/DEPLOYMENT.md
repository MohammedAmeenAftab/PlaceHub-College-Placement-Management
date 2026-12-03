# Deployment guide: Vercel + Render + MongoDB Atlas

Order matters: **database, then GitHub, then backend, then frontend, then connect them.** Allow about 45 minutes the first time.

```
Browser  ->  Vercel (React app)  --/api rewrite-->  Render (Express API)  ->  MongoDB Atlas
```

The frontend and API appear to the browser as **one site**, because Vercel forwards `/api/*` to Render. That keeps the login cookie first-party, so it works in Safari and Brave, and lets the cookie use `SameSite=Lax`, which protects against CSRF.

Before you start, push the project to GitHub ([GITHUB_UPLOAD.md](GITHUB_UPLOAD.md)).

---

## Step 1. MongoDB Atlas (database)

1. Sign up at mongodb.com/cloud/atlas and create a free **M0** cluster (pick a region near you, for example Mumbai).
2. **Database Access > Add New Database User.** Username and a password **without special characters** (letters and digits only avoids URL-encoding problems). Give it *Read and write to any database*.
3. **Network Access > Add IP Address > Allow access from anywhere** (`0.0.0.0/0`). Render's free servers do not have fixed IP addresses.
4. **Connect > Drivers**, copy the connection string and add the database name before the `?`:

   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/college_placement?retryWrites=true&w=majority
   ```

Photos, logos and resumes are stored in this database. The free M0 tier has 512 MB, which is plenty for a college project.

## Step 2. Create the first admin (and optional demo data) on Atlas

Do this once, from your own computer.

1. Open `server/.env` and temporarily set `MONGO_URI` to the Atlas string. Also set a strong `ADMIN_PASSWORD`.
2. Run:

   ```bash
   cd server
   npm run seed          # creates only the admin account
   # or, for a demonstration with sample data:
   npm run seed:demo
   ```
3. Put your local `MONGO_URI` back afterwards so you do not test against production by accident.

Never run `seed:reset` against a database you care about, it deletes everything.

## Step 3. Deploy the API on Render

**Option A: Blueprint (fastest).** Render dashboard > **New > Blueprint** > select your GitHub repo. Render reads `render.yaml`. It asks for the values marked `sync: false`.

**Option B: manual.** **New > Web Service** > select the repo, then:

| Setting | Value |
|---|---|
| Root Directory | `server` |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |
| Instance type | Free |

**Environment variables** (Environment tab):

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `20` |
| `MONGO_URI` | the Atlas string from step 1 |
| `JWT_SECRET` | a long random string (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
| `JWT_EXPIRES_IN` | `7d` |
| `CLIENT_URL` | your Vercel URL. Not known yet, use `https://placeholder.vercel.app` for now and fix it in step 6 |
| `TRUST_PROXY` | `2` |

Deploy, then open `https://<your-service>.onrender.com/api/health`. You should see `{"success":true,"message":"API is running",...}`. Copy the service URL.

## Step 4. Point the Vercel proxy at Render

Open `client/vercel.json` and replace `YOUR-RENDER-SERVICE` with your real Render hostname:

```json
{ "source": "/api/:path*", "destination": "https://my-placehub-api.onrender.com/api/:path*" }
```

Commit and push:

```bash
git add client/vercel.json
git commit -m "Set API URL for Vercel proxy"
git push
```

## Step 5. Deploy the frontend on Vercel

1. vercel.com > **Add New > Project** > import the GitHub repository.
2. **Root Directory:** `client`. **Framework Preset:** Vite (detected automatically). Build command `npm run build`, output `dist`.
3. **Environment Variables:**

   | Key | Value |
   |---|---|
   | `VITE_API_URL` | `/api` |
   | `VITE_SHOW_DEMO` | `false` (or `true` if you want the demo buttons visible to examiners) |
   | `VITE_CONTACT_EMAIL` etc. | optional |

4. **Deploy.** Copy the URL, for example `https://placehub.vercel.app`.

## Step 6. Tell the API which frontend to trust

Back on Render > Environment: set `CLIENT_URL` to the exact Vercel URL, **with `https://` and no trailing slash**. Save, Render redeploys automatically.

## Step 7. Check that everything works

- [ ] `https://<vercel-url>/api/health` returns the JSON message (proves the proxy works).
- [ ] Open the site, **log in** as the admin. The dashboard loads with numbers.
- [ ] Register a new student, log out, log in as that student.
- [ ] Upload a profile photo and a PDF resume. Reload and confirm they are still there.
- [ ] As an officer, create a company and a job, then as a student apply.
- [ ] Refresh the browser on a deep link such as `/student/jobs`. It should still load (this tests the SPA rewrite).

---

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| First request takes 30 to 60 seconds | Render's free instance sleeps after 15 minutes without traffic. Wait, or ping `/api/health` every 10 minutes with a free monitor such as UptimeRobot. Warm it up before a demonstration. |
| Login works but you are sent back to the login page | The cookie is not being kept. Check that `VITE_API_URL` is `/api` (not the Render address), `NODE_ENV=production`, and that you opened the **Vercel** URL. |
| CORS error in the browser console | `CLIENT_URL` on Render does not exactly match the Vercel URL (check `https://`, spelling, trailing slash), or you are calling Render directly. |
| "Too many attempts" for everyone | `TRUST_PROXY` is wrong. Use `2` with the Vercel rewrite, `1` if the browser talks to Render directly. |
| `MongooseServerSelectionError` in the Render log | Atlas Network Access does not allow `0.0.0.0/0`, or the password in `MONGO_URI` is wrong or contains special characters. |
| 404 on refresh of a page | `client/vercel.json` is missing or the Root Directory is not `client`. |
| Resume upload fails | Files are limited to 4 MB (Vercel's request limit is about 4.5 MB). |
| Images missing after redeploy | They should not be: files live in MongoDB. If they are missing, check that you did not run `seed:reset`. |
| Changed an environment variable but nothing changed | Vercel variables only apply to a **new build**. Redeploy. Render redeploys on save. |

## Alternative: frontend calls Render directly (no proxy)

Use this only if you cannot use the rewrite.

- Vercel: `VITE_API_URL=https://<render-service>.onrender.com/api`
- Render: `CLIENT_URL=https://<vercel-url>`, `TRUST_PROXY=1`, **`COOKIE_SAMESITE=none`**

Drawbacks: Safari, Brave and some Chrome settings block third-party cookies, so login can fail for those users, and `SameSite=None` removes the built-in CSRF protection (add a CSRF token before using this for real data). The proxy setup above is the recommended one.

## After deployment

- **Change the seeded passwords** (admin, and officer and student if you loaded demo data).
- Rotate `JWT_SECRET` if it was ever shared. All users will have to log in again.
- Atlas > Metrics shows storage use. Consider moving files to S3 or Cloudinary if you outgrow 512 MB.
- Free tiers are for demonstrations. For a real college, use paid instances so the API does not sleep.
