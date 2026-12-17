"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteMemo, longDate, sanitizeBody, togglePin, toText, useMemos, type Memo } from "../_lib/memos";
import { BackButton } from "./back-button";
import { rememberEditOrigin } from "./edit-origin";
import { Icon } from "./icon";
import { labelTones } from "./memo-item";
import { Menu } from "./menu";
import { BottomBar, iconButton, primaryButton, Screen } from "./screen";

export function Detail({ id }: { id: string }) {
  const router = useRouter();
  const memos = useMemos();
  const [notice, setNotice] = useState("");
  if (!memos) return null;

  const memo = memos.find((m) => m.id === id);
  if (!memo) {
    return (
      <Screen top="pt-64">
        <nav>
          <BackButton />
        </nav>
        <p className="px-8 text-body-md text-text-muted">메모가 없어요</p>
      </Screen>
    );
  }

  const editHref = `/memos/${id}/edit`;

  async function share({ title, body }: Memo) {
    const text = `${title}\n\n${toText(body)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, text });
      } else {
        await navigator.clipboard.writeText(text);
        setNotice("메모를 복사했어요");
      }
    } catch (error) {
      // 공유 창을 닫은 경우는 알리지 않는다.
      if ((error as Error).name !== "AbortError") setNotice("공유하지 못했어요");
    }
  }

  function remove() {
    if (!window.confirm("이 메모를 삭제할까요? 되돌릴 수 없어요.")) return;
    router.replace("/");
    deleteMemo(id);
  }

  return (
    <Screen top="pt-64">
      <nav className="flex items-center justify-between">
        <BackButton />
        <div className="flex gap-4">
          <button
            type="button"
            aria-label="고정"
            aria-pressed={memo.pinned}
            className={`${iconButton} ${memo.pinned ? "text-primary" : ""}`}
            onClick={() => togglePin(id)}
          >
            <Icon name="pin" size="size-24" />
          </button>
          <button type="button" aria-label="공유" className={iconButton} onClick={() => share(memo)}>
            <Icon name="share" />
          </button>
          <Menu
            label="더보기"
            className={iconButton}
            trigger={<Icon name="more" />}
            items={[
              {
                label: "수정",
                onSelect: () => {
                  rememberEditOrigin(id);
                  router.push(editHref);
                },
              },
              { label: memo.pinned ? "고정 해제" : "고정", onSelect: () => togglePin(id) },
              { label: "삭제", onSelect: remove },
            ]}
          />
        </div>
      </nav>

      <main className="flex-1">
        <article className="flex flex-col gap-16 rounded-xl bg-surface-card px-20 py-24">
          <div className="flex items-center gap-8">
            <span className={`flex h-[26px] items-center rounded-full px-8 text-caption-sm ${labelTones[memo.color]}`}>
              {memo.category}
            </span>
            <p className="text-caption-sm text-text-muted">{longDate(memo.updatedAt)}</p>
          </div>
          <h1 className="text-heading-lg break-words">{memo.title || "제목 없음"}</h1>
          <div className="h-px bg-border-default" />
          <div className="memo-body break-words" dangerouslySetInnerHTML={{ __html: sanitizeBody(memo.body) }} />
        </article>
        {notice && (
          <p role="status" className="p-8 text-caption-md text-text-muted">{notice}</p>
        )}
      </main>

      <BottomBar>
        <Link href={editHref} className={primaryButton} onClick={() => rememberEditOrigin(id)}>
          수정하기
        </Link>
      </BottomBar>
    </Screen>
  );
}
