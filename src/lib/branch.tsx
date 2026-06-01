import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Branch = { id: string; code: string; name: string; address?: string | null; phone?: string | null };

type BranchCtx = {
  branches: Branch[];
  branch: Branch | null;
  loading: boolean;
  setBranch: (b: Branch | null) => void;
};

const Ctx = createContext<BranchCtx>({ branches: [], branch: null, loading: true, setBranch: () => {} });
const KEY = "selected_branch_id";

export function BranchProvider({ children }: { children: ReactNode }) {
  const [branchId, setBranchId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(KEY);
  });

  const { data: branches = [], isLoading } = useQuery({
    queryKey: ["branches"],
    queryFn: async () => {
      const { data, error } = await supabase.from("branches").select("*").order("name");
      if (error) throw error;
      return data as Branch[];
    },
  });

  const branch = branches.find((b) => b.id === branchId) ?? null;

  useEffect(() => {
    if (branchId) localStorage.setItem(KEY, branchId);
    else localStorage.removeItem(KEY);
  }, [branchId]);

  return (
    <Ctx.Provider value={{ branches, branch, loading: isLoading, setBranch: (b) => setBranchId(b?.id ?? null) }}>
      {children}
    </Ctx.Provider>
  );
}

export const useBranch = () => useContext(Ctx);
export const useBranchId = () => useContext(Ctx).branch?.id ?? null;
