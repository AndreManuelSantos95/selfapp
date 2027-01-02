"use strict";

// Reading: books per person. Titles and covers come from Apple Books and Open Library, both free.
const STATUSES = { reading: t("In progress"), bought: t("Bought"), wishlist: t("Wishlist"), read: t("Read") };
const sameText = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

function coverImage(cover) {
  const image = el(cover ? "img" : "span", "cover");
  if (cover) { image.src = cover; image.alt = ""; image.loading = "lazy"; }
  return image;
}

function bookRow(book, onclick) {
  const li = el("li"), button = el("button", "item book"), words = el("span", "words");
  words.append(el("span", "name", book.title), el("span", "note", book.author));
  if (book.rating) {
    const stars = el("span", "stars", "★".repeat(book.rating) + "☆".repeat(5 - book.rating));
    stars.setAttribute("role", "img");
    stars.setAttribute("aria-label", t("{0} of 5 stars", book.rating));
    words.append(stars);
  }
  if (book.opinion) words.append(el("span", "note opinion", book.opinion));
  button.append(coverImage(book.cover), words);
  button.onclick = onclick;
  li.append(button);
  return li;
}

function bookSection(title, books) {
  const section = el("section"), list = el("ul", "list"), head = el("div", "section-head");
  head.append(el("h2", "", title), el("span", "target", String(books.length)));
  list.append(...books.map((book) => bookRow(book, () => openBook(book))));
  section.append(head, list);
  return section;
}

function renderReading() {
  const { books } = familyView();
  const having = (list, status) => list.filter((book) => book.status === status);
  setSummary("reading", having(books, "reading").length || "", having(books, "reading").length ? t("in progress") : t("Books to read"));
  renderPeople("reading", (person) => {
    const mine = books.filter((book) => book.person_id === person.id);
    return mine.length ? t("{0} read, {1} on the wishlist", having(mine, "read").length, having(mine, "wishlist").length) : t("No books yet");
  });

  const { page, person } = openPerson();
  if (page !== "reading" || !person) return;
  const mine = books.filter((book) => book.person_id === person.id).sort((a, b) => a.title.localeCompare(b.title));
  const years = [...new Set(having(mine, "read").map((book) => book.finished_on?.slice(0, 4) ?? ""))].sort().reverse();
  $("reading-empty").hidden = mine.length > 0;
  $("reading-list").replaceChildren(
    ...["reading", "bought", "wishlist"].filter((status) => having(mine, status).length).map((status) => bookSection(STATUSES[status], having(mine, status))),
    ...years.map((year) => bookSection(year ? t("Read in {0}", year) : t("Read, year unknown"), having(mine, "read").filter((book) => (book.finished_on?.slice(0, 4) ?? "") === year))),
  );
}

/* ---------- Finding a book ---------- */

const asIsbn = (text) => /^(97[89]\d{10}|\d{9}[\dX])$/i.test(text.replace(/[\s-]/g, "")) ? text.replace(/[\s-]/g, "") : "";

const words = (text) => sameText(text).match(/[\p{L}\p{N}]+/gu) ?? [];

async function askAppleBooks(text) {
  // The Portuguese store knows many Portuguese editions, but only by title and author, not by barcode.
  const response = await fetch(`https://itunes.apple.com/search?${new URLSearchParams({ term: text, country: "pt", media: "ebook", limit: 10, from: location.host })}`);
  if (!response.ok) throw new Error(`Apple Books answered ${response.status}`);
  return (await response.json()).results.map((book) => ({
    title: book.trackName.slice(0, 300), author: book.artistName.slice(0, 300),
    cover: (book.artworkUrl100 ?? "").replace("100x100bb", "300x300bb"),
  }));
}

async function askOpenLibrary(text) {
  const isbn = asIsbn(text);
  const response = await fetch(`https://openlibrary.org/search.json?${new URLSearchParams({
    q: isbn ? `isbn:${isbn}` : text, limit: 10, fields: "title,author_name,cover_i,editions,editions.title,editions.cover_i",
  })}`);
  if (!response.ok) throw new Error(`Open Library answered ${response.status}`);
  return (await response.json()).docs.map((work) => {
    // For a barcode, use the exact edition, so a Portuguese copy keeps its Portuguese title.
    const edition = isbn ? work.editions?.docs?.[0] : undefined;
    const cover = edition?.cover_i ?? work.cover_i;
    return {
      title: (edition?.title ?? work.title).slice(0, 300), author: (work.author_name ?? []).slice(0, 3).join(", ").slice(0, 300),
      cover: cover > 0 ? `https://covers.openlibrary.org/b/id/${cover}-M.jpg` : "",
    };
  });
}

