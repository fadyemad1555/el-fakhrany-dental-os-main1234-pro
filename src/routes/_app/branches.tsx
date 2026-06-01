import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useBranch } from "@/lib/branch";
import { useAuth } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Building2, MapPin, LogOut } from "lucide-react";
import logo from "@/assets/logo.jpeg";

export const Route = createFileRoute("/_app/branches")({ component: Page });

function Page() {
  const { branches, setBranch, loading } = useBranch();
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const pick = (b: any) => {
    setBranch(b);
    navigate({ to: "/" });
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--gradient-hero)" }}>
      <header className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3 text-white">
          <img src={logo} alt="" className="h-12 w-12 rounded-lg bg-white object-contain" />
          <div>
            <div className="font-bold">عيادة د. أيمن الفخراني</div>
            <div className="text-xs opacity-80">نظام إدارة العيادات</div>
          </div>
        </div>
        <Button variant="ghost" className="text-white hover:bg-white/20" onClick={async () => { await signOut(); navigate({ to: "/login" }); }}>
          <LogOut className="h-4 w-4 ml-1" /> خروج
        </Button>
      </header>

      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-4xl">
          <div className="text-center text-white mb-10">
            <h1 className="text-3xl md:text-4xl font-bold">اختر الفرع للبدء</h1>
            <p className="opacity-90 mt-2">كل فرع له بياناته المستقلة (مرضى، مواعيد، حسابات، معامل)</p>
          </div>

          {loading ? (
            <p className="text-center text-white/80">جاري التحميل…</p>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {branches.map((b) => (
                <Card
                  key={b.id}
                  onClick={() => pick(b)}
                  className="glass-card border-0 p-8 cursor-pointer transition hover:scale-[1.02] hover:shadow-2xl group"
                >
                  <div className="flex items-start gap-4">
                    <div
                      className="h-16 w-16 rounded-2xl flex items-center justify-center text-white shrink-0 group-hover:scale-110 transition"
                      style={{ background: "var(--gradient-primary)" }}
                    >
                      <Building2 className="h-8 w-8" />
                    </div>
                    <div className="flex-1">
                      <h2 className="text-2xl font-bold">{b.name}</h2>
                      <p className="text-xs text-muted-foreground uppercase mt-1">{b.code}</p>
                      {b.address && (
                        <div className="text-sm text-muted-foreground mt-3 flex items-start gap-1">
                          <MapPin className="h-4 w-4 mt-0.5 shrink-0" /> <span>{b.address}</span>
                        </div>
                      )}
                      <Button className="mt-4 w-full" style={{ background: "var(--gradient-primary)" }}>
                        دخول الفرع
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
              {!branches.length && (
                <Card className="glass-card border-0 p-8 md:col-span-2 text-center">
                  <p className="text-muted-foreground">لا توجد فروع مُسجَّلة</p>
                </Card>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
