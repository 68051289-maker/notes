const STORAGE_KEY = "notes";

const form = document.getElementById("note-form");
const input = document.getElementById("note-text");
const list = document.getElementById("note-list");
const empty = document.getElementById("empty");
const error = document.getElementById("error");
const offline = document.getElementById("offline");

// Notes are stored on this device only, newest first.
function loadNotes() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function showNotes(notes) {
  list.replaceChildren(
    ...notes.map((note) => {
      const item = document.createElement("li");
      const text = document.createElement("p");
      const time = document.createElement("time");
      // textContent shows the note as plain text, never as HTML.
      text.textContent = note.text;
      time.dateTime = note.created;
      time.textContent = new Date(note.created).toLocaleString([], {
        dateStyle: "medium",
        timeStyle: "short",
      });
      item.append(text, time);
      return item;
    })
  );
  empty.hidden = notes.length > 0;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  const notes = [{ text, created: new Date().toISOString() }, ...loadNotes()];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  } catch {
    error.textContent = "This note could not be saved. Browser storage may be full or turned off.";
    error.hidden = false;
    return;
  }
  error.hidden = true;
  form.reset();
  showNotes(notes);
  input.focus();
});

// navigator.onLine can say "online" when there is no real connection,
// so also ask the server for a small file. The "?check" address is never
// in the saved copies, so this request fails when the network does.
let retry;
async function showConnection() {
  clearTimeout(retry);
  let connected = navigator.onLine;
  if (connected) {
    try {
      await fetch("manifest.json?check=" + Date.now(), { cache: "no-store" });
    } catch {
      connected = false;
    }
  }
  offline.hidden = connected;
  // While offline, look again every 3 seconds.
  if (!connected) {
    clearTimeout(retry);
    retry = setTimeout(showConnection, 3000);
  }
}
window.addEventListener("online", showConnection);
window.addEventListener("offline", showConnection);

showNotes(loadNotes());
showConnection();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch((reason) => {
    console.error("Service worker did not register:", reason);
  });
}
