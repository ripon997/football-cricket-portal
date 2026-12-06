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
import { addDays, daysBetween, isValidDateStr } from "@/lib/date";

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

/** Radix Select cannot use an empty string as an item value. */
const VOLTAGE_NONE = "__none__";
const VOLTAGE_OPTIONS = [
  { value: VOLTAGE_NONE, label: "None" },
  { value: "high", label: "High Voltage" },
  { value: "low", label: "Low Voltage" },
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
  const cricketFormat = useWatch({ control, name: "cricketFormat" });
  const matchDate = useWatch({ control, name: "matchDate" });
  const endDate = useWatch({ control, name: "endDate" });
  const isCricket = sport === "cricket";
  const isTest = isCricket && cricketFormat === "Test";

  // Neutral schedule hint such as "3-day match"; null when the pair is
  // incomplete, invalid, or reversed (the field error covers that case).
  const testSpanDays =
    isTest &&
    matchDate &&
    endDate &&
    isValidDateStr(matchDate) &&
    isValidDateStr(endDate) &&
    daysBetween(matchDate, endDate) >= 0
      ? daysBetween(matchDate, endDate) + 1
      : null;

  const onSubmit = handleSubmit(async (values) => {
    // Hard guard against a double submit firing two writes.
    if (isSubmitting) return;

    setServerError(null);

    const isTestMatch =
      values.sport === "cricket" && values.cricketFormat === "Test";
    const payload = {
      ...values,
      description: values.description?.trim() ? values.description.trim() : undefined,
      cricketFormat: values.sport === "cricket" ? values.cricketFormat : undefined,
      // endDate only travels with cricket Test matches.
      endDate:
        isTestMatch && values.endDate?.trim() ? values.endDate.trim() : undefined,
      // `null` tells the update service to clear an existing label; creates
      // drop it. "None" is therefore a real, intentional value.
      voltage:
        values.voltage === "high" || values.voltage === "low"
          ? values.voltage
          : null,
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
                      // Cricket-only fields: drop the values so they can never
                      // be submitted for a football match.
                      setValue("cricketFormat", undefined, {
                        shouldValidate: true,
                        shouldDirty: true,
                      });
                      setValue("endDate", undefined, {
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
                    onValueChange={(value) => {
                      field.onChange(value);
                      if (value === "Test") {
                        // Switching to Test restores a defaulted End Date so
                        // the two-field layout is never half empty.
                        setValue("endDate", endDate || matchDate || undefined, {
                          shouldValidate: false,
                          shouldDirty: true,
                        });
                      } else {
                        setValue("endDate", undefined, {
                          shouldValidate: true,
                          shouldDirty: true,
                        });
                      }
                    }}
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
            <Label htmlFor="voltage">Voltage</Label>
            <Controller
              name="voltage"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value ?? VOLTAGE_NONE}
                  onValueChange={(value) =>
                    field.onChange(value === VOLTAGE_NONE ? null : value)
                  }
                >
                  <SelectTrigger
                    id="voltage"
                    className="w-full"
                    aria-invalid={Boolean(errors.voltage) || undefined}
                    aria-describedby={errors.voltage ? "voltage-error" : undefined}
                  >
                    <SelectValue placeholder="Select voltage" />
                  </SelectTrigger>
                  <SelectContent>
                    {VOLTAGE_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            <FieldError id="voltage-error" message={errors.voltage?.message} />
            <p className="text-xs text-muted-foreground">
              Optional highlight on the public card.
            </p>
          </div>

          {isTest ? (
            <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="matchDate">Start date (Dhaka)</Label>
                <Controller
                  name="matchDate"
                  control={control}
                  render={({ field }) => (
                    <Input
                      id="matchDate"
                      type="date"
                      className="tabular-nums"
                      value={field.value ?? ""}
                      onChange={(event) => {
                        const value = event.target.value;
                        field.onChange(value);
                        // Pre-fill the End Date only while it is still empty.
                        if (value && !endDate) {
                          setValue("endDate", value, {
                            shouldValidate: false,
                            shouldDirty: true,
                          });
                        }
                      }}
                      onBlur={field.onBlur}
                      name={field.name}
                      aria-invalid={Boolean(errors.matchDate) || undefined}
                      aria-describedby={
                        errors.matchDate ? "matchDate-error" : undefined
                      }
                    />
                  )}
                />
                <FieldError
                  id="matchDate-error"
                  message={errors.matchDate?.message}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="endDate">End date (Dhaka)</Label>
                <Controller
                  name="endDate"
                  control={control}
                  render={({ field }) => (
                    <Input
                      id="endDate"
                      type="date"
                      className="tabular-nums"
                      value={field.value ?? ""}
                      min={matchDate || undefined}
                      max={
                        matchDate && isValidDateStr(matchDate)
                          ? addDays(matchDate, 4)
                          : undefined
                      }
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      name={field.name}
                      aria-invalid={Boolean(errors.endDate) || undefined}
                      aria-describedby="endDate-help"
                    />
                  )}
                />
                <p
                  id="endDate-help"
                  className="text-xs text-muted-foreground"
                >
                  {testSpanDays
                    ? `${testSpanDays}-day match · Test matches run up to 5 days`
                    : "Test matches run 1 to 5 days. The end date cannot be more than 4 days after the start."}
                </p>
                <FieldError id="endDate-error" message={errors.endDate?.message} />
              </div>
            </div>
          ) : (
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
          )}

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
