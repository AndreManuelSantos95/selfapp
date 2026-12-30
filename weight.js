"use strict";

// Weight: one weight per person per day, a goal, and a chart over time.
const RANGES = { 91: "3 months", 365: "1 year", 36500: "All" };
let weightRange = 91;
let allWeights = false;
const showKg = (kg) => `${kg.toFixed(1)} kg`;

function describeAgo(date) {
  const days = Math.round((Date.parse(today()) - Date.parse(date)) / 864e5);
  return days === 0 ? "today" : days === 1 ? "yesterday" : days < 14 ? `${days} days ago` : `on ${showDate(date)}`;
}

function svg(tag, attributes, text) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

function drawWeights(points, goal) {
  const width = Math.max(280, $("weight-chart").clientWidth), height = 230, left = 40, right = 14, top = 14, bottom = 28;
  const values = [...points.map(({ kg }) => kg), ...goal ? [goal.kg] : []];
  const step = [1, 2, 5, 10, 20, 50, 100].find((size) => (Math.max(...values) - Math.min(...values)) / size <= 4) ?? 100;
  const low = Math.floor((Math.min(...values) - step * 0.2) / step) * step, high = Math.ceil((Math.max(...values) + step * 0.2) / step) * step;
  const first = Date.parse(points[0].measured_on), last = Date.parse(points.at(-1).measured_on);
  const x = (date) => first === last ? (left + width - right) / 2 : left + (Date.parse(date) - first) / (last - first) * (width - left - right);
  const y = (kg) => top + (high - kg) / (high - low) * (height - top - bottom);
  const chart = svg("svg", { viewBox: `0 0 ${width} ${height}`, height, role: "img", "aria-label": `Weight from ${showDate(points[0].measured_on)} to ${showDate(points.at(-1).measured_on)}, from ${showKg(points[0].kg)} to ${showKg(points.at(-1).kg)}` });

  for (let kg = low; kg <= high; kg += step) {
    chart.append(svg("line", { class: "grid", x1: left, x2: width - right, y1: y(kg), y2: y(kg) }), svg("text", { x: left - 8, y: y(kg) + 4, "text-anchor": "end" }, kg));
  }
  const dates = { day: "numeric", month: "short", ...last - first > 330 * 864e5 && { year: "2-digit" } };
  chart.append(svg("text", { x: first === last ? x(points[0].measured_on) : left, y: height - 6, "text-anchor": first === last ? "middle" : "start" }, showDate(points[0].measured_on, dates)));
  if (first !== last) chart.append(svg("text", { x: width - right, y: height - 6, "text-anchor": "end" }, showDate(points.at(-1).measured_on, dates)));
  const { under, chart: along, end, goalName = "Goal" } = currentDesign(), measures = { points, goal, x, y, width, height, bottom };
  const draw = (drawing) => { chart.append(svg("g", {})); chart.lastElementChild.innerHTML = drawing; };
  // Behind the grid labels, so nothing becomes unreadable.
  if (under) { draw(under(measures)); chart.prepend(chart.lastElementChild); }
  if (goal) {
    chart.append(svg("line", { class: "goal-line", x1: left, x2: width - right, y1: y(goal.kg), y2: y(goal.kg) }));
    // Above the line, unless the label would leave the chart.
    chart.append(svg("text", { class: "goal-label", x: left + 6, y: y(goal.kg) + (y(goal.kg) - top < 20 ? 16 : -6) }, `${goalName} ${showKg(goal.kg)}`));
  }
  chart.append(svg("polyline", { points: points.map(({ measured_on: date, kg }) => `${x(date)},${y(kg)}`).join(" ") }));
  if (points.length <= 40) chart.append(...points.map(({ measured_on: date, kg }) => svg("circle", { cx: x(date), cy: y(kg), r: 4 })));

  if (along) draw(along(measures));
  if (end) draw(end(x(points.at(-1).measured_on), y(points.at(-1).kg)));

  const guide = svg("line", { class: "guide", y1: top, y2: height - bottom }), dot = svg("circle", { class: "chosen", r: 6 });
  chart.append(guide, dot);
  const choose = (point) => {
    guide.setAttribute("x1", x(point.measured_on));
    guide.setAttribute("x2", x(point.measured_on));
    dot.setAttribute("cx", x(point.measured_on));
    dot.setAttribute("cy", y(point.kg));
    // The latest weight already has its own drawing in some designs.
    dot.setAttribute("visibility", end && point === points.at(-1) ? "hidden" : "visible");
    guide.setAttribute("visibility", dot.getAttribute("visibility"));
    $("weight-chosen").textContent = `${showDate(point.measured_on, { day: "numeric", month: "long", year: "numeric" })}: ${showKg(point.kg)}`;
  };
  const follow = ({ clientX }) => {
    const box = chart.getBoundingClientRect(), at = (clientX - box.left) * width / box.width;
    choose(points.reduce((best, point) => Math.abs(x(point.measured_on) - at) < Math.abs(x(best.measured_on) - at) ? point : best));
  };
  chart.onpointerdown = follow;
  chart.onpointermove = follow;
  choose(points.at(-1));
  $("weight-chart").replaceChildren(chart);
}

