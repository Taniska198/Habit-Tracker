import base64
import io
import os

import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt

from flask import Flask, jsonify, request
from flask_cors import CORS

import habit_data as hd


# ==========================================
# FLASK APPLICATION
# ==========================================

app = Flask(__name__, static_folder=None)


# ==========================================
# CORS CONFIGURATION
# ==========================================

CORS(
    app,
    resources={
        r"/api/*": {
            "origins": [
                "https://habit-tracker-frontend-one-xi.vercel.app",
                "https://habit-tracker-frontend-rjb4m01ky-taniska-kumari.vercel.app",
                os.environ.get(
                    "FRONTEND_ORIGIN",
                    "https://habit-tracker-frontend-one-xi.vercel.app"
                ).rstrip("/"),
                "http://localhost:5500",
                "http://127.0.0.1:5500"
            ],
            "methods": [
                "GET",
                "POST",
                "DELETE",
                "OPTIONS"
            ],
            "allow_headers": [
                "Content-Type"
            ]
        }
    }
)


# ==========================================
# LOAD EXISTING DATA
# ==========================================

hd.load_data()


# ==========================================
# BACKEND STATUS
# ==========================================

@app.route("/")
@app.route("/api/health")
def index():

    return jsonify({
        "ok": True,
        "message": "Habit Tracker Backend is running"
    }), 200


# ==========================================
# GET ALL HABITS
# ==========================================

@app.route("/api/habits", methods=["GET"])
def get_habits():

    return jsonify(hd.summary())


# ==========================================
# ADD NEW HABIT
# ==========================================

@app.route("/api/habits", methods=["POST"])
def post_habit():

    data = request.get_json(silent=True) or {}

    name = data.get("name", "")

    ok, msg = hd.add_habit(name)

    return jsonify({
        "ok": ok,
        "message": msg
    }), (200 if ok else 400)


# ==========================================
# MARK HABIT
# ==========================================

@app.route(
    "/api/habits/<name>/mark",
    methods=["POST"]
)
def mark_habit(name):

    data = request.get_json(silent=True) or {}

    status = data.get("status")
    date = data.get("date")

    if status not in (0, 1):

        return jsonify({
            "ok": False,
            "message": "status must be 0 or 1"
        }), 400

    ok, msg = hd.mark_habit(
        name,
        status,
        date
    )

    return jsonify({
        "ok": ok,
        "message": msg
    }), (200 if ok else 404)


# ==========================================
# DELETE HABIT
# ==========================================

@app.route(
    "/api/habits/<name>",
    methods=["DELETE"]
)
def delete_habit(name):

    ok, msg = hd.delete_habit(name)

    return jsonify({
        "ok": ok,
        "message": msg
    }), (200 if ok else 404)


# ==========================================
# GENERATE PROGRESS CHART
# ==========================================

@app.route("/api/chart", methods=["GET"])
def chart():

    data = hd.summary()

    if not data:

        return jsonify({
            "image": None
        })

    names = [
        d["name"] for d in data
    ]

    completed = [
        d["completed"] for d in data
    ]

    not_completed = [
        d["not_completed"] for d in data
    ]

    plt.rcParams.update({
        "font.family": "sans-serif",
        "text.color": "#2b2a28",
        "axes.labelcolor": "#2b2a28",
        "xtick.color": "#2b2a28",
        "ytick.color": "#2b2a28",
    })

    fig, ax = plt.subplots(
        figsize=(7, 4.2),
        dpi=150
    )

    fig.patch.set_alpha(0.0)

    ax.set_facecolor("none")

    ax.bar(
        names,
        completed,
        color="#5C7A5C",
        label="Completed"
    )

    ax.bar(
        names,
        not_completed,
        bottom=completed,
        color="#D89B3D",
        label="Not completed"
    )

    ax.set_xlabel("Habits")

    ax.set_ylabel("Days")

    ax.set_title("Habit Tracker Progress")

    ax.legend(
        loc="upper right",
        frameon=False
    )

    for spine in ("top", "right"):

        ax.spines[spine].set_visible(False)

    fig.tight_layout()

    buf = io.BytesIO()

    fig.savefig(
        buf,
        format="png",
        transparent=True,
        bbox_inches="tight"
    )

    plt.close(fig)

    buf.seek(0)

    encoded = base64.b64encode(
        buf.read()
    ).decode("ascii")

    buf.close()

    return jsonify({
        "image": f"data:image/png;base64,{encoded}"
    })


# ==========================================
# START APPLICATION
# ==========================================

if __name__ == "__main__":

    port = int(
        os.environ.get("PORT", 5000)
    )

    app.run(
        host="0.0.0.0",
        port=port,
        debug=False
    )
