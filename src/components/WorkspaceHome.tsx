import { lazy, Suspense, useState } from "react";
import { Navigate } from "@tanstack/react-router";
import WorkspaceLayout from "@/components/layout/WorkspaceLayout";
import { useAuth } from "@/contexts/auth";

const AgendaPage = lazy(() => import("@/views/AgendaPage"));
const DashboardPage = lazy(() => import("@/views/DashboardPage"));
const DJManagementPage = lazy(() => import("@/views/DJManagementPage"));
const ProjectsPage = lazy(() => import("@/views/ProjectsPage"));
const ProducersPage = lazy(() => import("@/views/ProducersPage"));
const SettingsPage = lazy(() => import("@/views/SettingsPage"));

const loading = (text: string) => (
  <main className="min-h-screen bg-[#0b0f12] p-8 text-white">{text}</main>
);

function WorkspaceHome() {
  const [activeNav, setActiveNav] = useState(
    () => new URLSearchParams(window.location.search).get("nav") || "Visão geral",
  );
  const [selectedDjId, setSelectedDjId] = useState<string | null>(null);
  const page =
    activeNav === "Configurações" ? (
      <SettingsPage />
    ) : activeNav === "Agenda" ? (
      <AgendaPage />
    ) : activeNav === "Projetos" ? (
      <ProjectsPage />
    ) : activeNav === "Artistas" ? (
      <Navigate to="/admin/artistas" />
    ) : activeNav === "Produtores" ? (
      <ProducersPage />
    ) : activeNav === "DJs" ? (
      <DJManagementPage initialDjId={selectedDjId} />
    ) : (
      <DashboardPage
        onNavigate={setActiveNav}
        onOpenDj={(djId) => {
          setSelectedDjId(djId);
          setActiveNav("DJs");
        }}
      />
    );
  return (
    <Suspense fallback={loading("Carregando espaço de trabalho...")}>
      <WorkspaceLayout activeNav={activeNav} onNavigate={setActiveNav}>
        {page}
      </WorkspaceLayout>
    </Suspense>
  );
}

export default function ProtectedWorkspace() {
  const { user, isLoading } = useAuth();
  if (isLoading) return loading("Carregando sessão...");
  if (!user) return <Navigate to="/login" replace />;
  return <WorkspaceHome />;
}
