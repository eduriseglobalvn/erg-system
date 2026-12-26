import { createBrowserHistory, createMemoryHistory, createRootRoute, createRoute, createRouter, redirect } from "@tanstack/react-router";
import { expect, it } from "vitest";

import { activePreview, setSeasonPreview } from "@/domain/seasonal/season-preview";
import { startSeasonPreview } from "@/domain/seasonal/season-preview-url";
import { rootRoute } from "@/routes/portals/route-shared";

function appLike(initial: string, history = createMemoryHistory({ initialEntries: [initial] })) {
  const root = createRootRoute({ search: rootRoute.options.search });
  const page = (path: string, options: object = {}) => createRoute({ getParentRoute: () => root, path, ...options });
  return createRouter({
    history,
    routeTree: root.addChildren([
      page("/admin"),
      page("/login"),
      // Keeps only its own key, like the onboarding route.
      page("/strict", { validateSearch: (search: Record<string, unknown>) => ({ tab: typeof search.tab === "string" ? search.tab : "a" }) }),
      page("/old", { beforeLoad: () => { throw redirect({ href: "/admin?tab=c" }); } }),
    ]),
  });
}

it("keeps the preview params through every kind of in-app navigation", async () => {
  const router = appLike("/admin?event=tet&preview=countdown&day=1&time=day&other=1");
  await router.load();
  const kept = "event=tet&preview=countdown&day=1&time=day";
  const go = async (options: object) => {
    await router.navigate(options as never);
    return router.state.location.href;
  };
  expect(await go({ to: "/strict" })).toBe(`/strict?tab=a&${kept}`);
  expect(await go({ href: "/admin?tab=b" })).toBe(`/admin?tab=b&${kept}`);
  expect(await go({ to: "/login", search: { redirect: "/admin" } })).toBe(`/login?redirect=%2Fadmin&${kept}`);
  expect(await go({ to: "/old" })).toBe(`/admin?tab=c&${kept}`);
  // What <Link> renders.
  expect(router.buildLocation({ to: "/strict" } as never).href).toBe(`/strict?${kept}`);
});

it("leaves all four values unchanged from a signed-out /login link through sign-in", async () => {
  const router = appLike("/login?redirect=%2Fadmin&event=tet&preview=greeting&day=3&time=evening");
  await router.load();
  // The sign-in redirect, then a redirecting route.
  for (const options of [{ href: "/admin", replace: true }, { to: "/old" }, { to: "/login" }]) {
    await router.navigate(options as never);
    expect(router.state.location.search).toMatchObject({ event: "tet", preview: "greeting", day: 3, time: "evening" });
  }
});

it("adds nothing when the address has none", async () => {
  const router = appLike("/admin");
  await router.load();
  await router.navigate({ href: "/old" } as never);
  expect(router.state.location.href).toBe("/admin?tab=c");
});

it("retains a time the picker wrote into the address without a navigation", async () => {
  window.history.replaceState(null, "", "/admin?event=tet&time=day");
  const history = createBrowserHistory();
  const router = appLike("", history);
  const stop = history.subscribe(() => void router.load());
  await router.load();
  startSeasonPreview(() => true);
  for (const [look, kept] of [["evening", "event=tet&time=evening"], ["auto", "event=tet"]] as const) {
    activePreview!.setTime(look);
    await router.navigate({ to: "/login" } as never);
    expect(window.location.pathname + window.location.search).toBe(`/login?${kept}`);
  }
  stop();
  history.destroy();
});

it("keeps the last pick when Back restores an address with the old one", async () => {
  window.history.replaceState(null, "", "/admin?event=tet&time=day");
  setSeasonPreview(null, (url) => url);
  // Before the router, as at page load.
  startSeasonPreview(() => true);
  const history = createBrowserHistory();
  const router = appLike("", history);
  const stop = history.subscribe(() => void router.load());
  await router.load();
  await router.navigate({ to: "/login" } as never);
  activePreview!.setTime("evening");
  const back = new Promise((done) => window.addEventListener("popstate", done, { once: true }));
  history.back();
  await back;
  expect(window.location.pathname + window.location.search).toBe("/admin?event=tet&time=evening");
  expect(router.history.location.search).toBe("?event=tet&time=evening");
  expect(window.history.state).toMatchObject({ __TSR_index: 0 });
  expect(activePreview!.time).toBe("evening");
  stop();
  history.destroy();
});
