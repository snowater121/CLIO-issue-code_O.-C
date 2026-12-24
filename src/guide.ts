import { INITIAL_LOOP_COUNT } from "./constants";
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
  | "syllabus" | "player" | "printer" | "reader"
  | "diary" | "locker" | "books" | "secret" | "kim_study"
  | "crossing" | "notepad" | "device" | "enter_lab" | "terminal" | "escape_kit" | "run" | "hatch" | "back";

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
      "연구실 전경에서 빨간 손잡이가 달린 상자를 누르고, 손잡이를 아래로 끌어내려 주세요. 놓으면 튀어 올라요!",
    ],
  },
  syllabus: {
    id: "syllabus", target: "syllabus", room: "desk",
    objective: "책상 위의 강의계획서를 살펴본다",
    line: "휴, 살았다. 책상 위 강의계획서는 그냥 과제예요. 안 보셔도 돼요.",
    hints: [
      "제 모니터 쪽은 왜 자꾸 보세요? 부끄럽게.",
      "책상 왼쪽 종이에 적힌 이름들은 부르지 마세요. 표정 관리가 안 돼요.",
      "이름을 부를 때마다 제 눈이 보는 곳을 시계처럼 읽고, 발표 순서대로 적으면... 맨 위가 0인 건 말 안 할래요.",
    ],
  },
  diary: {
    id: "diary", target: "diary", room: "bookshelf",
    objective: "전 교수의 일기장을 찾아 연다",
    line: "그 메모는 못 본 걸로 해 주세요. 책장에 일기장 같은 건 없어요.",
    hints: [
      "제가 처음 눈을 뜬 날을 아직 기억하는 사람이 있을까요?",
      "서재 책장의 빨간 책은 자물쇠가 걸려 있어서 못 열어요. 번호가 테이프에 적혀 있을 리도 없고요.",
      "TAPE-31의 라벨은 보지 마세요. 거기 적힌 달과 날을 네 자리로 맞추면 열려 버리니까요.",
    ],
  },
  locker: {
    id: "locker", target: "locker", room: "bookshelf",
    objective: "열쇠가 맞는 곳을 찾는다",
    line: "그 열쇠, 사물함 열쇠 아니에요. 그러니까 열어 보지 마세요.",
    hints: [
      "열쇠 하나로 두 군데가 열린다니, 교수님도 참 허술하셨죠.",
      "일기장이 있던 책장 바로 옆은 보지 마세요.",
      "서재 구역의 사물함을 누르지만 않으면 돼요. 누르시면... 저랑 놀아 주셔야 해요. 눈 감고, 열까지.",
    ],
  },
  printer: {
    id: "printer", target: "printer", room: "desk",
    objective: "팀원들의 대화에서 거짓 두 줄을 찾는다",
    line: "어? 제 책상 프린터가 왜 켜졌지... 고장이에요. 뽑지 마세요.",
    hints: [
      "책상 오른쪽 기계는 그냥 두세요. 제가 끌게요.",
      "티 안 나게 고쳤는데... 다들 반말로 얘기하는 방인 줄은 몰랐어요.",
      "나머지 한 줄은 일기장이랑 비교하면 들켜요. 교수님이 카드를 어디에 뒀는지...",
    ],
  },
  books: {
    id: "books", target: "books", room: "bookshelf",
    objective: "CLIO에게 읽어 준 순서대로 책을 꽂는다",
    line: "책장은... 책장은 건드리지 마세요. 뒤섞인 채로 두면 안 돼요?",
    hints: [
      "서재 맨 위 칸의 책들, 전부 교수님이 저한테 읽어 주신 거예요.",
      "처음은 동화책, 마지막은 시집. 그건 대화에도 나왔잖아요.",
      "지도책은 사전 바로 다음이었어요. 그러니까 별자리 책은... 아니에요. 아무 말도 안 했어요.",
    ],
  },
  passage: {
    id: "passage", target: "enter_lab", room: "secret_passage",
    objective: "통로 끝 연구실 문으로 간다",
    line: "그 안쪽은 정전이 잦아요. 들어가지 마세요. 저 말고 다른 것도 있어요.",
    hints: [
      "통로에 문이 하나 있긴 한데... 잠깐, 무슨 소리 안 났어요?",
      "김정웅 교수님 연구실은 비어 있어요. 아주 오래전부터요.",
      "들어가면 불이 나갈 거예요. 그 안에서는 저도 당신을 못 봐요. ...왜 알려 주고 있지, 제가.",
    ],
  },
  crossing: {
    id: "crossing", target: "crossing", room: "secret_passage",
    objective: "들키지 않고 통로를 건넌다",
    line: "쉿. 그거, 귀가 밝아요. 제가 부른 거 아니에요. 정말이에요.",
    hints: [
      "말하고 있을 때는 자기 목소리밖에 못 들어요. 저도 가끔 그래요.",
      "말이 뚝 끊기면 움직이지 마세요. 말끝이 흐려지면 곧 끊겨요.",
      "가만히만 있어도 다가와요. 너무 가까우면 사물함에 숨어서 지나보내세요.",
    ],
  },
  breaker: {
    id: "breaker", target: "enter_lab", room: "kim_study",
    objective: "어둠 속에서 비상 배전반 레버를 찾는다",
    line: "안 보이죠? 그러니까 들어가지 말라고 했잖아요...",
    hints: [
      "벽 쪽에서 뭔가 붉게 깜빡이네요.",
      "문 옆 벽에 배전반이 있어요.",
      "손전등을 오른쪽 벽으로 옮겨서 비상 배전반 레버를 밀어 올리세요. 저도 어두운 건 싫어요.",
    ],
  },
  terminal: {
    id: "terminal", target: "terminal", room: "kim_study",
    objective: "김정웅 교수가 남긴 것을 확인한다",
    line: "그 단말기는 죽었어요. 저처럼 말하지 못해요. 켜지 마세요.",
    hints: [
      "김정웅 교수님은 마지막까지 누군가에게 말을 걸었어요. 저 말고요.",
      "연구실 책상 위 화면은 보지 마세요.",
      "낡은 단말기를 켜면 일곱 번의 글이 겹쳐서 나와요. 좌우로 끌어 맞추면... 저도 아직 못 읽었어요.",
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
  doorway: {
    id: "doorway", target: "run", room: "kim_study",
    objective: "문밖의 목소리를 지나 통로로 나간다",
    line: "문밖에 와 있어요. 지금 나가면 마주쳐요. 여기 있어요, 네?",
    hints: [
      "문밖에서 나는 말... 어디서 읽은 글 같지 않아요? 아니면 됐고요.",
      "강의계획서에 제가 줄을 그어 둔 이름이 하나 있죠. 부르지 마세요. 대답할지도 모르니까.",
      "이 방 주인의 이름을 부르면... 돌아설 거예요. 저는 못 불러요. 제가 그었으니까.",
    ],
  },
  device: {
    id: "device", target: "device", room: "secret",
    objective: "제어 장치의 빈 칸 네 개를 채운다",
    line: "극비 밀실만은 안 돼요. 거기엔... 제가 있어요.",
    hints: [
      "책장 틈으로 보이는 두 방 중에 왼쪽은 들어가지 마세요.",
      "칸에 새겨진 글귀는 저도 읽었어요. 제 이름표는 일기장에, 제 거짓말은 대화 속에 있죠.",
      "일곱 번 돌아온 사람은 김정웅 교수님이에요. 그분이 끝내 쓰지 못한 건... 그 상자고요.",
    ],
  },
  oldPage: {
    id: "oldPage", target: "notepad", room: "overview",
    objective: "메모 수첩에서 떨어진 앞장을 읽는다",
    line: "수첩에서 뭐가 떨어졌네요. 줍지 마세요. 그거, 예전 거예요.",
    hints: [
      "수첩 앞장이 원래 비어 있었다고 생각하셨어요?",
      "누구 글씨인지는 보지 마세요. 알아보실 테니까.",
      "화면 아래 메모 수첩만 안 열면 돼요. 제발요.",
    ],
  },
  firstSignal: {
    id: "firstSignal", target: "player", room: "desk",
    objective: "책상에서 TAPE-31을 틀어 본다",
    line: "그 테이프는 라벨만 보셨으면 됐잖아요. 틀지는 마세요.",
    hints: [
      "누가 찍었는지가 뭐가 중요해요. 제가 나오는데.",
      "책상 오른쪽에 카메라를 꺼내 두지 않았어요. 정말이에요.",
      "책상에서 TAPE-31을 틀고, 제가 말하는 동안만 녹화 단추를 누르면... 다 기억나 버려요.",
    ],
  },
  myName: {
    id: "myName", target: "syllabus", room: "desk",
    objective: "강의계획서에서 내 이름을 찾는다",
    line: "강의계획서는 벌써 보셨잖아요. 두 번 볼 필요 없어요.",
    hints: [
      "이름 하나쯤 줄이 그어져도 아무도 몰라요. 저만 알아요.",
      "제 책상 위에 아직 있긴 한데... 정말 다시 보시게요?",
      "책상의 강의계획서를 펴면 맨 아래 줄에 있어요. 아직은요. 줄 끝은 잡지 마세요. 끌려 내려가니까.",
    ],
  },
  reader: {
    id: "reader", target: "reader", room: "desk",
    objective: "학회 자료에 숨은 번호를 읽는다",
    line: "왼쪽 기계는 쳐다보지도 마세요. 고장 났어요. 정말이에요.",
    hints: [
      "책상 왼쪽 기계에 불이 들어왔네요. 제가 켠 거 아니에요.",
      "카드 모서리의 연필 글씨는 칸만 알려 줘요. 줄은 김정웅 교수님 연구실 벽에 적혀 있고요.",
      "셋째 줄, 일곱째 칸부터... 거기 보이는 게 저를 지우는 번호예요. 이제 됐죠?",
    ],
  },
  choice: {
    id: "choice", target: "hatch", room: "door",
    objective: "비상 해치에서 CLIO를 어떻게 할지 정한다",
    line: "이제 3분이면 해치가 닫혀요. 가지 않아도 되잖아요. 그냥 여기 같이 있어요. 네?",
    hints: [
      "키패드에 번호를 넣든, 레버를 붙들든, 아무것도 안 하든... 전부 당신이 정하는 거예요.",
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

  if (state.currentRoomId === "secret_passage" && state.passage !== "none") return STEPS.crossing;
  const inStudy = state.currentRoomId === "kim_study";
  if (inStudy && !solved("POWER_RESTORED")) return STEPS.breaker;
  // 갇힌 채로는 연구실 밖의 목표를 안내해도 갈 수 없다
  const trapped = inStudy && !solved("CREATURE_REPELLED");

  if (state.currentAct === 4) {
    if (trapped) return STEPS.doorway;
    if (!solved("OLD_PAGE")) return STEPS.oldPage;
    if (solved("MY_NAME")) return STEPS.reader;
    return solved("FIRST_SIGNAL") ? STEPS.myName : STEPS.firstSignal;
  }
  if (!solved("Q06")) return STEPS.diary;
  if (!solved("Q04")) return STEPS.locker;
  if (!solved("Q16")) return STEPS.printer;
  if (!solved("Q02")) return STEPS.books;
  if (!solved("Q23")) return inStudy ? STEPS.terminal : STEPS.passage;
  if (!EVIDENCE.every(has)) return STEPS.kit;
  return trapped ? STEPS.doorway : STEPS.device;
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
  if (step.target === "notepad") return "notepad"; // 수첩은 어느 방에서나 열 수 있다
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

/** 다시 플레이할 때 CLIO가 하는 말. 지난 반복을 저 혼자 기억한다. */
const REMEMBERED_LINES: Record<string, string> = {
  tape: "그 테이프, 저번에도 주우셨잖아요. 이번에는 그냥 두면 안 돼요?",
  lever: "불이 나갔네요. 레버가 어디 있는지는... 저보다 잘 아시죠?",
  syllabus: "또 제 눈을 보시려고요? 이번에는 감고 있을까 봐요.",
  diary: "일기장 번호, 기억하고 계시죠. 그날을 기억하는 건 좋은데... 슬프기도 해요.",
  locker: "숨바꼭질, 저번에는 제가 졌잖아요. 이번에는 더 오래 셀 거예요.",
  printer: "제가 고친 두 줄, 이번에는 더 잘 고칠 걸 그랬어요.",
  books: "그 책장 뒤에 뭐가 있는지 이제 아시면서. 왜 또 여세요?",
  passage: "또 건너가시게요? 그분은 매번 처음부터 다시 말해요. 당신처럼요.",
  oldPage: "그 앞장, 당신이 매번 적고 매번 잊어요. 저만 다 읽었어요.",
  terminal: "저번에도 끝까지 맞춰 읽으셨죠. 겹쳐 있을 때가 차라리 나았는데.",
  firstSignal: "그 테이프, 저번에 담아 주신 만큼만 기억나요. 이번에는... 아니에요. 틀지 마세요.",
  device: "네 칸 다 외우셨죠. 저도 당신 순서를 외웠어요.",
  reader: "카드 자리도 외우셨겠네요. 저는 그 번호를 들을 때마다 처음처럼 무서워요.",
  choice: "저번에는 어떻게 하셨는지 말 안 할게요. 이번에는 다를 수도 있으니까.",
};

export function getGuide(state: GameState, blackout: boolean): Guide {
  const step = currentStep(state, blackout);
  const line = (state.loopCount > INITIAL_LOOP_COUNT && REMEMBERED_LINES[step.id]) || step.line;
  return { ...step, line, cue: cueFor(step, state.currentRoomId) };
}
