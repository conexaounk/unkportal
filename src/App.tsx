import { lazy, Suspense, useState } from "react";
import { Navigate, Route, Routes, useParams } from "react-router-dom";
import "./App.css";
import PublicPresskitPage from "./pages/PublicPresskitPage";
import WorkspaceLayout from "./components/layout/WorkspaceLayout";
import { useAuth } from "./contexts/AuthContext";

const AgendaPage = lazy(() => import("./pages/AgendaPage"));
const ArtistsPage = lazy(() => import("./pages/ArtistsPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const DJManagementPage = lazy(() => import("./pages/DJManagementPage"));
const ProjectsPage = lazy(() => import("./pages/ProjectsPage"));
const ProducersPage = lazy(() => import("./pages/ProducersPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const Login = lazy(() => import("./pages/Login"));
// Questionário público do artista: o artista não está logado, então esta rota
// precisa ficar fora do ProtectedWorkspace.
const ArtisticIntakePage = lazy(() => import("./pages/ArtisticIntakePage"));

function WorkspaceHome() {
  const [activeNav, setActiveNav] = useState("Visão geral");

  const page = activeNav === "Configurações"
    ? <SettingsPage />
    : activeNav === "Agenda"
      ? <AgendaPage />
      : activeNav === "Projetos"
      ? <ProjectsPage />
      : activeNav === "Artistas"
      ? <ArtistsPage />
      : activeNav === "Produtores"
      ? <ProducersPage />
      : activeNav === "DJs"
        ? <DJManagementPage />
        : <DashboardPage onNavigate={setActiveNav} />;

  return <Suspense fallback={<main className="min-h-screen bg-[#0b0f12] p-8 text-white">Carregando espaço de trabalho...</main>}>
    <WorkspaceLayout
      activeNav={activeNav}
      onNavigate={setActiveNav}
    >
      {page}
    </WorkspaceLayout>
  </Suspense>;
}

function ProtectedWorkspace() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <main className="min-h-screen bg-[#0b0f12] p-8 text-white">Carregando sessão...</main>;
  }

  if (!user) return <Navigate to="/login" replace />;
  return <WorkspaceHome />;
}

function PublicPresskitRoute() {
  const { token = "" } = useParams();
  return <PublicPresskitPage token={token} />;
}

export default function App() {
  return <Routes>
    <Route path="/login" element={<Suspense fallback={<main className="min-h-screen bg-[#0b0f12] p-8 text-white">Carregando login...</main>}><Login /></Suspense>} />
    <Route path="/presskit/:token" element={<PublicPresskitRoute />} />
    <Route path="/direcao/convite/:token" element={<Suspense fallback={<main className="min-h-screen bg-[#0b0f12] p-8 text-white">Preparando seu espaço...</main>}><ArtisticIntakePage /></Suspense>} />
    <Route path="*" element={<ProtectedWorkspace />} />
  </Routes>;
}
