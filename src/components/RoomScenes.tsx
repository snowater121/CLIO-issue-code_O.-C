import { ReactNode } from "react";
import { INITIAL_LOOP_COUNT, LOOP_GRAFFITI } from "../constants";
import { GameState } from "../types";
import { ITEM_IMAGES, SCENE_IMAGES } from "../assets";
import { CueId } from "../guide";

/** 장면 좌표계는 800x480. [x, y, 너비, 높이] */
type Box = [number, number, number, number];

const place = ([x, y, w, h]: Box) => ({
  left: `${x / 8}%`,
  top: `${y / 4.8}%`,
  width: `${w / 8}%`,
  height: `${h / 4.8}%`,
});

function RoomScene({ image, children }: { image: string; children: ReactNode }) {
  return (
    <div className="absolute inset-0 bg-black font-mono animate-fade-in">
      <img src={image} alt="" draggable={false} className="absolute inset-0 w-full h-full [image-rendering:pixelated]" />
      {children}
    </div>
  );
}

/** 그림 위에 겹치는 벡터. 클릭은 받지 않는다. */
function Overlay({ children }: { children: ReactNode }) {
  return <svg viewBox="0 0 800 480" className="absolute inset-0 w-full h-full pointer-events-none">{children}</svg>;
}

interface HotspotProps {
  box: Box;
  label: string;
  note?: string;
  labelAt?: "top" | "center" | "bottom";
  alert?: boolean;
  /** 다음에 갈 곳임을 은근히 알리는 빛 */
  cue?: boolean;
  onClick: () => void;
  children?: ReactNode;
}

/** 그림 속 물건 위에 얹는 투명 버튼. 이름표도 함께 눌린다. */
function Hotspot({ box, label, note, labelAt = "bottom", alert = false, cue = false, onClick, children }: HotspotProps) {
  const position = { top: "bottom-full mb-1", center: "top-1/2 -translate-y-1/2", bottom: "top-full mt-1" }[labelAt];
  return (
    <button
      type="button"
      onClick={onClick}
      style={place(box)}
      className={`${cue ? "scene-cue " : ""}absolute p-0 cursor-pointer outline-none transform-none! shadow-none! bg-transparent! border-transparent! hover:bg-(--ph-bright)/10! hover:border-(--ph-bright)/70! focus-visible:border-(--ph-bright)!`}
    >
      {children}
      <span className={`absolute left-1/2 -translate-x-1/2 ${position} px-2 py-1 whitespace-nowrap bg-black/80 text-[11px] leading-tight font-bold border ${alert ? "text-red-400 border-red-800" : "text-bright border-dim"}`}>
        {label}
        {note && <span className="block text-[10px] font-normal text-mid">{note}</span>}
      </span>
    </button>
  );
}

interface SceneProps {
  state: GameState;
  cue: CueId;
  onInteract: (type: string) => void;
  onMove: (roomId: string) => void;
}

const isPassageOpen = (state: GameState) => state.solvedPuzzles.includes("Q02") || state.currentAct >= 4;

/** 3D 전경을 띄울 수 없는 기기에서 쓰는 연구실 전경 */
export function OverviewScene({ state, cue, blackout, onInteract, onMove }: SceneProps & { blackout: boolean }) {
  const has = (id: string) => state.inventory.includes(id);
  return (
    <RoomScene image={SCENE_IMAGES.labOverview}>
      <Overlay>
        {/* 테이프를 주운 뒤에는 옆 바닥 타일을 옮겨 와 그 자리를 덮는다 */}
        {has("TAPE-31") && (
          <svg x="138" y="398" width="94" height="52" viewBox="236 398 94 52">
            <image href={SCENE_IMAGES.labOverview} width="800" height="480" preserveAspectRatio="none" style={{ imageRendering: "pixelated" }} />
          </svg>
        )}
        {state.loopCount > INITIAL_LOOP_COUNT && (
          <text x="220" y="215" transform="rotate(-4 220 215)" fill="#c2261a" fontSize="15" textAnchor="middle" className="font-black">{LOOP_GRAFFITI}</text>
        )}
      </Overlay>
      <Hotspot box={[0, 68, 140, 340]} label={isPassageOpen(state) ? "비밀 통로" : "서재 책장"} labelAt="center" cue={cue === "shelf"} onClick={() => onMove("bookshelf")} />
      <Hotspot box={[300, 142, 246, 200]} label="비상 해치" labelAt="center" cue={cue === "door"} onClick={() => onMove("door")} />
      <Hotspot box={[582, 204, 218, 206]} label="연구실 책상" labelAt="center" cue={cue === "desk"} onClick={() => onMove("desk")} />
      {!has("TAPE-31") && <Hotspot box={[138, 400, 92, 48]} label="TAPE-31" labelAt="top" cue={cue === "tape"} onClick={() => onInteract("vhs_tape_31")} />}
      {blackout && !state.solvedPuzzles.includes("Q00") && (
        <Hotspot box={[370, 370, 60, 40]} label="비상 배터리 레버" labelAt="center" alert onClick={() => onInteract("battery_fuse")} />
      )}
    </RoomScene>
  );
}

