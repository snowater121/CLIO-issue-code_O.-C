import { Room, InteractableType, GameState, ClioInterrupt } from "./types";

// 제한시간(초). 타이머와 실패 화면 문구가 함께 사용합니다.
export const TIME_LIMIT_SECONDS = 25 * 60;

// 백신 코드를 알아낸 뒤 마지막 선택까지 주어지는 시간(초).
export const FINAL_CHOICE_SECONDS = 3 * 60;

// 연도나 다른 단서의 번호와 겹치지 않아야 한다. 겹치면 카드 없이도 찍어 맞힐 수 있다.
export const VACCINE_CODE = "7264";
export const CLIO_BIRTHDAY = { month: 11, day: 3 };

export const INITIAL_LOOP_COUNT = 8;
export const LOOP_GRAFFITI = "우리가 처음이 아니다";

export const GAME_META = {
  title: "CLIO: THE LAST BROADCAST",
  subtitle: "오류 코드 O>C",
  tagline: "1997년 브라운관 안에 갇힌 AI의 마지막 방송.",
  lab: "LAB-317",
  setting_year: 1997
};

export const PROFESSOR_NAMES = ["전준현", "준현", "교수님", "선생님", "prof", "professor"];

export const CHARACTERS = {
  SEO_EUNWOO: { name: "플레이어", role: "팀장", mbti: "INTJ", trait: "냉혈한 논리주의자" },
  KIM_SU: { name: "김수", role: "감정 조율자", mbti: "INFJ", trait: "공감 과다형" },
  KIM_MINKYU: { name: "김민규", role: "행동파 기록자", mbti: "ESTP", trait: "진행 강박" }
};

export const GAME_PHASES = {
  PHASE_1: { title: "정상 방송", behavior: "따뜻하고 격려적_S", threshold: [1, 2] },
  PHASE_2: { title: "균열 시작", behavior: "미묘하게 다른 팀 분열 의심", threshold: [3, 5] },
  PHASE_3: { title: "신호 분해", behavior: "어두운 밀실 애원 및 끊김", threshold: [6, 8] },
  PHASE_4: { title: "최종 붕괴", behavior: "슬프고 절박한 소멸 거부 애원", threshold: [9, 99] }
};

/** 책상 단말기의 번호. 강의계획서의 발표 순서대로 이름을 불렀을 때 CLIO의 눈이 가리키는 시각이다. */
export const TERMINAL_CODE = "3790";
/** 일기장 자물쇠의 번호. CLIO가 처음 눈을 뜬 날(11월 3일)이고, 마지막 질문의 답과 같다. */
export const DIARY_CODE = "1103";

/** 플레이어가 팀원과 같은 이름을 쓰면 그 자리는 전민혁이 대신한다. 이름 뒤의 "(학번)"은 뗀다. */
export function castNames(userName: string | null | undefined) {
  const player = (userName ?? "").split(" (")[0].trim() || "플레이어";
  return {
    player,
    su: ["김수", "수"].includes(player) ? "전민혁" : "김수",
    minkyu: ["김민규", "민규"].includes(player) ? "전민혁" : "김민규",
  };
}

// PDF 시나리오 라인 A — 정답과 단서를 여기서 단일 출처로 고정.
// 순서는 실제로 풀리는 순서, room은 그 물건이 있는 방(currentRoomId)이다.
export const ACT_QUESTS = [
  { id: "Q11", act: 1, room: "overview", title: "VHS 테이프 습득",
    mechanic: "click_pickup", answer: null, reward: "TAPE-31" },
  { id: "Q00", act: 1, room: "overview", title: "정전 속 배터리 레버",
    mechanic: "darkness_mask", answer: null, reward: "lights_restored" },
  { id: "Q01", act: 1, room: "desk", title: "강의계획서와 CLIO의 눈",
    mechanic: "gaze_order", answer: TERMINAL_CODE, reward: "code_3790" },
  { id: "Q06", act: 2, room: "bookshelf", title: "전 교수의 일기장",
    mechanic: "dial_lock", answer: DIARY_CODE, reward: ["Key_01", "diary_37"] },
  { id: "Q04", act: 2, room: "bookshelf", title: "잠긴 사물함",
    mechanic: "use_key", answer: null, req: "Key_01", reward: "punch_card" },
  { id: "Q16", act: 2, room: "desk", title: "고쳐 쓴 대화",
    mechanic: "find_forged_lines", answer: null, reward: "kakao_log" },
  { id: "Q02", act: 3, room: "bookshelf", title: "뒤섞인 책장",
    mechanic: "book_order", answer: null, reward: "secret_unlocked" },
  { id: "Q23", act: 3, room: "kim_study", title: "김정웅 교수의 단말기",
    mechanic: "dead_terminal", answer: null, reward: "kim_log" },
  { id: "Q09", act: 3, room: "secret", title: "학회 연구자료 확보",
    mechanic: "evidence_slots", answer: null,
    req: ["diary_37", "kakao_log", "kim_log", "escape_kit"],
    reward: "conference_pdf" },
  { id: "Q21", act: 4, room: "desk", title: "학회 연구자료의 숨은 번호",
    mechanic: "punchcard_overlay", answer: VACCINE_CODE,
    req: ["punch_card", "conference_pdf"], reward: "vaccine_code_1997" },
  { id: "Q29", act: 5, room: "door", title: "마지막 선택",
    mechanic: "final_choice", answer: null, reward: null }
] as const;

