# Joury's Math Studio

A Year 6 maths practice app for Joury, plus a live parent monitor. It's static HTML hosted on GitHub Pages, with Supabase as the database.

| Page | URL | Who logs in |
|---|---|---|
| Joury's app | `https://<username>.github.io/joury-math-studio/` | Joury (username `joury`) |
| Parent monitor | `https://<username>.github.io/joury-math-studio/monitor.html` | Dad or Mom (email) |

## Roles (RBAC)
| Role | Accounts | Can do |
|---|---|---|
| `parent` | Dad, Mom | Everything on the monitor: see all answers, missions, unlock chapters, push questions, milestones, approve rewards. Each change is stamped with who made it. |
| `student` | Joury | Practise and save answers, see missions, add/edit/claim her own wishes. She **cannot** read the answer history or change any settings. |
| not logged in | — | Nothing. The public key alone has no access to any data. |

## Database setup (run in Supabase → SQL Editor → New query)
1. Paste all of `supabase.sql` and click **Run**. It is safe to run again at any time.
2. Create the 3 users under **Authentication → Users → Add user → Create new user** (tick **Auto Confirm User** for each):
   - Dad: his real email + password
   - Mom: her real email + password
   - Joury: email `joury@example.com` + a password she can remember. She logs in with just the username `joury`.
3. Open `supabase-roles.sql`, paste it into a new query, replace `DAD_EMAIL_HERE` and `MOM_EMAIL_HERE` **in the editor only** (this repo is public), and click **Run**. The result should show 3 rows.
4. Under **Authentication → Sign In / Providers**, turn **off** "Allow new users to sign up".
5. `config.js` holds the Project URL and the publishable key. Both are public by design.

## Install on Joury's Android phone
Open her app URL in Chrome, then **⋮ → Add to Home screen**. On her first login, tap **Save** when Chrome offers to save the password. She stays logged in after that.

## How it works
- **Questions** are generated with fresh random numbers for every lesson, so practice never runs out. 25 of 28 chapters have generators. Unlock chapters from the monitor.
- **Every answer** is stored on the phone first, then uploaded. If she's offline, answers queue up and sync automatically later.
- **Monitor**: new answers appear live. It shows mastery per chapter and lesson, weak-lesson alerts, a 14-day chart, time per question, hint usage, a mission, unlocked chapters, pushed questions and CSV export.

## Rewards & wishlist
- Joury earns points as she practises (5 points for every correctly solved question).
- In 🎁 My Wishlist she adds a wish (name, optional link, price in EGP) and can edit it until it's claimed.
- A parent sets its goal by picking a milestone. **Only milestones whose EGP value covers the price can be chosen**, and the database enforces this. If she changes the price later, the wish goes back to the parent for a new goal.
- When she has enough points she taps **Claim**, and a parent can Approve, Reject (her points come back) or Mark delivered.

## Files
`index.html` (student app) · `monitor.html` (parent) · `app-data.js` + `app-data-phase2.js` (curriculum, generators, diagrams) · `db.js` (sync + login) · `config.js` (keys) · `supabase.sql` (schema + RBAC) · `supabase-roles.sql` (assign roles) · `SPEC.md`

## Family chat, gifts & badges
- **Joury:** 💌 Messages on her home screen. She can send text and stickers, and sees read ticks (✓ sent, ✓✓ read).
- **Parents:** the 💬 button at the bottom right of the monitor opens the chat, with three tabs:
  - **Message:** normal chat.
  - **🎁 Gift:** bonus points plus a note. They're added to her wishlist balance straight away.
  - **🏅 Badge:** choose from 12 badges or rename one, plus a note. It appears on her profile under "From my family".
- Only parents can send gifts and badges, and the database enforces this. New messages arrive live, and gifts and badges trigger a celebration on her phone.

## Problem photos (parents only)
Monitor → **📷 Problems**: photograph or upload workbook problems Joury finds hard, and optionally tag each one with a chapter, lesson and note.
- Photos are resized on the device (max 1600 px) and stored in a **private** Supabase Storage bucket (`problems`). Only parent accounts can see them.
- Filter by New/Used and by chapter. Open a photo to: **✏️ Make a question from this** (fills the chapter and lesson in Controls → Push a question), mark it as used or new, download it, or delete it.

## AI questions from problem photos (Google Gemini, free tier)
When a parent uploads a problem photo, the Edge Function `supabase/functions/photo-questions` sends **only that photo** to Gemini. Gemini writes about 4 similar questions, and they go to **🤖 Waiting for your review** on the 📷 Problems tab. **Joury only ever sees approved questions**, and the database enforces this. In her app they show a "👪 From Mom & Dad" badge.

One-time setup:
1. Get a free key: https://aistudio.google.com → **Get API key → Create API key**.
2. Supabase → **Edge Functions → Secrets → Add secret**: name `GEMINI_API_KEY`, value = your key. (Optional: `GEMINI_MODEL` to choose a model; the default is `gemini-flash-latest`.)
3. Supabase → **Edge Functions → Deploy a new function → Via editor**: name it exactly `photo-questions`, paste all of `supabase/functions/photo-questions/index.ts`, and click **Deploy**.
4. Run the latest `supabase.sql` again.

