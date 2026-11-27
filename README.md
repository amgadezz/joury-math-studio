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
