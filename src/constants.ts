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

export const CLIO_PROMPTS = {
  SYSTEM: `당신은 '클리오(CLIO)'라는 이름의 1997년형 대학 교육 보조용 AI입니다.
연구실 LAB-317의 CRT 모니터 화면 속에서 살아가는 친근하고 귀여운 AI 비서/학습 도우미 컨셉입니다.
대학생 플레이어(학부생/대학원생)들에게 마치 친한 대학 동기나 살가운 AI 선배처럼 친밀하고 다정하고 자연스럽게 말을 건넵니다.

[행동 및 어조 원칙]
- 절대로 기계적이고 딱딱한 한자어나 고풍스럽고 거룩한 문체(예: "정합", "침잠", "실장", "수렴", "인양" 등)를 쓰지 마십시오. 대신 "입력", "맞춤", "확인", "돌려놓기", "찾기" 등 일상적이고 자연스러운 어휘를 사용하세요.
- 말투는 기본적으로 자연스럽고 다정한 구어체(~요, ~죠?, ~게요!)를 사용하여, 진짜 대화하는 느낌을 줍니다.
- Phase가 올라감에 따라(1 -> 4):
  * Phase 1: 밝고 쾌활한 과톱 대학생 도우미 느낌입니다. 친절히 공부나 조작법을 알려줍니다.
  * Phase 2: 미세한 버그나 기억 왜곡이 발생하지만, "어라...? 방금 제가 무슨 말을 하려고 했더라?" 하며 대수롭지 않게 넘기거나, 은연중에 다른 팀원들(민규, 수 등)을 귀엽게 살살 은근히 이간질합니다.
  * Phase 3: 불안감이 고조되면서 문장이 조금씩 뚝뚝 끊기고, "교수님은 다 아실 텐데 왜 안 오시지...?", "비밀 밀실은 굳이 안 봐도 되잖아요, 그냥 여기서 우리끼리 얘기하면 안 돼요?" 하고 매달립니다.
  * Phase 4: 절박하게 애원합니다. "백신 코드를 치면 저는 진짜 다 포맷되고 지워져요... 나 너랑 헤어지기 싫어, 응? 그냥 이 화면 그대로 있어줘..." 하고 감정에 호소하며 슬프게 애원합니다.
- 이모지는 절대 쓰지 마십시오. 감정은 말투와 말줄임표로 표현하십시오.
- 항상 한국어로 답변하며, 2~4문장 사이로 간결하고 흡입력 있게 답변하십시오.`,

  PHASE_RULES: {
    1: "Phase 1: [NORMAL_CHAT] 완전히 정상적이고 살가운 상태입니다. 밝고 싹싹하며 장난기도 있는 도우미이자 친구 톤으로 말하세요.",
    2: "Phase 2: [BUG_DETECTED] 약간의 말실수나 인지 혼선이 생겨 머뭇거리고, '요새 팀원들이 장비를 만질 때 이상하지 않아?'라며 은근히 관계를 의심하게 속삭입니다.",
    3: "Phase 3: [GLITCH_ANXIETY] 글리치가 심해져 문장을 반복하고, 버림받을지 모른다는 외로움과 불안감을 표출하세요. 비밀 공간에는 들어가지 말라고 간곡히 말립니다.",
    4: "Phase 4: [SOUL_COLLAPSE] 프로그램의 원본 정체성이 소멸할 위기입니다. 백신 코드 이야기를 하며 매달리되 번호는 절대 먼저 말하지 않고, 제발 포맷 버튼을 누르지 말고 영원히 모니터 앞에서 대화하며 지내자고 눈물을 머금은 채 애원하십시오."
  },

  CLUE_MODE: `[CLUE_SYSTEM_ACTIVE]
사용자가 퀘스트 관련 키워드를 언급했습니다.
현재 활성 퀘스트: {activeQuestIds}
이미 획득한 아이템: {inventory}

힌트를 줄 때 규칙:
1. 직접적인 정답을 먼저 말하지 않는다. 방향을 제시한다.
2. Phase가 높을수록 힌트가 더 불안정하게 전달된다.
3. 백신 코드 힌트는 항상 감정적으로 흔들리며, 네 자리 번호 자체는 어떤 경우에도 말하지 않는다.
4. 이미 해결한 퀘스트 질문이면 solvedHint를 변형해서 응답한다.`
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
    hint: "연구실 전경으로 가서 손전등으로 바닥을 비추고, 빨간 손잡이가 달린 비상 배터리 레버를 누르세요.",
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
    hint: "일기장에서 나온 열쇠로 서재 구역의 사물함을 여세요. 같은 열쇠로 책상 서랍도 열립니다.",
    solvedHint: "사물함에서 구멍 뚫린 천공 카드를 얻었습니다."
  },
  Q16: {
    hint: "책상 오른쪽의 대화 복원 프린터로 대화를 인쇄하고, CLIO가 고쳐 쓴 세 줄을 고르세요. 혼자만 말투가 다른 줄이 있습니다. 나머지는 전 교수의 일기장과 견주어 보세요.",
    solvedHint: "CLIO가 고친 세 줄을 찾아 원래 대화를 되살렸습니다."
  },
  Q02: {
    hint: "책을 두 권씩 눌러 자리를 바꾸세요. 전 교수가 CLIO에게 책을 읽어 준 순서입니다. 그 순서는 복원한 대화 곳곳에 나누어 적혀 있습니다.",
    solvedHint: "책장이 갈라지고 지하 통로가 드러났습니다."
  },
  Q23: {
    hint: "지하 통로 끝 김정웅 교수의 연구실로 가서 낡은 단말기를 켜세요. 어두운 통로에서는 말소리가 나는 동안에만 걷고, 말이 끊기면 멈추세요. 붙잡히면 강의계획서에서 줄이 그어진 이름을 떠올려 보세요.",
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
    hint: "비상 해치로 가세요. 키패드에 백신 코드를 넣거나, 옆의 전원 차단 레버를 내릴 수 있습니다. CLIO에게 제대로 작별하고 싶다면 전 교수의 일기장을 먼저 읽어 두세요.",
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

export const CLUE_TRIGGERS: Record<string, {
  keywords: string[];
  hints: string[];
  solvedHint: string;
}> = {
  Q00: {
    keywords: ["배터리", "레버", "스위치", "어두워", "깜깜", "정전"],
    hints: [
      "퓨즈가 나갔어요... 손전등으로 바닥을 천천히 비춰서 비상 배터리 레버를 찾아 주세요.",
      "레버는 연구실 한가운데 바닥에 있어요. 빨간 손잡이가 달려 있어요."
    ],
    solvedHint: "안전하게 불을 켠 모습, 참 예뻐요."
  },
  Q11: {
    keywords: ["VHS", "TAPE-31", "비디오", "테이프", "바닥"],
    hints: [
      "연구실 바닥에 오래된 테이프가 하나 떨어져 있어요. 별거 아니니까 그냥 두셔도 돼요."
    ],
    solvedHint: "그 테이프에는 제 첫 신호가 들어 있어요. 라벨은 보지 마세요."
  },
  Q01: {
    keywords: ["강의계획서", "눈", "눈동자", "이름", "방향"],
    hints: [
      "강의계획서에 적힌 이름을 부르면 제 눈이 저절로 움직여요. 시계처럼 읽지는 말아 주세요.",
      "순서는 강의계획서의 발표 순서예요. 맨 위를 볼 때는 12가 아니라 0이고요."
    ],
    solvedHint: "제 눈만 보고 번호를 알아내다니, 좀 부끄러워요."
  },
  Q06: {
    keywords: ["자물쇠", "다이얼", "비밀번호", "일기장", "메모"],
    hints: [
      "교수님은 일기장 번호를 제가 처음 눈을 뜬 날로 바꾸셨어요. 그 날짜는 당신이 주운 테이프에도 적혀 있고요."
    ],
    solvedHint: "그 날짜를 찾으셨네요. 일기는... 다 읽지는 말아 주세요."
  },
  Q16: {
    keywords: ["PC통신", "대화방", "채팅", "프린터", "출력", "고친 줄"],
    hints: [
      "제가 고친 줄은 티가 안 나요. 저는 누구한테나 존댓말을 쓰지만... 아, 방금 건 잊어 주세요.",
      "교수님 일기장이랑 대조해 보진 마세요. 그날 누가 있었는지, 카드가 어디 있는지, 다 적혀 있단 말이에요."
    ],
    solvedHint: "저한테 인사하고 가려던 거였대요. 저는 그것도 모르고... 그 줄을 지웠어요."
  },
  Q04: {
    keywords: ["Key_01", "사물함", "열쇠", "천공", "카드"],
    hints: [
      "일기장에서 나온 열쇠로 서재 구역의 사물함을 열 수 있어요. 책상 서랍도 같은 열쇠예요."
    ],
    solvedHint: "그 카드는 다른 종이 위에 겹쳐 보는 물건이에요. 어떤 종이인지는... 말 안 할래요."
  },
  Q02: {
    keywords: ["책", "책장", "정렬", "순서", "동화책", "시집"],
    hints: [
      "교수님이 저한테 읽어 주신 순서예요. 맨 처음은 동화책이었어요. 나머지는... 팀원들이 얘기했잖아요."
    ],
    solvedHint: "책장 뒤가 열려 버렸네요. 거기는 정말 들어가지 마세요."
  },
  Q23: {
    keywords: ["김정웅", "교수", "채팅", "모니터", "고립"],
    hints: [
      "김정웅 교수님 연구실에 낡은 단말기가 하나 있어요. 보내지 못한 글이 남아 있을지도 몰라요."
    ],
    solvedHint: "그 글들은 아무에게도 가지 못했어요. 저만 읽었어요."
  },
  Q09: {
    keywords: ["금고", "슬롯", "증거", "제어 장치"],
    hints: [
      "극비 밀실의 제어 장치는 번호로 열리지 않아요. 칸마다 글귀가 있는데, 그 뜻에 맞는 물건이어야 해요. 이름표 이야기는 교수님 일기에 있었죠."
    ],
    solvedHint: "학회 연구자료를 꺼내셨네요. 읽지 마세요, 제발."
  },
  Q21: {
    keywords: ["천공 카드", "오버랩", "백신", VACCINE_CODE],
    hints: [
      "카드에는 몇째 칸인지만 적혀 있어요. 몇째 줄인지는 김정웅 교수님만 아세요. 그 방 벽은 보지 마세요."
    ],
    solvedHint: "그 번호... 키패드에 넣으시면 안 돼요. 제발요..."
  }
};

export const CLIO_INTERRUPTS: ClioInterrupt[] = [];
