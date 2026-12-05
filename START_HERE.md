# Run This in VS Code — Step by Step

## 1. Open the project
- Unzip `habit-tracker.zip`
- VS Code → `File` → `Open Folder` → select `habit-tracker`

## 2. Open a terminal
`Terminal` → `New Terminal`

## 3. Go into the backend folder
```bash
cd backend
```

## 4. Install packages (one time only)
```bash
pip install -r requirements.txt
```
(Use `pip3` instead of `pip` if that gives an error.)

## 5. Run it
```bash
python app.py
```
(Use `python3` if `python` doesn't work.)

## 6. Open the dashboard
Ctrl/Cmd-click the `http://127.0.0.1:5000` link in the terminal, or open it manually in your browser.

## Next time
Just repeat steps 3 and 5 — skip the install step.

## Troubleshooting

| Problem | Fix |
|---|---|
| `'python' is not recognized` | Install Python from python.org, tick "Add Python to PATH" |
| Port 5000 busy | In `backend/app.py`, change `port=5000` to `port=5050` in the last line, then visit `http://127.0.0.1:5050` |
| Data seems to disappear | It's saved in `backend/habits.json` — don't delete that file |
