"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  categories, colors, getMemos, persistMemos, sanitizeBody, saveMemo, toText, useMemos,
  type Category, type Color,
} from "../_lib/memos";
import { BackButton } from "./back-button";
import { Chip } from "./chip";
import { takeEditOrigin } from "./edit-origin";
import { lineType, selectedLines, setLineType } from "./editor-format";
import { BottomBar, primaryButton, Screen } from "./screen";

const dots: Record<Color, { name: string; className: string }> = {
  blue: { name: "파랑", className: "bg-label-blue" },
  green: { name: "초록", className: "bg-label-green" },
  orange: { name: "주황", className: "bg-label-orange" },
  pink: { name: "분홍", className: "bg-label-pink" },
};

const tools = [
  { command: "bold", label: "B", name: "굵게" },
  { command: "h2", label: "제목", name: "제목" },
  { command: "h3", label: "소제목", name: "소제목" },
  { command: "list", label: "목록", name: "목록" },
] as const;

export function Editor({ id }: { id: string }) {
  const ready = useMemos() !== null;
  return ready ? <Form key={id} id={id} /> : null;
}

function Form({ id }: { id: string }) {
  const router = useRouter();
  const [initial] = useState(() => {
    const memo = getMemos().find((m) => m.id === id);
    return { memo, body: { __html: memo ? sanitizeBody(memo.body) : "<p><br></p>" } };
  });
  const [title, setTitle] = useState(initial.memo?.title ?? "");
  const [category, setCategory] = useState<Category>(initial.memo?.category ?? "개인");
  const [color, setColor] = useState<Color>(initial.memo?.color ?? "blue");
  const [saved, setSaved] = useState(Boolean(initial.memo));
  const [active, setActive] = useState({ bold: false, h2: false, h3: false, list: false });
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const editor = useRef<HTMLDivElement>(null);

  const hasCursor = () =>
    Boolean(editor.current?.contains(window.getSelection()?.anchorNode ?? null));

  function save(change: { title?: string; category?: Category; color?: Color } = {}) {
    const old = getMemos().find((m) => m.id === id);
    const next = { title, category, color, ...change };
    const body = sanitizeBody(editor.current!.innerHTML);
    // 아무것도 쓰지 않은 새 메모는 남기지 않는다.
    if (!old && !next.title.trim() && !toText(body).trim()) return;
    saveMemo({
      id,
      ...next,
      body,
      summary: old && sanitizeBody(old.body) === body ? old.summary : undefined,
      pinned: old?.pinned ?? false,
    });
    setSaved(true);
  }

  // 커서가 있는 글자의 서식을 서식 버튼에 표시한다.
  const showActive = useCallback(() => {
    const root = editor.current;
    if (!root?.contains(window.getSelection()?.anchorNode ?? null)) return;
    const type = lineType(selectedLines(root!)[0]);
    const heading = type === "h2" || type === "h3";
    setActive({
      bold: !heading && document.queryCommandState("bold"),
      h2: type === "h2",
      h3: type === "h3",
      list: type === "li",
    });
  }, []);

  useEffect(() => {
    document.addEventListener("selectionchange", showActive);
    return () => document.removeEventListener("selectionchange", showActive);
  }, [showActive]);

  // 서식 버튼은 토글이다. 모두 끄면 본문(body/md) 글자로 적힌다.
  // 제목·소제목은 굵게·목록과 함께 켜지지 않는다.
  function format(command: (typeof tools)[number]["command"]) {
    const root = editor.current!;
    if (!hasCursor()) root.focus();
    const type = lineType(selectedLines(root)[0]);
    const heading = type === "h2" || type === "h3";
    const bold = !heading && document.queryCommandState("bold");
    const setBold = (on: boolean) => {
      if (document.queryCommandState("bold") !== on) document.execCommand("bold");
    };

    if (command === "bold") {
      if (heading) setLineType(root, "p");
      setBold(!bold);
    } else {
      const target = command === "list" ? "li" : command;
      const next = type === target ? "p" : target;
      setLineType(root, next);
      // 제목에는 따로 굵게를 걸지 않고, 본문으로 돌아올 때 남은 굵게를 끈다.
      if (next === "p" || next === "li") setBold(command === "list" && bold);
    }
    showActive();
    save();
  }

  // 저장하기: 화면에 있는 내용을 Supabase에 저장한 것을 확인한 뒤에 나간다.
  async function finish() {
    const old = getMemos().find((m) => m.id === id);
    const changed =
      !old ||
      old.title !== title ||
      old.category !== category ||
      old.color !== color ||
      sanitizeBody(old.body) !== sanitizeBody(editor.current!.innerHTML);
    // 바뀐 것이 없으면 수정 날짜는 그대로 둔다.
    if (changed) save();
    if (!getMemos().some((m) => m.id === id)) return router.push("/");
    setFailed(false);
    setSaving(true);
    const ok = await persistMemos();
    setSaving(false);
    if (!ok) return setFailed(true);
    if (takeEditOrigin(id)) {
      router.back();
    } else {
      router.replace(`/memos/${id}`);
    }
  }

  return (
    <Screen top="pt-48">
      <nav className="flex items-center justify-between">
        <BackButton />
        <p role="status" className="text-caption-sm text-text-muted">{saved && !failed ? "자동 저장됨" : ""}</p>
      </nav>
      <main className="flex flex-1 flex-col gap-12">
        <label className="flex flex-col gap-4 rounded-lg bg-surface-card px-20 py-16 focus-within:inset-ring-2 focus-within:inset-ring-primary">
          <span className="text-caption-sm text-text-muted">제목</span>
          <input
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              save({ title: event.target.value });
            }}
            placeholder="제목을 입력하세요"
            className="text-title-md outline-none placeholder:text-text-muted"
          />
        </label>
        <div className="flex flex-col gap-12 px-8 py-4">
          <div role="group" aria-label="분류" className="flex items-center gap-8">
            <span className="text-caption-sm text-text-muted">분류</span>
            {categories.map((name) => (
              <Chip
                key={name}
                label={name}
                selected={category === name}
                onClick={() => {
                  setCategory(name);
                  save({ category: name });
                }}
              />
            ))}
          </div>
          <div role="group" aria-label="색" className="flex items-center gap-8">
            <span className="text-caption-sm text-text-muted">색</span>
            {colors.map((name) => (
              <button
                key={name}
                type="button"
                aria-label={dots[name].name}
                aria-pressed={color === name}
                className={`flex size-[32px] items-center justify-center rounded-full border-2 ${
                  color === name ? "border-primary" : "border-transparent"
                }`}
                onClick={() => {
                  setColor(name);
                  save({ color: name });
                }}
              >
                <span className={`size-[22px] rounded-full ${dots[name].className}`} />
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-lg bg-surface-card focus-within:inset-ring-2 focus-within:inset-ring-primary">
          <div role="toolbar" aria-label="서식" className="flex h-[52px] items-center gap-4 border-b border-border-default px-12">
            {tools.map((tool) => (
              <button
                key={tool.command}
                type="button"
                aria-label={tool.name}
                aria-pressed={active[tool.command]}
                className={`flex h-[36px] items-center rounded-sm px-12 text-label-md ${
                  active[tool.command] ? "bg-label-blue-soft text-primary" : "text-text-secondary"
                }`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => format(tool.command)}
              >
                {tool.label}
              </button>
            ))}
          </div>
          <div
            ref={editor}
            role="textbox"
            aria-multiline
            aria-label="본문"
            contentEditable
            suppressContentEditableWarning
            className="memo-body min-h-[228px] px-20 py-16 break-words outline-none"
            onFocus={() => document.execCommand("defaultParagraphSeparator", false, "p")}
            onInput={() => save()}
            onPaste={(event) => {
              // 다른 곳의 서식은 가져오지 않고 글자만 붙인다.
              event.preventDefault();
              document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
            }}
            dangerouslySetInnerHTML={initial.body}
          />
        </div>
      </main>
      <BottomBar>
        {failed && (
          <p role="alert" className="pb-8 text-caption-md text-text-secondary">
            저장하지 못했어요. 인터넷 연결을 확인해 주세요.
          </p>
        )}
        <button type="button" className={primaryButton} disabled={saving} onClick={finish}>저장하기</button>
      </BottomBar>
    </Screen>
  );
}