function renderWeight() {
  const { weights, weight_goals: goals } = familyView();
  const of = (person) => weights.filter((weight) => weight.person_id === person.id).sort((a, b) => a.measured_on.localeCompare(b.measured_on));
  const latest = weights.map((weight) => weight.measured_on).sort().at(-1);
  setSummary("weight", "", latest ? `Added ${describeAgo(latest)}` : "Weight over time");
  renderPeople("weight", (person) => of(person).length ? `Last added ${describeAgo(of(person).at(-1).measured_on)}` : "No weight yet");

  const { page, person } = openPerson();
  if (page !== "weight" || !person) return;
  // Before the database has the weight tables, a change could never be sent.
  $("weight-missing").hidden = "weights" in family.versions;
  $("weight-ready").hidden = !$("weight-missing").hidden;

  const mine = of(person), now = mine.at(-1), goal = goals.find(({ id }) => id === person.id);
  $("weight-now").hidden = !now;
  $("weight-empty").hidden = Boolean(now);
  $("weight-goal-open").textContent = goal ? `Goal ${showKg(goal.kg)}` : "Set a goal";
  $("weight-history").hidden = !now;
  if (!now) return;

  const month = mine.filter(({ measured_on: date }) => date >= addDays(now.measured_on, -30))[0];
  const change = round(now.kg - month.kg), distance = goal && round(now.kg - goal.kg);
  $("weight-kg").textContent = now.kg.toFixed(1);
  $("weight-hero").innerHTML = currentDesign().hero?.(now.kg) ?? "";
  $("weight-when").textContent = `Weighed ${describeAgo(now.measured_on)}`;
  $("weight-change").textContent = [
    goal && (distance === 0 ? "At the goal" : `${showKg(Math.abs(distance))} ${distance > 0 ? "above" : "below"} the goal`),
    month !== now && (change === 0 ? `No change since ${showDate(month.measured_on)}` : `${showKg(Math.abs(change))} ${change > 0 ? "more" : "less"} than on ${showDate(month.measured_on)}`),
  ].filter(Boolean).join(". ");

  $("weight-ranges").replaceChildren(...Object.entries(RANGES).map(([days, name]) => {
    const button = el("button", "", name);
    button.setAttribute("aria-pressed", weightRange === Number(days));
    button.onclick = () => { weightRange = Number(days); renderWeight(); };
    return button;
  }));
  // Always keeps the latest weight, even if it is older than the chosen range.
  drawWeights(mine.filter((weight) => weight === now || weight.measured_on >= addDays(today(), -weightRange)), goal);

  $("weight-list").replaceChildren(...mine.toReversed().slice(0, allWeights ? undefined : 7).map((weight) => {
    const li = el("li"), button = el("button");
    button.append(el("span", "", showDate(weight.measured_on, { weekday: "short", day: "numeric", month: "long", year: "numeric" })), el("span", "", showKg(weight.kg)));
    button.onclick = () => openWeight(weight);
    li.append(button);
    return li;
  }));
  $("weight-more").hidden = mine.length <= 7;
  $("weight-more").textContent = allWeights ? "Show fewer" : `Show all ${mine.length}`;
}
$("weight-more").onclick = () => { allWeights = !allWeights; renderWeight(); };
addEventListener("resize", renderWeight);

/* ---------- Add or change a weight ---------- */

let editedWeight;
const weightOn = (date) => familyView().weights.find((weight) => weight.person_id === openPerson().person.id && weight.measured_on === date);
const markWeightDay = wireDays("weight", () => {
  const known = weightOn($("weight-date").value);
  $("weight-hint").textContent = known && known.id !== editedWeight?.id ? `Replaces ${showKg(known.kg)} on this day.` : "";
});
function openWeight(weight) {
  editedWeight = weight;
  $("weight-dialog-title").textContent = weight ? "Change weight" : "Add weight";
  $("weight-amount").value = weight?.kg ?? "";
  $("weight-date").value = weight?.measured_on ?? today();
  $("weight-date").max = today();
  $("weight-delete").hidden = !weight;
  $("weight-error").textContent = "";
  markWeightDay();
  $("weight-editor").showModal();
  $("weight-amount").focus();
}
$("weight-add").onclick = () => openWeight();

function readKg(input, error) {
  const kg = Math.round(readNumber($(input).value) * 10) / 10;
  $(error).textContent = kg >= 2 && kg <= 400 ? "" : "Enter a weight in kg, like 78.4.";
  return $(error).textContent ? null : kg;
}
$("weight-form").onsubmit = (event) => {
  event.preventDefault();
  const kg = readKg("weight-amount", "weight-error"), date = $("weight-date").value, { person } = openPerson();
  if (kg === null) return;
  if (!date || date > today()) { $("weight-error").textContent = "Choose today or an earlier day."; return; }
  $("weight-editor").close();
  if (editedWeight && editedWeight.measured_on !== date) changeFamily("weights", "delete", editedWeight);
  changeFamily("weights", "upsert", { id: `${person.id} ${date}`, person_id: person.id, measured_on: date, kg });
};
$("weight-delete").onclick = () => {
  const weight = editedWeight;
  $("weight-editor").close();
  changeFamily("weights", "delete", weight);
  toast("Weight deleted", () => changeFamily("weights", "upsert", weight));
};

/* ---------- Goal ---------- */

const weightGoal = () => familyView().weight_goals.find(({ id }) => id === openPerson().person.id);
$("weight-goal-open").onclick = () => {
  $("weight-goal-kg").value = weightGoal()?.kg ?? "";
  $("weight-goal-delete").hidden = !weightGoal();
  $("weight-goal-error").textContent = "";
  $("weight-goal-editor").showModal();
};
$("weight-goal-form").onsubmit = (event) => {
  event.preventDefault();
  const kg = readKg("weight-goal-kg", "weight-goal-error");
  if (kg === null) return;
  $("weight-goal-editor").close();
  changeFamily("weight_goals", "upsert", { id: openPerson().person.id, kg });
};
$("weight-goal-delete").onclick = () => {
  $("weight-goal-editor").close();
  changeFamily("weight_goals", "delete", weightGoal());
};
