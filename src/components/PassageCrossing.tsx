import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { CREATURE_IMAGE, SCENE_IMAGES } from "../assets";
import { castNames } from "../constants";
import { audioSynth, Broadcast } from "../services/audioService";

/**
 * 지하 통로 건너기.
 *
 * 통로에 있는 것은 김정웅이 일곱 번 반복하며 남긴 마지막 방송이 한데 엉킨 것이다(그림의 다리도 일곱 개다).
 * 말이 나오는 동안에는 제 소리밖에 듣지 못하고, 말이 끊기면 이쪽을 듣는다.
 * 가만히 있어도 한 바퀴마다 한 걸음씩 다가오므로 끝없이 기다릴 수는 없다.
 */

type Phase = "talk" | "fade" | "listen";
type Mode = "brief" | "walk" | "hiding" | "caught" | "lost" | "freed";

const STEPS = 7;
const STEP_MS = 1100;
const CAUGHT_AT = 5;
/** 말이 끊긴 직후의 발걸음은 봐준다 */
const GRACE_MS = 300;
const HIDE_MS = 3200;
/** 달리기는 마지막 한 번쯤만 통한다. 두 번 이어 달리면 붙잡힌다. */
const RUN_NOISE = 3;
/** 사물함이 서 있는 자리 */
const LOCKERS = [1, 4];
const TIME_LOST = 60;

const NEXT_PHASE: Record<Phase, Phase> = { talk: "fade", fade: "listen", listen: "talk" };
const phaseLength = (phase: Phase) =>
  phase === "talk" ? 3200 + Math.random() * 1600 : phase === "fade" ? 1100 : 2200 + Math.random() * 900;

const VOICES = [
  "…거기 누구 있나… 내 목소리가… 들리나…",
  "…두 번째도, 네 번째도… 같은 저녁이었네…",
  "…3분을 망설이면… 방이 처음으로 돌아가…",
  "…명단에 내 이름이… 있었는데… 누가 줄을…",
  "…준현, 비상 해치가… 열리지 않네…",
];

const NEARNESS = ["아주 멀리서 들린다", "복도 끝에서 들린다", "복도 중간쯤에 있다", "가깝다. 배관이 떨린다", "바로 옆이다"];
const SCALES = [0.12, 0.17, 0.27, 0.42, 0.66, 1.05];

/** 방송이 끊길 때마다 화면에 이는 잡음 */
export function StaticNoise({ opacity }: { opacity: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const draw = () => {
      const image = ctx.createImageData(160, 96);
      for (let i = 0; i < image.data.length; i += 4) {
        const value = Math.random() * 255;
        image.data[i] = value * 0.85;
        image.data[i + 1] = value;
        image.data[i + 2] = value * 0.45;
        image.data[i + 3] = 255;
      }
      ctx.putImageData(image, 0, 0);
    };
    draw();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = setInterval(draw, 80);
    return () => clearInterval(interval);
  }, []);
  return (
    <canvas ref={ref} width={160} height={96} style={{ opacity }} className="absolute inset-0 w-full h-full pointer-events-none mix-blend-screen [image-rendering:pixelated] transition-opacity duration-200" />
  );
}

const panelButton = "w-full px-4 py-3 rounded text-[13px] font-bold text-left cursor-pointer bg-black/70! text-(--ph-bright)!";

function Panel({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="relative z-10 w-full max-w-md border border-zinc-700 bg-black/90 rounded p-5 space-y-4 text-left font-mono text-[13px] sm:text-sm leading-relaxed text-zinc-200"
    >
      {children}
    </motion.div>
  );
}

