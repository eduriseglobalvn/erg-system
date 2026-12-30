import HelpCenterIcon from "@mui/icons-material/HelpCenter";
import KeyboardIcon from "@mui/icons-material/Keyboard";
import QuizIcon from "@mui/icons-material/Quiz";
import WaterDropIcon from "@mui/icons-material/WaterDrop";

const ICONS = [KeyboardIcon, WaterDropIcon, QuizIcon, HelpCenterIcon];

/** The picture of rule `no` of the game: keys, water, the question in a bubble, the golden chest. */
export function PopRuleIcon({ no }: { no: number }) {
  const Icon = ICONS[no % ICONS.length];
  return <Icon />;
}