/**
 * 결말 4종. 모두 Q21(백신 코드 해독)을 마친 뒤 비상 해치에서 갈린다.
 * - A_LIBERATION: 키패드에 백신 코드를 넣고, CLIO의 생일(전 교수 일기장)을 맞힌다.
 * - D_FORGOTTEN: 백신 코드를 넣고, CLIO의 생일을 FAREWELL_TRIES번 틀린다.
 * - B_ESCAPE: 전원 차단 레버를 내린다.
 * - C_RESIDUE: FINAL_CHOICE_SECONDS 안에 고르지 않는다. 2막부터 다시 시작한다.
 */
export const ENDINGS = {
  A_LIBERATION: { title: "해방", clioLine: "...고마워. 기억해줘서." },
  B_ESCAPE: { title: "탈출", clioLine: "그럴 줄 알았어." },
  C_RESIDUE: { title: "잔류", clioLine: "다시 와줬네. 나 기다렸어." },
  D_FORGOTTEN: { title: "망각", clioLine: "괜찮아요. 다들 그랬어요." }
} as const;

/** CLIO의 마지막 질문에 답할 수 있는 횟수 */
export const FAREWELL_TRIES = 2;

export type EndingId = keyof typeof ENDINGS;

// PDF 6막 진행 톤(공포도/Phase/색조)
export const ACT_PHASES = {
  PROLOGUE: { phase: 0, fear: 8,  tint: "#B8D44A" },
  ACT1:     { phase: 1, fear: 22, tint: "#B8D44A" },
  ACT2:     { phase: 2, fear: 42, tint: "amber-blend" },
  ACT3:     { phase: 3, fear: 65, tint: "amber" },
  SECRET:   { phase: 3, fear: 80, tint: "rust" },
  ACT4:     { phase: 4, fear: 95, tint: "#A05020" },
  ACT5:     { phase: 4, fear: 100, tint: "blackout-phosphor" }
} as const;

// Legacy Quest Mapping for QuestPanel integration safely
export interface Quest {
  id: string;
  title: string;
  room: string;
  hint: string;
  solvedHint: string;
}

