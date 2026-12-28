import { FilterDateRange } from "@/components/FilterBar";

/** Date range bound to the `from` and `to` list params */
export default function DateFilter({
  params,
  set,
  label,
}: {
  params: { from: string; to: string };
  set: (patch: { from: string; to: string }) => void;
  label?: string;
}) {
  return <FilterDateRange label={label} from={params.from} to={params.to} onChange={set} />;
}
