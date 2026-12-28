import { execFileSync } from "node:child_process";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Queue } from "../extension/queue.js";
import { curves } from "../extension/curves.js";
import { chromium } from "playwright";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
test("explicit choices, history, repeat and manual skip", () => {
  const q = new Queue();
  q.start([1, 2, 3], 1);
  q.mine.push(4);
  q.repeat = "One";
  assert.equal(q.next(false), 1);
  assert.equal(q.next(), 4);
  assert.equal(q.next(), 2);
  assert.equal(q.back(), 4);
  assert.equal(q.next(), 2);
  q.repeat = "All";
  assert.equal(q.next(), 3);
  assert.equal(q.next(), 1);
  q.shuffle = true;
  q.deal();
  assert.deepEqual(q.rest.sort(), [2, 3]);
});
test("12 curves with preamp and ten bands", () => {
  assert.equal(Object.keys(curves).length, 12);
  for (const v of Object.values(curves)) {
    assert.equal(v.length, 11);
    assert.ok(v.every((db) => Math.abs(db) <= 12));
  }
});
test("Chromium extension with simulated TIDAL controls and a local WAV", async (t) => {
  const dir = resolve("extension");
  const id = createHash("sha256")
    .update(dir)
    .digest("hex")
    .slice(0, 32)
    .replace(/./g, (x) => String.fromCharCode(97 + parseInt(x, 16)));
  const hotkey = process.env.HOTKEY_TEST === "1";
  const ctx = await chromium.launchPersistentContext("", {
    headless: !hotkey,
    channel: "chromium",
    args: [
      "--ozone-platform=x11",
      "--disable-extensions-except=" + dir,
      "--load-extension=" + dir,
      ...(hotkey ? [] : ["--allowlisted-extension-id=" + id]),
    ],
  });
  t.after(() => ctx.close());
  const errors = [];
  ctx.on("weberror", (e) => errors.push(e.error().message));
  const web = await ctx.newPage();
  await web.route("**/*", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<title>TIDAL</title><footer id="footerPlayer"><span data-test="footer-track-title">Test signal</span><button data-test="play" onclick="this.dataset.test=\'pause\';const a=new AudioContext();const o=a.createOscillator();const g=a.createGain();g.gain.value=.01;o.connect(g).connect(a.destination);o.start()">Play</button></footer>',
    }),
  );
  await web.goto("https://listen.tidal.com/");
  const worker =
    ctx.serviceWorkers()[0] || (await ctx.waitForEvent("serviceworker"));
  const target = await worker.evaluate(
    async () => (await chrome.tabs.query({ active: true }))[0].id,
  );
  let page;
  if (hotkey) {
    await web.bringToFront();
    await web.waitForTimeout(400);
    execFileSync("xdotool", [
      "search",
      "--onlyvisible",
      "--name",
      "TIDAL",
      "windowfocus",
    ]);
    const opened = ctx.waitForEvent("page", { timeout: 5000 });
    execFileSync("xdotool", ["key", "alt+shift+y"]);
    page = await opened;
  } else page = await ctx.newPage();
  page.setDefaultTimeout(4500);
  if (!hotkey)
    await page.goto("chrome-extension://" + id + "/index.html?tab=" + target);
  await page.locator("#title").getByText("Test signal").waitFor();
  assert.equal(await page.locator(".tile").count(), 8);
  await page.evaluate(() => document.fonts.ready);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  await web.evaluate(() => {
    const a = document.createElement("a");
    a.href = "/album/987";
    a.textContent = "Sample album";
    document.body.append(a);
  });
  await page.locator(".tile").getByText("Sample album").waitFor();
  await page.fill("#search", "Sample album");
  assert.equal(await page.locator(".tile").count(), 1);
  await page.fill("#search", "");
  await page.click("#toggle");
  await web.locator("[data-test=pause]").waitFor();
  await page.click("#connect");
  await page.waitForFunction(
    () =>
      document.querySelector("#connect").hidden ||
      document.querySelector("#notice").textContent,
  );
  assert.equal(await page.textContent("#notice"), "");
  await page.waitForFunction(async () => {
    const { analyser } = await import("./audio.js");
    const b = new Uint8Array(256);
    analyser.getByteFrequencyData(b);
    return b.some((x) => x > 0);
  });
  await page.click("#eq");
  await page.selectOption("#preset", "Rock");
  assert.equal(await page.locator("#bands input").first().inputValue(), "-2.5");
  await page.keyboard.press("Escape");
  await page.click("#visual");
  for (const look of ["Melt", "Minimal", "Blocks", "Light show", "Tunnel"]) {
    await page.selectOption("#look", look);
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r(true))),
        ),
    );
  }
  await page.click("#close");
  const buffer = Buffer.alloc(160044);
  buffer.write("RIFF");
  buffer.writeUInt32LE(buffer.length - 8, 4);
  buffer.write("WAVEfmt ", 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(8000, 24);
  buffer.writeUInt32LE(16000, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(buffer.length - 44, 40);
  await page.setInputFiles("#pick", {
    name: "Local.wav",
    mimeType: "audio/wav",
    buffer,
  });
  await page.click("#home");
  await page.locator(".card").getByText("Local.wav").waitFor();
  await page.click("#back");
  await page.click(".row button");
  await page.waitForFunction(
    () => Number(document.querySelector("#seek").value) > 0,
  );
  assert.equal(await page.textContent("#title"), "Local.wav");
  await page.waitForFunction(async () =>
    (await chrome.tabCapture.getCapturedTabs()).every(
      (t) => t.status === "stopped",
    ),
  );
  await page.click("#menu");
  await page.click("#source");
  await page.click("#connect");
  await page.waitForSelector("#stop");
  await page.click("#stop");
  await page.waitForSelector("#connect");
  await page.click("#connect");
  await page.waitForSelector("#stop");
  await web.goto("https://example.org/");
  await page.waitForSelector("#connect");
  await page.waitForFunction(async () =>
    (await chrome.tabCapture.getCapturedTabs()).every(
      (t) => t.status === "stopped",
    ),
  );
  assert.deepEqual(errors, []);
});
test("Mac web resources start with a simulated WebKit message handler", async (t) => {
  const { build } = await import("esbuild");
  const { readFileSync } = await import("node:fs");
  const bundle = await build({
    entryPoints: ["extension/studio.js"],
    bundle: true,
    write: false,
  });
  const browser = await chromium.launch({ channel: "chromium" });
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: { width: 1280, height: 820 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.webkit = {
      messageHandlers: {
        tidal: {
          postMessage: async (value) => {
            if (value.startsWith("https://"))
              window.dispatchEvent(new Event("tidal-open"));
            return { title: "Test player", artist: "Test", playing: false };
          },
        },
      },
    };
  });
  await page.route("https://studio.invalid/**", (route) => {
    const file = new URL(route.request().url()).pathname.slice(1);
    if (file === "index.html")
      return route.fulfill({
        contentType: "text/html",
        body: readFileSync("extension/index.html", "utf8").replace(
          'type="module" src="studio.js"',
          'src="bundle.js"',
        ),
      });
    if (file === "bundle.js")
      return route.fulfill({
        contentType: "application/javascript",
        body: bundle.outputFiles[0].text,
      });
    return route.fulfill({ path: resolve("extension", file) });
  });
  await page.goto("https://studio.invalid/index.html");
  await page.waitForSelector(".tile", { timeout: 3000 });
  await page.evaluate(() => document.fonts.ready);
  assert.equal(
    await page
      .locator("footer")
      .evaluate((el) => el.getBoundingClientRect().bottom),
    820,
  );
  if (process.env.HOME_SHOT)
    await page.screenshot({ path: process.env.HOME_SHOT });
  await page.click("#menu");
  await page.click("#source");
  await page
    .locator("#title")
    .getByText("Test player")
    .waitFor({ timeout: 3000 });
  assert.equal(await page.isVisible("#connect"), false);
  assert.deepEqual(errors, []);
});
