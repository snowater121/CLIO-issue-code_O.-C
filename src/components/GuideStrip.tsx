import { HelpCircle } from "lucide-react";
import { Guide } from "../guide";

interface GuideStripProps {
  guide: Guide;
  /** 지금까지 나온 힌트 수(0~3). 0이면 단계가 시작될 때의 대사를 보여준다. */
  hintLevel: number;
  onHint: () => void;
}

/** 장면 바로 위에 놓는 현재 목표 한 줄과 CLIO의 말 */
export default function GuideStrip({ guide, hintLevel, onHint }: GuideStripProps) {
  const line = hintLevel > 0 ? guide.hints[hintLevel - 1] : guide.line;
  return (
    <div className="mt-2 flex items-start justify-between gap-3 font-mono">
      <div className="min-w-0 space-y-1.5">
        <p className="text-[13px] md:text-sm font-bold text-bright leading-snug">{guide.objective}</p>
        {/* 두 줄짜리 대사로 바뀌어도 장면이 밀리지 않게 높이를 잡아 둔다 */}
        <p aria-live="polite" className="min-h-[2.75em] md:min-h-[1.4em] text-[12px] md:text-[13px] leading-snug text-[color-mix(in_srgb,var(--ph-bright)_78%,black)]!">
          <span key={`${guide.id}-${hintLevel}`} className="guide-line">
            <span className="text-bright font-bold mr-2">CLIO</span>
            {line}
          </span>
        </p>
      </div>
      <button
        type="button"
        onClick={onHint}
        disabled={hintLevel >= guide.hints.length}
        className="shrink-0 px-2.5 py-1.5 rounded text-[11px] font-bold text-(--ph-bright)! flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-default"
      >
        <HelpCircle className="w-3.5 h-3.5" /> 힌트 {hintLevel}/{guide.hints.length}
      </button>
    </div>
  );
}
