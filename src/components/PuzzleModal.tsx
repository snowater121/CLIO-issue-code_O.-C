import { useState, useEffect, useRef } from "react";
import { motion } from "motion/react";
import { Lock, Key, CheckCircle } from "lucide-react";
import { audioSynth } from "../services/audioService";
import { castNames, DIARY_CODE, TERMINAL_CODE } from "../constants";
import PrinterPuzzle from "./puzzles/PrinterPuzzle";
import BookshelfPuzzle from "./puzzles/BookshelfPuzzle";
import DevicePuzzle from "./puzzles/DevicePuzzle";
import ReaderPuzzle from "./puzzles/ReaderPuzzle";

interface PuzzleModalProps {
  puzzle: {
    id: string;
    label: string;
  };
  onClose: () => void;
  onSolve: (reward?: string | string[]) => void;
  onOpenDoc?: (docId: string) => void;
  /** 단서를 하나도 보지 않고 답을 넣었을 때 */
  onKnewAnswer?: () => void;
  inventory?: string[];
  userName?: string | null;
}

export default function PuzzleModal({ puzzle, onClose, onSolve, onOpenDoc, onKnewAnswer, inventory = [], userName = null }: PuzzleModalProps) {
  const [solved, setSolved] = useState(false);
  
  const containerRef = useRef<HTMLDivElement>(null);

  // Q01: 이름을 부르면 CLIO의 눈이 잠깐 한 곳을 본다. 읽은 숫자를 발표 순서대로 적는다.
  const [q01Slots, setQ01Slots] = useState<string[]>(() => Array(4).fill(""));
  const [activeStep, setActiveStep] = useState<number>(0);
  const [called, setCalled] = useState<string | null>(null);
  const [glancing, setGlancing] = useState(false);
  const [q01Wrong, setQ01Wrong] = useState(false);
  const glanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (glanceTimer.current) clearTimeout(glanceTimer.current); }, []);

  // Q06: 다이얼 자물쇠
  const [q06Val, setQ06Val] = useState(["0", "0", "0", "0"]);
  const [showDiaryBook, setShowDiaryBook] = useState(false);
  const [diaryPage, setDiaryPage] = useState(0);

  /** 풀었지만 아직 넘기지 않은 보상. 창을 먼저 닫아도 챙긴 것으로 친다. */
  const [pendingReward, setPendingReward] = useState<string | null>(null);
  const rewardTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (rewardTimer.current) clearTimeout(rewardTimer.current); }, []);

  /** delay를 주면 잠시 뒤 저절로 넘어간다 */
  const crack = (reward: string, delay?: number) => {
    setSolved(true);
    setPendingReward(reward);
    if (delay) rewardTimer.current = setTimeout(() => onSolve(reward), delay);
  };

  const { su, minkyu } = castNames(userName);

  // 부르는 순서는 일부러 섞었다. 적는 순서는 강의계획서의 발표 순서(전준현, 김수, 김민규, 김정웅)다.
  const ROLL_CALL = [
    { name: minkyu, hour: 9, line: `${minkyu} 씨요? 지금도 제 옆에서 기록만 적고 있어요. 그만 적으면 좋겠는데.` },
    { name: "김정웅", hour: 0, line: "김정웅... 그런 분은 없어요. 명단이 잘못된 거예요." },
    { name: "전준현", hour: 3, line: "교수님은 잠깐 나가셨어요. 곧 오실 거예요. 곧이요." },
    { name: su, hour: 7, line: `${su} 씨요? 겁이 많아서 먼저 가 버렸어요. 당신은 안 그럴 거죠?` },
  ];
  const calledPerson = ROLL_CALL.find(person => person.name === called);
  const gaze = ((calledPerson?.hour ?? 0) * Math.PI) / 6;
  const pupil = glancing ? { x: Math.sin(gaze) * 26, y: -Math.cos(gaze) * 26 } : { x: 0, y: 0 };

  const callName = (name: string) => {
    audioSynth.playClick();
    setCalled(name);
    setGlancing(true);
    if (glanceTimer.current) clearTimeout(glanceTimer.current);
    glanceTimer.current = setTimeout(() => setGlancing(false), 1800);
  };

  // 1. Q01 Syllabus slots-and-pool placing logic
  const handleQ01Place = (frag: string) => {
    audioSynth.playClick();
    // 틀린 뒤에 새 숫자를 고르면 첫 칸부터 다시 채운다
    const step = q01Wrong ? 0 : activeStep;
    const nextSlots = q01Wrong ? Array(4).fill("") : [...q01Slots];
    nextSlots[step] = frag;
    setQ01Slots(nextSlots);
    setQ01Wrong(false);

    // Auto advance activeStep or find next empty slot
    let nextEmptyIdx = nextSlots.indexOf("", step);
    if (nextEmptyIdx === -1) {
      nextEmptyIdx = nextSlots.indexOf("");
    }
    if (nextEmptyIdx !== -1) {
      setActiveStep(nextEmptyIdx);
    }

    if (nextSlots.every(Boolean)) {
      if (nextSlots.join("") === TERMINAL_CODE) {
        setSolved(true);
        if (!called) onKnewAnswer?.();
        setTimeout(() => {
          onSolve("code_3790");
        }, 1200);
      } else {
        audioSynth.playFailure();
        setQ01Wrong(true);
      }
    }
  };

  const handleQ01Reset = () => {
    audioSynth.playClick();
    setQ01Slots(Array(4).fill(""));
    setActiveStep(0);
    setQ01Wrong(false);
  };

  const handleQ01SlotClick = (index: number) => {
    audioSynth.playClick();
    setQ01Wrong(false);
    setActiveStep(index);
    if (q01Slots[index]) {
      const nextSlots = [...q01Slots];
      nextSlots[index] = "";
      setQ01Slots(nextSlots);
    }
  };

  // 2. Q06 Dial code solver
  const changeDigit = (idx: number, delta: number) => {
    audioSynth.playClick();
    const nextVal = [...q06Val];
    let digit = parseInt(nextVal[idx], 10);
    digit = (digit + delta + 10) % 10;
    nextVal[idx] = digit.toString();
    setQ06Val(nextVal);

    if (nextVal.join("") === DIARY_CODE) {
      setShowDiaryBook(true);
    }
  };

  const takeDiaryReward = () => {
    audioSynth.playUnlock();
    setSolved(true);
    onSolve(["Key_01", "diary_37"]);
  };

  const handleClose = () => {
    if (puzzle.id === "Q06" && showDiaryBook) takeDiaryReward();
    else if (pendingReward) onSolve(pendingReward);
    else onClose();
  };

  return (
    <div 
      style={{ 
        background: "rgba(2,3,1,0.95)", 
        backdropFilter: "blur(4px)",
        WebkitBackdropFilter: "blur(4px)"
      }}
      className="fixed inset-0 z-[9995] flex items-center justify-center p-4 font-mono select-none"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        style={{ 
          background: "var(--bg-card)", 
          borderColor: solved ? "var(--ph-bright)" : "var(--ph-dim)"
        }}
        className={`w-full ${puzzle.id === "Q09" ? "max-w-[820px]" : "max-w-[640px]"} max-h-[94vh] border rounded-md shadow-2xl p-4 sm:p-6 relative flex flex-col gap-4 sm:gap-6 overflow-y-auto`}
        ref={containerRef}
      >
        {/* Header */}
        <div className="flex justify-between items-center border-b border-dim/35 pb-3">
          <div className="flex items-center gap-2">
            <Lock className={`w-5 h-5 ${solved ? 'text-bright animate-bounce' : 'text-mid'}`} />
            <span className="text-sm font-black text-bright uppercase tracking-widest">
              {puzzle.label}
            </span>
          </div>
          <button 
            onClick={handleClose}
            className="text-mid bg-void border border-dim px-2 py-1 text-[10px] hover:text-bright hover:border-bright transition-all cursor-pointer rounded-sm"
          >
            닫기
          </button>
        </div>

        {/* Puzzle Sub-Content Router */}

        {/* ==================== Q01: 강의계획서 날짜 암호 ==================== */}
        {puzzle.id === "Q01" && (
          <div className="space-y-5 flex flex-col items-center">
            <div className="bg-void/40 border border-dim/30 rounded p-3.5 w-full flex flex-col items-center gap-3">
              <svg viewBox="0 0 280 124" className="w-full max-w-xs" role="img" aria-label="CLIO의 두 눈. 둘레에 시계 눈금이 있다.">
                {[80, 200].map(cx => (
                  <g key={cx}>
                    <circle cx={cx} cy="62" r="40" fill="var(--bg-void)" stroke="var(--ph-mid)" strokeWidth="1.5" />
                    {Array.from({ length: 12 }, (_, hour) => (
                      <line key={hour} x1={cx} y1="8" x2={cx} y2={hour % 3 ? 12 : 17} stroke="var(--ph-mid)" strokeWidth={hour % 3 ? 1 : 2.5} transform={`rotate(${hour * 30} ${cx} 62)`} />
                    ))}
                    <circle cx={cx} cy="62" r="11" fill="var(--ph-bright)" style={{ transform: `translate(${pupil.x}px, ${pupil.y}px)` }} className="motion-safe:transition-transform motion-safe:duration-100" />
                  </g>
                ))}
              </svg>

              <p aria-live="polite" className="min-h-[2.75em] text-[13px] leading-snug text-bright text-center">
                {calledPerson ? calledPerson.line : "강의계획서요? 출석은 안 부르셔도 돼요. 다들 나왔거든요."}
                {glancing && calledPerson && <span className="sr-only"> CLIO의 눈이 {calledPerson.hour || 12}시 방향을 본다.</span>}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full">
                {ROLL_CALL.map(({ name }) => (
                  <button key={name} type="button" onClick={() => callName(name)} className="py-2 px-2 text-[13px] font-bold rounded cursor-pointer">
                    {name}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-[13px] text-mid leading-relaxed text-center">
              강의계획서 여백에 전 교수의 글씨가 있다.<br/>
              &ldquo;이름을 부르면 그 애의 눈이 먼저 대답한다. 발표 순서대로, 시계 보듯이. 자정은 0.&rdquo;
            </p>

            {/* Target Slots */}
            <div className="flex gap-3 justify-center items-center py-2">
              {q01Slots.map((s, i) => (
                <button
                  key={i}
                  onClick={() => handleQ01SlotClick(i)}
                  className={`w-14 h-16 border rounded bg-void/50 flex flex-col items-center justify-center relative cursor-pointer group transition-all ${
                    s ? "border-[var(--ph-bright)] shadow-[0_0_8px_rgba(184,212,74,0.15)]" : "border-dim/40 border-dashed"
                  }`}
                >
                  <span className="text-[9px] text-dim absolute top-1 left-1.5 font-sans">{i + 1}</span>
                  <span className={`text-2xl font-black ${s ? "text-bright" : "text-dim/30"}`}>{s || "?"}</span>
                  {s && (
                    <span className="opacity-0 group-hover:opacity-100 absolute bottom-1 text-[8px] text-red-400 font-bold tracking-tight bg-black/80 px-1 py-0.5 rounded transition-opacity">
                      지우기
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Source Pool */}
            <div className="space-y-4 text-center w-full">
              <span aria-live="polite" className={`text-[12px] font-bold block ${q01Wrong ? "text-red-400" : "text-mid"}`}>{q01Wrong ? "단말기가 열리지 않는다. 순서나 방향을 다시 확인하자." : "책상 단말기의 번호 네 자리"}</span>
              <div className="grid grid-cols-5 gap-2 w-fit mx-auto">
                {["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"].map((f, i) => (
                  <button
                    key={i}
                    onClick={() => handleQ01Place(f)}
                    className={`w-10 h-10 border text-md font-bold rounded flex items-center justify-center transition-all cursor-pointer transform hover:-translate-y-0.5 ${
                      q01Slots[activeStep] === f
                        ? "bg-bright text-void border-[#B8D44A] shadow-[0_0_8px_rgba(184,212,74,0.35)] font-black text-xs"
                        : "border-dim/60 bg-card text-mid hover:text-bright hover:border-[var(--ph-bright)] hover:shadow-[0_0_10px_rgba(184,212,74,0.15)]"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="w-full flex items-center justify-center gap-3 mt-2.5">
              <button 
                onClick={handleQ01Reset}
                className="text-[11px] font-black tracking-widest text-[#B8D44A]/80 bg-void border border-dim px-3 py-2 hover:border-[#B8D44A] hover:text-bright transition-all rounded cursor-pointer"
              >
                모두 지우기
              </button>
              <button 
                onClick={() => onOpenDoc && onOpenDoc("syllabus_1997")}
                className="text-[11px] font-black tracking-widest text-[#B8D44A] bg-void border border-dim px-4 py-2 hover:border-[#B8D44A] hover:bg-card transition-all rounded cursor-pointer"
              >
                강의계획서 펼쳐 보기
              </button>
            </div>
          </div>
        )}

        {/* ==================== Q06: 전 교수 일기장 해제 ==================== */}
        {puzzle.id === "Q06" && (
          <div className="space-y-4 flex flex-col items-center">
            {!showDiaryBook ? (
              <>
                <p className="text-xs text-mid text-center max-w-md leading-relaxed uppercase">
                  네 자리 다이얼 자물쇠가 걸려 있다. 전 교수의 메모에 단서가 있었다.
                </p>

                {/* Dial numbers */}
                <div className="flex gap-4 p-4 bg-void/40 border border-dim/20 rounded">
                  {q06Val.map((v, i) => (
                    <div key={i} className="flex flex-col items-center gap-1.5 font-sans">
                      <button 
                        onClick={() => changeDigit(i, 1)}
                        className="p-1 text-dim hover:text-bright"
                      >
                        ▲
                      </button>
                      <div className="w-12 h-14 bg-zinc-950 border border-dim flex items-center justify-center text-3xl font-bold font-mono text-bright py-1.5 px-3 rounded shadow">
                        {v}
                      </div>
                      <button 
                        onClick={() => changeDigit(i, -1)}
                        className="p-1 text-dim hover:text-bright"
                      >
                        ▼
                      </button>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => onOpenDoc?.("code_3790")} className="text-[12px] font-bold px-4 py-2 rounded cursor-pointer">
                  모은 단서 보기
                </button>
              </>
            ) : (
              /* Diary flipping booklet visualization */
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full border border-[#B8D44A]/50 bg-neutral-900 rounded p-5 relative overflow-y-auto max-h-[300px] flex flex-col gap-4 font-normal"
              >
                <div className="flex justify-between items-center border-b border-zinc-700 pb-2">
                  <span className="text-xs text-[#B8D44A] font-extrabold uppercase">전 교수의 일기장</span>
                  <span className="text-[10px] text-zinc-500 font-bold">37쪽</span>
                </div>

                <div className="text-xs leading-relaxed text-zinc-200 indent-2 space-y-3 font-mono">
                  <p>
                    번호를 맞춘 사람이라면 그 애의 생일을 기억하는 사람이겠지. 그렇다면 부탁하네.
                  </p>
                  <p className="text-[#B8D44A] font-bold select-text">
                    CLIO가 바이러스에 감염됐다. 고치려 해도 그 애는 자기를 지우는 줄 알고 나를 가두었어. 내가 돌아오지 못하면 사물함을 열게. 열쇠는 이 표지 안쪽에 있네. 전준현.
                  </p>
                </div>

                <div className="flex border-t border-zinc-800 pt-3 justify-between items-center">
                  <div className="text-xs text-zinc-300 flex items-center gap-1">
                    <span>표지 안쪽에 작은 열쇠가 있다.</span>
                  </div>
                  <button
                    onClick={takeDiaryReward}
                    className="flex items-center gap-2 px-4 py-2 text-xs font-black text-bright bg-void border border-[#B8D44A] hover:bg-[#B8D44A]/10 transition-all rounded shadow"
                  >
                    <Key className="w-4 h-4 animate-bounce" /> 열쇠와 일기장 챙기기
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        )}

        {puzzle.id === "Q16" && (
          <PrinterPuzzle userName={userName} onOpenDoc={onOpenDoc} onCracked={() => crack("kakao_log")} onTake={() => onSolve("kakao_log")} />
        )}
        {puzzle.id === "Q02" && <BookshelfPuzzle onOpenDoc={onOpenDoc} onCracked={() => crack("secret_unlocked", 2200)} />}
        {puzzle.id === "Q09" && <DevicePuzzle inventory={inventory} onOpenDoc={onOpenDoc} onCracked={() => crack("conference_pdf", 2200)} />}
        {puzzle.id === "Q21" && <ReaderPuzzle onOpenDoc={onOpenDoc} onCracked={() => crack("vaccine_code_1997", 2200)} />}

        {solved && (
          <div className="pt-3 border-t border-dim/20 text-xs text-bright font-black flex items-center justify-center gap-1.5">
            <CheckCircle className="w-4 h-4" /> 풀렸다.
          </div>
        )}
      </motion.div>
    </div>
  );
}
