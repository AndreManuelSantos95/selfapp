"use strict";

const $ = (id) => document.getElementById(id);
const { supabaseUrl, supabaseKey } = window.SELFAPP_CONFIG;
const db = supabaseUrl && supabaseKey ? supabase.createClient(supabaseUrl, supabaseKey) : null;

/* ---------- Data: last known server list + changes not yet sent ---------- */

function load(name, fallback) {
  try { return JSON.parse(localStorage.getItem(name)) ?? fallback; } catch { return fallback; }
}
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
      if (refused) toast("A change could not be saved");
    }
    const { data, error } = await db.from("grocery_items").select("key,name,quantity,note,state,times_added");
    if (error) throw error;
    items = Object.fromEntries(data.map((item) => [item.key, item]));
    persist();
    lastSync = new Date();
    problem = "";
  } catch (error) {
    console.error(error);
    problem = error.code ? `Not synced (${error.message})` : "Offline";
  } finally {
    syncing = false;
    render();
    if (syncAgain) { syncAgain = false; sync(); }
  }
}

function listen() {
  if (channel) return;
  channel = db.channel("groceries")
    .on("postgres_changes", { event: "*", schema: "public", table: "grocery_items" }, sync)
    .subscribe();
}

/* ---------- Screen ---------- */

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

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
  $("count").textContent = needed.length ? `${needed.length} to buy` : "";
  $("empty").hidden = needed.length + bought.length > 0;
  $("empty").textContent = usuals.length ? "Nothing to buy. Add an item above, or tap a usual item below." : "Nothing to buy. Add your first item above.";
  $("bought-section").hidden = !bought.length;
  $("usuals-section").hidden = !usuals.length;

  const editing = $("edit-usuals").getAttribute("aria-pressed") === "true";
  $("usuals").classList.toggle("editing", editing);
  $("usuals").replaceChildren(...usuals.map((item) => {
    const chip = el("button", "", item.name);
    chip.setAttribute("aria-label", `${editing ? "Forget" : "Add"} ${item.name}`);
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

  const waiting = queue.length ? `. ${queue.length} ${queue.length === 1 ? "change" : "changes"} waiting` : "";
  $("status").textContent = !db ? "Saved on this phone only. Sharing is not set up yet."
    : problem ? problem + waiting
    : lastSync ? `Up to date at ${lastSync.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Updating";
  $("sign-out").hidden = !db;
}

let toastTimer;
function toast(message, undo) {
  $("toast").firstElementChild.textContent = message;
  $("toast").lastElementChild.hidden = !undo;
  $("toast").lastElementChild.onclick = () => { $("toast").hidden = true; undo(); };
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $("toast").hidden = true; }, 6000);
}

/* ---------- Actions ---------- */

$("add-input").oninput = render;
$("add-form").onsubmit = (event) => {
  event.preventDefault();
  const text = $("add-input").value.trim().replace(/\s+/g, " ");
  if (!text) return;
  // "2 milk" or "500 g rice": the leading amount becomes the quantity
  const amount = text.match(/^(\d+(?:[.,]\d+)?(?:\s?(?:kg|g|l|ml|cl|x))?)\s+(\S.*)$/i);
  const typedName = amount ? amount[2] : text;
  const name = typedName[0].toUpperCase() + typedName.slice(1);
  const known = view()[keyOf(name)];
  const quantity = amount ? amount[1] : known?.quantity ?? "";
  $("add-input").value = "";
  if (known?.state === "needed") {
    change({ type: "set", key: known.key, quantity });
    toast(`${known.name} is already on the list`);
  } else {
    change({ type: "add", key: keyOf(name), name: known?.name ?? name, quantity, note: known?.note ?? "" });
  }
};

$("finish").onclick = () => {
  const keys = Object.values(view()).filter((item) => item.state === "bought").map((item) => item.key);
  const move = (state) => change(...keys.map((key) => ({ type: "set", key, state })));
  move("off");
  toast("Shop finished", () => move("bought"));
};

$("edit-usuals").onclick = () => {
  const editing = $("edit-usuals").getAttribute("aria-pressed") !== "true";
  $("edit-usuals").setAttribute("aria-pressed", editing);
  $("edit-usuals").textContent = editing ? "Done" : "Edit";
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
  toast("Removed from list", () => change({ type: "set", key, state }));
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

/* ---------- Sign in ---------- */

const installed = navigator.standalone || matchMedia("(display-mode: standalone)").matches;

function showLogin() {
  localStorage.removeItem("signedIn");
  $("app").hidden = true;
  $("login").hidden = false;
  $("install-hint").hidden = installed || !/iPhone|iPad/.test(navigator.userAgent);
}
function showApp() {
  $("login").hidden = true;
  $("app").hidden = false;
  render();
  if (db) { listen(); sync(); }
}

$("login-form").onsubmit = async (event) => {
  event.preventDefault();
  $("login-error").textContent = "";
  const { error } = await db.auth.signInWithPassword({ email: $("email").value.trim(), password: $("password").value });
  if (error) {
    $("login-error").textContent = error.code === "invalid_credentials" ? "Email or password is wrong." : `Could not sign in: ${error.message}`;
    return;
  }
  $("password").value = "";
  localStorage.setItem("signedIn", "true");
  showApp();
};

$("sign-out").onclick = async () => {
  if (queue.length) return toast("Changes are still waiting. Go online first.");
  await db.auth.signOut({ scope: "local" });
  await db.removeAllChannels();
  channel = null;
  items = {};
  persist();
  showLogin();
};

if (!db || load("signedIn", false)) showApp(); else showLogin();

// iPhones cut the live connection in the background, so refresh whenever the app is looked at.
document.addEventListener("visibilitychange", () => { if (!document.hidden) sync(); });
addEventListener("online", sync);
setInterval(() => { if (!document.hidden) sync(); }, 20000);

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
