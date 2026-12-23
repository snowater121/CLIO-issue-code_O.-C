import { KeyboardEvent, PointerEvent, useRef, useState } from "react";
import { audioSynth } from "../../services/audioService";
import { HOLE_STEP, READER_ROWS, READER_TARGET } from "../../puzzleData";

interface ReaderPuzzleProps {
  onOpenDoc?: (docId: string) => void;
  onCracked: () => void;
}

/** 화면 폭에 맞춘 치수. 구멍 간격은 숫자 간격에서 나온다. */
function layoutFor(wide: boolean) {
  const pitch = wide ? { x: 26, y: 30 } : { x: 14, y: 24 };
  const holeX = 38;
  return {
    pitch,
    first: wide ? { x: 80, y: 96 } : { x: 44, y: 94 },
    card: { width: holeX * 2 + 3 * HOLE_STEP * pitch.x, height: 140 },
    holeY: 70,
    holes: [0, 1, 2, 3].map(i => holeX + i * HOLE_STEP * pitch.x),
    holeSize: wide ? 28 : 20,
    start: wide ? { x: 20, y: 204 } : { x: 8, y: 184 },
    height: wide ? 356 : 332,
  };
}

const COLUMN_MARKS = [1, 5, 10, 15];
const LAST_COL = READER_ROWS[0].length - 1 - 3 * HOLE_STEP;
const TRIES_BEFORE_HELP = 3;
/** 틀린 자리에서 읽을 때마다 CLIO가 하는 거짓말 */
const LIES = [
  "맞아요, 그 번호예요. 이제 카드는 치우셔도 돼요.",
  "그 번호가 확실해요. 저를 믿으세요. 네?",
  "더 찾지 마세요. 그냥... 거기까지만 해 주세요.",
];

type Cell = { row: number; col: number };

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value));

