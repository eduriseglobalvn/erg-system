// Draws flat pictures in a 3D space with three.js: a camera in front of the game's plane, scenery behind it and dust around it.
// Positions are those of the rules: x to the right, y down. Knows nothing about any one game.
import {
  BufferGeometry,
  CanvasTexture,
  Color,
  CustomBlending,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedMesh,
  LinearFilter,
  LinearSRGBColorSpace,
  Mesh,
  MeshBasicMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PerspectiveCamera,
  PlaneGeometry,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  TextureLoader,
  WebGLRenderer,
  type Texture,
} from "three";

export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
export const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
export const wrap = (value: number, low: number, high: number) => low + ((((value - low) % (high - low)) + (high - low)) % (high - low));

/** How far the camera stands from the game's plane: the nearer, the stronger the depth. */
const CAMERA_DISTANCE = 2400;
/** Pixels across the picture, as shares of what the art has: a dull screen still gets `base`, a machine that cannot keep up never fewer than `least`. */
const SHARP = { base: 0.5, least: 0.375 } as const;
/** A machine that needs longer than `slow` ms a frame over `frames` frames draws `step` times the pixels across from then on. */
const STRAIN = { frames: 90, slow: 24, step: 0.8 } as const;
/** Soft dots are drawn from a picture of this size. */
export const DOT = 64;

type Picture = { texture: Texture; w: number; h: number; frame?: { w: number; h: number } };
type Range = number | { min: number; max: number };
const pick = (range: Range | undefined, otherwise = 0) => (range === undefined ? otherwise : typeof range === "number" ? range : range.min + Math.random() * (range.max - range.min));

const UNIT = new PlaneGeometry(1, 1);

/** One picture. The setters return it, so a picture is placed in one line. */
export class View {
  x = 0;
  y = 0;
  /** Towards the camera (above zero) or away from it. Where and how large it looks from straight ahead stays the same. */
  z = 0;
  visible = true;
  originX = 0.5;
  originY = 0.5;
  scaleX = 1;
  scaleY = 1;
  rotation = 0;
  alpha = 1;
  flipX = false;
  tilePositionX = 0;
  tilePositionY = 0;
  readonly width: number;
  readonly height: number;
  readonly mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly tint = new Color(1, 1, 1);
  private picture: Picture | null;
  /** Its own copy of the texture: a frame of a sheet or a repeated strip. */
  private own: Texture | null;
  private frameNo = 0;
  private loop: { start: number; end: number; rate: number; at: number } | null = null;
  /** Which picture this was, in the order they were made. */
  private readonly order: number;

  constructor(picture: Picture | null, width: number, height: number, mode: "whole" | "frame" | "tile", order: number) {
    this.order = order;
    this.picture = picture;
    this.width = width;
    this.height = height;
    this.own = picture && mode !== "whole" ? picture.texture.clone() : null;
    if (this.own) this.own.needsUpdate = true;
    if (this.own && picture && mode === "tile") {
      this.own.wrapS = this.own.wrapT = RepeatWrapping;
      this.own.repeat.set(width / picture.w, height / picture.h);
    }
    // The pictures carry their alpha in their colours already: one plus the rest of what is behind.
    const material = new MeshBasicMaterial({ map: this.own ?? picture?.texture ?? null, transparent: true, depthTest: false, depthWrite: false, side: DoubleSide, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor });
    this.mesh = new Mesh(UNIT, material);
    this.mesh.renderOrder = order;
    if (mode === "frame") this.setFrame(0);
  }

  get scale() {
    return this.scaleX;
  }

  get displayWidth() {
    return this.width * this.scaleX;
  }

  get displayHeight() {
    return this.height * this.scaleY;
  }

  setPosition(x: number, y: number) {
    this.x = x;
    this.y = y;
    return this;
  }

  setX(x: number) {
    this.x = x;
    return this;
  }

  setY(y: number) {
    this.y = y;
    return this;
  }

  setZ(z: number) {
    this.z = z;
    return this;
  }

  setScale(x: number, y = x) {
    this.scaleX = x;
    this.scaleY = y;
    return this;
  }

  setDisplaySize(width: number, height: number) {
    return this.setScale(width / this.width, height / this.height);
  }

