import { Fragment, MouseEvent, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { SCENE_IMAGES } from "../assets";
import { CueId } from "../guide";
import { audioSynth } from "../services/audioService";
import { Passage } from "../types";
import PassageCrossing, { StudyDoorway } from "./PassageCrossing";

type LogType = "system" | "clio" | "player";

interface BackroomsRoomProps {
  roomId: "secret_passage" | "kim_study";
  passage: Passage;
  /** 다른 창이 장면을 가리고 있는지 */
  paused: boolean;
  cue: CueId;
  solvedPuzzles: string[];
  inventory: string[];
  userName: string | null;
  onMove: (roomId: string, passage: Passage) => void;
  onInteract: (type: "dead_terminal" | "safe_box" | "wall_note" | "escape_kit") => void;
  onPowerRestored: () => void;
  onFreed: () => void;
  onLoseTime: (seconds: number) => void;
  onAddLog: (message: string, type?: LogType) => void;
}

/** 전력이 끊겼을 때 유일하게 빛나는 배전함 */
function Breaker({ x, y, onReset }: { x: number; y: number; onReset: () => void }) {
  return (
    <g className="cursor-pointer" role="button" tabIndex={0} aria-label="비상 배전반 레버" onClick={onReset} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") onReset(); }}>
      <rect x={x - 38} y={y - 45} width="76" height="90" fill="#0b0504" stroke="#7a1408" strokeWidth="3" />
      <rect x={x - 26} y={y - 33} width="52" height="66" fill="#1a0a06" />
      <rect x={x - 4} y={y - 26} width="8" height="36" fill="#6b5a3a" />
      <rect x={x - 13} y={y + 4} width="26" height="13" fill="#ff3a20" className="animate-pulse" />
      <rect x={x - 62} y={y + 54} width="124" height="24" fill="rgba(0,0,0,0.85)" stroke="#7a1408" />
      <text x={x} y={y + 71} fill="#ff7a66" fontSize="13" textAnchor="middle" fontWeight="bold">비상 배전반 레버</text>
    </g>
  );
}

type ActionId = "enter_lab" | "listen" | "terminal" | "safe" | "escape_kit" | "run" | "wall_note";
interface Action { id: ActionId; label: string; sub?: string; x: number; y: number; tone?: "amber"; done?: boolean }

export default function BackroomsRoom({
  roomId, passage, paused, cue, solvedPuzzles, inventory, userName,
  onMove, onInteract, onPowerRestored, onFreed, onLoseTime, onAddLog,
}: BackroomsRoomProps) {
  const [light, setLight] = useState({ x: 50, y: 50 });
  const [doorOpen, setDoorOpen] = useState(false);
  const [reaction, setReaction] = useState<string | null>(null);
  const reactionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (reactionTimer.current) clearTimeout(reactionTimer.current); }, []);

  const freed = solvedPuzzles.includes("CREATURE_REPELLED");
  const powered = solvedPuzzles.includes("POWER_RESTORED");
  const readLog = solvedPuzzles.includes("Q23");
  const inStudy = roomId === "kim_study";
  const dark = !powered && (inStudy || passage === "in");

  const react = (text: string) => {
    setReaction(text);
    if (reactionTimer.current) clearTimeout(reactionTimer.current);
    reactionTimer.current = setTimeout(() => setReaction(null), 3400);
  };

  if (!inStudy && (passage === "in" || passage === "out")) {
    return (
      <Fragment key={passage}><PassageCrossing
        heading={passage}
        dark={dark}
        paused={paused}
        userName={userName}
        onArrive={() => {
          onAddLog(passage === "in" ? "소리 없이 연구실로 들어왔습니다." : "서재로 빠져나왔습니다.");
          if (passage === "in") onMove("kim_study", "inside");
          else onMove("bookshelf", "none");
        }}
        onRetreat={() => (passage === "in" ? onMove("bookshelf", "none") : onMove("kim_study", "inside"))}
        onFreed={onFreed}
        onLoseTime={onLoseTime}
        onAddLog={onAddLog}
      /></Fragment>
    );
  }

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    setLight({ x: ((e.clientX - rect.left) / rect.width) * 100, y: ((e.clientY - rect.top) / rect.height) * 100 });
  };

  const restorePower = () => {
    audioSynth.playPowerFlicker();
    audioSynth.playThud();
    onAddLog("배전반 레버를 올렸습니다. 발전기가 돌고 불이 돌아옵니다.", "player");
    onPowerRestored();
  };

  const act = (id: ActionId) => {
    switch (id) {
      case "enter_lab": return onMove("kim_study", freed ? "inside" : "none"); // 아직 그것이 있으면 App이 통로 건너기로 돌려세운다
      case "listen": return react(freed ? "물방울 소리뿐입니다. 이제 아무도 말하지 않습니다." : "멀리서 말소리가 들립니다. 라디오를 틀어 놓은 것 같습니다.");
      case "terminal":
        onInteract("dead_terminal");
        if (!freed) onAddLog("문밖에서 누군가 방금 읽은 글을 그대로 따라 읽습니다.");
        return;
      case "safe": return onInteract("safe_box");
      case "wall_note": return onInteract("wall_note");
      case "escape_kit": return onInteract("escape_kit");
      case "run":
        if (freed) return onMove("secret_passage", "none");
        audioSynth.playThud();
        setDoorOpen(true);
    }
  };

  const actions: Action[] = inStudy ? [
    { id: "terminal", label: "낡은 단말기", sub: readLog ? "읽음" : "켜기", x: 44, y: 63, done: readLog },
    { id: "safe", label: "금고", sub: "열려 있음", x: 11, y: 68 },
    { id: "escape_kit", label: "비상 탈출 키트", sub: inventory.includes("escape_kit") ? "챙김" : "챙기기", x: 73, y: 74, tone: "amber", done: inventory.includes("escape_kit") },
    { id: "run", label: "← 통로로 나가기", x: 85, y: 57 },
    { id: "wall_note", label: "벽의 쪽지", x: 69, y: 42, tone: "amber" },
  ] : [
    { id: "listen", label: "귀 기울이기", x: 40, y: 84, tone: "amber" },
    { id: "enter_lab", label: "연구실로", sub: "들어가기", x: 83, y: 62 },
  ];

  const mask = `radial-gradient(circle 160px at ${light.x}% ${light.y}%, transparent 65%, black 100%)`;

  return (
    <div className="relative w-full h-full select-none" onMouseMove={handleMouseMove}>
      <svg viewBox="0 0 800 480" className="w-full h-full font-mono animate-fade-in">
        <image href={inStudy ? SCENE_IMAGES.kimStudy : SCENE_IMAGES.corridor} width="800" height="480" preserveAspectRatio="none" style={{ imageRendering: "pixelated" }} />
        <rect width="800" height="480" fill="#000" opacity={dark ? 0.88 : 0} style={{ transition: "opacity 0.6s" }} />
        {inStudy && (
          /* 벽에 붙은 쪽지: 천공 카드를 맞출 줄 */
          <g opacity={dark ? 0.15 : 1} transform="rotate(5 600 150)">
            <rect x="556" y="118" width="96" height="64" fill="#a89a3c" />
            <text x="604" y="139" fill="#241d06" fontSize="14" textAnchor="middle" fontWeight="bold">준현의 카드</text>
            <text x="604" y="156" fill="#241d06" fontSize="12" textAnchor="middle">셋째 줄</text>
            <text x="604" y="173" fill="#241d06" fontSize="11" textAnchor="middle">— 정웅</text>
          </g>
        )}
        {inStudy && dark && <Breaker x={716} y={165} onReset={restorePower} />}
      </svg>

      {dark && (
        <>
          <div className="absolute inset-0 z-40 pointer-events-none" style={{ backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)", WebkitMaskImage: mask, maskImage: mask }} />
          <div
            className="absolute inset-0 z-40 pointer-events-none"
            style={{ background: `radial-gradient(circle 200px at ${light.x}% ${light.y}%, rgba(245, 235, 180, 0.18) 0%, rgba(200, 180, 110, 0.1) 50%, rgba(10, 12, 16, 0.72) 75%, rgba(2, 3, 5, 0.99) 98%)` }}
          />
        </>
      )}
      {inStudy && powered && <div className="power-on absolute inset-0 bg-black pointer-events-none z-10" />}

      {!dark && (
        <div className="absolute inset-0 pointer-events-none z-20">
          {actions.map(action => (
            <button
              key={action.id}
              type="button"
              disabled={action.done}
              onClick={() => act(action.id)}
              className={`${action.id === cue ? "scene-cue " : ""}absolute pointer-events-auto px-2 py-1 md:px-2.5 md:py-1.5 rounded border text-[11px] font-bold font-mono whitespace-nowrap ${
                action.done
                  ? "bg-black/75! text-(--ph-mid)! cursor-not-allowed"
                  : action.tone === "amber"
                  ? "bg-black/80! border-[#E8B84A]/60! text-[#F0CC74]! cursor-pointer"
                  : "bg-black/80! border-(--ph-bright)/60! text-(--ph-bright)! cursor-pointer"
              }`}
              style={{ ...(action.x > 80 ? { right: "2%" } : { left: `${action.x}%` }), top: `${action.y}%`, transform: "translateY(-50%)" }}
            >
              {action.label}
              {action.sub && <span className="hidden md:block text-[10px] opacity-80 font-normal">{action.sub}</span>}
            </button>
          ))}
        </div>
      )}

      {/* 단말기를 읽고 나면 문밖의 말이 무슨 말인지 들린다 */}
      {inStudy && powered && !freed && (
        <p className="absolute top-2 inset-x-2 z-10 text-center text-[12px] md:text-[13px] font-mono text-[#F0CC74] pointer-events-none drop-shadow-[0_1px_2px_#000]">
          문밖에서: {readLog ? "“…준현, 비상 해치가 열리지 않네…”" : "“…거기 누구 있나…”"}
        </p>
      )}

      <AnimatePresence>
        {reaction && (
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            role="status"
            className="absolute bottom-16 left-1/2 -translate-x-1/2 z-30 w-max max-w-[90%] bg-black/90 border border-zinc-700 px-4 py-2.5 rounded font-mono text-xs text-zinc-200 text-center pointer-events-none"
          >
            {reaction}
          </motion.p>
        )}
      </AnimatePresence>

      {doorOpen && !freed && (
        <StudyDoorway
          userName={userName}
          hasReadLog={readLog}
          onFreed={onFreed}
          onSneak={() => onMove("secret_passage", "out")}
          onStay={() => setDoorOpen(false)}
        />
      )}
    </div>
  );
}
