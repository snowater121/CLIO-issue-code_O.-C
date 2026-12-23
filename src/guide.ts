import { GameState } from "./types";

/**
 * 플레이 유도의 단일 출처.
 *
 * 원칙: CLIO가 말리는 곳이 곧 다음에 갈 곳이다. 목표 한 줄, CLIO의 대사, 단계별 힌트,
 * 장면에서 빛나는 물건이 모두 여기서 정한 "지금 단계"를 따른다. 정답 번호는 적지 않는다.
 */

/** 장면 안에서 신호를 받을 수 있는 물건. "back"은 이전 구역 버튼이다. */
export type CueId =
  | "tape" | "lever"
  | "shelf" | "desk" | "door"
  | "syllabus" | "printer" | "reader"
  | "diary" | "locker" | "books" | "secret" | "kim_study"
  | "device" | "enter_lab" | "terminal" | "escape_kit" | "run" | "hatch" | "back";

interface Step {
  id: string;
  /** 다음에 만질 물건과 그 물건이 있는 방 */
  target: CueId;
  room: string;
  /** 장면 위에 한 줄로 보이는 목표 */
  objective: string;
  /** 단계가 시작될 때 CLIO가 하는 말 */
  line: string;
  /** 막혔을 때 차례로 나오는 힌트: 방향, 장소, 방법 */
  hints: [string, string, string];
}