  setOrigin(x: number, y = x) {
    this.originX = x;
    this.originY = y;
    return this;
  }

  setRotation(radians: number) {
    this.rotation = radians;
    return this;
  }

  setFlipX(flip: boolean) {
    this.flipX = flip;
    return this;
  }

  setVisible(visible: boolean) {
    this.visible = visible;
    return this;
  }

  setAlpha(alpha: number) {
    this.alpha = alpha;
    return this;
  }

  setTint(hex: number) {
    this.tint.setHex(hex, LinearSRGBColorSpace);
    return this;
  }

  /** Above pictures of a lower depth; among equals the one made later is on top. */
  setDepth(depth: number) {
    this.mesh.renderOrder = depth * 10000 + (this.order % 10000);
    return this;
  }

  /** Adds its light to what is behind instead of covering it. */
  setGlow() {
    this.mesh.material.blendDst = OneFactor;
    return this;
  }

  /** Fades out towards its top edge. */
  fadeTop() {
    const geometry = new PlaneGeometry(1, 1);
    geometry.setAttribute("color", new Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1], 4));
    this.mesh.geometry = geometry;
    this.mesh.material.vertexColors = true;
    return this;
  }

  /** Another picture of the same size in its place; a sheet keeps the frame it shows. */
  setTexture(picture: Picture) {
    if (picture === this.picture) return this;
    this.picture = picture;
    if (this.own) {
      this.own.dispose();
      this.own = picture.texture.clone();
      this.own.needsUpdate = true;
      this.setFrame(this.frameNo);
    }
    this.mesh.material.map = this.own ?? picture.texture;
    return this;
  }

  setFrame(index: number) {
    const { picture, own } = this;
    if (!picture?.frame || !own) return this;
    this.frameNo = index;
    const columns = Math.round(picture.w / picture.frame.w);
    own.repeat.set(picture.frame.w / picture.w, picture.frame.h / picture.h);
    own.offset.set((index % columns) * own.repeat.x, 1 - (Math.floor(index / columns) + 1) * own.repeat.y);
    return this;
  }

  /** Runs through the frames `start` to `end`, over and over; a loop that already runs goes on. */
  play(start: number, end: number, rate: number) {
    if (this.loop?.start !== start) this.loop = { start, end, rate, at: 0 };
    return this;
  }

  stop() {
    this.loop = null;
    return this;
  }

  destroy() {
    this.mesh.removeFromParent();
    this.mesh.material.dispose();
    this.own?.dispose();
    if (this.mesh.geometry !== UNIT) this.mesh.geometry.dispose();
    this.visible = false;
  }

  /** Puts the mesh where the numbers say. `eye` is the middle of the screen. */
  sync(eyeX: number, eyeY: number, dt: number) {
    const { mesh, picture, own } = this;
    mesh.visible = this.visible && this.alpha > 0;
    if (!mesh.visible) return;
    if (this.loop) {
      this.loop.at += dt;
      this.setFrame(this.loop.start + (Math.floor(this.loop.at * this.loop.rate) % (this.loop.end - this.loop.start + 1)));
    }
    if (own && picture && !picture.frame) {
      own.offset.set(this.tilePositionX / picture.w, 1 - this.tilePositionY / picture.h - own.repeat.y);
    }
    // Further away it is made larger and moved out by as much as the distance makes it smaller and pulls it in.
    const far = (CAMERA_DISTANCE - this.z) / CAMERA_DISTANCE;
    const width = this.width * this.scaleX * far;
    const height = this.height * this.scaleY * far;
    const middleX = (0.5 - this.originX) * width;
    const middleY = (0.5 - this.originY) * height;
    const cos = Math.cos(this.rotation);
    const sin = Math.sin(this.rotation);
    mesh.position.set(eyeX + (this.x - eyeX) * far + middleX * cos - middleY * sin, -(eyeY + (this.y - eyeY) * far + middleX * sin + middleY * cos), this.z);
    mesh.rotation.z = -this.rotation;
    mesh.scale.set(this.flipX ? -width : width, height, 1);
    const { material } = mesh;
    material.color.setRGB(this.tint.r * this.alpha, this.tint.g * this.alpha, this.tint.b * this.alpha);
    material.opacity = this.alpha;
  }
}

type Vec = { x: number; y: number };

