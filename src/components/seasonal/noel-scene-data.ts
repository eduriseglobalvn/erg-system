// Positions are pixels of the artwork (scene.svg is 1600x420).
export const SCENE_W = 1600;
export const SCENE_H = 420;

/** String lights between the two lamp posts. */
export const BULBS: ReadonlyArray<readonly [number, number]> = [[813, 266], [880, 278], [948, 278], [1016, 270], [1050, 264]];

/** The advent tags: tag `day` opens from that date. */
export const DAYS = [22, 23, 24, 25] as const;
export const WISH = "Chúc cô một ngày dạy thật vui!";
export const WISH_AT = { x: 330, y: 70 } as const;

export const ORNAMENT_SPOTS: ReadonlyArray<readonly [number, number]> = [[1448, 144], [1432, 177], [1468, 209], [1409, 231], [1482, 260], [1424, 281], [1462, 303], [1398, 317], [1494, 320], [1444, 241], [1438, 337], [1385, 330]];
export const TREE = { x: 1360, y: 95, w: 200, h: 285, topX: 1450, topY: 90 } as const;

export const TALKERS = [
  { name: "Tháp đồng hồ trường học", line: "Cả trường chúc thầy cô Giáng sinh vui!", x: 1030, y: 60, w: 130, h: 170, burst: false },
  { name: "Cô giáo", line: "Các em cẩn thận trơn nhé!", x: 950, y: 262, w: 76, h: 118, burst: false },
  { name: "Bạn nhỏ áo đỏ", line: "Con chúc cô Giáng sinh vui ạ!", x: 836, y: 285, w: 58, h: 92, burst: false },
  { name: "Bạn nhỏ áo xanh", line: "Cô ơi, bao giờ mở quà ạ?", x: 898, y: 282, w: 46, h: 95, burst: false },
  { name: "Người tuyết", line: "Mình lạnh nhưng vui lắm!", x: 1190, y: 280, w: 80, h: 104, burst: true },
  { name: "Hộp quà", line: "Quà nằm sau các ô ngày đó!", x: 1364, y: 335, w: 175, h: 56, burst: true },
  { name: "Mặt trời", line: "Mặt trời rắc thêm tuyết đây.", x: 1000, y: 76, w: 110, h: 110, burst: true },
] as const;

/** Percent position inside the stage for a point in artwork pixels. */
export const pctX = (x: number) => `${(x / SCENE_W) * 100}%`;
export const pctY = (y: number) => `${(y / SCENE_H) * 100}%`;
