# Bloody TIDAL · native Blood development branch

**This branch plays local files. TIDAL login, catalog access and streaming are still missing.** The [previous release](https://github.com/BreakTheBeta/bloody-tidal/releases/tag/v1.1.0) remains available separately.

Linux and macOS share a native Blood interface built on Blood's GPU toolkit with fonts and fallback artwork from [Bloodify](https://github.com/awesamarth/bloodify). A dedicated Blood worker decodes through libsndfile and sends samples to ALSA on Linux or SDL2’s Core Audio backend on macOS. There is no browser, WebView, Sone dependency, JavaScript runtime or playback subprocess.

## Build on 64-bit Linux

Install [Blood 0.0.26](https://github.com/anomalyco/blood/releases/tag/v0.0.26), Clang 19 or newer, the [Blood UI dependencies](https://github.com/anomalyco/blood/blob/v0.0.26/pkg/ui/README.md), and the ALSA and libsndfile development packages. On Ubuntu the audio packages are `libasound2-dev` and `libsndfile1-dev`. The tested renderer is [wgpu-native 29.0.1.1](https://github.com/gfx-rs/wgpu-native/releases/tag/v29.0.1.1), with headers in `/usr/local/include/webgpu` and the shared library in `/usr/local/lib`.

Run from the repository root for access to the fonts and covers.

```sh
mkdir -p out
blood build bloody.main -o out/bloody
out/bloody --devices
out/bloody "$HOME/Music"
```

## Build on Apple Silicon macOS 15 or newer

Install Xcode, [Blood 0.0.26](https://github.com/anomalyco/blood/releases/tag/v0.0.26) and Homebrew. Run these commands from the repository root.

```sh
brew install libsndfile sdl2
blood test
tools/build-macos
open "out/Bloody TIDAL.app"
```

The script packages the fonts and artwork, signs the app locally and lists the available audio outputs. Keep the Homebrew libraries installed. This is a local development build. The Blood code has been cross-compiled to arm64 macOS object files, but linking with the Apple SDK and playback on a Mac remain unverified.

## Using either player

Pass files or folders or start with no arguments to scan ~/Music. Search filters paths locally. Space pauses and resumes. Ctrl+Left and Ctrl+Right switch tracks on Linux. Use Command+Left and Command+Right on a Mac. The first four tracks have illustrative covers.

## macOS output

Choose **Audio output** in the sidebar for the system default or a named Core Audio device. The app queues signed 32-bit samples at the track rate. Core Audio or SDL can resample to the device format. This path does not request exclusive access or guarantee bit-perfect output. The displayed rate is the source rate.

## Linux output

The default ALSA route may mix or resample. **Turn down your amplifier before selecting direct hardware.** Direct playback sends full-level integer samples without software volume control. Select Audio output in the sidebar or set BLOODY_DEVICE to an address from `--devices`.

```sh
BLOODY_DEVICE=hw:Pro,0 out/bloody --play "/path/to/track.flac"
```

The player requests the track's own rate, mono or stereo, and interleaved S32_LE. A busy or incompatible direct device fails without switching to shared output. The displayed rate comes from the source. Switching tracks reopens the device, so playback is not gapless.

## Verification

```sh
blood test
tools/check-audio
```

Run the first command on either platform. The macOS test uses SDL’s dummy driver for queue and drain checks. Run the second command only on Linux. It uses FFmpeg and ALSA's file and null plugins. It generates deterministic noise, encodes FLAC and compares every output byte against an independent FFmpeg decode at 44.1, 48, 96 and 192 kHz. It also checks that an unavailable device fails. These tests do not measure physical DAC output.

[TIDAL's public playback documentation](https://developer.tidal.com/documentation/api-sdk/api-sdk-overview) describes previews through its player SDK. This branch has no authorized native full-track source yet.

[MIT](LICENSE). The typefaces retain the [Geist](fonts/Geist-OFL.txt) and [Instrument Serif](fonts/InstrumentSerif-OFL.txt) licenses.
