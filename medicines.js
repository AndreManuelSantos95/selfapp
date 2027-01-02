"use strict";

// Medicines at home, shared by the family. A month before one expires it is put on the grocery list.
const USES = ["Pain, fever", "Inflammation, pain, fever", "Allergies", "Blocked nose", "Sore throat", "Diarrhoea", "Diarrhoea, gut flora", "Nausea, vomiting",
  "Stomach protection, acid", "Stomach cramps", "Heavy legs, haemorrhoids", "Sleep", "Folic acid supplement", "Iodine supplement", "Iron supplement"];

const endOfMonth = (month) => addDays(addMonths(`${month}-01`, 1), -1);

// The date on the box, or earlier when it does not last that long after opening.
function expiryOf({ expires_on: printed, opened_on: opened, months_open: months }) {
  const afterOpening = opened && months ? addMonths(opened, months) : printed;
  return afterOpening < printed ? afterOpening : printed;
}
function stageOf(medicine) {
  const expiry = expiryOf(medicine);
  return expiry < today() ? "expired" : addMonths(expiry, -1) <= today() ? "soon" : "good";
}
// Boxes show a month, so the day is only shown when it is not the end of a month.
const showExpiry = (date) => date === endOfMonth(date.slice(0, 7)) ? `${date.slice(5, 7)}/${date.slice(0, 4)}` : `${date.slice(8)}/${date.slice(5, 7)}/${date.slice(0, 4)}`;

/* ---------- Ask for a new one in Groceries ---------- */

// Runs after every sync, so it always works with the newest list. requested_for makes sure each expiry date asks only once.
function requestMedicines() {
  // Without the current grocery list, an item already on it could lose its quantity.
  if (!lastSync) return;
  const { medicines } = familyView();
  for (const medicine of medicines.filter((each) => stageOf(each) !== "good" && each.requested_for !== expiryOf(each))) {
    const other = medicines.find((each) => each.id !== medicine.id && sameText(each.name) === sameText(medicine.name) && stageOf(each) === "good");
    const onList = view()[keyOf(medicine.name)];
    if (!["needed", "bought"].includes(onList?.state)) {
      change({
        type: "add", key: keyOf(medicine.name), name: medicine.name, quantity: onList?.quantity ?? "",
        note: [t("Medicine, the one at home expires {0}", showExpiry(expiryOf(medicine))), ...other ? [t("another pack is good until {0}", showExpiry(expiryOf(other)))] : []].join(", "),
      });
    }
    changeFamily("medicines", "upsert", { ...medicine, requested_for: expiryOf(medicine) });
  }
}

/* ---------- Screen ---------- */

function medicineRow(medicine) {
  const li = el("li"), button = el("button", "item book medicine"), words = el("span", "words");
  words.append(el("span", "name", medicine.name), el("span", "note", t(medicine.used_for)));
  if (medicine.months_open) words.append(el("span", "note", medicine.opened_on ? t("Opened on {0}", showDate(medicine.opened_on)) : t("Good for {0} months after opening", medicine.months_open)));
  if (medicine.photo) button.append(coverImage(medicine.photo));
  button.append(words, el("span", `expiry ${stageOf(medicine)}`, showExpiry(expiryOf(medicine))));
  button.onclick = () => openMedicine(medicine);
  li.append(button);
  return li;
}

function renderMedicines() {
  const medicines = familyView().medicines.sort((a, b) => expiryOf(a).localeCompare(expiryOf(b)) || a.name.localeCompare(b.name));
  const old = medicines.filter((medicine) => stageOf(medicine) !== "good");
  setSummary("medicines", old.length || "", old.length ? t("to replace") : medicines.length ? t("{0} at home", medicines.length) : t("What is at home"));

  // Before the database has the table, a change could never be sent.
  $("medicines-missing").hidden = "medicines" in family.versions;
  $("medicines-ready").hidden = !$("medicines-missing").hidden;
  $("medicines-status").textContent = familyStatus();
  $("medicine-find").hidden = medicines.length < 2;

  const wanted = sameText($("medicine-search").value);
  const found = medicines.filter(({ name, used_for: use }) => sameText(`${name} ${t(use)}`).includes(wanted));
  $("medicines-empty").hidden = found.length > 0;
  $("medicines-empty").textContent = medicines.length ? t("No medicine matches this search.") : t("No medicines yet. Add the first one above.");
  $("medicines-list").replaceChildren(...[["expired", t("Expired")], ["soon", t("Replace soon")], ["good", t("At home")]].map(([stage, title]) => {
    const section = el("section"), head = el("div", "section-head"), list = el("ul", "list");
    list.append(...found.filter((medicine) => stageOf(medicine) === stage).map(medicineRow));
    head.append(el("h2", "", title), el("span", "target", String(list.children.length)));
    section.append(head, list);
    section.hidden = !list.children.length;
    return section;
  }));
}
$("medicine-search").oninput = renderMedicines;

/* ---------- Add, change or remove ---------- */

let editedMedicine, medicinePhotos = 0;
function openMedicine(medicine) {
  editedMedicine = medicine;
  medicinePhotos++;
  $("medicine-heading").textContent = medicine.id ? t("Edit medicine") : t("Add medicine");
  $("medicine-hint").textContent = $("medicine-error").textContent = "";
  $("medicine-names").replaceChildren();
  $("medicine-cover").replaceChildren(...medicine.photo ? [coverImage(medicine.photo)] : []);
  $("medicine-name").value = medicine.name ?? "";
  $("medicine-use").value = medicine.used_for ? t(medicine.used_for) : "";
  $("medicine-expires").value = medicine.expires_on?.slice(0, 7) ?? "";
  $("medicine-opened").value = medicine.opened_on ?? "";
  $("medicine-opened").max = today();
  $("medicine-months").value = medicine.months_open ?? "";
  $("medicine-delete").hidden = !medicine.id;
  $("medicine-editor").showModal();
}
$("medicine-uses").append(...USES.map((use) => new Option(t(use))));
$("medicine-add").onclick = () => { openMedicine({}); $("medicine-name").focus(); };

