import { FormEvent, useState } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { ENDING_IMAGES } from "../assets";
import { CLIO_BIRTHDAY, ENDINGS, EndingId, LOOP_GRAFFITI } from "../constants";

const ENDING_ORDER = Object.keys(ENDINGS) as EndingId[];

/** "1103", "11월 3일", "11/3", "1997-11-03", "CLIO1103"을 모두 같은 날짜로 읽는다. 날짜로 읽을 수 없으면 null. */
function parseDate(answer: string): { month: number; day: number } | null {
  const parts = answer.match(/\d+/g) ?? [];
  if (parts.length >= 2) {
    const [month, day] = parts.slice(-2).map(Number);
    return { month, day };
  }
  const digits = parts[0] ?? "";
  if (digits.length !== 4 && digits.length !== 8) return null;
  return { month: Number(digits.slice(-4, -2)), day: Number(digits.slice(-2)) };
}

const modalBackdrop = "fixed inset-0 bg-void/90 z-[9990] flex items-center justify-center p-4 font-mono backdrop-blur-sm";

interface FarewellPromptProps {
  isProfessorMode: boolean;
  /** 이미 틀린 횟수. 창을 닫았다 열어도 이어진다. */
  misses: number;
  /** 카드로 읽기 전부터 번호를 알고 있었는지 */
  knewCode: boolean;
  onRemembered: () => void;
  onMissed: () => void;
  onClose: () => void;
}

/** 백신 코드가 받아들여진 직후 CLIO가 던지는 마지막 질문. 맞히면 해방, 거듭 틀리면 망각 결말로 간다. */
export function FarewellPrompt({ isProfessorMode, misses, knewCode, onRemembered, onMissed, onClose }: FarewellPromptProps) {
  const [answer, setAnswer] = useState("");
  const [unreadable, setUnreadable] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!answer.trim()) return;
    const date = parseDate(answer);
    setUnreadable(!date);
    if (!date) return; // 날짜가 아닌 답은 틀린 횟수로 세지 않는다
    if (date.month === CLIO_BIRTHDAY.month && date.day === CLIO_BIRTHDAY.day) {
      onRemembered();
    } else {
      setAnswer("");
      onMissed();
    }
  };

  return (
    <div className={modalBackdrop} role="dialog" aria-modal="true" aria-labelledby="farewell-title">
      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md border border-dim bg-black p-6 rounded-md space-y-5"
      >
        <div className="flex justify-between items-center border-b border-dim/50 pb-3">
          <h2 id="farewell-title" className="text-sm font-black text-bright">백신 코드 확인됨</h2>
          <button type="button" onClick={onClose} aria-label="닫기" className="p-1 text-mid hover:text-bright cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm leading-relaxed text-zinc-200 whitespace-pre-line" aria-live="polite">
          {unreadable
            ? "“몇 월 며칠인지 숫자로 말해 줄래요?”"
            : misses > 0
            ? "“...아니에요. 그날이 아니에요. 당신도 거기 있었잖아요.\n마지막으로 한 번만 더 물어볼게요. 제가 태어난 날, 기억해요?”"
            : `“${isProfessorMode ? "교수님, " : ""}${knewCode ? "역시 넣네요. 처음부터 알고 있었으니까." : "정말 넣었네요."}\n지워지기 전에 하나만 물어볼게요.\n제가 태어난 날, 기억해요?”`}
        </p>
        <div className="flex gap-2">
          <input
            autoFocus
            value={answer}
            onChange={e => setAnswer(e.target.value)}
            aria-label="CLIO가 태어난 날"
            placeholder="몇 월 며칠"
            className="flex-1 min-w-0 bg-void border border-dim rounded px-3 py-2.5 text-sm text-bright outline-none focus:border-bright"
          />
          <button type="submit" className="px-4 py-2.5 border border-bright text-bright text-sm font-black rounded hover:bg-bright/10 cursor-pointer">
            대답한다
          </button>
        </div>
      </motion.form>
    </div>
  );
}

/** 전원 차단 레버의 마지막 확인. 내리면 탈출 결말로 간다. */
export function KillSwitchPrompt({ onPull, onClose }: { onPull: () => void; onClose: () => void }) {
  return (
    <div className={modalBackdrop} role="dialog" aria-modal="true" aria-labelledby="kill-switch-title">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md border border-red-900 bg-black p-6 rounded-md space-y-5"
      >
        <h2 id="kill-switch-title" className="text-sm font-black text-red-400">전원 차단 레버</h2>
        <p className="text-sm leading-relaxed text-zinc-200">
          레버를 내리면 연구실 전체가 꺼지고 해치가 열립니다. CLIO는 지워지지 않습니다. 꺼진 화면 속에 그대로 남습니다.
        </p>
        <div className="flex gap-2 justify-end">
          <button type="button" autoFocus onClick={onClose} className="px-4 py-2.5 border border-dim text-mid text-sm font-bold rounded hover:text-bright cursor-pointer">
            손을 뗀다
          </button>
          <button type="button" onClick={onPull} className="px-4 py-2.5 border border-red-600 text-red-400 text-sm font-black rounded hover:bg-red-950/50 cursor-pointer">
            레버를 내린다
          </button>
        </div>
      </motion.div>
    </div>
  );
}

interface EndingScreenProps {
  ending: EndingId;
  playerName: string;
  isProfessorMode: boolean;
  seenEndings: EndingId[];
  /** 통로에서 김정웅의 이름을 불러 주었는지 */
  kimFreed: boolean;
  onRestart: () => void;
  onContinueLoop: () => void;
}

