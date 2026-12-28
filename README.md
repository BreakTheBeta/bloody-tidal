# Bloody TIDAL

A desktop Chrome companion for [TIDAL](https://listen.tidal.com/) and a local music player, rebuilt from [Bloodify](https://github.com/awesamarth/bloodify). It adds a crimson theme to the web player and opens a separate studio tab with transport controls, an equalizer and five full-window visualizers.

**Compatibility preview.** Tested in Chromium with a simulated player, synthetic audio and a local WAV. Signed-in TIDAL playback has not been verified. TIDAL controls can change and protected streams may be silent in tab capture. Stop live audio to return sound to the web player.

## Install

1. Download [bloody-tidal.zip](https://github.com/BreakTheBeta/bloody-tidal/releases/latest/download/bloody-tidal.zip) and extract it to a permanent folder.
2. In desktop Chrome 116 or later, open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and select the folder containing `manifest.json`. From a source checkout, select `extension/`.
3. Pin Bloody TIDAL in Chrome. Reload any open TIDAL tabs.

## Listen

Open [listen.tidal.com](https://listen.tidal.com/), sign in there and play a track. Click the extension on that tab or press **Alt Shift Y**. Keep the web player open. Use **Return to TIDAL** for search, your collection, lyrics, playlists, queue and playback quality. Full tracks require the appropriate account and browser support. The studio sends play, pause, previous, next, shuffle, repeat and favorite clicks to the web player.

**Enable live audio** routes the tab's sound through the studio. Start with low volume. The meter should move with the music. If sound cuts out, click **Stop live audio** or close the studio. A reload or navigation may require reconnecting. Audio goes through the browser mixer, so output is not bit-perfect. The visuals contain motion and bright, rapidly changing light.

For local playback, open the extension on any other tab, drop files into the studio or choose **Add folder**. Playback depends on Chrome's codecs. Click a filename to play, **＋** to queue, or **Add to…** to save to a session playlist. **Up next** supports moving and removing entries. Local files, likes and playlists last until you close or reload the studio. Switching to local files from the linked studio requests a pause on TIDAL.

Space toggles playback. V opens or closes visuals, E opens the equalizer, S shuffles and R cycles repeat. Q opens the local queue and / searches the local list. Use the visual menu to switch between Tunnel, Light show, Minimal, Blocks and Melt.

## Implementation and privacy

This is a JavaScript and Web Audio port for Chrome, not a native Mac build. TIDAL handles authentication, streaming and account features. The [public developer SDK](https://developer.tidal.com/documentation/api-sdk/api-sdk-overview) describes third-party preview playback. This project leaves full playback in the official web player.

- The extension runs a theme and control script only on listen.tidal.com. It reads displayed track information and clicks existing controls. It does not read passwords, cookies or tokens.
- The activeTab and tabCapture permissions allow opt-in audio routing. Audio is processed in memory. No recording, uploads, analytics or backend. Only EQ gains persist in local storage.
- The queue and twelve preset curves are adapted from [Bloodify at 6ea7aed](https://github.com/awesamarth/bloodify/tree/6ea7aed1316502c939a04c16e67d385d08872a8b). The ten peaking filters, preamp and compressor use Web Audio. The five Canvas visuals reinterpret the original scenes. Bloodify's custom shader runtime, offline cache and native macOS integration are outside this build.

## Test

Use Node 22 or newer. No build step or runtime npm dependencies.

```sh
npm ci --include=dev
npx playwright install chromium
npm test
```

The integration test intercepts the TIDAL URL locally and checks controls, audio levels, visuals, EQ, local playback and capture shutdown. On Linux with xdotool and Xvfb, run `HOTKEY_TEST=1 xvfb-run -a npm test` to exercise the actual extension shortcut and Chrome's permission flow.

[MIT](LICENSE) · Unofficial project, unaffiliated with TIDAL.
