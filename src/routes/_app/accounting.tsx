import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Wallet, TrendingUp, AlertCircle } from "lucide-react";
import { useBranchId } from "@/lib/branch";

export const Route = createFileRoute("/_app/accounting")({ component: Page });

function Page() {
  const branchId = useBranchId();
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(today);

  const { data: payments } = useQuery({
    queryKey: ["accounting-payments", branchId, from, to],
    enabled: !!branchId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payments")
        .select("*, patients(full_name)")
        .eq("branch_id", branchId!)
        .gte("created_at", from)
        .lte("created_at", `${to}T23:59:59`)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: rx } = useQuery({
    queryKey: ["accounting-rx", branchId, from, to],
    enabled: !!branchId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prescriptions")
        .select("total_amount, paid_amount, remaining_amount, created_at")
        .eq("branch_id", branchId!)
        .gte("created_at", from)
        .lte("created_at", `${to}T23:59:59`);
      if (error) throw error;
      return data;
    },
  });

  const stats = useMemo(() => {
    const totalPaid = (payments ?? []).reduce((s, p: any) => s + Number(p.amount || 0), 0);
    const totalBilled = (rx ?? []).reduce((s, r: any) => s + Number(r.total_amount || 0), 0);
    const totalDue = (rx ?? []).reduce((s, r: any) => s + Number(r.remaining_amount || 0), 0);
    return { totalPaid, totalBilled, totalDue };
  }, [payments, rx]);

  return (
    <AppLayout title="كشف الحساب العام">
      <div className="flex gap-3 mb-4 items-end flex-wrap">
        <div><Label>من</Label><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><Label>إلى</Label><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
      </div>

      <div className="grid gap-4 md:grid-cols-3 mb-6">
        <Card className="glass-card border-0 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">إجمالي الفواتير</p>
              <p className="text-2xl font-bold mt-1">{stats.totalBilled.toLocaleString()} ج.م</p>
            </div>
            <div className="h-12 w-12 rounded-xl flex items-center justify-center text-primary-foreground" style={{ background: "var(--gradient-primary)" }}>
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
        </Card>
        <Card className="glass-card border-0 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">إجمالي المحصل</p>
              <p className="text-2xl font-bold mt-1 text-green-600">{stats.totalPaid.toLocaleString()} ج.م</p>
            </div>
            <div className="h-12 w-12 rounded-xl flex items-center justify-center text-white bg-green-600">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
        </Card>
        <Card className="glass-card border-0 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">إجمالي المتبقي</p>
              <p className="text-2xl font-bold mt-1 text-destructive">{stats.totalDue.toLocaleString()} ج.م</p>
            </div>
            <div className="h-12 w-12 rounded-xl flex items-center justify-center text-white bg-destructive">
              <AlertCircle className="h-5 w-5" />
            </div>
          </div>
        </Card>
      </div>

      <Card className="glass-card border-0 p-4">
        <h3 className="font-bold mb-3">سجل المدفوعات</h3>
        <div className="overflow-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>التاريخ</TableHead>
                <TableHead>المريض</TableHead>
                <TableHead>المبلغ</TableHead>
                <TableHead>طريقة الدفع</TableHead>
                <TableHead>ملاحظات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments?.map((p: any) => (
                <TableRow key={p.id}>
                  <TableCell className="text-xs">{new Date(p.created_at).toLocaleString("ar-EG")}</TableCell>
                  <TableCell>{p.patients?.full_name ?? "—"}</TableCell>
                  <TableCell className="font-bold">{Number(p.amount).toLocaleString()} ج.م</TableCell>
                  <TableCell className="text-xs">{p.method}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{p.notes ?? "—"}</TableCell>
                </TableRow>
              ))}
              {!payments?.length && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">لا توجد مدفوعات</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </Card>
    </AppLayout>
  );
}
