/* Menus: the flank of a flower boat, pots at the foot, the "gỗ sơn" icons. */
import Box from "@mui/material/Box";

import { thSwatches } from "@/themes/erg-new-year-swatches";
import { thChrome, thFootSx, thSpraySx } from "@/themes/erg-seasonal-new-year-thuyen";

import type { ChromeLook, ChromePart, SeasonTime } from "../types";
import { art } from "./art";
import { thuyenIcons } from "./icons";

/** [file, left, height, right]; the rail below is the gunwale. */
type Pot = readonly [string, number | "auto", number, number?];
const STUDENT_POTS: Pot[] = [["pot1", -12, 112], ["mari", 64, 52], ["pot4", 98, 86], ["mari", 160, 46], ["pot5", "auto", 98, -14]];
const STAFF_POTS: Pot[] = [["mari", 2, 42], ["pot2", 100, 52], ["mari", "auto", 36, 8]];

function foot(student: boolean, evening: boolean) {
  return function Foot({ collapsed }: { collapsed: boolean }) {
    return (
      <Box aria-hidden sx={thFootSx(student, evening)}>
        {student ? <img alt="" src={art("sprig")} style={{ height: 92, left: -7 }} /> : null}
        {(collapsed ? STAFF_POTS.slice(0, 1) : student ? STUDENT_POTS : STAFF_POTS).map(([file, left, height, right], i) => (
          <img alt="" key={i} src={art(file, file.startsWith("pot"))} style={{ height, left, right }} />
        ))}
        <i />
      </Box>
    );
  };
}

const spray = (student: boolean) =>
  function Spray() {
    return (
      <Box aria-hidden className="th-top" sx={thSpraySx(student)}>
        <img alt="" src={art("spray")} />
      </Box>
    );
  };

// Built once per role and time: the art components must keep their identity between renders.
const look = (time: SeasonTime, student: boolean): ChromeLook => ({ ...thChrome(time, student), Top: spray(student), Foot: foot(student, time === "evening") });
const staff = { day: look("day", false), evening: look("evening", false) };
const student = { day: look("day", true), evening: look("evening", true) };

const chrome: ChromePart = { icons: thuyenIcons, staff: (time) => staff[time], student: (time) => student[time], swatches: thSwatches };

export default chrome;
