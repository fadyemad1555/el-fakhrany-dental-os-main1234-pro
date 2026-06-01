import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Plus, FlaskConical, Trash2 } from "lucide-react";
import { useBranchId } from "@/lib/branch";

export const Route = createFileRoute("/_app/lab")({ component: Page });

const STATUSES = [
  { v: "pending", label: "قيد الإرسال", color: "bg-yellow-500" },
  { v: "in_progress", label: "بالمعمل", color: "bg-blue-500" },
  { v: "ready", label: "جاهزة للاستلام", color: "bg-green-500" },
  { v: "delivered", label: "تم التسليم للمريض", color: "bg-emerald-700" },
];

function Page() {
  const qc = useQueryClient();
  const branchId = useBranchId();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>({
    patient_id: "", lab_name: "", work_type: "", tooth_number: "", shade: "",
    sent_date: new Date().toISOString().slice(0, 10), due_date: "", cost: 0, notes: "",
  });

  const { data: orders } = useQuery({
    queryKey: ["lab-orders", branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const { data, error } = await supabase.from("lab_orders").select("*, patients(full_name, phone)").eq("branch_id", branchId!).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: patients } = useQuery({
    queryKey: ["patients-list", branchId],
    enabled: !!branchId,
    queryFn: async () => (await supabase.from("patients").select("id, full_name").eq("branch_id", branchId!)).data ?? [],
  });

  const create = useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const payload = { ...form, cost: Number(form.cost) || 0, due_date: form.due_date || null, created_by: user?.id, branch_id: branchId };
      const { error } = await supabase.from("lab_orders").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("تم تسجيل الطلب");
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["lab-orders"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: any) => {
      const { error } = await supabase.from("lab_orders").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["lab-orders"] }),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("lab_orders").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("تم الحذف"); qc.invalidateQueries({ queryKey: ["lab-orders"] }); },
  });

  return (
    <AppLayout title="معامل الأسنان">
      <div className="flex justify-end mb-4">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 ml-1" /> طلب معمل جديد</Button></DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-auto">
            <DialogHeader><DialogTitle>طلب معمل أسنان</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label>المريض *</Label>
                <Select value={form.patient_id} onValueChange={(v) => setForm({ ...form, patient_id: v })}>
                  <SelectTrigger><SelectValue placeholder="اختر مريض" /></SelectTrigger>
                  <SelectContent>{patients?.map((p: any) => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>اسم المعمل *</Label><Input value={form.lab_name} onChange={(e) => setForm({ ...form, lab_name: e.target.value })} /></div>
              <div><Label>نوع العمل *</Label><Input value={form.work_type} onChange={(e) => setForm({ ...form, work_type: e.target.value })} placeholder="تركيبة زيركون / طقم..." /></div>
              <div><Label>رقم الضرس</Label><Input value={form.tooth_number} onChange={(e) => setForm({ ...form, tooth_number: e.target.value })} /></div>
              <div><Label>اللون / Shade</Label><Input value={form.shade} onChange={(e) => setForm({ ...form, shade: e.target.value })} placeholder="A1, A2..." /></div>
              <div><Label>تاريخ الإرسال</Label><Input type="date" value={form.sent_date} onChange={(e) => setForm({ ...form, sent_date: e.target.value })} /></div>
              <div><Label>التسليم المتوقع</Label><Input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></div>
              <div className="col-span-2"><Label>التكلفة (ج.م)</Label><Input type="number" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} /></div>
              <div className="col-span-2"><Label>ملاحظات</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <Button onClick={() => create.mutate()} disabled={!form.patient_id || !form.lab_name || !form.work_type || create.isPending} className="w-full mt-3">حفظ</Button>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-3">
        {orders?.map((o: any) => {
          const status = STATUSES.find((s) => s.v === o.status) ?? STATUSES[0];
          return (
            <Card key={o.id} className="glass-card border-0 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 flex-1">
                  <div className={`h-12 w-12 rounded-xl flex items-center justify-center text-white ${status.color}`}>
                    <FlaskConical className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold">{o.patients?.full_name} — {o.work_type}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      المعمل: {o.lab_name} {o.tooth_number && `• ضرس #${o.tooth_number}`} {o.shade && `• ${o.shade}`}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      أُرسل: {new Date(o.sent_date).toLocaleDateString("ar-EG")}
                      {o.due_date && ` • تسليم: ${new Date(o.due_date).toLocaleDateString("ar-EG")}`}
                      {Number(o.cost) > 0 && ` • ${Number(o.cost).toLocaleString()} ج.م`}
                    </div>
                    {o.notes && <p className="text-xs text-muted-foreground mt-1">{o.notes}</p>}
                  </div>
                </div>
                <div className="flex flex-col gap-2 items-end">
                  <Select value={o.status} onValueChange={(v) => updateStatus.mutate({ id: o.id, status: v })}>
                    <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                    <SelectContent>{STATUSES.map((s) => <SelectItem key={s.v} value={s.v}>{s.label}</SelectItem>)}</SelectContent>
                  </Select>
                  <div className="flex items-center gap-1">
                    <Badge className={status.color + " text-white"}>{status.label}</Badge>
                    <Button size="icon" variant="ghost" onClick={() => { if (confirm("حذف الطلب؟")) del.mutate(o.id); }}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
        {!orders?.length && <p className="text-sm text-muted-foreground text-center py-12">لا توجد طلبات معمل</p>}
      </div>
    </AppLayout>
  );
}
