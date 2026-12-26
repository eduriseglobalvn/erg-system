/* Sidebar, dock and menu tiles of "Sân nhà": the house front, the eave on top, the doorstep below. */
import Box from "@mui/material/Box";

import { sanSidebarArt as art, sanStaffLook, sanStudentLook, sanSwatches } from "@/themes/erg-seasonal-new-year-san";

import type { ChromeLook, ChromePart, SeasonTime } from "../types";
import { hideBroken, src } from "./art";
import { sanIcons } from "./icons";

const Top = () => (
  <>
    <Box alt="" aria-hidden className="san-eave" component="img" onError={hideBroken} src={src("eave")} sx={art.eave} />
    <Box className="san-head" sx={art.head} />
  </>
);
const step = (name: string, height: number) =>
  function Step({ collapsed }: { collapsed: boolean }) {
    return collapsed ? null : <Box alt="" aria-hidden className="san-step" component="img" onError={hideBroken} src={src(name)} sx={{ ...art.step, height }} />;
  };
const StaffStep = step("step-staff", 48);
const StudentStep = step("step-student", 104);

// Built once per role and time, so a look keeps its identity between renders.
const staffLook = (time: SeasonTime): ChromeLook => ({ ...sanStaffLook(time), Top, Foot: StaffStep });
const studentLook = (time: SeasonTime): ChromeLook => ({ ...sanStudentLook(time), Top, Foot: StudentStep });
const staff = { day: staffLook("day"), evening: staffLook("evening") };
const student = { day: studentLook("day"), evening: studentLook("evening") };

const chrome: ChromePart = {
  icons: sanIcons,
  staff: (time) => staff[time],
  student: (time) => student[time],
  swatches: sanSwatches,
};

export default chrome;
