const $ = (id) => document.getElementById(id);
const genres = [
  ["Dream pop", 1, "Mixes"],
  ["Deep focus", 16, "Playlists"],
  ["City lights", 10, "Albums"],
  ["Sunset drive", 17, "Playlists"],
  ["Golden hour", 14, "Mixes"],
  ["Midnight jazz", 15, "Playlists"],
  ["Electronic", 2, "Mixes"],
  ["Soul", 3, "Albums"],
  ["Ambient", 13, "Mixes"],
  ["Live sessions", 7, "Playlists"],
  ["Alternative", 4, "Albums"],
  ["Classical", 11, "Albums"],
  ["R&B", 18, "Playlists"],
  ["New releases", 9, "Albums"],
  ["Indie rock", 8, "Mixes"],
  ["House", 6, "Playlists"],
];
let catalog = [];
export function updateCatalog(cards) {
  if (!cards?.length || JSON.stringify(cards) === JSON.stringify(catalog))
    return false;
  catalog = cards;
  return true;
}
export function openTidal(path = "/") {
  const url = "https://listen.tidal.com" + path;
  if (window.webkit?.messageHandlers?.tidal)
    return window.webkit.messageHandlers.tidal.postMessage(url);
  window.open(url, "_blank", "noopener");
}
const explore = (name) => openTidal("/search?q=" + encodeURIComponent(name));
function make(tag, text) {
  const e = document.createElement(tag);
  e.textContent = text;
  return e;
}
function cover(n) {
  const img = new Image();
  img.alt = "";
  img.src = "covers/c" + String(n).padStart(2, "0") + ".jpg";
  return img;
}
export function homeUI({ local, show, tracks, play }) {
  let filter = "",
    sorted = false;
  function library() {
    const box = $("categories");
    box.replaceChildren();
    const entries = catalog.length
      ? catalog
          .map((c) => [
            c.name,
            1,
            {
              mix: "Mixes",
              album: "Albums",
              playlist: "Playlists",
              artist: "Artists",
            }[c.path.split("/")[1]],
            c.path,
          ])
          .filter((g) => !filter || g[2] === filter)
      : filter === "Artists"
        ? [
            ...new Set(
              tracks
                .map((t) => t.name.split(" - ")[0])
                .filter((x, i) => x !== tracks[i].name),
            ),
          ].map((x) => [x, 1, "Artists"])
        : genres.filter((g) => !filter || g[2] === filter);
    if (sorted) entries.sort((a, b) => a[0].localeCompare(b[0]));
    for (const [name, , kind, path] of entries) {
      const b = make("button", name);
      b.append(
        make("span", " · " + (kind === "Mixes" ? "Mix" : kind.slice(0, -1))),
      );
      b.title = path ? "Open on TIDAL" : "Search TIDAL for " + name;
      b.onclick = () => (path ? openTidal(path) : explore(name));
      box.append(b);
    }
    if (!entries.length)
      box.append(make("p", "Add files named Artist - Title to list artists."));
  }
  library();
  $("sort").onclick = () => {
    sorted = !sorted;
    $("sort").textContent = sorted ? "A–Z ☰" : "Recents ☰";
    library();
  };
  for (const b of $("filters").children)
    b.onclick = () => {
      filter = filter === b.textContent ? "" : b.textContent;
      for (const el of $("filters").children)
        el.classList.toggle("active", el.textContent === filter);
      library();
    };
  $("menu").onclick = () => ($("commands").hidden = !$("commands").hidden);
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#menu")) $("commands").hidden = true;
  });
  $("home").onclick = () => show("Home");
  $("add").onclick = () => $("pick").click();
  $("search").onkeydown = (e) => {
    if (e.key === "Enter" && e.target.value.trim()) explore(e.target.value);
    if (e.key === "Escape") {
      e.target.value = "";
      e.target.blur();
      e.target.dispatchEvent(new Event("input"));
    }
  };
  return function draw(view) {
    library();
    const box = $("shelves");
    box.replaceChildren();
    $("home").classList.toggle("active", view === "Home");
    if (view !== "Home") return;
    const hour = new Date().getHours();
    $("heading").textContent =
      hour < 5
        ? "Still up"
        : hour < 12
          ? "Good morning"
          : hour < 18
            ? "Good afternoon"
            : "Good evening";
    const query = $("search").value.toLowerCase();
    function shelf(label, entries) {
      const grid = make("div", "");
      grid.className = "grid";
      for (const [name, n, desc, action, image] of entries) {
        if (!name.toLowerCase().includes(query)) continue;
        const b = make("button", "");
        b.className = label ? "card" : "tile";
        const face = n ? cover(n) : make("div", "♥");
        if (image) face.src = image;
        if (!n) face.className = "heart";
        b.append(face, make(label ? "b" : "span", name));
        if (label) b.append(make("span", desc));
        b.onclick = action || (() => explore(name));
        b.title = action ? name : "Search TIDAL for " + name;
        grid.append(b);
      }
      if (grid.children.length) {
        if (label) box.append(make("h2", label));
        box.append(grid);
      }
    }
    const linked = catalog.map((c, i) => [
      c.name,
      [2, 3, 13, 7, 10, 14][i % 6],
      "TIDAL",
      () => openTidal(c.path),
      c.image,
    ]);
    shelf("", [
      ["Liked Songs", 0, "", () => local("Liked songs")],
      ...[...linked, ...genres].slice(0, 6),
      ["On This Mac", 21, "", () => local("Local files")],
    ]);
    const files = tracks.filter((t) => t.name.toLowerCase().includes(query));
    if (files.length)
      shelf(
        "On This Mac",
        files
          .slice(-8)
          .reverse()
          .map((t, i) => [
            t.name,
            [2, 3, 13, 7][i % 4],
            "Local audio",
            () => play(t),
          ]),
      );
    if (linked.length) shelf("On TIDAL", linked.slice(0, 8));
    else
      shelf(
        "Explore on TIDAL",
        genres.slice(6, 10).map(([name, n]) => [name, n, "Search TIDAL"]),
      );
    shelf(
      "New releases",
      genres
        .slice(10, 13)
        .concat([genres[14]])
        .map(([name, n]) => [name + " new releases", n, "Search TIDAL"]),
    );
    if (query) {
      const b = make(
        "button",
        "Search TIDAL for “" + $("search").value + "” ↗",
      );
      b.onclick = () => explore(query);
      box.prepend(b);
    }
  };
}
