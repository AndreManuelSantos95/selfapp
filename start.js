"use strict";

translatePage();

if (!db || load("signedIn", false)) showApp(); else showLogin();

// iPhones cut the live connection in the background, so refresh whenever the app is looked at.
document.addEventListener("visibilitychange", () => { if (!document.hidden) { renderHome(); syncAll(); } });
addEventListener("online", () => { syncAll(); shareChoices(); });
setInterval(() => { if (!document.hidden) syncAll(); }, 20000);

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
  // A tapped notification opens its page.
  navigator.serviceWorker.onmessage = ({ data }) => { location.hash = data.page; };
}

for (const [id, { name }] of Object.entries(DESIGNS)) $("design").append(new Option(name, id));
$("design").onchange = () => {
  choose("design", $("design").value);
  setDesign($("design").value);
  renderHome();
  renderFamily();
  shareChoices();
};
$("design").value = document.documentElement.dataset.design;

for (const [id, name] of Object.entries(LANGUAGES)) $("language").append(new Option(name, id));
$("language").value = language;
$("language").onchange = () => {
  choose("language", $("language").value);
  // Starting again draws every screen in the new language, and sends the choice.
  location.reload();
};
