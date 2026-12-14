import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, rootRouteId } from "@tanstack/react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { routeTree } from "@/routeTree.gen";

const mocks = vi.hoisted(() => ({ getSession: vi.fn() }));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getSession: mocks.getSession } },
}));

function createTestRouter(initialEntry = "/") {
  return createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
    history: createMemoryHistory({ initialEntries: [initialEntry] }),
  });
}

describe("App routing", () => {
  beforeEach(() => {
    mocks.getSession.mockResolvedValue({ data: { session: null }, error: null });
  });

  it("matches a page for / instead of falling back to not found", () => {
    const router = createTestRouter();

    expect(router.matchRoutes("/").at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches the login route", () => {
    const router = createTestRouter();

    expect(router.matchRoutes("/login").at(-1)?.routeId).toBe("/login");
  });

  it.each([
    ["/agenda", "/_authenticated/agenda"],
    ["/djs", "/_authenticated/djs/"],
    ["/djs/dj-id", "/_authenticated/djs/$djId"],
    ["/admin/artistas", "/_authenticated/admin/artistas/"],
    ["/admin/artistas/intake-id", "/_authenticated/admin/artistas/$intakeId/"],
    ["/projetos", "/_authenticated/projetos"],
    ["/produtores", "/_authenticated/produtores"],
    ["/configuracoes", "/_authenticated/configuracoes"],
    ["/financeiro", "/_authenticated/financeiro"],
    ["/marketing", "/_authenticated/marketing"],
  ])("matches the authenticated route %s", (path, routeId) => {
    const router = createTestRouter();

    expect(router.matchRoutes(path).some((match) => match.routeId === routeId)).toBe(true);
  });

  it("routes unknown URLs to the root not-found boundary", async () => {
    const router = createTestRouter("/rota-inexistente");

    await router.load();
    expect(router.state.location.pathname).toBe("/rota-inexistente");
    expect(router.matchRoutes("/rota-inexistente").at(-1)?.routeId).toBe(rootRouteId);
    expect(router.state.matches.at(-1)).toMatchObject({ _notFound: true });
    expect(mocks.getSession).not.toHaveBeenCalled();
  });

  it("redirects protected routes to login without a session", async () => {
    const router = createTestRouter("/agenda");

    await router.load();

    expect(router.state.location.pathname).toBe("/login");
    expect(mocks.getSession).toHaveBeenCalledOnce();
  });
});
