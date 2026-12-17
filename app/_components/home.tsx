"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { longDate, newId, useMemos } from "../_lib/memos";
import { CategoryFilter, type Filter } from "./category-filter";
import { Icon } from "./icon";
import { MemoCard } from "./memo-card";
import { BottomBar, primaryButton, Screen } from "./screen";

export function Home() {
  const router = useRouter();
  const memos = useMemos();
  const [filter, setFilter] = useState<Filter>("전체");
  if (!memos) return null;

  const shown = memos
    .filter((memo) => filter === "전체" || memo.category === filter)
    .sort((a, b) => b.updatedAt - a.updatedAt);
  const pinned = shown.filter((memo) => memo.pinned);
  const recent = shown.filter((memo) => !memo.pinned).slice(0, 3);

  return (
    <Screen top="pt-64">
      <main className="flex flex-1 flex-col gap-16">
        <header className="flex flex-col gap-8 px-8">
          <p className="text-caption-md text-text-muted">{longDate()}</p>
          <h1 className="text-heading-xl">
            오늘까지 메모를
            <br />
            <span className="text-primary">{memos.length}개</span> 남겼어요
          </h1>
        </header>
        <CategoryFilter value={filter} onChange={setFilter} />
        {pinned.length > 0 && <MemoCard title="고정한 메모" memos={pinned} pin />}
        {shown.length > 0 ? (
          <MemoCard title="최근 메모" memos={recent} moreHref="/memos" />
        ) : (
          <p className="rounded-xl bg-surface-card p-24 text-body-md text-text-muted">아직 메모가 없어요</p>
        )}
      </main>
      <BottomBar>
        <button type="button" className={primaryButton} onClick={() => router.push(`/memos/${newId()}/edit`)}>
          <Icon name="plus" />새 메모 쓰기
        </button>
      </BottomBar>
    </Screen>
  );
}
