import { useState } from "react";
import { toast } from "sonner";
import { getSchoolStudentAccounts } from "@/features/lcms/school-management/api/school-management-api";
import { downloadCredentialsWorkbook } from "@/features/lcms/school-management/utils/student-account-credentials";

/** Downloads the school's student logins again, any time after the import (the import dialog only shows them once). */
export function useStudentAccountsDownload(schoolId: string | undefined) {
  const [exporting, setExporting] = useState(false);

  async function downloadAccounts() {
    if (!schoolId) return;
    setExporting(true);
    try {
      const rows = await getSchoolStudentAccounts(schoolId);
      if (rows.length) await downloadCredentialsWorkbook(rows);
      else toast.info("Trường chưa có học sinh nào có tài khoản.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không thể tải danh sách tài khoản");
    } finally {
      setExporting(false);
    }
  }

  return { downloadAccounts, exporting };
}
