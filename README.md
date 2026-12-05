# Habit Tracker — Web Version

Your original CLI script, turned into a web app. Same logic, same
`habits.json` file format, same matplotlib chart — just with a browser
interface instead of a terminal menu.

## Stack

| Layer | Tech |
|---|---|
| Backend | Python, Flask |
| Data logic | `habit_data.py` — your original `add_habit` / `mark_habit` / `delete_habit` / `save_data` / `load_data`, adapted to return values instead of `print()`-ing them |
| Chart | matplotlib — the exact same stacked bar chart from `show_analytics()`, now rendered server-side and sent to the browser as an image |
| Frontend | HTML, CSS, vanilla JavaScript — no build step, no frameworks |
| Storage | `backend/habits.json` — identical format to your original script |

## What changed from the CLI version, and why

- Every `print()` became a `return` — a web API can't print to your terminal, it has to hand data back to whoever asked for it (the browser, in this case).
- Marking a habit twice on the same day now **updates** that day's entry instead of adding a duplicate row, so streaks and counts stay accurate no matter how many times you click.
- Each habit now tracks a **streak** (consecutive completed days) and a **30-day history**, which powers the dot-grid on each habit card — a direct translation of the paper bullet-journal habit tracker into pixels.

## Project structure

```
habit-tracker/
├── backend/
│   ├── app.py            # Flask routes
│   ├── habit_data.py     # your original logic, return-based
│   ├── habits.json        # created automatically on first run
│   └── requirements.txt
└── frontend/
    ├── index.html
    ├── style.css
    └── script.js
```

## How it connects

Same pattern as before: the browser's `script.js` calls `fetch()` against
Flask routes, Flask does the work in Python, and the answer comes back as
JSON (or, for the chart, a base64 image).

| Frontend action | Calls | Backend function |
|---|---|---|
| Page loads | `GET /api/habits` | `habit_data.summary()` |
| Add habit form submit | `POST /api/habits` | `habit_data.add_habit()` |
| "Done today" / "Missed today" click | `POST /api/habits/<name>/mark` | `habit_data.mark_habit()` |
| Delete click | `DELETE /api/habits/<name>` | `habit_data.delete_habit()` |
| Chart panel | `GET /api/chart` | matplotlib, built in `app.py` |

## Run it

See `START_HERE.md` for the click-by-click version. Short version:

```bash
cd backend
pip install -r requirements.txt
python app.py
```

Then open `http://127.0.0.1:5000`.
