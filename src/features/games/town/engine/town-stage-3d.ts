// The board in 3D: low-poly pieces built in code, lit without shadows, and drawn only while something moves.
// Made for school computers with 4 GB and integrated graphics; everything it creates is freed by destroy().
import {
  AnimationMixer, Box3, BoxGeometry, CanvasTexture, CircleGeometry, ConeGeometry, CylinderGeometry, DirectionalLight, Group, HemisphereLight,
  IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Quaternion, Scene,
  Points, Sprite, SpriteMaterial, SRGBColorSpace, Texture, TextureLoader, TorusGeometry, Vector3, WebGLRenderer, type Material, type Object3D,
} from "three";

import { INK, SEAT_COLORS, SIDE, TILE_COUNT, tileCell } from "@/features/games/town/engine/town-board";
import { drawBoard, drawDie } from "@/features/games/town/engine/town-draw";
import { BUILDING_SIZES, SLAB, fitted, glitter, loadGlb, shine, tinted, townModel } from "@/features/games/town/engine/town-models";
import { RIM, building, lambert, part, tint, town } from "@/features/games/town/engine/town-scenery";
import { LOOKS, type TownSeason } from "@/features/games/town/engine/town-season";
import { seatOffset, stepsBetween, type StagePet, type StageToken, type StageView, type TownStage } from "@/features/games/town/engine/town-stage";

const BOARD_PIXELS = 2048;
const HALF = SIDE / 2;
const STEP_MS = 170;
const HURRY_STEP_MS = 80;
const HOP = 0.32;
// The server gives a walk 600 ms for the dice and 190 ms a step before it shows the question.
const ROLL_MS = 600;
const POP_MS = 320;
const MAX_PIXEL_RATIO = 1.5;
const FOV = 24;
/** Where the camera looks when nothing walks, and how near it comes to a walking piece (1 is the whole board). */
const HOME = new Vector3(1.5, 0, 1.5);
const NEAR = 0.55;
/** The camera stands over a corner and looks down the diagonal, low enough to see the pieces from the side. */
const PITCH = (28 * Math.PI) / 180;
const [RISE, RUN] = [Math.sin(PITCH), Math.cos(PITCH) * Math.SQRT1_2];
/** Pieces stand larger than a square needs, so the PETs are easy to see. */
const PIECE_SCALE = 1.6;
/** Species and stages with a 3D model in public/pets3d/<species>/s<stage>/idle.glb; every other PET stands as its 2D art. */
const PET_MODELS: Record<string, readonly number[]> = { gautrucdo: [4] };
const petFile = (folder: "pets" | "pets3d", { species, stage }: StagePet, file: string) => `${import.meta.env.BASE_URL}${folder}/${species}/s${stage}/${file}`;
const AXIS_X = new Vector3(1, 0, 0);
const AXIS_Y = new Vector3(0, 1, 0);
const AXIS_Z = new Vector3(0, 0, 1);

/** Middle of a square on the table top. */
const tileSpot = (tile: number) => {
  const { col, row } = tileCell(tile);
  return new Vector3(col + 0.5 - HALF, 0, row + 0.5 - HALF);
};
const seatSpot = (tile: number, seat: number) => {
  const { dx, dz } = seatOffset(seat);
  return tileSpot(tile).add(new Vector3(dx, 0, dz));
};
/** Behind the plot as the camera sees it: on the rim for the two far sides, in the yard for the two near ones, so no building hides a piece. */
function houseSpot(tile: number) {
  const spot = tileSpot(tile);
  const side = Math.floor(tile / (SIDE - 1));
  const out = [new Vector3(0, 0, 1), new Vector3(-1, 0, 0), new Vector3(0, 0, -1), new Vector3(1, 0, 0)][side];
  if (side === 0 || side === 3) return spot.addScaledVector(out, -0.95);
  return spot.addScaledVector(out, 0.5 + RIM / 2).setY(-SLAB);
}

// ---- pieces: school things, one shape per seat ----------------------------------------------------------------

