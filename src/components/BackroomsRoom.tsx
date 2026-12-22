/**
 * BackroomsRoom.tsx
 * ─────────────────────────────────────────────────────────────────
 * LAB-317 / Error Code CLIO 프로젝트 통합용
 *
 * 사용법:
 *   1. 이 파일을 프로젝트의 src/components/BackroomsRoom.tsx 로 복사
 *   2. App.tsx 에서 import 후, secret_passage / kim_study 룸 렌더링 섹션에 삽입
 *      (하단 "App.tsx 연동 가이드" 주석 참고)
 * ─────────────────────────────────────────────────────────────────
 */

import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CREATURE_IMAGE, SCENE_IMAGES } from "../assets";

// ─────────────────────────────────────────────
//  PROPS
// ─────────────────────────────────────────────
interface BackroomsRoomProps {
  roomId: "secret_passage" | "kim_study";
  threatLevel: number;
  blackout2Active: boolean;
  solvedPuzzles: string[];
  inventory: string[];
  onThreatChange: (newLevel: number) => void;
  onRoomChange: (roomId: string) => void;
  /** 퍼즐 해결 — puzzleId: "Q23" | "Q09" | "__OPEN_SAFE__" */
  onPuzzleSolved: (puzzleId: string, reward?: string) => void;
  onAddLog: (msg: string, type?: "system" | "clio" | "player") => void;
}

type ActionId = "hide_locker" | "hide_pipe" | "listen" | "observe" | "run" | "enter_lab" | "terminal" | "safe" | "escape_kit";

// ─────────────────────────────────────────────
//  WEB AUDIO
// ─────────────────────────────────────────────
function playThud() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    // 저음 충격
    const o1 = ctx.createOscillator(), g1 = ctx.createGain();
    o1.type = "sine";
    o1.frequency.setValueAtTime(72, ctx.currentTime);
    o1.frequency.exponentialRampToValueAtTime(14, ctx.currentTime + 0.65);
    g1.gain.setValueAtTime(1.5, ctx.currentTime);
    g1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    o1.connect(g1); g1.connect(ctx.destination);
    o1.start(); o1.stop(ctx.currentTime + 0.9);
    // 서브 럼블
    const o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o2.type = "triangle";
    o2.frequency.setValueAtTime(36, ctx.currentTime);
    o2.frequency.exponentialRampToValueAtTime(8, ctx.currentTime + 0.45);
    g2.gain.setValueAtTime(0.8, ctx.currentTime);
    g2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    o2.connect(g2); g2.connect(ctx.destination);
    o2.start(); o2.stop(ctx.currentTime + 0.55);
    // 충격 클릭
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.04), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.007));
    const src = ctx.createBufferSource(), bg = ctx.createGain();
    src.buffer = buf; bg.gain.value = 0.5;
    src.connect(bg); bg.connect(ctx.destination); src.start();
  } catch (_) {}
}

function playElectricFlicker() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sawtooth"; o.frequency.value = 60;
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.07, ctx.currentTime + 0.05);
    g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.8);
  } catch (_) {}
}

function playCreatureAmbient() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.0), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.25));
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = "lowpass"; flt.frequency.value = 160;
    const gn = ctx.createGain(); gn.gain.value = 0.1;
    src.connect(flt); flt.connect(gn); gn.connect(ctx.destination); src.start();
  } catch (_) {}
}

function playGunshot() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const bufSize = ctx.sampleRate * 1.5;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1000, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(10, ctx.currentTime + 1.2);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(1.8, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(320, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.15);
    oscGain.gain.setValueAtTime(2.2, ctx.currentTime);
    oscGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch (_) {}
}

// ─────────────────────────────────────────────
//  괴생명체
// ─────────────────────────────────────────────
/** 복도 끝(400, 235)에서 위협 단계만큼 커지며 다가온다. 뒤쪽의 흐린 빛이 검은 몸의 윤곽을 드러낸다. */
function Creature({ scale, opacity }: { scale: number; opacity: number }) {
  if (opacity < 0.01) return null;
  return (
    <g transform={`translate(400, 235) scale(${scale})`} style={{ opacity }}>
      <defs>
        <radialGradient id="creature-backlight">
          <stop offset="0%" stopColor="#8a9a34" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#8a9a34" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="0" cy="-60" rx="260" ry="300" fill="url(#creature-backlight)" />
      <image className="creature-sway" href={CREATURE_IMAGE} x="-207" y="-310" width="413" height="620" style={{ imageRendering: "pixelated" }} />
    </g>
  );
}

function RoomImage({ href, darkness }: { href: string; darkness: number }) {
  return (
    <>
      <image href={href} width="800" height="480" preserveAspectRatio="none" style={{ imageRendering: "pixelated" }} />
      <rect width="800" height="480" fill="#000" opacity={darkness} style={{ transition: "opacity 0.6s" }} />
    </>
  );
}

/** 전력이 끊겼을 때 유일하게 빛나는 배전함 */
function Breaker({ x, y, onReset }: { x: number; y: number; onReset?: () => void }) {
  return (
    <g className="cursor-pointer" role="button" tabIndex={0} aria-label="비상 배전반 레버" onClick={onReset} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") onReset?.(); }}>
      <rect x={x - 38} y={y - 45} width="76" height="90" fill="#0b0504" stroke="#7a1408" strokeWidth="3" />
      <rect x={x - 26} y={y - 33} width="52" height="66" fill="#1a0a06" />
      <rect x={x - 4} y={y - 26} width="8" height="36" fill="#6b5a3a" />
      <rect x={x - 13} y={y + 4} width="26" height="13" fill="#ff3a20" className="animate-pulse" />
      <rect x={x - 62} y={y + 54} width="124" height="24" fill="rgba(0,0,0,0.85)" stroke="#7a1408" />
      <text x={x} y={y + 71} fill="#ff7a66" fontSize="13" textAnchor="middle" fontWeight="bold">비상 배전반 레버</text>
    </g>
  );
}

