chrome.action.onClicked.addListener(async (tab) => {
  const tidal = tab.url?.startsWith("https://listen.tidal.com/");
  const url =
    chrome.runtime.getURL("index.html") + (tidal ? "?tab=" + tab.id : "");
  const existing = (await chrome.tabs.query({})).find((t) => t.url === url);
  if (existing) {
    await chrome.windows.update(existing.windowId, { focused: true });
    await chrome.tabs.update(existing.id, { active: true });
  } else await chrome.tabs.create({ url });
});