function pencil(color: string) {
  return [
    part(new CylinderGeometry(0.1, 0.1, 0.08, 6), lambert("#f29bb0"), 0, 0.04),
    part(new CylinderGeometry(0.105, 0.105, 0.05, 6), lambert("#c9ced6"), 0, 0.105),
    part(new CylinderGeometry(0.1, 0.1, 0.4, 6), lambert(color), 0, 0.33),
    part(new ConeGeometry(0.1, 0.16, 6), lambert("#e8c793"), 0, 0.61),
    part(new ConeGeometry(0.036, 0.06, 6), lambert("#2b2b33"), 0, 0.68),
  ];
}

function globe(color: string) {
  const ring = part(new TorusGeometry(0.2, 0.014, 4, 18), lambert("#e0b24a"), 0, 0.36);
  ring.rotation.set(Math.PI / 2.4, 0, 0.3);
  return [
    part(new CylinderGeometry(0.13, 0.16, 0.05, 10), lambert("#4a3b33"), 0, 0.025),
    part(new CylinderGeometry(0.025, 0.025, 0.16, 6), lambert("#4a3b33"), 0, 0.12),
    part(new IcosahedronGeometry(0.17, 1), lambert(color), 0, 0.36),
    ring,
  ];
}

function books(color: string) {
  const middle = part(new BoxGeometry(0.3, 0.08, 0.23), lambert(tint(color, 0.45)), 0, 0.13);
  middle.rotation.y = 0.3;
  const top = part(new BoxGeometry(0.26, 0.08, 0.2), lambert(color), 0, 0.21);
  top.rotation.y = -0.25;
  return [part(new BoxGeometry(0.34, 0.09, 0.26), lambert(color), 0, 0.045), middle, top, part(new BoxGeometry(0.1, 0.1, 0.1), lambert("#e2504c"), 0, 0.3)];
}

function rocket(color: string) {
  const fins = [0, 1, 2].map((index) => {
    const angle = (index * Math.PI * 2) / 3;
    const fin = part(new BoxGeometry(0.04, 0.16, 0.12), lambert(color), Math.sin(angle) * 0.13, 0.1, Math.cos(angle) * 0.13);
    fin.rotation.y = angle;
    return fin;
  });
  return [
    part(new CylinderGeometry(0.1, 0.12, 0.36, 8), lambert("#f4f1ea"), 0, 0.3),
    part(new ConeGeometry(0.1, 0.2, 8), lambert(color), 0, 0.58),
    part(new IcosahedronGeometry(0.045, 0), lambert("#2f6fb5"), 0, 0.36, 0.1),
    ...fins,
  ];
}

function trophy(color: string) {
  return [
    part(new CylinderGeometry(0.13, 0.15, 0.06, 8), lambert("#4a3b33"), 0, 0.03),
    part(new CylinderGeometry(0.03, 0.05, 0.14, 8), lambert(color), 0, 0.13),
    part(new CylinderGeometry(0.17, 0.08, 0.24, 10), lambert(color), 0, 0.32),
    part(new IcosahedronGeometry(0.06, 0), lambert("#fff3b0"), 0, 0.5),
  ];
}

const SHAPES = [pencil, globe, books, rocket, trophy];

