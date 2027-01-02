"use strict";

// Notifications on the locked phone. The "notify" function in Supabase sends them; here each phone turns them on or off.
const canNotify = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const phoneSubscription = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription();

async function notify(action) {
  const { data, error } = await db.functions.invoke("notify", { body: { action } });
  if (error) throw error;
  return data;
}
async function saveSubscription(subscription) {
  const { keys: { p256dh, auth } } = subscription.toJSON();
  const { error } = await db.from("push_subscriptions").upsert({ endpoint: subscription.endpoint, p256dh, auth, language });
  if (error) throw error;
}

async function renderNotifications(problem = "") {
  const on = canNotify && Notification.permission === "granted" && Boolean(await phoneSubscription());
  $("notify").hidden = !db;
  $("notify-on").hidden = !canNotify || on || Notification.permission === "denied";
  $("notify-test").hidden = $("notify-off").hidden = !on;
  $("notify-status").textContent = problem || (on ? t("Notifications are on for this phone.")
    : !canNotify ? t("On an iPhone, open SelfApp from its icon on the Home Screen to turn on notifications.")
    : Notification.permission === "denied" ? t("Notifications are blocked. Allow them in the iPhone's Settings, under Notifications, SelfApp.")
    : t("Get these messages on this phone, even when it is locked."));
}

async function withNotifications(button, work) {
  $(button).disabled = true;
  let problem;
  try {
    problem = await work();
  } catch (error) {
    console.error(error);
    problem = t("That did not work. Check the internet connection and try again.");
  }
  $(button).disabled = false;
  renderNotifications(problem);
}
$("notify-on").onclick = () => withNotifications("notify-on", async () => {
  // The iPhone only shows its question directly after a tap, so this comes first.
  if (await Notification.requestPermission() !== "granted") return;
  const { key } = await notify("key");
  const bytes = Uint8Array.from(atob(key.replaceAll("-", "+").replaceAll("_", "/")), (letter) => letter.charCodeAt(0));
  const old = await phoneSubscription();
  await old?.unsubscribe();
  await saveSubscription(await (await navigator.serviceWorker.ready).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes }));
});
$("notify-test").onclick = () => withNotifications("notify-test", async () => {
  const { sent } = await notify("test");
  return sent ? t("Test sent. It can take a few seconds.") : t("The test was not delivered. Turn notifications off and on again.");
});
async function stopNotifications() {
  const subscription = canNotify && Notification.permission === "granted" && await phoneSubscription();
  if (!subscription) return;
  await db.from("push_subscriptions").delete().eq("endpoint", subscription.endpoint);
  await subscription.unsubscribe();
}
$("notify-off").onclick = () => withNotifications("notify-off", stopNotifications);

// Keeps the address and language of this phone current.
async function refreshSubscription() {
  if (!db || !canNotify || Notification.permission !== "granted") return;
  const subscription = await phoneSubscription();
  if (subscription) await saveSubscription(subscription).catch(console.error);
}