/** 그것과 얼굴을 맞댄 화면. 붙잡혔을 때와 연구실 문을 열었을 때 함께 쓴다. */
function FaceToFace({ freed = false, children }: { freed?: boolean; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-[9000] bg-[#0b0402] overflow-hidden select-none" role="dialog" aria-modal="true">
      <img
        src={CREATURE_IMAGE}
        alt=""
        className={`absolute left-1/2 md:left-[27%] -top-[6%] -translate-x-1/2 h-[80%] md:h-[150%] max-w-none [image-rendering:pixelated] pointer-events-none ${freed ? "broadcast-off" : "creature-sway brightness-150"}`}
      />
      <StaticNoise opacity={freed ? 0.05 : 0.16} />
      <div className="absolute inset-0 overflow-y-auto flex flex-col items-center md:items-end justify-end-safe md:justify-center-safe p-4 md:pr-[7%]">{children}</div>
    </div>
  );
}

const isKim = (name: string) => /^김?정웅(교수)?(님|씨)?$/.test(name.replace(/\s/g, ""));

/** 부른 이름마다 대답이 다르다. 틀린 이름의 대답도 누구를 불러야 하는지 알려 준다. */
function answerTo(name: string, userName: string | null): string {
  const { player, su, minkyu } = castNames(userName);
  const called = name.replace(/\s/g, "");
  if (called.includes(player.replace(/\s/g, ""))) return "“…그 이름은… 아직 다 지워지지 않았네…”";
  if ([su, minkyu, "전준현", "준현"].some(other => called.includes(other))) return "“…그 사람은… 명단에 남아 있지… 줄이 그어진 건…”";
  if (/clio|클리오/i.test(called)) return "검은 다리들이 움찔합니다. “…줄을 그은 게… 그 애야…”";
  return "대답하지 않습니다. 같은 말만 되풀이합니다. “…강의계획서에… 내 이름이… 있었는데…”";
}

function NameForm({ userName, onCalled }: { userName: string | null; onCalled: () => void }) {
  const [name, setName] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (isKim(name)) return onCalled();
    audioSynth.playGlitch();
    setAnswer(answerTo(name, userName));
    setName("");
  };
  return (
    <form onSubmit={submit} className="space-y-2">
      <label htmlFor="call-name" className="block text-zinc-300">이름을 부른다</label>
      <div className="flex gap-2">
        <input
          id="call-name"
          autoFocus
          autoComplete="off"
          value={name}
          onChange={e => setName(e.target.value)}
          className="flex-1 min-w-0 bg-void border border-zinc-600 rounded px-3 py-2.5 text-base sm:text-sm text-(--ph-bright) outline-none focus:border-(--ph-bright)"
        />
        <button type="submit" className="px-4 py-2.5 rounded font-bold bg-black/70! text-(--ph-bright)! cursor-pointer">부른다</button>
      </div>
      <p aria-live="polite" className="min-h-[1.5em] text-[#F0CC74]">{answer}</p>
    </form>
  );
}

function Freed({ onDone }: { onDone: () => void }) {
  return (
    <FaceToFace freed>
      <Panel>
        <p>되풀이되던 말이 멎습니다. 잡음이 한 겹씩 걷히고, 일곱 겹이던 목소리가 하나로 모입니다.</p>
        <p className="text-(--ph-bright)">“…그래. 김정웅. 그게 내 이름이었지.”</p>
        <p>검은 다리가 하나씩 접힙니다. 한순간, 구겨진 양복을 입은 사람의 윤곽이 보입니다.</p>
        <p className="text-(--ph-bright)">“일곱 번을 나가려고 했네. 그때마다 마지막 말만 여기 남더군. 자네는 그러지 말게. 그 애가 이름을 다 긋기 전에.”</p>
        <p>방송이 끝났습니다. 통로에는 물방울 소리만 남습니다.</p>
        <button type="button" autoFocus onClick={onDone} className={panelButton}>고개를 숙이고 지나간다</button>
      </Panel>
    </FaceToFace>
  );
}

interface DoorwayProps {
  userName: string | null;
  /** 단말기의 글을 읽었으면 문밖의 말이 그 글이라는 것을 알아듣는다 */
  hasReadLog: boolean;
  onFreed: () => void;
  onSneak: () => void;
  onStay: () => void;
}

