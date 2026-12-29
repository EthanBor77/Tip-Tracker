const $ = (s) => document.querySelector(s);
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
let pin = localStorage.getItem("tt-pin") || "";
let entries = [];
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
  render();
  checkExisting();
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

function resetDate() {
  $("#date").value = todayIso();
  checkExisting();
}
form.addEventListener("reset", () => {
  status("");
  setTimeout(resetDate);
});

function checkExisting() {
  const e = entries.find((x) => x.date === $("#date").value);
  $("#existing-note").hidden = !e;
  $("#delete-btn").hidden = !e;
  return e;
}
$("#date").addEventListener("change", () => {
  const e = checkExisting();
  if (e) fillForm(e);
});
function fillForm(e) {
  $("#venmo-tips").value = e.venmo || "";
  $("#cash-tips").value = e.cash || "";
  $("#commission").value = e.comm || "";
}

form.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const btn = form.querySelector("[type=submit]");
  btn.disabled = true;
  try {
    await api("save", {
      date: $("#date").value,
      venmo: $("#venmo-tips").value || 0,
      cash: $("#cash-tips").value || 0,
      commission: $("#commission").value || 0,
    });
    const saved = $("#date").value;
    await load();
    status(`Saved ${fmt(new Date(saved + "T00:00:00"))}.`);
    form.querySelectorAll("input[type=number]").forEach((i) => (i.value = ""));
  } catch (e) {
    status(e.message, true);
  }
  btn.disabled = false;
});

$("#delete-btn").addEventListener("click", async () => {
  if (!confirm("Delete this day?")) return;
  try {
    await api("delete", { date: $("#date").value });
    form.querySelectorAll("input[type=number]").forEach((i) => (i.value = ""));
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
$("#week-body").addEventListener("click", (e) => {
  const tr = e.target.closest("tr[data-date]");
  if (!tr) return;
  $("#date").value = tr.dataset.date;
  fillForm(entries.find((x) => x.date === tr.dataset.date));
  checkExisting();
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

  const year = String(new Date().getFullYear());
  const all = sum(entries),
    yr = sum(entries.filter((e) => e.date.startsWith(year)));
  $("#totals-body").innerHTML =
    `<tr><td>This year</td><td>${money(yr.tips)}</td><td>${money(yr.comm)}</td></tr>` +
    `<tr><td>All time</td><td>${money(all.tips)}</td><td>${money(all.comm)}</td></tr>`;
}

/* ---------- start ---------- */
resetDate();
load().catch((e) => status(e.message, true));
