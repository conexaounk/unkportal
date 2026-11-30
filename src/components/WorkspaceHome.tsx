import type { ReactNode } from "react";
import { Navigate } from "@tanstack/react-router";
import WorkspaceLayout from "@/components/layout/WorkspaceLayout";
import { useAuth } from "@/contexts/auth";
import DashboardPage from "@/views/DashboardPage";
import { useWorkspaceNavigation } from "@/lib/workspace-navigation";

const loading = (text: string) => (
  <main className="min-h-screen bg-[#0b0f12] p-8 text-white">{text}</main>
);

export function WorkspacePage({ activeNav, children }: { activeNav: string; children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const { navigateToPage } = useWorkspaceNavigation();

  if (isLoading) return loading("Carregando sessão...");
  if (!user) return <Navigate to="/login" replace />;

  return (
    <WorkspaceLayout activeNav={activeNav} onNavigate={navigateToPage}>
      {children}
    </WorkspaceLayout>
  );
}

export function WorkspaceDashboard() {
  const { navigateToPage, openDj } = useWorkspaceNavigation();
  return <DashboardPage onNavigate={navigateToPage} onOpenDj={openDj} />;
}

export default function ProtectedWorkspace() {
  return (
    <WorkspacePage activeNav="Visão geral">
      <WorkspaceDashboard />
    </WorkspacePage>
  );
}
