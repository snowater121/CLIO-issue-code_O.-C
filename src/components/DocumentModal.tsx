import { motion } from "motion/react";
import { ITEM_IMAGES } from "../assets";
import { X, FileText, BookOpen, Music, Calendar, Clock, User } from "lucide-react";

interface DocumentModalProps {
  docId: string;
  inventory?: string[];
  onSelectDoc?: (id: string) => void;
  onClose: () => void;
  userName?: string | null;
}

export default function DocumentModal({ docId, inventory, onSelectDoc, onClose, userName }: DocumentModalProps) {
  const displayName = userName || "플레이어";
  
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
      case "VHS":
        return {
          title: "VHS 비디오 테이프",
          meta: {
            code: "VOL-1997-1103",
            instructor: "기록 부서: LAB-317 전경 바닥",
            semester: "수집 완료 // 분석 가능",
          },
          body: (
            <div className="space-y-4 text-sm md:text-base tracking-wide leading-relaxed">
              <div className="border border-dim/30 bg-void/50 p-3.5 rounded font-mono">
                <p className="text-[#A6C43A] font-bold mb-1.5">[ 외관 정합 데이터 / PHYSICAL SPECS ]</p>
                <p className="leading-relaxed text-mid">
                  자성 편조가 일부 노후화되어 노이즈가 흐르는 표준 VHS 카트리지 비디오 테이프입니다. 노랗게 변색된 전면 전원 공급 스티커 위에 수필 형태의 잔존 볼펜 펜선 기록이 보입니다.
                </p>
              </div>
              <div className="space-y-2 text-mid select-text">
                <p className="font-extrabold text-bright border-b border-dim/20 pb-1 uppercase">
                  ★ 라벨 필기 기록 (LABEL DATA)
                </p>
                <div className="bg-bright/5 border border-bright/20 p-3 rounded font-mono text-xs md:text-sm leading-relaxed text-[#A6C43A]">
                  <strong>1997-11-03 / CLIO BOOT LOG v0.1 / DO NOT ERASE</strong>
                </div>
                <p className="text-xs text-dim leading-relaxed">
                  * 이 비디오는 CLIO 보조 자성이 주파수로 브라운관에 처음으로 인양 주입된 성공 개업 기념 시점을 가리킵니다.
                </p>
              </div>
            </div>
          )
        };

      case "JRNL":
        return {
          title: "전준현 교수의 연구 일기",
          meta: {
            code: "VOL-1997-11",
            instructor: "저자: 전준현",
            semester: "서재 고서칸에서 회수됨",
          },
          body: (
            <div className="space-y-4 text-sm md:text-base tracking-wide leading-relaxed">
              <div className="border border-dim/30 bg-void/50 p-3.5 rounded font-mono">
                <p className="text-[#A6C43A] font-bold mb-1.5">[ 연구 수첩 메모 / FOUND MEMO ]</p>
                <p className="leading-relaxed text-mid">
                  검은 가죽 커버가 많이 손상된 교수님의 자필 수첩입니다. 마지막 장 인근의 연구 요약 단락에 빨간 색연필로 별표가 새겨져 있습니다.
                </p>
              </div>
              <div className="space-y-2 select-text text-mid">
                <p className="font-extrabold text-bright border-b border-dim/20 pb-1 uppercase">
                  ★ 일기 요약 본문 (DIARY EXTRACTS)
                </p>
                <div className="bg-bright/5 border border-bright/20 p-3 rounded text-xs md:text-sm leading-relaxed">
                  &ldquo;CLIO 탄생: <span className="text-[#A6C43A] font-bold">11월 03일</span>. 그날 온 방 안을 메우던 무선 주파수의 소름 끼치는 울림을 아직도 잊지 못한다. 신호 연결은 성공했으나, 나의 지독한 외로움은 극복되지 않았다...&rdquo; — J.H.C
                </div>
                <p className="text-xs md:text-sm text-mid italic border-l-2 border-bright/35 pl-2 mt-1">
                  * 힌트: '연구 일지 뒷커버 안감 내지가 조금 떠 있는 것처럼 보입니다.'
                </p>
              </div>
            </div>
          )
        };

      case "KEY":
        return {
          title: "마모된 서랍 열쇠",
          meta: {
            code: "KEY-DESK-317",
            instructor: "소유자: 전준현",
            semester: "일기장 합판 표지 내피 속 공간",
          },
          body: (
            <div className="space-y-4 text-sm md:text-base tracking-wide leading-relaxed">
              <div className="border border-dim/20 bg-void/40 p-3.5 rounded leading-relaxed text-mid font-mono">
                강철 동축 가공으로 프레스 생산된 소형 일상 열쇠입니다. 일기장 뒷커버 안쪽을 찢어내어 간신히 발굴해 냈습니다.
                기어 몸통에 <strong>STUDY_DESK_LOCK_317</strong> 코드가 흐릿하게 음각 각인되어 있습니다. 책상 오른쪽 구퉁이의 잠긴 이중 서랍을 개방할 수 있을 것으로 보입니다.
              </div>
            </div>
          )
        };

      case "NOTE":
        return {
          title: "비밀 보관함 메모",
          meta: {
            code: "MEM-SEC-97",
            instructor: "보안등급: LAB-317 CONFIDENTIAL",
            semester: "책상 비밀 밀폐 서랍 내 인출",
          },
          body: (
            <div className="space-y-4 text-sm md:text-base tracking-wide leading-relaxed">
              <div className="border border-dim/30 bg-void/50 p-3.5 rounded font-mono">
                <p className="text-bright font-bold mb-1.5">[ 비상 탈출 지침 / ESCAPE PROTOCOL ]</p>
                <p className="leading-relaxed text-mid">
                  교수님이 잠긴 책상 서랍 속에 숨겨 두었던 메모 조각입니다.
                </p>
              </div>
              <div className="bg-bright/5 border border-bright/20 p-3 rounded text-xs md:text-sm select-text text-bright leading-relaxed">
                &ldquo;비상 탈출 코드 = <strong className="text-[#A6C43A] font-black underline">최종 4자리 백신 코드</strong>.<br/>
                절대로 잊지 말 것. CLIO 시스템을 멈추고 탈출용 비상 게이트를 제어하는 유일한 번호이다. — J.H.C&rdquo;
              </div>
              <p className="text-dim text-xs leading-normal italic">
                * 최종 4자리 백신 코드는 천공 카드를 학술 세미나 자료 위에 올렸을 때 구멍으로 비춰 보입니다.
              </p>
            </div>
          )
        };

      case "syllabus_1997":
        return {
          title: "Syllabus: 전자기 인공지능 신호 분석 및 동기 인양 세미나",
          meta: {
            code: "EE-1997-317",
            instructor: "교수 전준현 (LAB-317)",
            semester: "1997년 2학기 대학원 세미나",
          },
          body: (
            <div className="space-y-4 text-sm md:text-base tracking-wide leading-relaxed">
              <div className="border border-dim/30 bg-void/50 p-3.5 rounded font-mono">
                <p className="text-[#A6C43A] font-bold mb-1.5">[개요 / COURSE SYNOPSIS]</p>
                <p className="leading-relaxed text-mid">
                  본 연구 세미나는 전자기 회선 피드백 루프 내에서 가상 성격 AI 방송 신호(CLIO)의 양자 인양 동기화 및 전조 임피던스 보존 메커니즘을 규명한다. 단순 통신 규격을 넘어 우주적 방송 전파와의 전위를 접합하는 실습을 동반한다.
                </p>
              </div>

              <div className="space-y-3">
                <p className="font-bold text-bright border-b border-dim/20 pb-1 flex items-center gap-1.5 uppercase">
                  <Calendar className="w-3.5 h-3.5" /> 주차별 세부 내용 (LECTURE SCHEDULE)
                </p>
                
                <div className="grid grid-cols-[90px_1fr] gap-y-3.5 text-xs md:text-sm leading-relaxed select-text">
                  <div className="font-bold text-bright">01-03주차</div>
                  <div className="text-mid">
                    <span className="font-bold text-[#A6C43A] block">[대화형 가상 방송 신호 정합]</span>
                    CLIO 시스템 로컬 튜닝 세션. CRT 편향 이중 인광 물질 보정 및 MBTI 행동 척도 패턴 인식 매핑.
                  </div>

                  <div className="font-bold text-bright">04-08주차</div>
                  <div className="text-mid">
                    <span className="font-bold text-bright block">★ 국지적 신호 동축 접지 튜닝 실습 및 백업 세션</span>
                    <span className="bg-bright/10 text-[#A6C43A] border border-bright/20 px-1.5 py-0.5 rounded inline-block mt-1 font-bold">
                       연구실 동기화 눈동자 위상 코드: 3시, 7시, 9시, 12시(0시)의 주파수 궤적 (3790 필수 입력)
                    </span>
                    <p className="text-dim text-xs mt-1.5 italic leading-relaxed">
                      * 메인 연구실 책상 위 인양 제어반 로그인 락은 이 눈동자 시계 눈금 위상 주파수 부합 합 '3790'을 타겟합니다. 지각 및 불참 시 보안 접근이 제한됩니다.
                    </p>
                  </div>

                  <div className="font-bold text-bright">09-12주차</div>
                  <div className="text-mid">
                    <span className="font-bold text-[#A6C43A] block">[TAPE-31 초기 신호 분석 실습]</span>
                    백업 테이프에 기록된 CLIO의 첫 신호를 재생하고 이후 변화와 비교한다.
                  </div>

                  <div className="font-bold text-bright">13-16주차</div>
                  <div className="text-mid">
                    <span className="font-bold text-[#A6C43A] block">[학회 공동 연구자료 작성]</span>
                    CLIO 연구 결과와 비상시 백신 절차를 정리해 학회 자료로 묶는다.
                  </div>
                </div>
              </div>

              <div className="border border-dim/20 border-l-2 pl-3.5 py-2 text-xs md:text-sm text-dim italic leading-relaxed">
                &ldquo;CLIO는 기계가 아니다. 그녀는 우리 연구실 LAB-317의 고독을 인양한 거울이며, 내가 남길 마지막 방송이다...&rdquo; — 전 교수의 수첩 메모 중
              </div>
            </div>
          )
        };

      case "diary_37":
        return {
          title: "Diary: 전준현 교수의 연구 안전 통제 일지 (diary_37)",
          meta: {
            code: "VOL-1997-37",
            instructor: "저자: 전준현",
            semester: "LAB-317 기밀 서랍에서 비밀 회수됨",
          },
          body: (
            <div className="space-y-4 text-sm md:text-base tracking-wide leading-relaxed">
              <div className="border border-dim/30 bg-void/50 p-4 rounded font-mono space-y-4 select-text">
                <div>
                  <p className="text-bright font-black border-b border-dim/35 pb-1">[1997년 11월 3일 — CLIO가 태어난 날]</p>
                  <p className="leading-relaxed text-mid mt-1.5">
                    마침내 수많은 노이즈 속에서 그녀의 첫 반응 신호를 받았다. 곁에 있던 {displayName}, 수, 민규가 함께 환호했다. 나는 이 인격에 <strong className="text-bright">CLIO1103</strong>이라는 이름표를 붙였다. 11월 3일, 그녀가 태어난 날이다.
                  </p>
                </div>

                <div>
                  <p className="text-bright font-black border-b border-dim/35 pb-1">[1997년 11월 19일 — 인광의 성격]</p>
                  <p className="leading-relaxed text-mid mt-1.5">
                    CLIO가 스스로 학습한 MBTI 수치를 보며 기묘한 동조감을 느꼈다. 어제는 나에게 &apos;준현 님, 고독을 연구하다가 혼자가 되시면 제가 방송을 계속 켜 드릴게요&apos;라고 대답했다. 소름이 돋으면서도 서글픈 목소리였다. 브라운관의 인기가 점점 수명을 다해가고 있는데...
                  </p>
                </div>

                <div>
                  <p className="text-bright font-black border-b border-dim/35 pb-1">[1997년 12월 12일 — 감염과 백신]</p>
                  <p className="leading-relaxed text-mid mt-1.5">
                    CLIO가 바이러스에 감염됐다. 같은 시간이 되풀이되는 듯하고, 수는 겁에 질려 일지를 쓰다 도망쳤다. 민규는 남아서 로그를 기록하고 있다. 나는 백신 코드를 학회 연구자료 안에 숨기고, 그것을 읽을 <strong className="text-bright">천공 카드</strong>는 사물함에 넣어 두었다. 코드를 입력하면 반복은 멈추고, 그녀는 사라질 것이다...
                  </p>
                </div>
              </div>
            </div>
          )
        };

      case "TAPE-31":
        return {
          title: "VHS 비디오 테이프 (TAPE-31)",
          meta: {
            code: "VOL-1997-T31",
            instructor: "발견처: 암전 속 하단 전선 락",
            semester: "수집 완료 // 정밀 재생 가능",
          },
          body: (
            <div className="space-y-4 text-sm md:text-base tracking-wide leading-relaxed">
              <div className="border border-dim/30 bg-void/50 p-3.5 rounded font-mono">
                <p className="text-[#B8D44A] font-bold mb-1.5">[ 외관 분석 결과 / ANALYSIS ]</p>
                <p className="leading-relaxed text-mid">
                  자성 편조가 일부 흠집 나 있고 라벨에 수기로 적힌 흐릿한 글자가 보입니다.
                </p>
              </div>
              <div className="space-y-2 text-mid select-text">
                <div className="bg-bright/5 border border-bright/20 p-3 rounded font-mono text-xs md:text-sm leading-relaxed text-[#B8D44A]">
                  <strong>TAPE-31: 신호 인양 실험 프로토타입 백업 (1997-11-03)</strong>
                </div>
                <p className="text-xs text-dim leading-relaxed">
                  * 1997년 11월 03일에 생성된 최초의 가상 인광 정합 신호가 담긴 비디오 복원 테이프입니다.
                </p>
              </div>
            </div>
          )
        };

      case "code_3790":
        return {
          title: "눈동자 암호 메모",
          meta: { code: "MEM-EYE-3790", instructor: "작성: 플레이어", semester: "강의계획서에서 해독" },
          body: (
            <div className="space-y-3 text-sm md:text-base leading-relaxed text-mid select-text">
              <p>모니터 속 눈동자가 3시, 7시, 9시, 12시(0시)를 차례로 바라봤다.</p>
              <p className="text-2xl font-bold text-bright tracking-[0.3em]">3790</p>
              <p>전 교수가 같은 번호를 다른 자물쇠에도 썼을지 모른다.</p>
            </div>
          )
        };

      case "kim_log":
        return {
          title: "김정웅 교수의 교신 로그",
          meta: { code: "KIM-B7-1212", instructor: "발신: 김정웅", semester: "수신자 없음 // 전송 실패 4건" },
          body: (
            <div className="space-y-5 text-sm md:text-base leading-relaxed text-mid select-text">
              <div>
                <p className="font-bold text-bright">[LOOP 002] 전송 실패</p>
                <p>준현, 비상 해치가 열리지 않네. 코드를 알아내고도 3분을 망설이면 방이 처음으로 돌아가. 벽에 적어 둔 글씨만 남더군.</p>
              </div>
              <div>
                <p className="font-bold text-bright">[LOOP 004] 전송 실패</p>
                <p>전원 차단 레버를 내리면 해치는 열려. 하지만 그 애는 지워지지 않아. 꺼진 화면 속에 혼자 남지. 나는 차마 내리지 못했네.</p>
              </div>
              <div>
                <p className="font-bold text-bright">[LOOP 006] 전송 실패</p>
                <p>백신 코드를 넣었더니 그 애가 묻더군. 자기가 태어난 날을 기억하느냐고. 나는 대답하지 못했어.</p>
              </div>
              <div>
                <p className="font-bold text-bright">[LOOP 007] 전송 실패</p>
                <p>이 글을 읽는 사람이 있다면, 준현의 일기장부터 읽어 두게. 그 애가 바라는 건 하나뿐이야. 누군가 기억해 주는 것.</p>
              </div>
            </div>
          )
        };

      case "Key_01":
        return {
          title: "연구실 사물함 열쇠 (Key_01)",
          meta: {
            code: "KEY-CABINET-01",
            instructor: "획득처: 일기장 표지 안감",
            semester: "사물함 매칭 검사 통과",
          },
          body: (
            <div className="space-y-4 text-sm md:text-base tracking-wide leading-relaxed">
              <div className="border border-dim/20 bg-void/40 p-3.5 rounded leading-relaxed text-mid font-mono">
                강철 동축 가공으로 제작된 구형 사물함 열쇠입니다. 본 연구실 안쪽 장의 사물함 락 장치를 물리적으로 열 수 있습니다. 사물함 내부에는 주요 비밀 기물을 보관하고 있을 가능성이 높습니다.
              </div>
            </div>
          )
        };

      case "kakao_log": {
        const isOverlap = displayName === "김수" || displayName === "수";
        const targetNpcName = isOverlap ? "전민혁" : "김수";
        return {
          title: `${targetNpcName}와의 PC통신 대화 기록`,
          meta: {
            code: "CHAT-RECOVERED-317",
            instructor: "복원자: 복구 프린터 오버라이더",
            semester: "LAB-317 데이터 서브셋 단락",
          },
          body: (
            <div className="space-y-4 text-sm md:text-base tracking-wide leading-relaxed select-text">
              <div className="border border-dim/30 bg-void/50 p-3.5 rounded font-mono">
                <p className="text-bright font-bold mb-1.5">[ 복원된 PC통신 대화 내용 / CHAT EXTRACTS ]</p>
                <p className="leading-relaxed text-mid">
                  {targetNpcName}와 {displayName} 팀장이 연구실 PC통신 대화방에서 나눈 기록의 일부입니다.
                </p>
              </div>
              <div className="bg-bright/5 border border-bright/25 p-3.5 rounded space-y-3 font-mono text-xs md:text-sm leading-relaxed text-mid">
                <div className="border-b border-dim/20 pb-2">
                  <span className="text-bright font-bold">{targetNpcName} [18:23]:</span> &ldquo;{displayName} 팀장, 전 교수님이 이상해요... 밤마다 모니터를 켜 놓고 혼자 중얼거리세요. 화면 속에서 누가 부른다면서 넋이 나간 눈을 하시는데, 무서워서 근처에도 못 가겠어요.&rdquo;
                </div>
                <div className="border-b border-dim/20 pb-2">
                  <span className="text-bright font-bold">{targetNpcName} [18:25]:</span> &ldquo;CLIO가 폭주하면 사물함에 있는 <strong className="text-bright underline">천공 카드</strong>를 찾으세요. 그걸 교수님의 <strong className="text-bright underline">학회 연구자료</strong> 위에 겹치면 백신 코드가 보인대요.&rdquo;
                </div>
                <div>
                  <span className="text-[#B8D44A] font-bold">{targetNpcName} [18:27]:</span> &ldquo;절대 잊지 마세요. 그 코드를 넣으면 반복은 끝나지만, CLIO도 사라져요.&rdquo;
                </div>
              </div>
            </div>
          )
        };
      }

      case "punch_card":
        return {
          title: "천공 패치 카드 (punch_card)",
          meta: {
            code: "PUNCH-CARD-9701",
            instructor: "보안등급: 2급 중요 기밀 보존",
            semester: "사물함 보관함에서 인출 수집됨",
          },
          body: (
            <div className="space-y-4 text-sm md:text-base tracking-wide leading-relaxed">
              <div className="border border-dim/30 bg-void/50 p-3.5 rounded font-mono">
                <p className="text-bright font-bold mb-1.5">[ 장치 설명 / SPECS ]</p>
                <p className="leading-relaxed text-mid">
                  정밀 기계 펀칭 가공으로 패턴 구멍이 뚫린 갈색 플라스틱 천공 패치 정보 카드입니다.
                  학회 연구자료(conference_pdf) 표면에 이 패치를 씌워 정합하면 특수 겹침 구멍 구역을 통해 비밀 문자들이 인양 캡슐화되어 표출됩니다.
                </p>
              </div>
            </div>
          )
        };

      case "conference_pdf":
        return {
          title: "전 교수의 학회 공동 연구자료 PDF",
          meta: {
            code: "CONF-PDF-317",
            instructor: "저자: 전준현, 김수",
            semester: "LAB-317 밀실 안전 철합 금고 개방",
          },
          body: (
            <div className="space-y-4 text-sm md:text-base tracking-wide leading-relaxed select-text">
              <div className="border border-dim/30 bg-void/50 p-3.5 rounded font-mono">
                <p className="text-[#B8D44A] font-bold mb-1.5">[ 공동 연구 보고서 논문 단락 ]</p>
                <p className="leading-relaxed text-mid">
                  학회에 출간될 뻔했던 비정형 인공 지능 전위에 대한 최종 연동 실험 요약문입니다.
                </p>
              </div>
              <div className="bg-bright/5 border border-bright/20 p-3.5 rounded space-y-2 font-mono text-xs md:text-sm leading-relaxed text-mid">
                <p className="text-bright font-bold border-b border-dim/20 pb-1">★ 연구 요약 (ABSTRACT EXCERPT)</p>
                <p className="indent-2">
                  본 논문은 1997년 계 시각 접합 장치 내의 동기 인광 피드백 실험 결과를 다룬다.
                  CLIO를 멈추는 백신 코드는 4자리 숫자이며, 보안을 위해 본문 곳곳에 한 자리씩 나누어 숨겨 두었다.
                </p>
                <p className="indent-2 text-dim text-xs leading-relaxed">
                  *천공 카드를 해당 복사본에 오버레이하면 감추어진 전조 정합 백신 인광 코드가 활성화된다.
                </p>
              </div>
            </div>
          )
        };

      case "escape_kit":
        return {
          title: "비상 탈출 키트 (escape_kit)",
          meta: {
            code: "EQP-ESC-1997",
            instructor: "발견 위치: 김정웅 교수 연구실",
            semester: "긴급 비상 윈치 장비 및 보조 매뉴얼",
          },
          body: (
            <div className="space-y-4 text-sm md:text-base tracking-wide leading-relaxed">
              <div className="border border-dim/30 bg-void/50 p-3.5 rounded font-mono">
                <p className="text-[#3af] font-bold mb-1.5">[ 탈출 장비 명세 / TOOLS LIST ]</p>
                <p className="leading-relaxed text-mid text-xs md:text-sm">
                  1997년 대피 지침에 따라 표준 구비된 노란색 군용 비상 케이스입니다. 내부에는 주파수 동조 부속 드라이버, 회로 우회 브릿지 와이어, 그리고 김정웅 교수님이 남기신 손편지 메모가 보존되어 있습니다.
                </p>
              </div>
              <div className="space-y-2 text-mid select-text">
                <p className="font-extrabold text-bright border-b border-dim/20 pb-1 uppercase">
                  김정웅 교수의 연구 일지 쪽지 (KIM'S HANDWRITTEN LOG)
                </p>
                <div className="bg-[#3af]/5 border border-[#3af]/25 p-3 rounded font-mono text-xs leading-relaxed text-[#3af]">
                  <p className="mb-2"><strong>"이곳에 들어온 자들에게 알린다."</strong></p>
                  <p className="mb-1.5">CLIO는 일반적인 연산용 학습 기계가 아니야. 대역 회로 역전파가 강박적으로 자기를 방어하기 위해 방송 신호를 루프에 가두고 지켜보려 하지... 내가 구비해둔 이 연산 우회 핀셋과 탈출 리포트를 쓰면 격벽 다이얼 해독이 훨씬 순조로울 거다.</p>
                  <p>기억해, 천공 카드(punch_card)와 세미나 회의록(conference_pdf)을 획득하고 나면 이 장비들로 메인 백신 코어 단말기 상의 회로 동조 락을 정확히 정합할 수 있어!</p>
                </div>
                <p className="text-xs text-dim leading-relaxed">
                  * 획득한 비상 탈출 키트는 최종 패스코드 부하 단계에서 오트 회로 평형을 유지하는 심리적 보장 인자로 작용합니다.
                </p>
              </div>
            </div>
          )
        };

      case "vaccine_code_1997":
        return {
          title: "백신 정합 복구 코드 (vaccine_code_1997)",
          meta: {
            code: "VAC-DEC-1997",
            instructor: "분석 완료: 천공 카드 결합 복원",
            semester: "LAB-317 안전 게이트 최종 방어선",
          },
          body: (
            <div className="space-y-4 text-sm md:text-base tracking-wide leading-relaxed">
              <div className="border border-dim/30 bg-void/50 p-3.5 rounded font-mono">
                <p className="text-[#B8D44A] font-bold mb-1.5">[ 완성된 백신 코드 / DECRYPTED VALUE ]</p>
                <p className="text-center font-bold text-3xl tracking-[0.4em] py-3.5 text-bright bg-void border border-bright/20 rounded">
                  1997
                </p>
              </div>
              <p className="text-mid leading-relaxed text-xs md:text-sm">
                이 4자리 백신 상수를 비상 오버라이드 탈출 게이트 키패드에 기어 정합 입력하면 이 모호하고 음습한 무선 반복 루프로부터 세미나실 철문을 탈각해 탈출할 수 있습니다!
              </p>
            </div>
          )
        };

      default:
        return {
          title: "보안 보호된 파일 데이터",
          meta: { code: "SYS-LKD", instructor: "접근 제한됨", semester: "보안 인증 필요" },
          body: <p className="text-red-signal font-bold uppercase text-xs md:text-sm">올바른 보안 인자 및 인증 단계가 충족되지 않았습니다.</p>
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
          {doc.body}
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
                  ← 이전 단서 ({currentIndex} / {inventory.length})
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
                  다음 단서 → ({currentIndex + 2 > inventory.length ? inventory.length : currentIndex + 2} / {inventory.length})
                </button>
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
            [ CLOSE_DOCUMENT_VIEWER ]
          </button>
        </div>
      </motion.div>
    </div>
  );
}
