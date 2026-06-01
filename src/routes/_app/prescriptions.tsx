import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, FileText, Printer } from "lucide-react";
import logo from "@/assets/logo.jpeg";
import { useBranchId } from "@/lib/branch";

export const Route = createFileRoute("/_app/prescriptions")({ component: Page });

function Page() {
  const qc = useQueryClient();
  const branchId = useBranchId();
  const [open, setOpen] = useState(false);
  const [viewing, setViewing] = useState<any>(null);
  const [form, setForm] = useState<any>({
    patient_id: "", medicines: "", instructions: "", paid_amount: 0, service_ids: [] as string[],
  });

  const { data: list } = useQuery({
    queryKey: ["prescriptions", branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prescriptions")
        .select("*, patients(full_name, phone), prescription_services(price, services(name))")
        .eq("type", "services")
        .eq("branch_id", branchId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: patients } = useQuery({ queryKey: ["patients-list", branchId], enabled: !!branchId, queryFn: async () => (await supabase.from("patients").select("id, full_name").eq("branch_id", branchId!)).data ?? [] });
  const { data: services } = useQuery({ queryKey: ["services-list-full"], queryFn: async () => (await supabase.from("services").select("id, name, price")).data ?? [] });

  const total = useMemo(() => {
    return form.service_ids.reduce((s: number, id: string) => {
      const svc = services?.find((x: any) => x.id === id);
      return s + Number(svc?.price ?? 0);
    }, 0);
  }, [form.service_ids, services]);

  const create = useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: rx, error } = await supabase.from("prescriptions").insert({
        patient_id: form.patient_id,
        doctor_id: user?.id,
        medicines: form.medicines,
        instructions: form.instructions,
        total_amount: total,
        paid_amount: Number(form.paid_amount) || 0,
        branch_id: branchId,
      }).select().single();
      if (error) throw error;
      if (form.service_ids.length) {
        const rows = form.service_ids.map((sid: string) => ({
          prescription_id: rx.id, service_id: sid,
          price: Number(services?.find((s: any) => s.id === sid)?.price ?? 0),
        }));
        await supabase.from("prescription_services").insert(rows);
      }
      if (Number(form.paid_amount) > 0) {
        await supabase.from("payments").insert({
          prescription_id: rx.id, patient_id: form.patient_id,
          amount: Number(form.paid_amount), employee_id: user?.id, method: "cash",
          branch_id: branchId,
        });
      }
    },
    onSuccess: () => {
      toast.success("تم حفظ الوصفة");
      setOpen(false);
      setForm({ patient_id: "", medicines: "", instructions: "", paid_amount: 0, service_ids: [] });
      qc.invalidateQueries({ queryKey: ["prescriptions"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <AppLayout title="الوصفات">
      <div className="flex justify-end mb-4">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 ml-1" /> وصفة جديدة</Button></DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-auto">
            <DialogHeader><DialogTitle>إنشاء وصفة طبية</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>المريض</Label>
                <Select value={form.patient_id} onValueChange={(v) => setForm({ ...form, patient_id: v })}>
                  <SelectTrigger><SelectValue placeholder="اختر مريض" /></SelectTrigger>
                  <SelectContent>{patients?.map((p: any) => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}</SelectContent>
                </Select>
              </div>

              <div>
                <Label>الخدمات</Label>
                <div className="grid grid-cols-2 gap-2 mt-2 max-h-48 overflow-auto p-2 border rounded-md">
                  {services?.map((s: any) => (
                    <label key={s.id} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={form.service_ids.includes(s.id)}
                        onCheckedChange={(c) => {
                          setForm({ ...form, service_ids: c
                            ? [...form.service_ids, s.id]
                            : form.service_ids.filter((x: string) => x !== s.id) });
                        }}
                      />
                      <span>{s.name}</span>
                      <span className="text-xs text-muted-foreground">{Number(s.price).toLocaleString()} ج.م</span>
                    </label>
                  ))}
                </div>
              </div>

              <div><Label>الأدوية</Label><Textarea value={form.medicines} onChange={(e) => setForm({ ...form, medicines: e.target.value })} placeholder="مثال: مضاد حيوي 500 مج — كل 8 ساعات" /></div>
              <div><Label>التعليمات</Label><Textarea value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} /></div>

              <div className="grid grid-cols-2 gap-3 p-3 bg-muted rounded-md">
                <div>
                  <div className="text-xs text-muted-foreground">الإجمالي</div>
                  <div className="text-2xl font-bold gradient-text">{total.toLocaleString()} ج.م</div>
                </div>
                <div>
                  <Label>المدفوع</Label>
                  <Input type="number" value={form.paid_amount} onChange={(e) => setForm({ ...form, paid_amount: e.target.value })} />
                  <div className="text-xs text-muted-foreground mt-1">المتبقي: {(total - Number(form.paid_amount || 0)).toLocaleString()} ج.م</div>
                </div>
              </div>

              <Button onClick={() => create.mutate()} disabled={!form.patient_id || create.isPending} className="w-full">حفظ الوصفة</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-3">
        {list?.map((p: any) => (
          <Card key={p.id} className="glass-card border-0 p-4 flex items-center justify-between cursor-pointer hover:shadow-lg transition" onClick={() => setViewing(p)}>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl flex items-center justify-center text-primary-foreground" style={{ background: "var(--gradient-primary)" }}>
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <div className="font-semibold">{p.patients?.full_name}</div>
                <div className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleDateString("ar-EG")}</div>
              </div>
            </div>
            <div className="text-left">
              <div className="font-bold">{Number(p.total_amount).toLocaleString()} ج.م</div>
              {Number(p.remaining_amount) > 0
                ? <Badge variant="destructive">متبقي {Number(p.remaining_amount).toLocaleString()}</Badge>
                : <Badge>مدفوع بالكامل</Badge>}
            </div>
          </Card>
        ))}
        {!list?.length && <p className="text-sm text-muted-foreground text-center py-12">لا توجد وصفات</p>}
      </div>

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-auto print:shadow-none">
          {viewing && (
            <div id="rx-print" className="bg-white text-foreground p-6">
              <div className="flex items-center justify-between border-b-2 border-primary pb-4">
                <img src={logo} alt="" className="h-20 w-20 object-contain" />
                <div className="text-center">
                  <h2 className="text-xl font-bold">عيادة د. أيمن الفخراني</h2>
                  <p className="text-xs text-muted-foreground">أخصائي طب وجراحة الفم والأسنان — جامعة الأزهر</p>
                </div>
                <div className="text-xs text-muted-foreground text-left" dir="ltr">
                  01214444178<br/>0225052772
                </div>
              </div>
              <div className="text-xs text-center mt-2 text-muted-foreground">
                فرع المقطم — الهضبة العليا — خلف مسجد النصر — ش ٢٦ متفرع من ش ٩ — قطعة 7452 — الدور الأرضي 🦷
              </div>

              <div className="grid grid-cols-2 gap-3 mt-6 text-sm">
                <div><b>المريض:</b> {viewing.patients?.full_name}</div>
                <div><b>التاريخ:</b> {new Date(viewing.created_at).toLocaleDateString("ar-EG")}</div>
              </div>

              <h3 className="mt-4 font-bold border-b">الخدمات</h3>
              <ul className="text-sm py-2">
                {viewing.prescription_services?.map((ps: any, i: number) => (
                  <li key={i} className="flex justify-between py-1">
                    <span>{ps.services?.name}</span>
                    <span>{Number(ps.price).toLocaleString()} ج.م</span>
                  </li>
                ))}
              </ul>

              {viewing.medicines && (<><h3 className="mt-3 font-bold border-b">الأدوية</h3><p className="text-sm whitespace-pre-wrap py-2">{viewing.medicines}</p></>)}
              {viewing.instructions && (<><h3 className="mt-3 font-bold border-b">التعليمات</h3><p className="text-sm whitespace-pre-wrap py-2">{viewing.instructions}</p></>)}

              <div className="mt-4 grid grid-cols-3 gap-2 text-sm p-3 rounded-md bg-muted">
                <div>الإجمالي: <b>{Number(viewing.total_amount).toLocaleString()}</b></div>
                <div>المدفوع: <b>{Number(viewing.paid_amount).toLocaleString()}</b></div>
                <div>المتبقي: <b>{Number(viewing.remaining_amount).toLocaleString()}</b></div>
              </div>

              <div className="mt-6 text-center text-xs text-muted-foreground">د. أيمن الفخراني — توقيع وختم إلكتروني</div>
            </div>
          )}
          <Button onClick={() => window.print()} variant="outline" className="print:hidden"><Printer className="h-4 w-4 ml-1" /> طباعة</Button>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
