import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { Users, CalendarDays, Wallet, FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";
import { useBranch, useBranchId } from "@/lib/branch";

export const Route = createFileRoute("/_app/")({
  component: Dashboard,
});

function StatCard({ icon: Icon, label, value, tint }: any) {
  return (
    <Card className="glass-card border-0 overflow-hidden relative">
      <div className="absolute inset-0 opacity-10" style={{ background: tint }} />
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
        <div className="h-10 w-10 rounded-xl flex items-center justify-center text-primary-foreground" style={{ background: "var(--gradient-primary)" }}>
          <Icon className="h-5 w-5" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold">{value}</div>
      </CardContent>
    </Card>
  );
}

function Dashboard() {
  const today = format(new Date(), "yyyy-MM-dd");
  const month = format(new Date(), "yyyy-MM");
  const branchId = useBranchId();
  const { branch } = useBranch();

  const { data: stats } = useQuery({
    queryKey: ["dashboard", branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const [pat, app, rx, pay] = await Promise.all([
        supabase.from("patients").select("id", { count: "exact", head: true }).eq("branch_id", branchId!),
        supabase.from("appointments").select("id", { count: "exact", head: true }).eq("branch_id", branchId!).eq("appointment_date", today),
        supabase.from("prescriptions").select("remaining_amount").eq("branch_id", branchId!),
        supabase.from("payments").select("amount, created_at").eq("branch_id", branchId!).gte("created_at", `${month}-01`),
      ]);
      const revenue = (pay.data ?? []).reduce((s, p: any) => s + Number(p.amount), 0);
      const pending = (rx.data ?? []).reduce((s, p: any) => s + Number(p.remaining_amount), 0);
      return {
        patients: pat.count ?? 0,
        todayAppts: app.count ?? 0,
        revenue,
        pending,
      };
    },
  });

  const { data: recentAppts } = useQuery({
    queryKey: ["recent-appts", branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const { data } = await supabase
        .from("appointments")
        .select("id, appointment_date, appointment_time, status, patients(full_name), services(name)")
        .eq("branch_id", branchId!)
        .order("appointment_date", { ascending: false })
        .limit(6);
      return data ?? [];
    },
  });

  return (
    <AppLayout title="لوحة التحكم">
      <div className="space-y-6">
        <div className="rounded-2xl p-6 text-white relative overflow-hidden" style={{ background: "var(--gradient-hero)" }}>
          <div className="text-xs opacity-80 mb-1">{branch?.name}</div>
          <h2 className="text-2xl md:text-3xl font-bold">أهلاً بك في نظام الفخراني للأسنان</h2>
          <p className="opacity-90 mt-1 text-sm">نظرة عامة سريعة على نشاط الفرع اليوم</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Users} label="إجمالي المرضى" value={stats?.patients ?? "—"} />
          <StatCard icon={CalendarDays} label="مواعيد اليوم" value={stats?.todayAppts ?? "—"} />
          <StatCard icon={Wallet} label="إيرادات الشهر" value={`${(stats?.revenue ?? 0).toLocaleString()} ج.م`} />
          <StatCard icon={FileText} label="مستحقات معلقة" value={`${(stats?.pending ?? 0).toLocaleString()} ج.م`} />
        </div>

        <Card className="glass-card border-0">
          <CardHeader><CardTitle>أحدث المواعيد</CardTitle></CardHeader>
          <CardContent>
            <div className="divide-y">
              {(recentAppts ?? []).map((a: any) => (
                <div key={a.id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="font-medium">{a.patients?.full_name ?? "—"}</div>
                    <div className="text-xs text-muted-foreground">{a.services?.name ?? "خدمة"}</div>
                  </div>
                  <div className="text-sm text-muted-foreground">{a.appointment_date} • {a.appointment_time?.slice(0, 5)}</div>
                </div>
              ))}
              {!recentAppts?.length && <p className="text-sm text-muted-foreground py-6 text-center">لا توجد مواعيد بعد</p>}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
