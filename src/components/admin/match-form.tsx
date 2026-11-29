"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  adminCreateMatchAction,
  adminUpdateMatchAction,
} from "@/actions/matches";
import { createMatchSchema, type CreateMatchInput } from "@/validations/match";

export type MatchFormValues = CreateMatchInput;

interface MatchFormProps {
  mode: "create" | "edit";
  matchId?: string;
  defaultValues: MatchFormValues;
}

const SPORT_OPTIONS = [
  { value: "football", label: "Football" },
  { value: "cricket", label: "Cricket" },
] as const;

const FORMAT_OPTIONS = [
  { value: "T20", label: "T20" },
  { value: "ODI", label: "ODI" },
  { value: "Test", label: "Test" },
] as const;

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-xs text-destructive">
      {message}
    </p>
  );
}

export function MatchForm({ mode, matchId, defaultValues }: MatchFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<MatchFormValues>({
    resolver: zodResolver(createMatchSchema),
    defaultValues,
  });

  const sport = useWatch({ control, name: "sport" });
  const isCricket = sport === "cricket";

  const onSubmit = handleSubmit(async (values) => {
    // Hard guard against a double submit firing two writes.
    if (isSubmitting) return;

    setServerError(null);

    const payload = {
      ...values,
      description: values.description?.trim() ? values.description.trim() : undefined,
      cricketFormat: values.sport === "cricket" ? values.cricketFormat : undefined,
    };

    try {
      const result =
        mode === "create"
          ? await adminCreateMatchAction(payload)
          : await adminUpdateMatchAction(matchId as string, payload);

      if (!result.success) {
        // Map server-side field errors back onto the form; anything without a
        // matching field is shown as a form-level message.
        if (result.fieldErrors) {
          for (const [field, message] of Object.entries(result.fieldErrors)) {
            if (field === "" || field === "_" || field === "root") {
              setServerError(message);
              continue;
            }
            setError(field as keyof MatchFormValues, { type: "server", message });
          }
        }
        setServerError((current) => current ?? result.error);
        toast.error(mode === "create" ? "Could not create match" : "Could not save match", {
          description: result.error,
        });
        return;
      }

      toast.success(mode === "create" ? "Match created" : "Match updated", {
        description: `${values.homeTeam} vs ${values.awayTeam}`,
      });
      router.push("/admin/matches");
      router.refresh();
    } catch {
      setServerError("Something went wrong. Please try again.");
      toast.error("Something went wrong", {
        description: "Please check your connection and try again.",
      });
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <div className="rounded-2xl border border-border bg-card/60 p-5 sm:p-6">
        <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Fixture
        </h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="sport">Sport</Label>
            <Controller
              name="sport"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(value) => {
                    field.onChange(value);
                    if (value === "football") {
                      // Cricket-only field: drop the value so it can never be
                      // submitted for a football match.
                      setValue("cricketFormat", undefined, {
                        shouldValidate: true,
                        shouldDirty: true,
                      });
                    }
                  }}
                >
                  <SelectTrigger
                    id="sport"
                    className="w-full"
                    aria-invalid={Boolean(errors.sport) || undefined}
                  >
                    <SelectValue placeholder="Select sport" />
                  </SelectTrigger>
                  <SelectContent>
                    {SPORT_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            <FieldError id="sport-error" message={errors.sport?.message} />
          </div>

          {isCricket && (
            <div className="space-y-1.5">
              <Label htmlFor="cricketFormat">Cricket format</Label>
              <Controller
                name="cricketFormat"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value ?? ""}
                    onValueChange={(value) => field.onChange(value)}
                  >
                    <SelectTrigger
                      id="cricketFormat"
                      className="w-full"
                      aria-invalid={Boolean(errors.cricketFormat) || undefined}
                      aria-describedby={
                        errors.cricketFormat ? "cricketFormat-error" : undefined
                      }
                    >
                      <SelectValue placeholder="Select format" />
                    </SelectTrigger>
                    <SelectContent>
                      {FORMAT_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError
                id="cricketFormat-error"
                message={errors.cricketFormat?.message}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="homeTeam">Home team</Label>
            <Input
              id="homeTeam"
              placeholder="e.g. Dhaka Riders"
              aria-invalid={Boolean(errors.homeTeam) || undefined}
              aria-describedby={errors.homeTeam ? "homeTeam-error" : undefined}
              {...register("homeTeam")}
            />
            <FieldError id="homeTeam-error" message={errors.homeTeam?.message} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="awayTeam">Away team</Label>
            <Input
              id="awayTeam"
              placeholder="e.g. Sylhet Strikers"
              aria-invalid={Boolean(errors.awayTeam) || undefined}
              aria-describedby={errors.awayTeam ? "awayTeam-error" : undefined}
              {...register("awayTeam")}
            />
            <FieldError id="awayTeam-error" message={errors.awayTeam?.message} />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="tournament">Tournament</Label>
            <Input
              id="tournament"
              placeholder="e.g. Bangladesh Premier League"
              aria-invalid={Boolean(errors.tournament) || undefined}
              aria-describedby={errors.tournament ? "tournament-error" : undefined}
              {...register("tournament")}
            />
            <FieldError id="tournament-error" message={errors.tournament?.message} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="matchDate">Match date (Dhaka)</Label>
            <Input
              id="matchDate"
              type="date"
              className="tabular-nums"
              aria-invalid={Boolean(errors.matchDate) || undefined}
              aria-describedby={errors.matchDate ? "matchDate-error" : undefined}
              {...register("matchDate")}
            />
            <FieldError id="matchDate-error" message={errors.matchDate?.message} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="matchTime">Match time (24-hour)</Label>
            <Input
              id="matchTime"
              type="time"
              className="tabular-nums"
              aria-invalid={Boolean(errors.matchTime) || undefined}
              aria-describedby={errors.matchTime ? "matchTime-error" : undefined}
              {...register("matchTime")}
            />
            <FieldError id="matchTime-error" message={errors.matchTime?.message} />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="venue">Venue</Label>
            <Input
              id="venue"
              placeholder="e.g. Sher-e-Bangla National Stadium"
              aria-invalid={Boolean(errors.venue) || undefined}
              aria-describedby={errors.venue ? "venue-error" : undefined}
              {...register("venue")}
            />
            <FieldError id="venue-error" message={errors.venue?.message} />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="description">Description (optional)</Label>
            <Textarea
              id="description"
              rows={3}
              placeholder="Any extra information about this fixture."
              aria-invalid={Boolean(errors.description) || undefined}
              aria-describedby={
                errors.description ? "description-error" : undefined
              }
              {...register("description")}
            />
            <FieldError
              id="description-error"
              message={errors.description?.message}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button asChild variant="outline">
          <Link href="/admin/matches">Cancel</Link>
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Saving…
            </>
          ) : (
            <>
              <Save className="size-4" aria-hidden="true" />
              {mode === "create" ? "Create match" : "Save changes"}
            </>
          )}
        </Button>
      </div>

      <p className="text-right text-xs text-muted-foreground">
        Times and dates are stored as Dhaka wall-clock values; no timezone
        conversion is applied.
      </p>
    </form>
  );
}