/** 벌어진 책장 틈으로 건너편 방이 들여다보이는 문 */
function Doorway({ box, image, view }: { box: Box; image: string; view: string }) {
  const [x, y, w, h] = box;
  return (
    <>
      <svg x={x} y={y} width={w} height={h} viewBox={view} preserveAspectRatio="xMidYMid slice">
        <image href={image} width="800" height="480" preserveAspectRatio="none" style={{ imageRendering: "pixelated" }} />
      </svg>
      <rect x={x} y={y} width={w} height={h} fill="none" stroke="#1c1a0c" strokeWidth="5" />
    </>
  );
}

export function BookshelfScene({ state, cue, onInteract, onMove }: SceneProps) {
  const has = (id: string) => state.inventory.includes(id);
  const solved = (id: string) => state.solvedPuzzles.includes(id);
  const passage = isPassageOpen(state);
  const secretDoor: Box = [618, 112, 82, 290];
  const studyDoor: Box = [710, 112, 82, 290];
  return (
    <RoomScene image={SCENE_IMAGES.bookshelf}>
      <Overlay>
        {/* 일기장을 꺼낸 빈자리 */}
        {has("diary_37") && <rect x="276" y="208" width="54" height="70" fill="#0b0b04" />}
        {passage && (
          <>
            <rect x="612" y="84" width="188" height="322" fill="#020201" />
            <Doorway box={secretDoor} image={SCENE_IMAGES.secretRoom} view="36 60 110 390" />
            <Doorway box={studyDoor} image={SCENE_IMAGES.kimStudy} view="345 60 110 390" />
          </>
        )}
      </Overlay>

      {!has("diary_37") && (
        <Hotspot box={[274, 206, 58, 74]} label="잠긴 일기장" cue={cue === "diary"} onClick={() => onInteract("diary_lock")} />
      )}
      {!passage && (
        <Hotspot box={[506, 106, 90, 298]} label={solved("Q04") ? "빈 사물함" : has("Key_01") ? "사물함 (열쇠로 열기)" : "잠긴 사물함"} labelAt="center" cue={cue === "locker"} onClick={() => onInteract("cabinet_lock")} />
      )}
      {state.currentAct === 3 && solved("Q04") && !solved("Q02") && (
        <Hotspot box={[210, 108, 274, 78]} label="낡은 책 다섯 권" note="순서가 뒤섞여 있다" labelAt="center" cue={cue === "books"} onClick={() => onInteract("books_spelling")} />
      )}
      {passage && (
        <>
          <Hotspot box={secretDoor} label="극비 밀실" labelAt="top" cue={cue === "secret"} onClick={() => onMove("secret")} />
          <Hotspot box={studyDoor} label="김정웅 연구실" labelAt="center" cue={cue === "kim_study"} onClick={() => onMove("kim_study")} />
        </>
      )}
    </RoomScene>
  );
}

const CLIO_FACES = ["( ᵕ̣̣̣ ω ᵕ̣̣̣ )", "( ᵕ̣̣̣ . ᵕ̣̣̣ )", "( •̀_•́ )", "(  ◉_◉  )"];
const CLIO_COLORS = ["var(--ph-core)", "var(--ph-mid)", "var(--amber-mid)", "var(--red-signal)"];

