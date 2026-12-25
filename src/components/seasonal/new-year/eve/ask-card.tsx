/* "Xem pháo hoa giao thừa nhé?": the boat card at night, for someone who came after midnight. */
import { useEffect, useRef } from "react";
import Button from "@mui/material/Button";

import { th } from "@/themes/erg-seasonal-new-year-thuyen";

import { ThPopup } from "../thuyen/popup";
import { loadEveArt } from "./art";
import { isPhone } from "./stage";

const sx = {
  "& .th-panel span": { display: "block" },
  "& .eve-answers": { display: "flex", flexWrap: "wrap", gap: "10px", justifyContent: "center" },
  "& .tet-close.eve-no": { bgcolor: "transparent", borderColor: th.gold, color: th.creamText, "&:hover": { bgcolor: th.plum, borderColor: th.gold } },
};

type Props = {
  onYes: () => void;
  /** "Không", Escape or a click outside. */
  onNo: () => void;
  /** Asked right before the card opens. */
  stillWanted?: () => boolean;
};

export default function AskCard({ onYes, onNo, stillWanted }: Props) {
  const yes = useRef(false);
  // Fetched while the question is read, so a yes starts at once.
  useEffect(() => {
    loadEveArt(isPhone(window.innerWidth, window.innerHeight)).catch(() => undefined);
  }, []);
  return (
    <ThPopup autoClose={false} evening onClose={() => (yes.current ? onYes() : onNo())} onShown={() => undefined} staff={false} stillWanted={stillWanted} sx={sx}>
      {({ titleId }) => (
        <>
          <h2 id={titleId}>Xem pháo hoa giao thừa nhé?</h2>
          <p>
            <span>Khoảng 30 giây.</span> <span>Bạn có thể tắt bất cứ lúc nào.</span>
          </p>
          <div className="eve-answers">
            <Button className="tet-close" disableFocusRipple onClick={() => (yes.current = true)} variant="contained">
              Xem pháo hoa
            </Button>
            <Button className="tet-close eve-no" disableFocusRipple variant="outlined">
              Không, xem lời chúc
            </Button>
          </div>
        </>
      )}
    </ThPopup>
  );
}
