import { categories, type Category } from "../_lib/memos";
import { Chip } from "./chip";

export type Filter = "전체" | Category;

export function CategoryFilter({
  value,
  onChange,
}: {
  value: Filter;
  onChange: (value: Filter) => void;
}) {
  return (
    <div className="flex gap-8 overflow-x-auto px-4">
      {(["전체", ...categories] as const).map((label) => (
        <Chip key={label} label={label} selected={value === label} onClick={() => onChange(label)} />
      ))}
    </div>
  );
}
