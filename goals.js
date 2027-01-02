"use strict";

// Year goals: weekly targets per person, with one square per week of the year.
let goalYear = null;
const chosenWeek = {};

const round = (number) => Math.round(number * 100) / 100;
const showNumber = (number) => number.toLocaleString(LOCALE, { maximumFractionDigits: 2, useGrouping: false });
const readNumber = (text) => Number(text.trim().replace(",", "."));

function weekResult(goal, monday, entries) {
  const total = round(entries.filter((entry) => entry.goal_id === goal.id && weekStart(entry.done_on) === monday).reduce((sum, { amount }) => sum + amount, 0));
  const state = monday < weekStart(goal.starts_on) ? "off"
    : total > goal.target ? "over"
    : total === goal.target ? "done"
    : monday > today() ? "future"
    : monday === weekStart(today()) ? "current" : "missed";
  return { total, state };
}

function describeWeek(goal, { total, state }) {
  if (state === "off") return t("Not counted. This goal starts on {0}.", showDate(goal.starts_on));
  if (state === "over") return t("Done, {0} {1} extra", showNumber(total - goal.target), goal.unit);
  if (state === "done") return t("Done");
  if (state === "missed") return t("Missed by {0} {1}", showNumber(goal.target - total), goal.unit);
  if (state === "current") return t("{0} {1} to go", showNumber(goal.target - total), goal.unit);
  return t("Still to come");
}

function goalCard(goal, entries) {
  const card = el("section", "goal"), head = el("div", "section-head"), edit = el("button", "text", t("Edit"));
  const thisWeek = weekStart(today()), monday = chosenWeek[goal.id] ?? thisWeek;
  const result = weekResult(goal, monday, entries);

  edit.setAttribute("aria-label", t("Edit {0}", goal.name));
  edit.onclick = () => openGoal(goal);
  head.append(el("h2", "", goal.name), el("span", "target", t("{0} {1} a week", showNumber(goal.target), goal.unit)), edit);

  const week = el("div", "week"), line = el("p", "week-total"), bar = el("div", `bar ${result.state}`), fill = el("i");
  const dates = el("p", "note week-dates", t(monday === thisWeek ? "This week, {0} to {1}" : "{0} to {1}", showDate(monday), showDate(addDays(monday, 6))));
  const chooseWeek = (chosen) => {
    if (chosen === monday || chosen === thisWeek) delete chosenWeek[goal.id];
    else chosenWeek[goal.id] = chosen;
    renderGoals();
  };
  if (monday !== thisWeek) {
    const back = el("button", "text", t("Back to this week"));
    back.onclick = () => chooseWeek(thisWeek);
    dates.append(back);
  }
  week.append(dates);
  line.append(el("strong", "", showNumber(result.total)), t(" of {0} {1}", showNumber(goal.target), goal.unit));
  fill.style.width = `${Math.min(100, result.total / goal.target * 100)}%`;
  bar.append(fill);
  week.append(line, bar, el("p", `verdict ${result.state}`, describeWeek(goal, result)));

  const list = el("ul", "entries");
  list.append(...entries.filter((entry) => entry.goal_id === goal.id && weekStart(entry.done_on) === monday)
    .sort((a, b) => a.done_on.localeCompare(b.done_on)).map((entry) => {
      const li = el("li"), button = el("button");
      button.append(el("span", "", showDate(entry.done_on, { weekday: "long", day: "numeric", month: "short" })), el("span", "", `${showNumber(entry.amount)} ${goal.unit}`));
      button.onclick = () => openEntry(goal, entry);
      li.append(button);
      return li;
    }));

  const add = el("button", "primary", t("Add {0}", goal.unit));
  add.setAttribute("aria-label", t("Add {0} to {1}", goal.unit, goal.name));
  // Nothing can be done in the future yet, so from this week on the day is today.
  add.onclick = () => openEntry(goal, { done_on: monday >= thisWeek ? today() : addDays(monday, 6) });

  const results = weeksOf(goalYear).map((each) => ({ monday: each, ...weekResult(goal, each, entries) }));
  const count = (...states) => results.filter(({ state }) => states.includes(state)).length;
  const grid = el("div", "weeks");
  grid.append(...results.map(({ monday: each, total, state }, index) => {
    const square = el("button", `square ${state}`, { done: "✓", over: "+", missed: "×" }[state] ?? "");
    square.setAttribute("aria-label", `${t("Week {0}, from {1}", index + 1, showDate(each))}: ${showNumber(total)} ${goal.unit}. ${describeWeek(goal, { total, state })}`);
    square.setAttribute("aria-pressed", each === monday);
    if (state === "missed" || state === "current") square.style.setProperty("--part", `${Math.min(100, total / goal.target * 100)}%`);
    // A second tap on the same week goes back to this week.
    square.onclick = () => chooseWeek(each);
    return square;
  }));
  card.append(head, week, list, add, grid,
    el("p", "note", t("{0}: {1} done, {2} of them with extra, {3} missed", goalYear, count("done", "over"), count("over"), count("missed"))));
  return card;
}

