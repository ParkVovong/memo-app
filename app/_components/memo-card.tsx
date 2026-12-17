import Link from "next/link";
import type { Memo } from "../_lib/memos";
import { Icon } from "./icon";
import { MemoItem } from "./memo-item";

export function MemoCard({
  title,
  memos,
  pin = false,
  moreHref,
}: {
  title: string;
  memos: Memo[];
  pin?: boolean;
  moreHref?: string;
}) {
  return (
    <section className="rounded-xl bg-surface-card py-8">
      <div className="flex h-[40px] items-center gap-4 pt-12 pr-16 pb-4 pl-20">
        {pin && <Icon name="pin" className="text-primary" />}
        <h2 className="flex-1 text-label-md">{title}</h2>
        {moreHref && (
          <Link href={moreHref} className="flex items-center gap-4 text-caption-md text-text-muted">
            전체 보기
            <Icon name="chevron-right" />
          </Link>
        )}
      </div>
      <ul>
        {memos.map((memo) => (
          <MemoItem key={memo.id} memo={memo} />
        ))}
      </ul>
    </section>
  );
}