function school() {
  const group = new Group();
  const wall = lambert("#fbeec9");
  const roofRed = lambert("#d9534a");
  const glass = lambert("#3d6fa8");
  const roof = part(new CylinderGeometry(0.62, 0.62, 2.7, 3), roofRed, 0, 1.0);
  roof.rotation.set(0, 0, Math.PI / 2);
  roof.scale.set(0.5, 1, 1);
  group.add(part(new BoxGeometry(2.6, 0.85, 1.0), wall, 0, 0.425), roof);
  // Clock tower over the door.
  const spire = part(new ConeGeometry(0.42, 0.42, 4), roofRed, 0, 1.85, 0.3);
  spire.rotation.y = Math.PI / 4;
  group.add(part(new BoxGeometry(0.56, 1.65, 0.56), wall, 0, 0.825, 0.3), spire);
  const clock = part(new CylinderGeometry(0.16, 0.16, 0.03, 16), lambert("#ffffff"), 0, 1.36, 0.59);
  clock.rotation.x = Math.PI / 2;
  group.add(clock, part(new BoxGeometry(0.025, 0.11, 0.02), lambert(INK), 0, 1.4, 0.61), part(new BoxGeometry(0.26, 0.42, 0.03), lambert("#7a4a2b"), 0, 0.21, 0.59));
  for (const x of [-1.0, -0.6, 0.6, 1.0]) group.add(part(new BoxGeometry(0.22, 0.26, 0.03), glass, x, 0.5, 0.51));
  // Flag pole in the yard.
  group.add(part(new CylinderGeometry(0.015, 0.015, 1.3, 5), lambert("#c9ced6"), 1.7, 0.65, 0.9), part(new BoxGeometry(0.34, 0.2, 0.015), roofRed, 1.88, 1.18, 0.9));
  // Small and well inside the yard: from the camera its roof must not hide the squares behind it.
  group.position.set(0, 0, -0.5);
  group.scale.setScalar(1.05);
  return group;
}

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
    if (child instanceof InstancedMesh) child.dispose();
    if (!(child instanceof Mesh || child instanceof Sprite || child instanceof Points)) return;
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

type Piece = { root: Group; body: Group; seat: number; pos: number; path: number[]; walking: boolean; away: boolean; follow: boolean; pet: string; mixer: AnimationMixer | null };

