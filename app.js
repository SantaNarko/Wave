const files = document.getElementById("files");
const tracks = document.getElementById("tracks");
const message = document.getElementById("message");
const audio = document.getElementById("audio");
const playing = document.getElementById("playing");
const toggleBtn = document.getElementById("toggle");

const AUDIO_EXT = /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|webm|weba|mp4)$/i;

let songs = [];   // { id, name, url }
let current = -1;

/* ---------- Saugojimas (IndexedDB), kad dainos neišnyktų po perkrovimo ---------- */
const DB_NAME = "wave";
const STORE = "songs";
let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) return reject(new Error("no indexedDB"));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function dbAll() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result.sort((a, b) => a.order - b.order));
    req.onerror = () => reject(req.error);
  });
}

async function dbPut(item) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(item);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

async function dbDelete(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

/* ---------- Grojimas ---------- */
function playSong(index) {
  if (index < 0 || index >= songs.length) return;

  // Ta pati daina — tik pauzė / tęsimas, be paleidimo iš naujo
  if (index === current && audio.src) {
    audio.paused ? audio.play().catch(() => {}) : audio.pause();
    return;
  }

  current = index;
  audio.src = songs[index].url;
  playing.textContent = songs[index].name;
  audio.play().catch(() => {});
  updateMediaSession();
  render();
}

function removeSong(index) {
  const [song] = songs.splice(index, 1);
  if (!song) return;
  URL.revokeObjectURL(song.url);
  dbDelete(song.id).catch(() => {});

  if (index === current) {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    current = -1;
    playing.textContent = "Nothing playing";
  } else if (index < current) {
    current--;
  }
  render();
}

function render() {
  tracks.innerHTML = "";
  message.hidden = songs.length > 0;

  songs.forEach((song, index) => {
    const row = document.createElement("div");
    row.className = "track" + (index === current ? " active" : "");

    const name = document.createElement("span");
    name.className = "track-name";
    name.textContent = song.name;

    const play = document.createElement("button");
    const isPlaying = index === current && !audio.paused;
    play.textContent = isPlaying ? "Ⅱ Pause" : index === current ? "▶ Resume" : "▶ Play";
    play.onclick = () => playSong(index);

    const remove = document.createElement("button");
    remove.className = "remove";
    remove.title = "Remove";
    remove.textContent = "✕";
    remove.onclick = () => removeSong(index);

    row.append(name, play, remove);
    tracks.appendChild(row);
  });
}

function isAudio(file) {
  return (file.type && file.type.startsWith("audio/")) || AUDIO_EXT.test(file.name);
}

files.addEventListener("change", async event => {
  const picked = [...event.target.files].filter(isAudio);
  event.target.value = "";

  for (const file of picked) {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const name = file.name.replace(/\.[^.]+$/, "");
    songs.push({ id, name, url: URL.createObjectURL(file) });
    dbPut({ id, name, blob: file, order: Date.now() + songs.length }).catch(() => {});
  }

  if (picked.length === 0) {
    message.hidden = false;
    message.textContent = "Those files don't look like audio. Try MP3, M4A, WAV, FLAC or OGG.";
  }
  render();
});

/* ---------- Valdymas ---------- */
toggleBtn.onclick = () => {
  if (current === -1) {
    playSong(0);
  } else if (audio.paused) {
    audio.play().catch(() => {});
  } else {
    audio.pause();
  }
};

document.getElementById("next").onclick = () => {
  if (songs.length) playSong((current + 1) % songs.length);
};

document.getElementById("prev").onclick = () => {
  if (!songs.length) return;
  // Jei daina groja ilgiau nei 3 s — pradėti ją iš pradžių
  if (audio.currentTime > 3 && current !== -1) {
    audio.currentTime = 0;
    return;
  }
  playSong((current - 1 + songs.length) % songs.length);
};

audio.addEventListener("ended", () => {
  if (songs.length) playSong((current + 1) % songs.length);
});

audio.addEventListener("play", () => { toggleBtn.textContent = "Ⅱ"; render(); });
audio.addEventListener("pause", () => { toggleBtn.textContent = "▶"; render(); });

/* ---------- Užrakinto ekrano / ausinių mygtukai ---------- */
function updateMediaSession() {
  if (!("mediaSession" in navigator) || current < 0) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title: songs[current].name, artist: "Wave" });
}

if ("mediaSession" in navigator) {
  navigator.mediaSession.setActionHandler("play", () => audio.play().catch(() => {}));
  navigator.mediaSession.setActionHandler("pause", () => audio.pause());
  navigator.mediaSession.setActionHandler("nexttrack", () => document.getElementById("next").click());
  navigator.mediaSession.setActionHandler("previoustrack", () => document.getElementById("prev").click());
}

/* ---------- Paleidimas: atkurti išsaugotas dainas ---------- */
(async () => {
  try {
    const saved = await dbAll();
    songs = saved.map(s => ({ id: s.id, name: s.name, url: URL.createObjectURL(s.blob) }));
  } catch (e) {
    // IndexedDB nepasiekiama (pvz. privatus režimas) — veikia be išsaugojimo
  }
  render();
})();
