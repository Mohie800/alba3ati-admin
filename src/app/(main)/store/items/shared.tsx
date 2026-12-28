import { ImageIcon, PawPrint } from "lucide-react";
import Status, { type Tone } from "@/components/Status";
import { mediaUrl } from "@/lib/api";

export type ItemType = "frame" | "nameColor" | "profilePicture" | "hellaPet";
export type Rarity = "common" | "rare" | "legendary";
export type FrameType = "color" | "gradient" | "image";

export interface Item {
  _id: string;
  itemId: string;
  type: ItemType;
  name: string;
  price: number;
  isActive: boolean;
  sortOrder: number;
  rarity: Rarity;
  drawBanner?: "standard" | "beginner" | null;
  frameType: FrameType;
  frameData?: { color?: string; colors?: string[]; borderWidth?: number };
  imageUrl?: string | null;
  createdAt: string;
}

export const TYPES: Record<ItemType, string> = {
  frame: "Frame",
  nameColor: "Name colour",
  profilePicture: "Picture",
  hellaPet: "الحلة pet",
};
export const RARITIES: Record<Rarity, { label: string; tone: Tone }> = {
  legendary: { label: "Legendary", tone: "amber" },
  rare: { label: "Rare", tone: "violet" },
  common: { label: "Common", tone: "grey" },
};

export const RarityBadge = ({ rarity }: { rarity: Rarity }) => <Status tone={RARITIES[rarity].tone}>{RARITIES[rarity].label}</Status>;

/** The item as players see it. `src` replaces the stored picture. */
export function Preview({ item, size = 44, src }: { item: Pick<Item, "type" | "frameType" | "frameData" | "imageUrl">; size?: number; src?: string | null }) {
  const box = { width: size, height: size };
  const icon = size * 0.42;
  if (item.type === "nameColor")
    return (
      <span
        className="flex shrink-0 items-center justify-center rounded-lg bg-slate-900 font-bold"
        style={{ ...box, color: item.frameData?.color, fontSize: size * 0.3 }}
      >
        محمد
      </span>
    );
  if (item.type === "profilePicture") {
    const url = src ?? (item.imageUrl ? mediaUrl(item.imageUrl) : null);
    // eslint-disable-next-line @next/next/no-img-element
    if (url) return <img src={url} alt="" loading="lazy" className="shrink-0 rounded-full border object-cover" style={box} />;
  }
  if (item.type === "hellaPet" || item.type === "profilePicture" || item.frameType === "image") {
    const Icon = item.type === "hellaPet" ? PawPrint : ImageIcon;
    return (
      <span className="flex shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground" style={box}>
        <Icon size={icon} />
      </span>
    );
  }
  const [a, b] = item.frameType === "gradient" ? (item.frameData?.colors ?? []) : [item.frameData?.color, item.frameData?.color];
  return (
    <span
      className="block shrink-0 rounded-full"
      style={{ ...box, padding: item.frameData?.borderWidth ?? 3, background: `linear-gradient(135deg, ${a ?? "#888"}, ${b ?? "#ccc"})` }}
    >
      <span className="flex size-full items-center justify-center rounded-full bg-slate-700 text-white" style={{ fontSize: icon }}>
        م
      </span>
    </span>
  );
}
