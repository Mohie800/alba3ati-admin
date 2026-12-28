import { mediaUrl } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Small wide picture in a list */
export default function Thumb({ src, className }: { src: string | null; className?: string }) {
  const box = cn("h-10 w-16 shrink-0 rounded border", className);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={mediaUrl(src)} alt="" loading="lazy" className={cn(box, "object-cover")} /> : <span className={cn(box, "block bg-muted")} />;
}
