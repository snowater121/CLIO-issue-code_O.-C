import { useEffect, useRef } from "react";
import * as THREE from "three";
import { buildLabRoom, drawClioFace, LabHotspotId } from "../three/labRoom";
import { CueId } from "../guide";
import { disposeScene, RETRO_HEIGHT, RETRO_WIDTH, RetroPass } from "../three/retro";

export interface LabScene3DProps {
  visible: Record<LabHotspotId, boolean>;
  shelfOpen: boolean;
  blackout: boolean;
  /** 잔류 결말 뒤 벽에 남는 글씨. 없으면 null */
  graffiti: string | null;
  phase: number;
  /** 다음에 갈 곳. 그 자리의 빛이 이따금 살아났다 꺼진다 */
  cue: CueId;
  onSelect: (id: LabHotspotId) => void;
  /** WebGL을 쓸 수 없을 때 호출한다. 부모가 기존 2D 화면으로 바꾼다. */
  onUnavailable: () => void;
}

const CENTER = new THREE.Vector2(0, 0);
const HOTSPOT_IDS: LabHotspotId[] = ["shelf", "door", "desk", "tape", "lever"];
// 단계가 오를수록 CLIO의 빛이 초록 → 호박색 → 붉은색으로 변한다
const PHASE_COLORS = ["", "#b8d44a", "#e8b84a", "#e0562c"];
const FRAME_MS = 1000 / 30;

const labelFor = (id: LabHotspotId, shelfOpen: boolean) =>
  ({ shelf: shelfOpen ? "비밀 통로" : "서재 책장", door: "비상 해치", desk: "연구실 책상", tape: "TAPE-31", lever: "비상 배터리 레버" })[id];