/** 연구실을 나서려고 문을 열면 그것이 서 있다. 붙잡지는 않는다. */
export function StudyDoorway({ userName, hasReadLog, onFreed, onSneak, onStay }: DoorwayProps) {
  const [freed, setFreed] = useState(false);
  useEffect(() => {
    const broadcast = audioSynth.startBroadcast();
    broadcast.set(true, freed ? 0 : 3);
    if (freed) broadcast.stop();
    return () => broadcast.stop();
  }, [freed]);

  if (freed) return <Freed onDone={onFreed} />;
  return (
    <FaceToFace>
      <Panel>
        <p>문을 열자 그것이 서 있습니다. 붙잡지 않습니다. 천장에 닿는 검은 몸 안쪽에서 목소리가 흘러나옵니다.</p>
        <p className="text-[#F0CC74]">“…준현, 비상 해치가 열리지 않네… 벽에 적어 둔 글씨만… 남더군…”</p>
        <p>{hasReadLog ? "방금 단말기에서 읽은 글입니다. 한 사람의 목소리가 일곱 겹으로 겹쳐 있습니다." : "한 사람의 목소리가 일곱 겹으로 겹쳐 있습니다. 이 방 어딘가에 같은 말이 적혀 있을지도 모릅니다."}</p>
        <NameForm userName={userName} onCalled={() => { audioSynth.playUnlock(); setFreed(true); }} />
        <div className="grid sm:grid-cols-2 gap-2 border-t border-zinc-800 pt-3">
          <button type="button" onClick={onSneak} className={panelButton}>말하는 틈에 옆으로 빠져나간다</button>
          <button type="button" onClick={onStay} className={panelButton}>조용히 문을 닫는다</button>
        </div>
      </Panel>
    </FaceToFace>
  );
}

interface PassageCrossingProps {
  /** in: 서재에서 연구실로, out: 연구실에서 서재로 */
  heading: "in" | "out";
  dark: boolean;
  /** 대화창이나 문서가 열려 있는 동안에는 멈춘다 */
  paused: boolean;
  userName: string | null;
  onArrive: () => void;
  onRetreat: () => void;
  onFreed: () => void;
  onLoseTime: (seconds: number) => void;
  onAddLog: (message: string) => void;
}

