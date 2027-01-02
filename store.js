"use strict";

// Shared data for Goals, Reading, Weight and Medicines: a saved copy on the phone, plus changes not yet sent.
const TABLES = ["people", "books", "goals", "goal_entries", "weights", "weight_goals", "medicines"];
const noRows = () => Object.fromEntries(TABLES.map((table) => [table, []]));
const family = {
  rows: { ...noRows(), ...load("family.rows", {}) },
  versions: load("family.versions", {}),
  queue: load("family.queue", []),
  problem: "",
  syncing: false,
  again: false,
};

function saveFamily() {
  localStorage.setItem("family.queue", JSON.stringify(family.queue));
  try {
    localStorage.setItem("family.rows", JSON.stringify(family.rows));
    localStorage.setItem("family.versions", JSON.stringify(family.versions));
  } catch (error) {
    // Phone storage is full. The data is still in the database and is downloaded again next time.
    console.error(error);
    localStorage.removeItem("family.versions");
  }
}

function applyFamily(rows, { table, type, row }) {
  const others = rows[table].filter(({ id }) => id !== row.id);
  const changed = { ...rows, [table]: type === "delete" ? others : [...others, row] };
  if (table === "goals" && type === "delete") changed.goal_entries = rows.goal_entries.filter(({ goal_id }) => goal_id !== row.id);
  return changed;
}
const familyView = () => family.queue.reduce(applyFamily, family.rows);

function changeFamily(table, type, row) {
  family.queue.push({ table, type, row });
  saveFamily();
  renderFamily();
  syncFamily();
}

async function downloadTable(table) {
  const rows = [];
  // The database hands out at most 1000 rows at a time.
  for (;;) {
    const { data, error } = await db.from(table).select("*").order("id").range(rows.length, rows.length + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

async function syncFamily() {
  if (!db || !load("signedIn", false)) return;
  if (family.syncing) { family.again = true; return; }
  family.syncing = true;
  try {
    while (family.queue.length) {
      const change = family.queue[0];
      const { error } = change.type === "delete"
        ? await db.from(change.table).delete().eq("id", change.row.id)
        : await db.from(change.table).upsert(change.row);
      // 22xxx and 23xxx mean the database refused the data itself, so retrying can never work.
      const refused = error && /^2[23]/.test(error.code);
      if (error && !refused) throw error;
      if (refused) toast(t("A change could not be saved"));
      else family.rows = applyFamily(family.rows, change);
      family.queue.shift();
      saveFamily();
    }
    const { data: versions, error } = await db.rpc("family_versions");
    if (error) throw error;
    for (const table of TABLES.filter((name) => versions[name] !== family.versions[name])) {
      family.rows[table] = await downloadTable(table);
      family.versions[table] = versions[table];
    }
    saveFamily();
    family.problem = "";
    requestMedicines();
  } catch (error) {
    console.error(error);
    family.problem = error.code === "PGRST202" ? t("Not set up yet: run goals-reading.sql in Supabase")
      : error.code ? t("Not synced ({0})", error.message) : t("Offline");
  } finally {
    family.syncing = false;
    renderFamily();
    if (family.again) { family.again = false; syncFamily(); }
  }
}

const describeWaiting = ({ length }) => !length ? "" : length === 1 ? t(". 1 change waiting") : t(". {0} changes waiting", length);
function familyStatus() {
  return !db ? t("Sharing is not set up yet.") : family.problem ? family.problem + describeWaiting(family.queue) : t("Up to date");
}

/* ---------- Dates, always as "2027-01-31" ---------- */

const today = () => new Date().toLocaleDateString("sv-SE");
const addDays = (date, days) => new Date(Date.parse(date) + days * 864e5).toISOString().slice(0, 10);
// The same day some months later, or the last day of a shorter month.
function addMonths(date, months) {
  const first = new Date(`${date.slice(0, 7)}-01`);
  first.setUTCMonth(first.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return addDays(first.toISOString().slice(0, 10), Math.min(Number(date.slice(8)), lastDay) - 1);
}
const weekStart = (date) => addDays(date, -((new Date(date).getUTCDay() + 6) % 7));
// A week belongs to the year that holds its Thursday, so years have 52 or 53 whole weeks.
const weekYear = (monday) => Number(addDays(monday, 3).slice(0, 4));
const showDate = (date, options = { day: "numeric", month: "long" }) => new Date(date).toLocaleDateString(LOCALE, { timeZone: "UTC", ...options });

function weeksOf(year) {
  const weeks = [weekStart(`${year}-01-04`)];
  while (weekYear(addDays(weeks.at(-1), 7)) === year) weeks.push(addDays(weeks.at(-1), 7));
  return weeks;
}

// A date field with shortcut buttons: #name-days holds the buttons, #name-date the field.
function wireDays(name, changed = () => {}) {
  const mark = () => {
    for (const button of $(`${name}-days`).children) button.setAttribute("aria-pressed", addDays(today(), -button.dataset.ago) === $(`${name}-date`).value);
    changed();
  };
  for (const button of $(`${name}-days`).children) button.onclick = () => { $(`${name}-date`).value = addDays(today(), -button.dataset.ago); mark(); };
  $(`${name}-date`).onchange = mark;
  return mark;
}

/* ---------- Screens shared by Goals, Reading and Weight: first a tile per person, then that person ---------- */

function openPerson() {
  const [page, id] = location.hash.slice(1).split("/");
  return { page, person: familyView().people.find((person) => person.id === id) };
}

function renderPeople(page, describe) {
  const { page: open, person } = openPerson();
  $(`${page}-title`).textContent = person && open === page ? person.name : $(`${page}-title`).dataset.title;
  $(`${page}-back`).href = person ? `#${page}` : "#";
  $(`${page}-back`).setAttribute("aria-label", person ? t("Back to names") : t("Back to Home"));
  $(`${page}-people`).hidden = Boolean(person);
  $(`${page}-person`).hidden = !person;
  $(`${page}-status`).textContent = familyStatus();
  $(`${page}-people`).replaceChildren(...familyView().people.sort((a, b) => a.position - b.position).map((each) => {
    const tile = el("a", `tile ${page}`), words = el("span", "tile-words");
    tile.href = `#${page}/${each.id}`;
    words.append(el("strong", "", each.name), el("span", "", describe(each)));
    tile.append(el("span", "initial", each.name[0]), words);
    return tile;
  }));
}

function renderFamily() {
  renderGoals();
  renderReading();
  renderWeight();
  renderMedicines();
  renderMessages();
  if (location.hash.length < 2) renderHome();
}
