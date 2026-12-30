"use strict";

// Reading: books per person. Titles and covers come from Open Library, a free public catalogue.
const STATUSES = { reading: "In progress", bought: "Bought", wishlist: "Wishlist", read: "Read" };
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
    stars.setAttribute("aria-label", `${book.rating} of 5 stars`);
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
  $("home-reading").textContent = having(books, "reading").length ? `${having(books, "reading").length} in progress` : "Books read and wanted";
  renderPeople("reading", (person) => {
    const mine = books.filter((book) => book.person_id === person.id);
    return mine.length ? `${having(mine, "read").length} read, ${having(mine, "wishlist").length} on the wishlist` : "No books yet";
  });

  const { page, person } = openPerson();
  if (page !== "reading" || !person) return;
  const mine = books.filter((book) => book.person_id === person.id).sort((a, b) => a.title.localeCompare(b.title));
  const years = [...new Set(having(mine, "read").map((book) => book.finished_on?.slice(0, 4) ?? ""))].sort().reverse();
  $("reading-empty").hidden = mine.length > 0;
  $("reading-list").replaceChildren(
    ...["reading", "bought", "wishlist"].filter((status) => having(mine, status).length).map((status) => bookSection(STATUSES[status], having(mine, status))),
    ...years.map((year) => bookSection(year ? `Read in ${year}` : "Read, year unknown", having(mine, "read").filter((book) => (book.finished_on?.slice(0, 4) ?? "") === year))),
  );
}

/* ---------- Finding a book ---------- */

const asIsbn = (text) => /^(97[89]\d{10}|\d{9}[\dX])$/i.test(text.replace(/[\s-]/g, "")) ? text.replace(/[\s-]/g, "") : "";

async function findBooks(text) {
  const isbn = asIsbn(text);
  const response = await fetch(`https://openlibrary.org/search.json?${new URLSearchParams({
    q: isbn ? `isbn:${isbn}` : text, limit: 8, fields: "title,author_name,cover_i,editions,editions.title,editions.cover_i",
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
  showResults("Searching", [], asIsbn(text) ? "" : text);
  try {
    const books = await findBooks(text);
    if (current !== search) return;
    showResults(books.length ? "Tap the right book" : "No book found. Check the spelling, or add it by hand.", books, asIsbn(text) ? "" : text);
  } catch (error) {
    console.error(error);
    if (current === search) showResults("The book search is not reachable now. You can still add it by hand.", [], asIsbn(text) ? "" : text);
  }
}
$("book-form").onsubmit = (event) => {
  event.preventDefault();
  $("book-search").blur();
  if ($("book-search").value.trim()) searchBooks($("book-search").value.trim());
};

/* ---------- Photo: read the barcode, or keep the picture as the cover ---------- */

// Downloaded only when a photo is used. The hashes make sure nobody has changed the files.
const SCANNER = "https://cdn.jsdelivr.net/npm/zxing-wasm@3.1.9/dist/";
let scanner;
function loadScanner() {
  scanner ??= (async () => {
    const script = el("script");
    script.src = `${SCANNER}iife/reader/index.js`;
    script.integrity = "sha384-4bgR7L4gLLFj4JAqkIitb1UdvY6YljSWi2e40joYsNNWINRFTKQuWvMBMVIeFOgh";
    script.crossOrigin = "anonymous";
    await new Promise((resolve, reject) => { script.onload = resolve; script.onerror = reject; document.head.append(script); });
    const file = await fetch(`${SCANNER}reader/zxing_reader.wasm`, { integrity: "sha384-e1dVFHrX4R8BrSuqYyKC65taezRJ6znlrUR+y30+08/evqUQM6lF441rMNJmrBbu" });
    await ZXingWASM.prepareZXingModule({ overrides: { wasmBinary: await file.arrayBuffer() }, fireImmediately: true });
  })();
  scanner.catch(() => { scanner = undefined; });
  return scanner;
}

function drawPhoto(image, longest) {
  const canvas = el("canvas"), scale = Math.min(1, longest / Math.max(image.naturalWidth, image.naturalHeight));
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

$("book-photo").onchange = async () => {
  const [file] = $("book-photo").files;
  $("book-photo").value = "";
  if (!file) return;
  const current = ++search;
  showResults("Reading the photo");
  const image = new Image();
  image.src = URL.createObjectURL(file);
  try {
    await image.decode();
  } catch {
    return showResults("This picture could not be opened. Try another one.");
  } finally {
    URL.revokeObjectURL(image.src);
  }
  let isbn;
  try {
    await loadScanner();
    const canvas = drawPhoto(image, 2000);
    const codes = await ZXingWASM.readBarcodes(canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height), { formats: ["EAN-13"], tryHarder: true });
    isbn = codes.map(({ text }) => asIsbn(text)).find(Boolean);
  } catch (error) {
    console.error(error);
  }
  if (current !== search) return;
  if (isbn) return searchBooks(isbn);
  closeResults();
  addBook({ title: "", author: "", cover: drawPhoto(image, 220).toDataURL("image/jpeg", 0.6) });
  $("book-hint").textContent = "No book barcode in this photo, so it is used as the cover. Type the title, or cancel and photograph the barcode on the back.";
};

/* ---------- Add or change a book ---------- */

let editedBook;
function addBook(book) {
  const { person } = openPerson();
  const known = book.title && familyView().books.find((each) => each.person_id === person.id && sameText(each.title) === sameText(book.title) && sameText(each.author) === sameText(book.author));
  openBook(known || { ...book, person_id: person.id, status: "wishlist", finished_on: null });
  if (known) $("book-hint").textContent = `Already on ${person.name}'s list.`;
}
function openBook(book) {
  editedBook = book;
  $("book-heading").textContent = book.id ? "Edit book" : "Add book";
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
  toast("Book removed", () => changeFamily("books", "upsert", book));
};
for (const button of document.querySelectorAll("[data-close]")) button.onclick = () => button.closest("dialog").close();
