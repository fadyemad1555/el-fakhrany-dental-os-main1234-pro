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
import { toast } from "sonner";
import { Plus, Search, Trash2, Phone } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useBranchId } from "@/lib/branch";

export const Route = createFileRoute("/_app/patients")({ component: PatientsPage });

function PatientsPage() {
  const qc = useQueryClient();
  const branchId = useBranchId();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>({ full_name: "", phone: "", age: "", gender: "ذكر", address: "", medical_history: "", allergies: "", notes: "" });

  const { data: patients } = useQuery({
    queryKey: ["patients", branchId, q],
    enabled: !!branchId,
    queryFn: async () => {
      let query = supabase.from("patients").select("*").eq("branch_id", branchId!).order("created_at", { ascending: false });
      if (q) query = query.or(`full_name.ilike.%${q}%,phone.ilike.%${q}%`);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const create = useMutation({
    mutationFn: async () => {
      const payload = { ...form, age: form.age ? Number(form.age) : null, branch_id: branchId };
      const { error } = await supabase.from("patients").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("تمت إضافة المريض");
      setOpen(false);
      setForm({ full_name: "", phone: "", age: "", gender: "ذكر", address: "", medical_history: "", allergies: "", notes: "" });
      qc.invalidateQueries({ queryKey: ["patients"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("patients").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("تم الحذف"); qc.invalidateQueries({ queryKey: ["patients"] }); },
  });

  return (
    <AppLayout title="المرضى">
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث بالاسم أو الهاتف" className="pr-9" />
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 ml-1" /> مريض جديد</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>إضافة مريض</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2"><Label>الاسم الكامل *</Label><Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
              <div><Label>الهاتف</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} dir="ltr" /></div>
              <div><Label>العمر</Label><Input type="number" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} /></div>
              <div><Label>النوع</Label>
                <Select value={form.gender} onValueChange={(v) => setForm({ ...form, gender: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="ذكر">ذكر</SelectItem><SelectItem value="أنثى">أنثى</SelectItem></SelectContent>
                </Select>
              </div>
              <div><Label>العنوان</Label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
              <div className="col-span-2"><Label>التاريخ المرضي</Label><Textarea value={form.medical_history} onChange={(e) => setForm({ ...form, medical_history: e.target.value })} /></div>
              <div className="col-span-2"><Label>الحساسية</Label><Input value={form.allergies} onChange={(e) => setForm({ ...form, allergies: e.target.value })} /></div>
              <div className="col-span-2"><Label>ملاحظات</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <Button onClick={() => create.mutate()} disabled={!form.full_name || create.isPending}>حفظ</Button>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {patients?.map((p: any) => (
          <Card key={p.id} className="glass-card border-0 p-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-semibold">{p.full_name}</div>
                <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                  <Phone className="h-3 w-3" /> <span dir="ltr">{p.phone || "—"}</span>
                </div>
                <div className="text-xs text-muted-foreground mt-1">{p.gender || "—"} • {p.age ?? "—"} سنة</div>
              </div>
              <Button size="icon" variant="ghost" onClick={() => { if (confirm("تأكيد الحذف؟")) del.mutate(p.id); }}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
            {p.medical_history && <p className="text-xs text-muted-foreground mt-3 line-clamp-2">{p.medical_history}</p>}
          </Card>
        ))}
        {!patients?.length && <p className="text-sm text-muted-foreground col-span-full text-center py-12">لا يوجد مرضى</p>}
      </div>
    </AppLayout>
  );
}
