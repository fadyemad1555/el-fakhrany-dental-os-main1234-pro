import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import logo from "@/assets/logo.jpeg";

export const Route = createFileRoute("/login")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/" });
  },
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");

  const submit = async (mode: "login" | "register") => {
    setLoading(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("تم تسجيل الدخول");
      } else {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { data: { full_name: fullName }, emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        toast.success("تم إنشاء الحساب");
      }
      navigate({ to: "/" });
    } catch (e: any) {
      toast.error(e.message ?? "حدث خطأ");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 text-white relative overflow-hidden" style={{ background: "var(--gradient-hero)" }}>
        <div className="flex items-center gap-3">
          <img src={logo} alt="" className="h-14 w-14 rounded-xl bg-white p-1" />
          <div>
            <div className="text-xl font-bold">Elfakharany</div>
            <div className="text-sm opacity-90">Dental Hospital ERP</div>
          </div>
        </div>
        <div>
          <h2 className="text-4xl font-bold leading-tight">نظام إدارة عيادة د. أيمن الفخراني للأسنان</h2>
          <p className="mt-4 text-white/85 max-w-md">منصة طبية متكاملة — مرضى، مواعيد، وصفات، خدمات وحسابات في مكان واحد.</p>
        </div>
        <p className="text-xs text-white/70">© {new Date().getFullYear()} Elfakharany Dental Clinic</p>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md glass-card rounded-2xl p-8">
          <div className="flex lg:hidden items-center gap-3 mb-6">
            <img src={logo} alt="" className="h-12 w-12 rounded-xl bg-white p-1" />
            <div>
              <div className="font-bold">Elfakharany Dental</div>
              <div className="text-xs text-muted-foreground">نظام إدارة العيادة</div>
            </div>
          </div>
          <h1 className="text-2xl font-bold">مرحباً بعودتك</h1>
          <p className="text-sm text-muted-foreground mb-6">سجل الدخول أو أنشئ حساباً جديداً للمتابعة</p>

          <Tabs defaultValue="login">
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="login">دخول</TabsTrigger>
              <TabsTrigger value="register">حساب جديد</TabsTrigger>
            </TabsList>

            <TabsContent value="login" className="space-y-3 mt-4">
              <div>
                <Label>البريد الإلكتروني</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" />
              </div>
              <div>
                <Label>كلمة المرور</Label>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" />
              </div>
              <Button onClick={() => submit("login")} disabled={loading} className="w-full">
                {loading ? "..." : "تسجيل الدخول"}
              </Button>
            </TabsContent>

            <TabsContent value="register" className="space-y-3 mt-4">
              <div>
                <Label>الاسم الكامل</Label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div>
                <Label>البريد الإلكتروني</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" />
              </div>
              <div>
                <Label>كلمة المرور</Label>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" />
              </div>
              <Button onClick={() => submit("register")} disabled={loading} className="w-full">
                {loading ? "..." : "إنشاء حساب"}
              </Button>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