export function DeskScene({ state, cue, onInteract, onTalk }: Omit<SceneProps, "onMove"> & { onTalk: () => void }) {
  const has = (id: string) => state.inventory.includes(id);
  const solved = (id: string) => state.solvedPuzzles.includes(id);
  const mood = Math.min(Math.max(state.phase, 1), 4) - 1;
  return (
    <RoomScene image={SCENE_IMAGES.desk}>
      <Overlay>
        <text x="389" y="198" fill={CLIO_COLORS[mood]} fontSize="36" textAnchor="middle" className="font-bold animate-pulse">{CLIO_FACES[mood]}</text>
      </Overlay>
      <Hotspot box={[242, 70, 298, 236]} label="CLIO에게 말 걸기" onClick={onTalk} />
      <Hotspot box={[588, 44, 126, 114]} label="오래된 엽서" onClick={() => onInteract("papers")} />
      <Hotspot
        box={[240, 390, 318, 72]}
        label={has("NOTE") ? "빈 서랍" : has("Key_01") ? "서랍 (열쇠로 열기)" : "잠긴 서랍"}
        labelAt="center"
        onClick={() => onInteract("drawer")}
      />

      {state.currentAct === 1 && solved("Q11") && solved("Q00") && !solved("Q01") && (
        <Hotspot box={[96, 262, 104, 104]} label="강의계획서" labelAt="top" cue={cue === "syllabus"} onClick={() => onInteract("syllabus_syllabus")}>
          <img src={ITEM_IMAGES.code_3790} alt="" className="w-full h-full object-contain [image-rendering:pixelated]" />
        </Hotspot>
      )}
      {state.currentAct === 2 && solved("Q06") && !solved("Q16") && (
        <Hotspot box={[550, 208, 226, 140]} label="대화 복원 프린터" cue={cue === "printer"} onClick={() => onInteract("clio_printer")} />
      )}
      {/* 수첩의 앞장을 읽고 나면 테이프를, 테이프를 보고 나면 강의계획서를 볼 까닭이 생긴다 */}
      {state.currentAct >= 4 && solved("OLD_PAGE") && !solved("FIRST_SIGNAL") && !solved("MY_NAME") && (
        <Hotspot box={[590, 322, 72, 62]} label="TAPE-31 틀기" cue={cue === "player"} onClick={() => onInteract("play_tape")}>
          <img src={ITEM_IMAGES["TAPE-31"]} alt="" className="w-full h-full object-contain [image-rendering:pixelated]" />
        </Hotspot>
      )}
      {state.currentAct >= 4 && (solved("FIRST_SIGNAL") || solved("MY_NAME")) && (
        <Hotspot box={[590, 322, 72, 62]} label="강의계획서" cue={cue === "syllabus"} onClick={() => onInteract("syllabus_again")}>
          <img src={ITEM_IMAGES.code_3790} alt="" className="w-full h-full object-contain [image-rendering:pixelated]" />
        </Hotspot>
      )}
      {state.currentAct === 4 && !solved("Q21") && (
        <Hotspot box={[42, 234, 190, 118]} label="천공 카드 판독기" labelAt="top" cue={cue === "reader"} onClick={() => onInteract("punchcard_decrypter")} />
      )}
    </RoomScene>
  );
}

export function ExitHatchScene({ cue, onKeypad, onLever }: { cue: CueId; onKeypad: () => void; onLever: () => void }) {
  return (
    <RoomScene image={SCENE_IMAGES.exitHatch}>
      <Hotspot box={[78, 184, 92, 156]} label="전원 차단 레버" cue={cue === "hatch"} onClick={onLever} />
      <Hotspot box={[634, 212, 72, 94]} label="키패드" cue={cue === "hatch"} onClick={onKeypad} />
    </RoomScene>
  );
}

/** 제어 장치의 빈 칸 네 개에 들어가는 증거. PuzzleModal의 Q09 슬롯과 같은 순서다. */
const CABINET_SLOTS: [string, Box][] = [
  ["diary_37", [368, 138, 68, 38]],
  ["kakao_log", [368, 185, 68, 38]],
  ["kim_log", [368, 233, 68, 38]],
  ["escape_kit", [368, 278, 68, 38]],
];

export function SecretRoomScene({ state, cue, onInteract, onMove }: SceneProps) {
  const unlocked = state.solvedPuzzles.includes("Q09");
  return (
    <RoomScene image={SCENE_IMAGES.secretRoom}>
      {unlocked && CABINET_SLOTS.map(([id, box]) => (
        <img key={id} src={ITEM_IMAGES[id]} alt="" style={place(box)} className="absolute object-contain [image-rendering:pixelated]" />
      ))}
      <Hotspot
        box={[284, 68, 238, 318]}
        label={unlocked ? "제어 장치 해제됨" : "클리오 제어 장치"}
        note={unlocked ? undefined : "빈 칸에 증거 끼우기"}
        labelAt={unlocked ? "bottom" : "center"}
        cue={cue === "device"}
        onClick={() => onInteract("vaccine_safe_terminal")}
      />
      <Hotspot box={[728, 30, 72, 380]} label="서재로" labelAt="center" cue={cue === "back"} onClick={() => onMove("bookshelf")} />
    </RoomScene>
  );
}
