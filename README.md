# Joury's Math Studio

A Year 6 maths practice app for Joury, plus a live parent monitor. It's static HTML hosted on GitHub Pages, with Supabase as the database.

| Page | URL |
|---|---|
| Joury's app | `https://<username>.github.io/joury-math-studio/` |
| Parent monitor | `https://<username>.github.io/joury-math-studio/monitor.html` |

Before Supabase is connected, both pages run in **local mode**: everything works, but data stays on the device.

## Connect the database (≈10 minutes, free)
1. Create a free account at https://supabase.com, then create a **New project** (choose a region near you).
2. Open **SQL Editor → New query**, paste all of `supabase.sql`, and click **Run**.
3. Create the parent login under **Authentication → Users → Add user → Create new user** (email + password, with "Auto Confirm" ticked).
4. Under **Authentication → Sign In / Providers**, turn **off** "Allow new users to sign up".
5. Under **Project Settings → API**, copy the **Project URL** and the **anon public** key into `config.js`.
6. Commit and push. GitHub Pages updates in about a minute.

## Install on Joury's Android phone
Open her app URL in Chrome, then **⋮ → Add to Home screen**. It opens full-screen like a normal app.

## How it works
- **Questions** are generated with fresh random numbers for every lesson in `app-data.js`, so practice never runs out. Term 1 (13 chapters) is built. Other chapters can be unlocked from the monitor and filled with pushed questions until their generators are added.
- **Every answer** is stored on the phone first, then uploaded. If she's offline, answers queue up and sync automatically later.
- **Monitor**: new answers appear live. It shows mastery per chapter and lesson, weak-lesson alerts, a 14-day chart, time per question and hint usage. From it you can send a mission, unlock chapters, push workbook questions and export a CSV.
- **Security**: the anon key in `config.js` is public by design. Row Level Security lets the app only *add* answers. Only your signed-in parent account can read them or change settings.

## Files
`index.html` (student app) · `monitor.html` (parent) · `app-data.js` (curriculum, generators, diagrams) · `db.js` (sync) · `config.js` (keys) · `supabase.sql` (schema) · `SPEC.md` (design spec)

## Rewards & wishlist
Run `supabase-rewards.sql` once in the SQL Editor, the same way as `supabase.sql`. It creates four starter milestones (Bronze 500 pts/50 EGP, Silver 1000/100, Gold 2500/300, Diamond 5000/700), which you can change on the monitor.
- Joury earns points as she practises (10 for right first time, 5 with a hint or 2nd try).
- In 🎁 My Wishlist she adds a wish: a name, an optional link and a price in EGP.
- On the monitor you set its goal by picking a milestone. **Only milestones whose EGP value covers the price can be chosen.** The database enforces this, and only the parent can set or change a goal.
- When she has enough points she taps **Claim**. You'll see it on the monitor, where you can Approve, Reject (her points come back) or Mark delivered.
