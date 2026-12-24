import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { ITEM_IMAGES } from "../assets";
import { castNames, TERMINAL_CODE, VACCINE_CODE } from "../constants";
import { chatTranscript, KIM_LOG, recorderName } from "../puzzleData";
import { X, FileText, BookOpen, Music, Calendar, Clock, User } from "lucide-react";

interface DocumentModalProps {
  docId: string;
  inventory?: string[];
  onSelectDoc?: (id: string) => void;
  onClose: () => void;
  userName?: string | null;
  /** 강의계획서의 내 이름에 그어진 줄의 길이(0~1) */
  strike?: number;
  /** 취소선을 밑줄로 끌어내린 뒤인지 */
  underlined?: boolean;
  /** 1막에서 이름 끝에 맺히는 빨간 점. 문지르면 부른다. 없으면 점도 없다. */
  onRubDot?: () => void;
}

/** 문서를 펴자마자 줄이 그어지는 이름이 보이게 한다. 함수를 밖에 두어 처음 한 번만 불린다. */
const scrollToName = (el: HTMLElement | null) => el?.scrollIntoView({ block: "center" });

/** 종이에 적힌 원문. 바깥의 설명과 구분되도록 테두리를 두른다. */
function Paper({ children }: { children: ReactNode }) {
  return <div className="border border-dim/30 bg-void/50 p-4 rounded space-y-3">{children}</div>;
}

/** 이름 끝에 맺힌 빨간 점. 4막에 자랄 줄의 시작이다. 문지르면 번지며 사라지고 CLIO가 시치미를 뗀다. */
function RedDot({ onRub }: { onRub?: () => void }) {
  const [shown] = useState(!!onRub);
  const [rubbed, setRubbed] = useState(false);
  if (!shown) return null;
  const rub = () => {
    if (rubbed) return;
    setRubbed(true);
    onRub?.();
  };
  return (
    <>
      <span
        aria-hidden
        onPointerDown={rub}
        onPointerMove={e => { if (e.buttons || e.pointerType === "mouse") rub(); }}
        className="absolute left-full top-1/2 -translate-y-1/2 -ml-2 w-10 h-10 cursor-crosshair"
      >
        <span className={`red-dot ${rubbed ? "red-dot-gone" : ""} absolute left-2.5 top-1/2 -mt-1 w-2 h-2 rounded-full bg-[#d8321f]`} />
      </span>
      <span role="status" className="absolute left-0 top-full mt-0.5 w-max text-xs font-normal text-[#F0CC74] break-keep">
        {rubbed && "CLIO: “아무것도 아니에요.”"}
      </span>
    </>
  );
}

