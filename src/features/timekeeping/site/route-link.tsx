import Link from "@mui/material/Link";
import { useNavigate } from "@tanstack/react-router";

export const schoolInformationPath = (detailPath: string, schoolId: string) => `${detailPath}?schoolId=${encodeURIComponent(schoolId)}&step=0`;

/** An internal link that goes through the router: a plain click does not reload the app. */
export function RouteLink({ children, href }: { children: string; href: string }) {
  const navigate = useNavigate();
  return <Link href={href} onClick={(event) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void navigate({ href });
  }} variant="body2">{children}</Link>;
}