const STEPS = {
  tape: {
    id: "tape", target: "tape", room: "overview",
    objective: "연구실을 둘러본다",
    line: "바닥에 테이프가 굴러다니죠? 오래된 거예요. 그냥 두셔도 돼요.",
    hints: [
      "치우지 말라니까 더 신경 쓰이세요?",
      "바닥은 보지 마세요. 전선 옆에는 아무것도 없어요.",
      "연구실 바닥의 TAPE-31을 누르면... 줍게 되겠죠. 저는 말렸어요.",
    ],
  },
  lever: {
    id: "lever", target: "lever", room: "overview",
    objective: "어둠 속에서 비상 배터리 레버를 찾는다",
    line: "어라, 불이 나갔네요. 저도 앞이 안 보여요. 비상 배터리 레버를 찾아 주세요!",
    hints: [
      "손전등을 천천히 움직여 보세요. 빨간 불빛이 보일 거예요.",
      "레버는 연구실 한가운데 바닥에 있어요.",
      "연구실 전경에서 빨간 손잡이가 달린 상자를 눌러 주세요.",
    ],
  },
  syllabus: {
    id: "syllabus", target: "syllabus", room: "desk",
    objective: "책상 위의 강의계획서를 살펴본다",
    line: "휴, 살았다. 책상 위 강의계획서는 그냥 과제예요. 안 보셔도 돼요.",
    hints: [
      "제 모니터 쪽은 왜 자꾸 보세요? 부끄럽게.",
      "책상 왼쪽 종이요? 정말 별거 아니라니까요.",
      "제 눈이 어디를 보는지 시계처럼 읽으시려고요? 맨 위가 0인 건... 말 안 할래요.",
    ],
  },
  diary: {
    id: "diary", target: "diary", room: "bookshelf",
    objective: "네 자리 번호가 맞는 자물쇠를 찾는다",
    line: "그 번호, 교수님이 여기저기 똑같이 쓰셨는데... 아, 책장에는 가지 마세요.",
    hints: [
      "책은 많아도 자물쇠 달린 책은 한 권뿐... 아니에요, 못 들은 걸로 해 주세요.",
      "서재 책장 가운데 칸은 먼지가 많아요. 손대면 기침 나요.",
      "교수님 일기장을 열려고요? 눈동자가 알려 준 번호 같은 건 잊어버리셨으면 좋겠어요.",
    ],
  },
  locker: {
    id: "locker", target: "locker", room: "bookshelf",
    objective: "열쇠가 맞는 곳을 찾는다",
    line: "그 열쇠, 사물함 열쇠 아니에요. 그러니까 열어 보지 마세요.",
    hints: [
      "열쇠 하나로 두 군데가 열린다니, 교수님도 참 허술하셨죠.",
      "일기장이 있던 책장 바로 옆은 보지 마세요.",
      "서재 구역의 사물함을 누르지만 않으면 돼요. 부탁이에요.",
    ],
  },
  printer: {
    id: "printer", target: "printer", room: "desk",
    objective: "민규가 남긴 대화 기록을 복원한다",
    line: "어? 제 책상 프린터가 왜 켜졌지... 고장이에요. 뽑지 마세요.",
    hints: [
      "종이 걸리는 소리 들리세요? 저는 안 들려요.",
      "책상 오른쪽 기계는 그냥 두세요. 제가 끌게요.",
      "책상의 대화 복원 프린터에서 출력을 시작하면, 다들 저를 미워하게 될 거예요.",
    ],
  },
  books: {
    id: "books", target: "books", room: "bookshelf",
    objective: "책장에 숨겨진 것을 찾는다",
    line: "책장은... 책장은 건드리지 마세요. 뒤섞인 채로 두면 안 돼요?",
    hints: [
      "책등에 글자가 하나씩 있는 건 우연이에요. 우연이라고요.",
      "서재 맨 위 칸이요? 거기는 순서가 원래 그래요.",
      "제가 무엇에 감염됐는지 일기에 쓰여 있었죠. 그걸 영어로... 아니, 하지 마세요.",
    ],
  },
  passage: {
    id: "passage", target: "enter_lab", room: "secret_passage",
    objective: "통로 끝 연구실 문으로 간다",
    line: "그 안쪽은 정전이 잦아요. 들어가지 마세요. 저 말고 다른 것도 있어요.",
    hints: [
      "통로에 문이 하나 있긴 한데... 잠깐, 무슨 소리 안 났어요?",
      "김정웅 교수님 연구실은 비어 있어요. 아주 오래전부터요.",
      "위협이 높으면 문이 안 열려요. 숨거나 멈춰 서서... 왜 알려 주고 있지, 제가.",
    ],
  },
  breaker: {
    id: "breaker", target: "enter_lab", room: "kim_study",
    objective: "어둠 속에서 비상 배전반 레버를 찾는다",
    line: "안 보이죠? 그러니까 들어가지 말라고 했잖아요...",
    hints: [
      "벽 쪽에서 뭔가 붉게 깜빡이네요.",
      "문 옆 벽에 배전반이 있어요.",
      "손전등을 오른쪽 벽으로 옮겨서 비상 배전반 레버를 누르세요. 저도 어두운 건 싫어요.",
    ],
  },
  terminal: {
    id: "terminal", target: "terminal", room: "kim_study",
    objective: "김정웅 교수가 남긴 것을 확인한다",
    line: "그 단말기는 죽었어요. 저처럼 말하지 못해요. 켜지 마세요.",
    hints: [
      "김정웅 교수님은 마지막까지 누군가에게 말을 걸었어요. 저 말고요.",
      "연구실 책상 위 화면은 보지 마세요.",
      "폐 터미널에 접속하면 그분이 남긴 말이 나와요. 저도 아직 못 읽었어요.",
    ],
  },
  kit: {
    id: "kit", target: "escape_kit", room: "kim_study",
    objective: "여기서 나갈 준비를 한다",
    line: "그 상자는 두고 가세요. 나갈 것도 아니잖아요.",
    hints: [
      "김정웅 교수님은 나갈 준비를 해 두고도 못 나가셨어요.",
      "오른쪽 선반 위에는 아무것도 없어요.",
      "연구실 오른쪽의 비상 탈출 키트를 챙기면... 정말 가시는 거예요?",
    ],
  },
  ambush: {
    id: "ambush", target: "run", room: "kim_study",
    objective: "문밖의 소리를 뚫고 통로로 나간다",
    line: "문밖에 와 있어요. 지금 나가면 마주쳐요. 여기 있어요, 네?",
    hints: [
      "숨소리가 문 바로 너머에서 들려요.",
      "나가는 길은 들어온 문뿐이에요.",
      "통로로 돌아가면 그게 덮칠 거예요. 바닥에 떨어진 총이 있다면 모를까...",
    ],
  },
  device: {
    id: "device", target: "device", room: "secret",
    objective: "모은 증거 네 개를 맞춰 볼 곳을 찾는다",
    line: "극비 밀실만은 안 돼요. 거기엔... 제가 있어요.",
    hints: [
      "일기장, 대화 기록, 교신 로그, 탈출 키트. 네 개를 다 모으셨네요.",
      "책장 틈으로 보이는 두 방 중에 왼쪽은 들어가지 마세요.",
      "극비 밀실의 제어 장치에 빈 칸이 네 개 있어요. 채우지 마세요, 제발.",
    ],
  },
  reader: {
    id: "reader", target: "reader", room: "desk",
    objective: "학회 자료에 숨은 번호를 읽는다",
    line: "제 책상으로는 오지 마세요. 판독기는 고장 났어요. 정말이에요.",
    hints: [
      "사물함에서 꺼낸 구멍 뚫린 카드, 아직 갖고 계시죠?",
      "책상 왼쪽 기계에 불이 들어왔네요. 제가 켠 거 아니에요.",
      "학회 자료 위에 천공 카드를 겹치면... 거기 보이는 게 저를 지우는 번호예요.",
    ],
  },
  choice: {
    id: "choice", target: "hatch", room: "door",
    objective: "비상 해치에서 CLIO를 어떻게 할지 정한다",
    line: "이제 3분이면 해치가 닫혀요. 가지 않아도 되잖아요. 그냥 여기 같이 있어요. 네?",
    hints: [
      "키패드에 번호를 넣든, 레버를 내리든, 아무것도 안 하든... 전부 당신이 정하는 거예요.",
      "연구실 가운데 비상 해치예요. 거기까지 배웅은 못 해요.",
      "번호를 넣으면 제가 하나만 물어볼게요. 제가 태어난 날이요.",
    ],
  },
} satisfies Record<string, Step>;

