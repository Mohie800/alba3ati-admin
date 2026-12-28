import { FilterSelect } from "@/components/FilterBar";
import { RESULTS, TYPES } from "@/lib/games";

const all = { value: "all", label: "All" };
const options = (labels: Record<string, string>) => [all, ...Object.entries(labels).map(([value, label]) => ({ value, label }))];

/** Room type and result, shared by the History and Rooms tabs */
export default function GameFilters({
  params,
  set,
}: {
  params: { type: string; result: string };
  set: (patch: { type?: string; result?: string }) => void;
}) {
  return (
    <>
      <FilterSelect label="Type" value={params.type} onChange={(type) => set({ type })} options={options(TYPES)} />
      <FilterSelect label="Result" value={params.result} onChange={(result) => set({ result })} options={options(RESULTS)} />
    </>
  );
}
