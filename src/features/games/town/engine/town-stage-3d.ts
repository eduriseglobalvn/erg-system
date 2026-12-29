// The board in 3D. The board itself is a photo taken in Blender, so it costs a weak computer one picture; the PETs,
// the buildings and the dice are real models drawn over it by the same camera. Everything it creates is freed by destroy().
import {
  AnimationMixer, BoxGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, Scene, Sprite, SpriteMaterial, SRGBColorSpace, Texture, TextureLoader, Vector3, WebGLRenderer,
  type AnimationAction, type AnimationClip, type Material, type Object3D,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

import { loadModel, petMeshShown } from "@/features/elearning/student-pet/pet-stage-3d";
import { SEAT_COLORS } from "@/features/games/town/engine/town-board";
import { drawDie } from "@/features/games/town/engine/town-draw";
import { coin, HOUSE_HEIGHTS, ownedFrame, rentTag, roofed, softShadow, townModel } from "@/features/games/town/engine/town-models";
import { boardPhoto, type TownSeason } from "@/features/games/town/engine/town-season";
import { EMPTY_VIEW, type StageToken, type StageView, type TownStage } from "@/features/games/town/engine/town-stage";
import { EYE, frameBoard, houseSpot, type Insets, LOOK, PHOTO, pieceSpot, type Point, stepsBetween, TILE_TOP, tileSpot } from "@/features/games/town/engine/town-view";

/** A whole walk is over before the server asks its question. */
const WALK_MS = 2200;
const STEP_MS = 190;
const SHIFT_MS = 260;
const FLY_MS = 900;
const FLY_HEIGHT = 2.4;
const ROLL_MS = 600;
const POP_MS = 320;
const COINS = 5;
const COIN_MS = 750;
const FADE_S = 0.2;
const MAX_PIXEL_RATIO = 1.5;
/** Idling PETs are drawn this often; on a computer that cannot keep up they stand still. */
const IDLE_FRAME_MS = 1000 / 30 - 4;
const SLOW_MS = 70;
const PHOTO_DEPTH = 60;
const NEAR = 0.5;
const [ALONE, TOGETHER] = [1.45, 1.15];
const DICE_SPOT = [{ x: 1.15, z: 3.0, turn: 0.35 }, { x: 1.75, z: 3.25, turn: -0.5 }] as const;
const DICE_LIES = 0.42;
/** Where the bank's coins come from and go to: before the school. */
const BANK = new Vector3(0, 0.6, 1.2);
const CLIP = { idle: "idle", think: "think", cheer: "cheer", sad: "sad" } as const;

const AXIS_X = new Vector3(1, 0, 0);
const AXIS_Y = new Vector3(0, 1, 0);
const AXIS_Z = new Vector3(0, 0, 1);
const at = ({ x, y, z }: Point) => new Vector3(x, y, z);

/** Turns of a die that bring the face with `value` up; the faces are laid out in DIE_FACES. */
const DIE_FACES = [3, 4, 1, 6, 2, 5];
function faceUp(value: number): Quaternion {
  const turn = new Quaternion();
  if (value === 6) turn.setFromAxisAngle(AXIS_X, Math.PI);
  else if (value === 2) turn.setFromAxisAngle(AXIS_X, -Math.PI / 2);
  else if (value === 5) turn.setFromAxisAngle(AXIS_X, Math.PI / 2);
  else if (value === 3) turn.setFromAxisAngle(AXIS_Z, Math.PI / 2);
  else if (value === 4) turn.setFromAxisAngle(AXIS_Z, -Math.PI / 2);
  return turn;
}

function free(object: Object3D) {
  object.traverse((child) => {
    if (!(child instanceof Mesh || child instanceof Sprite)) return;
    // A copy of a model shares its shape and pictures with the model: only its materials are its own.
    const own = !child.userData.shared;
    // Every sprite draws with the one square three.js keeps for them all.
    if (own && !(child instanceof Sprite)) child.geometry.dispose();
    for (const material of [child.material].flat() as Material[]) {
      for (const value of Object.values(material)) if (own && value instanceof Texture) value.dispose();
      material.dispose();
    }
  });
}

type Leg = { to: Vector3; ms: number; high: number };
type Piece = {
  root: Group;
  /** Turns to where the piece goes. */
  body: Group;
  token: StageToken;
  legs: Leg[];
  moving: boolean;
  size: number;
  mixer: AnimationMixer | null;
  clips: readonly AnimationClip[];
  action: AnimationAction | null;
  playing: string;
};
type House = { seat: number; level: number; rent: number; group: Group };

/** Throws when the browser has no WebGL; `onLost` is called when the graphics context goes away later. */
export function startTown3d(parent: HTMLElement, onLost: () => void, season: TownSeason = "garden"): TownStage {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  const canvas = renderer.domElement;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Bàn cờ Phố Tri Thức");
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" });
  parent.append(canvas);

  const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  camera.position.set(EYE.x, EYE.y, EYE.z);
  camera.lookAt(LOOK.x, LOOK.y, LOOK.z);
  camera.updateMatrixWorld();

  // The PETs carry painted shading and only want the soft light of a room; the sun is where the photo has it.
  const maker = new PMREMGenerator(renderer);
  const room = maker.fromScene(new RoomEnvironment(), 0.04);
  maker.dispose();
  scene.environment = room.texture;
  scene.environmentIntensity = 0.42;
  const sun = new DirectionalLight("#fff1d6", 0.75);
  sun.position.set(-4, 7.4, 5.3);
  scene.add(sun, new HemisphereLight("#ffffff", "#8fae7c", 0.2));

  const photo = new Mesh(new PlaneGeometry(PHOTO.x * 2 * PHOTO_DEPTH, PHOTO.y * 2 * PHOTO_DEPTH), new MeshBasicMaterial({ toneMapped: false, depthWrite: false }));
  photo.quaternion.copy(camera.quaternion);
  photo.position.copy(camera.position).add(new Vector3(0, 0, -PHOTO_DEPTH).applyQuaternion(camera.quaternion));
  photo.renderOrder = -1;
  photo.visible = false;
  scene.add(photo);

  let dead = false;
  let frame = 0;
  let drawn = 0;
  let pace = 33;
  let calm = quick;
  const moves = new Set<(now: number) => boolean>();
  const pieces = new Map<string, Piece>();
  const alive = () => !calm && !document.hidden && [...pieces.values()].some(({ mixer }) => mixer);

  const tick = (now: number) => {
    frame = 0;
    const gap = now - drawn;
    if (moves.size === 0 && gap < IDLE_FRAME_MS) return next();
    drawn = now;
    // A longer gap is a hidden tab or a start, not a slow computer.
    if (gap < 400) pace += (gap - pace) * 0.04;
    if (pace > SLOW_MS) calm = true;
    for (const move of [...moves]) if (move(now)) moves.delete(move);
    for (const { mixer, moving } of pieces.values()) if (!calm || moving) mixer?.update(Math.min(gap, 100) / 1000);
    renderer.render(scene, camera);
    return next();
  };
  /** Draws at least once more, and goes on while something moves. */
  function draw() {
    if (!frame && !dead) frame = requestAnimationFrame((now) => {
      drawn = Math.min(drawn, now - IDLE_FRAME_MS);
      tick(now);
    });
  }
  function next() {
    if (!frame && !dead && (moves.size > 0 || alive())) frame = requestAnimationFrame(tick);
  }
  const wake = () => draw();
  document.addEventListener("visibilitychange", wake);

  new TextureLoader().load(boardPhoto(season), (map) => {
    if (dead) return map.dispose();
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    photo.material.map = map;
    photo.material.needsUpdate = true;
    photo.visible = true;
    return draw();
  });

  // ---- dice: the player's own, in the yard ----------------------------------------------------------------------
  const faces = DIE_FACES.map((value) => {
    const face = document.createElement("canvas");
    face.width = face.height = 96;
    const context = face.getContext("2d");
    if (context) {
      context.fillStyle = "#fffdf7";
      context.fillRect(0, 0, 96, 96);
      drawDie(context, value, 3, 3, 90);
    }
    const map = new CanvasTexture(face);
    map.colorSpace = SRGBColorSpace;
    return new MeshStandardMaterial({ map, roughness: 0.3 });
  });
  const dice = DICE_SPOT.map(({ x, z, turn }) => {
    const die = new Mesh(new BoxGeometry(0.46, 0.46, 0.46), faces);
    die.position.set(x, DICE_LIES, z);
    die.rotation.y = turn;
    const shadow = softShadow(0.9);
    shadow.position.set(x + 0.06, 0.19, z - 0.06);
    scene.add(die, shadow);
    return die;
  });

  // ---- the frame ------------------------------------------------------------------------------------------------
  let insets: Insets = { left: 0, top: 0, right: 0, bottom: 0 };
  const fit = () => {
    const [width, height] = [Math.max(1, parent.clientWidth), Math.max(1, parent.clientHeight)];
    renderer.setSize(width, height, false);
    const { scale, x0, y0 } = frameBoard(width, height, insets);
    const part = NEAR / scale;
    camera.projectionMatrix.makePerspective(-x0 * part, (width - x0) * part, y0 * part, (y0 - height) * part, NEAR, 100, camera.coordinateSystem);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    draw();
  };
  const observer = new ResizeObserver(fit);
  observer.observe(parent);
  fit();

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    if (!dead) onLost();
  });

  // ---- pieces ---------------------------------------------------------------------------------------------------
  const play = (piece: Piece, name: string) => {
    if (!piece.mixer || piece.playing === name) return;
    const clip = piece.clips.find((each) => each.name === name) ?? piece.clips.find((each) => each.name === "idle");
    if (!clip) return;
    const action = piece.mixer.clipAction(clip).reset().play();
    if (piece.action && piece.action !== action) piece.action.crossFadeTo(action, FADE_S, false);
    piece.action = action;
    piece.playing = name;
    // On a slow computer it takes the pose and holds it.
    if (calm) piece.mixer.update(0.3);
  };

  const fade = (piece: Piece) => {
    piece.body.traverse((child) => {
      if (!(child instanceof Mesh || child instanceof Sprite)) return;
      for (const material of [child.material].flat() as Material[]) {
        material.userData.clear ??= material.transparent;
        material.transparent = piece.token.away || material.userData.clear === true;
        material.opacity = piece.token.away ? 0.35 : 1;
      }
    });
  };

  /** The PET of a piece: its picture at once, its model when that has loaded. */
  const dress = (piece: Piece) => {
    const { species } = piece.token.pet;
    const mine = () => !dead && pieces.get(piece.token.id) === piece && piece.token.pet.species === species;
    free(piece.body);
    piece.body.clear();
    piece.mixer?.stopAllAction();
    piece.mixer = piece.action = null;
    piece.playing = "";
    const map = new TextureLoader().load(`${import.meta.env.BASE_URL}pets3d/${species}.webp`, draw);
    map.colorSpace = SRGBColorSpace;
    const still = new Sprite(new SpriteMaterial({ map, toneMapped: false }));
    still.center.set(0.5, 0.12);
    still.scale.setScalar(1.4);
    piece.body.add(still);
    fade(piece);
    loadModel(species).then((model) => {
      if (!mine()) return;
      free(piece.body);
      piece.body.clear();
      const pet = clone(model.gltf.scene);
      pet.traverse((child) => {
        if (!(child instanceof Mesh)) return;
        const material = child.material as Material;
        // The body alone: clothes and a legendary's halo would hide the square.
        child.visible = !material.name.startsWith("fx_") && petMeshShown(material.name, { worn: [], level: 1 });
        child.userData.shared = true;
        child.material = material.clone();
      });
      pet.position.set(-model.x, -model.feet, -model.z);
      const sized = new Group();
      sized.add(pet);
      sized.scale.setScalar(1 / model.height);
      piece.body.add(sized);
      piece.mixer = new AnimationMixer(pet);
      piece.clips = model.gltf.animations;
      play(piece, piece.moving ? "run" : CLIP[piece.token.mood]);
      fade(piece);
      draw();
    }).catch(() => undefined);
  };

  /** Takes the legs of its way one after the other. */
  const go = (piece: Piece) => {
    if (piece.moving) return;
    piece.moving = true;
    let start = 0;
    const from = piece.root.position.clone();
    moves.add((now) => {
      const leg = piece.legs[0];
      if (!leg) {
        piece.moving = false;
        piece.body.rotation.y = 0;
        play(piece, CLIP[piece.token.mood]);
        return true;
      }
      if (!start) {
        start = now;
        const [dx, dz] = [leg.to.x - from.x, leg.to.z - from.z];
        if (!leg.high && Math.hypot(dx, dz) > 0.3) piece.body.rotation.y = Math.atan2(dx, dz);
        play(piece, leg.high ? "jump" : "run");
      }
      const done = quick ? 1 : Math.min(1, (now - start) / leg.ms);
      piece.root.position.lerpVectors(from, leg.to, done);
      piece.root.position.y += Math.sin(Math.PI * done) * leg.high;
      if (done >= 1) {
        piece.legs.shift();
        from.copy(leg.to);
        start = 0;
      }
      return false;
    });
  };

  const send = (piece: Piece, before: StageToken, spot: Vector3) => {
    const { pos, via } = piece.token;
    const stops = via === null || via === pos || via === before.pos ? [pos] : [via, pos];
    let here = before.pos;
    for (const stop of stops) {
      const steps = stepsBetween(here, stop);
      const ms = Math.min(STEP_MS, WALK_MS / Math.max(1, steps.length));
      if (steps.length > 0) piece.legs.push(...steps.map((tile) => ({ to: at(pieceSpot(tile, 0, 1)), ms, high: 0 })));
      else piece.legs.push({ to: at(tileSpot(stop)), ms: FLY_MS, high: FLY_HEIGHT });
      here = stop;
    }
    piece.legs[piece.legs.length - 1].to = spot;
    go(piece);
  };

  const present = (token: StageToken, spot: Vector3, size: number) => {
    let piece = pieces.get(token.id);
    const before = piece?.token;
    if (!piece) {
      const color = SEAT_COLORS[token.seat % SEAT_COLORS.length];
      const root = new Group();
      const body = new Group();
      const ring = new Mesh(new CylinderGeometry(0.32, 0.34, 0.05, 32), new MeshStandardMaterial({ color, roughness: 0.4, emissive: color, emissiveIntensity: 0.25 }));
      ring.position.y = 0.025;
      root.add(softShadow(1.05), ring, body);
      if (token.me) {
        const halo = new Mesh(new CylinderGeometry(0.39, 0.39, 0.02, 32), new MeshBasicMaterial({ color: "#ffffff", toneMapped: false }));
        halo.position.y = 0.01;
        root.add(halo);
      }
      body.position.y = 0.05;
      root.position.copy(spot);
      scene.add(root);
      piece = { root, body, token, legs: [], moving: false, size, mixer: null, clips: [], action: null, playing: "" };
      pieces.set(token.id, piece);
    }
    piece.token = token;
    piece.size = size;
    piece.body.scale.setScalar(size * (1 + (token.pet.stage - 1) * 0.02));
    if (before?.pet.species !== token.pet.species) dress(piece);
    else if (before.away !== token.away) fade(piece);
    if (before && before.pos !== token.pos) send(piece, before, spot);
    else if (piece.legs.length > 0) piece.legs[piece.legs.length - 1].to = spot;
    else if (piece.root.position.distanceTo(spot) > 0.01) {
      piece.legs.push({ to: spot, ms: SHIFT_MS, high: 0 });
      go(piece);
    }
    if (!piece.moving) play(piece, CLIP[token.mood]);
  };

  // ---- houses and the cage --------------------------------------------------------------------------------------
  const houses = new Map<number, House>();
  const models: (Object3D | undefined)[] = [];
  let shown: StageView = EMPTY_VIEW;
  let cage: Object3D | null = null;
  const drop = (tile: number, house: House) => {
    scene.remove(house.group);
    free(house.group);
    houses.delete(tile);
  };
  HOUSE_HEIGHTS.forEach((_, index) => {
    void townModel(`house${index + 1}`).then((model) => {
      if (dead) return free(model);
      models[index] = model;
      // What was bought before the model came gets its building now.
      for (const [tile, house] of [...houses]) if (house.level === index + 1) drop(tile, house);
      return setView(shown);
    }).catch(() => undefined);
  });
  void townModel("cage").then((model) => {
    if (dead) return free(model);
    const spot = tileSpot(10);
    model.position.set(spot.x, spot.y - 0.02, spot.z);
    cage = model;
    scene.add(model);
    return setView(shown);
  }).catch(() => undefined);

  const pop = (group: Object3D) => {
    let start = 0;
    group.scale.setScalar(0.01);
    moves.add((now) => {
      start ||= now;
      const done = quick ? 1 : Math.min(1, (now - start) / POP_MS);
      // Overshoots a little, like something dropped in place.
      group.scale.setScalar(done < 1 ? done * (1.7 - 0.7 * done) : 1);
      return done >= 1;
    });
  };

  const build = (tile: number, { seat, level, rent }: StageView["plots"][number], grown: boolean) => {
    const color = new Color(SEAT_COLORS[seat % SEAT_COLORS.length]);
    const group = new Group();
    const owned = ownedFrame(color);
    owned.position.copy(at(tileSpot(tile))).setY(TILE_TOP + 0.006);
    const spot = houseSpot(tile);
    const standing = new Group();
    standing.position.copy(at(spot));
    const model = models[level - 1];
    if (model) standing.add(softShadow(1.5), roofed(model, color));
    const tag = rentTag(rent);
    tag.position.y = HOUSE_HEIGHTS[level - 1] + 0.2;
    standing.add(tag);
    group.add(owned, standing);
    scene.add(group);
    houses.set(tile, { seat, level, rent, group });
    if (grown) pop(standing);
  };

  function setView(view: StageView) {
    if (dead) return;
    shown = view;
    for (const [id, piece] of [...pieces]) {
      if (view.tokens.some((token) => token.id === id)) continue;
      scene.remove(piece.root);
      free(piece.root);
      pieces.delete(id);
    }
    for (const token of view.tokens) {
      const here = view.tokens.filter(({ pos, detained }) => pos === token.pos && detained === token.detained);
      const spot = at(pieceSpot(token.pos, here.indexOf(token), here.length));
      // Who is only visiting stands before the cage.
      if (token.pos === 10 && !token.detained && view.tokens.some(({ detained }) => detained)) spot.add(new Vector3(-0.1, 0, 0.75));
      present(token, spot, token.detained ? TOGETHER * 0.95 : here.length > 1 ? TOGETHER : ALONE);
    }
    if (cage) cage.visible = view.tokens.some(({ detained }) => detained);
    for (const [tile, house] of [...houses]) {
      const plot = view.plots[tile];
      if (plot?.seat === house.seat && plot.level === house.level && plot.rent === house.rent) continue;
      // Only a new building drops into place; a new rent on the same one just changes its sign.
      const same = plot?.seat === house.seat && plot.level === house.level;
      drop(tile, house);
      if (same) build(tile, plot, false);
    }
    for (const [key, plot] of Object.entries(view.plots)) if (!houses.has(Number(key))) build(Number(key), plot, true);
    draw();
  }

  const roll = (values: readonly [number, number]) =>
    new Promise<void>((resolve) => {
      if (dead) return resolve();
      let start = 0;
      const throws = dice.map((die, index) => {
        const end = new Quaternion().setFromAxisAngle(AXIS_Y, DICE_SPOT[index].turn + Math.random() * 0.6).multiply(faceUp(values[index]));
        const axis = new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        return { die, end, axis, turns: (5 + Math.random() * 3) * Math.PI };
      });
      moves.add((now) => {
        start ||= now;
        const done = quick ? 1 : Math.min(1, (now - start) / ROLL_MS);
        const left = (1 - done) ** 2;
        for (const { die, end, axis, turns } of throws) {
          die.quaternion.copy(end).multiply(new Quaternion().setFromAxisAngle(axis, turns * left));
          // Falls, then two small bounces.
          die.position.y = DICE_LIES + 2.2 * left + Math.abs(Math.sin(done * Math.PI * 3)) * 0.35 * (1 - done);
        }
        if (done >= 1) resolve();
        return done >= 1;
      });
      draw();
      return undefined;
    });

  const pay = (from: string | null, to: string | null) => {
    if (dead || quick || calm) return;
    const spot = (id: string | null) => (id ? pieces.get(id)?.root.position : null) ?? BANK;
    const [start, end] = [spot(from).clone().setY(1), spot(to).clone().setY(1)];
    const flying = Array.from({ length: COINS }, () => {
      const made = coin();
      made.visible = false;
      scene.add(made);
      return made;
    });
    let began = 0;
    moves.add((now) => {
      began ||= now;
      let over = true;
      flying.forEach((made, index) => {
        const done = (now - began - index * 70) / COIN_MS;
        made.visible = done > 0 && done < 1;
        if (done < 1) over = false;
        if (!made.visible) return;
        made.position.lerpVectors(start, end, done);
        made.position.y += Math.sin(Math.PI * done) * 1.6;
        made.rotation.z = done * 9 + index;
      });
      if (over) for (const made of flying) {
        scene.remove(made);
        free(made);
      }
      return over;
    });
    draw();
  };

  return {
    kind: "3d",
    setView,
    setInsets: (next) => {
      insets = next;
      fit();
    },
    roll,
    pay,
    destroy: () => {
      dead = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", wake);
      moves.clear();
      free(scene);
      for (const model of models) if (model) free(model);
      room.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