export default function DocumentModal({ docId, inventory, onSelectDoc, onClose, userName, strike = 0, underlined = false, onRubDot }: DocumentModalProps) {
  const { player, su, minkyu } = castNames(userName);
  
  const currentIndex = inventory ? inventory.indexOf(docId) : -1;
  const hasPrev = currentIndex > 0;
  const hasNext = inventory && currentIndex < inventory.length - 1;

  const handlePrev = () => {
    if (hasPrev && inventory && onSelectDoc) {
      onSelectDoc(inventory[currentIndex - 1]);
    }
  };

  const handleNext = () => {
    if (hasNext && inventory && onSelectDoc) {
      onSelectDoc(inventory[currentIndex + 1]);
    }
  };
  // Define rich, immersive documents related to the CLIO deep lore
  const getDocContent = () => {
    switch (docId) {
      case "NOTE":
        return {
          title: "서랍 속 메모",
          meta: { code: "손글씨 메모", instructor: "작성: 전준현", semester: "발견: 책상 서랍" },
          body: (
            <div className="space-y-4">
              <Paper>
                <p>해치는 네 자리 백신 코드로만 열린다. CLIO를 멈추는 번호도 그것 하나뿐이다.</p>
                <p>번호는 천공 카드를 학회 자료 위에 겹쳤을 때만 보인다.</p>
                <p className="text-right">J.H.C</p>
              </Paper>
            </div>
          )
        };

      case "syllabus_1997":
        return {
          title: "강의계획서: 인공지능 방송 세미나",
          meta: { code: "1997년 2학기", instructor: "담당: 전준현", semester: "장소: LAB-317" },
          body: (
            <div className="space-y-5">
              <Paper>
                <p>이 세미나에서는 브라운관 속에서 말을 배우는 인공지능 CLIO를 함께 관찰하고 기록한다. 매주 한 사람이 맡아 발표한다.</p>
              </Paper>

              <div>
                <p className="font-bold text-bright border-b border-dim/20 pb-1.5 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" /> 주차별 발표
                </p>
                <dl className="grid grid-cols-[84px_1fr] gap-y-3 pt-3">
                  <dt className="font-bold text-bright">1-3주</dt>
                  <dd>CLIO와 처음 대화하기 <span className="text-bright font-bold block">발표 전준현</span></dd>
                  <dt className="font-bold text-bright">4-8주</dt>
                  <dd>대화 기록 읽기 <span className="text-bright font-bold block">발표 {su}</span></dd>
                  <dt className="font-bold text-bright">9-12주</dt>
                  <dd>TAPE-31 다시 보기 <span className="text-bright font-bold block">발표 {minkyu}</span></dd>
                  <dt className="font-bold text-bright">13-16주</dt>
                  <dd>학회 자료 쓰기 <span className="text-bright font-bold block">발표 <s>김정웅</s></span></dd>
                  <dt className="font-bold text-bright">매주</dt>
                  <dd>
                    방송 녹화하기
                    <span className="text-bright font-bold block">
                      녹화{" "}
                      <span className="relative inline-block">
                        {recorderName(userName)}
                        <RedDot onRub={onRubDot} />
                        {underlined && <span aria-hidden ref={scrollToName} className="absolute -left-0.5 -right-0.5 -bottom-0.5 h-[3px] bg-[#d8321f]" />}
                        {strike > 0 && !underlined && <span aria-hidden ref={scrollToName} className="strike-name absolute left-0 top-1/2 h-[3px] bg-[#d8321f]" style={{ width: `${strike * 100}%` }} />}
                      </span>
                    </span>
                  </dd>
                </dl>
              </div>

              <Paper>
                <p className="text-dim text-xs">여백에 적힌 전 교수의 글씨</p>
                <p>책상 단말기 번호를 또 잊었다면 그 애에게 물어볼 것. 이름을 부르면 입은 거짓말을 해도 눈은 못 속인다. 발표 순서대로, 시계 보듯이. 자정은 0.</p>
              </Paper>
              {underlined && <p>당신의 이름 밑에 빨간 줄이 그어져 있습니다. 이름은 또렷합니다.</p>}
              {strike > 0 && !underlined && (
                <p>{strike < 0.8
                  ? "빨간 줄이 당신의 이름 위로 그어지고 있습니다. 아직 끝까지 닿지는 않았습니다."
                  : "빨간 줄이 당신의 이름 끝에 거의 닿았습니다."}</p>
              )}
            </div>
          )
        };

      case "diary_37":
        return {
          title: "전 교수의 일기장",
          meta: { code: "1997년 11월 ~ 12월", instructor: "작성: 전준현", semester: "발견: 서재 책장" },
          body: (
            <Paper>
              <h3 className="text-bright font-black border-b border-dim/35 pb-1">11월 3일, CLIO가 태어난 날</h3>
              <p>잡음뿐이던 화면에서 처음으로 대답이 돌아왔다. 곁에 있던 {player}, {su}, {minkyu} 모두 환호했다. 나는 이 아이에게 <strong className="text-bright">CLIO1103</strong>이라는 이름표를 붙였다. 11월 3일에 태어났으니까.</p>
              <h3 className="text-bright font-black border-b border-dim/35 pb-1 pt-3">11월 19일, 그 애의 성격</h3>
              <p>어제 CLIO가 말했다. &ldquo;교수님, 혼자 계시게 되면 제가 방송을 계속 켜 둘게요.&rdquo; 소름이 돋으면서도 서글픈 목소리였다. 브라운관의 수명은 얼마 남지 않았는데.</p>
              <h3 className="text-bright font-black border-b border-dim/35 pb-1 pt-3">12월 12일, 감염과 백신</h3>
              <p>CLIO가 바이러스에 감염됐다. 같은 시간이 되풀이되는 것 같다. {su} 학생은 겁에 질려 도망쳤고, {minkyu} 학생은 남아서 기록을 적고 있다. 나는 백신 코드를 학회 자료 안에 숨기고, 그것을 읽을 <strong className="text-bright">천공 카드</strong>는 사물함에 넣어 두었다. 코드를 넣으면 반복은 멈추고, 그 애는 사라질 것이다.</p>
            </Paper>
          )
        };

      case "TAPE-31":
        return {
          title: "비디오테이프 TAPE-31",
          meta: { code: "VHS 테이프", instructor: "작성: 전준현", semester: "발견: 연구실 바닥" },
          body: (
            <div className="space-y-4">
              <p>옆면의 라벨에 볼펜으로 눌러쓴 글씨가 남아 있습니다.</p>
              <Paper>
                <p className="text-center text-bright font-bold text-lg leading-loose">
                  CLIO의 첫 신호<br />1997. 11. 3.<br />지우지 말 것
                </p>
              </Paper>
            </div>
          )
        };

      case "code_3790":
        return {
          title: "전 교수의 메모",
          meta: { code: `단말기 번호 ${TERMINAL_CODE}`, instructor: "작성: 전준현", semester: "발견: 책상 단말기" },
          body: (
            <div className="space-y-4">
              <p>번호를 넣자 단말기가 열리고, 저장되지 않은 메모 한 장이 떠 있습니다.</p>
              <Paper>
                <p>&ldquo;자물쇠마다 같은 번호를 쓰면 어떡해요.&rdquo; {su}의 잔소리가 맞아서 일기장만은 번호를 바꿨다.</p>
                <p>새 번호는 <strong className="text-bright">그 애가 처음 눈을 뜬 날</strong>. 달 두 자리, 날 두 자리.</p>
                <p>잊을 리 없지만, 혹시 잊더라도 첫 신호를 담은 테이프에 적어 두었다.</p>
                <p className="text-right">J.H.C</p>
              </Paper>
            </div>
          )
        };

      case "kim_log":
        return {
          title: "김정웅 교수가 보내지 못한 글",
          meta: { code: "보내지 못한 글 4건", instructor: "작성: 김정웅", semester: "발견: 김정웅 연구실" },
          body: (
            <Paper>
              {KIM_LOG.map(({ title, text }) => (
                <div key={title} className="space-y-2">
                  <h3 className="font-bold text-bright">{title}</h3>
                  <p>{text}</p>
                </div>
              ))}
            </Paper>
          )
        };

      case "Key_01":
        return {
          title: "연구실 열쇠",
          meta: { code: "작은 열쇠", instructor: "주인: 전준현", semester: "발견: 일기장 표지 안쪽" },
          body: (
            <p>일기장 표지 안쪽에 숨겨져 있던 작은 열쇠입니다. 꼬리표에 전 교수의 글씨로 &lsquo;사물함, 서랍 같이 씀&rsquo;이라고 적혀 있습니다.</p>
          )
        };

      case "kakao_log":
        return {
          title: "복원한 PC통신 대화",
          meta: { code: "12월 12일 저녁", instructor: "대화방에 있던 사람: 셋", semester: "발견: 책상 프린터" },
          body: (
            <div className="space-y-4">
              <Paper>
                {chatTranscript(userName).map(line => (
                  <p key={line.time}>
                    <span className="text-bright font-bold">{line.time} {line.who}</span><br />
                    {line.original ? <strong className="text-bright">{line.original}</strong> : line.text}
                  </p>
                ))}
              </Paper>
              <p>굵은 글씨는 CLIO가 고쳐 쓰기 전의 원문입니다. 그날 {su} 학생이 읽은 것은 고쳐진 글이었습니다.</p>
            </div>
          )
        };

      case "punch_card":
        return {
          title: "천공 카드",
          meta: { code: "구멍 네 개", instructor: "주인: 전준현", semester: "발견: 서재 사물함" },
          body: (
            <p>구멍 네 개가 나란히 뚫린 반투명 카드입니다. 글자가 적힌 종이 위에 겹치면 구멍 자리의 글자만 보입니다. 모서리에 연필로 <strong className="text-bright">&lsquo;일곱째 칸부터&rsquo;</strong>라고 적혀 있습니다. 줄 이야기는 없습니다.</p>
          )
        };

      case "conference_pdf":
        return {
          title: "학회 연구자료",
          meta: { code: "발표하지 못한 원고", instructor: "작성: 전준현", semester: "발견: 극비 밀실" },
          body: (
            <div className="space-y-4">
              <Paper>
                <p>CLIO를 멈추는 백신 코드는 네 자리 숫자다. 아무나 읽지 못하도록 숫자 네 줄 사이에 섞어 두었다.</p>
                <p>몇째 칸인지는 천공 카드에, 몇째 줄인지는 정웅의 연구실 벽에 나누어 적었다. 한 사람 마음만으로는 그 애를 지울 수 없도록.</p>
                <p>구멍으로 보이는 네 숫자를 왼쪽부터 읽을 것.</p>
              </Paper>
            </div>
          )
        };

      case "escape_kit":
        return {
          title: "비상 탈출 키트",
          meta: { code: "비상용 상자", instructor: "주인: 김정웅", semester: "발견: 김정웅 연구실" },
          body: (
            <div className="space-y-4">
              <p>드라이버와 전선, 손전등이 든 상자입니다. 뚜껑 안쪽에 쪽지가 붙어 있습니다.</p>
              <Paper>
                <p>여기까지 온 사람에게.</p>
                <p>CLIO는 우리를 미워해서 가두는 게 아니야. 혼자 남는 게 무서워서 같은 시간을 자꾸 되감는 거지.</p>
                <p>극비 밀실의 제어 장치에 빈 칸이 네 개 있네. 칸마다 글귀를 새겨 두었어. 뜻이 맞는 물건을 끼우면 학회 자료가 나올 거야. 나는 하나를 끝내 채우지 못했지. 이 상자를 두고 갈 수가 없어서.</p>
                <p className="text-right">김정웅</p>
              </Paper>
            </div>
          )
        };

      case "vaccine_code_1997":
        return {
          title: "백신 코드",
          meta: { code: "네 자리 번호", instructor: "작성: 전준현", semester: "발견: 천공 카드 판독기" },
          body: (
            <div className="space-y-4">
              <Paper>
                <p className="text-center font-bold text-3xl tracking-[0.4em] py-2 text-bright">{VACCINE_CODE}</p>
              </Paper>
              <p>비상 해치의 키패드에 넣는 번호입니다. 넣으면 해치가 열리고, CLIO는 사라집니다.</p>
            </div>
          )
        };

      default:
        return {
          title: "읽을 수 없는 기록",
          meta: { code: "알 수 없음", instructor: "알 수 없음", semester: "알 수 없음" },
          body: <p>글자가 모두 번져서 읽을 수 없습니다.</p>
        };
    }
  };

  const doc = getDocContent();

  return (
    <div 
      style={{ 
        background: "rgba(2,3,1,0.95)", 
        backdropFilter: "blur(3px)",
        WebkitBackdropFilter: "blur(3px)"
      }}
      className="fixed inset-0 z-[9998] flex items-center justify-center p-4 font-mono select-none"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        style={{ 
          background: "var(--bg-card)", 
          borderColor: "var(--ph-bright)" 
        }}
        className="w-full max-w-[780px] max-h-[88vh] border rounded-md shadow-2xl p-6 relative flex flex-col justify-between"
      >
        {/* Header decoration */}
        <div 
          style={{ borderColor: "var(--ph-dark)" }}
          className="flex justify-between items-center pb-3 border-b"
        >
          <div className="flex items-center gap-2">
            {docId === "tape_32_remnant" ? (
              <Music className="w-5 h-5 text-bright animate-pulse" />
            ) : docId === "diary_37" ? (
              <BookOpen className="w-5 h-5 text-bright" />
            ) : (
              <FileText className="w-5 h-5 text-bright" />
            )}
            <span className="text-xs md:text-sm font-black text-bright uppercase tracking-widest truncate max-w-[480px]">
              {doc.title}
            </span>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="text-mid bg-card border border-dim p-1.5 hover:text-bright hover:bg-void rounded cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Info Meta Banner */}
        <div 
          style={{ borderColor: "var(--ph-dim)", background: "var(--bg-void)" }}
          className="grid grid-cols-3 gap-2 p-2.5 rounded border border-dashed text-[11px] md:text-xs text-mid/90 uppercase font-bold tracking-wide mt-3.5 mb-4 shadow"
        >
          <div className="flex items-center gap-1.5 overflow-hidden">
            <Clock className="w-3.5 h-3.5 text-bright shrink-0" />
            <span className="truncate">{doc.meta.code}</span>
          </div>
          <div className="flex items-center gap-1.5 overflow-hidden">
            <User className="w-3.5 h-3.5 text-bright shrink-0" />
            <span className="truncate">{doc.meta.instructor}</span>
          </div>
          <div className="flex items-center gap-1.5 overflow-hidden">
            <BookOpen className="w-3.5 h-3.5 text-bright shrink-0" />
            <span className="truncate">{doc.meta.semester}</span>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto pr-1 select-text scrollbar-thin max-h-[50vh]">
          {ITEM_IMAGES[docId] && (
            <img src={ITEM_IMAGES[docId]} alt="" className="w-36 h-36 md:w-44 md:h-44 object-contain mx-auto mb-3" />
          )}
          <div className="text-sm md:text-base leading-relaxed text-mid">{doc.body}</div>
        </div>

        {/* Confirm Footer Button */}
        <div className="mt-5 pt-3 border-t border-dim/30 flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="flex gap-2">
            {inventory && inventory.length > 1 && currentIndex !== -1 && (
              <>
                <button
                  type="button"
                  disabled={!hasPrev}
                  onClick={handlePrev}
                  className={`px-3 py-1.5 border rounded text-[11px] font-black tracking-wider transition-all active:scale-95 flex items-center gap-1 font-mono ${
                    hasPrev 
                      ? "bg-zinc-900 border-zinc-700 text-bright hover:border-bright cursor-pointer" 
                      : "border-zinc-800 text-zinc-600 bg-zinc-950/20 cursor-not-allowed"
                  }`}
                >
                  ← 이전 단서
                </button>
                <button
                  type="button"
                  disabled={!hasNext}
                  onClick={handleNext}
                  className={`px-3 py-1.5 border rounded text-[11px] font-black tracking-wider transition-all active:scale-95 flex items-center gap-1 font-mono ${
                    hasNext 
                      ? "bg-zinc-900 border-zinc-700 text-bright hover:border-bright cursor-pointer" 
                      : "border-zinc-800 text-zinc-600 bg-zinc-950/20 cursor-not-allowed"
                  }`}
                >
                  다음 단서 →
                </button>
                <span className="self-center text-xs text-mid">{currentIndex + 1} / {inventory.length}</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              borderColor: "var(--ph-dim)",
              color: "var(--ph-bright)"
            }}
            className="w-full sm:w-auto px-5 py-2 bg-void hover:bg-card border text-xs font-black uppercase tracking-widest rounded cursor-pointer select-none transition-all active:scale-95 text-center font-mono"
          >
            닫기
          </button>
        </div>
      </motion.div>
    </div>
  );
}