// ─────────────────────────────────────────────
//  지하 비밀 통로 SVG — 백룸 스타일
// ─────────────────────────────────────────────
interface SecretPassageSVGProps {
  threatLevel: number;
  needsPowerReset?: boolean;
  onPowerReset?: () => void;
}

function SecretPassageSVG({ threatLevel, needsPowerReset, onPowerReset }: SecretPassageSVGProps) {
  return (
    <>
      <RoomImage href={SCENE_IMAGES.corridor} darkness={needsPowerReset ? 0.88 : Math.min(0.5, threatLevel * 0.09)} />
      {needsPowerReset && <Breaker x={520} y={225} onReset={onPowerReset} />}
    </>
  );
}

// ─────────────────────────────────────────────
//  김정웅 교수 연구실 SVG — 백룸 버전
// ─────────────────────────────────────────────
function KimStudySVG({ needsPowerReset, onPowerReset }: { needsPowerReset: boolean; onPowerReset: () => void }) {
  return (
    <>
      <RoomImage href={SCENE_IMAGES.kimStudy} darkness={needsPowerReset ? 0.88 : 0} />
      {/* 벽에 붙은 쪽지: 백신 단서 */}
      <g opacity={needsPowerReset ? 0.15 : 1} transform="rotate(5 600 150)">
        <rect x="556" y="118" width="96" height="64" fill="#a89a3c" />
        <text x="604" y="139" fill="#241d06" fontSize="14" textAnchor="middle" fontWeight="bold">VIRUS</text>
        <text x="604" y="156" fill="#241d06" fontSize="12" textAnchor="middle">= CLIO 감염</text>
        <text x="604" y="173" fill="#241d06" fontSize="11" textAnchor="middle">— J.H.C</text>
      </g>
      {needsPowerReset && <Breaker x={716} y={165} onReset={onPowerReset} />}
    </>
  );
}

// ─────────────────────────────────────────────
//  REACTION TEXTS
// ─────────────────────────────────────────────
const RX: Record<string, string[]> = {
  listen_0: ["멀리서 물방울 소리. 환기 덕트의 진동."],
  listen_1: ["끌리는 소리. 젖은 것이 콘크리트 위를 미끄러지는 소리."],
  listen_2: ["축축한 마찰음. 규칙적이고 천천히. 왼쪽 어딘가.", "냄새가 납니다. 달콤하고 역한 발효 냄새."],
  listen_3: ["공기를 흡입하는 소리. 너무 가깝습니다.", "바닥이 끈적거립니다. 조금 전까지는 아니었습니다."],
  listen_4: ["침묵. 그 자체가 두렵습니다.", "그것의 존재가 만들어내는 압도적인 정적."],
  observe_0: ["좁은 지하 통로. 배관과 콘크리트 벽. 습한 공기."],
  observe_1: ["바닥에 끈적한 흔적. 직경 45cm 정도의 점액질 자국."],
  observe_2: ["복도 끝에 — 뭔가 서 있습니다.", "천장에 닿을 만큼 큰. 검고 가느다란 것들이 여럿."],
  observe_3: ["그것에는 눈이 없습니다.", "하지만 당신을 향하고 있습니다.", "상체는 금속이 구겨진 것처럼."],
  hide_ok: ["숨을 멈춥니다.", "공기의 흐름이 멀어집니다."],
  hide_fail: ["너무 가깝습니다. 이미 감지되었습니다."],
  run: ["발소리가 복도에 울립니다. 그것도 — 움직이기 시작했습니다."],
};

function rx(key: string): string {
  const arr = RX[key];
  if (!arr?.length) return "";
  return arr[Math.floor(Math.random() * arr.length)];
}