/** Throws when the browser has no WebGL; `onLost` is called when the graphics context goes away later. */
export function startTown3d(parent: HTMLElement, onLost: () => void, season: TownSeason = "garden"): TownStage {
  const look = LOOKS[season];
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  const canvas = renderer.domElement;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Bàn cờ Phố Tri Thức");
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" });
  parent.append(canvas);
  const before = parent.style.background;
  parent.style.background = look.sky;

  const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 60);
  scene.add(new HemisphereLight("#ffffff", "#9c8f7c", 1.5));
  const sun = new DirectionalLight("#fff1d6", 1.6);
  sun.position.set(4, 9, 6);
  scene.add(sun);

  // The table, the board with its painted top, and the school in the yard.
  const picture = document.createElement("canvas");
  picture.width = picture.height = BOARD_PIXELS;
  drawBoard(picture.getContext("2d")!, BOARD_PIXELS, look.yard, true);
  const texture = new CanvasTexture(picture);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const top = part(new PlaneGeometry(SIDE, SIDE), new MeshLambertMaterial({ map: texture, alphaTest: 0.5 }), 0, 0.002);
  top.rotation.x = -Math.PI / 2;
  const dull = shine(renderer, scene);
  // A dark glossy table; every square and the yard is a slab of its own on it, wearing its part of the picture.
  const table = part(new BoxGeometry(SIDE + RIM * 2, 0.3, SIDE + RIM * 2), new MeshStandardMaterial({ color: "#27305e", roughness: 0.28, metalness: 0.2 }), 0, -0.15 - SLAB);
  const slabs = new InstancedMesh(new BoxGeometry(0.93, SLAB, 0.93), lambert("#dfe5f3"), TILE_COUNT);
  for (let tile = 0; tile < TILE_COUNT; tile += 1) slabs.setMatrixAt(tile, new Matrix4().setPosition(tileSpot(tile).setY(-SLAB / 2)));
  const yard = part(new BoxGeometry(SIDE - 2.14, SLAB, SIDE - 2.14), lambert(look.yard[1]), 0, -SLAB / 2);
  let centre: Object3D = school();
  scene.add(town(-0.3 - SLAB, season), table, slabs, yard, top, centre, glitter(RIM));

  // Two dice with pips painted once.
  const faces = DIE_FACES.map((value) => {
    const face = document.createElement("canvas");
    face.width = face.height = 96;
    const context = face.getContext("2d")!;
    context.fillStyle = "#fffdf7";
    context.fillRect(0, 0, 96, 96);
    drawDie(context, value, 3, 3, 90);
    const map = new CanvasTexture(face);
    map.colorSpace = SRGBColorSpace;
    return new MeshStandardMaterial({ map, roughness: 0.25 });
  });
  const dice = [-0.34, 0.34].map((x, index) => {
    const die = new Mesh(new BoxGeometry(0.42, 0.42, 0.42), faces);
    die.position.set(x + 2.6, 0.21, 2.6 + index * 0.18);
    die.rotation.y = 0.4 - index * 0.9;
    scene.add(die);
    return die;
  });

  // ---- drawing on demand: one frame per change, a loop only while something moves ------------------------------
  let dead = false;
  let frame = 0;
  const moves = new Set<(now: number) => boolean>();
  const tick = (now: number) => {
    frame = 0;
    for (const move of [...moves]) if (move(now)) moves.delete(move);
    renderer.render(scene, camera);
    if (moves.size > 0) draw();
  };
  const draw = () => {
    if (!frame && !dead) frame = requestAnimationFrame(tick);
  };

  // The camera stands over the whole board and comes nearer to the piece whose turn it is while it walks.
  const aim = HOME.clone();
  const want = HOME.clone();
  let [far, zoom, wantZoom] = [10, 1, 1];
  const pose = () => {
    camera.position.set(aim.x + far * zoom * RUN, far * zoom * RISE, aim.z + far * zoom * RUN);
    camera.lookAt(aim.x, 0, aim.z);
  };
  const glide = () => {
    aim.lerp(want, 0.09);
    zoom += (wantZoom - zoom) * 0.09;
    const there = aim.distanceTo(want) < 0.01 && Math.abs(wantZoom - zoom) < 0.004;
    if (there) {
      zoom = wantZoom;
      aim.copy(want);
    }
    pose();
    return there;
  };
  /** Follows a place on the board, or goes back over the whole board. */
  const lookAt = (spot: Vector3 | null) => {
    if (quick) return;
    if (spot) want.set(spot.x * 0.7, 0, spot.z * 0.7);
    else want.copy(HOME);
    wantZoom = spot ? NEAR : 1;
    moves.add(glide);
  };

  const fit = () => {
    const [width, height] = [Math.max(1, parent.clientWidth), Math.max(1, parent.clientHeight)];
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // As close as shows the whole board, a diamond from here: the height decides on a wide screen, the width on a narrow one.
    const reach = ((HALF + RIM) * Math.SQRT2) / Math.tan((FOV * Math.PI) / 360);
    const distance = Math.max(reach * RISE * 1.17, (reach / camera.aspect) * 1.0);
    far = distance;
    pose();
    camera.updateProjectionMatrix();
    draw();
  };
  const observer = new ResizeObserver(fit);
  observer.observe(parent);
  fit();

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    if (!dead) onLost();
  });

  // ---- pieces and houses ---------------------------------------------------------------------------------------
  const pieces = new Map<string, Piece>();
  const houses = new Map<number, { seat: number; level: number; group: Group }>();
  const textures = new TextureLoader();

  // The ready-made models take the place of the shapes built in code as they arrive; when one fails, the shape stays.
  const models: (Object3D | undefined)[] = [undefined, undefined, undefined];
  let shown: StageView | null = null;
  void townModel("centre")
    .then((model) => {
      if (dead) return free(model);
      scene.remove(centre);
      free(centre);
      // The model's front door looks along +x; here it must look at the players.
      model.rotation.y = -Math.PI / 2;
      // Low enough that, from the camera, its tower ends inside the yard and hides no square.
      centre = fitted(model, 3.8, 2);
      centre.position.set(0.3, 0, 0.3);
      scene.add(centre);
      return draw();
    })
    .catch(() => undefined);
  models.forEach((_, index) => {
    void townModel(`level${index + 1}`)
      .then((model) => {
        if (dead) return free(model);
        // Like the school, the buildings come with their front along +x.
        model.rotation.y = -Math.PI / 2;
        models[index] = model;
        // Buildings already standing at this level are put up again from the model.
        for (const [tile, built] of houses) {
          if (Math.min(built.level, models.length) - 1 !== index) continue;
          scene.remove(built.group);
          free(built.group);
          houses.delete(tile);
        }
        if (shown) setView(shown);
        return undefined;
      })
      .catch(() => undefined);
  });

  /** The body of a piece: the player's PET on a disc of the seat's colour, or a school thing when there is no PET. */
  const dress = (piece: Piece, id: string, pet: StagePet | null) => {
    const color = SEAT_COLORS[piece.seat % SEAT_COLORS.length];
    const clear = () => {
      free(piece.body);
      piece.body.clear();
      piece.mixer = null;
    };
    const thing = () => {
      clear();
      piece.body.add(...SHAPES[piece.seat % SHAPES.length](color));
      piece.body.scale.setScalar(1.4);
      draw();
    };
    piece.pet = pet ? `${pet.species}/${pet.stage}` : "";
    piece.away = false;
    if (!pet) return thing();
    const wearing = piece.pet;
    const mine = () => !dead && pieces.get(id) === piece && piece.pet === wearing;
    clear();
    piece.body.scale.setScalar(1);
    const map = textures.load(petFile("pets", pet, "idle.webp"), draw, undefined, () => {
      if (mine()) thing();
    });
    map.colorSpace = SRGBColorSpace;
    const art = new Sprite(new SpriteMaterial({ map }));
    art.scale.setScalar(0.9);
    art.position.y = 0.5;
    piece.body.add(part(new CylinderGeometry(0.24, 0.27, 0.05, 16), lambert(color), 0, 0.025), art);
    if (!PET_MODELS[pet.species]?.includes(pet.stage)) return undefined;
    // The loader is fetched only for a PET that has a model; when anything fails the 2D art stays.
    void loadGlb(petFile("pets3d", pet, "idle.glb"))
      .then((gltf) => {
        if (!mine()) return free(gltf.scene);
        const box = new Box3().setFromObject(gltf.scene);
        const scale = 0.78 / Math.max(0.001, box.max.y - box.min.y);
        gltf.scene.scale.setScalar(scale);
        gltf.scene.position.set(-((box.min.x + box.max.x) / 2) * scale, 0.05 - box.min.y * scale, -((box.min.z + box.max.z) / 2) * scale);
        piece.body.remove(art);
        free(art);
        piece.body.add(gltf.scene);
        if (gltf.animations[0]) {
          // Its own motion plays while the piece walks: the board draws only then.
          piece.mixer = new AnimationMixer(gltf.scene);
          piece.mixer.clipAction(gltf.animations[0]).play();
          piece.mixer.update(0);
        }
        return draw();
      })
      .catch(() => undefined);
    return undefined;
  };

  const walk = (piece: Piece) => {
    if (piece.walking) return;
    piece.walking = true;
    let start = 0;
    const from = piece.root.position.clone();
    moves.add((now) => {
      const target = piece.path[0];
      if (target === undefined) {
        piece.walking = false;
        piece.body.position.y = 0;
        if (piece.follow) lookAt(null);
        piece.follow = false;
        return true;
      }
      piece.mixer?.update(0.016);
      if (piece.follow) lookAt(piece.root.position);
      start ||= now;
      const to = seatSpot(target, piece.seat);
      const step = quick ? 1 : piece.path.length > 8 ? HURRY_STEP_MS : STEP_MS;
      const done = Math.min(1, (now - start) / step);
      piece.root.position.lerpVectors(from, to, done);
      piece.body.position.y = Math.sin(Math.PI * done) * HOP;
      if (done >= 1) {
        piece.path.shift();
        from.copy(to);
        start = now;
      }
      return false;
    });
  };

  /** A player who is away stands as a ghost. */
  const fade = (piece: Piece, token: StageToken) => {
    piece.away = token.away;
    piece.body.traverse((child) => {
      if (!(child instanceof Mesh || child instanceof Sprite)) return;
      for (const material of [child.material].flat() as Material[]) {
        if (child instanceof Mesh) material.transparent = token.away;
        material.opacity = token.away ? 0.35 : 1;
      }
    });
  };

  const pop = (group: Group) => {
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

  const setView = (view: StageView) => {
    if (dead) return;
    shown = view;
    const { tokens, plots, active } = view;
    const present = new Set(tokens.map(({ id }) => id));
    for (const [id, piece] of pieces) {
      if (present.has(id)) continue;
      scene.remove(piece.root);
      free(piece.root);
      pieces.delete(id);
    }
    for (const token of tokens) {
      const pos = ((token.pos % TILE_COUNT) + TILE_COUNT) % TILE_COUNT;
      let piece = pieces.get(token.id);
      if (!piece) {
        const body = new Group();
        const root = new Group();
        const shadow = part(new CircleGeometry(0.17, 16), new MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.2, depthWrite: false }), 0, 0.006);
        shadow.rotation.x = -Math.PI / 2;
        root.add(shadow, body);
        if (token.me) {
          const ring = part(new TorusGeometry(0.2, 0.025, 6, 24), new MeshBasicMaterial({ color: "#ffffff" }), 0, 0.012);
          ring.rotation.x = Math.PI / 2;
          root.add(ring);
        }
        root.scale.setScalar(PIECE_SCALE);
        root.position.copy(seatSpot(pos, token.seat));
        scene.add(root);
        piece = { root, body, seat: token.seat, pos, path: [], walking: false, away: false, follow: false, pet: "?", mixer: null };
        pieces.set(token.id, piece);
      }
      if (piece.pet !== (token.pet ? `${token.pet.species}/${token.pet.stage}` : "")) dress(piece, token.id, token.pet);
      if (piece.pos !== pos) {
        piece.path.push(...stepsBetween(piece.pos, pos, TILE_COUNT));
        piece.pos = pos;
        piece.follow = token.id === active;
        walk(piece);
      }
      if (piece.away !== token.away) fade(piece, token);
    }
    for (const [tile, built] of houses) {
      if (plots[tile]?.seat === built.seat && plots[tile].level === built.level) continue;
      scene.remove(built.group);
      free(built.group);
      houses.delete(tile);
    }
    for (const [key, { seat, level }] of Object.entries(plots)) {
      const tile = Number(key);
      if (houses.has(tile)) continue;
      const color = SEAT_COLORS[seat % SEAT_COLORS.length];
      const model = models[Math.min(level, models.length) - 1];
      const group = model ? fitted(tinted(model, tint(color, 0.1)), ...BUILDING_SIZES[Math.min(level, models.length) - 1]) : building(color, level);
      group.position.copy(houseSpot(tile));
      scene.add(group);
      houses.set(tile, { seat, level, group });
      pop(group);
    }
    draw();
  };

  const roll = (values: readonly [number, number]) =>
    new Promise<void>((resolve) => {
      if (dead) return resolve();
      let start = 0;
      const throws = dice.map((die, index) => {
        const end = new Quaternion().setFromAxisAngle(AXIS_Y, Math.random() * Math.PI * 2).multiply(faceUp(values[index]));
        const axis = new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        return { die, end, axis, turns: (5 + Math.random() * 3) * Math.PI, x: die.position.x, z: die.position.z };
      });
      moves.add((now) => {
        start ||= now;
        const done = quick ? 1 : Math.min(1, (now - start) / ROLL_MS);
        const left = (1 - done) ** 2;
        for (const { die, end, axis, turns } of throws) {
          die.quaternion.copy(end).multiply(new Quaternion().setFromAxisAngle(axis, turns * left));
          // Falls, then two small bounces.
          die.position.y = 0.21 + 2.2 * left + Math.abs(Math.sin(done * Math.PI * 3)) * 0.35 * (1 - done);
        }
        if (done >= 1) resolve();
        return done >= 1;
      });
      draw();
    });

  return {
    kind: "3d",
    setView,
    roll,
    destroy: () => {
      dead = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      moves.clear();
      free(scene);
      for (const model of models) if (model) free(model);
      dull();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      parent.style.background = before;
    },
  };
}