export default function LabScene3D(props: LabScene3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRefs = useRef<Partial<Record<LabHotspotId, HTMLButtonElement | null>>>({});
  const focusRef = useRef<LabHotspotId | null>(null);
  // 매 프레임 최신 값을 읽되, 값이 바뀔 때마다 장면을 새로 만들지는 않는다
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    const host = hostRef.current!;
    const canvas = canvasRef.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "low-power" });
    } catch {
      latest.current.onUnavailable();
      return;
    }
    renderer.setPixelRatio(1);
    renderer.setSize(RETRO_WIDTH, RETRO_HEIGHT, false);
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // 색 변환은 RetroPass가 한다

    const room = buildLabRoom(latest.current.graffiti ?? "");
    const pass = new RetroPass();
    const camera = new THREE.PerspectiveCamera(56, RETRO_WIDTH / RETRO_HEIGHT, 0.1, 30);
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(0, 0);
    const gaze = new THREE.Vector2(0, 0);
    const aim = new THREE.Vector3();
    const projected = new THREE.Vector3();
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pointerInside = false;
    let hovered: LabHotspotId | null = null;
    let highlighted: LabHotspotId | null = null;
    let shelfGap = latest.current.shelfOpen ? 1 : 0;
    let frame = 0;
    let last = 0;

    const pick = (): LabHotspotId | null => {
      raycaster.setFromCamera(pointer, camera);
      // 방 전체와 부딪혀 봐야 가려진 물건이 눌리지 않는다
      let object: THREE.Object3D | null = raycaster.intersectObjects(room.scene.children, true).find(hit => {
        for (let o: THREE.Object3D | null = hit.object; o; o = o.parent) if (!o.visible) return false;
        return true;
      })?.object ?? null;
      while (object && !object.userData.hotspot) object = object.parent;
      return (object?.userData.hotspot as LabHotspotId | undefined) ?? null;
    };

    const setHighlight = (id: LabHotspotId | null) => {
      if (id === highlighted) return;
      for (const [target, on] of [[highlighted, false], [id, true]] as const) {
        if (!target) continue;
        room.hotspots[target].traverse(object => {
          if (!(object instanceof THREE.Mesh) || object.userData.keepEmissive) return;
          // 스스로 빛나게 하지 않고 받은 빛만 더 반사하게 해서, 정전 때의 어둠을 깨지 않는다
          const { color, userData } = object.material as THREE.MeshLambertMaterial;
          userData.rest ??= color.clone();
          color.copy(userData.rest);
          if (on) color.multiplyScalar(2.2);
        });
      }
      highlighted = id;
    };

    const updatePointer = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      pointerInside = true;
    };
    const handleLeave = () => { pointerInside = false; };
    const handleClick = (e: MouseEvent) => {
      updatePointer(e as PointerEvent);
      const id = pick();
      if (id && latest.current.visible[id]) latest.current.onSelect(id);
    };
    const handleContextLost = (e: Event) => { e.preventDefault(); latest.current.onUnavailable(); };

    host.addEventListener("pointermove", updatePointer);
    host.addEventListener("pointerdown", updatePointer);
    host.addEventListener("pointerleave", handleLeave);
    canvas.addEventListener("click", handleClick);
    canvas.addEventListener("webglcontextlost", handleContextLost);

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < FRAME_MS - 2) return;
      last = now;
      const t = now / 1000;
      const { visible, shelfOpen, blackout, graffiti, phase, cue } = latest.current;
      const color = PHASE_COLORS[Math.min(Math.max(phase, 1), 3)];

      // 감시 카메라처럼 아주 조금만 따라 움직인다
      const sway = calm.matches ? 0 : 1;
      gaze.lerp(pointerInside ? pointer : CENTER, 0.08);
      camera.position.set(gaze.x * 0.22 * sway + Math.sin(t * 0.5) * 0.03 * sway, 2.35 + gaze.y * 0.1 * sway + Math.sin(t * 0.8) * 0.015 * sway, 4.6);
      camera.lookAt(gaze.x * 0.35 * sway, 1.6 + gaze.y * 0.12 * sway, -2);
      camera.updateMatrixWorld();

      for (const id of HOTSPOT_IDS) room.hotspots[id].visible = visible[id];
      room.graffiti.visible = !!graffiti;
      shelfGap += ((shelfOpen ? 1 : 0) - shelfGap) * 0.05;
      room.shelfHalves[0].position.z = -0.95 - shelfGap * 0.8;
      room.shelfHalves[1].position.z = 0.95 + shelfGap * 0.8;
      room.passage.visible = shelfGap > 0.02;

      // 조명: 형광등은 이따금 꺼질 듯 깜빡인다
      const flicker = Math.sin(t * 1.3) + Math.sin(t * 3.7 + 1) > 1.72 && !calm.matches ? (Math.floor(t * 18) % 2 ? 0.15 : 0.8) : 1;
      const tubeOn = blackout ? 0 : flicker;
      room.tubeLight.intensity = 10 * tubeOn;
      room.tube.material.emissiveIntensity = tubeOn;
      room.crtLight.color.set(color);
      room.crtLight.intensity = blackout ? 0 : 14 + (calm.matches ? 0 : Math.sin(t * 23) * 0.8);
      room.ambient.intensity = blackout ? 0.05 : 0.5;
      room.doorLight.intensity = blackout ? 0.4 : 2.2;
      room.leverLight.intensity = 2 + Math.sin(t * 5) * 1.2;
      const cueAnchor = !blackout && visible[cue as LabHotspotId] ? room.anchors[cue as LabHotspotId] : null;
      // 3초에 두 번, 접촉이 나쁜 전구처럼 켜졌다 꺼진다
      const beat = t % 3.2;
      const cueGlow = calm.matches ? 0.5 : beat < 0.5 ? 1 : beat < 0.7 ? 0.2 : beat < 1.5 ? 0.8 : Math.max(0, 0.8 - (beat - 1.5));
      room.cueLight.intensity = cueAnchor ? 9 * cueGlow : 0;
      if (cueAnchor) {
        room.cueLight.position.set(cueAnchor.x * 0.8, cueAnchor.y + 0.35, cueAnchor.z + 0.7);
        if (cue === "desk") room.crtLight.intensity += 12 * cueGlow; // 책상은 모니터가 직접 깜빡인다
      }
      room.flashlight.visible = blackout;
      if (blackout) {
        raycaster.setFromCamera(pointer, camera);
        raycaster.ray.at(8, aim);
        room.flashlight.position.copy(camera.position).add(projected.set(0.25, -0.35, 0));
        room.flashlight.target.position.lerp(aim, 0.35);
      }

      drawClioFace(room.faceTexture, { color, phase, gazeX: gaze.x - 0.35, gazeY: -gaze.y, blinking: t % 5.3 < 0.14, off: blackout, time: t });

      room.scene.updateMatrixWorld();
      hovered = pointerInside ? pick() : null;
      setHighlight(hovered ?? focusRef.current);
      canvas.style.cursor = hovered ? "pointer" : "default";

      for (const id of HOTSPOT_IDS) {
        const label = labelRefs.current[id];
        if (!label) continue;
        projected.copy(room.anchors[id]).project(camera);
        label.style.left = `${(projected.x + 1) * 50}%`;
        label.style.top = `${(1 - projected.y) * 50}%`;
        label.dataset.active = String(highlighted === id);
      }

      pass.render(renderer, room.scene, camera, t);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      host.removeEventListener("pointermove", updatePointer);
      host.removeEventListener("pointerdown", updatePointer);
      host.removeEventListener("pointerleave", handleLeave);
      canvas.removeEventListener("click", handleClick);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      disposeScene(room.scene);
      pass.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div ref={hostRef} className="absolute inset-0 bg-black">
      <canvas ref={canvasRef} className="w-full h-full block" style={{ imageRendering: "pixelated" }} aria-hidden="true" />
      {HOTSPOT_IDS.filter(id => props.visible[id] && (!props.blackout || id === "lever")).map(id => (
        <button
          key={id}
          ref={el => { labelRefs.current[id] = el; }}
          type="button"
          onClick={() => props.onSelect(id)}
          onFocus={() => { focusRef.current = id; }}
          onBlur={() => { focusRef.current = null; }}
          className={`${!props.blackout && props.cue === id ? "scene-cue " : ""}absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 text-[11px] font-bold whitespace-nowrap bg-black/75 text-mid cursor-pointer outline-none data-[active=true]:text-(--ph-bright)! data-[active=true]:border-(--ph-bright)!`}
        >
          {labelFor(id, props.shelfOpen)}
        </button>
      ))}
    </div>
  );
}