Note: on Gemini's free tier Google may use the photos to improve its products, so crop out names and faces. If the daily free limit runs out, the photo shows "⚠️ limit reached". Open it later and tap **🤖 Make questions with AI** to retry.

### Several keys and OpenRouter
The AI function tries every service, then every key, then every model, until one works. Busy (503) and limited (429) ones are skipped automatically. Supabase → Edge Functions → Secrets:
- `GEMINI_API_KEY`: one or more Google AI Studio keys, **comma-separated** (`key1,key2`).
- `OPENROUTER_API_KEY`: one or more https://openrouter.ai keys, comma-separated. These use free `:free` vision models (Gemma 4, Nemotron VL, `openrouter/free`).
- Optional: `AI_ORDER` (default `gemini,openrouter`), `GEMINI_MODELS`, `OPENROUTER_MODELS`.
Each review card shows which AI made the question.

## 📸 Ask for help (Joury → AI → parent approval)
- **Joury:** Home → **📸 Ask for help** → photograph a problem (plus an optional note) → **Send to Mom & Dad**. The AI writes out the problem, picks the **chapter, lesson and level**, and solves it with steps and a diagram.
- **Parents** are notified by a chat message from Joury, a live alert on the monitor, a pink card on **📊 Overview**, and a count on the **📷 Problems** tab. Check the AI's answer, edit it, then **✓ Approve: show Joury**, or **💬 I'll explain myself** with a note. **🔄 Ask AI again** re-solves the problem, and **🔁 More practice like this** makes similar practice questions, which go to the review list.
- **Joury cannot see an answer until a parent approves it.** Answers are stored in `problem_solutions`, and her account can only read approved rows.
- Counted and grouped by chapter and level on both pages.

## Gamification (student app)
- **⭐ Lifetime XP → Levels 1–10** (Number Explorer → Grand Math Master), shown in the header with a level badge and an XP bar. The level **never drops**: XP counts everything ever earned.
- **💎 Star Coins** = XP minus points spent on claimed wishes. This is the wishlist balance.
- **Level-up celebration** with free unlocks: 🍭 Candy Cloud theme (Lv 5), 🌈 rainbow avatar ring (Lv 8), 👑 Royal Gold theme (Lv 10).
- **Home:** special mission, "Continue your adventure" (the lesson closest to mastery), daily bonus chests (10/20/30 questions → +10/+20/+30), daily mini-quests (5 in a row, fix 2 mistakes, finish 2 rounds → +10/+15), and a 📌 pinned dream goal.
- Chest, quest and mission bonuses are saved as `mode = 'bonus'`/`'mission'` rows, so the server-side points total, the wishlist and the monitor stay in sync. They're excluded from accuracy stats.
- **Wishlist:** treasure bank card, tabs 🎯 Saving / 🏆 Won shelf / ✨ Free unlocks, 📌 pin a dream goal, category icons, a live "which reward does this price fit" preview, and a piggy-bank check before claiming.

## Families, children and subjects (v3)
The app is now **multi-family**. Each family sees only its own data, and each child sees only their own progress, wishes and help problems. The database's Row Level Security enforces this.
- **Parents** sign in on `monitor.html`. A new family uses **Create a family account** on the login page, which signs up and creates an empty family with that person as first parent.
- **Monitor → ⚙️ Controls → 👨‍👩‍👧 Family:**
  - **add a child**: name, login email (can be made up, e.g. `sara@family.local`), password, grade 1–12;
  - **add a co-parent**;
  - **switch subjects on or off per child**;
  - change a child's grade, set a new password, or remove a child.
- The child switcher at the top of the monitor chooses which child every tab shows: stats, missions, unlocked chapters, wishlist, gifts and badges, help problems, and reset.
- **Subjects:** Math, Arabic, Social Studies, Science, English and German. Every subject is **off until a parent switches it on**. Built-in content exists only for **Math, Grade 6** so far. Other subjects and Math for other grades show **Coming soon**.

### One-time upgrade / setup
1. Run the latest `supabase.sql` (SQL Editor → New query → paste all → Run). It migrates the existing single-family data into one family.
2. Deploy the new Edge Function **`family-admin`**: Edge Functions → Deploy a new function → Via editor, name `family-admin`, paste `supabase/functions/family-admin/index.ts`, then Deploy.
3. Re-deploy **`photo-questions`** (it now uses the child's grade).
4. To let other families sign up: Authentication → Sign In / Providers → turn **on** "Allow new users to sign up". Each new sign-up gets its own empty family and can't see anyone else's data. Turn "Confirm email" off if you don't want them to confirm by email.
`supabase-roles.sql` is no longer needed: children and co-parents are added from the monitor.