async function findBooks(text) {
  const answers = await Promise.allSettled(asIsbn(text) ? [askOpenLibrary(text)] : [askAppleBooks(text), askOpenLibrary(text)]);
  for (const { reason } of answers) if (reason) console.error(reason);
  if (answers.every(({ status }) => status === "rejected")) throw answers[0].reason;
  return answers.flatMap(({ value }) => value ?? []);
}

// One line per book, keeping the version that has a cover.
function withoutDoubles(books) {
  const kept = new Map();
  for (const book of books) {
    const key = `${words(book.title).join(" ")} ${words(book.author).sort().join(" ")}`;
    if (!kept.has(key) || !kept.get(key).cover && book.cover) kept.set(key, book);
  }
  return [...kept.values()];
}

let search = 0;
function showResults(message, books = [], typed) {
  $("book-results").hidden = false;
  $("book-message").textContent = message;
  $("book-found").replaceChildren(...books.map((book) => bookRow(book, () => addBook(book))));
  $("book-by-hand").onclick = () => addBook({ title: typed ?? "", author: "", cover: "" });
}
function closeResults() {
  search++;
  $("book-results").hidden = true;
  $("book-search").value = "";
}
$("book-close").onclick = closeResults;

async function searchBooks(text) {
  const current = ++search;
  showResults(t("Searching"), [], asIsbn(text) ? "" : text);
  try {
    const books = withoutDoubles(await findBooks(text));
    if (current !== search) return;
    showResults(books.length ? t("Tap the right book")
      : asIsbn(text) ? t("The barcode is fine, but the free catalogues do not know this edition. Photograph the front cover, or type the title.")
      : t("No book found. Check the spelling, or add it by hand."), books.slice(0, 12), asIsbn(text) ? "" : text);
  } catch (error) {
    console.error(error);
    if (current === search) showResults(t("The book search is not reachable now. You can still add it by hand."), [], asIsbn(text) ? "" : text);
  }
}
$("book-form").onsubmit = (event) => {
  event.preventDefault();
  $("book-search").blur();
  if ($("book-search").value.trim()) searchBooks($("book-search").value.trim());
};

/* ---------- Photo: read the barcode, or the title on the front cover ---------- */

// These readers are downloaded only when a photo is used. The hashes make sure nobody has changed the files.
const CDN = "https://cdn.jsdelivr.net/npm/";

function loadScript(file, integrity) {
  return new Promise((resolve, reject) => {
    const script = el("script");
    Object.assign(script, { src: CDN + file, integrity, crossOrigin: "anonymous", onload: resolve, onerror: reject });
    document.head.append(script);
  });
}
async function loadFile(file, integrity) {
  const response = await fetch(CDN + file, { integrity });
  if (!response.ok) throw new Error(`${file} answered ${response.status}`);
  return response.arrayBuffer();
}
const asScript = (file) => URL.createObjectURL(new Blob([file], { type: "text/javascript" }));

// Starts something once. If it fails, the next use tries again.
function once(start) {
  let running;
  return () => {
    running ??= start().catch((error) => { running = undefined; throw error; });
    return running;
  };
}

const loadBarcodeReader = once(async () => {
  await loadScript("zxing-wasm@3.1.9/dist/iife/reader/index.js", "sha384-4bgR7L4gLLFj4JAqkIitb1UdvY6YljSWi2e40joYsNNWINRFTKQuWvMBMVIeFOgh");
  await ZXingWASM.prepareZXingModule({
    overrides: { wasmBinary: await loadFile("zxing-wasm@3.1.9/dist/reader/zxing_reader.wasm", "sha384-e1dVFHrX4R8BrSuqYyKC65taezRJ6znlrUR+y30+08/evqUQM6lF441rMNJmrBbu") },
    fireImmediately: true,
  });
});

const loadTextReader = once(async () => {
  const [worker, core] = await Promise.all([
    loadFile("tesseract.js@7.0.0/dist/worker.min.js", "sha384-iUyp1FxLBc4DYaSwxT1/G6elMdSh3vvQffNSmMiySoXDpk2XfS9ZcM4RjPSiqiw3"),
    loadFile("tesseract.js-core@7.0.0/tesseract-core-simd-lstm.wasm.js", "sha384-1PHRxr8cs/w6IDh6HZYHEHS+Li9cfjahWYKnioD1xvjs7wZD20qpwhD2+ZvhDmHU"),
    loadScript("tesseract.js@7.0.0/dist/tesseract.min.js", "sha384-2BQ3U3OdKOb0Uczxqr41I9UvZkzr4V9Hv8uSzMMZAlmhsFClvdZX5wi5fDCzG+tM"),
  ]);
  return Tesseract.createWorker("por", 1, {
    // The reader only accepts a core address that ends in "js".
    workerPath: asScript(worker), corePath: `${asScript(core)}#js`, workerBlobURL: false,
    langPath: `${CDN}@tesseract.js-data/por@1.0.0/4.0.0_best_int`,
  });
});

