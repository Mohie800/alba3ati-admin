"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "light", icon: Sun, label: "Light" },
  { value: "dark", icon: Moon, label: "Dark" },
  { value: "system", icon: Monitor, label: "System" },
] as const;

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <div className="flex rounded-md border bg-muted/40 p-0.5" role="group" aria-label="Theme">
      {OPTIONS.map(({ value, icon: Icon, label }) => (
        <button
          key={value}
          type="button"
          onClick={() => setTheme(value)}
          title={label}
          aria-label={label}
          aria-pressed={theme === value}
          className={cn(
            "flex size-11 items-center justify-center rounded lg:size-7",
            theme === value ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Icon size={15} />
        </button>
      ))}
    </div>
  );
}
