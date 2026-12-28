import { audio, setupEQ, resume, capture, disconnect } from "./audio.js";
import { Queue } from "./queue.js";
import { visuals } from "./visuals.js";
const $ = (id) => document.getElementById(id);
setupEQ($);
visuals($);
const mac = window.webkit?.messageHandlers?.tidal;
const tab = Number(new URL(location.href).searchParams.get("tab"));
const q = new Queue(),
  tracks = [],
  lists = new Map([["Liked songs", []]]);
let remote = !!tab,
  live = false,
  view = "Home",
  url,
  timer;
function notify(message) {
  clearTimeout(timer);
  $("notice").textContent = message;
  timer = setTimeout(() => ($("notice").textContent = ""), 6500);
}
function display(title, artist, playing) {
  $("title").textContent = title;
  $("artist").textContent = artist;
  $("toggle").textContent = playing ? "Ⅱ" : "▶";
}
async function send(command = "status") {
  try {
    const state = await (mac
      ? mac.postMessage(command)
      : chrome.tabs.sendMessage(tab, command));
    if (!remote) return;
    if (!state.title && !state.error) return;
    if (updateCatalog(state.cards)) drawHome(view);
    if (state.error)
      return command === "status" ? undefined : notify(state.error);

    $("byline").textContent = state.artist;
    display(state.title, state.artist || "TIDAL", state.playing);
  } catch {
    if (remote) {
      if (live) stopLive();
      $("connect").hidden = !!mac;
      $("guide").textContent =
        "TIDAL unavailable. Reload the player and click the extension on that tab.";
    }
  }
}
function switchMode(tidal) {
  remote = tidal;
  if (remote) {
    audio.pause();
    send();
  } else {
    disconnect();
    live = false;
    display(q.now?.name || "Nothing playing", "Local audio", !audio.paused);
  }
  $("seek").hidden = remote;
  $("time").hidden = remote;
  $("volume").disabled = remote && !live;
  $("connect").hidden = !!mac || !remote || live;
  $("byline").hidden = !remote;
  $("meter").hidden = $("stop").hidden = !live;
  $("eyebrow").textContent = remote ? "TIDAL WEB PLAYER" : "ON THIS COMPUTER";
  $("guide").textContent = remote
    ? live
      ? "Live audio connected. Open the equalizer or visualizer."
      : "Use TIDAL for search, playlists and lyrics. Enable live audio for EQ and visuals when available."
    : "Drop audio here or add a folder. For streaming, open TIDAL and click the extension there.";
  $("source").textContent = remote
    ? "Return to TIDAL ↗"
    : tab
      ? "Switch to TIDAL"
      : "Open TIDAL ↗";
  $("repeat").title = remote ? "Repeat" : "Repeat · " + q.repeat;
  $("repeat").textContent = !remote && q.repeat === "One" ? "↻¹" : "↻";
  $("repeat").classList.toggle("active", !remote && q.repeat !== "Off");
  $("shuffle").classList.toggle("active", !remote && q.shuffle);
  $("favorite").textContent =
    !remote && lists.get("Liked songs").includes(q.now) ? "♥" : "♡";
  render();
}
$("source").onclick = async () => {
  if (mac) {
    switchMode(true);
    show("Home");
    return openTidal();
  }
  if (!tab) return chrome.tabs.create({ url: "https://listen.tidal.com/" });
  if (!remote) {
    show("Home");
    return switchMode(true);
  }
  try {
    const t = await chrome.tabs.update(tab, { active: true });
    await chrome.windows.update(t.windowId, { focused: true });
  } catch {
    chrome.tabs.create({ url: "https://listen.tidal.com/" });
  }
};
let generation = 0;
function stopLive() {
  generation++;
  disconnect();
  live = false;
  switchMode(remote);
}
$("stop").onclick = stopLive;
// A tab capture can survive cross-origin navigation. Stop it on document changes.
if (!mac)
  chrome.tabs.onUpdated.addListener((id, change) => {
    if (
      id === tab &&
      change.status === "loading" &&
      (live || $("connect").disabled)
    )
      stopLive();
  });
