import { createFileRoute, Outlet, redirect, useLocation, Navigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { BranchProvider, useBranch } from "@/lib/branch";

export const Route = createFileRoute("/_app")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/login" });
  },
  component: () => (
    <BranchProvider>
      <BranchGate />
    </BranchProvider>
  ),
});

function BranchGate() {
  const { branch, loading } = useBranch();
  const location = useLocation();
  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">جاري التحميل…</div>;
  }
  if (!branch && location.pathname !== "/branches") {
    return <Navigate to="/branches" />;
  }
  return <Outlet />;
}
