import { ExerciseBankView } from "@/features/lms/components/exercise-bank/exercise-bank-view";
import { QuickAssignDialog } from "@/features/lms/components/exercise-bank/quick-assign-dialog";
import { useExerciseBankController } from "@/features/lms/components/exercise-bank/use-exercise-bank-controller";
import { PortablePackageCatalogDialog } from "@/features/portable-package-export/components/portable-package-catalog-dialog";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";
import { evaluatePermission } from "@/platform/auth/permissions/permission-evaluator";

type ExerciseBankPageProps = {
  currentClassId?: string;
  onAssign: (exerciseTitle: string) => void;
};

export function ExerciseBankPage({ currentClassId, onAssign }: ExerciseBankPageProps) {
  const controller = useExerciseBankController();
  const auth = useAuthSession("lms");
  const canExportPortable = evaluatePermission({
    permission: "lms.quiz.read",
    grantedPermissions: auth.session?.permissions,
    deniedPermissions: auth.session?.deniedPermissions,
  });
  const openPortableCatalog = canExportPortable ? () => controller.setPortableCatalogOpen(true) : undefined;

  return (
    <>
      <ExerciseBankView controller={controller} onAssign={controller.setQuickAssignTitle} onOpenPortable={openPortableCatalog} />
      {controller.quickAssignExercise ? (
        <QuickAssignDialog
          currentClassId={currentClassId}
          exercise={controller.quickAssignExercise}
          onClose={() => controller.setQuickAssignTitle("")}
          onDone={(title) => {
            controller.setQuickAssignTitle("");
            onAssign(title);
          }}
        />
      ) : null}
      {controller.portableCatalogOpen ? (
        <PortablePackageCatalogDialog onClose={() => controller.setPortableCatalogOpen(false)} portal="lms" />
      ) : null}
    </>
  );
}
