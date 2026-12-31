/* Menus: warm paper by day, plum under lamplight at night, the old apricot trunk down the left edge. */
import Box from "@mui/material/Box";

import { maiSidebar, maiStudentLook, maiSwatches, maiUrl } from "@/themes/erg-seasonal-new-year-mai";
import { maiStaffLook } from "@/themes/erg-seasonal-new-year-mai-staff";

import type { ChromeLook, ChromePart, SeasonTime } from "../types";
import { Layer } from "./art";
import { maiIcons } from "./icons";

const Head = () => <Box aria-hidden sx={maiSidebar.head} />;
const StudentHead = () => <Box aria-hidden className="mai-head" sx={[maiSidebar.head, maiSidebar.headStudent]} />;

function foot(student: boolean) {
  return function Foot({ collapsed }: { collapsed: boolean }) {
    const [name, width] = collapsed ? ["side-mini", 80] as const : student ? ["side-student", 232] as const : ["side-staff", 264] as const;
    return (
      <>
        {/* room for the pot under the last menu row */}
        {student ? <Box aria-hidden sx={{ flexShrink: 0, height: 72, "@media (max-height:820px)": { height: 0 } }} /> : null}
        <Box aria-hidden className="mai-trunk" sx={maiSidebar.trunk}>
          {[maiSidebar.top(width, name === "side-student" ? 20 : name === "side-staff" ? 10 : 0), maiSidebar.foot(width, name === "side-student")].map((sx, i) => (
            <Box component="span" key={`${name}-${i}`} sx={{ "& img": sx }}>
              <Layer src={maiUrl(name)} />
            </Box>
          ))}
        </Box>
      </>
    );
  };
}

// Built once per role and time: the art components must keep their identity between renders.
const staffFoot = foot(false);
const studentFoot = foot(true);
const staffLook = (time: SeasonTime): ChromeLook => ({ ...maiStaffLook(time), Top: Head, Foot: staffFoot });
const studentLook = (time: SeasonTime): ChromeLook => ({ ...maiStudentLook(time), Top: StudentHead, Foot: studentFoot });
const staff = { day: staffLook("day"), evening: staffLook("evening") };
const student = { day: studentLook("day"), evening: studentLook("evening") };

const chrome: ChromePart = { icons: maiIcons, staff: (time) => staff[time], student: (time) => student[time], swatches: maiSwatches };

export default chrome;
