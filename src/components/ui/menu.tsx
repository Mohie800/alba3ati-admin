"use client";

import { MoreHorizontal } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** "More" button with rarely used actions */
export default function Menu({ items }: { items: { label: string; onSelect: () => void; destructive?: boolean }[] }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button variant="outline" size="icon" aria-label="More actions">
          <MoreHorizontal />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={4} className="z-50 min-w-44 rounded-md border bg-popover p-1 text-popover-foreground shadow-md">
          {items.map((i) => (
            <DropdownMenu.Item
              key={i.label}
              onSelect={i.onSelect}
              className={cn(
                "flex h-11 cursor-pointer items-center rounded-sm px-3 text-sm outline-none data-highlighted:bg-accent md:h-9",
                i.destructive && "text-destructive",
              )}
            >
              {i.label}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
