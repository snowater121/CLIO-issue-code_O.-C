import { KeyboardEvent, PointerEvent, useEffect, useRef, useState } from "react";
import { audioSynth } from "../services/audioService";

/** 손잡이가 끝에서 끝까지 움직이는 거리(px) */
const TRAVEL = 180;
const NOTCHES = 5;
const SPACE_KEYS = [" ", "Enter", "ArrowDown", "ArrowUp"];

interface PullLeverProps {
  direction: "down" | "up";
  label: string;
  /** 화면을 누르지 않고도 손이 걸려 있는 것으로 친다 */
  assist?: boolean;
  /** 끝까지 갔을 때. true를 돌려주면 그 자리에 걸려 돌아오지 않는다. */
  onEnd: () => boolean | void;
  /** 끝에서 버티다가 놓쳤을 때 */
  onSlip?: () => void;
  /** 놓아서 되돌아갈 때. 끝에 닿지 못했어도 부른다. */
  onRelease?: () => void;
  onMove?: (value: number) => void;
}

/** 손으로 끌어야 움직이는 레버. 손을 떼면 용수철처럼 되돌아간다. 키보드는 누르고 있는 동안 당긴다. */
export default function PullLever({ direction, label, assist = false, onEnd, onSlip, onRelease, onMove }: PullLeverProps) {
  const sign = direction === "down" ? 1 : -1;
  const [value, setValue] = useState(0);
  const [grabbing, setGrabbing] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => { svg.current?.focus({ preventScroll: true }); }, []);
  const body = useRef({ value: 0, target: 0, pointer: false, key: false, from: 0, atEnd: false, latched: false });
  const latest = useRef({ assist, onEnd, onSlip, onMove });
  latest.current = { assist, onEnd, onSlip, onMove };

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const b = body.current;
      if (b.latched) return;
      const pulledByRest = b.key || latest.current.assist;
      const target = pulledByRest ? 1 : b.pointer ? b.target : 0;
      const before = b.value;
      // 당길 때는 뻑뻑하고, 놓으면 빠르게 튀어 오른다
      b.value = Math.min(1, Math.max(0, before + Math.min(1.25 * dt, Math.max(-2.8 * dt, target - before))));
      if (b.atEnd && b.value < 0.82) {
        b.atEnd = false;
        latest.current.onSlip?.();
      }
      if (!b.atEnd && b.value > 0.97) {
        b.atEnd = true;
        b.latched = latest.current.onEnd() === true;
        if (b.latched) b.value = 1;
      }
      if (b.value === before) return;
      if (b.value > before && Math.floor(b.value * NOTCHES) > Math.floor(before * NOTCHES)) audioSynth.playRatchet();
      setValue(b.value);
      latest.current.onMove?.(b.value);
    };
    frame = requestAnimationFrame(tick);
    // 다른 창으로 넘어가면 손을 뗀 것이다
    const letGo = () => { body.current.pointer = false; body.current.key = false; setGrabbing(false); };
    window.addEventListener("blur", letGo);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("blur", letGo); };
  }, []);

  const grab = (e: PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const b = body.current;
    b.pointer = true;
    b.target = b.value;
    b.from = e.clientY - sign * b.value * TRAVEL;
    setGrabbing(true);
  };
  const pull = (e: PointerEvent<SVGSVGElement>) => {
    if (body.current.pointer) body.current.target = Math.min(1, Math.max(0, (sign * (e.clientY - body.current.from)) / TRAVEL));
  };
  const release = () => {
    if (!body.current.pointer) return;
    body.current.pointer = false;
    setGrabbing(false);
    if (!body.current.latched) onRelease?.();
  };
  const press = (e: KeyboardEvent) => {
    if (!SPACE_KEYS.includes(e.key)) return;
    e.preventDefault();
    body.current.key = true;
  };
  const unpress = (e: KeyboardEvent) => {
    if (!SPACE_KEYS.includes(e.key) || !body.current.key) return;
    body.current.key = false;
    if (!body.current.latched) onRelease?.();
  };

  // 축을 중심으로 앞으로 넘어오는 막대. 가운데를 지날 때 손잡이가 가장 가깝고 크다.
  const angle = ((value * 2 - 1) * sign * 62 * Math.PI) / 180;
  const knobY = 140 + Math.sin(angle) * 102;
  const near = 0.82 + Math.cos(angle) * 0.42;
  const grip = { w: 62 * near, h: 26 * near };
  const lit = value > 0.97;

  return (
    <svg
      ref={svg}
      viewBox="0 0 220 280"
      width="220"
      height="280"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      onPointerDown={grab}
      onPointerMove={pull}
      onPointerUp={release}
      onPointerCancel={release}
      onContextMenu={e => e.preventDefault()}
      onKeyDown={press}
      onKeyUp={unpress}
      onBlur={() => { body.current.key = false; }}
      className={`touch-none select-none outline-none focus-visible:outline-1 focus-visible:outline-(--ph-mid) ${grabbing ? "cursor-grabbing" : "cursor-grab"}`}
      style={{ WebkitTouchCallout: "none" }}
      shapeRendering="crispEdges"
    >
      {/* 상자: 면마다 밝기가 다른 저폴리곤 */}
      <polygon points="34,10 186,10 198,22 198,262 186,272 34,272 22,262 22,22" fill="#14150f" />
      <polygon points="34,10 186,10 172,26 48,26" fill="#2b2d1f" />
      <polygon points="186,10 198,22 198,262 186,272 172,254 172,26" fill="#0c0d08" />
      <polygon points="34,10 48,26 48,254 34,272 22,262 22,22" fill="#1e2016" />
      <rect x="48" y="26" width="124" height="228" fill="#0a0b06" />
      <rect x="98" y="38" width="24" height="204" fill="#000" stroke="#25271a" strokeWidth="2" />
      {Array.from({ length: NOTCHES + 1 }, (_, i) => {
        const at = i / NOTCHES;
        const y = 140 + Math.sin(((at * 2 - 1) * sign * 62 * Math.PI) / 180) * 102;
        return <rect key={i} x="78" y={y - 1.5} width="12" height="3" fill={value >= at - 0.03 && value > 0 ? "#ff5a3c" : "#33362a"} />;
      })}
      <circle cx="160" cy={sign > 0 ? 232 : 48} r="6" fill={lit ? "#E2F493" : "#4a1208"} />
      {/* 막대와 손잡이 */}
      <polygon points={`102,140 118,140 ${110 + 9 * near},${knobY} ${110 - 9 * near},${knobY}`} fill="#5b5e4a" />
      <polygon points={`110,140 118,140 ${110 + 9 * near},${knobY} 110,${knobY}`} fill="#34362a" />
      <circle cx="110" cy="140" r="10" fill="#3d4030" />
      <g transform={`translate(110 ${knobY})`}>
        <rect x={-grip.w / 2} y={-grip.h / 2} width={grip.w} height={grip.h} fill="#a82a16" />
        <polygon points={`${-grip.w / 2},${-grip.h / 2} ${grip.w / 2},${-grip.h / 2} ${grip.w / 2 - 7},${-grip.h / 6} ${-grip.w / 2 + 7},${-grip.h / 6}`} fill="#e04a2c" />
        <polygon points={`${-grip.w / 2},${grip.h / 2} ${grip.w / 2},${grip.h / 2} ${grip.w / 2 - 7},${grip.h / 5} ${-grip.w / 2 + 7},${grip.h / 5}`} fill="#64150a" />
      </g>
    </svg>
  );
}
