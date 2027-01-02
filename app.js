"use strict";

const $ = (id) => document.getElementById(id);
const { supabaseUrl, supabaseKey } = window.SELFAPP_CONFIG;
const db = supabaseUrl && supabaseKey ? supabase.createClient(supabaseUrl, supabaseKey) : null;

/* ---------- Shared helpers ---------- */

function load(name, fallback) {
  try { return JSON.parse(localStorage.getItem(name)) ?? fallback; } catch { return fallback; }
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const capital = (text) => text && text[0].toUpperCase() + text.slice(1);

let toastTimer;
function toast(message, undo) {
  $("toast").firstElementChild.textContent = message;
  $("toast").lastElementChild.hidden = !undo;
  $("toast").lastElementChild.onclick = () => { $("toast").hidden = true; undo(); };
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $("toast").hidden = true; }, 6000);
}

/* ---------- Sign in ---------- */

const installed = navigator.standalone || matchMedia("(display-mode: standalone)").matches;

function showLogin() {
  localStorage.removeItem("signedIn");
  for (const page of document.querySelectorAll(".page")) page.hidden = true;
  $("login").hidden = false;
  $("install-hint").hidden = installed || !/iPhone|iPad/.test(navigator.userAgent);
}
function showApp() {
  $("login").hidden = true;
  $("sign-out").hidden = !db;
  renderHome();
  render();
  openPage();
  if (db) { listen(); syncAll(); shareChoices(); refreshSubscription(); }
}

$("login-form").onsubmit = async (event) => {
  event.preventDefault();
  $("login-error").textContent = "";
  const { error } = await db.auth.signInWithPassword({ email: $("email").value.trim(), password: $("password").value });
  if (error) {
    $("login-error").textContent = error.code === "invalid_credentials" ? t("Email or password is wrong.") : t("Could not sign in: {0}", error.message);
    return;
  }
  $("password").value = "";
  localStorage.setItem("signedIn", "true");
  showApp();
};

$("sign-out").onclick = async () => {
  if (queue.length || family.queue.length) return toast(t("Changes are still waiting. Go online first."));
  // Another person could sign in on this phone.
  await stopNotifications().catch(console.error);
  await db.auth.signOut({ scope: "local" });
  await db.removeAllChannels();
  channel = null;
  items = {};
  persist();
  family.rows = noRows();
  family.versions = {};
  saveFamily();
  showLogin();
};

function syncAll() {
  sync();
  syncFamily();
}

// Each app on the home screen is a section in index.html, opened by its #name, then #name/person.
function openPage() {
  if (!$("login").hidden) return;
  const open = document.querySelector(`.page[id="${CSS.escape(location.hash.slice(1).split("/")[0])}"]`) ?? $("home");
  for (const page of document.querySelectorAll(".page")) page.hidden = page !== open;
  for (const dialog of document.querySelectorAll("dialog[open]")) dialog.close();
  closeResults();
  goalYear = null;
  for (const goal of Object.keys(chosenWeek)) delete chosenWeek[goal];
  renderFamily();
  $("toast").hidden = true;
  scrollTo(0, 0);
}
addEventListener("hashchange", openPage);