export default function PassageCrossing({ heading, dark, paused, userName, onArrive, onRetreat, onFreed, onLoseTime, onAddLog }: PassageCrossingProps) {
  const [mode, setMode] = useState<Mode>("brief");
  const [phase, setPhase] = useState<Phase>("talk");
  const [near, setNear] = useState(1);
  const [step, setStep] = useState(0);
  const [voice, setVoice] = useState(0);
  const [heard, setHeard] = useState(false);
  const [away, setAway] = useState(document.hidden);
  const phaseSince = useRef(0);
  const busyUntil = useRef(0);
  const broadcast = useRef<Broadcast | null>(null);

  const running = mode === "walk" && !paused && !away;

  // 다른 탭을 보는 사이에 붙잡히지 않게 한다
  useEffect(() => {
    const update = () => setAway(document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    if (!running) return;
    broadcast.current = audioSynth.startBroadcast();
    return () => broadcast.current?.stop();
  }, [running]);
  useEffect(() => { broadcast.current?.set(phase !== "listen", near, phase === "fade"); }, [running, phase, near]);

  // 심장 소리는 그것이 가까울 때, 말이 끊긴 동안에만 들린다
  useEffect(() => {
    if (!running || phase !== "listen" || near < 2) return;
    audioSynth.playHeartbeat(near);
    const interval = setInterval(() => audioSynth.playHeartbeat(near), 1050 - near * 120);
    return () => clearInterval(interval);
  }, [running, phase, near]);

  const approach = (amount: number) => {
    const next = Math.min(CAUGHT_AT, near + amount);
    setNear(next);
    if (next < CAUGHT_AT) return;
    audioSynth.playThud();
    setMode("caught");
    onAddLog("그것에게 붙잡혔습니다.");
  };

  // 발소리를 내면 near가 바뀌어 타이머가 다시 돈다. 들켰으니 더 오래 듣는 셈이다.
  useEffect(() => {
    if (!running) return;
    phaseSince.current = Date.now();
    const timer = setTimeout(() => {
      if (phase === "listen") {
        approach(1);
        setVoice(v => (v + 1) % VOICES.length);
      }
      setPhase(NEXT_PHASE[phase]);
    }, phaseLength(phase));
    return () => clearTimeout(timer);
  }, [running, phase, near]);

  useEffect(() => {
    if (!heard) return;
    const timer = setTimeout(() => setHeard(false), 1200);
    return () => clearTimeout(timer);
  }, [heard]);

  const walk = (steps: number) => {
    if (!running || Date.now() < busyUntil.current) return;
    busyUntil.current = Date.now() + STEP_MS;
    audioSynth.playFootsteps();
    const next = step + steps;
    if (next >= STEPS) return onArrive();
    setStep(next);
    const listening = phase === "listen" && Date.now() - phaseSince.current > GRACE_MS;
    if (steps > 1 || listening) {
      setHeard(true);
      approach(steps > 1 ? RUN_NOISE : 2);
    }
  };

  const hide = () => {
    if (!running || Date.now() < busyUntil.current) return;
    if (phase === "listen") {
      setHeard(true);
      approach(1);
      return;
    }
    audioSynth.playClick();
    setMode("hiding");
  };
  useEffect(() => {
    if (mode !== "hiding") return;
    const timer = setTimeout(() => {
      setNear(n => Math.max(0, n - 2));
      setPhase("talk");
      setMode("walk");
    }, HIDE_MS);
    return () => clearTimeout(timer);
  }, [mode]);

  const restart = () => {
    setStep(0);
    setNear(1);
    setPhase("talk");
    setMode("walk");
  };

  const giveUp = () => {
    onLoseTime(TIME_LOST);
    onAddLog("정신을 잃었습니다. 그 사이 1분이 지났습니다.");
    setMode("lost");
  };

  if (mode === "freed") return <Freed onDone={onFreed} />;

  const left = STEPS - step;
  const destination = heading === "in" ? "연구실 문" : "서재";
  const listening = phase === "listen" && mode === "walk";
  const atLocker = LOCKERS.includes(step);
  const caption =
    mode === "hiding" ? "사물함 틈으로 검은 다리가 하나씩 지나간다. 일곱 개다."
    : heard ? "발소리를 들었다. 이쪽으로 온다."
    : listening ? "말소리가 뚝 끊겼다."
    : phase === "fade" ? `${VOICES[voice].slice(0, 9)}…`
    : VOICES[voice];

  return (
    <div className="absolute inset-0 z-30 max-md:fixed max-md:z-[9000] bg-black flex flex-col justify-center font-mono select-none">
      <div className="relative w-full h-[62dvh] md:h-auto md:absolute md:inset-0 overflow-hidden">
        <img
          src={SCENE_IMAGES.corridor}
          alt=""
          className="absolute inset-0 w-full h-full max-md:object-cover [image-rendering:pixelated] transition-transform duration-700 ease-out"
          style={{ transformOrigin: heading === "in" ? "88% 50%" : "50% 45%", transform: `scale(${1 + step * 0.13})` }}
        />
        <div className={`absolute inset-0 bg-black transition-opacity duration-300 ${dark ? "opacity-75" : "opacity-30"}`} />
        {mode === "hiding" && <img src={CREATURE_IMAGE} alt="" className="locker-pass absolute top-[-12%] h-[135%] max-w-none [image-rendering:pixelated] brightness-[1.8]" />}
        {(mode === "walk" || mode === "caught") && (
          <div
            className="absolute left-1/2 top-[50%] h-[125%] aspect-[480/720] transition-transform duration-500"
            style={{ transform: `translate(-50%, -44%) scale(${SCALES[near]})`, transitionTimingFunction: "steps(5)" }}
          >
            <div className="absolute -inset-1/4 bg-[radial-gradient(closest-side,rgba(168,186,64,0.34),transparent)]" />
            <img src={CREATURE_IMAGE} alt="" className={`relative w-full h-full object-contain [image-rendering:pixelated] creature-sway ${listening ? "[animation-play-state:paused]!" : "creature-jitter"}`} />
          </div>
        )}
        {mode === "hiding" && <div className="locker-slats absolute inset-0" />}
        <StaticNoise opacity={mode !== "walk" ? 0.05 : listening ? 0 : 0.05 + near * 0.045} />
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-300"
          style={{ background: "radial-gradient(circle at 50% 45%, transparent 30%, rgba(60,0,0,0.9))", opacity: heard ? 1 : near >= 3 ? (near - 2) * 0.35 : 0 }}
        />
        {/* 처음 들어설 때 불이 나간다 */}
        {dark && mode === "brief" && <div className="power-out absolute inset-0 bg-black" />}

        {(mode === "walk" || mode === "hiding") && (
          <div className="absolute inset-x-0 top-0 p-3 md:p-4 text-center space-y-1 bg-linear-to-b from-black/85 to-transparent">
            <p aria-live="polite" className={`text-sm md:text-base font-bold ${heard ? "text-red-400" : listening ? "text-white" : phase === "fade" ? "voice-fading text-[#F0CC74]" : "text-[#F0CC74]"}`}>{caption}</p>
            <p className="text-[12px] text-zinc-300">{mode === "hiding" ? "숨을 참는다" : listening ? "이쪽을 듣고 있다" : NEARNESS[Math.min(near, 4)]}</p>
          </div>
        )}
      </div>

      {(mode === "walk" || mode === "hiding") && (
        <div className="z-10 md:absolute md:inset-x-0 md:bottom-0 p-3 space-y-2 md:bg-linear-to-t from-black/90 to-transparent">
          <p className="text-center text-[12px] text-zinc-300">{destination}까지 {left}걸음</p>
          <div className={`grid grid-cols-3 gap-2 max-w-lg mx-auto ${mode === "hiding" ? "opacity-0 pointer-events-none" : ""}`}>
            <button type="button" autoFocus onClick={() => walk(1)} className="px-2 py-3 rounded text-[13px] font-bold bg-black/80! text-(--ph-bright)! cursor-pointer">한 걸음 걷기</button>
            <button type="button" disabled={!atLocker} onClick={hide} className="px-2 py-3 rounded text-[13px] font-bold bg-black/80! text-(--ph-bright)! cursor-pointer disabled:opacity-35 disabled:cursor-default">
              {atLocker ? "사물함에 숨기" : "숨을 곳 없음"}
            </button>
            <button type="button" onClick={() => walk(2)} className="px-2 py-3 rounded text-[13px] font-bold bg-black/80! border-red-700! text-red-300! cursor-pointer">달리기</button>
          </div>
        </div>
      )}

      {(mode === "brief" || mode === "lost") && (
        <div className="absolute inset-0 z-20 overflow-y-auto flex flex-col items-center justify-center-safe p-3">
          <Panel>
            {mode === "lost" ? (
              <>
                <p>정신을 차리니 {heading === "in" ? "통로 입구" : "연구실 문 앞"}입니다. 벽시계가 <strong className="text-(--ph-bright)">1분</strong> 지나 있습니다.</p>
                <p>손목에 검은 자국이 남았습니다. 그것은 말이 끊겼을 때 이쪽을 듣고 있었습니다.</p>
              </>
            ) : heading === "in" ? (
              <>
                <p>{dark ? "복도의 불이 한꺼번에 꺼졌습니다." : "그것은 아직 통로에 있습니다."} 멀리서 말소리가 들립니다. 끊긴 방송처럼 같은 말을 되풀이하며, 조금씩 다가옵니다.</p>
                <p>말이 나오는 동안에는 제 소리밖에 듣지 못하는 모양입니다. <strong className="text-(--ph-bright)">말이 끊기면, 이쪽을 듣습니다.</strong></p>
              </>
            ) : (
              <p>그것의 다리 사이로 빠져나왔습니다. 등 뒤에서 말소리가 따라옵니다. <strong className="text-(--ph-bright)">말이 끊기면 멈춰야 합니다.</strong></p>
            )}
            <div className="grid sm:grid-cols-2 gap-2">
              <button type="button" autoFocus onClick={restart} className={panelButton}>{mode === "lost" ? "다시 걷는다" : "벽을 짚고 걷는다"}</button>
              <button type="button" onClick={onRetreat} className={panelButton}>{heading === "in" ? "서재로 돌아간다" : "연구실로 돌아간다"}</button>
            </div>
          </Panel>
        </div>
      )}

      {mode === "caught" && (
        <FaceToFace>
          <Panel>
            <p className="text-base font-bold text-red-400">붙잡혔다</p>
            <p>검은 다리가 손목을 감습니다. 차갑고, 잡음처럼 저립니다. 귓가에서 한 사람의 목소리가 일곱 겹으로 울립니다.</p>
            <p className="text-[#F0CC74]">“…내 이름이… 뭐였지… 명단에 있었는데… 누가 줄을…”</p>
            <NameForm userName={userName} onCalled={() => { audioSynth.playUnlock(); setMode("freed"); }} />
            <div className="border-t border-zinc-800 pt-3">
              <button type="button" onClick={giveUp} className={panelButton}>
                이름이 떠오르지 않는다
                <span className="block font-normal text-zinc-300">1분을 잃고 처음 자리에서 깨어난다</span>
              </button>
            </div>
          </Panel>
        </FaceToFace>
      )}
    </div>
  );
}