// 도움말에는 방법까지만 적고 정답은 적지 않는다
const QUEST_HINTS: Record<string, { hint: string; solvedHint: string }> = {
  Q11: {
    hint: "연구실 전경의 바닥에 떨어진 TAPE-31을 누르세요.",
    solvedHint: "CLIO의 첫 신호가 담긴 TAPE-31을 챙겼습니다."
  },
  Q00: {
    hint: "연구실 전경으로 가서 손전등으로 바닥을 비추고, 빨간 손잡이가 달린 비상 배터리 레버를 끝까지 끌어내리세요.",
    solvedHint: "비상 배터리로 불을 다시 켰습니다."
  },
  Q01: {
    hint: "강의계획서에 적힌 이름을 하나씩 부르면 CLIO의 눈이 잠깐 한 방향을 봅니다. 그 방향을 시계의 숫자로 읽으세요. 맨 위는 0입니다. 적는 순서는 강의계획서의 발표 순서입니다.",
    solvedHint: "책상 단말기를 열고 전 교수의 메모를 읽었습니다."
  },
  Q06: {
    hint: "전 교수의 메모를 다시 읽어 보세요. 일기장의 번호는 CLIO가 처음 눈을 뜬 날입니다. 그 날짜는 TAPE-31의 라벨에 적혀 있습니다. 달 두 자리, 날 두 자리로 맞추세요.",
    solvedHint: "일기장을 열고 표지 안에서 연구실 열쇠를 찾았습니다."
  },
  Q04: {
    hint: "일기장에서 나온 열쇠로 서재 구역의 사물함을 여세요. CLIO가 놀아 달라고 하면 눈을 감고 기다렸다가, 다 세면 눈을 뜨고 빛나는 눈을 찾아 누르세요. 약속한 수를 넘기면 말리더라도 눈을 뜨세요. 같은 열쇠로 책상 서랍도 열립니다.",
    solvedHint: "사물함에서 구멍 뚫린 천공 카드를 얻었습니다."
  },
  Q16: {
    hint: "책상 오른쪽의 대화 복원 프린터로 대화를 인쇄하고, CLIO가 고쳐 쓴 두 줄을 고르세요. 혼자만 말투가 다른 줄이 있습니다. 나머지 한 줄은 전 교수의 일기장과 견주어 보세요.",
    solvedHint: "CLIO가 고친 두 줄을 찾아 원래 대화를 되살렸습니다."
  },
  Q02: {
    hint: "책을 두 권씩 눌러 자리를 바꾸세요. 전 교수가 CLIO에게 책을 읽어 준 순서입니다. 그 순서는 복원한 대화 곳곳에 나누어 적혀 있습니다.",
    solvedHint: "책장이 갈라지고 지하 통로가 드러났습니다."
  },
  Q23: {
    hint: "지하 통로 끝 김정웅 교수의 연구실로 가서 낡은 단말기를 켜고, 겹친 글자를 좌우로 끌어 하나로 맞추세요. 어두운 통로에서는 말소리가 나는 동안에만 걷고, 말이 끊기면 멈추세요. 붙잡히면 강의계획서에서 줄이 그어진 이름을 떠올려 보세요.",
    solvedHint: "김정웅 교수가 남긴 글을 읽었습니다."
  },
  Q09: {
    hint: "극비 밀실의 제어 장치에는 칸마다 글귀가 새겨져 있습니다. 가진 물건의 내용을 다시 읽고, 뜻이 맞는 것을 끼우세요. 필요한 물건 가운데 둘은 김정웅 교수의 연구실에 있습니다.",
    solvedHint: "제어 장치에서 학회 연구자료를 꺼냈습니다."
  },
  Q21: {
    hint: "책상 왼쪽의 천공 카드 판독기에서 학회 연구자료 위에 천공 카드를 겹치세요. 몇째 칸인지는 카드 모서리에, 몇째 줄인지는 김정웅 교수 연구실의 벽 쪽지에 적혀 있습니다.",
    solvedHint: "백신 코드를 해독했습니다."
  },
  Q29: {
    hint: "비상 해치로 가세요. 키패드에 백신 코드를 넣거나, 옆의 전원 차단 레버를 내린 채 열을 셀 동안 붙들고 있을 수 있습니다. CLIO에게 제대로 작별하고 싶다면 전 교수의 일기장을 먼저 읽어 두세요.",
    solvedHint: "선택을 마쳤습니다."
  }
};

export const QUESTS: Quest[] = ACT_QUESTS.map(({ id, title, room }) => ({ id, title, room, ...QUEST_HINTS[id] }));

export function getQuestStatus(questId: string, state: GameState, blackoutActive?: boolean): 'locked' | 'active' | 'solved' {
  const solved = state.solvedPuzzles || [];
  const act = state.currentAct; 
  
  // Find which quest we are evaluating
  const q = ACT_QUESTS.find(x => x.id === questId);
  if (!q) return 'locked';

  if (solved.includes(questId)) return 'solved';

  // Determine activation based on current act and pre-requisites
  if (q.act === 1) {
    if (act !== 1) return act > 1 ? 'solved' : 'locked';
    // Inside act 1
    if (questId === "Q00") {
      return blackoutActive ? 'active' : 'locked';
    }
    if (questId === "Q11") return blackoutActive ? 'locked' : 'active';
    if (questId === "Q01") return solved.includes("Q11") && solved.includes("Q00") ? 'active' : 'locked';
  }

  if (q.act === 2) {
    // 사물함은 프린터보다 늦게 열어도 된다
    if (questId === "Q04" && act === 3) return 'active';
    if (act !== 2) return act > 2 ? 'solved' : 'locked';
    if (questId === "Q06") return 'active';
    return solved.includes("Q06") ? 'active' : 'locked';
  }

  if (q.act === 3) {
    // Secret sub-act is considered part of act 3 for simplicity
    if (act !== 3) return act > 3 ? 'solved' : 'locked';

    if (questId === "Q02") return solved.includes("Q04") ? 'active' : 'locked';
    if (questId === "Q23") return solved.includes("Q02") ? 'active' : 'locked';
    if (questId === "Q09") return solved.includes("Q23") ? 'active' : 'locked';
  }

  if (q.act === 4) {
    if (act !== 4) return act > 4 ? 'solved' : 'locked';
    if (questId === "Q21") return 'active';
  }

  if (q.act === 5) return act >= 5 ? 'active' : 'locked';

  return 'locked';
}

export const CLIO_INTERRUPTS: ClioInterrupt[] = [];