$("connect").onclick = async () => {
  const session = ++generation;
  $("connect").disabled = true;
  try {
    await chrome.tabs.sendMessage(tab, "status");
    if (session !== generation || !remote) return;
    await capture(tab, () => {
      live = false;
      switchMode(true);
      notify("Live audio stopped.");
    });
    if (!remote || session !== generation) return disconnect();
    live = true;

    switchMode(true);
  } catch (e) {
    notify(
      "Audio unavailable. Click the extension on TIDAL again. " + e.message,
    );
  } finally {
    $("connect").disabled = false;
  }
};
function button(text, action, title = text) {
  const b = document.createElement("button");
  b.textContent = text;
  b.title = title;
  b.onclick = action;
  return b;
}
import { homeUI, updateCatalog, openTidal } from "./home.js";
const drawHome = homeUI({
  local,
  show,
  tracks,
  play: (t) => {
    if (remote) local("Local files");
    q.start(tracks, t);
    load(t);
  },
});
const historyViews = ["Home"];
let cursor = 0;
$("back").onclick = () => {
  if (cursor > 0) show(historyViews[--cursor], false);
};
$("forward").onclick = () => {
  if (cursor < historyViews.length - 1) show(historyViews[++cursor], false);
};
function show(name, remember = true) {
  if (remember && view !== name) {
    historyViews.splice(++cursor, Infinity, name);
  }
  document.querySelector("section").scrollTop = 0;
  view = name;
  $("search").value = "";
  render();
}
function render() {
  $("heading").textContent = view;
  $("guide").hidden = view === "Home" || tracks.length > 0;
  $("byline").hidden = true;
  $("meter").hidden = true;
  drawHome(view);
  $("rows").replaceChildren();
  if (view === "Home") return;
  if (!tracks.length) {
    $("guide").textContent =
      "Drop audio here or add a folder from your computer.";
    $("rows").append(
      button("Add folder", () => $("dir").click()),
      button("Add files", () => $("pick").click()),
    );
  }
  const queue = view === "Up next";
  const list = queue ? [...q.mine, ...q.rest] : lists.get(view) || tracks;
  const indices = list
    .map((_, i) => i)
    .filter((i) =>
      list[i].name.toLowerCase().includes($("search").value.toLowerCase()),
    );
  const matches = indices.map((i) => list[i]);
  for (const at of indices) {
    const track = list[at];
    const row = document.createElement("div");
    row.className = "row";
    const play = button(track.name, () => {
      q.start(matches, track);
      load(track);
    });
    play.classList.toggle("active", q.now === track);
    row.append(play);
    if (queue) {
      const change = (delta) => {
        if (delta === 0) list.splice(at, 1);
        else if (list[at + delta])
          [list[at], list[at + delta]] = [list[at + delta], list[at]];
        q.mine = list;
        q.rest = [];
        render();
      };
      row.append(
        button("↑", () => change(-1), "Move up"),
        button("↓", () => change(1), "Move down"),
        button("×", () => change(0), "Remove"),
      );
      play.onclick = () => {
        q.mine = list.slice(at);
        q.rest = [];
        load(q.next());
      };
    } else {
      row.append(
        button(
          "＋",
          () => {
            q.mine.push(track);
            notify("Added to queue");
          },
          "Add to queue",
        ),
      );
      const select = document.createElement("select");
      select.add(new Option("Add to…", ""));
      select.setAttribute("aria-label", "Add to playlist");
      for (const name of lists.keys()) select.add(new Option(name, name));
      select.onchange = () => {
        const dest = lists.get(select.value);
        if (dest && !dest.includes(track)) dest.push(track);
        select.selectedIndex = 0;
        render();
      };
      row.append(select);
      if (lists.has(view))
        row.append(
          button(
            "×",
            () => {
              list.splice(list.indexOf(track), 1);
              render();
            },
            "Remove from playlist",
          ),
        );
    }
    $("rows").append(row);
  }
}
function local(name) {
  if (remote) {
    if (tab || mac) send("pause");
    switchMode(false);
  }
  show(name);
}
$("all").onclick = () => local("Local files");
$("likes").onclick = () => local("Liked songs");
$("queue").onclick = () => local("Up next");
$("create").onclick = () => {
  const name = prompt("Playlist name")?.trim();
  if (
    !name ||
    lists.has(name) ||
    ["Home", "Local files", "Up next"].includes(name)
  )
    return;
  lists.set(name, []);
  $("lists").append(button(name, () => local(name)));
  local("Local files");
  notify("Use Add to… beside a track.");
};
$("search").oninput = render;
function add(files) {
  const items = [...files].filter(
    (f) =>
      f.type.startsWith("audio/") ||
      /\.(flac|wav|m4a|ogg|mp3|opus)$/i.test(f.name),
  );
  if (!items.length) return notify("No audio files found.");
  tracks.push(...items);
  local("Local files");
}
for (const [id, input] of [
  ["files", "pick"],
  ["folder", "dir"],
]) {
  $(id).onclick = () => $(input).click();
  $(input).onchange = (e) => {
    add(e.target.files);
    e.target.value = "";
  };
}
window.ondragover = (e) => e.preventDefault();
window.ondrop = (e) => {
  e.preventDefault();
  add(e.dataTransfer.files);
};
async function load(track) {
  if (!track) return;
  if (url) URL.revokeObjectURL(url);
  audio.src = url = URL.createObjectURL(track);
  switchMode(false);
  try {
    await resume();
    await audio.play();
  } catch (e) {
    if (e.name !== "AbortError")
      notify("Unable to play this file. " + e.message);
  }
}
audio.onended = () => load(q.next(false));
audio.onplay = audio.onpause = () => {
  if (!remote)
    display(q.now?.name || "Nothing playing", "Local audio", !audio.paused);
};
const stamp = (t) =>
  Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
