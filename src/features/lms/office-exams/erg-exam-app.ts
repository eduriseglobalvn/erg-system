/**
 * The Windows installer of ERG Exam. Always the same address: a new version replaces the file of the `erg-exam` release.
 * `VITE_ERG_EXAM_DOWNLOAD_URL` points a build somewhere else.
 */
export const ERG_EXAM_DOWNLOAD_URL =
  (import.meta.env.VITE_ERG_EXAM_DOWNLOAD_URL as string | undefined) || "https://github.com/eduriseglobalvn/erg-system/releases/download/erg-exam/ERG-Exam.msi";
