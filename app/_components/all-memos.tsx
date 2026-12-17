"use client";

import { useState } from "react";
import { dateGroup, toText, useMemos, type Memo } from "../_lib/memos";
import { BackButton } from "./back-button";
import { CategoryFilter, type Filter } from "./category-filter";
import { Icon } from "./icon";
import { MemoItem } from "./memo-item";
import { Menu } from "./menu";
import { Screen } from "./screen";

const PAGE = 20;

export function AllMemos() {
  const memos = useMemos();
  const [filter, setFilter] = useState<Filter>("전체");
  const [query, setQuery] = useState("");
  const [newest, setNewest] = useState(true);
  const [limit, setLimit] = useState(PAGE);
  if (!memos) return null;

  const word = query.trim().toLowerCase();
  const found = memos
    .filter((memo) => filter === "전체" || memo.category === filter)
    .filter((memo) => `${memo.title}\n${toText(memo.body)}`.toLowerCase().includes(word))
    .sort((a, b) => (newest ? b.updatedAt - a.updatedAt : a.updatedAt - b.updatedAt));
  const rest = found.length - limit;

  const groups = new Map<string, Memo[]>();
  for (const memo of found.slice(0, limit)) {
    const name = dateGroup(memo.updatedAt);
    groups.set(name, [...(groups.get(name) ?? []), memo]);
  }

  return (
    <Screen top="pt-48">
      <nav className="flex items-center">
        <BackButton />
        <div className="flex flex-1 items-baseline gap-8 px-4">
          <h1 className="text-title-lg">전체 메모</h1>
          <p className="text-caption-md text-text-muted">{memos.length}</p>
        </div>
        <Menu
          label="정렬"
          className="flex items-center gap-4 text-caption-md text-text-muted"
          trigger={
            <>
              {newest ? "최신순" : "오래된순"}
              <Icon name="chevron-down" />
            </>
          }
          items={[
            { label: "최신순", onSelect: () => setNewest(true) },
            { label: "오래된순", onSelect: () => setNewest(false) },
          ]}
        />
      </nav>
      <label className="flex h-[48px] items-center gap-8 rounded-md bg-surface-card px-16 text-text-muted focus-within:inset-ring-2 focus-within:inset-ring-primary">
        <Icon name="search" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="제목이나 내용으로 찾기"
          aria-label="제목이나 내용으로 찾기"
          className="min-w-0 flex-1 text-body-md text-text-primary outline-none placeholder:text-text-muted"
        />
      </label>
      <CategoryFilter value={filter} onChange={setFilter} />
      <main className="flex flex-col gap-20 pb-34">
        {found.length === 0 && (
          <p className="px-8 text-body-md text-text-muted">찾는 메모가 없어요</p>
        )}
        {[...groups].map(([name, list]) => (
          <section key={name} className="flex flex-col gap-8">
            <h2 className="sticky top-0 z-10 bg-surface-page px-8 text-caption-md text-text-muted">{name}</h2>
            <ul className="rounded-xl bg-surface-card py-8">
              {list.map((memo) => (
                <MemoItem key={memo.id} memo={memo} />
              ))}
            </ul>
          </section>
        ))}
        {rest > 0 && (
          <button
            type="button"
            className="h-[52px] rounded-md bg-surface-card px-24 text-label-md text-primary"
            onClick={() => setLimit(limit + PAGE)}
          >
            메모 {Math.min(PAGE, rest)}개 더 보기
          </button>
        )}
      </main>
    </Screen>
  );
}