audio.ontimeupdate = () => {
  if (audio.duration && isFinite(audio.duration)) {
    $("seek").value = (1000 * audio.currentTime) / audio.duration;
    $("seek").style.setProperty("--played", $("seek").value / 10 + "%");
    $("time").textContent =
      stamp(audio.currentTime) + " / " + stamp(audio.duration);
  }
};
$("seek").oninput = (e) => {
  if (audio.duration)
    audio.currentTime = (audio.duration * e.target.value) / 1000;
};
const controls = {
  toggle() {
    if (!q.now) {
      if (q.mine.length) return load(q.next());
      if (tracks.length) {
        q.start(tracks, tracks[0]);
        load(q.now);
      } else $("files").click();
    } else if (audio.paused) {
      resume();
      audio.play().catch((e) => notify(e.message));
    } else audio.pause();
  },
  next() {
    load(q.next());
  },
  previous() {
    if (q.past.length) load(q.back());
    else audio.currentTime = 0;
  },
  shuffle() {
    q.shuffle = !q.shuffle;
    q.deal();
    switchMode(false);
  },
  repeat() {
    q.repeat = { Off: "All", All: "One", One: "Off" }[q.repeat];
    switchMode(false);
  },
  favorite() {
    if (!q.now) return;
    const l = lists.get("Liked songs"),
      i = l.indexOf(q.now);
    if (i < 0) l.push(q.now);
    else l.splice(i, 1);
    switchMode(false);
  },
};
for (const [name, fn] of Object.entries(controls))
  $(name).onclick = () => (remote ? send(name) : fn());
for (const [action, id] of Object.entries({
  play: "toggle",
  pause: "toggle",
  previoustrack: "previous",
  nexttrack: "next",
}))
  navigator.mediaSession?.setActionHandler(action, () => {
    if (
      (action === "play" && !audio.paused) ||
      (action === "pause" && audio.paused)
    )
      return;
    if (!remote) $(id).click();
  });
$("eq").onclick = () => document.querySelector("dialog").showModal();
window.onkeydown = (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "l") {
    e.preventDefault();
    $("search").focus();
    return;
  }
  if (
    e.target.matches("input,select") ||
    document.querySelector("dialog[open]") ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey
  )
    return;
  const id = {
    " ": "toggle",
    v: $("stage").hidden ? "visual" : "close",
    e: "eq",
    q: "queue",
    s: "shuffle",
    r: "repeat",
    escape: "close",
  }[e.key.toLowerCase()];
  if (id) {
    e.preventDefault();
    $(id).click();
  }
  if (e.key === "/") {
    e.preventDefault();
    $("search").focus();
  }
};
if (mac)
  window.addEventListener("tidal-open", () => {
    show("Home");
    switchMode(true);
  });
switchMode(remote);
setInterval(() => {
  if (remote && !document.hidden) send();
}, 1000);