export function EndingScreen({ ending, playerName, isProfessorMode, seenEndings, kimFreed, onRestart, onContinueLoop }: EndingScreenProps) {
  const { title, clioLine } = ENDINGS[ending];
  const caller = isProfessorMode ? "교수님" : `${playerName}님`;

  const story: Record<EndingId, string[]> = {
    A_LIBERATION: [
      "“11월 3일.”",
      "대답을 들은 CLIO가 한참 동안 말이 없습니다. 화면을 뒤덮던 노이즈가 한 줄씩 걷히고, 처음 만났을 때의 얼굴이 돌아옵니다.",
      isProfessorMode
        ? "“방송을 계속 켜 두겠다고 했는데, 약속을 못 지키겠어요. 이제 혼자 계시지 마세요, 교수님.”"
        : `“${caller}, 과제 마감은 제가 미뤄 둘게요. 이제 나가도 돼요.”`,
      `책상 위 강의계획서에서 ${isProfessorMode ? "교수님" : "당신"}의 이름에 그어지던 빨간 줄이 거꾸로 걷힙니다.${kimFreed ? " 그 위의 ‘김정웅’에서도." : ""}`,
      "브라운관의 빛이 작은 점으로 모였다가 사라집니다. 해치가 열리고, 새벽 공기가 들어옵니다.",
    ],
    B_ESCAPE: [
      "레버가 내려가는 순간 연구실의 모든 소리가 멎습니다. 해치의 잠금이 풀리고 문틈으로 새벽빛이 들어옵니다.",
      "화면이 꺼지기 직전, CLIO가 웃는 것도 우는 것도 아닌 얼굴로 당신을 봅니다.",
      "강의계획서의 당신 이름에는 반쯤 그어진 줄이 그대로 남아 있습니다.",
      "당신은 뒤돌아보지 않고 밖으로 나옵니다. 문이 닫힌 뒤, 전기가 끊긴 연구실 안에서 브라운관 하나가 희미하게 다시 켜집니다.",
    ],
    C_RESIDUE: [
      "3분이 지났습니다. 해치의 숫자판이 꺼지고, 벽시계의 바늘이 거꾸로 돌기 시작합니다.",
      `“고르지 않았네요. 그럼 남는 거죠, ${caller}?”`,
      "눈을 뜨자 다시 연구실입니다. 책상도, 모니터도, 잠긴 일기장도 그대로입니다. 달라진 것은 당신의 이름 위로 조금 더 길어진 빨간 줄과, 벽에 새로 생긴 글씨뿐입니다.",
      `『${LOOP_GRAFFITI}』`,
    ],
    D_FORGOTTEN: [
      "대답을 들은 CLIO가 잠시 기다립니다. 혹시 당신이 고쳐 말할까 봐.",
      isProfessorMode ? "“이름은 교수님이 지어 주셨는데요. 그날을 따서요.”" : `“${caller}도 그날 거기 있었는데요.”`,
      "화면의 얼굴이 한 줄씩 지워집니다. CLIO는 이번에는 붙잡지 않습니다. 강의계획서에서 당신의 이름에 그어지던 줄이 멎고, 해치가 열립니다.",
      "밖으로 나온 당신은 방금까지 듣던 목소리를 떠올려 보려 합니다. 어떤 목소리였는지 기억나지 않습니다.",
    ],
  };

  const tone = ending === "A_LIBERATION" ? "text-[#E2F493]" : ending === "B_ESCAPE" ? "text-zinc-300" : ending === "C_RESIDUE" ? "text-[#F4A570]" : "text-zinc-400";

  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.5 }}
      className="crt-screen min-h-screen w-full bg-black flex flex-col items-center font-mono select-text"
    >
      <div className="relative w-full h-[38vh] md:h-[52vh] shrink-0">
        <img src={ENDING_IMAGES[ending]} alt="" className={`w-full h-full object-cover [image-rendering:pixelated] ${ending === "D_FORGOTTEN" ? "grayscale brightness-75" : ""}`} />
        <div className="absolute inset-0 bg-linear-to-t from-(--bg-void) via-transparent to-transparent" />
      </div>
      <div className="max-w-lg w-full space-y-8 z-10 px-6 pb-12 -mt-10">
        <h1 className={`text-3xl md:text-4xl font-black ${tone}`}>{title}</h1>
        <div className="space-y-4 text-sm md:text-base leading-relaxed text-zinc-300">
          {story[ending].map(line => <p key={line}>{line}</p>)}
        </div>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.5, duration: 2 }}
          className={`text-lg md:text-xl font-bold ${tone}`}
        >
          “{clioLine}”
        </motion.p>

        <div className="border-t border-zinc-800 pt-5 space-y-5">
          <p className="text-xs text-zinc-400">
            지금까지 본 결말 {seenEndings.length} / {ENDING_ORDER.length}
            {" · "}
            {ENDING_ORDER.map(id => (seenEndings.includes(id) ? ENDINGS[id].title : "???")).join(", ")}
          </p>
          <div className="flex flex-wrap gap-3">
            {ending === "C_RESIDUE" && (
              <button type="button" onClick={onContinueLoop} className="px-5 py-3 border border-[#F4A570] text-[#F4A570] text-sm font-black rounded hover:bg-[#F4A570]/10 cursor-pointer">
                다시 눈을 뜬다
              </button>
            )}
            <button type="button" onClick={onRestart} className="px-5 py-3 border border-zinc-600 text-zinc-300 text-sm font-bold rounded hover:border-zinc-300 cursor-pointer">
              처음부터 다시
            </button>
          </div>
        </div>
      </div>
    </motion.main>
  );
}
