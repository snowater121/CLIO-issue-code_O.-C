import { KeyboardEvent, PointerEvent, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { audioSynth } from "../services/audioService";
import { KIM_LOG } from "../puzzleData";

interface SevenLayersProps {
  onDone: () => void;
  onClose: () => void;
}

/** 손으로 맞추는 글의 초점 자리(0~1)와 처음 자리. 마지막 글은 저절로 맞아 있다. */
const DIALS = [
  { focus: 0.7, start: 0.12 },
  { focus: 0.24, start: 0.9 },
  { focus: 0.58, start: 0.06 },
];
/** 겹마다 어긋나는 방향과 크기 */
const LAYERS = [-3, -2, -1, 0, 1, 2, 3].map((k, i) => ({ x: k / 3 + (i % 2 ? 0.12 : -0.08), y: [0.5, -0.8, 0.3, 0, -0.4, 0.9, -0.6][i] }));
const TOLERANCE = 0.022;
/** 초점에 이만큼(초) 머물러야 맞은 것으로 친다. 지나쳐 가면서 걸리지 않게. */
const SETTLE = 0.35;
/** 이 뒤로는 손을 놓으면 저절로 초점 쪽으로 흘러간다 */
const HELP_AFTER = 10;

/** Q23: 일곱 번의 방송이 한 화면에 겹쳐 있다. 좌우로 끌어 한 글자로 맞춘다. 실패는 없다. */
export default function SevenLayers({ onDone, onClose }: SevenLayersProps) {
  const [page, setPage] = useState(0);
  const [dial, setDial] = useState(DIALS[0].start);
  const [focused, setFocused] = useState(false);
  const [helping, setHelping] = useState(false);
  const pad = useRef<HTMLDivElement>(null);
  const hand = useRef({ dial: DIALS[0].start, down: false, from: 0, fromDial: 0, still: 0, clock: 0, sinceKey: 9 });
  const last = page === KIM_LOG.length - 1;
  const focus = DIALS[page]?.focus ?? 0;

  useEffect(() => { pad.current?.focus({ preventScroll: true }); }, [page]);

  // 어긋난 동안에는 일곱 목소리가 웅성거리고, 맞을수록 또렷해진다
  useEffect(() => {
    const broadcast = audioSynth.startBroadcast();
    if (focused || last) {
      broadcast.stop();
      return;
    }
    let frame = 0;
    let before = performance.now();
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min((now - before) / 1000, 0.05);
      before = now;
      const h = hand.current;
      h.clock += dt;
      h.sinceKey += dt;
      const late = h.clock > HELP_AFTER;
      if (late) setHelping(true);
      if (late && !h.down && h.sinceKey > 0.8) h.dial += (focus - h.dial) * Math.min(1, dt * 0.9);
      const off = Math.abs(h.dial - focus);
      h.still = off < TOLERANCE * (late ? 2 : 1) ? h.still + dt : 0;
      broadcast.set(true, Math.max(0, 1 - off * 2.5), off > 0.3);
      if (h.still > SETTLE) {
        h.dial = focus;
        h.down = false;
        setFocused(true);
        audioSynth.playUnlock();
      }
      setDial(h.dial);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); broadcast.stop(); };
  }, [page, focused, last, focus]);

  const grab = (e: PointerEvent<HTMLDivElement>) => {
    if (focused || last) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    Object.assign(hand.current, { down: true, from: e.clientX, fromDial: hand.current.dial });
  };
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    const h = hand.current;
    if (!h.down) return;
    const width = e.currentTarget.clientWidth;
    h.dial = Math.min(1, Math.max(0, h.fromDial + (e.clientX - h.from) / width));
  };
  const drop = () => { hand.current.down = false; };
  const nudge = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -0.02, ArrowRight: 0.02 }[e.key];
    if (!step || focused || last) return;
    e.preventDefault();
    hand.current.dial = Math.min(1, Math.max(0, hand.current.dial + step));
    hand.current.sinceKey = 0;
  };

  const turnPage = () => {
    audioSynth.playClick();
    const next = DIALS[page + 1];
    if (next) Object.assign(hand.current, { dial: next.start, down: false, still: 0, clock: 0 });
    if (next) setDial(next.start);
    setHelping(false);
    setFocused(false);
    setPage(page + 1);
  };

  const { title, text } = KIM_LOG[page];
  const clear = focused || last;
  const off = clear ? 0 : dial - focus;
  const caption = last ? "일곱 번째 글만은 겹치지 않았다. 처음부터 한 사람의 글이다."
    : focused ? "일곱 겹이 한 글자로 겹쳤다."
    : helping ? "손을 놓아도 글자가 제자리를 찾아간다."
    : Math.abs(off) < 0.12 ? "거의 겹쳤다. 천천히."
    : "같은 글이 일곱 겹으로 어긋나 있다. 좌우로 끌어 맞춘다.";

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="layers-title" className="fixed inset-0 z-[9990] flex flex-col items-center justify-center gap-4 p-4 font-mono select-none bg-[#030405]">
      <div className="w-full max-w-xl flex items-center justify-between min-h-10">
        <h2 id="layers-title" className="text-sm font-black text-[#9fc4d6]!">김정웅의 단말기 <span className="font-normal opacity-70">{page + 1} / {KIM_LOG.length}</span></h2>
        {!last && <button type="button" onClick={onClose} aria-label="닫기" className="p-2.5 rounded cursor-pointer"><X className="w-4 h-4" /></button>}
      </div>

      <div
        ref={pad}
        role="slider"
        tabIndex={0}
        aria-label="겹친 글자 맞추기. 좌우 방향키로 움직인다."
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round((1 - Math.min(1, Math.abs(off))) * 100)}
        aria-valuetext={clear ? "맞았다" : Math.abs(off) < 0.12 ? "거의 맞았다" : off < 0 ? "오른쪽으로 더" : "왼쪽으로 더"}
        onPointerDown={grab}
        onPointerMove={drag}
        onPointerUp={drop}
        onPointerCancel={drop}
        onKeyDown={nudge}
        className={`relative w-full max-w-xl h-[300px] overflow-hidden touch-none rounded border border-[#2a3b44] bg-[#05090b] outline-none focus-visible:border-[#9fc4d6] ${clear ? "" : "cursor-ew-resize"}`}
      >
        {(clear ? [LAYERS[3]] : LAYERS).map((layer, i) => (
          <div
            key={i}
            aria-hidden={!clear}
            className="absolute inset-0 px-6 pt-8 mix-blend-screen break-keep"
            style={{ transform: `translate(${layer.x * off * 190}px, ${layer.y * off * 46}px)`, opacity: clear ? 1 : 0.34 + 0.2 * Math.max(0, 1 - Math.abs(off) * 6) }}
          >
            <p className="text-sm font-black text-[#cfe6f0]! pb-3">{title}</p>
            <p className={`text-base leading-[1.9] ${clear ? "text-[#e6f3f8]!" : "text-[#9fc4d6]!"}`}>{text}</p>
          </div>
        ))}
        <div aria-hidden className="absolute inset-0 pointer-events-none bg-[repeating-linear-gradient(to_bottom,rgba(0,0,0,0.35)_0_1px,transparent_1px_3px)]" />
        {!clear && (
          <div aria-hidden className="absolute inset-x-6 bottom-5 h-4 border-b border-[#2a3b44] pointer-events-none">
            {Array.from({ length: 21 }, (_, i) => <span key={i} className={`absolute bottom-0 w-px bg-[#3b5662] ${i % 5 ? "h-1.5" : "h-3"}`} style={{ left: `${i * 5}%` }} />)}
            <span className="absolute -bottom-1 w-3 h-5 -ml-1.5 bg-[#cfe6f0]" style={{ left: `${dial * 100}%` }} />
          </div>
        )}
      </div>

      <p aria-live="polite" className="min-h-[3em] max-w-md text-sm leading-relaxed text-center text-zinc-300! break-keep">{caption}</p>
      <div className="min-h-13">
        {clear && (
          <button type="button" autoFocus onClick={last ? onDone : turnPage} className="px-5 py-3 text-sm font-black rounded cursor-pointer">
            {last ? "글을 옮겨 적는다" : "다음 글"}
          </button>
        )}
      </div>
    </div>
  );
}
