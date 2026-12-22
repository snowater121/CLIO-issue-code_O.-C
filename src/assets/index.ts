import labOverview from "./scenes/lab-overview.png";
import bookshelf from "./scenes/bookshelf.png";
import desk from "./scenes/desk.png";
import exitHatch from "./scenes/exit-hatch.png";
import secretRoom from "./scenes/secret-room.png";
import corridor from "./scenes/corridor.png";
import kimStudy from "./scenes/kim-study.png";
import creature from "./creature.png";
import liberation from "./endings/liberation.png";
import escape from "./endings/escape.png";
import residue from "./endings/residue.png";
import vhs from "./items/vhs.png";
import diary from "./items/diary.png";
import lockerKey from "./items/locker-key.png";
import printerPaper from "./items/printer-paper.png";
import punchCard from "./items/punch-card.png";
import floppyDisk from "./items/floppy-disk.png";
import emergencyCase from "./items/emergency-case.png";
import academicPaper from "./items/academic-paper.png";
import type { EndingId } from "../constants";

/** 배경과 결말은 320px 폭의 픽셀 그림이다. 화면에서는 image-rendering: pixelated로 확대한다. */
export const SCENE_IMAGES = { labOverview, bookshelf, desk, exitHatch, secretRoom, corridor, kimStudy };
export const CREATURE_IMAGE = creature;
export const ENDING_IMAGES: Record<EndingId, string> = { A_LIBERATION: liberation, B_ESCAPE: escape, C_RESIDUE: residue };

/** 인벤토리 id별 그림. 여기 없는 id는 기본 아이콘으로 보여 준다. */
export const ITEM_IMAGES: Partial<Record<string, string>> = {
  VHS: vhs,
  "TAPE-31": vhs,
  JRNL: diary,
  diary_37: diary,
  KEY: lockerKey,
  Key_01: lockerKey,
  NOTE: printerPaper,
  kakao_log: printerPaper,
  punch_card: punchCard,
  kim_log: floppyDisk,
  escape_kit: emergencyCase,
  code_3790: academicPaper,
  conference_pdf: academicPaper,
};
