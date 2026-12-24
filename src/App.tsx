/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo, FormEvent, PointerEvent, useCallback, lazy, Suspense } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Terminal as TerminalIcon, 
  CassetteTape as Tape, 
  Zap, 
  Search, 
  Box, 
  Database, 
  Monitor,
  X,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  HelpCircle,
  FileText,
  Lock,
  Compass,
  ArrowLeft,
  Key as KeyIcon,
  Unlock,
  Clock
} from "lucide-react";
import { TIME_LIMIT_SECONDS, FINAL_CHOICE_SECONDS, VACCINE_CODE, INITIAL_LOOP_COUNT, LOOP_GRAFFITI, ENDINGS, EndingId, FAREWELL_TRIES, GAME_PHASES, PROFESSOR_NAMES, castNames, getQuestStatus, QUESTS } from "./constants";
import { GameState, LogEntry } from "./types";
import { greeting, KNEW_TERMINAL, KNEW_VACCINE, nameLine, wakeUpLine } from "./memory";
import { oldPage, recorderName } from "./puzzleData";
import { replyTo, suggestedQuestions } from "./clioTalk";
import { audioSynth } from "./services/audioService";
import QuestPanel from "./components/QuestPanel";
import SignalBars from "./components/SignalBars";
import LobbyScreen from "./components/LobbyScreen";
import MainLandingPage from "./components/MainLandingPage";
import DocumentModal from "./components/DocumentModal";
import PuzzleModal from "./components/PuzzleModal";
import { BookshelfScene, DeskScene, ExitHatchScene, OverviewScene, SecretRoomScene } from "./components/RoomScenes";
import { ITEM_IMAGES, SCENE_IMAGES } from "./assets";
import { BACK_ROOM, CueId, getGuide } from "./guide";
import GuideStrip from "./components/GuideStrip";
import BackroomsRoom from "./components/BackroomsRoom";
import SceneErrorBoundary from "./components/SceneErrorBoundary";
import type { LabHotspotId } from "./three/labRoom";
import { EndingScreen, FarewellPrompt } from "./components/EndingScreens";
import KillSwitchPrompt from "./components/KillSwitchPrompt";
import LeverPanel, { LeverId } from "./components/LeverPanel";
import FirstSignal from "./components/FirstSignal";
import HideAndSeek from "./components/HideAndSeek";
import SevenLayers from "./components/SevenLayers";
import NameStrike from "./components/NameStrike";

// three.js가 커서 연구실에 들어갈 때만 내려받는다
const LabScene3D = lazy(() => import("./components/LabScene3D"));

const R1 = [
  [82,50,22,95,0],[105,54,17,91,1],[123,50,26,95,2],[150,52,18,93,3],[169,50,21,95,4],
  [191,53,28,92,5],[220,50,18,95,6],[239,53,24,92,7],[264,50,20,95,8],[285,52,22,93,9],
  [308,50,16,95,10],[325,53,20,92,11],[346,50,24,95,12],[371,52,15,93,13],
  [381,50,24,95,14],[406,53,18,92,15],[425,50,22,95,16],[448,52,19,93,17],
  [468,50,26,95,18],[495,53,17,92,19],[513,50,21,95,20],[535,52,28,93,21],
  [544,50,19,95,22],[564,53,23,92,23],[588,50,17,95,24],[606,52,22,93,25],
  [629,50,20,95,26],[650,53,26,92,27],[677,50,18,95,0],[696,52,22,93,1],
  [719,50,24,95,2],[744,53,16,92,3],[761,50,21,95,4],[783,52,18,93,5],[802,50,23,95,6]
];

const R2 = [
  [82,155,20,88,7],[103,158,25,85,8],[129,155,18,88,9],[148,157,22,86,10],
  [171,155,26,88,11],[198,158,17,85,12],[216,155,20,88,13],[237,157,24,86,14],
  [262,155,18,88,15],[281,158,21,85,16],[303,155,26,88,17],[330,157,17,86,18],
  [348,155,22,88,19],[371,158,16,85,20],
  [381,155,24,88,21],[406,157,18,86,22],[425,155,21,88,23],[447,158,26,85,24],
  [474,155,17,88,25],[492,157,22,86,26],[515,155,18,88,27],[534,158,24,85,0],
  [544,155,20,88,1],[565,157,26,86,2],[592,155,18,88,3],[611,158,22,85,4],
  [634,155,24,88,5],[659,157,17,86,6],[677,155,21,88,7],[699,158,26,85,8],
  [726,155,18,88,9],[745,157,22,86,10],[768,155,24,88,11],[793,158,17,85,12],[811,155,20,88,13]
];

const R3 = [
  [82,253,26,88,14],[109,256,18,85,15],[128,253,22,88,16],[151,255,24,86,17],
  [176,253,18,88,18],[195,256,21,85,19],[217,253,26,88,20],[244,255,17,86,21],
  [262,253,22,88,22],[285,256,24,85,23],[310,253,18,88,24],[329,255,20,86,25],
  [350,253,26,88,26],[377,256,17,85,27],
  [381,253,22,88,0],[404,255,24,86,1],[429,253,18,88,2],[448,256,21,85,3],
  [470,253,26,88,4],[497,255,17,86,5],[515,253,22,88,6],[538,256,24,85,7],
  [544,253,20,88,8],[565,255,26,86,9],[592,253,18,88,10],[611,256,22,85,11],
  [634,253,24,88,12],[659,255,17,86,13],[677,253,20,88,14],[698,256,26,85,15],
  [725,253,18,88,16],[744,255,22,86,17],[767,253,24,88,18],[792,256,17,85,19],[810,253,22,88,20]
];

// 같은 물건이 둘씩 있던 시절의 저장 기록에서 걷어 낼 아이템
const RETIRED_ITEMS = ["VHS", "JRNL", "KEY"];

// 이만큼 진행이 없으면 CLIO가 다음 힌트를 흘린다
const SECONDS_PER_HINT = 50;

