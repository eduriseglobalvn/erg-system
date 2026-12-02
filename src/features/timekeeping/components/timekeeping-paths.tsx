import { createContext, useContext } from "react";

import { teacherPath } from "@/platform/workspaces/workspace-paths";

/** Turns a workspace-relative path such as `/timekeeping/requests` into the URL of the workspace hosting the screens. */
export type TimekeepingPath = (pathname: string) => string;

const TimekeepingPathContext = createContext<TimekeepingPath>(teacherPath);

/** Another workspace (AMS) mounts the same screens by wrapping them in this provider. */
export const TimekeepingPathProvider = TimekeepingPathContext.Provider;
export const useTimekeepingPath = () => useContext(TimekeepingPathContext);
