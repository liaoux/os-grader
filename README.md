# OS Project Grader

Static browser tool to grade the INF2132 project defenses (ESIN, UIR). No build step, no backend.

## Usage

Serve the folder over HTTP (do not rely on `file://`):

```bash
cd ..
python3 -m http.server 8000
# open http://localhost:8000/os-grader/
```

1. Upload the Microsoft Forms export (e.g. `OS_Groups.xlsx`).
   - **Add to current data** merges a new section/TP file by `Section + Groupe TP + Nickname`.
   - **Replace all** resets groups, grades and reviews.
2. Pick a **Section**, then a **Groupe TP**, then the presenting **group** (search by nickname or student name).
3. **Defense mode**: draw cards manually (Code / Concept), enter the presentation mark, start the 15‑min timer.
4. **Review mode** (after all defenses): read the report / watch the video separately, set one **group adjustment** (e.g. `+1`, `-0.5`), add a note, and mark the group reviewed. Final = `base + adjustment`, clamped to the project maximum.
5. Export to `os_project_grades.xlsx`.

Grades, timers, reviews and the last opened group are saved in `localStorage`, so you resume where you left off last time. Use **Clear saved data** to reset.

## Expected columns

French export names are supported directly; English aliases are accepted too:

| Field | Accepted headers |
|-------|------------------|
| Section | `Section` |
| Groupe TP | `Groupe TP`, `Group TP`, `TP` |
| Nickname | any header containing `Nickname` |
| Project | `Project`, `Projet` |
| Students | `Etudiant N: Nom et Prenom` / `Etudiant N: Code d'etudiant`, `Student N Name/ID` |

Headers are matched case/accent‑insensitively (French or English). Duplicate submissions and reordered/case‑changed student names are merged; placeholder entries (`.`, `0`) are dropped. A summary with warnings is shown after each import.

## Defense / Review

| Mode | Timer | Cards | Input |
|------|-------|-------|-------|
| Defense | 15:00 manual | per student | base mark + comment |
| Review | hidden | read‑only | group adjustment + note + reviewed flag |

**Project maxima:** `sysdash` 17 · `opsh` 18 · `ocsh` 19 · `esinos` 20.

## Deploy to GitHub Pages

The repository root is the site root.

1. Push `main`.
2. GitHub → **Settings → Pages → Deploy from a branch → `main` / root**.
3. Open `https://jetliqs.github.io/os-grader/`.
4. `.nojekyll` is included; all asset paths are relative and SheetJS is vendored, so no CDN is needed.

> `localStorage` is scoped by origin: data saved on `localhost` will **not** appear on the Pages site (and vice versa). Export before switching. Storage keys are namespaced `osgrader_*` because all GitHub Pages repos share the same origin.

## Files

- `index.html` — UI
- `lib.js` — parsing / merge / normalization / maxima (testable)
- `app.js` — state, navigation, grading, review, timer, export
- `style.css`
- `defense.md` — instructor defense guide (questions + hints)
- `vendor/xlsx.full.min.js` — SheetJS (vendored for offline use)
- `tests/parse.test.mjs` — parsing, merge and mark unit tests

## Tests

```bash
node --test tests/*.test.mjs
```
