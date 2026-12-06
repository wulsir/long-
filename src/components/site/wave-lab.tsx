import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

type Preset = "low" | "high" | null;

export function WaveLab() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [frequency, setFrequency] = useState(0.75);
  const [wavelength, setWavelength] = useState(8);
  const [preset, setPreset] = useState<Preset>("low");
  const speed = frequency * wavelength;

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let phase = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.round(width * pixelRatio));
      canvas.height = Math.max(1, Math.round(height * pixelRatio));
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      if (motionQuery.matches) draw(false);
    };

    const draw = (animate: boolean) => {
      context.clearRect(0, 0, width, height);
      const styles = getComputedStyle(document.documentElement);
      const accent = styles.getPropertyValue("--sage").trim() || "#4f5f53";
      const warm = styles.getPropertyValue("--maple-amber").trim() || "#c47a3a";
      const grid = styles.getPropertyValue("--line").trim() || "#e4ddd3";
      const mid = height * 0.53;

      context.lineWidth = 1;
      context.strokeStyle = grid;
      context.globalAlpha = 0.75;
      for (let x = 24; x < width; x += 36) {
        context.beginPath();
        context.moveTo(x, 12);
        context.lineTo(x, height - 12);
        context.stroke();
      }
      context.beginPath();
      context.moveTo(0, mid);
      context.lineTo(width, mid);
      context.stroke();

      const period = Math.max(36, (wavelength / 8) * width * 0.68);
      context.beginPath();
      context.lineWidth = 2.5;
      context.strokeStyle = accent;
      context.globalAlpha = 1;
      context.shadowColor = warm;
      context.shadowBlur = 10;
      for (let x = 0; x <= width; x += 2) {
        const y = mid + Math.sin((x / period) * Math.PI * 2 - phase) * Math.min(31, height * 0.28);
        if (x === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
      context.shadowBlur = 0;

      if (animate && !motionQuery.matches) {
        phase += frequency * 0.018;
        frame = window.requestAnimationFrame(() => draw(true));
      }
    };

    resize();
    if (!motionQuery.matches) frame = window.requestAnimationFrame(() => draw(true));
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const onMotionChange = () => {
      window.cancelAnimationFrame(frame);
      if (motionQuery.matches) draw(false);
      else frame = window.requestAnimationFrame(() => draw(true));
    };
    motionQuery.addEventListener("change", onMotionChange);

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      motionQuery.removeEventListener("change", onMotionChange);
    };
  }, [frequency, wavelength]);

  function applyPreset(next: Exclude<Preset, null>) {
    setPreset(next);
    if (next === "low") {
      setFrequency(0.75);
      setWavelength(8);
    } else {
      setFrequency(3);
      setWavelength(2);
    }
  }

  return (
    <div className="wave-lab" aria-label="波速互動實驗">
      <div className="wave-readout">
        <div>
          <p className="text-xs text-subtle">即時波速</p>
          <p className="mt-0.5 text-lg font-semibold text-ink tabular-nums" aria-live="polite">
            v = fλ <span className="ml-1 text-2xl">{speed.toFixed(2)}</span> <span className="text-sm font-medium">m/s</span>
          </p>
        </div>
        <div className="wave-presets" role="group" aria-label="波形情境">
          <button type="button" aria-pressed={preset === "low"} onClick={() => applyPreset("low")} className={cn("wave-preset", preset === "low" && "is-active")}>
            低頻・長波
          </button>
          <button type="button" aria-pressed={preset === "high"} onClick={() => applyPreset("high")} className={cn("wave-preset", preset === "high" && "is-active")}>
            高頻・短波
          </button>
        </div>
      </div>

      <canvas ref={canvasRef} className="wave-canvas" role="img" aria-label={`頻率 ${frequency.toFixed(1)} Hz、波長 ${wavelength.toFixed(1)} m 的波形示意圖`} />

      <div className="wave-controls">
        <label className="wave-control">
          <span className="flex items-center justify-between gap-3 text-sm text-muted"><span>頻率 <i>f</i></span><strong className="tabular-nums text-ink">{frequency.toFixed(2)} Hz</strong></span>
          <input type="range" min="0.5" max="4" step="0.05" value={frequency} aria-label="頻率 f" onChange={(event) => { setFrequency(Number(event.target.value)); setPreset(null); }} />
          <span className="flex justify-between text-[10px] text-subtle tabular-nums"><span>0.5 Hz</span><span>4.0 Hz</span></span>
        </label>
        <label className="wave-control">
          <span className="flex items-center justify-between gap-3 text-sm text-muted"><span>波長 <i>λ</i></span><strong className="tabular-nums text-ink">{wavelength.toFixed(2)} m</strong></span>
          <input type="range" min="1.5" max="8" step="0.1" value={wavelength} aria-label="波長 λ" onChange={(event) => { setWavelength(Number(event.target.value)); setPreset(null); }} />
          <span className="flex justify-between text-[10px] text-subtle tabular-nums"><span>1.5 m</span><span>8.0 m</span></span>
        </label>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-subtle">兩種情境近似同一介質：頻率提高時波長縮短，波速維持約 6 m/s。拖曳滑桿可自由探索 v = fλ。</p>
    </div>
  );
}
