import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { audioSynth } from "../services/audioService";
import PullLever from "./PullLever";

export type LeverId = "battery" | "breaker";

const LEVERS = {
  battery: {
    title: "비상 배터리 레버", direction: "down", rest: "손잡이가 위로 젖혀져 있다. 아래로 끌어내린다.",
    half: "CLIO: “조금만 더요! 저 어두운 거 정말 싫단 말이에요.”", slip: "손을 떼자 튀어 오른다. 끝까지 끌어내려야 한다.", done: "철컥. 어딘가에서 전기가 돌기 시작한다.",
    quick: "힘껏 내린다",
  },
  breaker: {
    title: "비상 배전반 레버", direction: "up", rest: "손잡이가 아래로 처져 있다. 위로 밀어 올린다.",
    half: "쇳소리가 크다. 문밖의 말소리가 뚝 끊긴다.", slip: "손을 떼자 도로 떨어진다. 끝까지 밀어 올려야 한다.", done: "철컥. 발전기가 돌기 시작한다.",
    quick: "힘껏 올린다",
  },
} as const;

/** 어둠 속에서 찾은 레버를 손으로 움직이는 장면. 거듭 놓치면 한 번에 움직이는 단추가 나온다. */
export default function LeverPanel({ id, onDone, onClose }: { id: LeverId; onDone: () => void; onClose: () => void }) {
  const lever = LEVERS[id];
  const [value, setValue] = useState(0);
  const [slips, setSlips] = useState(0);
  const [pulled, setPulled] = useState(false);
  const [assist, setAssist] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (!pulled) return;
    const timer = setTimeout(() => done.current(), 1100);
    return () => clearTimeout(timer);
  }, [pulled]);

  const caption = pulled ? lever.done : value > 0.45 ? lever.half : slips > 0 ? lever.slip : lever.rest;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lever-title"
      className="fixed inset-0 z-[9990] flex flex-col items-center justify-center gap-5 p-4 font-mono select-none bg-[#020301]"
    >
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{ background: `radial-gradient(circle 340px at 50% 46%, rgba(226, 244, 147, ${0.07 + value * 0.12}) 0%, transparent 100%)` }}
      />
      {pulled && <div aria-hidden className="power-on absolute inset-0 bg-black pointer-events-none z-10" />}
      <div className="relative w-full max-w-sm flex items-center justify-between">
        <h2 id="lever-title" className="text-sm font-black text-bright">{lever.title}</h2>
        {!pulled && (
          <button type="button" onClick={onClose} aria-label="닫기" className="p-2 rounded cursor-pointer"><X className="w-4 h-4" /></button>
        )}
      </div>
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="relative">
        <PullLever
          direction={lever.direction}
          label={`${lever.title}. ${lever.rest}`}
          assist={assist}
          onMove={setValue}
          onRelease={() => setSlips(count => count + 1)}
          onEnd={() => {
            audioSynth.playThud();
            audioSynth.playPowerFlicker();
            setPulled(true);
            return true;
          }}
        />
      </motion.div>
      <p aria-live="polite" className="relative min-h-[3em] max-w-sm text-sm leading-relaxed text-center text-zinc-200 break-keep">{caption}</p>
      <div className="relative h-10">
        {slips >= 2 && !pulled && (
          <button type="button" onClick={() => setAssist(true)} className="px-4 py-2.5 text-xs font-bold rounded cursor-pointer">{lever.quick}</button>
        )}
      </div>
    </div>
  );
}
