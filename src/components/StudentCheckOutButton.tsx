"use client";

import { useTransition } from "react";
import { LogOut } from "lucide-react";
import { manualCheckOut } from "@/actions/attendance";

export function StudentCheckOutButton({ logId }: { logId: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => {
        startTransition(async () => {
          await manualCheckOut(logId);
        });
      }}
      className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
    >
      <LogOut className="h-3 w-3" />
      {isPending ? "..." : "Check Out"}
    </button>
  );
}
