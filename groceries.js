"use strict";

// Groceries: the shared shopping list. Uses the shared helpers in app.js.

/* ---------- Data: last known server list + changes not yet sent ---------- */

let items = load("grocery.items", {});
let queue = load("grocery.queue", []);
let syncing = false, syncAgain = false, lastSync = null, problem = "", channel = null;

function persist() {
  localStorage.setItem("grocery.items", JSON.stringify(items));
  localStorage.setItem("grocery.queue", JSON.stringify(queue));
}

const keyOf = (name) => name.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();

// Must behave the same as grocery_apply() in supabase/schema.sql
function applyOps(target, ops) {
  for (const { type, ...op } of ops) {
    const old = target[op.key];
    if (type === "add") target[op.key] = { ...old, ...op, state: "needed", times_added: (old?.times_added ?? 0) + 1 };
    else if (type === "set" && old) target[op.key] = { ...old, ...op };
    else if (type === "delete") delete target[op.key];
  }
  return target;
}
const view = () => applyOps({ ...items }, queue);

function change(...ops) {
  queue.push(...ops);
  if (!db) { applyOps(items, queue); queue = []; }
  persist();
  render();
  sync();
}

async function sync() {
  if (!db || !load("signedIn", false)) return;
  if (syncing) { syncAgain = true; return; }
  syncing = true;
  try {
    const { data: { session }, error: authError } = await db.auth.getSession();
    if (!session) {
      if (!authError) return showLogin();
      throw authError;
    }
    if (queue.length) {
      const sent = queue.slice();
      const { error } = await db.rpc("grocery_apply", { ops: sent });
      // 22xxx and 23xxx mean the database refused the data itself, so retrying can never work.
      const refused = error && /^2[23]/.test(error.code);
      if (error && !refused) throw error;
      if (!refused) applyOps(items, sent);
      queue.splice(0, sent.length);
      persist();
      if (refused) toast(t("A change could not be saved"));
    }
    const { data, error } = await db.from("grocery_items").select("key,name,quantity,note,state,times_added");
    if (error) throw error;
    items = Object.fromEntries(data.map((item) => [item.key, item]));
    persist();
    lastSync = new Date();
    problem = "";
  } catch (error) {
    console.error(error);
    problem = error.code ? t("Not synced ({0})", error.message) : t("Offline");
  } finally {
    syncing = false;
    render();
    if (syncAgain) { syncAgain = false; sync(); }
  }
}

function listen() {
  if (channel) return;
  channel = db.channel("family")
    .on("postgres_changes", { event: "*", schema: "public", table: "grocery_items" }, sync)
    .on("postgres_changes", { event: "*", schema: "public", table: "people" }, syncFamily)
    .on("postgres_changes", { event: "*", schema: "public", table: "books" }, syncFamily)
    .on("postgres_changes", { event: "*", schema: "public", table: "goals" }, syncFamily)
    .on("postgres_changes", { event: "*", schema: "public", table: "goal_entries" }, syncFamily)
    .on("postgres_changes", { event: "*", schema: "public", table: "weights" }, syncFamily)
    .on("postgres_changes", { event: "*", schema: "public", table: "weight_goals" }, syncFamily)
    .on("postgres_changes", { event: "*", schema: "public", table: "medicines" }, syncFamily)
    .subscribe();
}

/* ---------- Screen ---------- */

function row(item) {
  const li = el("li"), tick = el("button", "tick"), body = el("button", "item"), words = el("span", "words");
  const bought = item.state === "bought";
  tick.append(el("i"));
  tick.setAttribute("role", "checkbox");
  tick.setAttribute("aria-checked", bought);
  tick.setAttribute("aria-label", item.name);
  tick.onclick = () => change({ type: "set", key: item.key, state: bought ? "needed" : "bought" });
  words.append(el("span", "name", item.name));
  if (item.note) words.append(el("span", "note", item.note));
  body.append(words);
  if (item.quantity) body.append(el("span", "qty", item.quantity));
  body.onclick = () => openEditor(item);
  li.append(tick, body);
  return li;
}

function addAgain(item) {
  change({ type: "add", key: item.key, name: item.name, quantity: item.quantity, note: item.note });
}

