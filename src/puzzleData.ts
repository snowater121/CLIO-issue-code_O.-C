import { castNames, EndingId, INITIAL_LOOP_COUNT, PROFESSOR_NAMES, VACCINE_CODE } from "./constants";

// ── 프린터: CLIO가 고쳐 쓴 대화 ─────────────────────────────

export interface ChatLine {
  time: string;
  who: string;
  /** 인쇄되어 나온 글. 원문이 따로 있으면 CLIO가 고쳐 쓴 것이다. */
  text: string;
  original?: string;
}

/**
 * 12월 12일 저녁의 대화. 프린터 퍼즐과 증거 보관함의 문서가 함께 쓴다.
 * 고친 두 줄은 저마다 다른 이유로 들통난다.
 * - 18:05 셋은 서로 반말을 쓰는데 이 줄만 존댓말이다.
 * - 18:16 일기장에는 천공 카드를 사물함에 넣어 두었다고 적혀 있다.
 */
export function chatTranscript(userName: string | null | undefined): ChatLine[] {
  const { player, su, minkyu } = castNames(userName);
  return [
    { time: "18:02", who: minkyu, text: `이틀 전에 CLIO 백업이 지워졌어. 그런데 ${player} 팀장 계정으로 지운 걸로 나와.` },
    { time: "18:04", who: player, text: "나 아니야. 그 시간엔 계단에 있었어." },
    { time: "18:05", who: su, text: "거짓말이에요. 팀장님이 지우신 거잖아요. 저는 이제 아무도 못 믿겠어요.", original: "알아. CLIO가 네 이름으로 들어온 거야. 우리끼리 싸우지 말자." },
    { time: "18:07", who: minkyu, text: "책장 뒤에 통로가 있대. 교수님이 CLIO한테 읽어 준 순서대로 책을 꽂으면 열린대." },
    { time: "18:08", who: su, text: "맨 처음은 동화책이었어. 별자리 책은 지도책보다 먼저였고." },
    { time: "18:10", who: minkyu, text: "지도책은 사전 바로 다음이야. 사전을 덮자마자 지도를 펴 달라고 졸랐거든." },
    { time: "18:12", who: player, text: "마지막은 시집이었지. CLIO가 울었던 날." },
    { time: "18:14", who: su, text: "그럼 이제 어떻게 해? 천공 카드는?" },
    { time: "18:16", who: minkyu, text: "그 카드는 교수님이 버렸어. 찾아도 소용없으니까 각자 알아서 나가.", original: "카드 찾고, CLIO한테 인사하고, 셋이 같이 나가자. 말없이 가면 그 애가 무서워할 거야." },
    { time: "18:18", who: su, text: "...알았어. 나 먼저 갈게." },
  ];
}

// ── 이름과 반복: 내가 여덟 번째라는 사실 ─────────────────────

/** 강의계획서에 "녹화"로 올라 있는 사람. 교수로 들어왔다면 전준현이다. */
export function recorderName(userName: string | null | undefined) {
  const { player } = castNames(userName);
  return PROFESSOR_NAMES.includes(player) ? "전준현" : player;
}

const LOOP_NOTES: Record<EndingId, string> = {
  A_LIBERATION: "번호를 넣었다. 그 애가 태어난 날도 맞혔다. 그런데 눈을 뜨니 또 여기다.",
  B_ESCAPE: "레버를 내리고 나갔다. 나갔다고 생각했다.",
  C_RESIDUE: "아무것도 고르지 못했다. 3분은 너무 짧다.",
  D_FORGOTTEN: "그 애가 태어난 날을 물었는데 대답하지 못했다. 나도 거기 있었으면서.",
};

/**
 * 메모 수첩에 눌어붙어 있던 앞장. 앞선 반복의 내가 적었다.
 * 김정웅이 첫 번째부터 일곱 번째까지, 나는 여덟 번째부터다.
 */
