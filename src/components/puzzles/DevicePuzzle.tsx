import { useState } from "react";
import { Unlock } from "lucide-react";
import { ITEM_IMAGES } from "../../assets";
import { audioSynth } from "../../services/audioService";
import { DEVICE_SLOTS, ITEM_NAMES } from "../../puzzleData";

interface DevicePuzzleProps {
  inventory: string[];
  onOpenDoc?: (docId: string) => void;
  onCracked: () => void;
}

/** Q09: 칸에 새겨진 글귀를 읽고 뜻이 맞는 증거를 끼운다 */
export default function DevicePuzzle({ inventory, onOpenDoc, onCracked }: DevicePuzzleProps) {
  const [placed, setPlaced] = useState<(string | null)[]>(() => DEVICE_SLOTS.map(() => null));
  const [active, setActive] = useState(0);
  const [misses, setMisses] = useState(0);
  const [lastHits, setLastHits] = useState<number | null>(null);
  const [opened, setOpened] = useState(false);

  const items = inventory.filter(id => id in ITEM_NAMES);
  const isRight = (index: number) => placed[index] === DEVICE_SLOTS[index].answer;
  const lacksEvidence = DEVICE_SLOTS.some(slot => !inventory.includes(slot.answer));

  const insert = (id: string) => {
    if (opened) return;
    audioSynth.playClick();
    setLastHits(null);
    const next = placed.map(item => (item === id ? null : item)); // 물건은 하나뿐이라 다른 칸에서 빼 온다
    next[active] = id;
    setPlaced(next);
    const empty = next.indexOf(null);
    if (empty !== -1) setActive(empty);
  };

  const pressSlot = (index: number) => {
    if (opened) return;
    audioSynth.playClick();
    setLastHits(null);
    setActive(index);
    if (placed[index]) setPlaced(prev => prev.map((item, i) => (i === index ? null : item)));
  };

  const run = () => {
    const hits = DEVICE_SLOTS.filter((_, index) => isRight(index)).length;
    if (hits === DEVICE_SLOTS.length) {
      audioSynth.playUnlock();
      setOpened(true);
      onCracked();
      return;
    }
    audioSynth.playFailure();
    setLastHits(hits);
    setMisses(count => count + 1);
  };

  const message = (() => {
    if (opened) return "네 칸에 모두 불이 들어오고, 장치 안쪽에서 원고 뭉치가 밀려 나온다.";
    if (lastHits !== null) return `불이 ${lastHits}개 들어왔다가 꺼진다. 뜻이 맞지 않는 칸이 있다.`;
    if (lacksEvidence) return "칸마다 글귀가 새겨져 있다. 아직 찾지 못한 물건이 있는 것 같다.";
    return "칸마다 글귀가 새겨져 있다. 뜻이 맞는 물건을 끼우자.";
  })();

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      <p aria-live="polite" className="text-[13px] text-bright leading-snug text-center break-keep">{message}</p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
        {DEVICE_SLOTS.map((slot, index) => {
          const item = placed[index];
          // 여러 번 틀리면 맞은 칸의 불이 꺼지지 않는다
          const lit = opened || (misses >= 3 && lastHits !== null && isRight(index));
          return (
            <button
              key={slot.phrase}
              type="button"
              onClick={() => pressSlot(index)}
              aria-label={`${slot.phrase}: ${item ? `${ITEM_NAMES[item]} 끼움, 누르면 뺀다` : "비어 있음"}`}
              className={`h-[104px] sm:h-36 p-2 border rounded flex flex-col items-center justify-between gap-1 cursor-pointer transform-none! ${
                lit
                  ? "border-(--ph-bright)! bg-(--ph-bright)/15!"
                  : active === index && !opened
                    ? "border-(--ph-bright)! bg-void!"
                    : "border-(--ph-dark)! bg-void!"
              }`}
            >
              <span className="text-[13px] font-bold text-bright leading-snug break-keep">{slot.phrase}</span>
              {item ? (
                <>
                  {ITEM_IMAGES[item] && <img src={ITEM_IMAGES[item]} alt="" className="h-9 sm:h-14 object-contain" />}
                  <span className="text-[11px] text-mid">{ITEM_NAMES[item]}</span>
                </>
              ) : (
                <span className="text-[11px] text-mid pb-4 sm:pb-8">빈 칸</span>
              )}
            </button>
          );
        })}
      </div>

      {!opened && (
        <>
          <div>
            <p className="text-[12px] text-mid mb-2">가진 물건</p>
            <ul className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {items.map(id => (
                <li key={id} className="relative">
                  <button
                    type="button"
                    onClick={() => insert(id)}
                    disabled={placed.includes(id)}
                    className="w-full h-[68px] sm:h-20 p-1.5 border rounded flex flex-col items-center justify-between cursor-pointer disabled:opacity-30 disabled:cursor-default transform-none!"
                  >
                    {ITEM_IMAGES[id] && <img src={ITEM_IMAGES[id]} alt="" className="h-8 sm:h-10 object-contain" />}
                    <span className="text-[11px] text-bright leading-tight">{ITEM_NAMES[id]}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenDoc?.(id)}
                    aria-label={`${ITEM_NAMES[id]} 읽기`}
                    className="absolute top-0 right-0 px-1.5 py-1 text-[10px] border-transparent! bg-transparent! text-(--ph-mid)! cursor-pointer"
                  >
                    읽기
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={run}
            disabled={placed.includes(null) || lastHits !== null}
            className="self-center px-6 py-2.5 border text-xs font-black text-(--ph-bright)! flex items-center gap-2 rounded cursor-pointer disabled:opacity-40 disabled:cursor-default"
          >
            <Unlock className="w-4 h-4" /> 장치를 켠다
          </button>
        </>
      )}
    </div>
  );
}
