import { getMyAccess } from "@/platform/auth/access/my-access";

/** What the signed-in person may do in the console. Only hides buttons: the API checks every call again. */
export function getIamAbilities() {
  const { can } = getMyAccess();
  return {
    /** Create, edit, delete roles and groups. */
    manage: can("rbac.role.manage"),
    /** Grant, extend and revoke access. */
    assign: can("rbac.role.assign"),
    readAudit: can("audit.read"),
    /** Holder of "*": the only one who may knowingly give an outside account a role that writes. */
    everything: can("*"),
  };
}
