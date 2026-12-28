import { analyser } from "./audio.js";
export function visuals($) {
  const canvas = document.querySelector("#stage canvas"),
    c = canvas.getContext("2d"),
    stage = $("stage");
  const bins = new Uint8Array(analyser.frequencyBinCount),
    history = [];
  function draw(ms) {
    if (stage.hidden) return;
    const w = stage.clientWidth,
      h = stage.clientHeight;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    analyser.getByteFrequencyData(bins);
    const t = ms / 1000,
      bass = bins[4] / 255,
      level = (i) => bins[Math.floor(2 ** (i * 9))] / 255;
    c.fillStyle = $("look").value === "Melt" ? "#0a03091c" : "#0a0309";
    c.fillRect(0, 0, w, h);
    c.save();
    c.translate(w / 2, h / 2);
    c.globalCompositeOperation = "lighter";
    const size = Math.min(w, h);
    function ink(i, a) {
      return (
        "hsla(" + (342 + 64 * i + 12 * Math.sin(t)) + ",94%,60%," + a + ")"
      );
    }
    switch ($("look").value) {
      case "Tunnel":
        for (let i = 0; i < 70; i++) {
          const z = ((i + t * 6) % 70) / 70,
            r = (size * 0.06) / (1.01 - z);
          c.beginPath();
          c.ellipse(
            Math.sin(t + z * 4) * w * 0.14 * (1 - z),
            Math.cos(t * 0.6 + z * 3) * h * 0.12 * (1 - z),
            r * (1 + 0.2 * level(z)),
            r,
            t + z,
            0,
            Math.PI * 2,
          );
          c.strokeStyle = ink(z, 0.12 + 0.7 * level(z));
          c.lineWidth = 1 + z * 3 * bass;
          c.stroke();
        }
        break;
      case "Minimal":
        history.unshift(
          Array.from({ length: 100 }, (_, i) => level(Math.abs(i - 50) / 51)),
        );
        history.length = Math.min(42, history.length);
        history.forEach((row, j) => {
          c.beginPath();
          row.forEach((v, i) =>
            c.lineTo(
              ((i - 50) * size) / 120,
              ((j - 16) * size) / 60 -
                v * v * size * 0.14 * Math.sin((Math.PI * i) / 100),
            ),
          );
          c.strokeStyle = ink(j / 42, 0.85);
          c.stroke();
        });
        break;
      case "Blocks":
        for (let i = 0; i < 64; i++)
          for (let j = 0; j < level(i / 64) * 28; j++) {
            c.fillStyle = ink(j / 28, 0.8);
            c.fillRect(
              ((i - 32) * w) / 68,
              h * 0.4 - (j * h) / 34,
              w / 84,
              h / 42,
            );
          }
        break;
      case "Light show":
        for (let i = 0; i < 100; i++) {
          c.rotate(Math.PI / 50);
          c.beginPath();
          c.moveTo(0, size * 0.05);
          c.lineTo(
            Math.sin(t * 2) * size * 0.2,
            size * (0.15 + level(i / 100)),
          );
          c.strokeStyle = ink(i / 100, 0.17 + level(i / 100) * 0.7);
          c.lineWidth = 1 + bass * 3;
          c.stroke();
        }
        break;
      case "Melt":
        for (let i = 0; i < 120; i++) {
          c.rotate(Math.PI / 60);
          c.fillStyle = ink(i / 120, 0.4);
          c.beginPath();
          c.arc(
            size * 0.12 * Math.cos(4 * t + i * 0.16),
            size * (0.2 + 0.1 * Math.sin(t + i * 0.3) + 0.14 * level(i / 120)),
            2 + bass * 6,
            0,
            7,
          );
          c.fill();
        }
    }
    c.restore();
    requestAnimationFrame(draw);
  }
  $("visual").onclick = () => {
    stage.hidden = false;
    requestAnimationFrame(draw);
  };
  $("close").onclick = () => {
    stage.hidden = true;
    if (document.fullscreenElement) document.exitFullscreen();
  };
  $("full").onclick = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
}
