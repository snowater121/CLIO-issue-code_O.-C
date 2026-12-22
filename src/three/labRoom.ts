import * as THREE from "three";
import { grime, pixelTexture, retroMaterial, Rng, seededRandom } from "./retro";

export type LabHotspotId = "shelf" | "door" | "desk" | "vhs" | "tape31" | "lever";

export interface LabRoom {
  scene: THREE.Scene;
  hotspots: Record<LabHotspotId, THREE.Group>;
  /** 이름표를 띄울 위치 */
  anchors: Record<LabHotspotId, THREE.Vector3>;
  shelfHalves: [THREE.Group, THREE.Group];
  passage: THREE.Group;
  graffiti: THREE.Mesh;
  faceTexture: THREE.CanvasTexture;
  crtLight: THREE.PointLight;
  tubeLight: THREE.PointLight;
  tube: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  doorLight: THREE.PointLight;
  leverLight: THREE.PointLight;
  passageLight: THREE.PointLight;
  ambient: THREE.HemisphereLight;
  flashlight: THREE.SpotLight;
}

// 방 크기 (x: 좌우, y: 높이, z: 앞뒤. 카메라는 +z 쪽에 있다)
const W = 8, H = 4.2, BACK = -5, FRONT = 5;

function box(w: number, h: number, d: number, material: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}

function buildShell(scene: THREE.Scene, rng: Rng) {
  const wallTexture = (repeat: [number, number]) => pixelTexture(64, 64, ctx => {
    grime(ctx, rng, "#5c6048", 0.5, 7);
    ctx.fillStyle = "rgba(20,24,12,0.55)"; // 아래쪽 징두리 벽
    ctx.fillRect(0, 42, 64, 22);
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(0, 41, 64, 1);
  }, repeat);
  const floorTexture = pixelTexture(32, 32, ctx => {
    grime(ctx, rng, "#4a4c3c", 0.55, 2);
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, 0, 32, 1);
    ctx.fillRect(0, 0, 1, 32);
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(16, 0, 16, 16);
    ctx.fillRect(0, 16, 16, 16);
  }, [6, 8]);
  const ceilingTexture = pixelTexture(32, 32, ctx => {
    grime(ctx, rng, "#3c3e30", 0.5, 3);
    ctx.strokeStyle = "rgba(0,0,0,0.7)";
    ctx.strokeRect(0.5, 0.5, 31, 31);
  }, [5, 6]);

  const depth = FRONT - BACK, midZ = (FRONT + BACK) / 2;
  const plane = (w: number, h: number, map: THREE.Texture) =>
    new THREE.Mesh(new THREE.PlaneGeometry(w, h, 8, 8), retroMaterial({ map }));

  const back = plane(W, H, wallTexture([3, 1]));
  back.position.set(0, H / 2, BACK);
  const left = plane(depth, H, wallTexture([4, 1]));
  left.position.set(-W / 2, H / 2, midZ);
  left.rotation.y = Math.PI / 2;
  const right = plane(depth, H, wallTexture([4, 1]));
  right.position.set(W / 2, H / 2, midZ);
  right.rotation.y = -Math.PI / 2;
  const floor = plane(W, depth, floorTexture);
  floor.position.set(0, 0, midZ);
  floor.rotation.x = -Math.PI / 2;
  const ceiling = plane(W, depth, ceilingTexture);
  ceiling.position.set(0, H, midZ);
  ceiling.rotation.x = Math.PI / 2;
  scene.add(back, left, right, floor, ceiling);

  // 천장 배관
  const pipe = retroMaterial({ color: "#3a3323" });
  for (const [x, y, r] of [[-1.9, 3.95, 0.11], [-1.6, 3.98, 0.07], [2.4, 3.9, 0.14]]) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, depth, 6), pipe);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, midZ);
    scene.add(mesh);
  }
}

