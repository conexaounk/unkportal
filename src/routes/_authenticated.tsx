import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import WorkspaceLayout from "@/components/layout/WorkspaceLayout";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/login" });
  },
  component: function AuthenticatedLayout() {
    return (
      <WorkspaceLayout>
        <Outlet />
      </WorkspaceLayout>
    );
  },
});
