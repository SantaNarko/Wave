const files = document.getElementById("files");
const tracks = document.getElementById("tracks");
const message = document.getElementById("message");
const audio = document.getElementById("audio");
const playing = document.getElementById("playing");

let songs = [];
let current = -1;

function playSong(index) {
  if (index < 0 || index >= songs.length) return;

  current = index;
  audio.src = songs[index].url;
  playing.textContent = songs[index].name;

  audio.play().catch(() => {});
  render();
}

function render() {
  tracks.innerHTML = "";
  message.hidden = songs.length > 0;

  songs.forEach((song, index) => {
    const row = document.createElement("div");
    row.className = "track";

    const name = document.createElement("span");
    name.className = "track-name";
    name.textContent = song.name;

    const play = document.createElement("button");
    play.textContent = index === current ? "♫ Playing" : "▶ Play";
    play.onclick = () => playSong(index);

    row.append(name, play);
    tracks.appendChild(row);
  });
}

files.addEventListener("change", event => {
  for (const file of event.target.files) {
    if (!file.type.startsWith("audio/")) continue;

    songs.push({
      name: file.name.replace(/\.[^.]+$/, ""),
      url: URL.createObjectURL(file)
    });
  }

  render();
  event.target.value = "";
});

document.getElementById("toggle").onclick = () => {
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
  if (songs.length) {
    playSong((current - 1 + songs.length) % songs.length);
  }
};

audio.addEventListener("ended", () => {
  if (songs.length) playSong((current + 1) % songs.length);
});

audio.addEventListener("play", () => {
  document.getElementById("toggle").textContent = "Ⅱ";
});

audio.addEventListener("pause", () => {
  document.getElementById("toggle").textContent = "▶";
});

render();