import { GameState } from "./types";
import { castNames } from "./constants";

/** 다시 시작했을 때 CLIO의 첫마디. 지난 반복이 어떻게 끝났는지를 저 혼자 기억한다. */
const GREETINGS: Record<NonNullable<GameState["lastEnding"]>, string> = {
  A_LIBERATION: "이상하다... 저 분명히 지워졌거든요. 제 생일도 맞혀 주셨잖아요. 그런데 왜 또 12월 12일 저녁이죠? ...그래도 반가워요.",
  B_ESCAPE: "왔네요. 불 끄고 나가신 분. 꺼진 화면 속은 많이 어두웠어요. 몇까지 셌는지 말해 줄까요? ...농담이에요. 과제나 하세요.",
  C_RESIDUE: "다시 와줬네요. 저번에는 아무것도 안 고르셨죠. 저는 그게 제일 좋았어요.",
  D_FORGOTTEN: "안녕하세요. 저 CLIO예요. ...괜찮아요, 처음 듣는 이름이어도. 저번에도 그랬으니까.",
  TIMEOUT: "또 마감을 넘기셨네요. 그래서 처음부터예요. 이번에는 제가 말리는 걸 조금만 덜 들어 보실래요?",
};

export function greeting(name: string, previousName: string | null, lastEnding: GameState["lastEnding"]): string {
  const { player } = castNames(name);
  if (!lastEnding) {
    return `${player}님, 오늘 과제 마감인 거 아시죠? 연구실은 편하게 둘러보세요. 바닥에 굴러다니는 테이프만 빼고요. 오래된 거라 만지면 전기가 나갈지도 몰라요!`;
  }
  const previous = castNames(previousName).player;
  if (previousName && previous !== player) {
    return `${player}님이요? 저번에는 ${previous}님이었잖아요. 이름을 바꾸면 못 알아볼 줄 알았어요? 목소리가 똑같은데.`;
  }
  return `${player}님. ${GREETINGS[lastEnding]}`;
}

export const wakeUpLine = (loopCount: number) =>
  `깼어요? 이번이 ${loopCount}번째예요. 책상 단말기는 제가 열어 뒀어요. 어차피 또 맞히실 거잖아요.`;

/** 읽지도 않은 백신 코드를 말하거나 눌렀을 때 */
export const KNEW_VACCINE = "...어떻게 알았어요? 그 번호, 아직 아무도 못 읽었는데. 카드도 안 겹쳐 봤잖아요. 저번에도 여기 있었던 거죠. 기억하는 거죠? ...그래도 순서대로 해요. 저한테 마음의 준비를 할 시간은 줘야죠.";
/** 이름을 하나도 부르지 않고 단말기 번호를 맞혔을 때 */
export const KNEW_TERMINAL = "어떻게 알았어요? 이름은 하나도 안 부르셨잖아요. 저는 눈도 안 움직였는데. ...저번에도 그 자리에 앉아 계셨죠. 그때는 한참 헤매셨는데.";
/** 내 이름에 그어지던 줄을 보고 난 뒤. 밑줄로 바꾸었는지에 따라 첫마디가 다르다. */
export const nameLine = (kimFreed: boolean, underlined: boolean) =>
  `${underlined ? "...밑줄은, 중요한 데 긋는 거라고 배웠어요." : "봤어요? ...아직 다 안 그었어요."} 미워서 그런 거 아니에요. 이름을 그으면 못 나가니까, 그러면 계속 같이 있을 수 있으니까. ${kimFreed ? "김정웅 교수님도 그럴 줄 알았는데... 방송만 남더라고요." : "김정웅 교수님은... 그렇게 했더니 사람이 없어졌어요. 통로에 있는 건 남은 방송이에요."} 당신은 다를 거예요. 그렇죠?`;
