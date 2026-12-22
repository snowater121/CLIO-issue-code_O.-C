import * as THREE from "three";

/** 90년대 콘솔처럼 보이게 하는 낮은 내부 해상도(5:3). 화면에는 픽셀을 살려 확대한다. */
export const RETRO_WIDTH = 400;
export const RETRO_HEIGHT = 240;

export type Rng = () => number;

/** 새로고침해도 방의 얼룩과 책 배치가 바뀌지 않도록 씨앗값이 있는 난수를 쓴다. */
export function seededRandom(seed: number): Rng {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pixelTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  repeat: [number, number] = [1, 1]
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(...repeat);
  return texture;
}

/** 바탕색 위에 픽셀 단위 때와 흘러내린 얼룩을 얹는다. */
export function grime(ctx: CanvasRenderingContext2D, rng: Rng, base: string, amount = 0.35, streaks = 5) {
  const { width, height } = ctx.canvas;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const v = rng();
      ctx.fillStyle = v > 0.5 ? `rgba(255,255,230,${(v - 0.5) * amount * 0.35})` : `rgba(0,0,0,${(0.5 - v) * amount})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  for (let i = 0; i < streaks; i++) {
    ctx.fillStyle = `rgba(12,8,2,${0.15 + rng() * 0.3})`;
    ctx.fillRect(Math.floor(rng() * width), Math.floor(rng() * height * 0.4), 1 + Math.floor(rng() * 3), Math.floor(height * (0.2 + rng() * 0.6)));
  }
}

/** 꼭짓점을 화면 격자에 맞춰 흔들리게 하는, 당시 하드웨어 특유의 떨림. */
export function retroMaterial(params: THREE.MeshLambertMaterialParameters): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ flatShading: true, ...params });
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
      if (gl_Position.w > 0.1) {
        vec2 grid = vec2(${(RETRO_WIDTH / 2).toFixed(1)}, ${(RETRO_HEIGHT / 2).toFixed(1)});
        gl_Position.xy = floor(gl_Position.xy / gl_Position.w * grid + 0.5) / grid * gl_Position.w;
      }`
    );
  };
  material.customProgramCacheKey = () => "retro-snap";
  return material;
}

/** 저해상도로 그린 장면을 15비트 색 + 디더링으로 바꿔 화면에 올린다. */
export class RetroPass {
  readonly target = new THREE.WebGLRenderTarget(RETRO_WIDTH, RETRO_HEIGHT, {
    type: THREE.HalfFloatType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
  });
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly material = new THREE.ShaderMaterial({
    uniforms: { frame: { value: this.target.texture }, time: { value: 0 }, noise: { value: 0.03 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D frame;
      uniform float time;
      uniform float noise;
      float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
      float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
      float rand(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
      void main() {
        vec3 c = pow(clamp(texture2D(frame, vUv).rgb, 0.0, 1.0), vec3(1.0 / 2.2));
        vec2 d = vUv - 0.5;
        c *= 1.0 - dot(d, d) * 1.1;
        c += (rand(floor(gl_FragCoord.xy)) - 0.5) * noise;
        c = floor(c * 31.0 + bayer4(gl_FragCoord.xy)) / 31.0;
        gl_FragColor = vec4(c, 1.0);
      }`,
    depthTest: false,
    depthWrite: false,
  });
  private readonly quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);

  constructor() {
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }

  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, time: number) {
    this.material.uniforms.time.value = time % 10;
    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.target.dispose();
    this.material.dispose();
    this.quad.geometry.dispose();
  }
}

export function disposeScene(scene: THREE.Scene) {
  scene.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      (material as THREE.MeshLambertMaterial).map?.dispose();
      material.dispose();
    }
  });
}