function buildShelfHalf(rng: Rng, length: number): THREE.Group {
  const group = new THREE.Group();
  const wood = retroMaterial({
    map: pixelTexture(32, 32, ctx => {
      grime(ctx, rng, "#4a3720", 0.5, 0);
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      for (let y = 0; y < 32; y += 4) ctx.fillRect(0, y + Math.floor(rng() * 2), 32, 1);
    }),
  });
  const height = 3.3, depth = 0.55;
  group.add(box(0.05, height, length, wood, -depth / 2, height / 2));
  for (const side of [-1, 1]) group.add(box(depth, height, 0.08, wood, 0, height / 2, side * (length / 2 - 0.04)));

  const bookColors = ["#5a2016", "#6b3a18", "#23382c", "#26313f", "#4d4524", "#38243a", "#6a5d3a", "#2b2b26"];
  const spines = bookColors.map(color => retroMaterial({
    map: pixelTexture(8, 16, ctx => {
      grime(ctx, rng, color, 0.6, 1);
      ctx.fillStyle = "rgba(220,200,140,0.35)"; // 제목 자리의 바랜 금박
      ctx.fillRect(2, 3, 4, 1);
      ctx.fillRect(2, 5, 4, 1);
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(0, 0, 1, 16);
    }),
  }));

  const levels = 5, gap = height / levels;
  for (let level = 0; level <= levels; level++) {
    group.add(box(depth, 0.06, length, wood, 0, Math.min(level * gap + 0.03, height)));
    if (level === levels) break;
    let z = -length / 2 + 0.12;
    while (z < length / 2 - 0.2) {
      const thickness = 0.06 + rng() * 0.1;
      if (rng() < 0.1) { z += 0.15 + rng() * 0.25; continue; } // 책이 빠진 틈
      const h = gap * (0.6 + rng() * 0.27);
      const book = box(0.36, h, thickness, spines[Math.floor(rng() * spines.length)], 0.03 + rng() * 0.08, level * gap + 0.06 + h / 2, z + thickness / 2);
      if (rng() < 0.12) book.rotation.x = 0.16;
      group.add(book);
      z += thickness + 0.008;
    }
  }
  return group;
}

function buildDoor(rng: Rng): THREE.Group {
  const group = new THREE.Group();
  const steelTexture = () => pixelTexture(32, 64, ctx => {
    grime(ctx, rng, "#5b5f52", 0.55, 8);
    ctx.fillStyle = "rgba(70,30,8,0.45)"; // 녹
    for (let i = 0; i < 14; i++) ctx.fillRect(Math.floor(rng() * 32), 44 + Math.floor(rng() * 20), 2 + Math.floor(rng() * 5), 1 + Math.floor(rng() * 4));
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.strokeStyle = "rgba(0,0,0,0.55)";
    ctx.strokeRect(3.5, 4.5, 24, 24);
    ctx.strokeRect(3.5, 34.5, 24, 24);
    for (const y of [2, 31, 61]) for (const x of [1, 29]) ctx.fillRect(x, y, 2, 2);
  });
  const frame = retroMaterial({ color: "#33352b" });
  group.add(
    box(0.2, 3.2, 0.35, frame, -1.12, 1.6), box(0.2, 3.2, 0.35, frame, 1.12, 1.6), box(2.44, 0.22, 0.35, frame, 0, 3.2),
    box(0.99, 3.05, 0.14, retroMaterial({ map: steelTexture() }), -0.51, 1.53, 0.05),
    box(0.99, 3.05, 0.14, retroMaterial({ map: steelTexture() }), 0.51, 1.53, 0.05)
  );
  const wheelMaterial = retroMaterial({ color: "#6e2a1a" });
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 4, 8), wheelMaterial);
  wheel.position.set(0, 1.55, 0.28);
  group.add(wheel, box(0.62, 0.05, 0.05, wheelMaterial, 0, 1.55, 0.26), box(0.05, 0.62, 0.05, wheelMaterial, 0, 1.55, 0.26));
  // 키패드
  group.add(box(0.34, 0.52, 0.12, retroMaterial({ color: "#241613" }), 1.62, 1.6, 0.06));
  group.add(box(0.22, 0.12, 0.02, retroMaterial({ color: "#200", emissive: "#ff2a18", emissiveIntensity: 1.4 }), 1.62, 1.75, 0.13));
  const key = retroMaterial({ color: "#6b5a4c" });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) group.add(box(0.05, 0.05, 0.03, key, 1.55 + c * 0.07, 1.62 - r * 0.08, 0.13));
  return group;
}

