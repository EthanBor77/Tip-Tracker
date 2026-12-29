const $ = (s) => document.querySelector(s);
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
let pin = localStorage.getItem("tt-pin") || "";
let entries = [];
let loaded = false;
let pickedYear = null; // null means the current year
let weekStart = startOfWeek(new Date());

/* ---------- helpers ---------- */
const money = (n) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });
const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fmt = (d) => `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
function startOfWeek(d) {
  // weeks run Monday to Sunday
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}
function sum(list) {
  return list.reduce(
    (a, e) => ({ tips: a.tips + e.tips, comm: a.comm + e.comm }),
    { tips: 0, comm: 0 },
  );
}

async function api(action, data = {}) {
  const res = await fetch("api.php", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, pin, ...data }),
  });
  if (res.status === 401) {
    pin = prompt("Enter your PIN") || "";
    if (!pin) throw new Error("A PIN is needed to use Tip Tracker.");
    localStorage.setItem("tt-pin", pin);
    return api(action, data);
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(json.error || "Something went wrong. Try again.");
  return json;
}

async function load() {
  const d = await api("list");
  entries = d.entries.map((e) => ({
    date: e.work_date,
    venmo: +e.venmo,
    cash: +e.cash,
    comm: +e.commission,
    tips: +e.venmo + +e.cash,
  }));
  loaded = true;
  render();
  syncForm();
}

/* ---------- views ---------- */
document
  .querySelectorAll(".tab")
  .forEach((b) => b.addEventListener("click", () => showView(b.dataset.view)));
function showView(v) {
  $("#view-form").hidden = v !== "form";
  $("#view-table").hidden = v !== "table";
  document
    .querySelectorAll(".tab")
    .forEach((b) => b.classList.toggle("active", b.dataset.view === v));
  window.scrollTo(0, 0);
}

/* ---------- form ---------- */
const form = $("#tip-form");
const status = (msg, bad) => {
  const s = $("#status");
  s.textContent = msg;
  s.classList.toggle("error", !!bad);
};
const todayIso = () => iso(new Date());

const clearAmounts = () =>
  form.querySelectorAll("input[type=number]").forEach((i) => (i.value = ""));

let defaultDate = todayIso(); // the "today" the form last defaulted to
let dirty = false; // amounts typed but not saved yet
let filled = false; // amounts came from a saved day

function resetDate() {
  defaultDate = todayIso();
  $("#date").value = defaultDate;
  syncForm();
}
form.addEventListener("reset", () => {
  status("");
  dirty = filled = false;
  setTimeout(resetDate);
});
form.querySelectorAll("input[type=number]").forEach((i) =>
  i.addEventListener("input", () => {
    dirty = true;
  }),
);

// Match the form to the chosen date. A saved day always shows its saved
// amounts, so saving again can't silently blank them out.
function syncForm() {
  const e = entries.find((x) => x.date === $("#date").value);
  $("#existing-note").hidden = !e;
  $("#delete-btn").hidden = !e;
  if (e) {
    if (dirty) status("Showing the amounts already saved for this day.");
    fillForm(e);
    filled = true;
    dirty = false;
  } else if (filled) {
    clearAmounts();
    filled = dirty = false;
  }
}
$("#date").addEventListener("change", () => {
  status("");
  syncForm();
});
function fillForm(e) {
  $("#venmo-tips").value = e.venmo || "";
  $("#cash-tips").value = e.cash || "";
  $("#commission").value = e.comm || "";
}

// A phone can keep this tab open for days, so move to the new day on return.
document.addEventListener("visibilitychange", () => {
  if (document.hidden || defaultDate === todayIso()) return;
  const oldWeek = startOfWeek(new Date(defaultDate + "T00:00:00"));
  if (iso(weekStart) === iso(oldWeek)) weekStart = startOfWeek(new Date());
  if (!dirty && $("#date").value === defaultDate) {
    status("");
    resetDate();
  }
  render();
});

form.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const btn = form.querySelector("[type=submit]");
  btn.disabled = true;
  try {
    if (!loaded) {
      // Without the saved days we can't tell if this would overwrite one.
      await load();
      if (filled) {
        btn.disabled = false;
        return;
      }
    }
    await api("save", {
      date: $("#date").value,
      venmo: $("#venmo-tips").value || 0,
      cash: $("#cash-tips").value || 0,
      commission: $("#commission").value || 0,
    });
    const saved = $("#date").value;
    dirty = false;
    await load();
    status(`Saved ${fmt(new Date(saved + "T00:00:00"))}.`);
  } catch (e) {
    status(e.message, true);
  }
  btn.disabled = false;
});

$("#delete-btn").addEventListener("click", async () => {
  if (!confirm("Delete this day?")) return;
  try {
    await api("delete", { date: $("#date").value });
    dirty = false;
    await load();
    status("Day deleted.");
  } catch (e) {
    status(e.message, true);
  }
});

/* ---------- weekly table ---------- */
$("#prev-week").onclick = () => {
  weekStart.setDate(weekStart.getDate() - 7);
  render();
};
$("#next-week").onclick = () => {
  weekStart.setDate(weekStart.getDate() + 7);
  render();
};
$("#year-select").addEventListener("change", (e) => {
  pickedYear = e.target.value;
  render();
});
$("#week-body").addEventListener("click", (e) => {
  const tr = e.target.closest("tr[data-date]");
  if (!tr) return;
  $("#date").value = tr.dataset.date;
  dirty = false;
  status("");
  syncForm();
  showView("form");
});

function render() {
  const end = new Date(weekStart);
  end.setDate(end.getDate() + 6);
  $("#week-range").textContent = `${fmt(weekStart)} - ${fmt(end)}`;

  const byDate = Object.fromEntries(entries.map((e) => [e.date, e]));
  const week = [];
  $("#week-body").innerHTML = [...Array(7)]
    .map((_, i) => {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      const e = byDate[iso(d)];
      const label = `${DAYS[d.getDay()]} ${d.getMonth() + 1}/${d.getDate()}`;
      if (!e)
        return `<tr class="empty"><td>${label}</td><td>–</td><td>–</td><td>–</td></tr>`;
      week.push(e);
      return `<tr class="has" data-date="${e.date}"><td>${label}</td><td>${money(e.venmo)}</td><td>${money(e.cash)}</td><td>${money(e.comm)}</td></tr>`;
    })
    .join("");

  const w = sum(week);
  $("#week-foot").innerHTML =
    `<tr><td>Total</td><td>${money(week.reduce((a, e) => a + e.venmo, 0))}</td><td>${money(week.reduce((a, e) => a + e.cash, 0))}</td><td>${money(w.comm)}</td></tr>`;
  $("#stats").innerHTML = [
    ["Weekly tips", money(w.tips)],
    ["Weekly commission", money(w.comm)],
  ]
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
    .join("");

  const thisYear = String(new Date().getFullYear());
  const years = [
    ...new Set([thisYear, ...entries.map((e) => e.date.slice(0, 4))]),
  ].sort().reverse();
  const year = years.includes(pickedYear) ? pickedYear : thisYear;
  $("#year-select").innerHTML = years
    .map((y) => `<option${y === year ? " selected" : ""}>${y}</option>`)
    .join("");
  const all = sum(entries),
    yr = sum(entries.filter((e) => e.date.startsWith(year)));
  $("#totals-body").innerHTML =
    `<tr><td>${year}</td><td>${money(yr.tips)}</td><td>${money(yr.comm)}</td></tr>` +
    `<tr><td>All time</td><td>${money(all.tips)}</td><td>${money(all.comm)}</td></tr>`;
}

/* ---------- start ---------- */
resetDate();
load().catch((e) => status(e.message, true));
