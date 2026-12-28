import Link from "next/link";
import { cn } from "@/lib/utils";

export type UserRef = { _id: string; name: string } | null | undefined;

/** Name that opens the player's page; works inside a tappable row */
export default function PlayerLink({ user, fallback, className }: { user: UserRef; fallback?: string; className?: string }) {
  if (!user) return <bdi className={cn("text-muted-foreground", className)}>{fallback || "Deleted player"}</bdi>;
  return (
    <Link
      href={`/players/${user._id}`}
      onClick={(e) => e.stopPropagation()}
      className={cn("relative font-medium underline-offset-4 before:absolute before:-inset-x-1 before:-inset-y-2.5 hover:underline", className)}
    >
      <bdi>{user.name || fallback}</bdi>
    </Link>
  );
}
