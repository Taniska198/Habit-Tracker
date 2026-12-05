"""
Habit-tracking data logic — this is your original script's brain, kept intact,
just adapted so functions RETURN results instead of printing them (a web API
can't print to your terminal, it has to hand data back to whoever asked).

Storage format is unchanged: habits.json holds
    { "HabitName": [ {"date": "2026-07-20", "status": 1}, ... ], ... }

One small upgrade over the original: marking a habit "done"/"not done" twice
on the same day now UPDATES that day's entry instead of adding a duplicate
row (upsert), which keeps the streak/count math correct if you change your
mind about today.
"""
import json
import os
from datetime import datetime, timedelta

DATA_FILE = os.path.join(os.path.dirname(__file__), "habits.json")

habits = {}


def load_data():
    global habits
    try:
        with open(DATA_FILE, "r") as f:
            habits = json.load(f)
    except FileNotFoundError:
        habits = {}
    return habits


def save_data():
    with open(DATA_FILE, "w") as f:
        json.dump(habits, f, indent=4)


def add_habit(habit):
    habit = habit.strip().capitalize()
    if habit == "":
        return False, "Habit name cannot be empty"
    if habit in habits:
        return False, "Habit already exists"
    habits[habit] = []
    save_data()
    return True, f"Habit '{habit}' added"


def mark_habit(habit, status, date=None):
    habit = habit.strip().capitalize()
    if habit not in habits:
        return False, "Habit not found"
    day = date or datetime.now().strftime("%Y-%m-%d")
    existing = next((r for r in habits[habit] if r["date"] == day), None)
    if existing:
        existing["status"] = status
    else:
        habits[habit].append({"date": day, "status": status})
    save_data()
    return True, f"Habit '{habit}' updated for {day}"


def delete_habit(habit):
    habit = habit.strip().capitalize()
    if habit not in habits:
        return False, "Habit not found"
    del habits[habit]
    save_data()
    return True, f"Habit '{habit}' deleted"


def current_streak(records):
    """Consecutive days ending today/yesterday with status == 1."""
    by_date = {r["date"]: r["status"] for r in records}
    streak = 0
    day = datetime.now()
    # allow the streak to still "count" if today isn't marked yet but yesterday was
    if by_date.get(day.strftime("%Y-%m-%d")) != 1:
        day -= timedelta(days=1)
    while by_date.get(day.strftime("%Y-%m-%d")) == 1:
        streak += 1
        day -= timedelta(days=1)
    return streak


def last_n_days(records, n=30):
    """Status per day for the last n days, oldest to newest. None = no entry."""
    by_date = {r["date"]: r["status"] for r in records}
    today = datetime.now()
    days = []
    for i in range(n - 1, -1, -1):
        d = (today - timedelta(days=i)).strftime("%Y-%m-%d")
        days.append({"date": d, "status": by_date.get(d)})
    return days


def summary():
    """Full snapshot of every habit, ready to hand to the frontend as JSON."""
    load_data()
    out = []
    for name, records in habits.items():
        completed = sum(1 for r in records if r["status"] == 1)
        not_completed = sum(1 for r in records if r["status"] == 0)
        out.append({
            "name": name,
            "completed": completed,
            "not_completed": not_completed,
            "streak": current_streak(records),
            "history": last_n_days(records, 30),
        })
    return out