// ─────────────────────────────────────────────
//  MAIN COMPONENT
// ─────────────────────────────────────────────
export default function BackroomsRoom({
  roomId, threatLevel, blackout2Active,
  solvedPuzzles, inventory,
  onThreatChange, onRoomChange, onPuzzleSolved, onAddLog,
}: BackroomsRoomProps) {

  const [blackoutOpacity, setBlackoutOpacity] = useState(0);
  const [blackoutPhase, setBlackoutPhase] = useState<"idle" | "running">("idle");
  const [sfxShown, setSfxShown] = useState(false);
  const [creatureReady, setCreatureReady] = useState(false);
  const [needsPowerReset, setNeedsPowerReset] = useState(false);
  const [mouseCoords, setMouseCoords] = useState({ x: 400, y: 240 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const x = ((e.clientX - rect.left) / rect.width) * 800;
    const y = ((e.clientY - rect.top) / rect.height) * 480;
    setMouseCoords({ x, y });
  };
  const [isAmbushActive, setIsAmbushActive] = useState(false);
  const [reaction, setReaction] = useState<string | null>(null);
  const rxTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [encounterResult, setEncounterResult] = useState<string | null>(null);

  const handleEncounterChoice = (choiceNum: number) => {
    playElectricFlicker();
    if (choiceNum === 1) {
      const nextTh = Math.min(5, threatLevel + 2);
      onThreatChange(nextTh);
      if (nextTh >= 5) {
        setEncounterResult(`[긴급 기습: 위협 임계치 도달!] \n\n기동 중 소음 축적으로 결국 괴생명체가 당신 바로 뒤까지 육박해 덮쳤습니다! 숨막히는 순간, 낡은 장비 랙이 바닥에 쏟아지며 그 속에 잠들어 있던 수동 보안 리볼버 권총이 발밑에 강하게 떨어졌습니다!\n\n당신은 총을 집어 들고 떨리는 방아쇠를 움켜쥐어 — 탕! 탕! 격렬하게 연사했습니다!\n\n탄환이 괴물의 촉수 코어에 꽃히고 시뻘건 섬광이 일어납니다! 끼에헤에엑—! 기분 나쁜 소리와 함께 괴생명체는 통로 파이프 뒤로 미끄러지듯 서둘러 퇴각했습니다! 위기에서 격퇴하여 살아남았습니다!\n\n(위협 레벨이 안전한 수준인 LEVEL 2로 회복되었습니다!)`);
        onAddLog("[보안 생존] 다가오는 생명체를 수동 리볼버로 격퇴했습니다!", "system");
        onThreatChange(2);
      } else {
        setEncounterResult(`[문 손잡이를 무리하게 조작함]\n\n연구실 방문을 억지로 열려 소음을 감행했습니다! [SFX: 철컥철컥!]\n\n하지만 잠겨버린 철문에 걸린 위상 래치가 심한 금속성 울림소리를 동조시키고 맙니다! 이 자극적인 울림에 괴생명체(Bacteria-Class Entity)가 당신의 전하 위치를 완벽하게 고립 포착합니다! 위협 지수가 위험 수치로 누적됩니다 (+2).\n\n(현재 위협 수준: LEVEL ${nextTh}/5)\n\n어서 숨을 엄폐할 통로 사물함을 물색하거나(아래 사물함 은신 클릭) 정숙하게 귀 기울여 판단해 보십시오!`);
        onAddLog(`[위기 상승] 무리한 진입 소동으로 괴물이 한걸음 더 다가왔습니다.`, "system");
      }
    } else {
      const nextTh = Math.max(0, threatLevel - 1);
      onThreatChange(nextTh);
      setEncounterResult(`[동작 무정력 상태 돌입 및 호흡 억제]\n\n조용히 발을 멈추고 숨결의 산하량을 억제하며 기다립니다. [SFX: 쉭쉭거리는 기류...]\n\n차가운 암전 복도의 습기 분율이 변동하고, 보이지 않는 반투명 위족 복합체 점액 덩어리가 서서히 벽면 타일을 타고 당신 옆 1.5미터 앞까지 기어가며 발산하는 심장박동 기류를 미세하게 선회합니다. 하지만 소음 신호가 없자 유기체는 이내 문 고리 위에서 물러나 천장의 어둡고 끈적끈적한 도관 내부로 미끄러져 사라집니다. 위협 수준이 감소합니다 (-1).\n\n(현재 위협 수준: LEVEL ${nextTh}/5)\n\n기괴한 물체는 이제 천장 도관 내부로 비껴났습니다! 위협 지수가 낮을(LEVEL 1 이하) 때 안전히 통제 하에 복귀하려면 아래 '연구실 외부 진입' 버튼을 눌러 교수의 서재 연구실 안으로 전사할 수 있습니다.`);
      onAddLog("동작 정지 및 음소거 대응을 통해 위기를 비껴갔습니다.", "system");
    }
  };

  const handleEncounterSubAction = (action: string) => {
    if (action === "listen") {
      const k = `listen_${Math.min(threatLevel, 4)}`;
      const text = rx(k);
      setEncounterResult(`[공기 청취 결과]\n\n${text}`);
      onAddLog(`[청취] ${text}`, "system");
      if (threatLevel >= 3) playCreatureAmbient();
    } else if (action === "observe") {
      const k = `observe_${Math.min(threatLevel, 3)}`;
      const text = rx(k);
      setEncounterResult(`[시각 관찰 결과]\n\n${text}`);
      onAddLog(`[관측] ${text}`, "system");
    } else if (action === "hide") {
      const nextTh = Math.max(0, threatLevel - 1);
      onThreatChange(nextTh);
      setEncounterResult(`[기지 통로 캐비닛 사물함 은신]\n\n당신은 주위를 더듬거리다 복도 모퉁이에 반쯤 찌그러진 부식된 사물함을 발견하고 몸을 비좁게 밀어 넣습니다. [SFX: 스스스...]\n\n잠시 후, 문틈 너머 바닥에 누런 반투명 위족의 실체들이 끈적한 점포를 흘리며 미끄러지듯 스쳐 지나갑니다. 괴생명체(Bacteria-Class Entity)가 사물함의 좁은 표면적에서 관심의 임계선을 생략하고 반대쪽 배후선으로 철류합니다. 위협 강도가 완화되었습니다 (-1).\n\n(현재 위협 수준: LEVEL ${nextTh}/5)`);
      onAddLog("사물함 캐비닛으로 회피하여 유기체를 완벽히 따돌렸습니다.", "system");
    } else if (action === "enter") {
      if (threatLevel <= 1) {
        onRoomChange("kim_study");
        onAddLog("연구실 문을 통제 개방하고 내부로 무사 진입했습니다.", "system");
      } else {
        setEncounterResult("[진입 실패: 위협 과다] 아직 주변에 기이한 위족 소음(Threat Level >= 2)이 과도하게 소용돌이치고 있어서 문을 거칠게 열 수 없습니다! 먼저 '자리에 멈춰 숨을 참는다'를 선택해 완화해 주십시오.");
      }
    }
  };

  const showRx = useCallback((text: string) => {
    setReaction(text);
    if (rxTimer.current) clearTimeout(rxTimer.current);
    rxTimer.current = setTimeout(() => setReaction(null), 3400);
  }, []);

  // 전원 복구 전역 상태 동기화
  useEffect(() => {
    if (solvedPuzzles.includes("POWER_RESTORED")) {
      setBlackoutOpacity(0);
      setNeedsPowerReset(false);
      setBlackoutPhase("idle");
      setCreatureReady(true);
    }
  }, [solvedPuzzles]);

  // 위협 레벨 5 도달 시 기습 위기 돌입
  useEffect(() => {
    if (threatLevel >= 5) {
      setIsAmbushActive(true);
    } else {
      setIsAmbushActive(false);
    }
  }, [threatLevel]);

  // 블랙아웃 시퀀스
  useEffect(() => {
    if (solvedPuzzles.includes("POWER_RESTORED")) return;
    if (!blackout2Active || blackoutPhase !== "idle") return;
    setBlackoutPhase("running");

    (async () => {
      playElectricFlicker();
      for (let i = 0; i < 5; i++) {
        setBlackoutOpacity(0.93);
        await ms(72);
        setBlackoutOpacity(0.06);
        await ms(60 + Math.random() * 82);
      }
      setBlackoutOpacity(1);
      await ms(720);
      playThud();
      setSfxShown(true);
      onAddLog("[SFX: 쿵] — 지하 통로 어딘가에서 묵직한 충격음. 보조 전력이 차단되었습니다.", "system");
      await ms(1400);
      setSfxShown(false);
      setNeedsPowerReset(true);
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blackout2Active, solvedPuzzles]);

  const handlePowerReset = async () => {
    if (!needsPowerReset) return;
    playElectricFlicker();
    playThud();
    onAddLog("수동 전원 레버를 작동했습니다. 스파크 현상과 함께 비상 발전기가 회전합니다!", "player");

    // Flickering back to life
    for (let i = 0; i < 4; i++) {
      setBlackoutOpacity(0.9);
      await ms(60);
      setBlackoutOpacity(0.18);
      await ms(80);
    }

    // Smoothly restore
    for (let o = 80; o >= 0; o -= 10) {
      setBlackoutOpacity(o / 100);
      await ms(30);
    }
    setBlackoutOpacity(0);
    setNeedsPowerReset(false);
    setBlackoutPhase("idle");
    setCreatureReady(true);
    onThreatChange(2);
    onPuzzleSolved("POWER_RESTORED"); // Save power status persistently
    playCreatureAmbient();
    onAddLog("붉은색 보조 조명이 깜빡이며 복도로 빛이 돌아옵니다.", "system");
    onAddLog("달콤하고 역한 냄새. 환기구 너머로 길고 검은 촉수가 흔들리는 듯한 이질적인 형체가 모습을 보입니다.", "system");
  };

  // 생명체 스케일
  const SCALES = [0.001, 0.09, 0.20, 0.38, 0.68, 1.08];
  const cScale = creatureReady ? SCALES[Math.min(threatLevel, 5)] : 0.001;
  const cOpacity = creatureReady ? (threatLevel > 0 ? Math.min(1, 0.45 + threatLevel * 0.15) : 0) : 0;
  const vigOpacity = threatLevel >= 3 ? (threatLevel - 2) * 0.21 : 0;
  const locked = blackoutPhase !== "idle" || needsPowerReset || isAmbushActive;

  const handleFireRevolver = async () => {
    playGunshot();
    onAddLog("[전투 생존] 절체절명의 사투 끝에 떨리는 손으로 낡은 리볼버 방아쇠를 움켜쥐어 당겼습니다!", "player");
    onAddLog("[SFX: 타아아앙!] — 폭발적인 총격 쇳소리와 가스 연이 기지 통각을 흔듭니다.", "system");
    setIsAmbushActive(false);
    onThreatChange(2); // 위협도를 2로 급격히 완화하여 안착시킵니다.
    onPuzzleSolved("CREATURE_REPELLED");
    onAddLog("끼에에에엑—! 명중했습니다! 탄환이 코어 부위의 고온 고압 축적 발광 단백 배아를 관통하자 기괴한 주파수의 파열 단말 비명을 내지르며, 길고 질긴 검은 촉수 구체는 사방으로 어두운 체액을 뿜어대면서 우회 배관 깊은 어둠 속으로 서둘러 소리치며 퇴각해 도망쳤습니다!", "system");
    showRx("명중! 괴생명체가 심각한 부상을 입고 심연의 배관 라인 깊은 곳으로 완전 격퇴되어 도망쳤습니다!");
  };

  // 행동 핸들러
  async function handleAction(id: ActionId) {
    if (locked) return;

    switch (id) {
      case "hide_locker":
        if (threatLevel <= 3) {
          onThreatChange(Math.max(0, threatLevel - 1));
          showRx(rx("hide_ok"));
          onAddLog("사물함 뒤에 숨습니다. 공기 흐름이 멀어집니다.", "player");
        } else {
          onThreatChange(Math.min(5, threatLevel + 1));
          showRx(rx("hide_fail"));
          onAddLog("이미 너무 가깝습니다.", "player");
        }
        break;

      case "hide_pipe":
        showRx("파이프가 삐걱거립니다...");
        onAddLog("파이프 뒤에 숨으려 합니다. 소음이 납니다.", "player");
        onThreatChange(Math.min(5, threatLevel + 1));
        break;

      case "listen": {
        const k = `listen_${Math.min(threatLevel, 4)}`;
        const t = rx(k);
        showRx(t);
        onAddLog(`[청취] ${t}`, "system");
        if (threatLevel >= 3) playCreatureAmbient();
        break;
      }

      case "observe": {
        const k = `observe_${Math.min(threatLevel, 3)}`;
        const t = rx(k);
        showRx(t);
        onAddLog(`[관찰] ${t}`, "system");
        break;
      }

      case "run":
        if (roomId === "kim_study") {
          if (!solvedPuzzles.includes("CREATURE_REPELLED")) {
            onAddLog("[탈출 봉쇄] 문을 열어 복도로 나가 도망치려 했으나, 복도 천장에 똬리를 튼 검은 촉수 덩어리가 쉭쉭거리는 기괴한 점액성 비명과 함께 문 앞을 빈틈없이 가로막아 서고 당신을 강하게 뒤로 내팽개쳤습니다!", "system");
            onAddLog("생명체의 포위망을 돌파하지 못하면 이 방에서 살아나갈 수 없습니다! 도망치는 것은 불가능하며 생명체와 맞서 물리쳐야 합니다!", "system");
            onThreatChange(5); // 즉시 엠버쉬 위기(전투)에 진입합니다!
            break;
          }
          onRoomChange("secret_passage");
          break;
        }
        showRx(rx("run"));
        onAddLog("전력으로 달립니다. 발소리가 울립니다.", "player");
        playThud();
        onThreatChange(Math.min(5, threatLevel + 2));
        break;

      case "enter_lab":
        if (threatLevel > 2) {
          showRx("위협 레벨이 너무 높습니다. 먼저 숨거나 기다리세요.");
          onAddLog("위협 레벨이 높아 연구실 진입 불가.", "system");
          break;
        }
        onAddLog("연구실 문을 힘겹게 밀어 열고 주위를 경계하며 기지로 들어갑니다.", "player");
        onRoomChange("kim_study");
        // Maintain threat level when going inside so it builds up from here
        break;

      case "terminal":
        if (!solvedPuzzles.includes("Q23")) {
          onPuzzleSolved("Q23", "kim_log");
          showRx("터미널에서 김정웅 교수의 격리 로그를 추출했습니다.");
          onAddLog("폐 터미널 — kim_log 데이터 추출에 성공했습니다.", "clio");
          
          const nextTh = Math.min(4, threatLevel + 1);
          if (nextTh > threatLevel) {
            onThreatChange(nextTh);
            onAddLog("[위협 상승] 쿵...! 연구실 외부 통로 어둠 속에서 축축하고 무거운 무언가가 바닥을 짚는 거친 진동이 감지됩니다.", "system");
          }
        } else {
          showRx("이미 데이터를 수집했습니다.");
        }
        break;

      case "safe":
        if (!solvedPuzzles.includes("Q23")) {
          showRx("먼저 터미널을 확인하세요.");
          break;
        }
        onPuzzleSolved("__OPEN_SAFE__");
        
        const nextTh2 = Math.min(4, threatLevel + 1);
        if (nextTh2 > threatLevel) {
          onThreatChange(nextTh2);
          onAddLog("[위협 상승] 복도 천장 배관이 쥐어짜이듯 삐걱대며 찌그러지는 쇳소리가 진동합니다. 발효 냄새가 문틈으로 스며듭니다.", "system");
        }
        break;

      case "escape_kit":
        if (!inventory.includes("escape_kit")) {
          onPuzzleSolved("escape_kit");
          showRx("비상 탈출 키트(escape_kit)를 획득했습니다!");
          onAddLog("획득: 김정웅 교수의 비상 탈출 키트 (escape_kit)", "system");
          
          const nextTh3 = Math.min(4, threatLevel + 1);
          if (nextTh3 > threatLevel) {
            onThreatChange(nextTh3);
          }
          onAddLog("[위협 고조] 쿠구구궁! 쇠사슬이 끌리는 듯한 불이익 충격음과 함께 기괴한 다중 숨소리가 연구실 문 바로 너머까지 당도했습니다. 지체 없이 탈출해야 합니다!", "system");
        } else {
          showRx("이미 탈출 키트를 획득했습니다.");
        }
        break;
    }
  }

  // 전역 버튼 규칙이 !important라서 여기서도 같은 강도로 지정해야 어두운 배경에서 읽힌다
  const BTN: Record<string, string> = {
    green: "bg-black/80! border-(--ph-bright)/60! text-(--ph-bright)!",
    red:   "bg-black/80! border-red-600! text-red-300!",
    amber: "bg-black/80! border-[#E8B84A]/60! text-[#F0CC74]!",
    blue:  "bg-black/80! border-(--ph-bright)/60! text-(--ph-bright)!",
  };

  type Btn = { id: ActionId; label: string; sub?: string; x: number; y: number; clr: string; dis?: boolean };

  const btns: Btn[] = roomId === "secret_passage" ? [
    { id: "hide_locker", label: "사물함에 숨기", sub: "위협 -1", x: 5, y: 56, clr: "green" },
    { id: "hide_pipe",   label: "파이프 뒤",    sub: "불안정",   x: 24, y: 40, clr: "amber" },
    { id: "listen",      label: "귀 기울이기",                   x: 10, y: 84, clr: "amber" },
    { id: "observe",     label: "자세히 보기",                   x: 40, y: 84, clr: "amber" },
    { id: "run",         label: "도주",          sub: "위협 +2", x: 72, y: 84, clr: "red" },
    {
      id: "enter_lab",
      label: "연구실로",
      sub: threatLevel <= 2 ? "진입 가능" : "위협 너무 높음",
      x: 83, y: 62,
      clr: threatLevel <= 2 ? "green" : "red",
    },
  ] : [
    { id: "terminal", label: "폐 터미널",    sub: solvedPuzzles.includes("Q23") ? "완료" : "접속", x: 44, y: 63, clr: "green", dis: solvedPuzzles.includes("Q23") },
    { id: "safe",     label: "금고",          sub: !solvedPuzzles.includes("Q23") ? "터미널 먼저" : "증거 장착", x: 11, y: 68, clr: "green", dis: !solvedPuzzles.includes("Q23") || solvedPuzzles.includes("Q09") },
    { id: "escape_kit", label: "비상 탈출 키트", sub: inventory.includes("escape_kit") ? "획득완료" : "수집하기", x: 73, y: 69, clr: "amber", dis: inventory.includes("escape_kit") },
    { id: "run",      label: "← 통로로 복귀",                       x: 85, y: 38, clr: "blue" },
  ];

  return (
    <div className="relative w-full h-full select-none" onMouseMove={handleMouseMove}>
      {/* SVG 뷰포트 */}
      <svg viewBox="0 0 800 480" className="w-full h-full font-mono animate-fade-in">
        {roomId === "secret_passage"
          ? <SecretPassageSVG threatLevel={threatLevel} needsPowerReset={needsPowerReset} onPowerReset={handlePowerReset}/>
          : <KimStudySVG needsPowerReset={needsPowerReset} onPowerReset={handlePowerReset}/>
        }
        {/* 생명체 */}
        {roomId === "secret_passage" && (
          <Creature scale={cScale} opacity={cOpacity}/>
        )}
        {/* 비네트 */}
        {vigOpacity > 0 && (
          <>
            <defs>
              <radialGradient id="vig" cx="50%" cy="50%" r="50%">
                <stop offset="38%" stopColor="transparent"/>
                <stop offset="100%" stopColor={`rgba(72,0,0,${vigOpacity})`}/>
              </radialGradient>
            </defs>
            <rect x="0" y="0" width="800" height="480" fill="url(#vig)" pointerEvents="none"/>
          </>
        )}
        {/* 스캔라인 */}
        <defs>
          <pattern id="sl" patternUnits="userSpaceOnUse" width="2" height="4">
            <rect width="2" height="2" fill="black" opacity="0.45"/>
          </pattern>
        </defs>
        <rect x="0" y="0" width="800" height="480" fill="url(#sl)" opacity="0.038" pointerEvents="none"/>
      </svg>

      {/* 2차 암전 복구 시 손전등 시각 효과 */}
      {needsPowerReset && (
        <>
          {/* Layer A: Backdrop Blur for out-of-focus darkness */}
          <div 
            className="absolute inset-0 z-40 pointer-events-none transition-all duration-75"
            style={{
              backdropFilter: 'blur(4px)',
              WebkitBackdropFilter: 'blur(4px)',
              WebkitMaskImage: `radial-gradient(circle 160px at ${(mouseCoords.x / 800) * 100}% ${(mouseCoords.y / 480) * 100}%, transparent 65%, black 100%)`,
              maskImage: `radial-gradient(circle 160px at ${(mouseCoords.x / 800) * 100}% ${(mouseCoords.y / 480) * 100}%, transparent 65%, black 100%)`
            }}
          />
          {/* Layer B: Dark Vignette and Flashlight Light Beam Glow */}
          <div 
            className="absolute inset-0 z-40 pointer-events-none transition-all duration-75"
            style={{
              background: `radial-gradient(circle 200px at ${(mouseCoords.x / 800) * 100}% ${(mouseCoords.y / 480) * 100}%, rgba(245, 235, 180, 0.18) 0%, rgba(200, 180, 110, 0.1) 50%, rgba(10, 12, 16, 0.72) 75%, rgba(2, 3, 5, 0.99) 98%)`,
            }}
          />
        </>
      )}

      {/* 블랙아웃 오버레이 */}
      <div className="absolute inset-0 bg-black pointer-events-none z-40 transition-opacity duration-200"
        style={{ opacity: needsPowerReset ? 0 : blackoutOpacity }}/>

      {/* SFX 텍스트 */}
      <AnimatePresence>
        {sfxShown && (
          <motion.div
            initial={{ opacity: 0, scale: 0.82 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center z-50 pointer-events-none"
          >
            <div className="text-center space-y-3">
              <div className="text-white font-black text-2xl tracking-[0.4em] bg-red-950/82 px-6 py-3 rounded border-l-4 border-red-600">
                ████ [BLACKOUT_2] ████
              </div>
              <div className="text-green-300 font-mono text-sm italic bg-black/82 px-4 py-2 rounded">
                [ SFX : 쿵 ]
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 클릭 행동 버튼 */}
      {!locked && (
        <div className="absolute inset-0 pointer-events-none z-20">
          {btns.map((b) => (
            <button
              key={b.id}
              disabled={b.dis}
              onClick={() => handleAction(b.id)}
              className={`absolute pointer-events-auto px-2 py-1 md:px-2.5 md:py-1.5 rounded border
                text-[11px] font-bold font-mono whitespace-nowrap
                transition-all active:scale-95 shadow-lg cursor-pointer
                ${b.dis
                  ? "bg-black/75! text-(--ph-mid)! cursor-not-allowed"
                  : BTN[b.clr]
                }`}
              style={{
                ...(b.x > 80 ? { right: "2%" } : { left: `${b.x}%` }), top: `${b.y}%`,
                transform: "translateY(-50%)",
                backdropFilter: "blur(2px)",
              }}
            >
              {b.label}
              {b.sub && <span className="hidden md:block text-[10px] opacity-80 font-normal">{b.sub}</span>}
            </button>
          ))}
        </div>
      )}

      {/* 위협 레벨 인디케이터 */}
      <div className="absolute top-2 right-3 z-30 flex items-center gap-2 bg-black/72 px-2.5 py-1.5 rounded border border-zinc-800 font-mono">
        <span className="text-[9px] text-zinc-500 uppercase tracking-wider">위협</span>
        <div className="flex gap-0.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className={`w-3 h-3 rounded-sm transition-colors ${
              i < threatLevel
                ? threatLevel <= 2 ? "bg-yellow-600" : threatLevel <= 3 ? "bg-orange-600" : "bg-red-600 animate-pulse"
                : "bg-zinc-800"
            }`}/>
          ))}
        </div>
        <span className={`text-[10px] font-black ${
          threatLevel >= 4 ? "text-red-400 animate-pulse" : threatLevel >= 2 ? "text-yellow-500" : "text-zinc-500"
        }`}>{threatLevel}/5</span>
      </div>

      {/* 반응 텍스트 팝업 */}
      <AnimatePresence>
        {reaction && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="absolute bottom-16 left-1/2 -translate-x-1/2 z-30
              max-w-sm bg-black/92 border border-zinc-700 px-4 py-2.5
              rounded font-mono text-xs text-zinc-300 text-center shadow-xl
              pointer-events-none whitespace-pre-wrap"
            style={{ backdropFilter: "blur(4px)" }}
          >
            {reaction}
          </motion.div>
        )}
      </AnimatePresence>



      {/* 기습 위기 극비 격퇴 이벤트 오버레이 */}
      {isAmbushActive && (
        <div className="max-md:fixed absolute inset-0 bg-[#1a0202] overflow-hidden z-50 max-md:z-[9000] flex flex-col items-center md:items-end justify-end md:justify-center p-4 md:p-6 text-center font-mono select-none">
          <img src={CREATURE_IMAGE} alt="" className="creature-sway absolute left-1/2 md:left-[26%] -top-[4%] -translate-x-1/2 h-[75%] md:h-[150%] max-w-none brightness-150 [image-rendering:pixelated] pointer-events-none" />
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="max-w-sm w-full space-y-4 border-2 border-red-500 bg-black/85 p-5 rounded-lg shadow-[0_0_35px_rgba(239,68,68,0.4)] relative overflow-hidden"
          >
            {/* 붉은 비상 조명 스윕 애니메이션 자국 */}
            <div className="absolute inset-0 bg-gradient-to-r from-red-600/5 via-transparent to-red-600/5 animate-pulse pointer-events-none" />
            
            <div className="space-y-2">
              <div className="text-red-500 font-black text-base tracking-[0.25em] animate-bounce flex items-center justify-center gap-2">
                AMBUSH_CRITICAL_BREACH
              </div>
              <div className="text-[10px] text-zinc-400 uppercase tracking-widest">
                심연의 유기체가 전신을 결박하여 고립시켰습니다!
              </div>
            </div>

            <div className="border border-red-900/60 bg-red-950/20 p-4 rounded text-left space-y-3">
              <p className="text-xs text-zinc-300 leading-relaxed">
                성급한 소음 혹은 한계치의 접근으로 인해 괴생명체가 당신을 포위하고 숨통을 조여옵니다! 검은 점액질 촉수들이 발목을 강하게 옭아매고, 체감이 붉게 페이즈 아웃됩니다...
              </p>
              <p className="text-xs text-red-400 font-bold leading-relaxed">
                그 절체절명의 찰나, 파괴된 연구용 장비 선반 틈새에서 구형 <span className="underline">철제 실탄 리볼버(Revolver) 권총</span>이 발밑으로 철커덕 떨어졌습니다! 생명체의 심장부 발광 코어를 조준하십시오!
              </p>
            </div>

            <div className="pt-2 flex flex-col items-center justify-center space-y-4">
              <button
                onClick={handleFireRevolver}
                className="relative group px-8 py-5 rounded border-2 border-red-500 bg-red-950/60 text-white 
                  hover:bg-red-800 hover:border-red-400 hover:scale-105 transition-all duration-200
                  active:scale-95 shadow-[0_0_25px_rgba(239,68,68,0.5)] focus:outline-none cursor-pointer"
              >
                <div className="text-sm font-black tracking-widest uppercase mb-1 flex items-center justify-center gap-2">
                  [ 괴생명체 코어 조준 사격 ]
                </div>
                <div className="text-[8px] text-zinc-300 font-normal">
                  PULL TRIGGER TO FIRE SOLID-CORE SPECIAL AMMUNITION
                </div>
                {/* 비주얼 핑 애니메이션 */}
                <div className="absolute inset-0 border-2 border-red-400 rounded opacity-0 group-hover:animate-ping pointer-events-none" />
              </button>
              
              <div className="text-[9px] text-zinc-500 uppercase tracking-widest">
                당신에겐 단 한 발의 생존 격퇴 기회만 주어집니다!
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* [BLACKOUT_2] Full-screen Narrative Terminal Overlay */}
      {roomId === "secret_passage" && blackout2Active && !solvedPuzzles.includes("POWER_RESTORED") && !encounterResult && (
        <div className="max-md:fixed absolute inset-0 bg-black/95 z-40 max-md:z-[9000] overflow-y-auto flex flex-col items-center justify-center-safe p-4 text-center select-text font-mono">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(72,12,12,0.15)_0%,rgba(0,0,0,0.98)_100%)] pointer-events-none" />
          
          <motion.div 
            initial={{ opacity: 0, y: 15 }} 
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-2xl border border-zinc-800 bg-zinc-950/90 rounded-lg p-5 md:p-7 space-y-5 shadow-2xl relative"
          >
            {/* Warning top rail */}
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2 text-zinc-500">
              <span className="text-[9px] tracking-widest text-[#B8D44A] font-black animate-pulse">● SIGNAL_INTERCEPT_ACTIVE</span>
              <span className="text-[9px] font-mono tracking-widest">SUB_ROOM: PASSAGE_317</span>
            </div>

            {/* Immersive prose screen */}
            <div className="text-left space-y-3.5 select-text">
              <div className="text-[#A6C43A] font-black text-xs tracking-[0.3em] uppercase">
                ████ [BLACKOUT_2: 두 번째 정전 위기] ████
              </div>

              <div className="text-zinc-500 text-[10px] leading-relaxed border-l-2 border-zinc-700 pl-3">
                복도의 비상 발전 지수가 급격히 하강하며, 일순간에 모든 방향의 주 조명이 일괄 파쇄되었습니다.
                짙어지는 냉기와 함께 어둠의 밀도가 수축하기 시작합니다...
              </div>

              <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed font-semibold tracking-wide">
                코를 찌르는 냄새가 납니다. 발효된 유기물, 그리고 뭔가 달콤한 것.
                바닥이 — 조금 전까지는 분명 건조했던 바닥이 — 발밑에서 끈적거립니다.
              </p>

              <p className="text-[11px] text-zinc-450 leading-relaxed font-normal">
                왼쪽 주위 배관 어둠 속에서 무언가가 은밀하게 움직였습니다.
                소리가 들린 것은 아니지만, 차디찬 공기의 압밀 기류가 비대칭적으로 소용돌이칩니다.
                연구실 철문 손잡이가 당신 손끝에서 가까스로 냉기를 발산하고 있습니다.
              </p>
            </div>

            {/* Choices section */}
            <div className="space-y-2.5 pt-1">
              <div className="text-[9px] text-zinc-500 font-extrabold uppercase tracking-widest text-left">
                [ 행동 선택 / DISCOVERY ACTIONS ]
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleEncounterChoice(1)}
                  className="w-full text-left p-3 border border-red-900/60 bg-red-950/25 hover:bg-red-950/45 hover:border-red-500 text-red-200 text-xs rounded transition-all active:scale-[0.98] group cursor-pointer"
                >
                  <div className="font-extrabold text-[#B8D44A] mb-0.5 group-hover:text-white transition-colors">[선택 1] 문을 연다</div>
                  <div className="text-[9px] text-zinc-500 leading-normal">문을 열고 연구실 안으로 진입합니다. (위협 +2)</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleEncounterChoice(2)}
                  className="w-full text-left p-3 border border-zinc-850 bg-zinc-900/40 hover:bg-zinc-800 hover:border-zinc-500 text-zinc-200 text-xs rounded transition-all active:scale-[0.98] group cursor-pointer"
                >
                  <div className="font-extrabold text-[#B8D44A] mb-0.5 group-hover:text-white transition-colors">[선택 2] 대기한다</div>
                  <div className="text-[9px] text-zinc-500 leading-normal">그 자리에 멈춰 숨을 참고 기다립니다. (위협 -1)</div>
                </button>
              </div>
            </div>

            {/* Quick action info */}
            <div className="text-[9px] text-zinc-500 border-t border-zinc-900 pt-2 text-left">
              채팅창에 "1" 또는 "2"를 직접 입력하거나 아래 위협 복도 보조 컨트롤을 사용하여 정전 상황을 역산할 수 있습니다.
            </div>
          </motion.div>
        </div>
      )}

      {/* [BLACKOUT_2] Encounter Result screen */}
      {roomId === "secret_passage" && blackout2Active && !solvedPuzzles.includes("POWER_RESTORED") && encounterResult && (
        <div className="max-md:fixed absolute inset-0 bg-black/95 z-40 max-md:z-[9000] overflow-y-auto flex flex-col items-center justify-center-safe p-4 text-center select-text font-mono">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(14,24,14,0.12)_0%,rgba(0,0,0,0.98)_100%)] pointer-events-none" />
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.96 }} 
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-2xl border border-zinc-800 bg-zinc-950/90 rounded-lg p-5 md:p-7 space-y-5 shadow-2xl relative animate-fade-in"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2 text-zinc-500">
              <span className="text-[9px] tracking-widest text-[#B8D44A] font-black uppercase">● ENCOUNTER_DATA_ANALYZED</span>
              <span className="text-[9px] font-mono tracking-widest">CRASH_REPORT_317</span>
            </div>

            {/* Result prose */}
            <div className="text-left space-y-3">
              <div className="text-[#A6C43A] font-black text-xs tracking-[0.2em] uppercase">
                [ 시뮬레이션 상태 변동 결과 ]
              </div>
              <p className="text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap font-medium">
                {encounterResult}
              </p>
            </div>

            {/* Sub Tactical Controls (Listen, Observe, Hide, Enter_Lab) */}
            <div className="border-t border-zinc-900 pt-3 space-y-2 text-left">
              <div className="text-[9px] text-zinc-500 font-extrabold uppercase tracking-widest">
                [ 전술 회로 조작 패밀리 / TACTICAL SPECIAL ACTIONS ]
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => handleEncounterSubAction("listen")}
                  className="px-2 py-2 border border-zinc-800 bg-zinc-900/30 hover:bg-zinc-850 text-zinc-300 text-[10px] font-bold rounded cursor-pointer transition-all active:scale-95"
                >
                  천장 소리 청취
                </button>
                <button
                  type="button"
                  onClick={() => handleEncounterSubAction("observe")}
                  className="px-2 py-2 border border-zinc-800 bg-zinc-900/30 hover:bg-zinc-850 text-zinc-300 text-[10px] font-bold rounded cursor-pointer transition-all active:scale-95"
                >
                  바닥 흔적 관찰
                </button>
                <button
                  type="button"
                  onClick={() => handleEncounterSubAction("hide")}
                  className="px-2 py-2 border border-orange-950 bg-orange-950/10 hover:bg-orange-950/25 text-orange-200 text-[10px] font-bold rounded cursor-pointer transition-all active:scale-95"
                >
                  사물함 긴급 은신
                </button>
                <button
                  type="button"
                  onClick={() => handleEncounterSubAction("enter")}
                  style={{
                    borderColor: threatLevel <= 1 ? "rgba(184,212,74,0.4)" : "rgba(220,50,50,0.2)",
                    color: threatLevel <= 1 ? "#B8D44A" : "rgba(220,50,50,0.5)"
                  }}
                  className={`px-2 py-2 border text-[10px] font-extrabold rounded cursor-pointer transition-all active:scale-95 ${
                    threatLevel <= 1 ? "bg-[#B8D44A]/10 hover:bg-[#B8D44A]/20" : "bg-red-950/10 hover:bg-red-950/20"
                  }`}
                >
                  연구실 외부 진입
                </button>
              </div>
            </div>

            {/* Reset choices button */}
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setEncounterResult(null)}
                className="px-4 py-2 bg-void hover:bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800 text-[10px] font-black tracking-wider uppercase rounded cursor-pointer transition-all active:scale-95"
              >
                ← 뒤로가서 다시 판단하기
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function ms(n: number) { return new Promise<void>((r) => setTimeout(r, n)); }

/*
 * ════════════════════════════════════════════════════════════════
 *  App.tsx 연동 가이드
 * ════════════════════════════════════════════════════════════════
 *
 * [1] import 추가 (App.tsx 상단)
 *
 *   import BackroomsRoom from "./components/BackroomsRoom";
 *
 *
 * [2] SVG 뷰포트 렌더링 섹션에 추가
 *     (door SVG 닫는 태그 `</svg>` 다음, 약 line 984 이후)
 *
 *   {(state.currentRoomId === "secret_passage" || state.currentRoomId === "kim_study") && (
 *     <BackroomsRoom
 *       roomId={state.currentRoomId as "secret_passage" | "kim_study"}
 *       threatLevel={state.threatLevel ?? 0}
 *       blackout2Active={state.blackout2Active ?? false}
 *       solvedPuzzles={state.solvedPuzzles}
 *       inventory={state.inventory}
 *       onThreatChange={(level) =>
 *         setState(prev => ({ ...prev, threatLevel: level }))
 *       }
 *       onRoomChange={(roomId) =>
 *         setState(prev => ({ ...prev, currentRoomId: roomId }))
 *       }
 *       onPuzzleSolved={(puzzleId, reward) => {
 *         if (puzzleId === "__OPEN_SAFE__") {
 *           handlePointAndClickInteraction("safe_box");
 *         } else {
 *           handlePuzzleSolved(puzzleId, reward);
 *         }
 *       }}
 *       onAddLog={(msg, type) => addLog(msg, type ?? "system")}
 *     />
 *   )}
 *
 *
 * [3] currentRoomDesc switch에 추가 (useMemo 안)
 *
 *   case "secret_passage": return "지하 배관 우회 통로 — 생물 활동 감지";
 *   case "kim_study":      return "김정웅 교수 격리 구역 — 전하 잔류 경보";
 *
 *
 * [4] 하단 네비게이션 바에 secret_passage 복귀 버튼 (선택)
 *
 *   {state.currentRoomId === "secret_passage" && (
 *     <button onClick={() => setState(prev => ({ ...prev, currentRoomId: "overview" }))}>
 *       [ ← 전경으로 ]
 *     </button>
 *   )}
 *
 * ════════════════════════════════════════════════════════════════
 */
