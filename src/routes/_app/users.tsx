import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Shield, ShieldAlert, User as UserIcon } from "lucide-react";

export const Route = createFileRoute("/_app/users")({ component: Page });

const ROLES = [
  { v: "admin", label: "مدير النظام", icon: ShieldAlert, color: "bg-destructive" },
  { v: "doctor", label: "طبيب", icon: Shield, color: "bg-primary" },
  { v: "receptionist", label: "استقبال", icon: UserIcon, color: "bg-blue-500" },
  { v: "assistant", label: "مساعد", icon: UserIcon, color: "bg-slate-500" },
];

function Page() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase.from("user_roles").select("role").eq("user_id", user.id).then(({ data }) => {
      setIsAdmin(!!data?.some((r: any) => r.role === "admin"));
    });
  }, [user]);

  const { data: rows } = useQuery({
    enabled: isAdmin === true,
    queryKey: ["users-roles"],
    queryFn: async () => {
      const [{ data: profiles }, { data: roles }] = await Promise.all([
        supabase.from("profiles").select("id, full_name, phone"),
        supabase.from("user_roles").select("user_id, role, id"),
      ]);
      return (profiles ?? []).map((p: any) => ({
        ...p,
        roles: (roles ?? []).filter((r: any) => r.user_id === p.id),
      }));
    },
  });

  const setRole = useMutation({
    mutationFn: async ({ userId, role }: any) => {
      await supabase.from("user_roles").delete().eq("user_id", userId);
      const { error } = await supabase.from("user_roles").insert({ user_id: userId, role });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("تم تحديث الصلاحية"); qc.invalidateQueries({ queryKey: ["users-roles"] }); },
    onError: (e: any) => toast.error(e.message),
  });

  if (isAdmin === null) return <AppLayout title="المستخدمين"><p className="text-center py-12 text-muted-foreground">جاري التحقق...</p></AppLayout>;
  if (!isAdmin) return (
    <AppLayout title="المستخدمين">
      <Card className="glass-card border-0 p-8 text-center">
        <ShieldAlert className="h-12 w-12 mx-auto text-destructive mb-3" />
        <h3 className="font-bold text-lg">غير مصرح</h3>
        <p className="text-sm text-muted-foreground mt-1">هذه الصفحة متاحة لمدير النظام فقط</p>
      </Card>
    </AppLayout>
  );

  return (
    <AppLayout title="إدارة المستخدمين والصلاحيات">
      <Card className="glass-card border-0 p-4 mb-4 bg-yellow-50/50">
        <p className="text-xs text-muted-foreground">
          💡 لإضافة مستخدم جديد: يقوم بالتسجيل من صفحة الدخول، ثم يظهر هنا لتحديد صلاحيته. الصلاحية الافتراضية للمستخدم الجديد: <b>مساعد</b>.
        </p>
      </Card>

      <div className="grid gap-3">
        {rows?.map((u: any) => {
          const currentRole = u.roles[0]?.role ?? "assistant";
          const meta = ROLES.find((r) => r.v === currentRole) ?? ROLES[3];
          const Icon = meta.icon;
          return (
            <Card key={u.id} className="glass-card border-0 p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`h-12 w-12 rounded-xl flex items-center justify-center text-white ${meta.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-semibold">{u.full_name || "—"}</div>
                  <div className="text-xs text-muted-foreground" dir="ltr">{u.phone || u.id.slice(0, 8)}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge className={meta.color + " text-white"}>{meta.label}</Badge>
                <Select value={currentRole} onValueChange={(v) => setRole.mutate({ userId: u.id, role: v })} disabled={u.id === user?.id}>
                  <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                  <SelectContent>{ROLES.map((r) => <SelectItem key={r.v} value={r.v}>{r.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </Card>
          );
        })}
        {!rows?.length && <p className="text-sm text-muted-foreground text-center py-12">لا يوجد مستخدمون</p>}
      </div>
    </AppLayout>
  );
}
