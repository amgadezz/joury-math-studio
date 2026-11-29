# Grade 6 Science Image Bank — SVG-First Pipeline & Continuation Guide

**Last updated:** 2026-11-29 12:26 (+02:00)

---

## 1. SVG-First Image Generation Process (Zero-Quota Default)

Use this **3-tier priority order** for every lesson so `generate_image` quota is only used when truly needed:

1. **Tier 1 — Code-Generated SVG (Default, 0 Quota):**
   - Use for **diagrams, cycles, circuits, forces, light rays, solar system, food chains/webs, rock cycle, soil layers, and comparison charts**.
   - Crisp at any size, tiny file size, 100% exact spelling and arrow direction.
   - Save as `img/<chapter>-L<n>.svg` (or render to `.webp`).
2. **Tier 2 — Extract & Crop from Original Source Files (0 Quota):**
   - NotebookLM `source_get_content` returns text only, **not** embedded images.
   - Instead, extract embedded diagrams directly from the original `.pptx` (`ppt/media/*` via Python `zipfile`) and `.pdf` files in `d:\6th_Grade_Studio\materials\6th grade\Science\`, crop cleanly with `PIL`, and save as `img/<chapter>-L<n>.webp`.
3. **Tier 3 — `generate_image` (Fallback Only):**
   - Use **only** for organic/anatomical illustrations (e.g., digestive/reproductive organs) when Tier 1 (SVG) or Tier 2 (source crop) is not suitable.

---

## 2. Current Status (`img/images_index.json`)

**11 of 51** Grade 6 Science lesson infographics are in `img/` and indexed in `img/images_index.json`:

| Chapter | Completed | Notes / `check` |
| :--- | :--- | :--- |
| `sci6-ch1` (5 lessons) | `L0`, `L1`, `L2`, `L3`, `L4` | All 5 clean (`"check": "none"`) |
| `sci6-ch2` (4 lessons) | `L0`, `L1`, `L2`, `L3` | `L1` clean; `L0`, `L2`, `L3` flagged in `check` |
| `sci6-ch3` (3 lessons) | `L0`, `L1` | `L1` clean; `L0` flagged in `check`; **`L2` pending** |
| `sci6-ch4` – `sci6-ch11` | None yet | **39 lessons remaining** (use Tier 1 SVG for `ch5`–`ch11`, Tier 2/3 for `ch3-L2` & `ch4`) |

---

## 3. Annotation Schema (`img/images_index.json`)

```json
{
  "file": "img/<chapter>-L<n>.webp",
  "grade": 6,
  "subject": "science",
  "chapter": "<chapter>",
  "lesson": "<Lesson title>",
  "caption": "<one sentence, max 15 words>",
  "tags": ["<8 to 15 lowercase keywords>"],
  "labels": ["<exact visible text labels>"],
  "good_for": ["<3 short question type examples>"],
  "check": "<any wrong/unclear label or fact, or 'none'>"
}
```

---

## 4. Publishing images to the app (required after every change)

1. Add/fix the image file in `img/` and its entry in `img/images_index.json` (file names `img/<chapter>-L<n>.svg|webp`, lesson index `n` starts at 0).
2. Run `python tools/build_images.py` — it regenerates `app-data-images.js`. Entries whose `"check"` is not `"none"` are **held back** from the app; after fixing an image set `"check": "none"`.
3. Bump `?v=` on the `app-data-images.js` script tag in `index.html`.
4. Open `image-review.html` to verify pictures and which questions they match.

Only AI-generated or code-drawn images go in `img/` (the repo is public). Images extracted from school PPTX/PDF files must NOT be committed here.
