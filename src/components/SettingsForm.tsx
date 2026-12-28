"use client";

import { createContext, useContext, useState } from "react";
import { ChevronDown } from "lucide-react";
import { confirmAction } from "@/components/Confirm";
import Field from "@/components/Field";
import { saved as savedToast } from "@/components/Toaster";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import Toggle from "@/components/ui/toggle";
import { setCached, useStored } from "@/lib/cache";
import { cn } from "@/lib/utils";

type Value = string | number | boolean | null;
type Draft<T> = { [K in keyof T]: T[K] | (T[K] extends number ? "" : never) };

const Loading = createContext(false);
export const LoadingSettings = Loading.Provider;

interface Props<T extends Record<string, Value>> {
  /** Unsaved changes are kept under this name while you visit other pages */
  id: string;
  title: string;
  description?: React.ReactNode;
  /** Values on the server; undefined until they load */
  values: T | undefined;
  /** Receives only the changed fields */
  onSave: (changed: Partial<T>) => Promise<unknown>;
  check?: (v: Draft<T>) => string | undefined | false;
  /** Asks first when it returns a question */
  ask?: (changed: Partial<T>, v: T) => Parameters<typeof confirmAction>[0] | undefined | false;
  children: (v: Draft<T>, set: (patch: Partial<Draft<T>>) => void) => React.ReactNode;
  /** Makes the section start closed, with this line in the header */
  summary?: React.ReactNode;
}

/** One group of settings with its own Save button */
export default function SettingsForm<T extends Record<string, Value>>({
  id,
  title,
  description,
  values,
  onSave,
  check,
  ask,
  children,
  summary,
}: Props<T>) {
  const draftKey = `draft:${id}`;
  const draft = useStored<Partial<Draft<T>>>(draftKey) ?? {};
  const [open, setOpen] = useState(summary === undefined);
  const [busy, setBusy] = useState(false);
  const loading = useContext(Loading) || !values;

  const v = { ...values, ...draft } as Draft<T>;
  const changed = Object.fromEntries(
    Object.entries(draft).filter(([k, value]) => value !== values?.[k]),
  ) as Partial<T>;
  const dirty = !loading && Object.keys(changed).length > 0;
  const badNumber = Object.entries(v).some(
    ([k, value]) => typeof values?.[k] === "number" && !(Number.isInteger(value) && (value as number) >= 0),
  );
  const problem = dirty && (badNumber ? "Use whole numbers, 0 or more" : check?.(v));

  const save = async () => {
    const question = ask?.(changed, v as T);
    if (question && !(await confirmAction(question))) return;
    setBusy(true);
    try {
      await onSave(changed);
      setCached(draftKey, {});
      savedToast();
    } catch {
      /* the API client shows the error */
    }
    setBusy(false);
  };

  const heading = (
    <>
      <h2 className="text-sm font-semibold">{title}</h2>
      {summary !== undefined && (
        <span className="ml-auto flex min-w-0 items-center gap-2 text-[length:var(--text-meta)] text-muted-foreground">
          <span className="truncate">{dirty ? "Unsaved changes" : summary}</span>
          <ChevronDown size={16} className={cn("shrink-0", open && "rotate-180")} />
        </span>
      )}
    </>
  );

  return (
    <section className={cn("mb-4 overflow-hidden rounded-xl border bg-card", dirty && "border-primary/60")}>
      {summary !== undefined ? (
        <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex min-h-12 w-full items-center gap-3 px-4 text-left">
          {heading}
        </button>
      ) : (
        <div className="flex min-h-12 items-center border-b px-4">{heading}</div>
      )}
      {open && (
        <>
          <div className={cn("space-y-4 p-4", summary !== undefined && "border-t")}>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
            {values ? (
              <div inert={loading} className={cn("space-y-4", loading && "invisible")}>
                {children(v, (patch) => setCached(draftKey, { ...draft, ...patch }))}
              </div>
            ) : (
              <Skeleton className="h-28 w-full" />
            )}
          </div>
          <div className="flex min-h-16 items-center gap-2 border-t px-4 py-2.5 md:min-h-14">
            <p className={cn("min-w-0 flex-1 text-[length:var(--text-meta)]", problem ? "text-destructive" : "text-muted-foreground")} role="status">
              {problem || (loading ? "Loading…" : dirty ? "Unsaved changes" : "No changes")}
            </p>
            <Button variant="ghost" className={cn(!dirty && "invisible")} disabled={busy} onClick={() => setCached(draftKey, {})}>
              Discard
            </Button>
            <Button onClick={save} disabled={!dirty || busy || !!problem}>
              {busy ? "Saving…" : "Save"}
            </Button>
          </div>
        </>
      )}
    </section>
  );
}

/** Switch with a name and an optional explanation */
export function SwitchRow({
  label,
  hint,
  checked,
  onChange,
  disabled,
  tone,
}: {
  label: string;
  hint?: React.ReactNode;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  tone?: "default" | "destructive";
}) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="mt-0.5 text-[length:var(--text-meta)] text-muted-foreground">{hint}</p>}
      </div>
      <Toggle label={label} checked={checked} onChange={onChange} disabled={disabled} tone={tone} />
    </div>
  );
}

export function NumberField({
  label,
  hint,
  value,
  onChange,
  disabled,
}: {
  label: string;
  hint?: string;
  value: number | "";
  onChange: (v: number | "") => void;
  disabled?: boolean;
}) {
  return (
    <Field label={label} hint={hint}>
      <Input
        type="number"
        inputMode="numeric"
        min={0}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
      />
    </Field>
  );
}
