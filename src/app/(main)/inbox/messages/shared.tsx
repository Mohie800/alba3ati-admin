import Status, { type Tone } from "@/components/Status";

const STATUS: Record<string, { label: string; tone: Tone }> = {
  new: { label: "New", tone: "red" },
  read: { label: "Read", tone: "grey" },
  responded: { label: "Answered", tone: "green" },
};

export const MessageStatus = ({ status }: { status: string }) => {
  const s = STATUS[status] ?? { label: status, tone: "grey" as const };
  return <Status tone={s.tone}>{s.label}</Status>;
};
