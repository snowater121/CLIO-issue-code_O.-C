import { CSSProperties, useState } from "react";
import { audioSynth } from "../../services/audioService";
import { BOOK_ORDER } from "../../puzzleData";

interface BookshelfPuzzleProps {
  onOpenDoc?: (docId: string) => void;
  onCracked: () => void;
}

const SPINE_COLORS: Record<string, string> = {
  동화책: "#6b2a24",
  별자리: "#22335a",
  사전: "#4d4220",
  지도책: "#24482f",
  시집: "#4a2a55",
};

/** 처음부터 두 권 넘게 제자리에 있지 않도록 섞는다 */
function shuffledBooks() {
  for (;;) {
    const books = [...BOOK_ORDER].sort(() => Math.random() - 0.5);
    if (books.filter((book, i) => book === BOOK_ORDER[i]).length <= 1) return books;
  }
}

/** Q02: 교수가 CLIO에게 읽어 준 순서대로 책 다섯 권을 꽂는다 */
export default function BookshelfPuzzle({ onOpenDoc, onCracked }: BookshelfPuzzleProps) {
  const [books, setBooks] = useState(shuffledBooks);
  const [selected, setSelected] = useState<number | null>(null);
  const opened = books.every((book, i) => book === BOOK_ORDER[i]);

  const pick = (index: number) => {
    if (opened) return;
    audioSynth.playClick();
    if (selected === null || selected === index) {
      setSelected(selected === index ? null : index);
      return;
    }
    const next = [...books];
    [next[selected], next[index]] = [next[index], next[selected]];
    setBooks(next);
    setSelected(null);
    if (next.every((book, i) => book === BOOK_ORDER[i])) {
      audioSynth.playUnlock();
      onCracked();
    }
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <p aria-live="polite" className="text-[13px] text-bright leading-relaxed text-center break-keep">
        {opened ? "책장이 양옆으로 갈라지고, 그 뒤로 통로가 보인다." : "손때 묻은 책 다섯 권. 누군가 순서를 흩어 놓았다."}
        {!opened && <span className="block text-[12px] text-mid mt-1">책을 두 권 누르면 자리가 바뀝니다. 왼쪽이 첫 번째입니다.</span>}
      </p>

      <div className="w-full max-w-sm bg-void/60 border border-dim rounded-lg overflow-hidden px-3 pt-8">
        <div className="flex gap-2 justify-center items-end">
          {books.map((book, index) => (
            <button
              key={book}
              type="button"
              onClick={() => pick(index)}
              aria-pressed={selected === index}
              aria-label={`${index + 1}번째 자리, ${book}`}
              style={{ "--spine": SPINE_COLORS[book] } as CSSProperties}
              className={`w-12 h-36 border rounded-t-sm flex items-center justify-center cursor-pointer bg-(--spine)! shadow-none! transition-transform ${
                selected === index ? "-translate-y-4! border-(--ph-bright)! text-(--ph-bright)!" : "transform-none! border-black/60! text-zinc-200!"
              }`}
            >
              <span className="flex flex-col items-center text-base font-bold leading-[1.35]">
                {[...book].map((letter, i) => <span key={i}>{letter}</span>)}
              </span>
            </button>
          ))}
        </div>
        <div className="h-5 -mx-3 bg-gradient-to-t from-[#2a1a0c] to-[#452b14] border-t-2 border-[#1a1007]" />
      </div>

      {!opened && (
        <button type="button" onClick={() => onOpenDoc?.("kakao_log")} className="px-4 py-2 border text-xs font-bold rounded cursor-pointer">
          복원한 대화 보기
        </button>
      )}
    </div>
  );
}