function within(seconds, promise) {
  return Promise.race([promise, new Promise((resolve, reject) => { setTimeout(reject, seconds * 1000, new Error("This took too long")); })]);
}

async function openPhoto(file) {
  const image = new Image();
  image.src = URL.createObjectURL(file);
  try {
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(image.src);
  }
}

function drawPhoto(image, longest, turn = 0) {
  const canvas = el("canvas"), scale = Math.min(1, longest / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.round(image.naturalWidth * scale), height = Math.round(image.naturalHeight * scale);
  canvas.width = turn % 180 ? height : width;
  canvas.height = turn % 180 ? width : height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate(turn * Math.PI / 180);
  context.drawImage(image, -width / 2, -height / 2, width, height);
  return canvas;
}
const asCover = (image) => drawPhoto(image, 220).toDataURL("image/jpeg", 0.6);

async function readCodes(image, format) {
  await loadBarcodeReader();
  const canvas = drawPhoto(image, 2000);
  const codes = await ZXingWASM.readBarcodes(canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height), { formats: [format], tryHarder: true });
  return codes.map(({ text }) => text);
}

// Letters often stand out in only one of these: yellow on purple shows in blue and in colour strength.
const LOOKS = {
  blue: (red, green, blue) => blue,
  strength: (red, green, blue) => 255 - 255 * Math.min(red, green, blue) / (Math.max(red, green, blue) || 1),
  light: (red, green, blue) => 0.3 * red + 0.6 * green + 0.1 * blue,
};
function asGrey(canvas, look) {
  const copy = el("canvas");
  copy.width = canvas.width;
  copy.height = canvas.height;
  const picture = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height), { data } = picture;
  for (let i = 0; i < data.length; i += 4) data[i] = data[i + 1] = data[i + 2] = look(data[i], data[i + 1], data[i + 2]);
  copy.getContext("2d").putImageData(picture, 0, 0);
  return copy;
}

// Returns the large text on a cover or box, as one list of lines per look, from the angle that reads best.
// "all" also has the small print, for dates.
async function readText(image, wanted) {
  const reader = await loadTextReader();
  let best = { clear: 0, readings: [], all: [] };
  for (const turn of [0, 90, 270, 180]) {
    const canvas = drawPhoto(image, 1400, turn), readings = [], all = [];
    let clear = 0;
    for (const look of Object.values(LOOKS)) {
      const { data } = await reader.recognize(asGrey(canvas, look), {}, { blocks: true });
      const lines = (data.blocks ?? []).flatMap(({ paragraphs }) => paragraphs.flatMap(({ lines }) => lines))
        .map((line) => line.words.filter(({ confidence, text }) => confidence > 60 && wanted.test(text)));
      all.push(...data.text.split("\n").filter(Boolean));
      clear += lines.flat().filter(({ confidence, text }) => confidence > 80 && text.length > 3).reduce((sum, { text }) => sum + text.length, 0);
      const height = ({ bbox }) => bbox.y1 - bbox.y0;
      const largest = Math.max(...lines.flat().filter(({ text }) => text.length > 2).map(height));
      readings.push(lines.map((line) => line.filter((word) => height(word) > largest * 0.3).map(({ text }) => text).join(" ")).filter((line) => line.length > 2));
    }
    if (clear > best.clear) best = { clear, readings, all };
    // Clear enough to skip the other angles. A sideways photo gives only a few stray letters.
    if (clear > 40) break;
  }
  return best;
}

// How much of a book's title and author can be read on the cover, from 0 to 2.
function likeness(book, seen) {
  const share = (text) => words(text).filter((word) => seen.has(word)).length / (words(text).length || 1);
  const title = share(book.title.replace(/\(.*?\)/g, "")), author = share(book.author);
  return title >= 0.6 && (author > 0 || words(book.title).length > 2) ? title + author : 0;
}