function buildDesk(rng: Rng, faceTexture: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const wood = retroMaterial({ map: pixelTexture(32, 32, ctx => grime(ctx, rng, "#54452b", 0.55, 3)) });
  const metal = retroMaterial({ color: "#3d4036" });
  group.add(box(1.25, 0.08, 2.5, wood, 0, 1.05, 0));
  for (const z of [-1.15, 1.15]) group.add(box(1.1, 1.02, 0.08, metal, 0, 0.51, z));
  group.add(box(0.9, 0.7, 0.6, metal, 0.05, 0.65, -0.78));
  for (const y of [0.48, 0.82]) group.add(box(0.03, 0.05, 0.2, retroMaterial({ color: "#85836a" }), -0.42, y, -0.78));

  // 브라운관 모니터: 앞은 넓고 뒤로 좁아진다
  const monitor = new THREE.Group();
  const plastic = retroMaterial({ map: pixelTexture(16, 16, ctx => grime(ctx, rng, "#8d8768", 0.45, 2)) });
  const tubeBack = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.62, 0.55, 4, 1), plastic);
  tubeBack.rotation.set(-Math.PI / 2, Math.PI / 4, 0, "XYZ");
  tubeBack.position.z = -0.42;
  monitor.add(
    tubeBack,
    box(1.02, 0.1, 0.34, plastic, 0, 0.39, 0), box(1.02, 0.16, 0.34, plastic, 0, -0.39, 0),
    box(0.1, 0.88, 0.34, plastic, -0.46, 0, 0), box(0.1, 0.88, 0.34, plastic, 0.46, 0, 0),
    box(0.6, 0.1, 0.5, plastic, 0, -0.52, -0.1),
    box(0.05, 0.04, 0.02, retroMaterial({ color: "#210", emissive: "#d8a030" }), 0.36, -0.39, 0.18)
  );
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.66),
    retroMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: faceTexture, emissiveIntensity: 1.5 })
  );
  screen.position.set(0, 0.02, 0.1);
  screen.userData.keepEmissive = true;
  monitor.add(screen);
  monitor.position.set(0.1, 1.68, 0.1);
  monitor.rotation.y = -0.72;
  monitor.scale.setScalar(1.25);
  monitor.position.y = 1.82;
  group.add(monitor);

  const keyboard = box(0.75, 0.05, 0.28, plastic, -0.32, 1.12, 0.62);
  keyboard.rotation.y = -0.72;
  group.add(keyboard);
  const paper = retroMaterial({ color: "#a9a383" });
  for (const [x, z, r] of [[-0.3, -0.75, 0.3], [-0.18, -0.9, -0.2], [0.1, 1.0, 0.7]]) {
    const sheet = box(0.3, 0.012, 0.42, paper, x, 1.1 + rng() * 0.02, z);
    sheet.rotation.y = r;
    group.add(sheet);
  }
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.15, 6), retroMaterial({ color: "#5a2a20" }));
  mug.position.set(-0.45, 1.17, -0.4);
  group.add(mug);
  return group;
}

function buildChair(): THREE.Group {
  const group = new THREE.Group();
  const seat = retroMaterial({ color: "#3a2f1d" });
  const metal = retroMaterial({ color: "#45473b" });
  group.add(box(0.6, 0.08, 0.6, seat, 0, 0.6), box(0.6, 0.6, 0.07, seat, 0, 1.05, -0.3));
  for (const x of [-0.25, 0.25]) for (const z of [-0.25, 0.25]) group.add(box(0.05, 0.6, 0.05, metal, x, 0.3, z));
  return group;
}

function buildTape(labelColor: string): THREE.Group {
  const group = new THREE.Group();
  group.add(box(0.62, 0.1, 0.36, retroMaterial({ color: "#1d1e1a" })));
  group.add(box(0.36, 0.012, 0.18, retroMaterial({ color: labelColor }), 0, 0.055, 0));
  for (const x of [-0.22, 0.22]) {
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.014, 6), retroMaterial({ color: "#8a876e" }));
    reel.position.set(x, 0.055, 0);
    group.add(reel);
  }
  return group;
}

