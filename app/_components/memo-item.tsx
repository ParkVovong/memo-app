import Link from "next/link";
import { preview, shortDate, type Color, type Memo } from "../_lib/memos";
import { Icon } from "./icon";

export const labelTones: Record<Color, string> = {
  blue: "bg-label-blue-soft text-label-blue",
  green: "bg-label-green-soft text-label-green",
  orange: "bg-label-orange-soft text-label-orange",
  pink: "bg-label-pink-soft text-label-pink",
};

export function MemoItem({ memo }: { memo: Memo }) {
  return (
    <li>
      <Link href={`/memos/${memo.id}`} className="flex h-[72px] items-center gap-16 px-20 py-12">
        <div className={`flex size-[44px] shrink-0 items-center justify-center rounded-sm ${labelTones[memo.color]}`}>
          <Icon name="note" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <p className="truncate text-title-md">{memo.title || "제목 없음"}</p>
          <p className="truncate text-body-sm text-text-secondary">{preview(memo)}</p>
        </div>
        <p className="shrink-0 text-caption-sm text-text-muted">{shortDate(memo.updatedAt)}</p>
      </Link>
    </li>
  );
}
