// A ship seen from the side: the 3D stage's own picture of it, or a plain drawing where there is no 3D.
import Box from "@mui/material/Box";

import { SHIPS } from "@/features/games/sea/engine/sea-fleet";

const HULLS = [
  "M2 24h96l-8 12H10zM8 20h84v4H8zM60 6h12v14H60z",
  "M2 24h96l-10 12H12zM38 10h22v14H38zM46 2h5v8h-5zM14 18h14v6H14zM68 18h14v6H68zM28 19h8v2h-8zM82 19h9v2h-9z",
  "M4 25h92L84 36H14zM40 13h20v12H40zM48 5h4v8h-4zM70 19h12v6H70zM82 20h8v2h-8z",
  "M8 30q0-7 12-7h62q12 0 14 7-2 7-14 7H20q-12 0-12-7zM42 13h16v10H42zM52 6h3v7h-3z",
];

type ShipPictureProps = { index: number; picture: string | undefined; /** Width of one square of the ship. */ unit: number };

export function ShipPicture({ index, picture, unit }: ShipPictureProps) {
  const width = unit * SHIPS[index];
  if (picture) return <Box component="img" src={picture} alt="" draggable={false} sx={{ width, height: "auto", display: "block", pointerEvents: "none" }} />;
  return <Box component="svg" viewBox="0 0 100 40" aria-hidden sx={{ width, height: "auto", display: "block", pointerEvents: "none", fill: "hsl(210, 24%, 74%)" }}><path d={HULLS[index]} /></Box>;
}
