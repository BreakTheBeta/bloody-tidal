// Keep TIDAL in control of its session, queue, and media.
chrome.runtime.onMessage.addListener((command, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return;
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
  reply({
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
});
