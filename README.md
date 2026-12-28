# Bloody TIDAL

A [Bloodify](https://github.com/awesamarth/bloodify) rebuild for TIDAL and local files. Home uses Bloodify’s Geist and Instrument Serif fonts, cover art, two-row shortcuts, library sidebar and compact player. The Mac app and Chrome extension share the same interface.

![Bloody TIDAL Home in the bundled interface](docs/home.png)

**Compatibility preview.** The screenshot shows the shared interface running in Chromium. The Mac app requires a source build and has not been compiled or run on macOS yet. Signed-in TIDAL playback remains unverified. Protected audio may be silent during Chrome tab capture.

## Mac app

On macOS 15 or later with Xcode command line tools and Node 22 or newer, run from the checkout:

```sh
npm ci --include=dev
./mac/build.sh
open "out/Bloody TIDAL.app"
```

Click **⌘ → Open TIDAL** to open the official player in a separate WebKit window. Use **⌘1** to return to your library. The app reads visible cards and playback controls from that window. Sign-in and playback depend on TIDAL supporting embedded WebKit. EQ and visuals in this version of the Mac app work with local audio only. The build is ad-hoc signed.

## Chrome extension

1. Download [bloody-tidal.zip](https://github.com/BreakTheBeta/bloody-tidal/releases/latest/download/bloody-tidal.zip) and extract it to a permanent folder.
2. In desktop Chrome 116 or later, open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and select the folder containing `manifest.json`. From a source checkout, select `extension/`.
3. Pin Bloody TIDAL in Chrome. Reload any open TIDAL tabs.

## Home

The library displays links available on the connected TIDAL page. Before connecting, the genre shortcuts and cover shelves open TIDAL searches. They use illustrative artwork from Bloodify’s example library. These are discovery shortcuts, not synchronized account playlists. Type to filter Home and press Enter to search TIDAL. Use **⌘** in the upper right to open TIDAL or import a folder.

## Listen in Chrome

Open [listen.tidal.com](https://listen.tidal.com/), sign in there and play a track. Click the extension on that tab or press **Alt Shift Y**. Keep the web player open. Use **Return to TIDAL** for search, your collection, lyrics, playlists, queue and playback quality. Full tracks require the appropriate account and browser support. The studio sends play, pause, previous, next, shuffle, repeat and favorite clicks to the web player.

**◎ Enable live audio** routes the tab's sound through the studio. Start with low volume. Use the bottom bar to open the visualizer or EQ. If sound cuts out, click **Stop live audio** or close the studio. A reload or navigation may require reconnecting. Audio goes through the browser mixer, so output is not bit-perfect. The visuals contain motion and bright, rapidly changing light.

For local playback, open the extension on any other tab, drop files into the studio or choose **Add folder**. Playback depends on Chrome's codecs. Click a filename to play, **＋** to queue, or **Add to…** to save to a session playlist. **Up next** supports moving and removing entries. Local files, likes and playlists last until you close or reload the studio. Switching to local files from the linked studio requests a pause on TIDAL.

Space toggles playback. V opens or closes visuals, E opens the equalizer, S shuffles and R cycles repeat. Q opens the local queue and / searches the local list. Use the visual menu to switch between Tunnel, Light show, Minimal, Blocks and Melt.

## Implementation and privacy

The Mac target uses AppKit and WebKit. Both targets use JavaScript and Web Audio. TIDAL handles authentication, streaming and account features. The [public developer SDK](https://developer.tidal.com/documentation/api-sdk/api-sdk-overview) describes third-party preview playback. This project leaves full playback in the official web player.

- The extension runs a theme and control script only on listen.tidal.com. It reads displayed track information and clicks existing controls. It does not read passwords, cookies or tokens.
- The activeTab and tabCapture permissions allow opt-in audio routing. Audio is processed in memory. No recording, uploads, analytics or backend. Only EQ gains persist in local storage.
- The queue and twelve preset curves are adapted from [Bloodify at 6ea7aed](https://github.com/awesamarth/bloodify/tree/6ea7aed1316502c939a04c16e67d385d08872a8b). The ten peaking filters, preamp and compressor use Web Audio. The five Canvas visuals reinterpret the original scenes. Bloodify's custom shader runtime, offline cache and original Blood/Metal runtime are outside this build.

## Test

Use Node 22 or newer. The Chrome extension runs directly from source. The Mac build uses esbuild.

```sh
npm ci --include=dev
npx playwright install chromium
npm test
```

The integration test intercepts the TIDAL URL locally and checks controls, audio levels, visuals, EQ, local playback and capture shutdown. On Linux with xdotool and Xvfb, run `HOTKEY_TEST=1 xvfb-run -a npm test` to exercise the actual extension shortcut and Chrome's permission flow.

The artwork and adapted code come from Bloodify under the [MIT license](LICENSE). The fonts retain their [Geist](extension/fonts/Geist-OFL.txt) and [Instrument Serif](extension/fonts/InstrumentSerif-OFL.txt) SIL Open Font Licenses.

[MIT](LICENSE) · Unofficial project, unaffiliated with TIDAL.
