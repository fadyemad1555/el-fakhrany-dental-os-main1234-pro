import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Plus, CalendarDays } from "lucide-react";
import { useBranchId } from "@/lib/branch";

export const Route = createFileRoute("/_app/appointments")({ component: Page });

const statusLabels: any = { pending: "قيد الانتظار", confirmed: "مؤكد", completed: "مكتمل", cancelled: "ملغي" };
const statusColors: any = { pending: "secondary", confirmed: "default", completed: "outline", cancelled: "destructive" };

function Page() {
  const qc = useQueryClient();
  const branchId = useBranchId();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>({ patient_id: "", service_id: "", appointment_date: "", appointment_time: "", status: "pending", notes: "" });

  const { data: appts } = useQuery({
    queryKey: ["appointments", branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("*, patients(full_name, phone), services(name, price)")
        .eq("branch_id", branchId!)
        .order("appointment_date", { ascending: false }).order("appointment_time", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: patients } = useQuery({ queryKey: ["patients-list", branchId], enabled: !!branchId, queryFn: async () => (await supabase.from("patients").select("id, full_name").eq("branch_id", branchId!)).data ?? [] });
  const { data: services } = useQuery({ queryKey: ["services-list"], queryFn: async () => (await supabase.from("services").select("id, name")).data ?? [] });

  const create = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("appointments").insert({ ...form, branch_id: branchId });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("تم حجز الموعد");
      setOpen(false);
      setForm({ patient_id: "", service_id: "", appointment_date: "", appointment_time: "", status: "pending", notes: "" });
      qc.invalidateQueries({ queryKey: ["appointments"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: any) => {
      const { error } = await supabase.from("appointments").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["appointments"] }),
  });

  return (
    <AppLayout title="المواعيد">
      <div className="flex justify-end mb-4">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 ml-1" /> موعد جديد</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>حجز موعد</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>المريض</Label>
                <Select value={form.patient_id} onValueChange={(v) => setForm({ ...form, patient_id: v })}>
                  <SelectTrigger><SelectValue placeholder="اختر مريض" /></SelectTrigger>
                  <SelectContent>{patients?.map((p: any) => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>الخدمة</Label>
                <Select value={form.service_id} onValueChange={(v) => setForm({ ...form, service_id: v })}>
                  <SelectTrigger><SelectValue placeholder="اختر خدمة" /></SelectTrigger>
                  <SelectContent>{services?.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>التاريخ</Label><Input type="date" value={form.appointment_date} onChange={(e) => setForm({ ...form, appointment_date: e.target.value })} /></div>
                <div><Label>الوقت</Label><Input type="time" value={form.appointment_time} onChange={(e) => setForm({ ...form, appointment_time: e.target.value })} /></div>
              </div>
              <div><Label>ملاحظات</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
              <Button onClick={() => create.mutate()} disabled={!form.patient_id || !form.appointment_date || !form.appointment_time} className="w-full">حفظ</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-3">
        {appts?.map((a: any) => (
          <Card key={a.id} className="glass-card border-0 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl flex items-center justify-center text-primary-foreground" style={{ background: "var(--gradient-primary)" }}>
                <CalendarDays className="h-5 w-5" />
              </div>
              <div>
                <div className="font-semibold">{a.patients?.full_name}</div>
                <div className="text-xs text-muted-foreground">{a.services?.name} • {a.appointment_date} • {a.appointment_time?.slice(0,5)}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={statusColors[a.status]}>{statusLabels[a.status]}</Badge>
              <Select value={a.status} onValueChange={(v) => updateStatus.mutate({ id: a.id, status: v })}>
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(statusLabels).map(([k, v]: any) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </Card>
        ))}
        {!appts?.length && <p className="text-sm text-muted-foreground text-center py-12">لا توجد مواعيد</p>}
      </div>
    </AppLayout>
  );
}
