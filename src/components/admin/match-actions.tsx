"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { adminDeleteMatchAction } from "@/actions/matches";

interface AdminMatchActionsProps {
  id: string;
  homeTeam: string;
  awayTeam: string;
}

export function AdminMatchActions({ id, homeTeam, awayTeam }: AdminMatchActionsProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const label = `${homeTeam} vs ${awayTeam}`;

  const onDelete = () => {
    startTransition(async () => {
      try {
        const result = await adminDeleteMatchAction(id);
        if (!result.success) {
          toast.error("Could not delete match", { description: result.error });
          return;
        }
        toast.success("Match deleted", { description: label });
        setOpen(false);
        router.refresh();
      } catch {
        toast.error("Could not delete match", {
          description: "Please check your connection and try again.",
        });
      }
    });
  };

  return (
    <div className="flex items-center justify-end gap-1">
      <Button asChild variant="ghost" size="icon" className="size-8">
        <Link href={`/admin/matches/${id}/edit`} aria-label={`Edit ${label}`}>
          <Pencil className="size-4" aria-hidden="true" />
        </Link>
      </Button>

      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          if (!isPending) setOpen(next);
        }}
      >
        <AlertDialogTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
            aria-label={`Delete ${label}`}
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this match?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-medium text-foreground">{label}</span> will be
              permanently removed from the schedule. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                if (!isPending) onDelete();
              }}
              disabled={isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isPending && (
                <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
              )}
              {isPending ? "Deleting…" : "Delete match"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