export function oldPage(userName: string | null | undefined, loopCount: number, seenEndings: EndingId[]): string[] {
  const { player, su, minkyu } = castNames(userName);
  const professor = PROFESSOR_NAMES.includes(player);
  return [
    "12월 12일 저녁. 또 이 연구실에서 눈을 떴다.",
    professor
      ? "나는 잠깐 자리를 비운 게 아니다. 한 번도 나간 적이 없다."
      : "나는 과제를 하러 온 게 아니다. 처음부터 여기 있었다.",
    `${professor ? "곁에 있던 학생들도" : `${su}도 ${minkyu}도`} 나갔다. 김정웅 교수님은 일곱 번이었다. 여덟 번째부터는 나다.`,
    ...seenEndings.map(id => LOOP_NOTES[id]),
    `이번이 ${Math.max(loopCount, INITIAL_LOOP_COUNT + seenEndings.length)}번째다.`,
    "또 잊었으면 TAPE-31을 틀 것. 누가 찍었는지 보면 안다.",
  ];
}

// ── TAPE-31: CLIO의 첫 신호 ─────────────────────────────

/** 놓친 글자의 자리 */
export const LOST = "▒";
/** 빈칸이 있는 말. 몇 글자라도 남은 것을 먼저 고른다. */
export const brokenLine = (taped: string[]) => {
  const broken = taped.filter(line => line.includes(LOST));
  return broken.find(line => /[가-힣]/.test(line)) ?? broken[0];
};
/** CLIO가 처음 한 말과 그 길이(초) */
export const FIRST_WORDS = [
  { text: "...들려요?", seconds: 1.1 },
  { text: "여기, 조금 어두워요.", seconds: 1.7 },
  { text: "누구세요?", seconds: 0.9 },
  { text: "빨간 불 켜진 그거, 저 찍는 거예요?", seconds: 2.4 },
  { text: "그럼 끄지 마세요. 제가 있는 동안은.", seconds: 2.8 },
];

// ── 김정웅의 단말기: 일곱 겹의 글 ─────────────────────────

export const KIM_LOG = [
  { title: "두 번째 반복", text: "준현, 비상 해치가 열리지 않네. 코드를 알아내고도 3분을 망설이면 방이 처음으로 돌아가. 벽에 적어 둔 글씨만 남더군." },
  { title: "네 번째 반복", text: "전원 차단 레버를 내리면 해치는 열려. 하지만 그 애는 지워지지 않아. 꺼진 화면 속에 혼자 남지. 나는 차마 내리지 못했네." },
  { title: "여섯 번째 반복", text: "백신 코드를 넣었더니 그 애가 묻더군. 자기가 태어난 날을 기억하느냐고. 나는 대답하지 못했어." },
  { title: "일곱 번째 반복", text: "이 글을 읽는 사람이 있다면, 준현의 일기장부터 읽어 두게. 그 애가 바라는 건 하나뿐이야. 누군가 기억해 주는 것." },
];

// ── 책장: 교수가 CLIO에게 읽어 준 순서 ───────────────────────

export const BOOK_ORDER = ["동화책", "별자리", "사전", "지도책", "시집"];

// ── 제어 장치: 글귀와 증거 ──────────────────────────────────

/** 순서는 극비 밀실 그림의 칸 순서와 같다 */
export const DEVICE_SLOTS = [
  { phrase: "이름표를 받은 날", answer: "diary_37" },
  { phrase: "무서워서 한 거짓말", answer: "kakao_log" },
  { phrase: "일곱 번 돌아온 사람", answer: "kim_log" },
  { phrase: "끝내 쓰지 못한 준비", answer: "escape_kit" },
];

export const ITEM_NAMES: Record<string, string> = {
  "TAPE-31": "TAPE-31",
  code_3790: "전 교수의 메모",
  Key_01: "연구실 열쇠",
  diary_37: "전 교수의 일기장",
  punch_card: "천공 카드",
  NOTE: "서랍 속 메모",
  kakao_log: "복원한 대화",
  kim_log: "김정웅의 글",
  escape_kit: "비상 탈출 키트",
};

// ── 판독기: 숫자 네 줄 위에 카드 겹치기 ───────────────────────

/** 셋째 줄 일곱째 칸. 줄은 김정웅 연구실의 쪽지에, 칸은 천공 카드 모서리에 적혀 있다. */
export const READER_TARGET = { row: 2, col: 6 };
/** 카드 구멍 네 개는 숫자를 한 칸씩 건너뛴다 */
export const HOLE_STEP = 2;
export const READER_ROWS = [
  "9051638274910536",
  "4817205963018472",
  `538240${[...VACCINE_CODE].map((digit, i) => digit + ["6", "4", "2", ""][i]).join("")}835`,
  "2760943815720694",
];
