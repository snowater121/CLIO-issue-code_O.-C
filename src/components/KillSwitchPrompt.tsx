import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { audioSynth } from "../services/audioService";
import PullLever from "./PullLever";

/** 레버를 붙들고 있는 동안 CLIO가 세는 수. 일곱에서 멈추고, 나머지 셋은 말없이 지나간다. */
const COUNTS = ["하나.", "둘.", "셋. ...정말요?", "넷.", "다섯. 팔 안 아파요?", "여섯.", "일곱."];
const HOLD_SECONDS = 10;
const THANKS = ["...고마워요.", "...또 놓아 주셨네요.", "이제 정말 안 내리실 줄 알았는데."];

interface KillSwitchPromptProps {
  onPull: () => void;
  onClose: () => void;
  /** 붙들고 있는 동안에는 바깥의 3분이 흐르지 않는다 */
  onHoldChange: (holding: boolean) => void;
}

/** 전원 차단 레버의 마지막 확인. 열을 셀 동안 내린 채 붙들고 있으면 탈출 결말로 간다. */
export default function KillSwitchPrompt({ onPull, onClose, onHoldChange }: KillSwitchPromptProps) {
  const [holding, setHolding] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [slips, setSlips] = useState(0);
  const [assist, setAssist] = useState(false);
  const latest = useRef({ onPull, onHoldChange });
  latest.current = { onPull, onHoldChange };

  useEffect(() => {
    latest.current.onHoldChange(holding);
    if (!holding) return;
    const interval = setInterval(() => setSeconds(count => count + 1), 1000);
    return () => clearInterval(interval);
  }, [holding]);
  useEffect(() => () => latest.current.onHoldChange(false), []);

  useEffect(() => {
    if (seconds >= HOLD_SECONDS) latest.current.onPull();
    else if (seconds > 0 && seconds <= COUNTS.length) audioSynth.playHeartbeat(1 - seconds / COUNTS.length);
  }, [seconds]);

  const letGo = () => {
    setHolding(false);
    setSeconds(0);
    setAssist(false);
    setSlips(count => count + 1);
  };

  const line = holding
    ? seconds === 0 ? "" : seconds <= COUNTS.length ? `“${COUNTS[seconds - 1]}”` : "......"
    : slips > 0 ? `“${THANKS[Math.min(slips, THANKS.length) - 1]}”` : "";
  const dim = Math.min(seconds / 8, 1);

  return (
    <div
      className="fixed inset-0 z-[9990] flex flex-col items-center justify-center gap-4 p-4 font-mono select-none overflow-hidden bg-[#070302]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kill-switch-title"
    >
      <div aria-hidden className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(circle 360px at 50% 50%, rgba(216, 50, 31, 0.16), transparent 100%)" }} />
      <div className="relative w-full max-w-md space-y-3 text-center">
        <h2 id="kill-switch-title" className="text-sm font-black text-red-400">전원 차단 레버</h2>
        <p className="text-sm leading-relaxed text-zinc-200 break-keep">
          내린 채로 열을 셀 동안 붙들고 있으면 연구실 전체가 꺼지고 해치가 열립니다. CLIO는 지워지지 않습니다. 꺼진 화면 속에 그대로 남습니다.
        </p>
      </div>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="relative">
        <PullLever
          direction="down"
          label="전원 차단 레버. 아래로 끌어내린 채 붙들고 있는다. 키보드는 스페이스를 누르고 있는다."
          assist={assist}
          onEnd={() => { audioSynth.playThud(); setHolding(true); }}
          onSlip={letGo}
        />
      </motion.div>
      {/* 셀수록 방이 어두워진다. 목소리와 단추는 어둠 위에 남긴다. */}
      <div aria-hidden className="absolute inset-0 bg-black pointer-events-none transition-opacity duration-1000 ease-linear" style={{ opacity: dim * 0.94 }} />
      <p aria-live="assertive" className="relative min-h-[2em] text-lg font-bold text-center text-zinc-100 break-keep">{line}</p>
      <div className="relative flex flex-wrap gap-2 justify-center content-start min-h-22">
        {(assist || !holding) && (
          <button type="button" onClick={() => setAssist(on => !on)} className="px-4 py-2.5 text-xs font-bold rounded cursor-pointer">
            {assist ? "레버에서 손을 뗀다" : "길게 누르기 어렵다면, 손을 걸어 둔다"}
          </button>
        )}
        {!holding && (
          <button type="button" onClick={onClose} className="px-4 py-2.5 text-xs font-bold rounded cursor-pointer">내리지 않는다</button>
        )}
      </div>
    </div>
  );
}
