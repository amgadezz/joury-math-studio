# Joury's Math Studio — Revised Build Spec (v2)

Replaces `antigravity_agent_build_specification.md`. Source syllabus: `Scanned_20261127-1203.pdf` (28 chapters, full Year 6).

## 1. Architecture
| Part | File | Purpose |
|---|---|---|
| Config | `config.js` | Supabase URL + anon key (public by design; RLS protects data) |
| Curriculum + engine | `app-data.js` | 28 chapters with lessons, question **generators** per lesson, SVG visual renderer, answer checker |
| Sync layer | `db.js` | Supabase client wrapper with an offline queue (answers are never lost) |
| Student app | `index.html` | Joury's app (Android-first, installable) |
| Parent monitor | `monitor.html` | Live dashboard + remote control, real login |
| Database schema | `supabase.sql` | Tables, Row Level Security policies, realtime |
| Hosting | GitHub Pages | Static, free |

### Why Supabase instead of Google Sheets
Realtime push (each answer appears on the monitor in about a second), confirmed writes, a retry queue, real authentication, and enough capacity for a full school year on the free tier.

## 2. Curriculum
* All **28 chapters** from the syllabus are defined, with their lesson lists and term tags.
* **Phase 1 (built now):** the 13 Term 1 chapters (1, 2, 3, 4, 6, 7, 8, 10, 15, 16, 22, 23, 27), each with a random generator for every lesson, so practice never runs out.
* **Phase 2+:** the remaining 15 chapters get generators as school reaches them. The parent unlocks chapters from the monitor.
* Every attempt is tagged with `chapter` + `lesson`, so mastery is tracked per lesson.
* "Keyword clue" cards (sum, total, difference, product, twice, double, quotient), taken from the syllabus comments column.

## 3. Student UX (age 11)
* XP (10 per first-try correct, 5 with a hint or on the second try), a daily goal ring (10 questions), a day streak, chapter badges, and a celebration on correct answers.
* Wrong answer → "Let's see how 💡" (visual + first step) → **one retry** → full walkthrough.
* Fix My Mistakes uses spaced review: an item comes back after 1 day, then 3 days, and is cleared after 2 correct reviews in a row.
* Mock exams (15/25 questions): no feedback during the exam, then a score report with a visual review.
* Avatar picker. Locked chapters show 🔒.

## 4. Visual templates
numberline, placevalue, areagrid, venn, function, polygon, circle, averages.
Phase 2 adds: coordinate grid, angle/protractor, fraction bars.

## 5. Parent monitor
* Supabase email/password login (no client-side PIN).
* Realtime feed, KPIs (solved, accuracy, first-try accuracy, day streak, last active, minutes today).
* 14-day activity chart, chapter → lesson mastery heatmap, weak-lesson alerts (<70% with ≥5 attempts), time per question, hint usage.
* Controls: focus mission + note, unlock chapters, push custom questions, CSV export.

## 6. Data model (Supabase)
* `attempts`: one row per answered question. Anyone can **insert**; only an authenticated parent can **read**.
* `control`: one row (focus chapter, note, unlocked chapters). Anyone can read; only the parent can write.
* `custom_questions`: questions pushed by the parent. Anyone can read active ones; only the parent can write.
