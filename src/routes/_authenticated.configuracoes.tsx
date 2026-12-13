import { createFileRoute } from "@tanstack/react-router";
import SettingsPage from "@/views/SettingsPage";

export const Route = createFileRoute("/_authenticated/configuracoes")({
  ssr: false,
  component: SettingsPage,
});