function buildLever(): THREE.Group {
  const group = new THREE.Group();
  group.add(box(0.8, 0.5, 0.5, retroMaterial({ color: "#5a4a1c" }), 0, 0.25));
  group.add(box(0.62, 0.32, 0.02, retroMaterial({ color: "#17150e" }), 0, 0.27, 0.26));
  const arm = box(0.07, 0.5, 0.07, retroMaterial({ color: "#77775f" }), 0.12, 0.62, 0);
  arm.rotation.z = -0.5;
  const knob = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 0), retroMaterial({ color: "#7a1008", emissive: "#ff2010", emissiveIntensity: 1.2 }));
  knob.position.set(0.25, 0.84, 0);
  knob.userData.keepEmissive = true;
  group.add(arm, knob);
  return group;
}

export function buildLabRoom(graffitiText: string): LabRoom {
  const rng = seededRandom(317);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#020301");
  scene.fog = new THREE.Fog("#020301", 5, 13.5);
  buildShell(scene, rng);

  // 책장: 가운데가 갈라져 비밀 통로가 드러난다
  const shelf = new THREE.Group();
  shelf.position.set(-W / 2 + 0.32, 0, -1.55);
  const halves: [THREE.Group, THREE.Group] = [buildShelfHalf(rng, 1.9), buildShelfHalf(rng, 1.9)];
  halves[0].position.z = -0.95;
  halves[1].position.z = 0.95;
  const passage = new THREE.Group();
  passage.add(box(0.05, 3.1, 1.7, new THREE.MeshBasicMaterial({ color: "#000302" }), -0.26, 1.55, 0));
  const passageEdge = retroMaterial({ color: "#02110c", emissive: "#17b387", emissiveIntensity: 0.8 });
  for (const z of [-0.86, 0.86]) passage.add(box(0.06, 3.1, 0.04, passageEdge, -0.2, 1.55, z));
  const passageLight = new THREE.PointLight("#22d8a0", 5, 6, 1.6);
  passageLight.position.set(0.6, 1.3, 0);
  passage.add(passageLight);
  shelf.add(...halves, passage);

  const door = buildDoor(rng);
  door.position.set(0, 0, BACK + 0.1);

  const faceTexture = pixelTexture(64, 48, ctx => { ctx.fillStyle = "#030602"; ctx.fillRect(0, 0, 64, 48); });
  const desk = buildDesk(rng, faceTexture);
  desk.position.set(W / 2 - 0.85, 0, -1.3);

  const chair = buildChair();
  chair.position.set(1.55, 0.3, -0.4);
  chair.rotation.set(Math.PI / 2, 0, 0.9); // 넘어진 의자
  scene.add(chair);

  const vhs = buildTape("#b0a878");
  vhs.position.set(-1.05, 0.06, -0.75);
  vhs.rotation.y = 0.35;
  const tape31 = buildTape("#5f8fa8");
  tape31.position.set(-2.1, 0.06, -0.15);
  tape31.rotation.y = -0.5;
  const lever = buildLever();
  lever.position.set(0.15, 0, -0.35);
  const leverLight = new THREE.PointLight("#ff2818", 3, 4, 1.6);
  leverLight.position.set(0.3, 1.1, 0.3);
  lever.add(leverLight);

  // 책상에서 문 쪽으로 늘어진 전선
  const cable = retroMaterial({ color: "#15160f" });
  for (const points of [
    [[2.6, 0.05, -1.9], [1.3, 0.05, -2.6], [0.4, 0.05, -1.6], [-0.9, 0.05, -2.4], [-1.3, 0.05, -4.9]],
    [[2.6, 0.05, -1.5], [1.6, 0.05, -1.7], [0.9, 0.05, -3.2], [1.5, 0.05, -4.9]],
  ]) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...(p as [number, number, number]))));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.035, 3), cable));
  }
  const litter = retroMaterial({ color: "#8b8668", side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.38), litter);
    sheet.rotation.set(-Math.PI / 2, 0, rng() * Math.PI);
    sheet.position.set(-2.2 + rng() * 4.4, 0.012 + i * 0.002, -4 + rng() * 3.6);
    scene.add(sheet);
  }

  const graffiti = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 1.3),
    retroMaterial({
      transparent: true,
      map: pixelTexture(160, 104, ctx => {
        const gap = graffitiText.indexOf(" "); // 낮은 해상도에서도 읽히게 두 줄로 크게 쓴다
        ctx.font = "900 27px sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#e02a18";
        ctx.fillText(graffitiText.slice(0, gap), 80, 34);
        ctx.fillText(graffitiText.slice(gap + 1), 80, 70);
        for (let i = 0; i < 7; i++) ctx.fillRect(12 + Math.floor(rng() * 136), 70, 2, 6 + Math.floor(rng() * 24));
      }),
      emissive: "#5a0a04",
    })
  );
  graffiti.position.set(-2.3, 2.3, BACK + 0.03);
  graffiti.rotation.z = 0.05;
  scene.add(graffiti);

  // 형광등
  const tube = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 1.8), retroMaterial({ color: "#111", emissive: "#e8efb8", emissiveIntensity: 1 }));
  tube.position.set(0.2, H - 0.1, -2.6);
  tube.rotation.z = 0.12;
  scene.add(tube);
  const tubeLight = new THREE.PointLight("#cdd79a", 10, 11, 1.7);
  tubeLight.position.set(0.2, H - 0.5, -2.6);

  const crtLight = new THREE.PointLight("#b8d44a", 14, 9, 1.6);
  crtLight.position.set(2.1, 1.9, -0.6);
  const doorLight = new THREE.PointLight("#ff2a18", 2.2, 3.5, 1.6);
  doorLight.position.set(1.6, 1.8, BACK + 0.7);
  const ambient = new THREE.HemisphereLight("#7f8b5a", "#1a1a10", 0.5);
  const flashlight = new THREE.SpotLight("#efe6b0", 60, 15, 0.3, 0.55, 1.3);
  scene.add(tubeLight, crtLight, doorLight, ambient, flashlight, flashlight.target);

  const hotspots = { shelf, door, desk, vhs, tape31, lever };
  for (const [id, group] of Object.entries(hotspots)) {
    group.userData.hotspot = id;
    scene.add(group);
  }

  return {
    scene, hotspots, passage, graffiti, faceTexture, crtLight, tubeLight, tube, doorLight, leverLight, passageLight, ambient, flashlight,
    shelfHalves: halves,
    anchors: {
      shelf: new THREE.Vector3(-3.3, 1.75, -1.2),
      door: new THREE.Vector3(0, 2.55, BACK + 0.3),
      desk: new THREE.Vector3(2.95, 0.78, -1.0),
      vhs: new THREE.Vector3(-1.05, 0.42, -0.75),
      tape31: new THREE.Vector3(-2.1, 0.42, -0.15),
      lever: new THREE.Vector3(0.15, 1.15, -0.35),
    },
  };
}

