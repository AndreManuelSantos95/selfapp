"use strict";

if (!db || load("signedIn", false)) showApp(); else showLogin();

// iPhones cut the live connection in the background, so refresh whenever the app is looked at.
document.addEventListener("visibilitychange", () => { if (!document.hidden) { showToday(); sync(); } });
addEventListener("online", sync);
setInterval(() => { if (!document.hidden) sync(); }, 20000);

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
