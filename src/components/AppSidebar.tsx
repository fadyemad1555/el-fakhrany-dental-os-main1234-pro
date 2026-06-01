import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, Users, CalendarDays, FileText, Stethoscope, LogOut, Pill, Wallet, FlaskConical, Shield, Building2, Repeat } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, SidebarFooter,
} from "@/components/ui/sidebar";
import { useAuth } from "@/lib/auth";
import { useBranch } from "@/lib/branch";
import logo from "@/assets/logo.jpeg";

const items = [
  { title: "لوحة التحكم", url: "/", icon: LayoutDashboard },
  { title: "المرضى", url: "/patients", icon: Users },
  { title: "المواعيد", url: "/appointments", icon: CalendarDays },
  { title: "وصفات الخدمات", url: "/prescriptions", icon: FileText },
  { title: "روشتة دوائية", url: "/medication-rx", icon: Pill },
  { title: "الخدمات", url: "/services", icon: Stethoscope },
  { title: "كشف الحساب", url: "/accounting", icon: Wallet },
  { title: "المعامل", url: "/lab", icon: FlaskConical },
  { title: "المستخدمين", url: "/users", icon: Shield },
];

export function AppSidebar() {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const { signOut, user } = useAuth();
  const { branch, setBranch } = useBranch();
  const navigate = useNavigate();

  return (
    <Sidebar side="right" collapsible="icon">
      <SidebarHeader className="border-b">
        <div className="flex items-center gap-3 px-2 py-3">
          <img src={logo} alt="شعار العيادة" className="h-10 w-10 rounded-lg object-contain bg-white" />
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-bold">الفخراني</span>
            <span className="text-[10px] text-muted-foreground">Dental ERP</span>
          </div>
        </div>
        {branch && (
          <div className="mx-2 mb-2 rounded-lg p-2 border bg-card/60 flex items-center gap-2">
            <div className="h-8 w-8 rounded-md flex items-center justify-center text-primary-foreground shrink-0" style={{ background: "var(--gradient-primary)" }}>
              <Building2 className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[10px] text-muted-foreground">الفرع الحالي</div>
              <div className="text-xs font-bold truncate">{branch.name}</div>
            </div>
            <button
              onClick={() => { setBranch(null); navigate({ to: "/branches" }); }}
              className="text-muted-foreground hover:text-foreground p-1 rounded"
              title="تبديل الفرع"
            >
              <Repeat className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>القوائم الرئيسية</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((it) => (
                <SidebarMenuItem key={it.url}>
                  <SidebarMenuButton asChild isActive={path === it.url}>
                    <Link to={it.url} className="flex items-center gap-2">
                      <it.icon className="h-4 w-4" />
                      <span>{it.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t">
        <div className="px-2 py-2 text-xs text-muted-foreground truncate">{user?.email}</div>
        <SidebarMenuButton onClick={async () => { await signOut(); navigate({ to: "/login" }); }}>
          <LogOut className="h-4 w-4" />
          <span>تسجيل الخروج</span>
        </SidebarMenuButton>
      </SidebarFooter>
    </Sidebar>
  );
}
