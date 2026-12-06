const API = "https://habit-tracker-xxkx.onrender.com/api";

async function getJSON(url) {
  const res = await fetch(url);
  return res.json();
}
async function postJSON(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });
  return res.json();
}
async function del(url) {
  const res = await fetch(url, { method: "DELETE" });
  return res.json();
}

const todayStr = () => new Date().toISOString().slice(0, 10);

function dotGrid(history) {
  const today = todayStr();
  return history.map((day) => {
    let cls = "dot";
    if (day.status === 1) cls += " dot--done";
    else if (day.status === 0) cls += " dot--miss";
    if (day.date === today) cls += " dot--today";
    return `<span class="${cls}" title="${day.date}"></span>`;
  }).join("");
}

function habitCard(h) {
  const today = todayStr();
  const todayEntry = h.history.find((d) => d.date === today);
  const doneActive = todayEntry && todayEntry.status === 1 ? "is-active" : "";
  const missActive = todayEntry && todayEntry.status === 0 ? "is-active" : "";

  return `
    <article class="habit-card" data-name="${h.name}">
      <div class="habit-card__top">
        <div>
          <div class="habit-card__name">${h.name}</div>
          <div class="habit-card__stats">
            <span class="habit-card__streak">${h.streak} day streak</span>
            <span class="habit-card__counts"><span>${h.completed} done</span> &middot; <span>${h.not_completed} missed</span></span>
          </div>
        </div>
        <div class="habit-card__actions">
          <button class="btn btn--done ${doneActive}" data-action="mark" data-status="1">Done today</button>
          <button class="btn btn--miss ${missActive}" data-action="mark" data-status="0">Missed today</button>
          <button class="btn btn--delete" data-action="delete" aria-label="Delete ${h.name}">Delete</button>
        </div>
      </div>
      <div class="dot-grid">${dotGrid(h.history)}</div>
    </article>
  `;
}

async function loadHabits() {
  const habits = await getJSON(`${API}/habits`);
  const list = document.getElementById("habitList");
  const empty = document.getElementById("emptyState");

  if (!habits.length) {
    list.innerHTML = "";
    empty.hidden = false;
  } else {
    empty.hidden = true;
    list.innerHTML = habits.map(habitCard).join("");
  }
  return habits;
}

async function loadChart() {
  const data = await getJSON(`${API}/chart`);
  const img = document.getElementById("chartImg");
  const chartEmpty = document.getElementById("chartEmpty");
  if (data.image) {
    img.src = data.image;
    img.hidden = false;
    chartEmpty.hidden = true;
  } else {
    img.hidden = true;
    chartEmpty.hidden = false;
  }
}

async function refreshAll() {
  await loadHabits();
  await loadChart();
}

// ---------------------------------------------------------------- events --
document.getElementById("addForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("habitInput");
  const name = input.value.trim();
  if (!name) return;
  const result = await postJSON(`${API}/habits`, { name });
  if (result.ok) {
    input.value = "";
    refreshAll();
  } else {
    alert(result.message);
  }
});

document.getElementById("habitList").addEventListener("click", async (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const card = e.target.closest(".habit-card");
  const name = card.dataset.name;

  if (btn.dataset.action === "mark") {
    const status = Number(btn.dataset.status);
    await postJSON(`${API}/habits/${encodeURIComponent(name)}/mark`, { status });
    refreshAll();
  }

  if (btn.dataset.action === "delete") {
    if (confirm(`Delete "${name}" and all its history?`)) {
      await del(`${API}/habits/${encodeURIComponent(name)}`);
      refreshAll();
    }
  }
});

refreshAll();
