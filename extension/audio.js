import { curves } from "./curves.js";
export const audio = new Audio();
const ctx = new AudioContext();
export const analyser = ctx.createAnalyser();
const input = ctx.createGain(),
  pre = ctx.createGain(),
  volume = ctx.createGain();
ctx.createMediaElementSource(audio).connect(input);
const filters = Array.from(
  { length: 10 },
  (_, i) =>
    new BiquadFilterNode(ctx, {
      type: "peaking",
      frequency: 31.25 * 2 ** i,
      Q: Math.SQRT2,
    }),
);
const limiter = new DynamicsCompressorNode(ctx, {
  threshold: -1,
  knee: 1,
  ratio: 20,
  attack: 0.003,
  release: 0.12,
});
[pre, ...filters, limiter, analyser, volume, ctx.destination].reduce(
  (a, b) => a.connect(b),
  input,
);
export const resume = () => ctx.resume();
let stream;
export function disconnect() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
}
export async function capture(tabId, onEnd) {
  await resume();
  const id = await chrome.tabCapture.getMediaStreamId({ targetTabId: tabId });
  const media = await navigator.mediaDevices.getUserMedia({
    video: false,
    audio: { mandatory: { chromeMediaSource: "tab", chromeMediaSourceId: id } },
  });
  try {
    ctx.createMediaStreamSource(media).connect(input);
  } catch (error) {
    media.getTracks().forEach((t) => t.stop());
    throw error;
  }
  stream = media;
  media.getAudioTracks()[0].onended = () => {
    if (stream === media) onEnd();
  };
}
export function setupEQ($) {
  const names = [
    "Pre",
    "31",
    "62",
    "125",
    "250",
    "500",
    "1k",
    "2k",
    "4k",
    "8k",
    "16k",
  ];
  const values = JSON.parse(localStorage.curve || "null") || [...curves.Flat];
  const sliders = names.map((name, i) => {
    const label = document.createElement("label"),
      s = document.createElement("input"),
      out = document.createElement("output");
    Object.assign(s, { type: "range", min: -12, max: 12, step: 0.5 });
    s.setAttribute("aria-label", name);
    label.append(name, s, out);
    $("bands").append(label);
    s.oninput = () => {
      values[i] = +s.value;
      out.value = s.value + " dB";
      const gain = i ? filters[i - 1].gain : pre.gain;
      gain.setTargetAtTime(
        i ? values[i] : 10 ** (values[i] / 20),
        ctx.currentTime,
        0.015,
      );
      localStorage.curve = JSON.stringify(values);
      $("preset").value =
        Object.keys(curves).find(
          (k) => JSON.stringify(curves[k]) === localStorage.curve,
        ) || "Custom";
    };
    return s;
  });
  for (const name of [...Object.keys(curves), "Custom"])
    $("preset").add(new Option(name, name));
  function apply(curve) {
    sliders.forEach((s, i) => {
      s.value = curve[i];
      s.oninput();
    });
  }
  $("preset").onchange = () => {
    const curve = curves[$("preset").value];
    if (curve) apply(curve);
  };
  apply(values);
  $("volume").oninput = (e) =>
    volume.gain.setTargetAtTime(
      (e.target.value / 100) ** 2,
      ctx.currentTime,
      0.015,
    );
}
