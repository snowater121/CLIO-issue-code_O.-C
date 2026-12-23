import { useEffect, useRef, useState } from "react";
import { Printer } from "lucide-react";
import { audioSynth } from "../../services/audioService";
import { chatTranscript } from "../../puzzleData";

interface PrinterPuzzleProps {
  userName: string | null;
  onOpenDoc?: (docId: string) => void;
  onCracked: () => void;
  onTake: () => void;
}

const PRINT_INTERVAL = 450;

/** Q16: 인쇄된 대화에서 CLIO가 고쳐 쓴 줄을 모두 고르면 원문이 돌아온다 */
export default function PrinterPuzzle({ userName, onOpenDoc, onCracked, onTake }: PrinterPuzzleProps) {
  const lines = chatTranscript(userName);
  const forgedCount = lines.filter(line => line.original).length;
  const [step, setStep] = useState<"idle" | "printing" | "reading" | "restored">("idle");
  const [printed, setPrinted] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [misses, setMisses] = useState(0);
  const [lastHits, setLastHits] = useState<number | null>(null);
  const paperRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (step !== "printing") return;
    if (printed >= lines.length) {
      setStep("reading");
      return;
    }
    const timer = setTimeout(() => {
      audioSynth.playTypewriter();
      setPrinted(count => count + 1);
    }, PRINT_INTERVAL);
    return () => clearTimeout(timer);
  }, [step, printed]);

  useEffect(() => {
    if (step === "printing" && paperRef.current) paperRef.current.scrollTop = paperRef.current.scrollHeight;
  }, [step, printed]);

  const togglePick = (index: number) => {
    audioSynth.playClick();
    setLastHits(null);
    setPicked(prev => {
      if (prev.includes(index)) return prev.filter(i => i !== index);
      return prev.length < forgedCount ? [...prev, index] : prev;
    });
  };

  const restore = () => {
    const hits = picked.filter(index => lines[index].original).length;
    if (hits === forgedCount) {
      audioSynth.playUnlock();
      setStep("restored");
      paperRef.current?.scrollTo({ top: 0 });
      onCracked();
      return;
    }
    audioSynth.playFailure();
    setLastHits(hits);
    setMisses(count => count + 1);
  };

  const message = (() => {
    if (step === "idle") return "지워진 PC통신 대화가 프린터에 남아 있다.";
    if (step === "printing") return "인쇄하는 중...";
    if (step === "restored") return "고쳐 쓴 글자 밑에서 원래 글자가 떠오른다.";
    if (lastHits === null) return `종이 끝에 작은 글씨가 있다. ‘세 줄은 CLIO가 고쳤음.’ 다른 단서와 어긋나는 줄을 찾자.`;
    const help = misses >= 4 ? " 한 줄은 말투가, 두 줄은 일기장과 어긋난다." : misses >= 2 ? " CLIO는 누구에게나 존댓말을 쓴다." : "";
    return `고른 줄 가운데 ${lastHits}줄만 고쳐 쓴 흔적이 있다.${help}`;
  })();

  return (
    <div className="flex flex-col gap-4 min-h-0">
      <p aria-live="polite" className="min-h-[2.75em] text-[13px] text-bright leading-snug text-center break-keep">{message}</p>

      {step !== "idle" && (
        <ol ref={paperRef} className={`border border-dim bg-void/50 rounded-md p-2 overflow-y-auto space-y-1 ${step === "restored" ? "max-h-[60vh]" : "h-[46vh] max-h-[430px]"}`}>
          {lines.slice(0, printed).map((line, index) => {
            const isPicked = picked.includes(index);
            const restored = step === "restored" && line.original;
            return (
              <li key={line.time}>
                <button
                  type="button"
                  disabled={step !== "reading"}
                  aria-pressed={isPicked}
                  onClick={() => togglePick(index)}
                  className={`w-full text-left px-2.5 py-2 rounded border text-[13px] leading-snug break-keep transform-none! shadow-none! ${
                    restored
                      ? "border-(--ph-bright)! bg-(--ph-bright)/10! text-(--ph-bright)!"
                      : isPicked
                        ? "border-red-500! bg-red-950/40! text-red-300!"
                        : "border-transparent! bg-transparent! text-(--ph-mid)!"
                  } ${step === "reading" ? "cursor-pointer hover:border-(--ph-dim)!" : "cursor-default"}`}
                >
                  <span className="font-bold mr-2">{line.time} {line.who}</span>
                  {restored ? (
                    <>
                      <s className="opacity-50">{line.text}</s>
                      <span className="block mt-1 font-bold">{line.original}</span>
                    </>
                  ) : line.text}
                </button>
              </li>
            );
          })}
        </ol>
      )}

      <div className="flex flex-wrap justify-center gap-2">
        {step === "idle" && (
          <button
            type="button"
            onClick={() => { audioSynth.playClick(); setStep("printing"); }}
            className="px-6 py-2.5 border text-xs font-black text-(--ph-bright)! flex items-center gap-2 rounded cursor-pointer"
          >
            <Printer className="w-4 h-4" /> 인쇄 시작
          </button>
        )}
        {step === "reading" && (
          <>
            <button type="button" onClick={() => onOpenDoc?.("diary_37")} className="px-4 py-2.5 border text-xs font-bold rounded cursor-pointer">
              일기장 펴 보기
            </button>
            <button
              type="button"
              onClick={restore}
              disabled={picked.length < forgedCount || lastHits !== null}
              className="px-4 py-2.5 border text-xs font-black text-(--ph-bright)! rounded cursor-pointer disabled:opacity-40 disabled:cursor-default"
            >
              원래 글자로 되돌리기 ({picked.length}/{forgedCount})
            </button>
          </>
        )}
        {step === "restored" && (
          <button type="button" onClick={onTake} className="px-6 py-2.5 border text-xs font-black text-(--ph-bright)! rounded cursor-pointer">
            복원한 대화를 챙긴다
          </button>
        )}
      </div>
    </div>
  );
}