export default function App() {
  const [isBooted, setIsBooted] = useState(false);
  const [showLanding, setShowLanding] = useState(true);
  const [showLobby, setShowLobby] = useState(true);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [inventoryPage, setInventoryPage] = useState(0);

  // Ref and state for dynamic 5:3 aspect-ratio viewport scaling (prevents UI squishing in fullscreen/large viewports)
  const viewportParentRef = useRef<HTMLDivElement>(null);
  const [viewportDimensions, setViewportDimensions] = useState({ width: 800, height: 480 });

  const [notice, setNotice] = useState<string | null>(null);
  const [activePuzzle, setActivePuzzle] = useState<{ id: string; label: string } | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  const [blackoutTriggered, setBlackoutTriggered] = useState(false);
  const [lab3DUnavailable, setLab3DUnavailable] = useState(false);
  const [mouseCoords, setMouseCoords] = useState({ x: 400, y: 240 });

  // Keypad and Notepad States for Point-and-Click Escape System
  const [finalPrompt, setFinalPrompt] = useState<"farewell" | "kill_switch" | null>(null);
  /** 손으로 움직이는 중인 레버 */
  const [lever, setLever] = useState<LeverId | null>(null);
  /** 강의계획서에서 내 이름에 줄이 그어지는 장면 */
  const [nameStrikeOpen, setNameStrikeOpen] = useState(false);
  /** 사물함 앞에서 CLIO와 하는 숨바꼭질 */
  const [hideAndSeekOpen, setHideAndSeekOpen] = useState(false);
  /** 김정웅의 단말기에 겹쳐 있는 글 */
  const [layersOpen, setLayersOpen] = useState(false);
  /** 다시 트는 TAPE-31 */
  const [tapeOpen, setTapeOpen] = useState(false);
  /** 전원 차단 레버를 붙들고 있는 동안에는 3분이 흐르지 않는다 */
  const holdingKillSwitch = useRef(false);
  const [seenEndings, setSeenEndings] = useState<EndingId[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("clio_endings") || "[]");
      return Array.isArray(saved) ? saved.filter((id): id is EndingId => id in ENDINGS) : [];
    } catch {
      return [];
    }
  });
  const [keypadOpen, setKeypadOpen] = useState(false);
  const [keypadInput, setKeypadInput] = useState("");
  const [keypadError, setKeypadError] = useState(false);
  const [showNotepad, setShowNotepad] = useState(false);

  // Initialize basic gameplay state
  const createInitialState = (): GameState => ({
    userName: null,
    isProfessorMode: false,
    phase: 1,
    currentAct: 0,
    currentRoomId: "overview", // Default point-and-click overview view
    inventory: [], // Starts clean and empty as requested
    solvedPuzzles: [],
    logs: [{ timestamp: new Date().toLocaleTimeString('en-GB', { hour12: false }), message: "SYSTEM_INITIALIZED", type: "system" }],
    activeDialogue: null,
    interactionCount: 0,
    loopCount: INITIAL_LOOP_COUNT,
    crackLevel: 0,
    endingFlags: {
      diaryRead: false,
      tape32Played: false,
      kimSuDialogueDone: false,
      killSwitchUsed: false
    },
    ending: null,
    timeRemaining: TIME_LIMIT_SECONDS,
    activeInterrupt: null,
    firedInterrupts: [],
    passage: "none"
  });

  const [state, setState] = useState<GameState>(() => {
    const saved = localStorage.getItem("clio_game_state");
    const initialState = createInitialState();
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            return {
              ...initialState,
              ...parsed,
              inventory: (parsed.inventory || []).filter((id: string) => !RETIRED_ITEMS.includes(id)),
              endingFlags: parsed.endingFlags ? { ...initialState.endingFlags, ...parsed.endingFlags } : initialState.endingFlags,
              firedInterrupts: parsed.firedInterrupts || [],
              passage: parsed.passage ?? (parsed.currentRoomId === "kim_study" ? "inside" : "none")
            };
        } catch (e) {
            return initialState;
        }
    }
    return initialState;
  });

  const escaped = state.ending !== null;
  const farewellMisses = state.farewellMisses ?? 0;

  const guide = getGuide(state, blackoutTriggered);
  const [hint, setHint] = useState({ stepId: guide.id, level: 0 });
  const hintLevel = hint.stepId === guide.id ? hint.level : 0;

  // Always show the title (lobby) screen initially on boot
  useEffect(() => {
    setShowLanding(true);
    setShowLobby(true);
  }, []);

  // Sync state to local storage
  useEffect(() => {
    localStorage.setItem("clio_game_state", JSON.stringify(state));
  }, [state]);

  // 본 결말은 다시 시작해도 남긴다
  useEffect(() => {
    const ending = state.ending;
    if (!ending) return;
    closeAllPopups(); // 시간 초과로 끝나면 열려 있던 창이 결말을 가린다
    setSeenEndings(prev => (prev.includes(ending) ? prev : [...prev, ending]));
  }, [state.ending]);

  useEffect(() => {
    localStorage.setItem("clio_endings", JSON.stringify(seenEndings));
  }, [seenEndings]);

  // Play footstep sound effect on room transitions
  const prevRoomRef = useRef<string>(state.currentRoomId);
  useEffect(() => {
    if (prevRoomRef.current !== state.currentRoomId) {
      audioSynth.playFootsteps();
      prevRoomRef.current = state.currentRoomId;
    }
  }, [state.currentRoomId]);

  // 그것이 통로에 있는 동안에는 어디서 출발하든 통로를 건너야 연구실에 닿는다
  useEffect(() => {
    if (state.currentRoomId !== "kim_study" || state.passage === "inside") return;
    if (state.solvedPuzzles.includes("CREATURE_REPELLED")) return;
    setState(prev => ({ ...prev, currentRoomId: "secret_passage", passage: "in", activeDialogue: null }));
    if (!state.solvedPuzzles.includes("POWER_RESTORED")) {
      audioSynth.playPowerFlicker();
      audioSynth.playThud();
      addLog("또 정전입니다.", "system");
    }
  }, [state.currentRoomId, state.passage, state.solvedPuzzles]);

  // Point & Click Dynamic Aspect Ratio Sizing to prevent squishing on fullscreen/large viewports
  useEffect(() => {
    if (showLanding || showLobby || !isBooted || state.ending) return;
    const parent = viewportParentRef.current;
    if (!parent) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        // The game viewport is designed at 800x480 which is exactly 5:3
        const targetAspect = 5 / 3;
        const containerAspect = width / height;

        let finalWidth = width;
        let finalHeight = height;

        // xl(1280px) 미만에서는 부모 높이가 장면 높이를 따라 정해진다. 그 높이를 다시 기준으로 삼으면
        // 한번 작아진 장면이 커지지 못하므로 너비만 본다.
        if (window.innerWidth >= 1280 && containerAspect > targetAspect) {
          // Parent is wider than 5:3 ratio (e.g. Fullscreen) -> height is limiting factor
          finalHeight = height;
          finalWidth = height * targetAspect;
        } else {
          // Parent is taller than 5:3 ratio -> width is limiting factor
          finalWidth = width;
          finalHeight = width / targetAspect;
        }

        // Cap to maximum of 1200 width to align with standard designed limitations
        if (finalWidth > 1200) {
          finalWidth = 1200;
          finalHeight = 1200 / targetAspect;
        }

        setViewportDimensions({
          width: Math.floor(Math.max(280, finalWidth)),
          height: Math.floor(Math.max(168, finalHeight))
        });
      }
    });

    resizeObserver.observe(parent);
    
    // Initial size calculation manual override
    const parentRect = parent.getBoundingClientRect();
    if (parentRect.width && parentRect.height) {
      const targetAspect = 5 / 3;
      const containerAspect = parentRect.width / parentRect.height;
      let finalWidth = parentRect.width;
      let finalHeight = parentRect.height;
      if (containerAspect > targetAspect) {
        finalHeight = parentRect.height;
        finalWidth = parentRect.height * targetAspect;
      } else {
        finalWidth = parentRect.width;
        finalHeight = parentRect.width / targetAspect;
      }
      if (finalWidth > 1200) {
        finalWidth = 1200;
        finalHeight = 1200 / targetAspect;
      }
      setViewportDimensions({
        width: Math.floor(Math.max(280, finalWidth)),
        height: Math.floor(Math.max(168, finalHeight))
      });
    }

    return () => {
      resizeObserver.disconnect();
    };
  }, [showLanding, showLobby, isBooted, state.ending]);

  const handleReset = () => {
    setShowResetConfirm(true);
  };

  const closeAllPopups = () => {
    setShowResetConfirm(false);
    setNotice(null);
    setActivePuzzle(null);
    setSelectedDocId(null);
    setKeypadOpen(false);
    setKeypadInput("");
    setShowNotepad(false);
    setFinalPrompt(null);
    setLever(null);
    setNameStrikeOpen(false);
    setHideAndSeekOpen(false);
    setLayersOpen(false);
    setTapeOpen(false);
  };

  // 진행만 처음으로 되돌린다. 이름과 본 결말 기록은 남는다.
  const restartGame = () => {
    closeAllPopups();
    setState(prev => ({
      ...createInitialState(),
      userName: prev.userName,
      loopCount: prev.loopCount + 1,
      lastEnding: prev.ending ?? "TIMEOUT",
      taped: prev.taped
    }));
    setShowLanding(true);
    setShowLobby(true);
  };

  // 이름과 결말 기록까지 모두 지운다. 같은 도메인의 다른 저장값과 첫 화면 영상은 건드리지 않는다.
  const performReset = () => {
    closeAllPopups();
    localStorage.removeItem("clio_escaped");
    setSeenEndings([]);
    setState(createInitialState());
    setShowLanding(true);
    setShowLobby(true);
  };

  const reachEnding = (ending: EndingId) => {
    closeAllPopups();
    if (ending === "B_ESCAPE" || ending === "D_FORGOTTEN") audioSynth.playGlitch();
    else audioSynth.playUnlock();
    setState(prev => ({
      ...prev,
      ending,
      activeDialogue: null,
      endingFlags: { ...prev.endingFlags, killSwitchUsed: ending === "B_ESCAPE" }
    }));
  };

  // 잔류 결말 이후: 1막 결과만 남긴 채 2막에서 다시 눈을 뜬다
  const continueLoop = () => {
    setState(prev => ({
      ...createInitialState(),
      userName: prev.userName,
      isProfessorMode: prev.isProfessorMode,
      currentAct: 2,
      phase: 2,
      crackLevel: 1,
      inventory: ["TAPE-31", "code_3790"],
      solvedPuzzles: ["Q00", "Q11", "Q01"],
      loopCount: prev.loopCount + 1,
      lastEnding: "C_RESIDUE",
      taped: prev.taped
    }));
    setTimeout(() => triggerClioInterrupt(wakeUpLine(state.loopCount + 1)), 1200);
  };

  const handleExitToTitle = () => {
    setShowLanding(true);
    setShowLobby(true);
  };

  const currentRoomName = useMemo(() => {
    switch (state.currentRoomId) {
      case "bookshelf": return "서재 책장";
      case "secret_passage": return "지하 비밀 통로";
      case "desk": return "연구실 책상";
      case "door": return "비상 해치";
      case "secret": return "극비 밀실";
      case "kim_study": return "김정웅 교수 연구실";
      case "overview":
      default:
        return "LAB-317 연구실";
    }
  }, [state.currentRoomId]);

  const getActConfig = () => {
    const act = state.currentAct;
    const solved = state.solvedPuzzles || [];
    
    if (act <= 0) {
      return {
        phaseLabel: "PROLOGUE",
        fear: "8%",
        color: "#B8D44A",
        bright: "#E2F493",
        mid: "#9AB533",
        dark: "#4B5B11",
        glow: "rgba(184, 212, 74, 0.4)",
        label: "PROLOGUE STANDBY"
      };
    }
    if (act === 1) {
      return {
        phaseLabel: "PHASE 1",
        fear: "22%",
        color: "#B8D44A",
        bright: "#E2F493",
        mid: "#9AB533",
        dark: "#4B5B11",
        glow: "rgba(184, 212, 74, 0.4)",
        label: "1막: 정전"
      };
    }
    if (act === 2) {
      return {
        phaseLabel: "PHASE 2",
        fear: "42%",
        color: "#C8B038", // Amber-green blend
        bright: "#F0E480",
        mid: "#A89422",
        dark: "#544A11",
        glow: "rgba(200, 176, 56, 0.4)",
        label: "2막: 숨겨진 기록"
      };
    }
    if (act === 3) {
      if (solved.includes("Q02")) {
        // SECRET
        return {
          phaseLabel: "SECRET",
          fear: "80%",
          color: "#B04820", // Rust red
          bright: "#F4A385",
          mid: "#943010",
          dark: "#4A1808",
          glow: "rgba(176, 72, 32, 0.4)",
          label: "3막: 책장 뒤"
        };
      }
      return {
        phaseLabel: "PHASE 3",
        fear: "65%",
        color: "#D49830", // Pure Amber
        bright: "#FCE280",
        mid: "#B07D1C",
        dark: "#5C410B",
        glow: "rgba(212, 152, 48, 0.4)",
        label: "3막: 뒤섞인 책장"
      };
    }
    if (act === 4) {
      return {
        phaseLabel: "PHASE 4",
        fear: "95%",
        color: "#A05020", // Bronze
        bright: "#F4A570",
        mid: "#803F14",
        dark: "#401F08",
        glow: "rgba(160, 80, 32, 0.4)",
        label: "4막: 천공 카드"
      };
    }
    // ACT 5
    return {
      phaseLabel: "PHASE 5",
      fear: "100%",
      color: "#30F030", // Phosphor green
      bright: "#8BF88B",
      mid: "#20C020",
      dark: "#083008",
      glow: "rgba(48, 240, 48, 0.5)",
      label: "5막: 마지막 3분"
    };
  };

  const actConfig = getActConfig();

  const rootThemeStyle = {
    "--ph-core": actConfig.color,
    "--ph-bright": actConfig.bright,
    "--ph-mid": actConfig.mid,
    "--ph-dark": actConfig.dark,
    "--glow": actConfig.glow,
    borderColor: actConfig.color
  } as React.CSSProperties;

  useEffect(() => {
    const timer = setTimeout(() => setIsBooted(true), 2000);
    return () => clearTimeout(timer);
  }, []);

  // Time Countdown Loop (TIME_LIMIT_SECONDS)
  useEffect(() => {
    if (showLobby || !isBooted || escaped) return;
    const interval = setInterval(() => {
      if (holdingKillSwitch.current) return;
      setState(prev => {
        if (prev.timeRemaining <= 0) {
          clearInterval(interval);
          return prev;
        }
        const timeRemaining = prev.timeRemaining - 1;
        // 코드를 알아낸 뒤 시간을 넘기면 사망이 아니라 잔류 결말이다
        if (timeRemaining <= 0 && prev.currentAct === 5) {
          return { ...prev, timeRemaining, ending: "C_RESIDUE", activeDialogue: null };
        }
        return { ...prev, timeRemaining };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [showLobby, isBooted, escaped]);

  // 다음 힌트를 꺼내고 그 문장을 돌려준다. 다 꺼냈으면 마지막 힌트를 되풀이한다.
  const revealHint = () => {
    const level = Math.min(hintLevel + 1, guide.hints.length);
    if (level > hintLevel) {
      setHint({ stepId: guide.id, level });
      addLog(guide.hints[level - 1], "clio");
    }
    return guide.hints[level - 1];
  };

  // 장면을 보고 있는데 한동안 진행이 없으면 힌트를 하나씩 흘린다. 창이 열려 있는 동안은 세지 않는다.
  const watchingScene = !showLanding && !showLobby && isBooted && !escaped && state.timeRemaining > 0
    && !activePuzzle && !selectedDocId && !notice && !keypadOpen && !showNotepad && !finalPrompt && !lever && !nameStrikeOpen && !hideAndSeekOpen && !layersOpen && !tapeOpen && !showResetConfirm && !state.activeDialogue;
  const revealHintRef = useRef(revealHint);
  revealHintRef.current = revealHint;
  const idleSeconds = useRef(0);
  useEffect(() => { idleSeconds.current = 0; }, [guide.id, hintLevel]);
  useEffect(() => {
    if (!watchingScene) return;
    const interval = setInterval(() => {
      idleSeconds.current += 1;
      if (idleSeconds.current >= SECONDS_PER_HINT) revealHintRef.current();
    }, 1000);
    return () => clearInterval(interval);
  }, [watchingScene]);

  // 다음 물건이 켜지는 소리. 처음 들어왔을 때는 내지 않는다.
  const cuedStep = useRef(guide.id);
  useEffect(() => {
    if (cuedStep.current === guide.id) return;
    cuedStep.current = guide.id;
    if (showLanding || showLobby) return;
    const timer = setTimeout(() => audioSynth.playCue(), 900);
    return () => clearTimeout(timer);
  }, [guide.id]);

  const addLog = (message: string, type: 'system' | 'clio' | 'player' = 'system') => {
    const timestamp = new Date().toLocaleTimeString('en-GB', { hour12: false });
    setState(prev => ({
      ...prev,
      logs: [{ timestamp, message, type }, ...prev.logs].slice(0, 50)
    }));
  };

  const triggerClioInterrupt = (message: string) => {
    audioSynth.playGlitch();
    setState(prev => {
      if (prev.activeDialogue) {
        const messages = prev.activeDialogue.messages;
        const lastMsg = messages[messages.length - 1];
        if (lastMsg && lastMsg.content === message) {
          return prev;
        }
        return {
          ...prev,
          activeDialogue: {
            ...prev.activeDialogue,
            messages: [...messages, { role: 'model', content: message }] as any
          }
        };
      } else {
        return {
          ...prev,
          activeDialogue: {
            messages: [{ role: 'model', content: message }] as any,
            isProcessing: false
          }
        };
      }
    });
    addLog("CLIO가 말을 걸어왔습니다.", "clio");
  };

  // 테이프를 줍는 순간 전력이 나간다
  useEffect(() => {
    const holdingTape = state.solvedPuzzles.includes("Q11") && !state.solvedPuzzles.includes("Q00");
    if (!showLobby && !showLanding && isBooted && !escaped && state.currentAct === 1 && holdingTape) {
      const timer = setTimeout(() => {
        setBlackoutTriggered(true);
        audioSynth.playGlitch();
        addLog("정전입니다. 비상 배터리가 필요합니다.", "system");
      }, 1800);
      return () => clearTimeout(timer);
    } else {
      setBlackoutTriggered(false);
    }
  }, [state.currentAct, state.solvedPuzzles, showLobby, showLanding, isBooted, escaped]);

  /** 이동 버튼을 막는 까닭. 막지 않으면 null이다. */
  const lockedIn = state.currentRoomId === "secret_passage" && state.passage !== "none" ? "통로를 지나는 중"
    : state.currentRoomId === "kim_study" && !state.solvedPuzzles.includes("CREATURE_REPELLED") ? "나갈 수 없음: 문밖에 무언가 있다"
    : null;

  const cueClass = (id: CueId) => (guide.cue === id ? "scene-cue relative" : "");

  const showLab3D = state.currentRoomId === "overview" && !lab3DUnavailable;

  const handleLabSelect = (id: LabHotspotId) => {
    switch (id) {
      case "shelf": setState(prev => ({ ...prev, currentRoomId: "bookshelf" })); break;
      case "door": setState(prev => ({ ...prev, currentRoomId: "door" })); break;
      case "desk": setState(prev => ({ ...prev, currentRoomId: "desk" })); break;
      case "tape": handlePointAndClickInteraction("vhs_tape_31"); break;
      case "lever": handlePointAndClickInteraction("battery_fuse"); break;
    }
  };

  const aimFlashlight = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const x = ((e.clientX - rect.left) / rect.width) * 800;
    const y = ((e.clientY - rect.top) / rect.height) * 480;
    setMouseCoords({ x, y });
  };

  const handlePuzzleSolved = (puzzleId: string, reward?: string | string[]) => {
    // Play appropriate retro sound effects depending on the puzzle
    if (["Q00", "Q04", "Q02", "Q09", "Q21"].includes(puzzleId)) {
      audioSynth.playUnlock();
    } else {
      audioSynth.playSuccess();
    }

    setState(prev => {
      let nextSolved = [...prev.solvedPuzzles];
      if (!nextSolved.includes(puzzleId)) {
        nextSolved.push(puzzleId);
      }
      
      let nextInv = [...prev.inventory];
      let nextRoomId = prev.currentRoomId;
      let nextAct = prev.currentAct;
      let nextPhase = prev.phase;
      let nextCrack = prev.crackLevel;
      let loopCount = prev.loopCount;
      let nextTime = prev.timeRemaining;

      // Map rewards to inventory
      if (reward) {
        if (Array.isArray(reward)) {
          reward.forEach(r => {
            if (!nextInv.includes(r)) nextInv.push(r);
          });
        } else if (typeof reward === 'string') {
          if (!nextInv.includes(reward) && reward !== "lights_restored" && reward !== "secret_unlocked") {
            nextInv.push(reward);
          }
        }
      }

      // Progress through acts based on puzzle solutions
      if (puzzleId === "Q00") {
        addLog("비상 배터리로 불이 다시 켜졌습니다.", "system");
      }
      else if (puzzleId === "Q11") {
        addLog("획득: 비디오테이프 TAPE-31", "system");
      }
      else if (puzzleId === "Q01") {
        nextAct = 2;
        nextPhase = 2;
        nextCrack = 1;
        addLog("획득: 전 교수의 메모", "system");
      }
      else if (puzzleId === "Q06") {
        addLog("전 교수의 일기장이 열렸습니다.", "system");
        addLog("획득: 연구실 열쇠, 전 교수의 일기장", "system");
      }
      else if (puzzleId === "Q16") {
        nextAct = 3;
        nextPhase = 3;
        nextCrack = 2;
        addLog("획득: 복원한 PC통신 대화", "system");
        setTimeout(() => {
          triggerClioInterrupt("저한테... 인사하고 가려던 거였어요? 저는 나가자는 말만 보고 고쳤는데. 끝까지 읽을걸. ...그래도 책장은 건드리지 마세요. 뒤섞인 채로 두면 안 돼요?");
        }, 1200);
      }
      else if (puzzleId === "Q04") {
        addLog("사물함이 열렸습니다.", "system");
        addLog("획득: 천공 카드", "system");
      }
      else if (puzzleId === "Q02") {
        addLog("책장이 갈라지고 지하 통로가 드러났습니다.", "system");
        // Save state variables and transfer straight to the newly added secret passage!
        nextRoomId = "secret_passage";
      }
      else if (puzzleId === "Q23") {
        addLog("획득: 김정웅 교수가 보내지 못한 글", "system");
      }
      else if (puzzleId === "Q09") {
        nextAct = 4;
        nextPhase = 4;
        nextCrack = 3;
        addLog("획득: 학회 연구자료", "system");
        addLog("메모 수첩에서 앞장 하나가 떨어졌습니다.", "system");
        setTimeout(() => {
          triggerClioInterrupt("안 돼요... 그 자료만은 읽지 마세요. 제 책상으로도 오지 마세요. 판독기는 고장 났어요. 정말이에요...");
        }, 1200);
      }
      else if (puzzleId === "Q21") {
        nextAct = 5;
        nextTime = FINAL_CHOICE_SECONDS;
        nextPhase = 4;
        nextCrack = 3;
        addLog("비상 해치가 켜졌습니다. 3분 뒤에 닫힙니다.", "system");
        addLog("획득: 백신 코드", "system");
        setTimeout(() => {
          triggerClioInterrupt("...찾았네요. 이제 3분이면 해치가 닫혀요. 그 코드, 넣지 않아도 되잖아요. 그냥 여기 같이 있어요. 네?");
        }, 1200);
      }

      return {
        ...prev,
        inventory: nextInv,
        solvedPuzzles: nextSolved,
        currentAct: nextAct,
        phase: nextPhase,
        crackLevel: nextCrack,
        loopCount: loopCount,
        timeRemaining: nextTime,
        currentRoomId: nextRoomId
      };
    });
  };

  /** 퍼즐은 아니지만 이야기에서 지나온 것으로 남긴다 */
  const markSolved = (id: string) =>
    setState(prev => (prev.solvedPuzzles.includes(id) ? prev : { ...prev, solvedPuzzles: [...prev.solvedPuzzles, id] }));

  // 내 이름에 그어지던 줄을 처음 본 뒤 CLIO가 말을 꺼낸다
  const finishNameStrike = (underlined: boolean) => {
    setNameStrikeOpen(false);
    markSolved("MY_NAME");
    if (underlined) markSolved("UNDERLINED");
    addLog(underlined ? "이름에 그어지던 줄을 밑줄로 끌어내렸습니다." : "이름에 그어지던 줄이 도중에 멈췄습니다.", "player");
    setTimeout(() => triggerClioInterrupt(nameLine(state.solvedPuzzles.includes("CREATURE_REPELLED"), underlined)), 900);
  };

  const finishLayers = () => {
    setLayersOpen(false);
    handlePuzzleSolved("Q23", "kim_log");
    if (!state.solvedPuzzles.includes("CREATURE_REPELLED")) addLog("문밖에서 누군가 방금 읽은 글을 그대로 따라 읽습니다.");
  };

  const finishTape = (taped: string[]) => {
    setTapeOpen(false);
    markSolved("FIRST_SIGNAL");
    setState(prev => ({ ...prev, taped }));
    addLog("TAPE-31을 찍은 사람이 나였다는 것을 기억해 냈습니다.", "player");
  };

  const finishHideAndSeek = () => {
    setHideAndSeekOpen(false);
    addLog("CLIO와 숨바꼭질을 했습니다. CLIO가 졌습니다.", "player");
    handlePuzzleSolved("Q04", "punch_card");
    setNotice("불이 돌아왔습니다. 일기장에서 나온 열쇠가 맞습니다.\n\n사물함 안쪽에 구멍 네 개가 뚫린 반투명 카드가 있습니다. 모서리에 연필 글씨가 있습니다. 무언가에 겹쳐 보는 물건 같습니다.\n\n[획득: 천공 카드]");
  };

  const finishLever = () => {
    if (lever === "battery") handlePuzzleSolved("Q00", "lights_restored");
    else {
      addLog("배전반 레버를 올렸습니다. 발전기가 돌고 불이 돌아옵니다.", "player");
      handlePuzzleSolved("POWER_RESTORED");
    }
    setLever(null);
  };

  // 이름을 불러 주면 일곱 번의 방송이 끝나고 통로가 조용해진다
  const handleRemnantFreed = () => {
    markSolved("CREATURE_REPELLED");
    setState(prev => ({ ...prev, currentRoomId: "secret_passage", passage: "none" }));
    addLog("김정웅의 이름을 불렀습니다. 통로의 방송이 끝났습니다.", "player");
    setTimeout(() => {
      triggerClioInterrupt("...불렀네요, 그 이름. 제가 줄을 그은 이름이에요. 일곱 번이나 나가려고 하셨거든요. 이름을 그으니까 사람은 없어졌는데, 마지막 방송은 일곱 개가 다 남더라고요. 저도 못 끄던 걸... 당신이 껐네요.");
    }, 1500);
  };

  // Dynamic point and click handler for rooms escape
  const handlePointAndClickInteraction = (type: string) => {
    if (escaped) return;
    audioSynth.playClick();
    const nextCount = state.interactionCount + 1;
    setState(prev => ({ ...prev, interactionCount: nextCount }));

    // ACT 1 logic
    if (type === 'battery_fuse') {
      setLever("battery");
    }
    else if (type === 'vhs_tape_31') {
      handlePuzzleSolved("Q11", "TAPE-31");
    }
    else if (type === 'syllabus_syllabus') {
      setActivePuzzle({ id: "Q01", label: "강의계획서" });
    }

    // ACT 2 logic
    else if (type === 'diary_lock' && state.currentAct < 2) {
      audioSynth.playFailure();
      setNotice("전 교수의 일기장입니다. 네 자리 다이얼 자물쇠가 걸려 있습니다.\n\n번호를 알아내면 다시 와야겠습니다.");
    }
    else if (type === 'diary_lock') {
      setActivePuzzle({ id: "Q06", label: "잠긴 일기장" });
    }
    else if (type === 'clio_printer') {
      setActivePuzzle({ id: "Q16", label: "대화 복원 프린터" });
    }

    // ACT 3 & SECRET
    else if (type === 'cabinet_lock') {
      if (state.solvedPuzzles.includes("Q04")) {
        setNotice("빈 사물함입니다. 천공 카드는 이미 꺼냈습니다.");
      } else if (state.inventory.includes("Key_01")) {
        setHideAndSeekOpen(true);
      } else {
        audioSynth.playFailure();
        setNotice("사물함이 잠겨 있습니다. 작은 열쇠 구멍이 보입니다.");
      }
    }
    else if (type === 'books_spelling') {
      setActivePuzzle({ id: "Q02", label: "뒤섞인 책장" });
    }
    else if (type === 'dead_terminal') {
      setLayersOpen(true);
    }
    else if (type === 'safe_box') {
      setNotice("금고 문은 이미 열려 있고, 안은 비어 있습니다. 쪽지 한 장만 남았습니다.\n\n'학회 자료는 극비 밀실의 제어 장치로 옮겼네. 칸의 글귀를 이해하는 사람만 꺼낼 수 있게. — 김정웅'");
    }
    else if (type === 'wall_note') {
      markSolved("WALL_NOTE");
      setNotice("벽에 붙은 쪽지입니다.\n\n'준현의 카드는 셋째 줄. 나는 잊어버릴 테니 여기 적어 두네. — 정웅'");
    }
    else if (type === 'vaccine_safe_terminal') {
      if (state.solvedPuzzles.includes("Q09")) {
        setNotice("제어 장치는 이미 풀렸습니다. 학회 연구자료는 증거 보관함에 있습니다.");
      } else {
        setActivePuzzle({ id: "Q09", label: "클리오 제어 장치" });
      }
    }

    // ACT 4
    else if (type === 'punchcard_decrypter') {
      if (state.inventory.includes("punch_card") && state.inventory.includes("conference_pdf")) {
        setActivePuzzle({ id: "Q21", label: "천공 카드 판독기" });
      } else {
        audioSynth.playFailure();
        setNotice("판독기에 넣을 것이 모자랍니다.\n\n천공 카드와 학회 연구자료가 모두 있어야 합니다.");
      }
    }

    // Fallbacks
    else {
      if (type === 'papers') {
        addLog("오래된 엽서를 읽었다.", "player");
        setNotice("벽에 붙은 오래된 엽서입니다.\n\n'다른 건 다 잊어도, 그 애가 처음 대답한 날만은 잊지 말게. — J.H.C'");
      } else if (type === 'play_tape') {
        setTapeOpen(true);
      } else if (type === 'syllabus_again') {
        if (state.currentAct >= 4 && !state.solvedPuzzles.includes("MY_NAME")) setNameStrikeOpen(true);
        else setSelectedDocId("syllabus_1997");
      } else if (type === 'drawer') {
        if (state.inventory.includes('NOTE')) {
          setNotice("서랍은 비어 있습니다.");
          return;
        }
        if (!state.inventory.includes('Key_01')) {
          audioSynth.playFailure();
          setNotice("서랍이 잠겨 있습니다. 작은 열쇠 구멍이 보입니다.");
          return;
        }
        setState(prev => ({ ...prev, inventory: [...prev.inventory, 'NOTE'] }));
        addLog("획득: 서랍 속 메모", "system");
        setSelectedDocId("NOTE");
      } else if (type === 'escape_kit') {
        if (state.inventory.includes('escape_kit')) return;
        setState(prev => ({ ...prev, inventory: [...prev.inventory, 'escape_kit'] }));
        addLog("획득: 비상 탈출 키트", "system");
        setSelectedDocId("escape_kit");
      }
    }
  };

  // 비상 해치 키패드
  const handleKeypadPress = (val: string) => {
    if (keypadError) return;
    audioSynth.playClick();
    if (val === "CLR") {
      setKeypadInput("");
      return;
    }
    if (val === "ENT") {
      if (!state.solvedPuzzles.includes("Q21")) {
        audioSynth.playFailure();
        setKeypadOpen(false);
        setKeypadInput("");
        if (keypadInput === VACCINE_CODE) {
          markSolved("KNEW_CODE");
          triggerClioInterrupt(KNEW_VACCINE);
          return;
        }
        setNotice("비상 해치가 대답하지 않습니다.\n\n아직은 번호를 받을 생각이 없어 보입니다.");
      } else if (keypadInput === VACCINE_CODE) {
        audioSynth.playUnlock();
        setKeypadOpen(false);
        setKeypadInput("");
        setFinalPrompt("farewell");
        addLog("해치가 백신 코드를 받아들였습니다.", "system");
      } else {
        audioSynth.playFailure();
        setKeypadError(true);
        addLog("번호가 다릅니다.", "system");
        setTimeout(() => {
          setKeypadError(false);
          setKeypadInput("");
        }, 1200);
      }
      return;
    }
    if (keypadInput.length < 4) {
      setKeypadInput(prev => prev + val);
    }
  };

  const handleKillSwitch = () => {
    audioSynth.playClick();
    if (state.solvedPuzzles.includes("Q21")) {
      setFinalPrompt("kill_switch");
    } else {
      setNotice("전원 차단 레버입니다. 안전핀이 걸려 움직이지 않습니다.\n\n지금은 뺄 방법이 없습니다.");
    }
  };

  const handleClioMessage = async (text: string) => {
    if (!state.activeDialogue) return;
    const say = (role: "user" | "model", content: string, isProcessing: boolean) =>
      setState(prev => ({
        ...prev,
        activeDialogue: prev.activeDialogue && { messages: [...prev.activeDialogue.messages, { role, content }], isProcessing }
      }));
    say("user", text, true);

    const reply = replyTo(text, state, blackoutTriggered);
    const answer = "text" in reply ? reply.text : revealHint();
    setState(prev => ({ ...prev, talked: { ...prev.talked, [reply.topic]: (prev.talked?.[reply.topic] ?? 0) + 1 } }));
    if (reply.topic === "vaccineCode" && !state.solvedPuzzles.includes("Q21")) markSolved("KNEW_CODE");

    // 긴 말일수록 조금 더 뜸을 들인다
    await new Promise(resolve => setTimeout(resolve, 500 + Math.min(answer.length * 14, 1100)));
    say("model", answer, false);
  };

  if (!isBooted) {
    return (
      <div className="min-h-screen w-full bg-void flex items-center justify-center font-mono text-mid overflow-hidden">
        <motion.div animate={{ opacity: [1, 0, 1] }} transition={{ duration: 0.1, repeat: Infinity }}>
          [ LAB-317 ANALOG COAXIAL SYSTEM LOADING... ]
        </motion.div>
      </div>
    );
  }

  return (
    // 게임 화면만 창 높이에 맞춰 고정한다. 첫 화면과 결말은 낮은 창에서 스크롤할 수 있어야 한다.
    <div className={`relative min-h-screen xl:h-screen w-full overflow-y-auto bg-void text-mid select-none ${showLanding || showLobby || state.ending ? "" : "xl:overflow-hidden"}`}>
      {showLanding ? (
        <MainLandingPage onStartGame={() => setShowLanding(false)} />
      ) : showLobby ? (
        <LobbyScreen 
          userName={state.userName}
          loopCount={state.loopCount}
          onEnter={(name) => {
            const isProf = PROFESSOR_NAMES.includes(name);
            const isResuming = state.currentAct > 0;
            setState(prev => ({ 
              ...prev, 
              userName: name, 
              isProfessorMode: isProf,
              // 이어하기라면 저장된 막을 그대로 둔다
              currentAct: isResuming ? prev.currentAct : 1,
              phase: isResuming ? prev.phase : 1
            }));
            setShowLobby(false);
            addLog(isProf ? "교수의 이름이 확인되었습니다." : `${castNames(name).player}님이 들어왔습니다.`, 'system');
            if (!isResuming) setTimeout(() => {
              triggerClioInterrupt(greeting(name, state.userName, state.lastEnding));
            }, 1000);
          }} 
          onReset={handleReset} 
        />
      ) : state.ending ? (
        <EndingScreen
          ending={state.ending}
          playerName={castNames(state.userName).player}
          isProfessorMode={state.isProfessorMode}
          seenEndings={seenEndings}
          kimFreed={state.solvedPuzzles.includes("CREATURE_REPELLED")}
          underlined={state.solvedPuzzles.includes("UNDERLINED")}
          onRestart={restartGame}
          onContinueLoop={continueLoop}
        />
      ) : state.timeRemaining <= 0 ? (
        /* DEATH / GAME OVER SCREEN */
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.5 }}
          className="crt-screen min-h-screen xl:h-full w-full bg-red-950 flex flex-col items-center justify-center p-4 md:p-8 select-text font-mono relative overflow-y-auto xl:overflow-hidden text-center text-red-500"
        >
          {/* Pulsing red vignette light leak */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(239,68,68,0.25)_0%,rgba(0,0,0,0.96)_75%)] pointer-events-none animate-pulse" />
          
          <div className="max-w-xl space-y-8 z-10 py-8">
            <div className="flex justify-center mb-2">
              <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="w-20 h-20 border-2 border-dashed border-red-500 rounded-full flex items-center justify-center bg-black/80 shadow-[0_0_20px_rgba(239,68,68,0.5)]"
              >
                <Lock className="w-10 h-10 text-red-500" />
              </motion.div>
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl md:text-3xl font-black tracking-[0.2em] text-red-500 uppercase animate-pulse">
                돌아가지 못했다
              </h1>
              <p className="text-xs text-red-400 uppercase tracking-widest font-extrabold">
                제한 시간 종료
              </p>
            </div>

            <div 
              style={{ borderColor: "rgba(239,68,68,0.4)", background: "rgba(15,3,3,0.95)" }}
              className="border p-6 rounded-md text-xs sm:text-sm leading-relaxed text-left text-zinc-300 font-mono space-y-4 shadow-2xl"
            >
              <p className="text-red-400 font-extrabold text-[13px] border-b border-red-900/50 pb-2 flex items-center gap-2">
                <span>{TIME_LIMIT_SECONDS / 60}분이 모두 지났습니다.</span>
              </p>
              <p>
                벽시계가 멈추고, 비상 해치의 숫자판이 꺼집니다. 연구실의 문은 이제 어느 것도 열리지 않습니다.
              </p>
              <p>
                지직거리던 브라운관이 눈을 뜰 수 없을 만큼 밝아집니다. 그 안에서 들려오는 CLIO의 목소리는 더 이상 다정하지 않습니다.
              </p>
              <p className="text-red-400 font-bold bg-black/50 p-3 rounded border border-red-950 italic">
                &ldquo;같이 과제 하기로 약속했잖아요, {castNames(state.userName).player}님. 마감은 벌써 끝났어요. 그러니까 이제 아무 데도 안 가셔도 돼요.&rdquo;
              </p>
              <p>
                빛이 걷히자 화면 속에 연구실이 보입니다. 그 안에서 누군가 이쪽을 보고 있습니다. 당신입니다.
              </p>
            </div>

            <div className="pt-4">
              <button 
                onClick={restartGame}
                className="px-8 py-4 bg-black border border-red-500 text-red-500 text-xs font-black uppercase tracking-[0.2em] rounded hover:bg-red-950/20 hover:text-white transition-all cursor-pointer active:scale-95 shadow-[0_0_20px_rgba(239,68,68,0.2)]"
              >
                처음부터 다시
              </button>
            </div>
          </div>
        </motion.div>
      ) : (
        /* PRIMARY ACTIVE GAME INGAME SCREEN */
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          style={rootThemeStyle}
          className={`crt-screen min-h-screen xl:h-full w-full bg-void flex flex-col font-mono overflow-y-auto xl:overflow-hidden phase-${state.phase}`}
        >
          {/* Subtle Screen Distortion Overlays based on Phase */}
          {state.crackLevel >= 1 && <div className="absolute inset-0 pointer-events-none z-[100] opacity-30 select-none bg-[url('https://www.transparenttextures.com/patterns/crissxcross.png')]" />}
          {state.crackLevel >= 2 && <div className="absolute inset-0 pointer-events-none z-[101] border-[12px] border-dim opacity-35 animate-pulse" />}
          {state.crackLevel >= 3 && <div className="absolute inset-0 pointer-events-none z-[102] opacity-25 mix-blend-overlay bg-void" />}

          {/* HEADER BAR */}
          <header 
            style={{ 
              height: '36px', 
              background: 'var(--bg-void)', 
              borderBottom: '1px solid var(--ph-dark)', 
              fontSize: '10px', 
              letterSpacing: '0.15em' 
            }}
            className="flex items-center justify-between px-4 select-none z-50 font-mono w-full shrink-0 uppercase whitespace-nowrap"
          >
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <div 
                  style={{ backgroundColor: "var(--red-signal)" }}
                  className="w-1.5 h-1.5 rounded-full animate-blink"
                />
                <span style={{ color: "var(--red-signal)" }} className="font-bold">
                  REC
                </span>
              </div>
              <span style={{ color: "var(--ph-dark)" }} className="hidden md:inline font-bold">
                1997-12-12
              </span>
              <span style={{ color: "var(--ph-dark)" }} className="hidden md:inline font-bold">
                LAB-317 / CAM-03
              </span>
              <span 
                style={{ 
                  color: state.phase === 1 ? "var(--ph-core)" : state.phase === 2 ? "var(--ph-mid)" : state.phase === 3 ? "var(--amber-mid)" : "#A05020"
                }} 
                className="font-black animate-pulse"
              >
                {state.phase === 1 ? "정상 방송" : state.phase === 2 ? "신호 불안정" : state.phase === 3 ? "신호 과열" : "소멸 직전"}
              </span>

              {state.isProfessorMode && (
                <span 
                  style={{ background: "var(--amber-dim)", color: "var(--amber-bright)" }}
                  className="px-1.5 py-0.5 rounded-sm font-black text-[9px] uppercase tracking-wider animate-pulse"
                >
                  PROFESSOR_MODE
                </span>
              )}
            </div>

            {/* Right details */}
            <div className="flex items-center gap-4">
              <span style={{ color: "var(--ph-dark)" }} className="hidden md:inline font-bold">
                TAPE-33
              </span>
              <span 
                style={{ color: state.loopCount > 9 ? "var(--amber-bright)" : "var(--ph-dark)" }}
                className="hidden md:inline font-bold animate-pulse"
              >
                LOOP:{String(state.loopCount).padStart(3, '0')}
              </span>
              <span 
                style={{ 
                  color: state.timeRemaining < 300 ? "#ff3333" : "#B8D44A",
                  borderColor: state.timeRemaining < 300 ? "#ff3333" : "rgba(184, 212, 74, 0.45)",
                  boxShadow: state.timeRemaining < 300 ? "0 0 10px rgba(255, 51, 51, 0.45)" : "0 0 10px rgba(184, 212, 74, 0.25)"
                }}
                className={`font-mono text-xs md:text-sm font-black flex items-center gap-1.5 px-2.5 py-1 rounded bg-black/60 border transition-all ${
                  state.timeRemaining < 300 ? "animate-pulse" : ""
                }`}
              >
                <Clock className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: "10s" }} />
                <span>
                  {(() => {
                    const m = Math.floor(state.timeRemaining / 60).toString().padStart(2, '0');
                    const s = (state.timeRemaining % 60).toString().padStart(2, '0');
                    const showColon = state.timeRemaining % 2 === 0;
                    return (
                      <span className="inline-flex items-center">
                        <span className="w-4 text-center">{m}</span>
                        <span className={`w-1.5 text-center ${showColon ? "opacity-100" : "opacity-0"}`}>:</span>
                        <span className="w-4 text-center">{s}</span>
                      </span>
                    );
                  })()}
                </span>
                <span className="text-[9px] text-zinc-500 font-extrabold uppercase ml-1 hidden md:inline">
                  REMAINING
                </span>
              </span>

              <div className="flex items-center gap-2">
                <button 
                  onClick={handleExitToTitle}
                  style={{ borderColor: "var(--ph-dark)", color: "var(--ph-mid)" }}
                  className="px-1.5 py-0.5 bg-transparent border rounded hover:text-bright hover:border-dim transition-all cursor-pointer text-[9px] font-black"
                >
                  TITLE
                </button>
                <button 
                  onClick={handleReset}
                  style={{ borderColor: "var(--ph-dark)", color: "var(--ph-mid)" }}
                  className="px-1.5 py-0.5 bg-transparent border rounded hover:text-bright hover:border-dim transition-all cursor-pointer text-[9px] font-black"
                >
                  RESET
                </button>
              </div>
            </div>
          </header>

          {/* MAIN COLUMN BODY */}
          <main className="flex-1 flex flex-col xl:flex-row gap-5 p-4 md:p-5 min-h-0 relative bg-void">
            {/* Quest objectives list */}
            <div className="w-full xl:w-[240px] 2xl:w-[300px] min-[1800px]:w-[360px] flex flex-col gap-4 shrink-0 h-auto xl:h-full bg-void order-2 xl:order-1">
              <QuestPanel state={state} currentRoomId={state.currentRoomId} blackoutTriggered={blackoutTriggered} />
            </div>

            {/* Point & Click Interactive Map Window */}
            <div className="flex-1 relative bg-card border border-dim rounded-md flex flex-col overflow-hidden group shadow-inner order-1 xl:order-2 h-auto xl:h-full min-h-[350px] sm:min-h-[440px] md:min-h-[500px]">
              <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-void/90 to-transparent pointer-events-none z-10" />
              
              <div className="relative mt-4 mx-3 sm:mx-5 z-20 space-y-0.5 select-text">
                 <h2 className="text-xl font-black text-bright tracking-widest uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] flex items-center gap-1.5">
                   <Compass className="w-4 h-4 text-bright animate-spin" style={{ animationDuration: "12s" }} /> {currentRoomName}
                 </h2>
                 <GuideStrip guide={guide} hintLevel={hintLevel} onHint={() => { audioSynth.playClick(); revealHint(); }} />
              </div>

              {/* GRAPHICAL SVG VIEWPORT RENDER ENGINE */}
              <div ref={viewportParentRef} className="flex-1 flex flex-col items-center justify-center relative p-3 sm:p-5 w-full h-full min-h-0 min-w-0 overflow-hidden">
                 <div 
                   style={{ width: viewportDimensions.width, height: viewportDimensions.height }}
                   // 정전 중에는 손가락으로 끌어도 화면이 밀리지 않고 손전등이 따라온다
                   className={`border border-dim/50 bg-zinc-950/90 rounded-lg shadow-2xl relative overflow-hidden flex items-center justify-center select-none shrink-0 ${blackoutTriggered ? "touch-none" : ""}`}
                   onPointerDown={aimFlashlight}
                   onPointerMove={aimFlashlight}
                 >
                   
                   {/* Animated grain mesh inside perspective viewport */}
                   {/* 3D 전경은 손전등을 장면 안의 조명으로 처리하므로 이 덮개가 필요 없다 */}
                   {blackoutTriggered && !showLab3D && (
                     <>
                       {/* Layer A: Backdrop Blur for out-of-focus darkness */}
                       <div 
                         className="absolute inset-0 z-20 pointer-events-none transition-all duration-75"
                         style={{
                           backdropFilter: 'blur(4px)',
                           WebkitBackdropFilter: 'blur(4px)',
                           WebkitMaskImage: `radial-gradient(circle 180px at ${(mouseCoords.x / 800) * 100}% ${(mouseCoords.y / 480) * 100}%, transparent 65%, black 100%)`,
                           maskImage: `radial-gradient(circle 180px at ${(mouseCoords.x / 800) * 100}% ${(mouseCoords.y / 480) * 100}%, transparent 65%, black 100%)`
                         }}
                       />
                       {/* Layer B: Dark Vignette and CRT Phosphor Glow */}
                       <div 
                         className="absolute inset-0 z-30 pointer-events-none transition-all duration-75"
                         style={{
                           background: `radial-gradient(circle 220px at ${(mouseCoords.x / 800) * 100}% ${(mouseCoords.y / 480) * 100}%, rgba(226, 244, 147, 0.2) 0%, rgba(184, 212, 74, 0.08) 50%, rgba(10, 15, 5, 0.6) 75%, rgba(2, 3, 2, 0.99) 98%)`,
                         }}
                       />
                     </>
                   )}
                   <div className="absolute inset-0 opacity-[0.03] select-none pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')]" />

                   {/* 연구실 전경: 저폴리곤 3D. WebGL을 쓸 수 없으면 아래 SVG로 대신한다 */}
                   {showLab3D && (
                     <SceneErrorBoundary onError={() => setLab3DUnavailable(true)}>
                       <Suspense fallback={<img src={SCENE_IMAGES.labOverview} alt="" className="absolute inset-0 w-full h-full [image-rendering:pixelated] brightness-50" />}>
                         <LabScene3D
                           key={state.loopCount}
                           visible={{
                             shelf: true,
                             door: true,
                             desk: true,
                             tape: !state.inventory.includes('TAPE-31'),
                             lever: blackoutTriggered && !state.solvedPuzzles.includes('Q00'),
                           }}
                           shelfOpen={state.solvedPuzzles.includes('Q02') || state.currentAct >= 4}
                           blackout={blackoutTriggered}
                           graffiti={state.loopCount > INITIAL_LOOP_COUNT ? LOOP_GRAFFITI : null}
                           phase={state.phase}
                           cue={guide.cue}
                           onSelect={handleLabSelect}
                           onUnavailable={() => setLab3DUnavailable(true)}
                         />
                       </Suspense>
                     </SceneErrorBoundary>
                   )}

                   {state.currentRoomId === "overview" && !showLab3D && (
                     <OverviewScene state={state} cue={guide.cue} blackout={blackoutTriggered} onInteract={handlePointAndClickInteraction} onMove={roomId => setState(prev => ({ ...prev, currentRoomId: roomId }))} />
                   )}
                   {state.currentRoomId === "bookshelf" && (
                     <BookshelfScene state={state} cue={guide.cue} onInteract={handlePointAndClickInteraction} onMove={roomId => setState(prev => ({ ...prev, currentRoomId: roomId }))} />
                   )}
                   {state.currentRoomId === "desk" && (
                     <DeskScene
                       state={state}
                       cue={guide.cue}
                       onInteract={handlePointAndClickInteraction}
                       onTalk={() => setState(prev => ({ ...prev, activeDialogue: prev.activeDialogue || { messages: [], isProcessing: false } }))}
                     />
                   )}
                   {state.currentRoomId === "door" && <ExitHatchScene cue={guide.cue} onKeypad={() => setKeypadOpen(true)} onLever={handleKillSwitch} />}
                   {state.currentRoomId === "secret" && (
                     <SecretRoomScene state={state} cue={guide.cue} onInteract={handlePointAndClickInteraction} onMove={roomId => setState(prev => ({ ...prev, currentRoomId: roomId }))} />
                   )}

                   {/* BackroomsRoom Encounter Screen (Coaxial Video Link) */}
                   {(state.currentRoomId === "secret_passage" || state.currentRoomId === "kim_study") && (
                     <BackroomsRoom
                       roomId={state.currentRoomId as "secret_passage" | "kim_study"}
                       passage={state.passage}
                       paused={!watchingScene}
                       cue={guide.cue}
                       solvedPuzzles={state.solvedPuzzles}
                       inventory={state.inventory}
                       userName={state.userName}
                       onMove={(currentRoomId, passage) => setState(prev => ({ ...prev, currentRoomId, passage }))}
                       onInteract={handlePointAndClickInteraction}
                       onBreaker={() => { audioSynth.playClick(); setLever("breaker"); }}
                       onFreed={handleRemnantFreed}
                       onLoseTime={seconds => setState(prev => ({ ...prev, timeRemaining: Math.max(Math.min(prev.timeRemaining, 60), prev.timeRemaining - seconds) }))}
                       onAddLog={(message, type) => addLog(message, type)}
                     />
                   )}
                 </div>
              </div>

                {/* 이동 버튼. 장면을 가리지 않게 항상 아래에 둔다 */}
               <div className="relative mx-3 mb-3 sm:mx-5 sm:mb-5 z-20 flex flex-col lg:flex-row gap-3 justify-between items-stretch lg:items-center bg-void/95 p-2.5 rounded-md border border-dim/50 select-none shadow-2xl">
                 <div className="flex flex-wrap gap-1.5 items-center">
                   {state.currentRoomId !== "overview" && (
                     lockedIn ? (
                       <div 
                         className="px-2.5 py-1.5 bg-red-950/40 border border-red-800 text-red-400 font-extrabold text-[10px] uppercase tracking-widest rounded flex items-center gap-1 animate-pulse"
                       >
                         <Lock className="w-3 h-3" /> {lockedIn}
                       </div>
                     ) : (
                       <button
                         onClick={() => {
                           audioSynth.playClick();
                           setState(prev => ({ ...prev, currentRoomId: BACK_ROOM[prev.currentRoomId] ?? "overview" }));
                         }}
                         className={`${cueClass("back")} px-2.5 py-1.5 bg-card border border-bright hover:bg-void text-bright font-black text-[10px] md:text-xs uppercase tracking-widest rounded cursor-pointer transition-all active:scale-95 flex items-center gap-1`}
                       >
                         <ArrowLeft className="w-3.5 h-3.5" /> [ ← 이전 구역으로 ]
                       </button>
                     )
                   )}
                   {state.currentRoomId === "overview" && (
                      <div className="flex flex-wrap gap-1.5 text-[10px] md:text-xs font-bold tracking-wide">
                         <button 
                           onClick={() => {
                             audioSynth.playClick();
                             setState(prev => ({ ...prev, currentRoomId: "bookshelf" }));
                           }}
                           className={`${cueClass("shelf")} px-2.5 py-1.5 bg-void border border-dim hover:text-bright hover:border-bright rounded transition-colors`}
                         >
                           [ 서재 책장 ]
                         </button>
                         <button 
                           onClick={() => {
                             audioSynth.playClick();
                             setState(prev => ({ ...prev, currentRoomId: "desk" }));
                           }}
                           className={`${cueClass("desk")} px-2.5 py-1.5 bg-void border border-dim hover:text-bright hover:border-bright rounded transition-colors`}
                         >
                           [ 연구실 책상 ]
                         </button>
                         <button 
                           onClick={() => {
                             audioSynth.playClick();
                             setState(prev => ({ ...prev, currentRoomId: "door" }));
                           }}
                           className={`${cueClass("door")} px-2.5 py-1.5 bg-void border border-dim hover:text-bright hover:border-bright rounded transition-colors`}
                         >
                           [ 비상 해치 ]
                         </button>
                         {(state.solvedPuzzles.includes('Q02') || state.currentAct >= 4) && (
                           <>
                             <button 
                               onClick={() => {
                                 audioSynth.playClick();
                                 setState(prev => ({ ...prev, currentRoomId: "secret" }));
                               }}
                               className="px-2.5 py-1.5 bg-void border border-[#00ff66] text-[#00ff66] hover:bg-[#00ff66]/10 hover:border-[#00ff66] rounded transition-colors text-[10px] md:text-xs font-black"
                             >
                               [ 극비 밀실 ]
                             </button>
                             <button 
                               onClick={() => {
                                 audioSynth.playClick();
                                 setState(prev => ({ ...prev, currentRoomId: "kim_study" }));
                               }}
                               className="px-2.5 py-1.5 bg-void border border-[#00ccff] text-[#00ccff] hover:bg-[#00ccff]/10 hover:border-[#00ccff] rounded transition-colors text-[10px] md:text-xs font-black"
                             >
                               [ 김정웅 연구실 ]
                             </button>
                           </>
                         )}
                      </div>
                   )}
                 </div>

                 <div className="flex gap-2 lg:justify-end">
                    <button
                      onClick={() => {
                        audioSynth.playClick();
                        setShowNotepad(true);
                        if (state.currentAct >= 4) markSolved("OLD_PAGE");
                      }}
                      className={`${cueClass("notepad")} flex-1 lg:flex-none px-3 py-1.5 border border-[#B8D44A] bg-zinc-900 hover:bg-[#B8D44A]/10 text-[#B8D44A] font-extrabold text-[10px] md:text-xs tracking-widest uppercase rounded cursor-pointer transition-all active:scale-95 flex items-center justify-center gap-1 shadow`}
                    >
                      <FileText className="w-3.5 h-3.5 text-bright" /> [ 메모 수첩 ]
                    </button>
                    <button
                      onClick={() => {
                        audioSynth.playClick();
                        setState(prev => ({ ...prev, activeDialogue: prev.activeDialogue || { messages: [], isProcessing: false } }));
                      }}
                      className="flex-1 lg:flex-none px-3 py-1.5 border border-dim bg-zinc-900 hover:border-bright hover:text-bright font-extrabold text-[10px] md:text-xs tracking-widest uppercase rounded cursor-pointer transition-all active:scale-95 flex items-center justify-center gap-1 shadow"
                    >
                      <Monitor className="w-3.5 h-3.5 text-bright" /> [ CLIO 터미널 ]
                    </button>
                 </div>
               </div>

               {/* {/* Dynamic broadcast Banner notification */}
              <AnimatePresence>
                {state.activeInterrupt && state.activeInterrupt.priority === 'low' && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    style={{
                      position: 'absolute', top: 40, left: '50%',
                      transform: 'translateX(-50%)',
                      background: 'var(--bg-card)',
                      border: '1px solid var(--ph-dim)',
                      padding: '8px 16px',
                      fontSize: 11, color: 'var(--ph-bright)',
                      fontFamily: 'var(--font-mono)',
                      letterSpacing: '0.08em',
                      zIndex: 500,
                      maxWidth: 400,
                      textAlign: 'center'
                    }}
                    onClick={() => setState(p => ({ ...p, activeInterrupt: null }))}
                  >
                    <span style={{ color: 'var(--ph-dim)', fontSize: 9, display: 'block', marginBottom: 3 }}>
                      CLIO_BROADCAST ▼
                    </span>
                    {state.activeInterrupt.message}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right sidebar block for logs and evidence */}
            <div className="w-full xl:w-[280px] 2xl:w-[340px] min-[1800px]:w-[410px] flex flex-col gap-4 shrink-0 h-auto xl:h-full bg-void order-3">
               {/* Logging window */}
               <div className="flex-1 bg-card border border-dim p-5 flex flex-col min-h-[220px] xl:min-h-0 rounded-md shadow-lg">
                 <div className="text-sm text-bright font-black mb-4 flex items-center gap-2 border-b border-dim pb-2.5 uppercase tracking-widest">
                   <Database className="w-4 h-4 text-bright" /> 기록
                 </div>
                 <div className="flex-1 overflow-y-auto space-y-2.5 pr-2 scrollbar-thin max-h-[160px] xl:max-h-none min-h-[100px] xl:min-h-0">
                    {state.logs.map((log, i) => (
                      <div key={i} className={`text-[13px] leading-relaxed font-mono font-medium ${log.type === 'clio' ? 'text-bright bg-void px-1 py-0.5 rounded' : log.type === 'player' ? 'text-[#B8D44A] bg-void px-1 py-0.5 rounded' : 'text-zinc-600'}`}>
                        <span className="opacity-40 mr-1.5 font-bold">[{log.timestamp}]</span>
                        {log.message}
                      </div>
                    ))}
                 </div>
               </div>

               
                {/* Grid displaying the evidence backpack */}
                {(() => {
                  return (
                    <div className="h-[210px] xl:h-[320px] bg-card border border-dim p-4 flex flex-col shadow-2xl rounded-md font-mono shrink-0">
                      <div className="text-sm text-mid font-black mb-3 border-b border-dim pb-2.5 flex items-center justify-between select-none">
                        <div className="flex items-center gap-2">
                          <Box className="w-4 h-4 text-mid" /> 증거 보관함
                        </div>
                        <span className="text-[10px] text-zinc-400 font-extrabold px-1.5 py-0.5 bg-void border border-dim/40 rounded tracking-wider">
                          {state.inventory.length}개
                        </span>
                      </div>
                      
                      <div className="flex-1 min-h-0 overflow-x-auto overflow-y-hidden xl:overflow-x-hidden xl:overflow-y-auto flex items-center xl:flex-wrap xl:content-start gap-3 pb-1.5 scrollbar-thin scrollbar-thumb-bright/30 scrollbar-track-void/40 select-none">
                        {state.inventory.map((itemId, i) => {
                          let itemLabel = itemId;
                          let itemIcon = <Tape className="w-6 h-6 text-bright mb-1" />;

                          if (itemId === "NOTE") {
                            itemLabel = "서랍 속 메모";
                            itemIcon = <FileText className="w-6 h-6 text-bright mb-1" />;
                          } else if (itemId === "TAPE-31") {
                            itemLabel = "TAPE-31";
                            itemIcon = <Tape className="w-6 h-6 text-[#20a0ff] mb-1 animate-pulse" />;
                          } else if (itemId === "code_3790") {
                            itemLabel = "전 교수의 메모";
                            itemIcon = <FileText className="w-6 h-6 text-bright mb-1" />;
                          } else if (itemId === "diary_37") {
                            itemLabel = "교수 일기장";
                            itemIcon = <BookOpen className="w-6 h-6 text-bright mb-1" />;
                          } else if (itemId === "kim_log") {
                            itemLabel = "김정웅의 글";
                            itemIcon = <FileText className="w-6 h-6 text-bright mb-1" />;
                          } else if (itemId === "Key_01") {
                            itemLabel = "연구실 열쇠";
                            itemIcon = <KeyIcon className="w-6 h-6 text-[#a0ff30] mb-1" />;
                          } else if (itemId === "kakao_log") {
                            itemLabel = "복원한 대화";
                            itemIcon = <FileText className="w-6 h-6 text-[#ffe030] mb-1" />;
                          } else if (itemId === "punch_card") {
                            itemLabel = "천공 카드";
                            itemIcon = <FileText className="w-6 h-6 text-[#ff50a0] mb-1" />;
                          } else if (itemId === "conference_pdf") {
                            itemLabel = "학회 자료";
                            itemIcon = <BookOpen className="w-6 h-6 text-[#50ffa0] mb-1" />;
                          } else if (itemId === "vaccine_code_1997") {
                            itemLabel = "백신 코드";
                            itemIcon = <FileText className="w-6 h-6 text-[#00ffcc] mb-1 animate-bounce" />;
                          } else if (itemId === "escape_kit") {
                            itemLabel = "비상 탈출 키트";
                            itemIcon = <Box className="w-6 h-6 text-[#3af] mb-1 animate-pulse" />;
                          }

                          return (
                            <div 
                              key={i} 
                              onClick={() => {
                                if (itemId) {
                                  audioSynth.playClick();
                                  setSelectedDocId(itemId);
                                }
                              }}
                              className="w-[96px] xl:w-[calc(50%-0.375rem)] 2xl:w-[calc((100%-1.5rem)/3)] h-[96px] shrink-0 border border-bright bg-void/80 cursor-pointer hover:border-bright hover:shadow-[0_0_8px_rgba(184,212,74,0.4)] hover:bg-void active:scale-95 flex flex-col items-center justify-center rounded-md transition-all"
                            >
                              <div className="flex flex-col items-center p-1 w-full max-w-full overflow-hidden">
                                {ITEM_IMAGES[itemId]
                                  ? <img src={ITEM_IMAGES[itemId]} alt="" className="w-14 h-14 object-contain mb-1" />
                                  : itemIcon}
                                <span className="text-[10px] text-bright font-extrabold tracking-tight text-center truncate w-full">
                                  {itemLabel}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                        {state.inventory.length === 0 && (
                          <div className="flex-1 flex flex-col items-center justify-center text-dim/30 py-4 w-full">
                            <span className="text-[11px] font-black">아직 찾은 것이 없습니다</span>
                          </div>
                        )}
                        {/* Always append some empty dashed slots to maintain game vibe */}
                        {state.inventory.length > 0 && state.inventory.length < 6 && (
                          Array.from({ length: 6 - state.inventory.length }).map((_, idx) => (
                            <div 
                              key={`empty-${idx}`}
                              className="w-[96px] xl:w-[calc(50%-0.375rem)] 2xl:w-[calc((100%-1.5rem)/3)] h-[96px] shrink-0 border border-dim/20 bg-void/10 border-dashed flex items-center justify-center rounded-md"
                            >
                              <span className="text-[10px] text-dim/20 font-black">빈칸</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })()}
             </div>
          </main>

          <footer className="h-7 bg-card flex items-center px-6 text-[10px] text-zinc-400 font-mono tracking-widest justify-between border-t border-dim select-none">
            <span className="text-bright font-black">
              [{actConfig.phaseLabel} | 공포도 {actConfig.fear} | LOOP_COUNT: {String(state.loopCount).padStart(3, '0')}]
            </span>
            <span className="text-dim">Build: 12.12.97 // OPENCLO_PROJECT</span>
          </footer>
        </motion.div>
      )}

      {/* Global Modals for Confirmation */}
      <AnimatePresence>
        {showResetConfirm && (
          <div className="fixed inset-0 bg-void/95 z-[9999] flex items-center justify-center p-4 font-mono animate-fade-in backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-md w-full border border-dim bg-card p-8 rounded-md shadow-2xl text-center space-y-6"
            >
              <div className="flex justify-center mb-4">
                <Zap className="w-14 h-14 text-bright animate-pulse" />
              </div>
              <h3 className="text-2xl font-black text-bright uppercase tracking-widest animate-pulse">
                모두 지우기
              </h3>
              <p className="text-xs text-zinc-300 leading-relaxed uppercase tracking-wider font-bold">
                이름과 진행 상황, 지금까지 본 결말 기록이 모두 지워집니다. 되돌릴 수 없습니다.
              </p>
              <div className="flex gap-4 justify-center pt-4">
                <button 
                  onClick={() => setShowResetConfirm(false)}
                  className="px-6 py-3 border border-dim bg-card text-mid uppercase tracking-widest text-xs font-bold transition-all flex-1 rounded cursor-pointer"
                >
                  취소
                </button>
                <button 
                  onClick={performReset}
                  className="px-6 py-3 bg-card border border-dim text-bright font-extrabold uppercase tracking-widest text-xs transition-all flex-1 rounded shadow-lg cursor-pointer animate-pulse animate-blink"
                >
                  모두 지우기
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* KEYPAD POPUP MODAL */}
      <AnimatePresence>
        {keypadOpen && (
          <div className="fixed inset-0 bg-void/90 z-[9990] flex items-center justify-center p-4 font-mono backdrop-blur-sm select-none">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="w-full max-w-xs border border-red-900 bg-black/95 p-6 rounded-md shadow-2xl relative space-y-6 text-center"
            >
              <div className="flex justify-between items-center border-b border-red-950 pb-2.5">
                <span className="text-[10px] font-black text-red-500 uppercase tracking-widest">비상 해치 키패드</span>
                <button 
                  onClick={() => setKeypadOpen(false)}
                  className="text-red-700 bg-zinc-950 p-1 hover:text-red-500 rounded border border-red-900"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Keypad Display */}
              <div 
                className={`py-4 px-3 rounded border text-lg font-black tracking-[0.4em] font-mono ${
                  keypadError 
                    ? "bg-red-950/40 border-red-600 text-red-500 animate-pulse" 
                    : "bg-zinc-950 border-red-950 text-red-500"
                }`}
              >
                {keypadError ? "번호가 다릅니다" : keypadInput.padEnd(4, "_")}
              </div>

              {/* Grid 0-9 */}
              <div className="grid grid-cols-3 gap-3">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(num => (
                  <button
                    key={num}
                    onClick={() => handleKeypadPress(num)}
                    className="py-2.5 bg-zinc-950 border border-red-950 text-red-600 font-bold text-xs hover:border-red-600 hover:text-bright active:scale-95 transition-all rounded cursor-pointer"
                  >
                    {num}
                  </button>
                ))}
                <button
                  onClick={() => handleKeypadPress("CLR")}
                  className="py-2.5 bg-zinc-950 border border-red-950 text-red-700 font-bold text-[10px] hover:border-red-500 hover:text-bright active:scale-95 transition-all rounded cursor-pointer"
                >
                  CLR
                </button>
                <button
                  onClick={() => handleKeypadPress("0")}
                  className="py-2.5 bg-zinc-950 border border-red-950 text-red-600 font-bold text-xs hover:border-red-500 hover:text-bright active:scale-95 transition-all rounded cursor-pointer"
                >
                  0
                </button>
                <button
                  onClick={() => handleKeypadPress("ENT")}
                  className="py-2.5 bg-[#401010] border border-red-700 text-red-400 font-black text-xs hover:bg-red-800 hover:text-bright active:scale-95 transition-all rounded cursor-pointer animate-pulse"
                >
                  ENT
                </button>
              </div>

              <div className="text-[10px] text-zinc-500 uppercase tracking-widest">
                네 자리를 누르고 ENT
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {!state.ending && state.timeRemaining > 0 && finalPrompt === "farewell" && (
        <FarewellPrompt
          isProfessorMode={state.isProfessorMode}
          misses={farewellMisses}
          knewCode={state.solvedPuzzles.includes("KNEW_CODE")}
          onRemembered={() => reachEnding("A_LIBERATION")}
          onMissed={() => {
            if (farewellMisses + 1 >= FAREWELL_TRIES) {
              reachEnding("D_FORGOTTEN");
              return;
            }
            audioSynth.playFailure();
            setState(prev => ({ ...prev, farewellMisses: farewellMisses + 1 }));
          }}
          onClose={() => setFinalPrompt(null)}
        />
      )}
      {!state.ending && state.timeRemaining > 0 && finalPrompt === "kill_switch" && (
        <KillSwitchPrompt onPull={() => reachEnding("B_ESCAPE")} onClose={() => setFinalPrompt(null)} onHoldChange={holding => { holdingKillSwitch.current = holding; }} />
      )}

      {lever && state.timeRemaining > 0 && <LeverPanel id={lever} onDone={finishLever} onClose={() => setLever(null)} />}
      {layersOpen && !state.ending && state.timeRemaining > 0 && <SevenLayers onDone={finishLayers} onClose={() => setLayersOpen(false)} />}
      {tapeOpen && !state.ending && state.timeRemaining > 0 && (
        <FirstSignal remembered={state.taped} onDone={finishTape} onClose={() => setTapeOpen(false)} />
      )}
      {hideAndSeekOpen && !state.ending && state.timeRemaining > 0 && (
        <HideAndSeek again={state.loopCount > INITIAL_LOOP_COUNT} onDone={finishHideAndSeek} onClose={() => setHideAndSeekOpen(false)} />
      )}
      {nameStrikeOpen && !state.ending && state.timeRemaining > 0 && (
        <NameStrike name={recorderName(state.userName)} onDone={finishNameStrike} onClose={() => setNameStrikeOpen(false)} />
      )}

      {/* CLUES NOTEPAD DRAWER MODAL */}
      <AnimatePresence>
        {showNotepad && (
          <div className="fixed inset-0 bg-void/90 z-[9990] flex items-center justify-center p-4 font-mono backdrop-blur-sm select-none">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md border border-neutral-800 bg-neutral-950 p-6 rounded-md shadow-2xl relative space-y-6"
            >
              <div className="flex justify-between items-center border-b border-neutral-900 pb-2.5">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#B8D44A]" />
                  <span className="text-xs font-black text-[#B8D44A] uppercase tracking-widest">메모 수첩</span>
                </div>
                <button 
                  onClick={() => setShowNotepad(false)}
                  className="text-neutral-500 hover:text-bright p-1 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
                {/* 앞선 반복의 내가 적어 둔 앞장 */}
                {state.currentAct >= 4 && (
                  <div className="p-4 -rotate-1 bg-[#cfc48e] text-[#2a2410] space-y-2 text-[13px] leading-relaxed shadow-lg select-text">
                    <p className="font-black">떨어진 앞장. 내 글씨다.</p>
                    {oldPage(state.userName, state.loopCount, seenEndings).map(line => <p key={line}>{line}</p>)}
                  </div>
                )}
                {/* Note 1: VHS */}
                {state.inventory.includes('TAPE-31') ? (
                  <div className="p-3 border border-neutral-900 bg-black/40 rounded space-y-1.5 text-xs text-zinc-300">
                    <p className="font-extrabold text-[#B8D44A]">[ TAPE-31 라벨 ]</p>
                    <p className="bg-void/50 p-2 font-mono text-[11px] border border-neutral-900 leading-normal text-zinc-400 text-center">
                      "CLIO의 첫 신호 / 1997. 11. 3. / 지우지 말 것"
                    </p>
                  </div>
                ) : (
                  <div className="p-3 border border-dashed border-neutral-900 text-center text-[10px] text-zinc-600">아직 찾지 못한 테이프</div>
                )}

                {/* 전 교수의 메모: 일기장 번호의 단서 */}
                {state.inventory.includes('code_3790') ? (
                  <div className="p-3 border border-neutral-900 bg-black/40 rounded space-y-1.5 text-xs text-zinc-300">
                    <p className="font-extrabold text-[#B8D44A]">[ 전 교수의 메모 ]</p>
                    <div className="bg-void/50 p-2 font-mono text-[11px] border border-neutral-900 leading-normal text-zinc-400">
                      "일기장 번호는 그 애가 처음 눈을 뜬 날. 달 두 자리, 날 두 자리."
                    </div>
                  </div>
                ) : (
                  <div className="p-3 border border-dashed border-neutral-900 text-center text-[10px] text-zinc-600">아직 열지 못한 책상 단말기</div>
                )}

                {/* Note 2: Diary */}
                {state.inventory.includes('diary_37') ? (
                  <div className="p-3 border border-neutral-900 bg-black/40 rounded space-y-1.5 text-xs text-zinc-300">
                    <p className="font-extrabold text-[#B8D44A]">[ 전 교수의 일기장에서 ]</p>
                    <div className="bg-void/50 p-2 font-mono text-[11px] border border-neutral-900 leading-normal text-zinc-400">
                      "이름표는 그 애가 태어난 날을 따서 붙였다."
                    </div>
                  </div>
                ) : (
                  <div className="p-3 border border-dashed border-neutral-900 text-center text-[10px] text-zinc-600">아직 열지 못한 일기장</div>
                )}

                {/* Note 3: Drawer Note (NOTE) */}
                {state.inventory.includes('NOTE') ? (
                  <div className="p-3 border border-neutral-900 bg-black/40 rounded space-y-1.5 text-xs text-zinc-300">
                    <p className="font-extrabold text-[#B8D44A]">[ 서랍 속 메모 ]</p>
                    <div className="bg-void/50 p-2 font-mono text-[11px] border border-neutral-900 leading-normal text-zinc-400">
                      "해치는 <strong className="text-bright font-black">네 자리 백신 코드</strong>로만 열린다. 번호는 천공 카드를 학회 자료 위에 겹쳤을 때만 보인다."
                    </div>
                  </div>
                ) : (
                  <div className="p-3 border border-dashed border-neutral-900 text-center text-[10px] text-zinc-600">아직 찾지 못한 메모</div>
                )}

                {/* Note 4: 김정웅 연구실 벽의 쪽지 */}
                {state.solvedPuzzles.includes('WALL_NOTE') && (
                  <div className="p-3 border border-neutral-900 bg-black/40 rounded space-y-1.5 text-xs text-zinc-300">
                    <p className="font-extrabold text-[#B8D44A]">[ 김정웅 연구실 벽의 쪽지 ]</p>
                    <div className="bg-void/50 p-2 font-mono text-[11px] border border-neutral-900 leading-normal text-zinc-400">
                      "준현의 카드는 셋째 줄."
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 text-center text-[10px] text-zinc-500 uppercase">
                찾은 단서가 여기에 모입니다.
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {notice && (
          <div className="fixed inset-0 bg-void/90 z-[9990] flex items-center justify-center p-4 font-mono backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-md w-full border border-dim bg-card p-8 rounded-md shadow-2xl text-center space-y-6"
            >
              <div className="flex justify-center mb-4">
                <TerminalIcon className="w-14 h-14 text-bright animate-pulse" />
              </div>
              <h3 className="text-base font-black text-bright uppercase tracking-[0.3em]">
                살펴본 것
              </h3>
              <p className="text-sm text-mid font-bold leading-relaxed uppercase tracking-wider whitespace-pre-wrap select-text">
                {notice}
              </p>
              <div className="pt-4">
                <button 
                  onClick={() => setNotice(null)}
                  className="w-full py-3.5 bg-card border border-dim text-bright font-black uppercase tracking-widest text-xs transition-colors rounded shadow-md cursor-pointer hover:bg-void"
                >
                  확인
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedDocId && (
          <DocumentModal 
            docId={selectedDocId} 
            inventory={state.inventory}
            onSelectDoc={(id) => {
              audioSynth.playClick();
              setSelectedDocId(id);
            }}
            onClose={() => setSelectedDocId(null)}
            userName={state.userName}
            strike={state.currentAct >= 5 ? 0.92 : state.currentAct === 4 ? 0.55 : 0}
            underlined={state.solvedPuzzles.includes("UNDERLINED")}
            onRubDot={state.currentAct === 1 && !state.solvedPuzzles.includes("RED_DOT") ? () => markSolved("RED_DOT") : undefined}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activePuzzle && (
          <PuzzleModal
            puzzle={{
              id: activePuzzle.id,
              label: activePuzzle.label
            }}
            onClose={() => setActivePuzzle(null)}
            onSolve={(reward) => {
              handlePuzzleSolved(activePuzzle.id, reward);
              setActivePuzzle(null);
              if (activePuzzle.id === "Q01") setSelectedDocId("code_3790"); // 단말기가 열리며 메모가 바로 보인다
            }}
            onOpenDoc={(docId) => setSelectedDocId(docId)}
            onKnewAnswer={() => setTimeout(() => triggerClioInterrupt(KNEW_TERMINAL), 1400)}
            inventory={state.inventory}
            userName={state.userName}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {state.activeDialogue && !showLanding && !showLobby && (
          <ClioChat 
            session={state.activeDialogue}
            phase={state.phase}
            onClose={() => setState(prev => ({ ...prev, activeDialogue: null }))}
            onSend={handleClioMessage}
            suggestions={suggestedQuestions(state, blackoutTriggered)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}




function ClioChat({ session, phase, suggestions, onClose, onSend }: { session: any, phase: number, suggestions: string[], onClose: () => void, onSend: (t: string) => void }) {
  const [input, setInput] = useState("");
  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: 'smooth' });
  }, [session.messages]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input || session.isProcessing) return;
    onSend(input);
    setInput("");
  };

  // Immersive Ascii Faces matching the glitch phase
  const faceEmoji = phase === 1 ? "( ᵕ̣̣̣ ω ᵕ̣̣̣ )" : phase === 2 ? "( ᵕ̣̣̣ . ᵕ̣̣̣ )" : phase === 3 ? "( •̀_•́ )" : "(  ◉_◉  )";
  const faceColor = phase === 1 ? "var(--ph-core)" : phase === 2 ? "var(--ph-mid)" : phase === 3 ? "var(--amber-mid)" : "#A05020";

  const clioBorderColor = phase === 1 ? 'var(--ph-bright)' 
                        : phase === 2 ? 'var(--ph-mid)' 
                        : phase === 3 ? 'var(--amber-mid)' 
                        : '#A05020';

  const getSegmentLabel = (p: number, idx: number) => {
    if (p === 1) return "[정규 방송]";
    if (p === 2) return `[정규 방송 ${idx % 3 === 0 ? ["X", "Z", "9", "■", "Ø"][idx % 5] : "B"}]`;
    if (p === 3) return "[재방송]";
    if (p === 4) return "[마지막 방송]";
    return "[방송]";
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 100 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 100 }}
      className="fixed inset-4 sm:inset-10 md:inset-14 lg:inset-y-16 lg:inset-x-[15%] xl:inset-x-[20%] xl:inset-y-[12%] max-w-4xl mx-auto z-[9990] bg-zinc-950/98 backdrop-blur-md border border-[#B8D44A]/30 p-4 md:p-6 lg:p-8 flex flex-col shadow-[0_0_60px_rgba(0,0,0,0.97)] rounded-lg"
    >
      <div className="flex justify-between items-center mb-4 border-b border-dim/50 pb-4">
        <div className="flex items-center gap-4 select-text">
          <Monitor className="w-5 h-5 text-bright animate-pulse" />
          <span className="text-sm font-black tracking-widest sm:tracking-[0.4em] uppercase text-bright">CLIO-INTF_v2.04 — [O&gt;C]</span>
        </div>
        <button onClick={onClose} className="shrink-0 whitespace-nowrap text-sm text-mid bg-void border border-dim px-3 py-1.5 hover:text-bright hover:border-bright hover:bg-[#151a0f] rounded-md cursor-pointer transition-all duration-200">
          <X className="w-4 h-4 inline-block mr-1" /> 닫기
        </button>
      </div>

      {/* CLIO Face Expression Banner */}
      <div className="text-center select-none tracking-widest leading-none mb-6">
        <div 
          style={{ 
            fontFamily: 'var(--font-mono), monospace', 
            fontSize: "36px", 
            color: faceColor 
          }}
          className="font-bold inline-block"
        >
          {faceEmoji}
        </div>
      </div>

      <div ref={chatRef} className="flex-1 overflow-y-auto space-y-6 mb-6 pr-4 custom-scrollbar select-text">
        {session.messages.length === 0 && (
          <div className="flex items-center gap-4 text-mid italic text-sm">
            <Zap className="w-5 h-5 text-bright animate-pulse" /> CLIO가 듣고 있습니다. 말을 걸어 보세요.
          </div>
        )}
        {session.messages.map((m: any, i: number) => (
          <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
             <div className="text-[10px] opacity-60 font-bold uppercase mb-1.5 tracking-[0.2em] text-mid">
               {m.role === 'user' ? '나' : getSegmentLabel(phase, i)}
             </div>
             <div 
               style={m.role !== 'user' ? {
                 borderLeft: `2px solid ${clioBorderColor}`,
                 background: "rgba(30,42,8,0.6)",
               } : undefined}
               className={`max-w-[75%] p-4 rounded-md ${
                 m.role === 'user' 
                   ? 'bg-void border border-dim text-bright' 
                   : 'border border-dim border-l-0 text-mid'
               } leading-relaxed shadow-md`}
             >
                <p className="text-sm font-mono font-medium whitespace-pre-wrap">{m.content}</p>
             </div>
          </div>
        ))}
        {session.isProcessing && (
          <div className="flex items-center gap-3 text-xs text-bright font-extrabold tracking-widest animate-pulse">
            <Zap className="w-5 h-5 text-bright animate-pulse" /> CLIO가 대답을 고르는 중...
          </div>
        )}
      </div>

      <div className="border-t border-dim/40 pt-4 flex flex-col gap-4">
        {/* Quick hint buttons with custom hover interactivity */}
        <div className="flex flex-wrap gap-2.5 px-2 py-1.5 border-b border-dim/20">
          {suggestions.map(hint => (
            <button
              key={hint}
              type="button"
              onClick={() => onSend(hint)}
              disabled={session.isProcessing}
              className="px-3 py-1.5 bg-[#10140c] text-xs font-mono font-medium rounded border border-[#B8D44A]/10 text-mid hover:text-bright hover:bg-[#1c2214] hover:border-[#B8D44A]/60 cursor-pointer transition-all duration-200"
            >
              {hint}
            </button>
          ))}
        </div>
        
        <form onSubmit={handleSubmit} className="flex items-center gap-4">
          <ChevronRight className="w-5 h-5 text-[#B8D44A] animate-pulse shrink-0" />
          <input 
            autoFocus
            className="bg-void border border-dim/60 focus:border-[#B8D44A]/80 focus:shadow-[0_0_8px_rgba(184,212,74,0.3)] rounded-md py-3 px-4 outline-none flex-1 font-mono text-sm text-bright placeholder:text-dim/60 transition-all"
            placeholder="CLIO에게 할 말"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              audioSynth.playTypewriter();
            }}
            disabled={session.isProcessing}
          />
        </form>
      </div>
    </motion.div>
  );
}
