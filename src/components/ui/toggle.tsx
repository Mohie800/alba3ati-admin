import { cn } from "@/lib/utils";

export default function Toggle({
  checked,
  onChange,
  label,
  tone = "default",
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
  tone?: "default" | "destructive";
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 before:absolute before:-inset-2.5 shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50",
        checked
          ? tone === "destructive"
            ? "bg-destructive"
            : "bg-primary"
          : "bg-muted",
      )}
    >
      <span
        className={cn(
          "inline-block h-5 w-5 transform rounded-full bg-background shadow ring-0 transition-transform",
          checked ? "translate-x-5" : "translate-x-0.5",
        )}
      />
    </button>
  );
}
