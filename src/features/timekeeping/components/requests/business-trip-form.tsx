import type { RequestView } from "../../api/timekeeping-types";
import { RangeRequestForm } from "./range-request-form";

/** Công tác. */
export function BusinessTripForm({ date, initial }: { date?: string; initial?: RequestView }) {
  return <RangeRequestForm date={date} initial={initial} type="BUSINESS" />;
}