// Phones answer "2027-02". Browsers without a month field leave it to typing, like 02/2027 or 02.27.
function readMonth(text) {
  const [, month, year] = text.match(/^(0?[1-9]|1[0-2])\s*[./-]\s*((?:20)?\d\d)$/) ?? [];
  return month ? `20${year.slice(-2)}-${month.padStart(2, "0")}` : /^20\d\d-(0[1-9]|1[0-2])$/.test(text) ? text : "";
}

$("medicine-form").onsubmit = (event) => {
  event.preventDefault();
  const name = $("medicine-name").value.trim().replace(/\s+/g, " "), month = readMonth($("medicine-expires").value.trim()), use = $("medicine-use").value.trim();
  if (!name) return;
  if (!month) { $("medicine-error").textContent = t("Enter the expiry date as month and year, like 02/2027."); return; }
  $("medicine-editor").close();
  changeFamily("medicines", "upsert", {
    id: crypto.randomUUID(), requested_for: null, photo: "", ...editedMedicine, name,
    used_for: USES.find((each) => t(each) === use) ?? use, expires_on: endOfMonth(month),
    opened_on: $("medicine-opened").value || null, months_open: Number($("medicine-months").value) || null,
  });
};
$("medicine-delete").onclick = () => {
  const medicine = editedMedicine;
  $("medicine-editor").close();
  changeFamily("medicines", "delete", medicine);
  toast(t("Medicine removed"), () => changeFamily("medicines", "upsert", medicine));
};

/* ---------- Photo: the square code holds the expiry date, the front shows the name ---------- */

// The square code on European boxes holds "17" followed by the expiry date as year, month, day.
function expiryInCode(text) {
  const [, year, month] = text.match(/\(17\)(\d\d)(0[1-9]|1[0-2])\d\d/) ?? text.match(/^\D*01\d{14}17(\d\d)(0[1-9]|1[0-2])\d\d/) ?? text.match(/\x1d17(\d\d)(0[1-9]|1[0-2])\d\d/) ?? [];
  return year ? `20${year}-${month}` : undefined;
}
// Printed dates: the latest month on the box is the expiry date, because an earlier one is when it was made.
function expiryInPrint(lines) {
  return lines.flatMap((line) => [...line.matchAll(/(?<!\d|\d[./-])(0[1-9]|1[0-2])\s?[./-]\s?((?:20)?[2-4]\d)(?!\d|[./-]\d)/g)]).map(([text]) => readMonth(text.replaceAll(" ", ""))).sort().at(-1);
}

async function readMedicine(file) {
  const current = ++medicinePhotos;
  const say = (text) => { $("medicine-hint").textContent = text; };
  say(t("Reading the photo"));
  let image;
  try {
    image = await openPhoto(file);
  } catch {
    return say(t("This picture could not be opened. Try another one."));
  }
  if (current !== medicinePhotos) return;
  if (!editedMedicine.photo) {
    editedMedicine = { ...editedMedicine, photo: asCover(image) };
    $("medicine-cover").replaceChildren(coverImage(editedMedicine.photo));
  }
  let month = (await within(20, readCodes(image, "DataMatrix")).catch(console.error))?.map(expiryInCode).find(Boolean);
  if (current !== medicinePhotos) return;
  say(t("Reading the box. The first time takes a little longer."));
  const { readings, all } = await within(45, readText(image, /^[\p{L}\p{N}'’.-]+$/u)).catch(console.error) ?? { readings: [], all: [] };
  if (current !== medicinePhotos) return;
  month ??= expiryInPrint(all);
  // The same line is often read in more than one way of looking, and those are the most trustworthy.
  const lines = readings.flat().filter((line) => /\p{L}{3}|\p{L}{2}-?\d/u.test(line) && !/^(lote?|batch|fab|mfg|val|exp)\b/i.test(line)), times = (line) => lines.filter((each) => sameText(each) === sameText(line)).length;
  const names = [...new Map(lines.toSorted((a, b) => times(b) - times(a)).map((line) => [sameText(line), line])).values()].slice(0, 5);
  if (month) $("medicine-expires").value = month;
  if (names.length && !$("medicine-name").value) $("medicine-name").value = names[0].slice(0, 80);
  if (names.length) $("medicine-names").replaceChildren(...names.map((name) => {
    const button = el("button", "", name);
    button.type = "button";
    button.onclick = () => { $("medicine-name").value = name.slice(0, 80); };
    return button;
  }));
  const named = $("medicine-name").value, dated = $("medicine-expires").value;
  say(!names.length && !month ? t("Nothing readable on this photo. Try closer and with more light, or type it.")
    : named && dated ? t("Found the name and the expiry date. Check both before you save.")
    : named ? t("Found the name. Type the expiry date, or photograph the side where it is printed.")
    : t("Found the expiry date. Check it, and type the name or photograph the front."));
}
for (const id of ["medicine-new-photo", "medicine-photo"]) {
  $(id).onchange = () => {
    const [file] = $(id).files;
    $(id).value = "";
    if (!file) return;
    if (id === "medicine-new-photo") openMedicine({});
    readMedicine(file);
  };
}
