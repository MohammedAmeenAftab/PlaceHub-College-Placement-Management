# Uploading the project to GitHub

## 1. Before you commit: keep secrets out

Real `.env` files must never reach GitHub. The `.gitignore` already blocks them, but check anyway.

```bash
cd college-placement-management
git init
git add .
git status
```

Read the list that `git status` prints. You should see `server/.env.example` and `client/.env.example`, and you should **not** see `server/.env`, `client/.env` or any `node_modules`. You can also run:

```bash
git ls-files | grep -i env
```

Only the two `.env.example` files should appear. If a real `.env` shows up, run `git rm --cached server/.env client/.env` before committing.

## 2. First commit

```bash
git commit -m "Initial commit: PlaceHub placement management system"
git branch -M main
```

(If Git asks who you are: `git config --global user.name "Your Name"` and `git config --global user.email "you@example.com"`.)

## 3. Create the repository on GitHub

1. Sign in at github.com and click **New repository**.
2. Name it `college-placement-management`.
3. Choose **Public** (for a portfolio) or **Private**.
4. Leave **"Add a README"**, **.gitignore** and **license** unticked, because the project already has them.
5. Click **Create repository**.

## 4. Push

Copy the commands GitHub shows, they look like this:

```bash
git remote add origin https://github.com/<your-username>/college-placement-management.git
git push -u origin main
```

GitHub asks you to sign in. Use a **personal access token** as the password (GitHub > Settings > Developer settings > Personal access tokens), or sign in with GitHub Desktop or the `gh auth login` command.

## 5. Make the repository look professional

- Replace the placeholders in `README.md`: your name, college, guide, links.
- Add screenshots to `docs/screenshots/` and link them in the README (section 16).
- After deploying, put the live URL at the top of the README and in the repository's **About** box.
- Add topics: `mern`, `react`, `nodejs`, `mongodb`, `placement-management`, `final-year-project`.
- Do not commit any real student data.

## 6. Later changes

```bash
git add .
git commit -m "Describe what you changed"
git push
```

## If you pushed a secret by mistake

Deleting the file in a new commit is **not enough**, the old commit still contains it. Treat the secret as leaked:

1. Change it right away: reset the Atlas database user password, generate a new `JWT_SECRET`.
2. Update the values on Render and your local `.env`.
3. Optionally remove it from history (`git filter-repo`) or delete and recreate the repository.