/** CLIO의 얼굴. gaze는 -1~1 범위로, 커서가 있는 쪽을 쳐다본다. */
export function drawClioFace(
  texture: THREE.CanvasTexture,
  options: { color: string; phase: number; gazeX: number; gazeY: number; blinking: boolean; off: boolean; time: number }
) {
  const canvas = texture.image as HTMLCanvasElement;
  const ctx = canvas.getContext("2d")!;
  const { color, phase, gazeX, gazeY, blinking, off, time } = options;
  ctx.fillStyle = off ? "#010201" : "#060c03";
  ctx.fillRect(0, 0, 64, 48);
  if (!off) {
    const gx = Math.round(gazeX * 5), gy = Math.round(gazeY * 3);
    ctx.fillStyle = color;
    for (const ex of [19, 45]) {
      if (blinking) {
        ctx.fillRect(ex - 6, 21, 12, 2);
      } else if (phase >= 3) { // 눈을 크게 뜨고 노려본다
        ctx.fillRect(ex - 7, 12, 14, 16);
        ctx.fillStyle = "#040802";
        ctx.fillRect(ex - 5, 14, 10, 12);
        ctx.fillStyle = color;
        ctx.fillRect(ex - 2 + Math.round(gx * 0.6), 18 + Math.round(gy * 0.8), 4, 4);
      } else {
        ctx.fillRect(ex - 3 + gx, 14 + gy, 6, 11);
      }
    }
    if (phase >= 3) ctx.fillRect(24, 36, 16, 2);
    else { ctx.fillRect(27, 35, 3, 2); ctx.fillRect(30, 37, 4, 2); ctx.fillRect(34, 35, 3, 2); }
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    for (let y = Math.floor(time * 12) % 3; y < 48; y += 3) ctx.fillRect(0, y, 64, 1);
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    ctx.fillRect(0, Math.floor(time * 17) % 60 - 6, 64, 5);
  }
  texture.needsUpdate = true;
}
