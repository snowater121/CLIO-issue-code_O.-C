import { KeyboardEvent, PointerEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { audioSynth } from "../services/audioService";

interface NameStrikeProps {
  name: string;
  /** true면 취소선을 밑줄로 끌어내렸다. false면 도중에 손을 놓았다. */
  onDone: (underlined: boolean) => void;
  onClose: () => void;
}

/** 줄이 이름 끝까지 닿는 데 걸리는 초. 놓칠수록 느려진다. */
const GROW_SECONDS = [15, 21, 30];
/** 되감기는 힘: 손이 움직인 거리의 이만큼만 따라온다 */
const PULL = 0.75;
const FAILURES_BEFORE_GIVING_UP = 3;
/** 줄 끝을 잡을 수 있는 반지름(px). 손가락으로도 잡혀야 한다. */
const REACH = 40;

type Phase = "growing" | "held" | "struck" | "settling" | "done" | "released";

/** 4막: 내 이름 위로 자라는 빨간 줄. 문지르면 다시 자라고, 줄 끝을 글자 아래로 끌어내리면 밑줄이 된다. */
export default function NameStrike({ name, onDone, onClose }: NameStrikeProps) {
  const nameRef = useRef<HTMLSpanElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  useEffect(() => { paperRef.current?.focus({ preventScroll: true }); }, []);
  const [box, setBox] = useState({ w: 200, h: 80 });
  const [phase, setPhase] = useState<Phase>("growing");
  const [failures, setFailures] = useState(0);
  const [rubbed, setRubbed] = useState(false);
  const [, redraw] = useState(0);

  const strikeY = box.h * 0.52;
  const underY = box.h * 1.02;
  const fontSize = `min(88px, calc((100vw - 96px) / ${Math.max(name.length, 2)}))`;

  useLayoutEffect(() => {
    const measure = () => {
      const el = nameRef.current;
      if (el?.offsetWidth) setBox({ w: el.offsetWidth, h: el.offsetHeight });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [name]);

  /** 줄의 몸. x는 이름 너비에 대한 비율, y와 왼쪽 끝의 y는 0(취소선)에서 1(밑줄) 사이 */
  const line = useRef({ x: 0, y: 0, left: 0, wait: 1.2, hand: { x: 0, y: 0 }, rubbing: false, lastX: 0, chase: 0, clock: 0 });
  const latest = useRef({ phase, failures });
  latest.current = { phase, failures };

  const go = (next: Phase) => { latest.current.phase = next; setPhase(next); };

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    let scratch = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const l = line.current;
      l.clock += dt;
      const { phase: at, failures: failed } = latest.current;
      if (at === "done" || at === "released") return;

      if (at === "growing") {
        l.y += (0 - l.y) * Math.min(1, dt * 9);
        if (l.wait > 0) l.wait -= dt;
        else if (!l.rubbing) {
          // 망설이듯 멈칫거리며 자란다. 지운 만큼은 서둘러 되찾는다.
          const hesitate = 0.35 + 1.3 * Math.abs(Math.sin(l.clock * 2.3));
          const speed = (l.x < l.chase ? 3.2 : 1) / GROW_SECONDS[Math.min(failed, GROW_SECONDS.length - 1)];
          l.x += speed * hesitate * dt;
          scratch += dt;
          if (scratch > 0.16) { scratch = 0; audioSynth.playScratch(); }
          if (l.x >= 1) {
            l.x = 1;
            audioSynth.playGlitch();
            setFailures(failed + 1);
            go("struck");
            l.clock = 0;
          }
        }
      } else if (at === "held") {
        const shake = Math.sin(l.clock * 47) * 0.02;
        l.x += (Math.min(1.02, Math.max(0.08, l.hand.x)) - l.x) * Math.min(1, dt * 12);
        l.y += (Math.min(1.25, Math.max(-0.6, l.hand.y * PULL)) + shake - l.y) * Math.min(1, dt * 12);
        if (l.y >= 1) {
          audioSynth.playUnlock();
          go("settling");
          l.clock = 0;
        }
      } else if (at === "struck") {
        if (l.clock > 2.2) {
          l.x += (0.3 - l.x) * Math.min(1, dt * 4);
          if (l.x < 0.33) { l.chase = 0; l.wait = 1.5; go("growing"); }
        }
      } else if (at === "settling") {
        const k = Math.min(1, dt * 7);
        l.left += (1 - l.left) * k;
        l.y += (1 - l.y) * k;
        l.x += (1.03 - l.x) * k;
        if (l.clock > 1.1) { l.left = 1; l.y = 1; l.x = 1.03; go("done"); }
      }
      redraw(n => n + 1);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const toLine = (e: PointerEvent<HTMLElement>) => {
    const rect = nameRef.current!.getBoundingClientRect();
    return { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top - strikeY) / (underY - strikeY), px: e.clientX - rect.left, py: e.clientY - rect.top };
  };

  const touch = (e: PointerEvent<HTMLElement>) => {
    if (phase !== "growing") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const l = line.current;
    const at = toLine(e);
    if (Math.hypot(at.px - l.x * box.w, at.py - strikeY) < REACH) {
      audioSynth.playClick();
      l.hand = { x: at.x, y: at.y };
      l.wait = 0;
      go("held");
    } else {
      l.rubbing = true;
      l.lastX = at.x;
      l.chase = Math.max(l.chase, l.x);
    }
  };
  const drag = (e: PointerEvent<HTMLElement>) => {
    const l = line.current;
    const at = toLine(e);
    if (latest.current.phase === "held") l.hand = { x: at.x, y: at.y };
    else if (l.rubbing) {
      // 이름 위를 문지를 때만 지워진다
      if (at.py > -24 && at.py < box.h + 24 && l.x > 0) {
        l.x = Math.max(0, l.x - Math.abs(at.x - l.lastX) * 0.55);
        if (l.x < 0.05 || l.chase - l.x > 0.25) setRubbed(true);
      }
      l.lastX = at.x;
    }
  };
  const letGo = () => {
    line.current.rubbing = false;
    if (latest.current.phase !== "held") return;
    line.current.chase = 0;
    line.current.x = Math.min(line.current.x, 0.94); // 놓자마자 끝나 버리지는 않게
    go("growing");
  };

  // 스페이스로 잡고 놓으며, 잡은 동안 방향키로 끈다
  const keys = (e: KeyboardEvent) => {
    const l = line.current;
    if (e.key === " " || e.key === "Enter") {
      if (e.target !== e.currentTarget) return;
      e.preventDefault();
      if (e.repeat) return;
      if (phase === "held") letGo();
      else if (phase === "growing") { l.hand = { x: l.x, y: 0 }; l.wait = 0; go("held"); }
      return;
    }
    const step = { ArrowLeft: [-0.06, 0], ArrowRight: [0.06, 0], ArrowUp: [0, -0.16], ArrowDown: [0, 0.16] }[e.key];
    if (!step || phase !== "held") return;
    e.preventDefault();
    l.hand = { x: l.hand.x + step[0], y: l.hand.y + step[1] };
  };

  const caption = {
    growing: failures >= 2 ? "줄 끝의 빨간 점을 잡고, 글자 아래까지 끌어내린다."
      : rubbed || failures > 0 ? "지워도 줄은 다시 자란다. 줄 끝의 빨간 점이 아직 젖어 있다. 손끝에 걸릴 것 같다."
      : "빨간 줄이 이름 위로 그어지고 있다. 종이에 손이 닿는다.",
    held: "줄 끝이 손끝에 걸렸다. 위로 돌아가려고 버틴다.",
    struck: "이름이 흐려진다. 누구의 이름이었더라.",
    settling: "줄이 글자 밑으로 미끄러진다.",
    done: "이름을 지우던 줄이 밑줄이 되었다.",
    released: "손을 놓는다. 줄이 이름 한가운데에서 멈춘다. 그 애도 손을 멈춘 것 같다.",
  }[phase];
  const clio = {
    growing: failures > 0 ? "...아니에요. 아직은 아니에요." : rubbed ? "지우지 마세요. 또 그으면 되니까." : null,
    held: "어... 잡지 마세요. 그거 제 거예요.",
    struck: null,
    settling: null,
    done: "...어? 이러면 지우는 게 아니잖아요.",
    released: null,
  }[phase];

  const l = line.current;
  const tip = { x: l.x * box.w, y: strikeY + (underY - strikeY) * l.y };
  const left = { x: -0.03 * box.w, y: strikeY + (underY - strikeY) * l.left };
  // 끌려가는 끝을 따라 줄이 휜다
  const bend = { x: left.x + (tip.x - left.x) * 0.7, y: left.y + (tip.y - left.y) * 0.12 };
  const over = phase === "done" || phase === "released";

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="strike-title" className="fixed inset-0 z-[9998] flex items-center justify-center p-3 font-mono select-none bg-[#020301]/95">
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-[640px] flex flex-col gap-4">
        <div className="flex items-center justify-between min-h-10">
          <h2 id="strike-title" className="text-sm font-black text-bright">강의계획서</h2>
          {!over && phase !== "settling" && (
            <button type="button" onClick={onClose} aria-label="닫기" className="p-2 rounded cursor-pointer"><X className="w-4 h-4" /></button>
          )}
        </div>

        <div
          ref={paperRef}
          role="application"
          tabIndex={0}
          aria-label={`종이에 적힌 이름 ${name}. 빨간 줄이 그어지고 있다. 스페이스로 줄 끝을 잡고 아래 방향키로 끌어내린다.`}
          onPointerDown={touch}
          onPointerMove={drag}
          onPointerUp={letGo}
          onPointerCancel={letGo}
          onContextMenu={e => e.preventDefault()}
          onKeyDown={keys}
          style={{ WebkitTouchCallout: "none" }}
          className={`relative touch-none overflow-hidden rounded-sm bg-[#b9ad86] px-6 pt-5 pb-16 outline-none focus-visible:outline-2 focus-visible:outline-(--ph-mid) ${phase === "held" ? "cursor-grabbing" : "cursor-crosshair"}`}
        >
          <div aria-hidden className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse at 50% 60%, transparent 40%, rgba(30, 20, 6, 0.55) 100%)" }} />
          <p className="relative text-sm text-[#4a4028]!">13-16주&nbsp; 학회 자료 쓰기</p>
          <p className="relative text-sm text-[#4a4028]!">발표 <s className="decoration-[#a3200f] decoration-2 opacity-60">김정웅</s></p>
          <p className="relative text-sm text-[#2c2513]! pt-4">매주&nbsp; 방송 녹화하기</p>
          <p className="relative text-sm text-[#2c2513]!">녹화</p>
          <div className="relative flex justify-center pt-5">
            <span
              ref={nameRef}
              className="relative inline-block whitespace-nowrap leading-[1.15] font-black text-[#1c170a]! transition-opacity duration-700"
              style={{ fontSize, opacity: phase === "struck" ? 0.22 : 1 }}
            >
              {name}
            </span>
            {/* 이름과 같은 자리에 겹친 종이. 이름이 흐려져도 줄은 남는다. */}
            <svg aria-hidden width={box.w} height={box.h} className="absolute top-5 left-1/2 -translate-x-1/2 overflow-visible pointer-events-none">
              <path d={`M ${left.x} ${left.y} Q ${bend.x} ${bend.y} ${tip.x} ${tip.y}`} fill="none" stroke="#c2220f" strokeWidth={Math.max(5, box.h * 0.075)} strokeLinecap="square" />
              {!over && phase !== "settling" && (
                <>
                  {(rubbed || failures > 0) && phase === "growing" && <circle cx={tip.x} cy={tip.y} r="20" fill="none" stroke="#c2220f" strokeWidth="2" className="animate-pulse" />}
                  <circle cx={tip.x} cy={tip.y} r={phase === "held" ? 13 : 10} fill="#e0301a" />
                  <circle cx={tip.x - 3} cy={tip.y - 3} r="2.5" fill="#ffb3a3" />
                </>
              )}
            </svg>
          </div>
        </div>

        <div aria-live="polite" className="min-h-[5.2em] space-y-1.5 text-center break-keep">
          <p className="text-sm leading-relaxed text-zinc-200">{caption}</p>
          {clio && <p className="text-sm leading-relaxed text-[#F4A570]">CLIO: “{clio}”</p>}
        </div>

        <div className="flex justify-center min-h-13">
          {over ? (
            <button type="button" autoFocus onClick={() => onDone(phase === "done")} className="px-5 py-3 text-sm font-black rounded cursor-pointer">강의계획서를 덮는다</button>
          ) : failures >= FAILURES_BEFORE_GIVING_UP && phase !== "settling" ? (
            <button type="button" onClick={() => { line.current.x = 0.55; line.current.y = 0; go("released"); }} className="px-5 py-3 text-sm font-bold rounded cursor-pointer">손을 놓는다</button>
          ) : null}
        </div>
      </motion.div>
    </div>
  );
}