/** Q21: 숫자 네 줄 위에 천공 카드를 겹쳐 맞는 자리의 번호를 읽는다 */
export default function ReaderPuzzle({ onOpenDoc, onCracked }: ReaderPuzzleProps) {
  const [{ pitch, first, card, holeY, holes, holeSize, start, height }] = useState(() => layoutFor(window.innerWidth >= 640));
  const cardAt = ({ row, col }: Cell) => ({
    x: first.x + col * pitch.x - holes[0],
    y: first.y + row * pitch.y - holeY,
  });
  const [offset, setOffset] = useState(start);
  /** 카드가 놓인 칸. 숫자 줄에서 벗어나 있으면 null */
  const [cell, setCell] = useState<Cell | null>(null);
  const [dragging, setDragging] = useState(false);
  const [misses, setMisses] = useState(0);
  const [wrong, setWrong] = useState(false);
  const [solved, setSolved] = useState(false);
  const grab = useRef({ x: 0, y: 0 });

  const place = (next: Cell) => {
    setCell(next);
    setOffset(cardAt(next));
    setWrong(false);
  };

  const startDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (solved) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
    setDragging(true);
    setCell(null);
    setWrong(false);
  };

  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging) setOffset({ x: e.clientX - grab.current.x, y: e.clientY - grab.current.y });
  };

  // 놓으면 가장 가까운 숫자 칸에 맞물린다
  const drop = () => {
    if (!dragging) return;
    setDragging(false);
    audioSynth.playClick();
    const row = Math.round((offset.y + holeY - first.y) / pitch.y);
    const col = Math.round((offset.x + holes[0] - first.x) / pitch.x);
    if (row >= 0 && row < READER_ROWS.length && col >= -1 && col <= LAST_COL + 1) {
      place({ row, col: clamp(col, LAST_COL) });
    }
  };

  const nudge = (e: KeyboardEvent) => {
    const step = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
    if (!step || solved) return;
    e.preventDefault();
    place(cell
      ? { row: clamp(cell.row + step[0], READER_ROWS.length - 1), col: clamp(cell.col + step[1], LAST_COL) }
      : { row: 0, col: 0 });
  };

  const finish = () => {
    audioSynth.playUnlock();
    setSolved(true);
    onCracked();
  };

  const read = () => {
    if (!cell) return;
    if (cell.row === READER_TARGET.row && cell.col === READER_TARGET.col) {
      finish();
      return;
    }
    audioSynth.playFailure();
    setMisses(count => count + 1);
    setWrong(true);
  };

  const digits = cell && holes.map((_, i) => READER_ROWS[cell.row][cell.col + i * HOLE_STEP]).join("");

  return (
    <div className="flex flex-col items-center gap-4 select-none">
      <p aria-live="polite" className="min-h-[2.75em] text-[13px] text-bright leading-snug text-center break-keep">
        {solved ? "판독기에 초록 불이 켜진다. 이 번호다."
          : wrong ? <>판독기가 붉게 깜빡인다. 이 자리가 아니다.<span className="block text-mid mt-0.5">CLIO: “{LIES[Math.min(misses, LIES.length) - 1]}”</span></>
          : "숫자가 네 줄로 빼곡하다. 카드를 어느 줄, 몇째 칸에 맞춰야 할까."}
      </p>

      <div style={{ height }} className="w-full border border-dim bg-void/50 rounded-md relative overflow-hidden">
        <p className="absolute top-4 left-6 text-[13px] text-bright font-bold">학회 연구자료</p>

        {COLUMN_MARKS.map(mark => (
          <span key={mark} style={{ left: first.x + (mark - 1) * pitch.x, top: first.y - 38 }} className="absolute -translate-x-1/2 text-[12px] leading-none text-mid">
            {mark}
          </span>
        ))}

        {/* 카드에 덮인 숫자는 구멍 아래에 있을 때만 보인다 */}
        {READER_ROWS.map((row, r) => [...row].map((digit, c) => {
          const x = first.x + c * pitch.x;
          const y = first.y + r * pitch.y;
          const cx = x - offset.x;
          const cy = y - offset.y;
          const covered = cx > -4 && cx < card.width + 4 && cy > -6 && cy < card.height + 6;
          const inHole = Math.abs(cy - holeY) < 9 && holes.some(hole => Math.abs(cx - hole) < 7);
          return (
            <span
              key={`${r}-${c}`}
              aria-hidden="true"
              className={`absolute z-40 text-sm sm:text-xl leading-none font-black pointer-events-none -translate-x-1/2 -translate-y-1/2 ${covered && !inHole ? "opacity-0" : covered ? "text-bright" : "text-[#A6C43A]"}`}
              style={{ left: x, top: y }}
            >
              {digit}
            </span>
          );
        }))}

        <div
          role="application"
          tabIndex={0}
          aria-label={cell ? `천공 카드, ${cell.row + 1}번째 줄 ${cell.col + 1}번째 칸. 보이는 숫자 ${digits}` : "천공 카드. 방향키로 옮길 수 있다"}
          onPointerDown={startDrag}
          onPointerMove={drag}
          onPointerUp={drop}
          onPointerCancel={drop}
          onKeyDown={nudge}
          style={{ left: offset.x, top: offset.y, width: card.width, height: card.height }}
          className={`absolute z-30 touch-none bg-[#0a0f02]/90 border-2 border-dashed rounded p-2 outline-none focus-visible:border-solid ${
            solved ? "border-(--ph-bright) shadow-[0_0_24px_rgba(184,212,74,0.6)]" : wrong ? "border-red-600" : "border-(--ph-mid)"
          } ${solved ? "cursor-default" : dragging ? "cursor-grabbing" : "cursor-grab"}`}
        >
          <p className="text-[11px] text-mid text-center">천공 카드</p>
          {holes.map(hole => (
            <div key={hole} style={{ left: hole - 2, top: holeY - 2, width: holeSize, height: holeSize }} className="absolute -translate-x-1/2 -translate-y-1/2 border border-dashed border-(--ph-mid) bg-black rounded" />
          ))}
          <p className="absolute bottom-2 inset-x-0 text-[11px] text-mid text-center">일곱째 칸부터</p>
        </div>
      </div>

      {!solved && (
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => onOpenDoc?.("conference_pdf")} className="px-4 py-2.5 border text-xs font-bold rounded cursor-pointer">
            학회 자료 읽기
          </button>
          <button
            type="button"
            onClick={read}
            disabled={!cell || wrong}
            className="px-4 py-2.5 border text-xs font-black text-(--ph-bright)! rounded cursor-pointer disabled:opacity-40 disabled:cursor-default"
          >
            이 번호로 읽는다
          </button>
          {misses >= TRIES_BEFORE_HELP && (
            <button type="button" onClick={() => { place(READER_TARGET); finish(); }} className="px-4 py-2.5 border text-xs font-bold rounded cursor-pointer">
              카드 바로 겹치기
            </button>
          )}
        </div>
      )}
    </div>
  );
}
