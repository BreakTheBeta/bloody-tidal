// Keep TIDAL in control of its session, queue, and media.
function playerCommand(command, reply) {
  const root = document.querySelector("#footerPlayer") || document;
  const find = (name) => root.querySelector('[data-test="' + name + '"]');
  const pause = find("pause");
  const buttons = {
    pause,
    toggle: pause || find("play"),
    next: find("next"),
    previous: find("previous"),
    shuffle: find("shuffle"),
    repeat: find("repeat"),
    favorite: find("footer-favorite-button"),
  };
  if (command === "pause" && !pause) return reply({});
  if (command !== "status") {
    const button = Object.hasOwn(buttons, command) && buttons[command];
    if (!button || button.disabled)
      return reply({
        error: "Control unavailable. Open the TIDAL tab to continue.",
      });
    button.click();
  }
  const info = find("track-info") || root;
  const cards = [];
  const seen = new Set();
  for (const a of document.querySelectorAll("a[href]")) {
    if (
      a.origin !== location.origin ||
      !/^\/(playlist|mix|album|artist)\/[\w-]+$/.test(a.pathname) ||
      seen.has(a.pathname)
    )
      continue;
    const name = (a.innerText || a.querySelector("img")?.alt || "").trim();
    if (!name) continue;
    seen.add(a.pathname);
    const src = a.querySelector("img")?.currentSrc;
    cards.push({
      name,
      path: a.pathname,
      image: src?.startsWith("https://resources.tidal.com/") ? src : null,
    });
    if (cards.length === 24) break;
  }
  reply({
    cards,
    title:
      root
        .querySelector(
          '[data-test^="footer-track-title"],[data-test="track-info"] [class*="titleContainer"]',
        )
        ?.textContent.trim() || document.title,
    artist: [...info.querySelectorAll('a[href*="/artist/"]')]
      .map((a) => a.textContent.trim())
      .join(", "),
    playing: !!pause,
  });
}
if (globalThis.chrome?.runtime?.onMessage)
  chrome.runtime.onMessage.addListener((command, sender, reply) => {
    if (sender.id === chrome.runtime.id) playerCommand(command, reply);
  });
