import { useState, MouseEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { GameState } from "../types";
import { QUESTS, getQuestStatus } from "../constants";
import { AlertCircle, Eye, EyeOff } from "lucide-react";

interface QuestPanelProps {
  state: GameState;
  currentRoomId: string;
  blackoutTriggered?: boolean;
}

// Custom tactical objectives that guide the user on *what* to do conceptually
// without giving away the exact solution strings directly.
const TACTICAL_OBJECTIVES: Record<string, string> = {
  Q11: "연구실 바닥에 떨어진 테이프를 챙긴다.",
  Q00: "정전된 연구실에서 비상 배터리 레버를 찾는다.",
  Q01: "강의계획서의 눈동자가 가리키는 네 자리 번호를 읽어 낸다.",
  Q06: "서재에서 자물쇠가 달린 일기장을 찾아 연다.",
  Q04: "일기장에서 나온 열쇠가 맞는 곳을 찾는다.",
  Q16: "팀원들이 나눈 대화 기록을 인쇄한다.",
  Q02: "뒤섞인 책을 바로잡아 책장 뒤를 연다.",
  Q23: "지하 통로를 지나 김정웅 교수의 연구실을 조사한다.",
  Q09: "증거 네 개를 모아 극비 밀실의 제어 장치를 푼다.",
  Q21: "학회 연구자료와 천공 카드를 겹쳐 숨은 번호를 읽는다.",
  Q29: "3분 안에 비상 해치에서 CLIO를 어떻게 할지 정한다."
};

export default function QuestPanel({ state, currentRoomId, blackoutTriggered }: QuestPanelProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({});

  const toggleExpand = (questId: string) => {
    setExpanded(prev => ({
      ...prev,
      [questId]: !prev[questId]
    }));
  };

  const toggleRevealHint = (questId: string, e: MouseEvent) => {
    e.stopPropagation();
    setRevealedHints(prev => ({
      ...prev,
      [questId]: !prev[questId]
    }));
  };

  // Calculate stats
  let solvedCount = 0;
  let activeCount = 0;
  let lockedCount = 0;

  QUESTS.forEach(quest => {
    const status = getQuestStatus(quest.id, state, blackoutTriggered);
    if (quest.id === "Q00" && status === 'locked') {
      return; // Skip hidden sudden quest
    }
    if (status === 'solved') solvedCount++;
    else if (status === 'active') activeCount++;
    else if (status === 'locked') lockedCount++;
  });

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-card border border-dim rounded-md shadow-lg p-5">
      {/* Title */}
      <div className="text-sm text-bright font-black mb-4 flex items-center gap-2 border-b border-dim pb-2.5 uppercase tracking-widest">
        <AlertCircle className="w-4 h-4 text-bright" /> Security_Override_Ops.log
      </div>

      {/* Quest list */}
      <div className="flex-1 overflow-y-auto space-y-3.5 pr-2 custom-scrollbar">
        {QUESTS.map((quest, idx) => {
          const status = getQuestStatus(quest.id, state, blackoutTriggered);
          
          // Completely hide Q00 if it is locked (not yet triggered)
          if (quest.id === "Q00" && status === 'locked') {
            return null;
          }

          const isExpanded = !!expanded[quest.id];
          const isCurrentRoom = quest.room === currentRoomId;
          const isHintRevealed = !!revealedHints[quest.id];

          // Determine styles based on state
          let dotColorClass = "text-stone-500";
          let dotAnimClass = "";
          let itemStyle = {};
          let stateText = "";
          let titlePrefix = "";
          let displayTitle = quest.title;

          if (status === 'locked') {
            dotColorClass = "text-stone-700";
            itemStyle = { opacity: 0.35 };
            stateText = "LOCKED";
            displayTitle = `[제 ${idx + 1} 프로토콜: 대기 상태]`;
          } else if (status === 'active') {
            dotColorClass = "text-bright"; // green/bright dot
            dotAnimClass = "animate-pulse-dot inline-block";
            itemStyle = { opacity: 1 };
            stateText = isCurrentRoom ? "여기" : "";
          } else if (status === 'solved') {
            dotColorClass = "text-dim"; // dark dot
            itemStyle = { opacity: 0.60 };
            titlePrefix = "✓ ";
          }

          const handleCardClick = () => {
            if (status !== 'locked') {
              toggleExpand(quest.id);
            }
          };

          return (
            <div
              key={quest.id}
              onClick={handleCardClick}
              style={itemStyle}
              className={`p-3 border border-dim/50 rounded bg-void/40 transition-all font-mono select-none ${
                status !== 'locked' ? 'cursor-pointer hover:border-dim hover:bg-void/70' : 'cursor-not-allowed'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`text-base leading-none ${dotColorClass} ${dotAnimClass}`}>●</span>
                  <span className="text-[13px] md:text-[13.5px] font-bold text-bright tracking-wider">
                    {titlePrefix}{displayTitle}
                  </span>
                </div>
                {stateText && (
                  <span className="text-[11.5px] md:text-xs text-bright font-black tracking-widest animate-pulse">
                    {stateText}
                  </span>
                )}
              </div>

              {/* Collapsible Details */}
              <AnimatePresence initial={false}>
                {status !== 'locked' && isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2.5 pt-2 border-t border-dim/20 text-[12.5px] text-mid leading-relaxed whitespace-pre-wrap flex flex-col gap-3">
                      {status === 'solved' ? (
                        <div className="text-mid font-semibold">
                          {quest.solvedHint}
                        </div>
                      ) : (
                        <div className="flex flex-col gap-2.5">
                          {/* Rich concept objective */}
                          <p className="text-[12.5px] text-mid/95 font-bold leading-relaxed border-l-2 border-bright/30 pl-2.5">
                            {TACTICAL_OBJECTIVES[quest.id] || "탐색 목표: 주변의 힌트를 바탕으로 단서를 해독하세요."}
                          </p>

                          {/* Reveal detailed hint block */}
                          <div className="border border-dim/30 bg-void/60 p-2 rounded flex flex-col gap-2">
                            <button
                              type="button"
                              onClick={(e) => toggleRevealHint(quest.id, e)}
                              className="w-full flex items-center justify-between text-[10px] font-black tracking-widest uppercase hover:text-bright transition-colors cursor-pointer text-mid px-1 py-0.5"
                            >
                              <span className="flex items-center gap-1">
                                {isHintRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                {isHintRevealed ? "도움말 접기 [CLOSE]" : "상세 도움말 읽기 [REVEAL]"}
                              </span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-dim/20 text-mid border border-dim/30 hover:border-bright">
                                {isHintRevealed ? "HIDE" : "REVEAL"}
                              </span>
                            </button>
                            
                            {isHintRevealed && (
                              <p className="text-[11px] text-[#A6C43A] leading-relaxed select-text font-medium pt-1.5 border-t border-dim/25 whitespace-pre-wrap">
                                {quest.hint}
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Statistics */}
      <div className="mt-4 pt-3 border-t border-dim flex items-center justify-between text-xs font-bold tracking-wider select-none font-mono">
        <span className="uppercase text-dim">Task_Stats:</span>
        <div className="flex gap-4">
          <span style={{ color: "var(--ph-mid)" }}>
            SOLVED: {solvedCount}
          </span>
          <span style={{ color: "var(--ph-dark)" }}>
            ACTIVE: {activeCount}
          </span>
          <span style={{ color: "var(--ph-dark)" }}>
            LOCKED: {lockedCount}
          </span>
        </div>
      </div>
    </div>
  );
}