/** A picture bent along a line: its top lies on the first point, its bottom on the last, its width across the line. */
export class Ribbon {
  readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>;
  private picture: Picture;
  private readonly places: Float32BufferAttribute;
  private readonly tint = new Color(1, 1, 1);
  /** Game pixels for one pixel of the picture. */
  private readonly scale: number;

  constructor(picture: Picture, count: number, scale: number) {
    this.picture = picture;
    this.scale = scale;
    const uv = new Float32Array(count * 4);
    const index: number[] = [];
    for (let i = 0; i < count; i += 1) {
      // The first of each pair lies to the right of the way the line goes, and shows the right edge of the picture.
      uv.set([1, 1 - i / (count - 1), 0, 1 - i / (count - 1)], i * 4);
      if (i < count - 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    this.places = new Float32BufferAttribute(new Float32Array(count * 6), 3);
    this.places.setUsage(DynamicDrawUsage);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", this.places);
    geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    this.mesh = new Mesh(geometry, new MeshBasicMaterial({ map: picture.texture, transparent: true, depthTest: false, depthWrite: false, side: DoubleSide, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor }));
    // It moves every frame: working out what it covers would cost more than drawing it.
    this.mesh.frustumCulled = false;
  }

  setDepth(depth: number) {
    this.mesh.renderOrder = depth * 10000;
    return this;
  }

  setTint(hex: number) {
    this.tint.setHex(hex, LinearSRGBColorSpace);
    this.mesh.material.color.copy(this.tint);
    return this;
  }

  setTexture(picture: Picture) {
    if (picture === this.picture) return this;
    this.picture = picture;
    this.mesh.material.map = picture.texture;
    return this;
  }

  /** Lays the strip along `points`, as many as it was made for. */
  follow(points: readonly Vec[]) {
    const half = (this.picture.w * this.scale) / 2;
    const { array } = this.places;
    let last = points[0];
    for (const [i, point] of points.entries()) {
      const next = points[Math.min(i + 1, points.length - 1)];
      const length = Math.hypot(next.x - last.x, next.y - last.y) || 1;
      const acrossX = ((next.y - last.y) / length) * half;
      const acrossY = (-(next.x - last.x) / length) * half;
      array.set([point.x + acrossX, -(point.y + acrossY), 0, point.x - acrossX, -(point.y - acrossY), 0], i * 6);
      last = point;
    }
    this.places.needsUpdate = true;
  }

  destroy() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** Many soft dots in one draw call. */
export class Dots {
  readonly mesh: InstancedMesh<PlaneGeometry, ShaderMaterial>;
  private readonly colors: InstancedBufferAttribute;
  private used = 0;
  private readonly max: number;

  constructor(texture: Texture, max: number, glow: boolean) {
    this.max = max;
    const material = new ShaderMaterial({
      uniforms: { map: { value: texture } },
      vertexShader: "attribute vec4 tone; varying vec4 vTone; varying vec2 vUv; void main() { vUv = uv; vTone = tone; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform sampler2D map; varying vec4 vTone; varying vec2 vUv; void main() { gl_FragColor = texture2D(map, vUv) * vTone; }",
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: glow ? OneFactor : OneMinusSrcAlphaFactor,
    });
    this.mesh = new InstancedMesh(UNIT, material, max);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.colors = new InstancedBufferAttribute(new Float32Array(max * 4), 4);
    this.colors.setUsage(DynamicDrawUsage);
    // Its own geometry: the attribute must not end up on the square all pictures share.
    this.mesh.geometry = UNIT.clone();
    this.mesh.geometry.setAttribute("tone", this.colors);
  }

  setDepth(depth: number) {
    this.mesh.renderOrder = depth * 10000 + 9999;
    return this;
  }

  begin() {
    this.used = 0;
  }

  put(x: number, y: number, z: number, width: number, height: number, tint: number, alpha: number, eyeX: number, eyeY: number) {
    if (this.used >= this.max) return;
    const far = (CAMERA_DISTANCE - z) / CAMERA_DISTANCE;
    const matrix = this.mesh.instanceMatrix.array;
    const at = this.used * 16;
    matrix.fill(0, at, at + 16);
    matrix[at] = width * far;
    matrix[at + 5] = height * far;
    matrix[at + 10] = 1;
    matrix[at + 12] = eyeX + (x - eyeX) * far;
    matrix[at + 13] = -(eyeY + (y - eyeY) * far);
    matrix[at + 14] = z;
    matrix[at + 15] = 1;
    const tone = this.colors.array;
    tone[this.used * 4] = (((tint >> 16) & 255) / 255) * alpha;
    tone[this.used * 4 + 1] = (((tint >> 8) & 255) / 255) * alpha;
    tone[this.used * 4 + 2] = ((tint & 255) / 255) * alpha;
    tone[this.used * 4 + 3] = alpha;
    this.used += 1;
  }

  end() {
    this.mesh.count = this.used;
    this.mesh.visible = this.used > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.colors.needsUpdate = true;
  }

  destroy() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** What a spray of dots looks like. Speeds in pixels per second, `angle` in degrees clockwise from the right, `lifespan` and `frequency` in milliseconds. */
export type Spray = {
  tint?: number | readonly number[];
  speed?: Range;
  angle?: Range;
  speedX?: Range;
  speedY?: Range;
  x?: Range;
  y?: Range;
  gravityY?: number;
  lifespan: Range;
  scale: { start: number; end: number };
  alpha: { start: number; end: number };
  frequency?: number;
  glow?: boolean;
  emitting?: boolean;
};

type Speck = { x: number; y: number; vx: number; vy: number; age: number; life: number; tint: number };

export class Emitter {
  x: number;
  y: number;
  emitting: boolean;
  readonly dots: Dots;
  private readonly specks: Speck[] = [];
  private owed = 0;
  private readonly spray: Spray;

  constructor(texture: Texture, x: number, y: number, spray: Spray) {
    this.spray = spray;
    this.x = x;
    this.y = y;
    this.emitting = spray.emitting ?? true;
    this.dots = new Dots(texture, 96, spray.glow ?? false);
  }

  setDepth(depth: number) {
    this.dots.setDepth(depth);
    return this;
  }

  setPosition(x: number, y: number) {
    this.x = x;
    this.y = y;
    return this;
  }

  explode(count: number, x: number, y: number) {
    for (let i = 0; i < count; i += 1) this.add(x, y);
  }

  private add(x: number, y: number) {
    const { spray } = this;
    if (this.specks.length >= 96) return;
    const { tint = 0xffffff } = spray;
    let vx = pick(spray.speedX);
    let vy = pick(spray.speedY);
    if (spray.speed !== undefined) {
      const speed = pick(spray.speed);
      const angle = (pick(spray.angle ?? { min: 0, max: 360 }) * Math.PI) / 180;
      vx = Math.cos(angle) * speed;
      vy = Math.sin(angle) * speed;
    }
    this.specks.push({ x: x + pick(spray.x), y: y + pick(spray.y), vx, vy, age: 0, life: pick(spray.lifespan) / 1000, tint: typeof tint === "number" ? tint : tint[Math.floor(Math.random() * tint.length)] });
  }

  update(dt: number, eyeX: number, eyeY: number) {
    const { spray, specks, dots } = this;
    if (this.emitting && spray.frequency) {
      this.owed += (dt * 1000) / spray.frequency;
      for (; this.owed >= 1; this.owed -= 1) this.add(this.x, this.y);
    }
    dots.begin();
    for (let i = specks.length - 1; i >= 0; i -= 1) {
      const speck = specks[i];
      speck.age += dt;
      if (speck.age >= speck.life) {
        specks[i] = specks[specks.length - 1];
        specks.pop();
        continue;
      }
      speck.vy += (spray.gravityY ?? 0) * dt;
      speck.x += speck.vx * dt;
      speck.y += speck.vy * dt;
      const t = speck.age / speck.life;
      const size = DOT * lerp(spray.scale.start, spray.scale.end, t);
      dots.put(speck.x, speck.y, 0, size, size, speck.tint, lerp(spray.alpha.start, spray.alpha.end, t), eyeX, eyeY);
    }
    dots.end();
  }
}

/** Keys held down, by action. While `captured` the page does not scroll or type with them. */
class Keys {
  captured = true;
  private readonly down = new Set<string>();
  private readonly known: Set<string>;
  private readonly codes: Record<string, readonly string[]>;

  constructor(codes: Record<string, readonly string[]> = {}) {
    this.codes = codes;
    this.known = new Set(Object.values(codes).flat());
    window.addEventListener("keydown", this.press);
    window.addEventListener("keyup", this.release);
    window.addEventListener("blur", this.clear);
  }

  isDown(action: string) {
    return this.codes[action].some((code) => this.down.has(code));
  }

  destroy() {
    window.removeEventListener("keydown", this.press);
    window.removeEventListener("keyup", this.release);
    window.removeEventListener("blur", this.clear);
  }

  private readonly press = (event: KeyboardEvent) => {
    if (!this.known.has(event.code)) return;
    this.down.add(event.code);
    if (this.captured) event.preventDefault();
  };

  private readonly release = (event: KeyboardEvent) => {
    this.down.delete(event.code);
  };

  private readonly clear = () => this.down.clear();
}

export type StageOptions = {
  /** How high the part of the world on screen is, for a window that is `aspect` times as wide as high. */
  view: (aspect: number) => number;
  /** Pixels of the art for one game pixel: the picture is never drawn sharper than that. */
  sharp: number;
  /** Colour where no picture is. */
  background: number;
  /** Keys by action, for a game that is steered with them. */
  keys?: Record<string, readonly string[]>;
};

export class Stage {
  /** The part of the world on screen. */
  readonly visible = { width: 0, height: 0 };
  readonly keys: Keys;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera();
  private readonly pictures = new Map<string, Picture>();
  private readonly views = new Set<View>();
  private readonly emitters: Emitter[] = [];
  private readonly batches: Dots[] = [];
  private readonly resizes: ResizeObserver;
  private made = 0;
  private eye = { x: 0, y: 0 };
  /** The camera steps aside by this much and keeps looking at the middle: what is far and what is near move apart. */
  private aside = { x: 0, y: 0 };
  private shaking = { left: 0, strength: 0 };
  private frame = 0;
  private last = 0;
  private paused = false;
  /** Share of the wanted pixels that this machine manages. Only ever goes down: going back up would make it stutter again. */
  private quality = 1;
  private strain = { frames: 0, ms: 0 };
  /** Destroyed: pictures that arrive later are thrown away. */
  closed = false;

  private readonly parent: HTMLElement;
  private readonly options: StageOptions;
  private readonly ribbons: Ribbon[] = [];
  private shade: View | null = null;

  constructor(parent: HTMLElement, options: StageOptions) {
    const { background, keys } = options;
    this.parent = parent;
    this.options = options;
    // Blending and colours stay those of the pictures: nothing is converted on the way to the screen.
    this.renderer = new WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" });
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    this.renderer.setClearColor(new Color().setHex(background, LinearSRGBColorSpace));
    const canvas = this.renderer.domElement;
    Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" });
    parent.appendChild(canvas);
    this.keys = new Keys(keys);
    this.resizes = new ResizeObserver(this.resize);
    this.resizes.observe(parent);
    this.resize();
    this.paint("dot", DOT, DOT, (context) => {
      const gradient = context.createRadialGradient(DOT / 2, DOT / 2, 0, DOT / 2, DOT / 2, DOT / 2);
      gradient.addColorStop(0, "rgba(255,255,255,1)");
      gradient.addColorStop(0.45, "rgba(255,255,255,0.85)");
      gradient.addColorStop(1, "rgba(255,255,255,0)");
      context.fillStyle = gradient;
      context.fillRect(0, 0, DOT, DOT);
    });
  }

  /** Fetches the pictures; `frame` cuts one into the frames of a sheet. */
  async load(list: readonly { key: string; url: string; frame?: { w: number; h: number } }[]) {
    const loader = new TextureLoader();
    await Promise.all(
      list.map(async ({ key, url, frame }) => {
        const texture = await loader.loadAsync(url);
        texture.premultiplyAlpha = true;
        texture.generateMipmaps = false;
        texture.minFilter = LinearFilter;
        if (this.closed) {
          texture.dispose();
          return;
        }
        const image = texture.image as HTMLImageElement;
        this.pictures.set(key, { texture, w: image.naturalWidth, h: image.naturalHeight, frame });
      }),
    );
  }

  /** A picture painted here instead of fetched; `frame` cuts it into the frames of a sheet. */
  paint(key: string, width: number, height: number, draw: (context: CanvasRenderingContext2D) => void, frame?: { w: number; h: number }) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (context) draw(context);
    const texture = new CanvasTexture(canvas);
    texture.premultiplyAlpha = true;
    texture.generateMipmaps = false;
    texture.minFilter = LinearFilter;
    this.pictures.set(key, { texture, w: width, h: height, frame });
  }

  has(key: string) {
    return this.pictures.has(key);
  }

  picture(key: string): Picture {
    const picture = this.pictures.get(key);
    if (!picture) throw new Error(`No picture ${key}`);
    return picture;
  }

  image(x: number, y: number, key: string): View {
    const picture = this.picture(key);
    const { w, h } = picture.frame ?? picture;
    return this.add(new View(picture, w, h, picture.frame ? "frame" : "whole", (this.made += 1)), x, y);
  }

  /** A strip of `width` by `height` pixels of the picture, which repeats in it. */
  tileSprite(x: number, y: number, width: number, height: number, key: string): View {
    return this.add(new View(this.picture(key), width, height, "tile", (this.made += 1)), x, y);
  }

  rectangle(x: number, y: number, width: number, height: number, color: number): View {
    return this.add(new View(null, width, height, "whole", (this.made += 1)), x, y).setTint(color);
  }

  line(fromX: number, fromY: number, toX: number, toY: number, width: number, color: number): View {
    return this.rectangle((fromX + toX) / 2, (fromY + toY) / 2, Math.hypot(toX - fromX, toY - fromY), width, color).setRotation(Math.atan2(toY - fromY, toX - fromX));
  }

  /** White letters with a black rim. */
  text(words: string, size: number): View {
    const key = `text:${words}`;
    const font = `bold ${size * 2}px 'Be Vietnam Pro', sans-serif`;
    const measure = document.createElement("canvas").getContext("2d");
    if (measure) measure.font = font;
    const width = Math.ceil((measure?.measureText(words).width ?? size * words.length) + 24);
    this.paint(key, width, size * 3, (context) => {
      context.font = font;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.lineJoin = "round";
      context.lineWidth = 10;
      context.strokeStyle = "black";
      context.strokeText(words, width / 2, size * 1.5);
      context.fillStyle = "white";
      context.fillText(words, width / 2, size * 1.5);
    });
    return this.image(0, 0, key).setScale(0.5);
  }

  particles(x: number, y: number, spray: Spray): Emitter {
    const emitter = new Emitter(this.picture("dot").texture, x, y, spray);
    this.emitters.push(emitter);
    this.scene.add(emitter.dots.mesh);
    return emitter;
  }

  /** A picture bent along `count` points; `scale` is game pixels for one pixel of the picture. */
  ribbon(key: string, count: number, scale: number): Ribbon {
    const ribbon = new Ribbon(this.picture(key), count, scale);
    this.ribbons.push(ribbon);
    this.scene.add(ribbon.mesh);
    return ribbon;
  }

  /** Darkens the corners in `color`, above everything of a lower `depth`, so the eye stays in the middle. */
  vignette(color: number, depth: number) {
    const size = 256;
    const tone = `${(color >> 16) & 255},${(color >> 8) & 255},${color & 255}`;
    this.paint("vignette", size, size, (context) => {
      const gradient = context.createRadialGradient(size / 2, size / 2, size * 0.3, size / 2, size / 2, size * 0.62);
      gradient.addColorStop(0, `rgba(${tone},0)`);
      gradient.addColorStop(1, `rgba(${tone},0.6)`);
      context.fillStyle = gradient;
      context.fillRect(0, 0, size, size);
    });
    this.shade = this.image(0, 0, "vignette").setDepth(depth);
  }

  /** Where a point of the window lies in the world, in pixels from the window's top left corner. */
  toWorld(x: number, y: number) {
    const perPixel = this.visible.width / Math.max(1, this.parent.clientWidth);
    return { x: this.eye.x - this.visible.width / 2 + x * perPixel, y: this.eye.y - this.visible.height / 2 + y * perPixel };
  }

  /** Dots the caller places itself, every frame. */
  dots(max: number, glow = false): Dots {
    const batch = new Dots(this.picture("dot").texture, max, glow);
    this.batches.push(batch);
    this.scene.add(batch.mesh);
    return batch;
  }

  centerOn(x: number, y: number) {
    this.eye = { x, y };
  }

  get center() {
    return this.eye;
  }

  lean(x: number, y: number) {
    this.aside = { x, y };
  }

  shake(seconds: number, strength: number) {
    this.shaking = { left: seconds, strength };
  }

  /** Calls `update` with the milliseconds since the last frame, then draws. */
  start(update: (deltaMs: number) => void) {
    const tick = (now: number) => {
      this.frame = requestAnimationFrame(tick);
      const delta = this.last ? now - this.last : 0;
      this.last = now;
      if (this.paused) return;
      this.watchStrain(delta);
      update(delta);
      this.draw(Math.min(delta / 1000, 1 / 20));
    };
    this.frame = requestAnimationFrame(tick);
  }

  private watchStrain(delta: number) {
    // A hidden tab or a stall says nothing about the machine.
    if (delta <= 0 || delta > 100) return;
    const { strain } = this;
    strain.frames += 1;
    strain.ms += delta;
    if (strain.frames < STRAIN.frames) return;
    const slow = strain.ms / strain.frames > STRAIN.slow;
    this.strain = { frames: 0, ms: 0 };
    if (!slow || this.renderer.getPixelRatio() * this.parent.clientWidth <= this.visible.width * this.options.sharp * SHARP.least) return;
    this.quality *= STRAIN.step;
    this.resize();
  }

  pause(on: boolean) {
    this.paused = on;
  }

  /** One frame without the clock, for the first picture. */
  draw(dt: number) {
    const { eye, camera } = this;
    this.shade?.setPosition(eye.x, eye.y).setDisplaySize(this.visible.width * 1.2, this.visible.height * 1.2);
    for (const view of this.views) view.sync(eye.x, eye.y, dt);
    for (const emitter of this.emitters) emitter.update(dt, eye.x, eye.y);
    this.shaking.left = Math.max(0, this.shaking.left - dt);
    const jolt = this.shaking.left > 0 ? this.shaking.strength : 0;
    const x = eye.x + (Math.random() - 0.5) * jolt;
    const y = -eye.y + (Math.random() - 0.5) * jolt;
    camera.position.set(x + this.aside.x, y + this.aside.y, CAMERA_DISTANCE);
    camera.lookAt(x, y, 0);
    this.renderer.render(this.scene, camera);
  }

  destroy() {
    this.closed = true;
    cancelAnimationFrame(this.frame);
    this.resizes.disconnect();
    this.keys.destroy();
    for (const view of [...this.views]) view.destroy();
    for (const emitter of this.emitters) emitter.dots.destroy();
    for (const batch of this.batches) batch.destroy();
    for (const ribbon of this.ribbons) ribbon.destroy();
    for (const { texture } of this.pictures.values()) texture.dispose();
    this.renderer.dispose();
    // A browser keeps only a few 3D contexts: every stage of the climb opens a new one, so this one goes now.
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }

  private add(view: View, x: number, y: number) {
    this.views.add(view);
    this.scene.add(view.mesh);
    const destroy = view.destroy.bind(view);
    view.destroy = () => {
      this.views.delete(view);
      destroy();
    };
    return view.setPosition(x, y);
  }

  private readonly resize = () => {
    const width = Math.max(1, this.parent.clientWidth);
    const height = Math.max(1, this.parent.clientHeight);
    const { visible, camera } = this;
    visible.height = this.options.view(width / height);
    visible.width = (visible.height * width) / height;
    camera.aspect = width / height;
    camera.fov = (2 * Math.atan(visible.height / 2 / CAMERA_DISTANCE) * 180) / Math.PI;
    camera.near = 100;
    camera.far = CAMERA_DISTANCE * 4;
    camera.updateProjectionMatrix();
    // As sharp as the screen, but never more pixels than the art has; fewer on a machine that cannot keep up.
    const most = (visible.width * this.options.sharp) / width;
    const wanted = Math.min(Math.max(window.devicePixelRatio, most * SHARP.base), most);
    this.renderer.setPixelRatio(Math.max(wanted * this.quality, most * SHARP.least));
    this.renderer.setSize(width, height, false);
  };
}
