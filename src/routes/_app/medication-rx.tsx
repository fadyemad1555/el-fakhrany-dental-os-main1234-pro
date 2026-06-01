import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useState, useRef } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Plus, Pill, Printer, Send } from "lucide-react";
import logoGold from "@/assets/logo-gold.png";
import { downloadElementAsImage, openWhatsApp } from "@/lib/whatsapp";
import { useBranchId } from "@/lib/branch";

export const Route = createFileRoute("/_app/medication-rx")({ component: Page });

function Page() {
  const qc = useQueryClient();
  const branchId = useBranchId();
  const [open, setOpen] = useState(false);
  const [viewing, setViewing] = useState<any>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const [form, setForm] = useState<any>({ patient_id: "", medicines: "", instructions: "" });

  const { data: list } = useQuery({
    queryKey: ["med-rx", branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prescriptions")
        .select("*, patients(full_name, phone)")
        .eq("type", "medication")
        .eq("branch_id", branchId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: patients } = useQuery({
    queryKey: ["patients-list", branchId],
    enabled: !!branchId,
    queryFn: async () => (await supabase.from("patients").select("id, full_name, phone").eq("branch_id", branchId!)).data ?? [],
  });

  const create = useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from("prescriptions").insert({
        patient_id: form.patient_id,
        doctor_id: user?.id,
        medicines: form.medicines,
        instructions: form.instructions,
        type: "medication",
        total_amount: 0,
        paid_amount: 0,
        branch_id: branchId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("تم حفظ الروشتة");
      setOpen(false);
      setForm({ patient_id: "", medicines: "", instructions: "" });
      qc.invalidateQueries({ queryKey: ["med-rx"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const sendWhatsApp = async () => {
    if (!viewing || !printRef.current) return;
    const phone = viewing.patients?.phone;
    if (!phone) { toast.error("لا يوجد رقم هاتف للمريض"); return; }
    await downloadElementAsImage(printRef.current, `prescription-${viewing.id.slice(0,8)}.png`);
    const msg = `روشتة طبية — عيادة د. أيمن الفخراني\n\nالمريض: ${viewing.patients?.full_name}\nالتاريخ: ${new Date(viewing.created_at).toLocaleDateString("ar-EG")}\n\n💊 الأدوية:\n${viewing.medicines || "—"}\n\n📋 التعليمات:\n${viewing.instructions || "—"}\n\n(صورة الروشتة تم تحميلها — ارفقها في الشات)`;
    openWhatsApp(phone, msg);
  };

  return (
    <AppLayout title="الروشتة الدوائية">
      <div className="flex justify-end mb-4">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button style={{ background: "linear-gradient(135deg, #D4AF37, #B8860B)" }} className="text-white">
              <Plus className="h-4 w-4 ml-1" /> روشتة دوائية جديدة
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl max-h-[90vh] overflow-auto">
            <DialogHeader><DialogTitle>روشتة دوائية</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>المريض</Label>
                <Select value={form.patient_id} onValueChange={(v) => setForm({ ...form, patient_id: v })}>
                  <SelectTrigger><SelectValue placeholder="اختر مريض" /></SelectTrigger>
                  <SelectContent>{patients?.map((p: any) => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>الأدوية *</Label>
                <Textarea rows={6} value={form.medicines} onChange={(e) => setForm({ ...form, medicines: e.target.value })}
                  placeholder="مثال:&#10;- Augmentin 1g — قرص كل 12 ساعة لمدة 5 أيام&#10;- Brufen 600 — قرص بعد الأكل عند الألم" />
              </div>
              <div><Label>التعليمات</Label><Textarea value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} /></div>
              <Button onClick={() => create.mutate()} disabled={!form.patient_id || !form.medicines || create.isPending} className="w-full">حفظ الروشتة</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-3">
        {list?.map((p: any) => (
          <Card key={p.id} className="glass-card border-0 p-4 flex items-center justify-between cursor-pointer hover:shadow-lg transition" onClick={() => setViewing(p)}>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl flex items-center justify-center text-white" style={{ background: "linear-gradient(135deg, #D4AF37, #B8860B)" }}>
                <Pill className="h-5 w-5" />
              </div>
              <div>
                <div className="font-semibold">{p.patients?.full_name}</div>
                <div className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleDateString("ar-EG")}</div>
              </div>
            </div>
            <div className="text-xs text-muted-foreground line-clamp-2 max-w-xs">{p.medicines}</div>
          </Card>
        ))}
        {!list?.length && <p className="text-sm text-muted-foreground text-center py-12">لا توجد روشتات دوائية</p>}
      </div>

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-auto">
          {viewing && (
            <>
              <div ref={printRef} id="med-rx-print" className="bg-white text-black p-8" style={{ border: "3px solid #D4AF37" }}>
                <div className="flex items-center justify-between border-b-2 pb-4" style={{ borderColor: "#D4AF37" }}>
                  <img src={logoGold} alt="" className="h-24 w-24 object-contain" crossOrigin="anonymous" />
                  <div className="text-center">
                    <h2 className="text-2xl font-bold" style={{ color: "#B8860B" }}>عيادة د. أيمن الفخراني</h2>
                    <p className="text-xs">أخصائي طب وجراحة الفم والأسنان — جامعة الأزهر</p>
                  </div>
                  <div className="text-xs text-left" dir="ltr" style={{ color: "#B8860B" }}>
                    01214444178<br/>0225052772
                  </div>
                </div>
                <div className="text-xs text-center mt-2">
                  فرع المقطم — الهضبة العليا — خلف مسجد النصر — ش ٢٦ متفرع من ش ٩ — قطعة 7452
                </div>

                <div className="grid grid-cols-2 gap-3 mt-6 text-sm">
                  <div><b>المريض:</b> {viewing.patients?.full_name}</div>
                  <div><b>التاريخ:</b> {new Date(viewing.created_at).toLocaleDateString("ar-EG")}</div>
                </div>

                <div className="mt-6">
                  <h3 className="font-bold pb-1 border-b-2" style={{ borderColor: "#D4AF37", color: "#B8860B" }}>💊 الأدوية (Rx)</h3>
                  <p className="text-base whitespace-pre-wrap py-3 leading-relaxed">{viewing.medicines}</p>
                </div>

                {viewing.instructions && (
                  <div className="mt-4">
                    <h3 className="font-bold pb-1 border-b-2" style={{ borderColor: "#D4AF37", color: "#B8860B" }}>📋 التعليمات</h3>
                    <p className="text-sm whitespace-pre-wrap py-2">{viewing.instructions}</p>
                  </div>
                )}

                <div className="mt-12 text-center text-xs">
                  <div className="inline-block border-t pt-2 px-8" style={{ borderColor: "#D4AF37" }}>
                    د. أيمن الفخراني — توقيع وختم إلكتروني
                  </div>
                </div>
              </div>

              <div className="flex gap-2 print:hidden">
                <Button onClick={() => window.print()} variant="outline" className="flex-1">
                  <Printer className="h-4 w-4 ml-1" /> طباعة
                </Button>
                <Button onClick={sendWhatsApp} className="flex-1 bg-green-600 hover:bg-green-700 text-white">
                  <Send className="h-4 w-4 ml-1" /> إرسال واتساب
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
