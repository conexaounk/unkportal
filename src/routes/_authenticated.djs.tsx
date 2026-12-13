import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/djs")({
  ssr: false,
  component: Outlet,
});