async function searchCover(image, current) {
  const { readings } = await readText(image, /^[\p{L}'’.-]+$/u);
  const questions = [...new Set([...readings.map((lines) => lines.join(" ")), ...readings.flat().filter((line) => line.includes(" "))])].filter(Boolean).slice(0, 6);
  if (current !== search || !questions.length) return [];
  showResults(t("Looking for this book"));
  const answers = await Promise.allSettled(questions.map(findBooks));
  const seen = new Set(readings.flat().flatMap(words));
  return withoutDoubles(answers.flatMap(({ value }) => value ?? []))
    .map((book) => ({ book, score: likeness(book, seen) })).filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score).slice(0, 5).map(({ book }) => ({ ...book, cover: book.cover || asCover(image) }));
}

$("book-photo").onchange = async () => {
  const [file] = $("book-photo").files;
  $("book-photo").value = "";
  if (!file) return;
  const current = ++search;
  showResults(t("Reading the photo"));
  let image, isbn, books = [];
  try {
    image = await openPhoto(file);
  } catch {
    return showResults(t("This picture could not be opened. Try another one."));
  }
  try {
    isbn = (await within(20, readCodes(image, "EAN-13")).catch(console.error))?.map(asIsbn).find(Boolean);
    if (current !== search) return;
    if (isbn) return searchBooks(isbn);
    showResults(t("Reading the cover. The first time takes a little longer."));
    books = await within(45, searchCover(image, current));
  } catch (error) {
    console.error(error);
  }
  if (current !== search) return;
  if (books.length) return showResults(t("Is it one of these?"), books);
  closeResults();
  addBook({ title: "", author: "", cover: asCover(image) });
  $("book-hint").textContent = t("This book was not recognised, so your photo is used as the cover. Type the title and author.");
};

/* ---------- Add or change a book ---------- */

let editedBook;
function addBook(book) {
  const { person } = openPerson();
  const known = book.title && familyView().books.find((each) => each.person_id === person.id && sameText(each.title) === sameText(book.title) && sameText(each.author) === sameText(book.author));
  openBook(known || { ...book, person_id: person.id, status: "wishlist", finished_on: null });
  if (known) $("book-hint").textContent = t("Already on {0}'s list.", person.name);
}
function openBook(book) {
  editedBook = book;
  $("book-heading").textContent = book.id ? t("Edit book") : t("Add book");
  $("book-hint").textContent = "";
  $("book-cover").replaceChildren(coverImage(book.cover));
  $("book-title").value = book.title;
  $("book-author").value = book.author;
  $("book-editor").querySelector(`[name=status][value=${book.status}]`).checked = true;
  $("book-finished").value = book.finished_on ?? "";
  $("book-finished").max = today();
  $("book-opinion").value = book.opinion ?? "";
  showRating(book.rating ?? 0);
  $("book-delete").hidden = !book.id;
  showFinished();
  $("book-editor").showModal();
}
const chosenStatus = () => $("book-editor").querySelector("[name=status]:checked").value;
function showFinished() {
  $("book-read").hidden = chosenStatus() !== "read";
}
let rating = 0;
function showRating(stars) {
  rating = stars;
  for (const star of $("book-rating").children) {
    star.textContent = star.value <= rating ? "★" : "☆";
    star.setAttribute("aria-pressed", Number(star.value) === rating);
  }
}
// Tapping the chosen star again removes the rating.
for (const star of $("book-rating").children) star.onclick = () => showRating(Number(star.value) === rating ? 0 : Number(star.value));
for (const option of $("book-editor").querySelectorAll("[name=status]")) {
  option.onchange = () => {
    if (option.value === "read" && editedBook.id && editedBook.status !== "read") $("book-finished").value ||= today();
    showFinished();
  };
}
$("book-edit").onsubmit = (event) => {
  event.preventDefault();
  if (!$("book-title").value.trim()) return;
  $("book-editor").close();
  closeResults();
  changeFamily("books", "upsert", {
    id: crypto.randomUUID(), ...editedBook, title: $("book-title").value.trim(), author: $("book-author").value.trim(),
    status: chosenStatus(), finished_on: chosenStatus() === "read" && $("book-finished").value || null,
    rating: rating || null, opinion: $("book-opinion").value.trim(),
  });
};
$("book-delete").onclick = () => {
  const book = editedBook;
  $("book-editor").close();
  changeFamily("books", "delete", book);
  toast(t("Book removed"), () => changeFamily("books", "upsert", book));
};
$("cover-photo").onchange = async () => {
  const [file] = $("cover-photo").files;
  $("cover-photo").value = "";
  if (!file) return;
  try {
    editedBook = { ...editedBook, cover: asCover(await openPhoto(file)) };
    $("book-cover").replaceChildren(coverImage(editedBook.cover));
  } catch {
    $("book-hint").textContent = t("This picture could not be opened. Try another one.");
  }
};
for (const button of document.querySelectorAll("[data-close]")) button.onclick = () => button.closest("dialog").close();