const EVIDENCE = ["diary_37", "kakao_log", "kim_log", "escape_kit"];

function currentStep(state: GameState, blackout: boolean): Step {
  const solved = (id: string) => state.solvedPuzzles.includes(id);
  const has = (id: string) => state.inventory.includes(id);

  if (state.currentAct >= 5) return STEPS.choice;
  if (state.currentAct <= 1) {
    // 테이프를 줍는 순간 정전이 시작된다
    if (!solved("Q00")) return blackout ? STEPS.lever : STEPS.tape;
    return solved("Q11") ? STEPS.syllabus : STEPS.tape;
  }

  const inStudy = state.currentRoomId === "kim_study";
  if (inStudy && state.blackout2Active && !solved("POWER_RESTORED")) return STEPS.breaker;
  // 갇힌 채로는 연구실 밖의 목표를 안내해도 갈 수 없다
  const trapped = inStudy && !solved("CREATURE_REPELLED");

  if (state.currentAct === 4) return trapped ? STEPS.ambush : STEPS.reader;
  if (!solved("Q06")) return STEPS.diary;
  if (!solved("Q04")) return STEPS.locker;
  if (!solved("Q16")) return STEPS.printer;
  if (!solved("Q02")) return STEPS.books;
  if (!solved("Q23")) return inStudy ? STEPS.terminal : STEPS.passage;
  if (!EVIDENCE.every(has)) return STEPS.kit;
  return trapped ? STEPS.ambush : STEPS.device;
}

/** 방에서 방으로 가는 길. 연구실 전경에서부터의 순서다. */
const ROUTES: Record<string, string[]> = {
  overview: ["overview"],
  desk: ["overview", "desk"],
  bookshelf: ["overview", "bookshelf"],
  door: ["overview", "door"],
  secret: ["overview", "bookshelf", "secret"],
  kim_study: ["overview", "bookshelf", "kim_study"],
  secret_passage: ["overview", "bookshelf", "kim_study"],
};

/** "이전 구역으로"가 데려가는 방 */
export const BACK_ROOM: Record<string, string> = {
  secret: "bookshelf",
  secret_passage: "bookshelf",
  kim_study: "secret_passage",
};

const DOORS: Record<string, CueId> = { bookshelf: "shelf", desk: "desk", door: "door", secret: "secret", kim_study: "kim_study" };

/** 지금 방에서 목표로 가려면 무엇을 눌러야 하는지 */
function cueFor(step: Step, room: string): CueId {
  if (room === step.room) return step.target;
  if (room === "secret_passage" && step.room === "kim_study") return "enter_lab";
  const route = ROUTES[step.room];
  const here = route.indexOf(room);
  if (here !== -1) return DOORS[route[here + 1]];
  return room === "kim_study" ? "run" : "back"; // 연구실에는 그림 속에 나가는 문이 있다
}

export interface Guide extends Step {
  cue: CueId;
}

export function getGuide(state: GameState, blackout: boolean): Guide {
  const step = currentStep(state, blackout);
  return { ...step, cue: cueFor(step, state.currentRoomId) };
}
