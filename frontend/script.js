// ==========================================
// BACKEND API CONFIGURATION
// ==========================================

const DIRECT_API = "https://habit-tracker-xxkx.onrender.com/api";

let API = "/api";
let apiReady = false;


// ==========================================
// CONNECT TO BACKEND
// ==========================================

async function connectBackend() {

  const local = ["localhost", "127.0.0.1"].includes(
    location.hostname
  );

  const candidates = local
    ? [`${location.protocol}//${location.hostname}:5000/api`]
    : ["/api", DIRECT_API];

  const errors = [];

  for (const candidate of candidates) {

    try {

      const habits = await getJSON(
        `${candidate}/habits`
      );

      if (!Array.isArray(habits)) {
        throw new Error("Expected a habits array");
      }

      API = candidate;
      apiReady = true;

      console.info("Connected to API:", API);

      return;

    } catch (error) {

      errors.push(
        `${candidate}: ${error.message}`
      );

    }

  }

  throw new Error(errors.join(" | "));

}


// ==========================================
// API REQUEST FUNCTIONS
// ==========================================

async function getJSON(url, options = {}) {

  const res = await fetch(url, {
    cache: "no-store",
    ...options
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {

    throw new Error(
      data?.message ||
      `HTTP ${res.status} at ${res.url || url}`
    );

  }

  if (data === null) {

    throw new Error(
      `Expected JSON at ${res.url || url}`
    );

  }

  return data;

}


async function postJSON(url, body) {

  return getJSON(url, {

    method: "POST",

    headers: {
      "Content-Type": "application/json"
    },

    body: JSON.stringify(body || {})

  });

}


async function del(url) {

  return getJSON(url, {
    method: "DELETE"
  });

}


// ==========================================
// ESCAPE HTML
// ==========================================

function escapeHTML(value) {

  return String(value).replace(
    /[&<>"']/g,
    (c) => ({

      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"

    })[c]
  );

}


// ==========================================
// TODAY'S DATE
// ==========================================

const todayStr = () =>
  new Date().toISOString().slice(0, 10);


// ==========================================
// GENERATE HABIT DOT GRID
// ==========================================

function dotGrid(history) {

  const today = todayStr();

  return history.map((day) => {

    let cls = "dot";

    if (day.status === 1) {

      cls += " dot--done";

    } else if (day.status === 0) {

      cls += " dot--miss";

    }

    if (day.date === today) {

      cls += " dot--today";

    }

    return `
      <span
        class="${cls}"
        title="${day.date}">
      </span>
    `;

  }).join("");

}


// ==========================================
// GENERATE HABIT CARD
// ==========================================

function habitCard(h) {

  const today = todayStr();

  const todayEntry = h.history.find(
    (d) => d.date === today
  );

  const doneActive =
    todayEntry && todayEntry.status === 1
      ? "is-active"
      : "";

  const missActive =
    todayEntry && todayEntry.status === 0
      ? "is-active"
      : "";

  return `

    <article
      class="habit-card"
      data-name="${escapeHTML(h.name)}">

      <div class="habit-card__top">

        <div>

          <div class="habit-card__name">
            ${escapeHTML(h.name)}
          </div>

          <div class="habit-card__stats">

            <span class="habit-card__streak">
              ${h.streak} day streak
            </span>

            <span class="habit-card__counts">

              <span>
                ${h.completed} done
              </span>

              &middot;

              <span>
                ${h.not_completed} missed
              </span>

            </span>

          </div>

        </div>

        <div class="habit-card__actions">

          <button
            class="btn btn--done ${doneActive}"
            data-action="mark"
            data-status="1">

            Done today

          </button>

          <button
            class="btn btn--miss ${missActive}"
            data-action="mark"
            data-status="0">

            Missed today

          </button>

          <button
            class="btn btn--delete"
            data-action="delete"
            aria-label="Delete ${escapeHTML(h.name)}">

            Delete

          </button>

        </div>

      </div>

      <div class="dot-grid">

        ${dotGrid(h.history)}

      </div>

    </article>

  `;

}


// ==========================================
// LOAD HABITS FROM BACKEND
// ==========================================

async function loadHabits() {

  const list =
    document.getElementById("habitList");

  const empty =
    document.getElementById("emptyState");

  try {

    const habits = await getJSON(
      `${API}/habits`
    );

    if (!Array.isArray(habits)) {

      throw new Error(
        "Unexpected habits response"
      );

    }

    list.innerHTML = habits
      .map(habitCard)
      .join("");

    empty.textContent =
      "No habits yet — add your first one above.";

    empty.hidden = habits.length > 0;

  } catch (error) {

    console.error(
      "Backend error:",
      error
    );

    empty.textContent =
      `Backend unavailable: ${error.message}. Refresh to retry.`;

    empty.hidden = false;

  }

}


// ==========================================
// LOAD PROGRESS CHART
// ==========================================

async function loadChart() {

  const img =
    document.getElementById("chartImg");

  const empty =
    document.getElementById("chartEmpty");

  try {

    const data = await getJSON(
      `${API}/chart`
    );

    if (data.image) {

      img.src = data.image;

    } else {

      img.removeAttribute("src");

    }

    img.hidden = !data.image;

    empty.hidden = Boolean(data.image);

    empty.textContent =
      "Add a habit and mark a few days to see the chart.";

  } catch (error) {

    console.error(
      "Chart error:",
      error
    );

    img.hidden = true;

    empty.hidden = false;

    empty.textContent =
      `Chart unavailable: ${error.message}`;

  }

}


// ==========================================
// REFRESH HABITS AND CHART
// ==========================================

async function refreshAll() {

  await Promise.all([

    loadHabits(),

    loadChart()

  ]);

}


// ==========================================
// ADD NEW HABIT
// ==========================================

document
  .getElementById("addForm")
  .addEventListener("submit", async (e) => {

    e.preventDefault();

    const input =
      document.getElementById("habitInput");

    const name = input.value.trim();

    if (!name) return;

    if (!apiReady) {

      alert(
        "Backend not connected. Refresh the page first."
      );

      return;

    }

    try {

      const result = await postJSON(

        `${API}/habits`,

        { name }

      );

      if (result.ok) {

        input.value = "";

        refreshAll();

      } else {

        alert(result.message);

      }

    } catch (error) {

      alert(error.message);

    }

  });


// ==========================================
// MARK OR DELETE HABIT
// ==========================================

document
  .getElementById("habitList")
  .addEventListener("click", async (e) => {

    const btn = e.target.closest("button");

    if (!btn) return;

    if (!apiReady) {

      alert(
        "Backend not connected. Refresh the page first."
      );

      return;

    }

    const card = e.target.closest(".habit-card");

    const name = card.dataset.name;

    try {

      // Mark habit

      if (btn.dataset.action === "mark") {

        const status = Number(
          btn.dataset.status
        );

        await postJSON(

          `${API}/habits/${encodeURIComponent(name)}/mark`,

          { status }

        );

        refreshAll();

      }


      // Delete habit

      if (btn.dataset.action === "delete") {

        if (
          confirm(
            `Delete "${name}" and all its history?`
          )
        ) {

          await del(

            `${API}/habits/${encodeURIComponent(name)}`

          );

          refreshAll();

        }

      }

    } catch (error) {

      alert(error.message);

    }

  });


// ==========================================
// INITIALIZE APPLICATION
// ==========================================

async function initialize() {

  const empty =
    document.getElementById("emptyState");

  const chartEmpty =
    document.getElementById("chartEmpty");

  empty.textContent =
    "Connecting to backend...";

  empty.hidden = false;

  try {

    await connectBackend();

    await refreshAll();

  } catch (error) {

    console.error(
      "API connection failed:",
      error
    );

    empty.textContent =
      `Backend unavailable: ${error.message}. Refresh to retry.`;

    empty.hidden = false;

    chartEmpty.textContent =
      "Chart unavailable: backend not connected.";

    chartEmpty.hidden = false;

    document.getElementById("chartImg").hidden = true;

  }

}

initialize();