function renderGoals() {
  const { people, goals, goal_entries: entries } = familyView();
  const mine = (person) => goals.filter((goal) => goal.person_id === person.id).sort((a, b) => a.name.localeCompare(b.name));
  const reached = (list) => list.filter((goal) => ["done", "over"].includes(weekResult(goal, weekStart(today()), entries).state)).length;
  const started = goals.filter((goal) => weekStart(goal.starts_on) <= today());
  setSummary("goals", started.length ? `${reached(started)}/${started.length}` : "", started.length ? t("this week") : t("Weekly goals"));
  renderPeople("goals", (person) => {
    const list = mine(person), active = list.filter((goal) => started.includes(goal));
    return active.length ? t("{0} of {1} done this week", reached(active), active.length)
      : list.length ? list.length === 1 ? t("1 goal, not started yet") : t("{0} goals, not started yet", list.length) : t("No goals yet");
  });

  const { page, person } = openPerson();
  if (page !== "goals" || !person) return;
  const list = mine(person);
  const firstStart = list.map((goal) => goal.starts_on).sort()[0] ?? today();
  goalYear ??= weekYear(weekStart(firstStart > today() ? firstStart : today()));
  $("goals-year").textContent = goalYear;
  $("goals-year-nav").hidden = $("goals-key").hidden = !list.length;
  $("goals-empty").hidden = list.length > 0;
  $("goals-list").replaceChildren(...list.map((goal) => goalCard(goal, entries)));
}

function moveYear(step) {
  goalYear += step;
  renderGoals();
}
$("goals-previous").onclick = () => moveYear(-1);
$("goals-next").onclick = () => moveYear(1);

/* ---------- Add or change what was done ---------- */

let editedEntry;
function openEntry(goal, entry) {
  editedEntry = { goal_id: goal.id, ...entry };
  $("entry-title").textContent = goal.name;
  $("entry-unit").textContent = t("How many {0}?", goal.unit);
  $("entry-amount").value = entry.amount ?? "";
  $("entry-date").value = entry.done_on;
  $("entry-date").max = today();
  $("entry-delete").hidden = !entry.id;
  $("entry-error").textContent = "";
  markDay();
  $("entry-editor").showModal();
  $("entry-amount").focus();
}
const markDay = wireDays("entry");
$("entry-form").onsubmit = (event) => {
  event.preventDefault();
  const amount = round(readNumber($("entry-amount").value));
  if (!(amount > 0)) { $("entry-error").textContent = t("Enter a number above 0."); return; }
  if (!$("entry-date").value || $("entry-date").value > today()) { $("entry-error").textContent = t("Choose today or an earlier day."); return; }
  $("entry-editor").close();
  chosenWeek[editedEntry.goal_id] = weekStart($("entry-date").value);
  goalYear = Math.max(goalYear, weekYear(chosenWeek[editedEntry.goal_id]));
  changeFamily("goal_entries", "upsert", { id: crypto.randomUUID(), ...editedEntry, amount, done_on: $("entry-date").value });
};
$("entry-delete").onclick = () => {
  const entry = editedEntry;
  $("entry-editor").close();
  changeFamily("goal_entries", "delete", entry);
  toast(t("Deleted"), () => changeFamily("goal_entries", "upsert", entry));
};

/* ---------- Add or change a goal ---------- */

let editedGoal;
function openGoal(goal) {
  editedGoal = goal;
  $("goal-title").textContent = goal.id ? t("Edit goal") : t("New goal");
  $("goal-name").value = goal.name ?? "";
  $("goal-target").value = goal.target ?? "";
  $("goal-unit").value = goal.unit ?? "";
  $("goal-start").value = goal.starts_on;
  $("goal-delete").hidden = $("goal-hint").hidden = !goal.id;
  $("goal-error").textContent = "";
  $("goal-editor").showModal();
}
$("goal-new").onclick = () => openGoal({ person_id: openPerson().person.id, starts_on: weekStart(today()) });
$("goal-form").onsubmit = (event) => {
  event.preventDefault();
  const target = round(readNumber($("goal-target").value));
  if (!(target > 0)) { $("goal-error").textContent = t("Enter an amount above 0."); return; }
  $("goal-editor").close();
  goalYear = null;
  changeFamily("goals", "upsert", {
    id: crypto.randomUUID(), ...editedGoal, target,
    name: $("goal-name").value.trim(), unit: $("goal-unit").value.trim(), starts_on: $("goal-start").value,
  });
};
$("goal-delete").onclick = () => {
  if (!confirm(t("Delete \"{0}\" and everything logged for it?", editedGoal.name))) return;
  $("goal-editor").close();
  changeFamily("goals", "delete", editedGoal);
};
