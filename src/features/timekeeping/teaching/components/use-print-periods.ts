import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { timekeepingTeachingApi, type TeachingPeriodPage, type TeachingPeriodRow, type TeachingPeriodsParams } from "../../api/timekeeping-teaching-api";

const PARALLEL = 4;

/**
 * «In» of the detail tab: the server pages the table, so paper needs every page first.
 * `data` holds all rows while the print dialog is open. A new `view` (filters, tab) or leaving the page drops the job.
 */
export function usePrintPeriods(filters: TeachingPeriodsParams, shown: TeachingPeriodPage | undefined, view: string) {
  const [data, setData] = useState<TeachingPeriodPage>();
  const [loading, setLoading] = useState(false);
  const running = useRef<AbortController>(undefined);

  useEffect(() => () => {
    running.current?.abort();
    running.current = undefined;
    setLoading(false);
    setData(undefined);
  }, [view]);

  // Printing from an effect: every row is in the DOM by now.
  useEffect(() => {
    if (!data) return;
    const done = () => setData(undefined);
    window.addEventListener("afterprint", done);
    window.print();
    return () => window.removeEventListener("afterprint", done);
  }, [data]);

  async function print() {
    const total = shown?.total ?? 0;
    const size = shown?.size ?? 100;
    if (!shown || total <= size) return window.print();
    if (running.current) return;
    const job = (running.current = new AbortController());
    setLoading(true);
    try {
      const at = shown.page ?? 0;
      const pages: (readonly TeachingPeriodRow[])[] = [];
      pages[at] = shown.rows ?? [];
      const left = Array.from({ length: Math.ceil(total / size) }, (_, i) => i).filter((i) => i !== at);
      await Promise.all(Array.from({ length: PARALLEL }, async () => {
        for (let page = left.shift(); page !== undefined && !job.signal.aborted; page = left.shift()) {
          const got = await timekeepingTeachingApi.adminPeriods({ ...filters, page }, job.signal);
          if (got.total !== total) throw new Error("total changed");
          pages[page] = got.rows ?? [];
        }
      }));
      if (job.signal.aborted) return;
      const rows = pages.flat();
      if (rows.length !== total) throw new Error("rows missing");
      setData({ ...shown, rows, page: 0, size: total });
    } catch {
      if (!job.signal.aborted) toast.error("Không tải đủ dữ liệu để in. Vui lòng bấm In lại.");
      job.abort();
    } finally {
      if (running.current === job) {
        running.current = undefined;
        setLoading(false);
      }
    }
  }

  return { data, loading, print };
}
