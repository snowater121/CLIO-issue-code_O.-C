import { KeyboardEvent, PointerEvent, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { CREATURE_IMAGE, SCENE_IMAGES } from "../assets";
import { audioSynth } from "../services/audioService";

interface HideAndSeekProps {
  /** 다시 플레이하는 중인지. 첫마디가 달라진다. */
  again: boolean;
  onDone: () => void;
  onClose: () => void;
}

interface Round {
  /** 여기까지 세면 눈을 떠도 된다 */
  target: number;
  /** 눈을 감은 동안 들리는 말. 끝까지 가면 마지막 말이 되풀이된다. */
  voice: string[];
  /** 판을 시작하기 전 CLIO의 말 */
  invite: string;
  /** 목소리가 들리는 쪽: -1 왼쪽, 1 오른쪽 */
  side: number;
}

const ROUNDS: Round[] = [
  {
    target: 3, side: -0.7,
    invite: "가져가기 전에 딱 한 판만 놀아 줘요. 숨바꼭질이요. 셋 셀 동안 눈 감고 있기.",
    voice: ["하나.", "둘.", "셋.", "됐어요! 이제 뜨세요."],
  },
  {
    target: 5, side: 0.7,
    invite: "찾으셨네요! 한 판만 더요. 이번에는 다섯까지.",
    voice: ["하나.", "둘.", "셋.", "넷. ...지금은 뜨지 마세요. 진짜로요.", "다섯.", "...이제 괜찮아요. 뜨세요."],
  },
  {
    target: 10, side: 0,
    invite: "진짜 마지막이에요. 이번에는 열까지. 그러면 사물함 열게 해 드릴게요.",
    voice: [
      "하나.", "둘.", "셋.", "넷.", "다섯. 잘하고 있어요.", "여섯.", "일곱.", "여덟.", "아홉.", "열.",
      "...열하나.", "열둘. 아직 뜨지 마세요.", "열셋.", "감고 있으면 안 가시는 거니까.", "열넷.", "......",
    ],
  },
];
const FACE_ROUND = 2;
const AGAIN_INVITE = "또 그 열쇠네요. 그럼 저랑도 또 놀아 주셔야죠. 셋 셀 동안 눈 감고 있기.";
const PEEKED = ["봤죠? 처음부터 다시 셀게요.", "또 봤죠. 저 아직 덜 숨었단 말이에요.", "반칙이에요. 이번에는 빨리 셀게요."];
const PEEKS_BEFORE_MERCY = 4;
/** 이만큼 못 찾으면 눈이 깜빡이지 않고 기다린다 */
const SECONDS_BEFORE_STARE = 9;

/** 첫 판에 숨는 책장의 빈자리. 마지막은 일기장을 꺼낸 자리다. [x, y] */
const GAPS: [number, number][] = [[366, 126], [378, 216], [288, 214]];

type Stage = "wait" | "counting" | "seek" | "found" | "won";
type View = "shelf" | "locker" | "face";

const VIEW_BOX: Record<Exclude<View, "face">, string> = { shelf: "212 90 270 270", locker: "405 85 300 300" };
const EYE = "#e8b84a";

/** 어둠 속에서 빛나는 CLIO의 두 눈 */
function Eyes({ x, y, size, shut }: { x: number; y: number; size: number; shut: boolean }) {
  const h = shut ? size * 0.16 : size;
  return (
    <g>
      <radialGradient id="eye-glow"><stop offset="0" stopColor={EYE} stopOpacity="0.3" /><stop offset="1" stopColor={EYE} stopOpacity="0" /></radialGradient>
      <ellipse cx={x} cy={y} rx={size * 4} ry={size * 2.8} fill="url(#eye-glow)" opacity={shut ? 0.25 : 1} />
      {[-1, 1].map(side => (
        <rect key={side} x={x + side * size * 0.95 - size * 0.34} y={y - h / 2} width={size * 0.68} height={h} fill={EYE} />
      ))}
    </g>
  );
}

/** Q04: 사물함을 열기 전에 CLIO와 하는 숨바꼭질. 누르고 있으면 눈이 감기고, 떼면 떠진다. 마지막 판은 말을 어겨야 끝난다. */
export default function HideAndSeek({ again, onDone, onClose }: HideAndSeekProps) {
  const [round, setRound] = useState(0);
  const [stage, setStage] = useState<Stage>("wait");
  const [view, setView] = useState<View>("locker");
  const [closed, setClosed] = useState(false);
  /** 지금까지 들은 말의 수 */
  const [heard, setHeard] = useState(0);
  const [peeks, setPeeks] = useState(0);
  const [tapMode, setTapMode] = useState(false);
  const [missed, setMissed] = useState(false);
  const [seekSeconds, setSeekSeconds] = useState(0);
  const [gap] = useState(() => GAPS[Math.floor(Math.random() * GAPS.length)]);
  const [overstayed, setOverstayed] = useState(false);
  const roomRef = useRef<HTMLDivElement>(null);
  const eyesRef = useRef<SVGGElement>(null);
  const { target, voice, side } = ROUNDS[round];
  const passed = heard >= target;

  useEffect(() => { audioSynth.playPowerFlicker(); }, []);
  useEffect(() => { if (stage === "wait") roomRef.current?.focus({ preventScroll: true }); }, [stage]);
  useEffect(() => { if (stage === "seek") eyesRef.current?.focus({ preventScroll: true }); }, [stage, seekSeconds > 2]);

  // 눈을 감고 있는 동안 CLIO가 대신 센다. 거듭 훔쳐보면 빨리 세어 준다.
  useEffect(() => {
    if (stage !== "counting") return;
    const pace = (peeks >= 2 ? 0.7 : 1) * (heard === 0 ? 900 : heard === 10 && round === FACE_ROUND ? 1900 : passed ? 1700 : 1050);
    const timer = setTimeout(() => {
      if (heard === 0) setView(round === 0 ? "shelf" : "locker");
      if (voice[Math.min(heard, voice.length - 1)] !== "......") audioSynth.playVoice(round === FACE_ROUND ? Math.sin(heard) * 0.8 : side, round === FACE_ROUND ? Math.min(1, 0.2 + heard / 12) : 0.35);
      setHeard(count => count + 1);
    }, pace);
    return () => clearTimeout(timer);
  }, [stage, heard, round, peeks, passed, side]);

  useEffect(() => {
    if (stage !== "seek") return;
    const interval = setInterval(() => setSeekSeconds(count => count + 0.5), 500);
    return () => clearInterval(interval);
  }, [stage]);

  // 찾고 나면 잠깐 숨을 돌리고 다음 판으로 간다
  useEffect(() => {
    if (stage !== "found") return;
    const timer = setTimeout(() => {
      setRound(current => current + 1);
      setStage("wait");
      setPeeks(0);
    }, 900);
    return () => clearTimeout(timer);
  }, [stage]);

  const startSeeking = () => {
    setSeekSeconds(0);
    setMissed(false);
    setStage("seek");
    if (round === FACE_ROUND) {
      setView("face");
      setOverstayed(heard > target);
      audioSynth.playGlitch();
    } else {
      setView(round === 0 ? "shelf" : "locker");
      if (round === 1) audioSynth.playThud();
    }
  };

  const shut = () => {
    if (stage !== "wait") return;
    setClosed(true);
    setHeard(0);
    setStage("counting");
  };
  const open = () => {
    if (!closed) return;
    setClosed(false);
    if (stage !== "counting") return;
    if (passed) {
      startSeeking();
      return;
    }
    audioSynth.playFailure();
    setPeeks(count => count + 1);
    setStage("wait");
  };

  // 다른 창으로 넘어가면 눈을 뜬 것이다
  const openRef = useRef(open);
  openRef.current = open;
  useEffect(() => {
    const blur = () => openRef.current();
    window.addEventListener("blur", blur);
    return () => window.removeEventListener("blur", blur);
  }, []);

  const press = (e: PointerEvent<HTMLDivElement>) => {
    if (stage === "seek") {
      setMissed(true);
      return;
    }
    if (tapMode) {
      if (closed) open(); else shut();
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    shut();
  };
  const lift = () => { if (!tapMode) open(); };
  const keyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== " " || e.target !== e.currentTarget) return;
    e.preventDefault();
    if (e.repeat) return;
    if (tapMode && closed) open(); else shut();
  };
  const keyUp = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === " " && !tapMode) open();
  };

  const find = () => {
    if (stage !== "seek") return;
    audioSynth.playClick();
    if (round < FACE_ROUND) {
      setStage("found");
      return;
    }
    audioSynth.playPowerFlicker();
    setStage("won");
  };

  /** 둘째 판: 검은 다리가 물러간 다음에야 CLIO가 눈을 뜬다 */
  const legSeconds = 2.5;
  const hiding = stage === "seek" && round === 1 && seekSeconds < legSeconds;
  const eyesShut = stage === "found" || (stage === "seek" && seekSeconds < SECONDS_BEFORE_STARE && seekSeconds % 2.5 < 0.5);
  const showEyes = (stage === "seek" && !hiding) || stage === "found";
  const spot = round === 0 ? { x: gap[0] + 17, y: gap[1] + 20, size: 9 } : { x: 555, y: 152, size: 13 };

  const clio = stage === "wait"
    ? peeks > 0 ? PEEKED[Math.min(peeks, PEEKED.length) - 1] : round === 0 && again ? AGAIN_INVITE : ROUNDS[round].invite
    : stage === "seek"
    ? round === FACE_ROUND ? (overstayed ? "...눈 뜨면 가실 거잖아요." : "...열까지만 세기로 했죠. 더 세려고 했는데.")
      : hiding ? "...거기는 저 아니에요."
      : missed ? "거기 말고요."
      : round === 1 ? "저는 여기요." : "저 어디 있게요?"
    : stage === "found" ? "앗." : stage === "won" ? "제가 졌어요. 이번에는 제가 눈 감고 있을게요. 카드, 가져가세요." : null;
  const narration = stage === "wait"
    ? round === 0 && peeks === 0 ? "열쇠를 꽂으려는 순간 불이 나갔다." : null
    : stage === "seek" && round === FACE_ROUND ? "바로 앞에 있다. 손을 뻗으면 닿는다."
    : stage === "seek" && !hiding ? "어둠 속에서 빛나는 눈을 찾는다."
    : null;

  const spoken = heard > 0 ? voice[Math.min(heard, voice.length) - 1] : "";
  const nearness = round === FACE_ROUND ? Math.min(1, heard / 12) : 0.15;
  const drift = round === FACE_ROUND ? Math.sin(heard) * 14 * (1 - nearness * 0.6) : side * 16;

  return (
    <div
      ref={roomRef}
      role="dialog"
      aria-modal="true"
      aria-label="숨바꼭질. 화면을 누르고 있거나 스페이스를 누르고 있으면 눈이 감긴다."
      tabIndex={-1}
      onPointerDown={press}
      onPointerUp={lift}
      onPointerCancel={lift}
      onContextMenu={e => e.preventDefault()}
      onKeyDown={keyDown}
      onKeyUp={keyUp}
      style={{ WebkitTouchCallout: "none" }}
      className="fixed inset-0 z-[9990] overflow-hidden bg-black font-mono select-none touch-none outline-none"
    >
      {view !== "face" && (
        <svg viewBox={VIEW_BOX[view]} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" shapeRendering="crispEdges">
          <image href={SCENE_IMAGES.bookshelf} width="800" height="480" preserveAspectRatio="none" style={{ imageRendering: "pixelated" }} />
          {/* 일기장은 이미 꺼냈다 */}
          <rect x="276" y="208" width="54" height="70" fill="#0b0b04" />
          {view === "shelf" && showEyes && <rect x={gap[0]} y={gap[1]} width="34" height="60" fill="#050602" />}
          <rect width="800" height="480" fill="#010200" opacity="0.78" />
          {hiding && (
            /* 책장 뒤에서 넘어온 다리 하나가 위로 거두어진다 */
            <g className="leg-withdraw">
              <svg x="584" y="60" width="46" height="300" viewBox="262 290 64 430" preserveAspectRatio="xMidYMax meet" className="brightness-[0.45]">
                <image href={CREATURE_IMAGE} width="480" height="720" />
              </svg>
            </g>
          )}
          {showEyes && (
            <g
              ref={eyesRef}
              role="button"
              tabIndex={0}
              aria-label="CLIO의 눈"
              className="cursor-pointer outline-none"
              onPointerDown={e => { e.stopPropagation(); find(); }}
              onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); find(); } }}
            >
              <rect x={spot.x - 26} y={spot.y - 24} width="52" height="48" fill="transparent" />
              <Eyes {...spot} shut={eyesShut} />
              {round === 1 && [-1.5, -0.5, 0.5, 1.5].map(i => <rect key={i} x="525" y={spot.y + i * 8 - 1.5} width="60" height="3" fill="#0b0d08" />)}
            </g>
          )}
        </svg>
      )}

      {view === "face" && (
        <button
          type="button"
          autoFocus
          aria-label="바로 앞에 있는 CLIO의 눈"
          onPointerDown={e => { e.stopPropagation(); find(); }}
          onClick={find}
          disabled={stage === "won"}
          className="absolute inset-x-0 top-[12%] h-[46%] flex items-center justify-center gap-[12vmin] bg-transparent! border-0! shadow-none! transform-none! outline-none cursor-pointer"
        >
          {[-1, 1].map(eye => (
            <span
              key={eye}
              className={`relative block w-[26vmin] transition-[height] duration-150 ${stage === "won" ? "h-[1.5vmin]" : "h-[30vmin]"}`}
              style={{ background: EYE, boxShadow: `0 0 12vmin 2vmin rgba(232, 184, 74, ${stage === "won" ? 0.1 : 0.28})` }}
            >
              {stage !== "won" && <span className="absolute inset-[3.5vmin] bg-[#0b0803]" />}
              {stage !== "won" && <span className="face-pupil absolute left-1/2 top-1/2 w-[7vmin] h-[7vmin] -ml-[3.5vmin] -mt-[3.5vmin]" style={{ background: EYE }} />}
              <span className="absolute inset-0 bg-[repeating-linear-gradient(to_bottom,rgba(0,0,0,0.4)_0_1px,transparent_1px_4px)]" />
            </span>
          ))}
        </button>
      )}

      {/* 눈꺼풀 */}
      <div aria-hidden className={`absolute inset-x-0 top-0 h-[51%] bg-black pointer-events-none transition-transform duration-150 ease-in ${closed ? "" : "-translate-y-full"}`} />
      <div aria-hidden className={`absolute inset-x-0 bottom-0 h-[51%] bg-black pointer-events-none transition-transform duration-150 ease-in ${closed ? "" : "translate-y-full"}`} />
      {closed && <div aria-hidden className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse 60% 40% at 50% 50%, rgba(70, 18, 8, 0.22), transparent)" }} />}

      {closed && (
        <div aria-live="polite" className="absolute inset-0 flex flex-col items-center justify-center px-6 pointer-events-none text-center break-keep">
          <p
            key={heard}
            className="voice-in-dark font-bold text-[#F0CC74]! leading-snug"
            style={{ fontSize: `${20 + nearness * 24}px`, translate: `${drift}vw ${round === FACE_ROUND ? Math.cos(heard * 1.7) * 6 : -4}vh` }}
          >
            {spoken && `“${spoken}”`}
          </p>
          {round === FACE_ROUND && heard > 13 && (
            <p className="absolute bottom-[16%] inset-x-6 text-sm text-zinc-400!">{heard > 15 ? (tapMode ? "눈은 언제든 뜰 수 있다. 화면을 누르면 된다." : "눈은 언제든 뜰 수 있다. 손을 떼면 된다.") : "열은 벌써 지났다."}</p>
          )}
        </div>
      )}

      {!closed && (
        <>
          {stage === "wait" && (
            <button type="button" onPointerDown={e => e.stopPropagation()} onClick={onClose} aria-label="닫기" className="absolute top-4 right-4 p-2.5 rounded cursor-pointer"><X className="w-4 h-4" /></button>
          )}
          <div className="absolute inset-x-0 bottom-0 px-5 pt-16 pb-7 flex flex-col items-center gap-3 text-center break-keep pointer-events-none bg-linear-to-t from-black via-black/85 to-transparent">
            <div aria-live="polite" className="space-y-1.5 max-w-md min-h-[4.5em]">
              {narration && <p className="text-sm leading-relaxed text-zinc-300!">{narration}</p>}
              {clio && <p className="text-base leading-relaxed text-[#F0CC74]!">CLIO: “{clio}”</p>}
            </div>
            {stage === "wait" && (
              <>
                <p className="text-sm font-bold text-bright!">{tapMode ? "화면을 한 번 누르면 눈이 감기고, 다시 누르면 떠진다." : "화면을 누르고 있으면 눈이 감기고, 떼면 떠진다."}</p>
                <div className="flex flex-wrap justify-center gap-2 pointer-events-auto" onPointerDown={e => e.stopPropagation()}>
                  <button type="button" onClick={() => { setTapMode(on => !on); roomRef.current?.focus(); }} className="px-4 py-2.5 text-xs font-bold rounded cursor-pointer">
                    {tapMode ? "누르고 있는 방식으로 바꾸기" : "누르고 있기 어렵다면, 눌러서 감고 뜨기"}
                  </button>
                  {peeks >= PEEKS_BEFORE_MERCY && (
                    <button type="button" onClick={startSeeking} className="px-4 py-2.5 text-xs font-bold rounded cursor-pointer">이번 판은 봐 달라고 한다</button>
                  )}
                </div>
              </>
            )}
            {stage === "won" && (
              <button type="button" autoFocus onPointerDown={e => e.stopPropagation()} onClick={onDone} className="pointer-events-auto px-5 py-3 text-sm font-black rounded cursor-pointer">사물함을 연다</button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
