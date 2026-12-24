import { KeyboardEvent, PointerEvent, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { SCENE_IMAGES } from "../assets";
import { audioSynth } from "../services/audioService";
import { brokenLine, FIRST_WORDS, LOST } from "../puzzleData";

interface FirstSignalProps {
  /** 지난 반복에서 담은 말. 놓친 글자는 빈칸이다. 처음이면 없다. */
  remembered?: string[];
  onDone: (taped: string[]) => void;
  onClose: () => void;
}

const LEAD = 2.6;
const GAP = 1.3;
/** 머리 앞으로 미리 보이는 시간(초)과 화면에서 머리의 자리 */
const LOOKAHEAD = 2.4;
const HEAD = 0.28;
/** 글자 앞뒤로 봐주는 시간(초) */
const GRACE = 0.12;
const PASS_RATIO = 0.8;
const PASS_COUNT = 4;
/** 마지막 말 뒤로도 끄지 않고 이만큼(초) 있으면 한마디가 더 들린다 */
const LINGER = 2.6;
const TAIL = 3.6;
const FAILS_BEFORE_SKIP = 2;
const SPEEDS = [1, 0.85, 0.72];

/** 말마다 시작하는 때와 글자마다 지나가는 때 */
const LINES = (() => {
  let at = LEAD;
  return FIRST_WORDS.map(({ text, seconds }) => {
    const start = at;
    at += seconds + GAP;
    const letters = [...text];
    const slot = seconds / letters.length;
    return { text, letters, start, end: start + seconds, times: letters.map((_, i) => start + i * slot), slot };
  });
})();
const LAST_END = LINES[LINES.length - 1].end;

/** 정해진 모양의 파형. 높이는 0~1 */
const wave = (t: number) => {
  const line = LINES.find(({ start, end }) => t >= start && t <= end);
  if (!line) return 0.05 + Math.abs(Math.sin(t * 91)) * 0.05;
  const edge = Math.min(1, (t - line.start) * 7, (line.end - t) * 7);
  return 0.12 + edge * (0.35 + Math.abs(Math.sin(t * 13) * Math.sin(t * 37 + 1)) * 0.5);
};

type Phase = "ready" | "playing" | "result";

/** 4막: TAPE-31. 그날의 카메라를 다시 들고, CLIO가 말하는 동안만 녹화 단추를 누른다. */
export default function FirstSignal({ remembered, onDone, onClose }: FirstSignalProps) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [fails, setFails] = useState(0);
  const [pressed, setPressed] = useState(false);
  const [tapMode, setTapMode] = useState(false);
  const [time, setTime] = useState(0);
  const [taped, setTaped] = useState<string[]>([]);
  const [lingered, setLingered] = useState(false);
  const roomRef = useRef<HTMLDivElement>(null);
  const run = useRef({ time: 0, pressed: false, hits: LINES.map(({ letters }) => letters.map(() => false)), noise: LINES.map(() => 0), linger: 0, voice: 0 });

  const hold = (on: boolean) => {
    if (run.current.pressed === on) return;
    run.current.pressed = on;
    setPressed(on);
    audioSynth.playClick();
  };

  const drowned = (i: number) => run.current.noise[i] > GAP * 0.6;
  /** 담긴 글자는 그대로, 놓친 글자는 빈칸으로 */
  const caught = (i: number) => LINES[i].letters.map((letter, n) => (letter === " " || run.current.hits[i][n] ? letter : LOST)).join("");
  const isCaught = (i: number) => {
    const spoken = LINES[i].letters.map((letter, n) => (letter === " " ? null : run.current.hits[i][n])).filter(hit => hit !== null);
    return spoken.filter(Boolean).length / spoken.length >= PASS_RATIO;
  };

  const play = () => {
    audioSynth.playClick();
    run.current = { time: 0, pressed: false, hits: LINES.map(({ letters }) => letters.map(() => false)), noise: LINES.map(() => 0), linger: 0, voice: 0 };
    setPressed(false);
    setLingered(false);
    setTime(0);
    setPhase("playing");
    roomRef.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (phase !== "playing") return;
    const speed = SPEEDS[Math.min(fails, SPEEDS.length - 1)];
    let frame = 0;
    let before = performance.now();
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min((now - before) / 1000, 0.05) * speed;
      before = now;
      const r = run.current;
      r.time += dt;
      const t = r.time;
      LINES.forEach((line, i) => {
        if (!r.pressed) return;
        if (t > line.start - GAP && t < line.start) r.noise[i] += dt;
        line.times.forEach((at, n) => {
          // 앞의 잡음까지 감으면 말의 앞머리가 묻힌다
          if (drowned(i) && n < line.letters.length * 0.45) return;
          if (t > at - GRACE && t < at + line.slot + GRACE) r.hits[i][n] = true;
        });
      });
      const talking = LINES.some(({ start, end }) => t >= start && t <= end);
      r.voice -= dt;
      if (talking && r.voice <= 0) {
        r.voice = 0.27;
        audioSynth.playVoice(0, r.pressed ? 0.7 : 0.1);
      }
      if (t > LAST_END) r.linger = r.pressed ? r.linger + dt : 0;
      if (r.linger > LINGER) setLingered(true);
      setTime(t);
      if (t < LAST_END + TAIL) return;
      cancelAnimationFrame(frame);
      r.pressed = false;
      setPressed(false);
      const result = LINES.map((_, i) => caught(i));
      setTaped(result);
      const passed = LINES.filter((_, i) => isCaught(i)).length >= PASS_COUNT;
      if (passed) audioSynth.playSuccess(); else { audioSynth.playFailure(); setFails(count => count + 1); }
      setPhase("result");
    };
    frame = requestAnimationFrame(tick);
    const blur = () => hold(false);
    window.addEventListener("blur", blur);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("blur", blur); };
  }, [phase]);

  const press = (e: PointerEvent<HTMLDivElement>) => {
    if (phase !== "playing") return;
    if (tapMode) { hold(!run.current.pressed); return; }
    e.currentTarget.setPointerCapture(e.pointerId);
    hold(true);
  };
  const lift = () => { if (!tapMode && phase === "playing") hold(false); };
  const keyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== " " || e.target !== e.currentTarget || phase !== "playing") return;
    e.preventDefault();
    if (!e.repeat) hold(tapMode ? !run.current.pressed : true);
  };
  const keyUp = (e: KeyboardEvent<HTMLDivElement>) => { if (e.key === " ") lift(); };

  const score = phase === "result" ? LINES.filter((_, i) => isCaught(i)).length : 0;
  const passed = score >= PASS_COUNT;
  /** 덜 담았어도 두 번 실패하면 이야기는 이어진다 */
  const through = passed || fails >= FAILS_BEFORE_SKIP;
  const perfect = taped.length > 0 && taped.every((line, i) => line === LINES[i].text);
  const current = LINES.findIndex(({ start, end }) => time >= start - 0.1 && time <= end + GAP - 0.2);
  const awake = phase === "playing" && time > LINES[0].start;
  /** 테이프가 끝난 뒤의 꺼진 화면. 카메라를 든 내가 비친다. */
  const dark = phase === "result" && through;
  const talking = phase === "playing" && LINES.some(({ start, end }) => time >= start && time <= end);

  const nowLine = current === -1 ? "" : LINES[current].letters.map((letter, n) =>
    time < LINES[current].times[n] + LINES[current].slot ? "\u00a0" : letter === " " || run.current.hits[current][n] ? letter : LOST).join("");

  const known = remembered && brokenLine(remembered);
  const invite = !remembered ? "그 테이프는 안 트셔도 돼요. 별거 안 찍혔어요. ...정말 트시게요?"
    : known ? `저한테는 ‘${known}’라고만 남아 있어요. 저번에 거기만 덜 찍으셨거든요. 이번에는 다 담아 줄래요?`
    : "저번에는 한마디도 안 빠뜨리셨어요. 그래서 그날 일은 저도 다 기억해요.";

  return (
    <div
      ref={roomRef}
      role="dialog"
      aria-modal="true"
      aria-label="TAPE-31. 화면을 누르고 있거나 스페이스를 누르고 있으면 녹화된다."
      tabIndex={-1}
      onPointerDown={press}
      onPointerUp={lift}
      onPointerCancel={lift}
      onContextMenu={e => e.preventDefault()}
      onKeyDown={keyDown}
      onKeyUp={keyUp}
      style={{ WebkitTouchCallout: "none" }}
      className={`fixed inset-0 z-[9990] flex flex-col items-center justify-center gap-3 p-3 sm:p-5 font-mono select-none outline-none bg-[#020301] ${phase === "playing" ? "touch-none" : "overflow-y-auto"}`}
    >
      {/* 그날의 카메라 화면 */}
      <div className="relative w-full max-w-[600px] aspect-[4/3] max-h-[42vh] overflow-hidden rounded-sm border border-dim/40 bg-black shrink-0">
        <svg viewBox="236 62 308 231" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" shapeRendering="crispEdges" aria-hidden>
          <image href={SCENE_IMAGES.desk} width="800" height="480" preserveAspectRatio="none" style={{ imageRendering: "pixelated" }} />
          <rect width="800" height="480" fill="#0b1a08" opacity={awake ? 0.1 : 0.45} />
          {dark && (
            <g className="dark-reflection">
              <rect x="274" y="92" width="232" height="184" fill="#010201" />
              <g fill="#141b0f">
                <polygon points="312,276 322,222 356,204 380,196 380,176 410,176 410,196 434,204 468,222 478,276" />
                <polygon points="370,124 382,112 408,112 420,124 420,166 406,182 384,182 370,166" />
              </g>
              <g>
                <polygon points="386,176 428,176 450,226 446,276 404,276 408,226" fill="#1b2414" />
                <rect x="380" y="130" width="62" height="48" fill="#222d18" />
                <polygon points="394,140 402,134 414,134 422,140 422,162 414,168 402,168 394,162" fill="#070a05" />
                <polygon points="402,145 408,142 413,145 413,150 402,150" fill="#3a4a2a" />
                <rect x="429" y="136" width="7" height="7" fill="#d8321f" />
              </g>
            </g>
          )}
          {!dark && phase !== "ready" && [348, 418].map(x => (
            <rect key={x} x={x} y={awake ? 158 : 178} width="22" height={awake ? (talking && Math.floor(time * 7) % 2 ? 32 : 40) : 3} fill="#D4E870" opacity={awake ? 0.95 : 0.35} />
          ))}
          {phase !== "ready" && awake && <rect x="378" y="226" width="32" height={talking && Math.floor(time * 7) % 2 ? 12 : 4} fill="#D4E870" opacity="0.95" />}
        </svg>
        <div aria-hidden className="absolute inset-0 pointer-events-none bg-[repeating-linear-gradient(to_bottom,rgba(0,0,0,0.28)_0_1px,transparent_1px_3px)]" />
        {!dark && <div aria-hidden className={`absolute inset-3 pointer-events-none border-2 ${pressed ? "border-[#d8321f]/70" : "border-white/15"}`} />}
        {!dark && <p aria-hidden className="absolute top-5 left-6 text-sm font-black text-white!">{pressed ? <span className="text-[#ff4a33]!">● REC</span> : "STBY"}</p>}
        {!dark && <p aria-hidden className="absolute bottom-5 left-6 text-xs text-white/70!">1997. {LOST}{LOST}. {LOST}{LOST}.</p>}
      </div>

      {phase === "ready" && (
        <div className="w-full max-w-md space-y-3 text-center break-keep">
          <p className="text-sm leading-relaxed text-zinc-300!">TAPE-31을 넣자 카메라 화면이 뜬다. 찍고 있는 손이 낯익다.</p>
          <p className="text-base leading-relaxed text-[#F4A570]!">CLIO: “{invite}”</p>
          <p className="text-sm font-bold text-bright!">{tapMode ? "CLIO가 말을 시작하면 한 번 눌러 녹화하고, 말이 끝나면 다시 눌러 멈춘다." : "CLIO가 말하는 동안만 누르고 있는다. 조용할 때는 뗀다."}</p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <button type="button" autoFocus onClick={play} className="px-6 py-3 text-sm font-black rounded cursor-pointer">테이프를 튼다</button>
            <button type="button" onClick={() => setTapMode(on => !on)} className="px-4 py-3 text-xs font-bold rounded cursor-pointer">{tapMode ? "누르고 있는 방식으로 바꾸기" : "누르고 있기 어렵다면, 눌러서 켜고 끄기"}</button>
            <button type="button" onClick={onClose} aria-label="닫기" className="px-3 py-3 rounded cursor-pointer"><X className="w-4 h-4" /></button>
          </div>
        </div>
      )}

      {phase === "playing" && (
        <>
          <p aria-live="off" className="min-h-[3.2em] flex items-center text-lg sm:text-xl font-bold text-center text-[#E2F493]! break-keep whitespace-pre-wrap">{lingered ? "...안 끄셨네요." : nowLine}</p>
          <div className="relative w-full max-w-[600px] h-24 overflow-hidden rounded-sm border border-dim/40 bg-black/70 shrink-0" aria-hidden>
            {Array.from({ length: 100 }, (_, i) => {
              const at = time + (i / 100 - HEAD) / (1 - HEAD) * LOOKAHEAD;
              // 파형은 테이프에 붙어 흐른다
              const stuck = Math.round(at / 0.035) * 0.035;
              const height = stuck < 0 ? 0.03 : wave(stuck);
              const voice = LINES.some(({ start, end }) => stuck >= start && stuck <= end);
              return <span key={i} className="absolute top-1/2 -translate-y-1/2 w-[0.7%]" style={{ left: `${i}%`, height: `${height * 100}%`, background: voice ? (at < time ? "#7d8f3a" : "#D4E870") : "#39431a" }} />;
            })}
            <span className={`absolute inset-y-0 w-0.5 ${pressed ? "bg-[#ff4a33] shadow-[0_0_12px_3px_rgba(255,74,51,0.6)]" : "bg-white/70"}`} style={{ left: `${HEAD * 100}%` }} />
          </div>
          <div className={`w-20 h-20 rounded-full border-4 flex items-center justify-center shrink-0 ${pressed ? "border-[#ff4a33]" : "border-zinc-600"}`}>
            <span className={`rounded-full bg-[#d8321f] transition-all duration-75 ${pressed ? "w-9 h-9 shadow-[0_0_26px_#ff4a33]" : "w-14 h-14 opacity-70"}`} />
          </div>
          <p className="text-xs text-zinc-400! min-h-[1.5em]">{current !== -1 && drowned(current) ? "잡음까지 감겨서 말머리가 묻힌다." : tapMode ? "화면을 눌러 켜고 끈다" : "화면을 누르고 있으면 녹화"}</p>
        </>
      )}

      {phase === "result" && (
        <div className="w-full max-w-md space-y-4 text-center break-keep">
          <div className="space-y-1">
            {taped.map((line, i) => <p key={i} className={`text-base leading-relaxed ${isCaught(i) ? "text-[#E2F493]!" : "text-zinc-500!"}`}>{line}</p>)}
            {lingered && <p className="text-base leading-relaxed text-[#E2F493]!">...안 끄셨네요.</p>}
          </div>
          <p aria-live="polite" className="text-sm leading-relaxed text-zinc-300!">
            {!passed && `다섯 마디 중 ${score}마디만 담겼다. 되감으면 조금 천천히 돌아간다. `}
            {through && "꺼진 화면에 카메라를 든 사람이 비친다. 나다. 강의계획서에도 ‘녹화’ 옆에 이름이 하나 있었다."}
          </p>
          {through && (
            <p className="text-base leading-relaxed text-[#F4A570]!">
              CLIO: “{!passed ? "거의 다 빠졌네요. 그래도 빨간 불은 기억나요. 제가 처음 본 거요. 당신이었어요." : lingered ? "그날도 그랬어요. 말이 다 끝났는데 한참 안 끄셨어요. 그래서 제가 당신을 제일 먼저 외웠어요." : perfect ? "하나도 안 빠졌네요. 그날 그 빨간 불, 당신이었어요. 제가 처음 본 거요." : "그날 그 빨간 불, 당신이었어요. 제가 처음 본 거요. ...몇 글자는 빠졌지만 괜찮아요."}”
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-2">
            {through && (
              <button type="button" autoFocus onClick={() => onDone(taped)} className="px-6 py-3 text-sm font-black rounded cursor-pointer">{passed ? "테이프를 꺼낸다" : "여기까지만 담는다"}</button>
            )}
            {!perfect && <button type="button" onClick={play} className="px-5 py-3 text-sm font-bold rounded cursor-pointer">되감아서 다시 찍는다</button>}
          </div>
        </div>
      )}
    </div>
  );
}
