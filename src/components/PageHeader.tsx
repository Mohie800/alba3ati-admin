import BackButton from "@/components/BackButton";

/** Header of a detail page. Tabs and list pages get theirs from AppShell. */
export default function PageHeader({
  title,
  meta,
  actions,
}: {
  title: React.ReactNode;
  /** One line under the title; its height is reserved */
  meta?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-4">
      <BackButton className="hidden lg:inline-flex" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight break-words md:text-2xl">{title}</h1>
          <div className="mt-1 flex min-h-6 flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">{meta}</div>
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
