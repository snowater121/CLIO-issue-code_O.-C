/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { EndingId } from "./constants";

export interface Scenario {
  id: string;
  title: string;
  rooms: Room[];
}

export interface Room {
  id: string;
  name: string;
  description: string;
  backgroundMedia?: string;
  interactables: Interactable[];
}

export enum InteractableType {
  ITEM = 'item',
  PUZZLE = 'puzzle',
  TERMINAL = 'terminal',
  TRANSITION = 'transition',
  DIALOGUE = 'dialogue'
}

export interface Interactable {
  id: string;
  type: InteractableType;
  label: string;
  position?: { x: number; y: number }; 
  data: any; 
}

export interface ClioInterrupt {
  id: string;
  triggerType: 'quest_complete' | 'interaction_count' | 'time_elapsed' | 'random';
  triggerValue: string | number;  // 퀘스트 ID or 횟수 or 초
  message: string;
  phase: number;                  // 최소 Phase 조건
  fired: boolean;                 // 이미 발동했는가
  priority: 'low' | 'high';      // high면 현재 행동 중단
}

/** 지하 통로에서의 상태. in/out은 건너는 중, inside는 연구실에 들어와 있는 동안이다. */
export type Passage = "none" | "in" | "inside" | "out";

export interface GameState {
  userName: string | null;
  isProfessorMode: boolean;
  phase: number;
  currentAct: number;
  currentRoomId: string;
  inventory: string[];
  solvedPuzzles: string[];
  logs: LogEntry[];
  activeDialogue: DialogueSession | null;
  interactionCount: number;
  loopCount: number;
  crackLevel: number;
  endingFlags: {
    diaryRead: boolean;
    tape32Played: boolean;
    kimSuDialogueDone: boolean;
    killSwitchUsed: boolean;
  };
  ending: EndingId | null;
  /** 바로 앞 반복이 끝난 방식. 첫 플레이라면 없다. */
  lastEnding?: EndingId | "TIMEOUT" | null;
  timeRemaining: number;
  activeInterrupt: ClioInterrupt | null;
  firedInterrupts: string[];
  passage: Passage;
  /** TAPE-31에 담은 CLIO의 첫 말. 놓친 글자는 빈칸이고, 다음 반복에도 CLIO가 기억한다. */
  taped?: string[];
  /** CLIO에게 주제별로 몇 번 말을 걸었는지. 같은 대답을 되풀이하지 않게 한다. */
  talked?: Record<string, number>;
  /** CLIO의 마지막 질문에 잘못 답한 횟수 */
  farewellMisses?: number;
}

export interface LogEntry {
  timestamp: string;
  message: string;
  type: 'system' | 'clio' | 'player';
}

export interface DialogueSession {
  messages: { role: 'user' | 'model'; content: string }[];
  isProcessing: boolean;
}
