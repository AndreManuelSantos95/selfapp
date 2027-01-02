"use strict";

// The bell on the home screen. Messages follow from the medicines, so they go away when one is replaced or removed.
const messageKey = (medicine) => `${medicine.id} ${expiryOf(medicine)} ${stageOf(medicine)}`;
const currentMessages = () => familyView().medicines.filter((medicine) => stageOf(medicine) !== "good").sort((a, b) => expiryOf(a).localeCompare(expiryOf(b)));
const isNew = (medicine) => !load("messages.seen", []).includes(messageKey(medicine));

function renderMessages() {
  const fresh = currentMessages().filter(isNew).length;
  $("messages-count").hidden = !fresh;
  $("messages-count").textContent = fresh;
  // The red number on the app icon, once notifications are allowed.
  navigator.setAppBadge?.(fresh).catch(() => {});
  $("messages-open").setAttribute("aria-label", fresh ? t("Messages, {0} new", fresh) : t("Messages"));
}

$("messages-open").onclick = () => {
  const messages = currentMessages();
  $("messages-empty").hidden = messages.length > 0;
  $("messages-list").replaceChildren(...messages.map((medicine) => {
    const li = el("li", isNew(medicine) ? "new" : ""), button = el("button", "item"), words = el("span", "words"), date = showDate(expiryOf(medicine), { day: "numeric", month: "long", year: "numeric" });
    words.append(el("span", "name", medicine.name), el("span", "note", [
      stageOf(medicine) === "expired" ? t("Expired on {0}. Do not use it, and take it back to a pharmacy.", date) : t("Expires on {0}.", date),
      ...medicine.requested_for === expiryOf(medicine) ? [t("It was added to Groceries.")] : [],
    ].join(" ")));
    button.append(words);
    button.onclick = () => { location.hash = "medicines"; };
    li.append(button);
    return li;
  }));
  $("messages").showModal();
  renderNotifications();
  localStorage.setItem("messages.seen", JSON.stringify(messages.map(messageKey)));
  renderMessages();
};
