import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";

import { useI18n } from "@/platform/i18n";

export function ResultTabs({
  activeTab,
  onChange,
}: {
  activeTab: "passed" | "failed";
  onChange: (tab: "passed" | "failed") => void;
}) {
  const { t } = useI18n();

  return (
    <div className="classic-editor__result-tabs">
      <button
        type="button"
        onClick={() => onChange("passed")}
        className={`classic-editor__result-tab${activeTab === "passed" ? " is-active" : ""}`}
      >
        <span className="classic-editor__result-tab-icon is-pass"><CheckIcon sx={{ fontSize: "1em" }} /></span>
        <span>{t("quiz.passed")}</span>
      </button>
      <button
        type="button"
        onClick={() => onChange("failed")}
        className={`classic-editor__result-tab${activeTab === "failed" ? " is-active" : ""}`}
      >
        <span className="classic-editor__result-tab-icon is-fail"><CloseIcon sx={{ fontSize: "1em" }} /></span>
        <span>{t("quiz.failed")}</span>
      </button>
    </div>
  );
}
