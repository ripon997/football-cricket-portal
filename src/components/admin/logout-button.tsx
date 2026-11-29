"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import { adminLogoutAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";

export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const logout = () => {
    startTransition(async () => {
      const result = await adminLogoutAction();
      if (!result.success) {
        toast.error("Could not sign out", { description: result.error });
        return;
      }
      toast.success("Signed out");
      // replace() so the back button cannot return to a protected page.
      router.replace("/admin/login");
      router.refresh();
    });
  };

  return (
    <Button
      type="button"
      variant="ghost"
      className={className}
      onClick={logout}
      disabled={isPending}
    >
      <LogOut className="size-4" aria-hidden="true" />
      {isPending ? "Signing out…" : "Logout"}
    </Button>
  );
}