function render() {
  const all = Object.values(view()).sort((a, b) => a.name.localeCompare(b.name));
  const inState = (state) => all.filter((item) => item.state === state);
  const needed = inState("needed"), bought = inState("bought");
  const usuals = inState("off").sort((a, b) => b.times_added - a.times_added);

  $("needed").replaceChildren(...needed.map(row));
  $("bought").replaceChildren(...bought.map(row));
  $("count").textContent = needed.length ? t("{0} to buy", needed.length) : "";
  setSummary("groceries", needed.length || "", needed.length ? t("to buy") : t("Nothing to buy"));
  $("empty").hidden = needed.length + bought.length > 0;
  $("empty").textContent = usuals.length ? t("Nothing to buy. Add an item above, or tap a usual item below.") : t("Nothing to buy. Add your first item above.");
  $("bought-section").hidden = !bought.length;
  $("usuals-section").hidden = !usuals.length;

  const editing = $("edit-usuals").getAttribute("aria-pressed") === "true";
  $("usuals").classList.toggle("editing", editing);
  $("usuals").replaceChildren(...usuals.map((item) => {
    const chip = el("button", "", item.name);
    chip.setAttribute("aria-label", editing ? t("Forget {0}", item.name) : t("Add {0}", item.name));
    chip.onclick = () => editing ? change({ type: "delete", key: item.key }) : addAgain(item);
    return chip;
  }));

  const typed = keyOf($("add-input").value);
  const matches = typed ? usuals.filter((item) => item.key.includes(typed)).slice(0, 8) : [];
  $("suggestions").hidden = !matches.length;
  $("suggestions").replaceChildren(...matches.map((item) => {
    const button = el("button", "", item.name);
    button.type = "button";
    button.onclick = () => { $("add-input").value = ""; addAgain(item); $("add-input").focus(); };
    return button;
  }));

  const waiting = describeWaiting(queue);
  $("status").textContent = !db ? t("Saved on this phone only. Sharing is not set up yet.")
    : problem ? problem + waiting
    : lastSync ? t("Up to date at {0}", lastSync.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" })) : t("Updating");
}

/* ---------- Actions ---------- */

// "6 milk", "milk 6" and "milk x6" all mean Milk with quantity 6. Units work too: "500 g rice", "rice 500 g".
function splitAmount(text) {
  const number = "\\d+(?:[.,]\\d+)?", unit = "(?:kg|g|l|ml|cl)";
  const first = text.match(new RegExp(`^(?:(${number}\\s?${unit})|(${number})\\s?x?)\\s+(\\S.*)$`, "i"));
  const last = text.match(new RegExp(`^(.*?\\S)\\s+(?:(${number}\\s?${unit})|x?\\s?(${number})\\s?x?)$`, "i"));
  // A saved item whose own name has a number, like "Omega 3", stays as it is.
  if (view()[keyOf(text)]) return { name: text, quantity: "" };
  if (first) return { name: capital(first[3]), quantity: first[1] ?? first[2] };
  if (last) return { name: capital(last[1]), quantity: last[2] ?? last[3] };
  return { name: capital(text), quantity: "" };
}

$("add-input").oninput = render;
$("add-form").onsubmit = (event) => {
  event.preventDefault();
  const text = $("add-input").value.trim().replace(/\s+/g, " ");
  if (!text) return;
  const { name, quantity } = splitAmount(text);
  const known = view()[keyOf(name)];
  $("add-input").value = "";
  if (known?.state === "needed") {
    if (quantity) change({ type: "set", key: known.key, quantity });
    toast(t("{0} is already on the list", known.name));
  } else {
    change({ type: "add", key: keyOf(name), name: known?.name ?? name, quantity: quantity || (known?.quantity ?? ""), note: known?.note ?? "" });
  }
};

$("finish").onclick = () => {
  const keys = Object.values(view()).filter((item) => item.state === "bought").map((item) => item.key);
  const move = (state) => change(...keys.map((key) => ({ type: "set", key, state })));
  move("off");
  toast(t("Shop finished"), () => move("bought"));
};

$("edit-usuals").onclick = () => {
  const editing = $("edit-usuals").getAttribute("aria-pressed") !== "true";
  $("edit-usuals").setAttribute("aria-pressed", editing);
  $("edit-usuals").textContent = editing ? t("Done") : t("Edit");
  render();
};

let edited;
function openEditor(item) {
  edited = item;
  $("edit-name").value = item.name;
  $("edit-quantity").value = item.quantity;
  $("edit-note").value = item.note;
  $("editor").showModal();
}
$("edit-cancel").onclick = () => $("editor").close();
$("edit-remove").onclick = () => {
  const { key, state } = edited;
  $("editor").close();
  change({ type: "set", key, state: "off" });
  toast(t("Removed from list"), () => change({ type: "set", key, state }));
};
$("edit-form").onsubmit = (event) => {
  event.preventDefault();
  const name = $("edit-name").value.trim().replace(/\s+/g, " ");
  if (!name) return;
  const details = { key: keyOf(name), name, quantity: $("edit-quantity").value.trim(), note: $("edit-note").value.trim() };
  $("editor").close();
  if (details.key === edited.key) change({ type: "set", ...details });
  else change({ type: "add", ...details }, { type: "set", key: details.key, state: edited.state }, { type: "delete", key: edited.key });
};
