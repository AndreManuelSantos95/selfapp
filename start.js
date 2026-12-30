"use strict";

if (!db || load("signedIn", false)) showApp(); else showLogin();

// iPhones cut the live connection in the background, so refresh whenever the app is looked at.
document.addEventListener("visibilitychange", () => { if (!document.hidden) { renderHome(); syncAll(); } });
addEventListener("online", () => { syncAll(); shareDesign(); });
setInterval(() => { if (!document.hidden) syncAll(); }, 20000);

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");

for (const [id, { name }] of Object.entries(DESIGNS)) $("design").append(new Option(name, id));
$("design").onchange = () => {
  localStorage.setItem("design", $("design").value);
  localStorage.setItem("design.unsent", "true");
  setDesign($("design").value);
  renderHome();
  renderFamily();
  shareDesign();
};
$("design").value = document.documentElement.dataset.design;
