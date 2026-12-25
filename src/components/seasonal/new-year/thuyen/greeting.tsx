/* After a sign-in: the boat card with the day's wish. */
import type { GreetingProps } from "../types";
import { ThPopup } from "./popup";

export default function Greeting({ role, name, time, onShown }: GreetingProps) {
  const staff = role !== "student";
  const title = staff ? "Chúc mừng năm mới, thầy cô!" : name ? `Chúc mừng năm mới, ${name}!` : "Chúc mừng năm mới!";
  return (
    <ThPopup evening={time === "evening"} onShown={onShown} staff={staff}>
      {({ titleId, close }) => (
        <>
          <h2 id={titleId}>{title}</h2>
          <p>{staff ? "Chúc thầy cô nhiều sức khỏe, mọi việc xuôi chèo mát mái." : "Chúc em một năm xuôi chèo mát mái, học đâu nhớ đó."}</p>
          {close}
        </>
      )}
    </ThPopup>
  );
}
