"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";

export const categories = ["업무", "개인", "아이디어"] as const;
export const colors = ["blue", "green", "orange", "pink"] as const;
export type Category = (typeof categories)[number];
export type Color = (typeof colors)[number];

export type Memo = {
  id: string;
  title: string;
  body: string; // sanitizeBody를 거친 HTML
  summary?: string; // 예시 메모의 미리보기. 본문을 고치면 본문에서 다시 만든다.
  category: Category;
  color: Color;
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
};

// 메모는 Supabase의 memos 테이블에 저장한다. 로그인이 없어서 모두가 같은 목록을 본다.
// 아직 보내지 못한 변경은 로컬 저장소(PENDING)에 남겨 두었다가 다시 보낸다.
const LEGACY_KEY = "memos"; // Supabase로 옮기기 전에 쓰던 저장소. 백업으로 남겨 둔다.
const MIGRATED = "memos-migrated";
const PENDING = "memos-pending";
const PAGE_SIZE = 1000;

type Pending = Record<string, Memo | null>; // null은 삭제
type Row = Omit<Memo, "summary" | "createdAt" | "updatedAt"> & {
  summary: string | null;
  created_at: number;
  updated_at: number;
};

const toRow = ({ createdAt, updatedAt, summary, ...memo }: Memo): Row => ({
  ...memo,
  summary: summary ?? null,
  created_at: createdAt,
  updated_at: updatedAt,
});
const fromRow = ({ created_at, updated_at, summary, ...row }: Row): Memo => ({
  ...row,
  summary: summary ?? undefined,
  createdAt: created_at,
  updatedAt: updated_at,
});

let client: SupabaseClient | null = null;
function table() {
  client ??= createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
  return client.from("memos");
}

const listeners = new Set<() => void>();
let cache: Memo[] | null = null;
let loadFailed = false;
let loading = false;

const notify = () => listeners.forEach((listener) => listener());

let memory: Pending = {}; // 로컬 저장소를 쓸 수 없을 때
function readPending(): Pending {
  try {
    return JSON.parse(localStorage.getItem(PENDING) ?? "{}") as Pending;
  } catch {
    return memory;
  }
}
function writePending(pending: Pending) {
  memory = pending;
  try {
    localStorage.setItem(PENDING, JSON.stringify(pending));
  } catch {
    // 창을 닫기 전까지만 유지한다.
  }
}

function applyPending(memos: Memo[], pending: Pending) {
  const byId = new Map(memos.map((m) => [m.id, m]));
  for (const [id, memo] of Object.entries(pending)) {
    if (memo) byId.set(id, memo);
    else byId.delete(id);
  }
  return [...byId.values()];
}

let flushing: Promise<boolean> | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

async function send() {
  for (;;) {
    const [entry] = Object.entries(readPending());
    if (!entry) return true;
    const [id, memo] = entry;
    try {
      const { error } = memo
        ? await table().upsert(toRow(memo))
        : await table().delete().eq("id", id);
      if (error) return false;
    } catch {
      return false;
    }
    // 보내는 동안 다시 바뀐 메모는 남겨 두고 한 번 더 보낸다.
    const pending = readPending();
    if (JSON.stringify(pending[id]) === JSON.stringify(memo)) {
      delete pending[id];
      writePending(pending);
    }
  }
}

/** 남은 변경을 Supabase에 보내고, 모두 성공했는지 알려 준다. */
export function persistMemos(): Promise<boolean> {
  clearTimeout(timer);
  flushing ??= send().finally(() => (flushing = null));
  return flushing;
}

function queue(id: string, memo: Memo | null, delay = 0) {
  writePending({ ...readPending(), [id]: memo });
  cache = applyPending(getMemos(), { [id]: memo });
  notify();
  clearTimeout(timer);
  timer = setTimeout(persistMemos, delay);
}

async function fetchAll() {
  const memos: Memo[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await table()
      .select("*")
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    memos.push(...(data as Row[]).map(fromRow));
    if (data.length < PAGE_SIZE) return memos;
  }
}

/** 처음 한 번, 이 브라우저에 있던 메모를 올린다. 둘 다 비어 있으면 예시 메모를 넣는다. */
async function migrate(remote: Memo[]) {
  if (localStorage.getItem(MIGRATED)) return remote;
  const saved = localStorage.getItem(LEGACY_KEY);
  const local = saved ? (JSON.parse(saved) as Memo[]) : remote.length ? [] : seed();
  const times = new Map(remote.map((m) => [m.id, m.updatedAt]));
  // 같은 id가 이미 있으면 더 나중에 고친 쪽을 남긴다.
  const upload = local.filter((m) => m.updatedAt > (times.get(m.id) ?? -Infinity));
  if (upload.length) {
    const { error } = await table().upsert(upload.map(toRow));
    if (error) throw error;
  }
  localStorage.setItem(MIGRATED, "1");
  return applyPending(remote, Object.fromEntries(upload.map((m) => [m.id, m])));
}

export async function loadMemos() {
  if (loading || cache) return;
  loading = true;
  loadFailed = false;
  notify();
  try {
    await persistMemos();
    const memos = await migrate(await fetchAll());
    cache = applyPending(memos, readPending());
  } catch {
    loadFailed = true;
  }
  loading = false;
  notify();
}

export function getMemos(): Memo[] {
  return cache ?? [];
}

function subscribe(listener: () => void) {
  // 다른 탭에서 바꾼 내용을 반영한다.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== PENDING || !cache) return;
    cache = applyPending(cache, readPending());
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  window.addEventListener("online", persistMemos);
  if (!cache && !loadFailed) void loadMemos();
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("online", persistMemos);
  };
}

/** 서버 렌더링 중이거나 불러오는 중에는 null */
export function useMemos() {
  return useSyncExternalStore(subscribe, () => cache, () => null);
}

export function useLoadFailed() {
  return useSyncExternalStore(subscribe, () => loadFailed, () => false);
}

export function saveMemo(change: Omit<Memo, "createdAt" | "updatedAt">) {
  const now = Date.now();
  const createdAt = getMemos().find((m) => m.id === change.id)?.createdAt ?? now;
  // 글자를 칠 때마다 보내지 않도록 잠깐 모았다가 보낸다.
  queue(change.id, { ...change, createdAt, updatedAt: now }, 500);
}

export function deleteMemo(id: string) {
  queue(id, null);
}

export function togglePin(id: string) {
  const memo = getMemos().find((m) => m.id === id);
  if (memo) queue(id, { ...memo, pinned: !memo.pinned });
}

export const newId = () => Date.now().toString(36);

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** 서식 막대가 만드는 태그만 남기고 속성은 모두 버린다. */
export function sanitizeBody(html: string): string {
  const names: Record<string, string> = {
    P: "p", DIV: "p", H1: "h2", H2: "h2", H3: "h3",
    UL: "ul", OL: "ul", LI: "li", B: "strong", STRONG: "strong",
  };
  const clean = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return escape(node.textContent ?? "");
    if (!(node instanceof Element)) return "";
    if (node.tagName === "BR") return "<br>";
    if (node.tagName === "SCRIPT" || node.tagName === "STYLE") return "";
    const inner = Array.from(node.childNodes, clean).join("");
    const tag = names[node.tagName];
    if (!tag) return inner;
    const wrapsBlocks =
      ["p", "h2", "h3"].includes(tag) && node.querySelector("p,div,ul,ol,h1,h2,h3");
    return wrapsBlocks ? inner : `<${tag}>${inner}</${tag}>`;
  };
  const doc = new DOMParser().parseFromString(html, "text/html");
  return Array.from(doc.body.childNodes, clean).join("");
}

export function toText(html: string) {
  return html
    .replace(/<\/(p|h2|h3|li)>|<br>/g, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

export function preview(memo: Memo) {
  if (memo.summary) return memo.summary;
  const line = (html: string) => toText(html).split("\n").find((l) => l.trim());
  const withoutHeadings = memo.body.replace(/<(h2|h3)>.*?<\/\1>/g, "");
  return line(withoutHeadings) ?? line(memo.body) ?? "내용 없음";
}

const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);
const daysAgo = (time: number) =>
  Math.round((startOfDay(Date.now()) - startOfDay(time)) / 86_400_000);

export function shortDate(time: number) {
  const days = daysAgo(time);
  if (days <= 0) return "오늘";
  if (days === 1) return "어제";
  const date = new Date(time);
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

export function longDate(time = Date.now()) {
  const date = new Date(time);
  const day = "일월화수목금토"[date.getDay()];
  return `${date.getMonth() + 1}월 ${date.getDate()}일 ${day}요일`;
}

export function dateGroup(time: number) {
  const days = daysAgo(time);
  if (days <= 0) return "오늘";
  if (days === 1) return "어제";
  return days < 7 ? "이번 주" : "이전";
}

// 피그마 시안의 예시 메모. 날짜는 처음 연 날을 기준으로 만든다.
function seed(): Memo[] {
  const today = startOfDay(Date.now());
  const at = (days: number, minutes: number) =>
    today - days * 86_400_000 + minutes * 60_000;
  const memo = (
    id: string, title: string, summary: string, category: Category,
    color: Color, time: number, pinned = false, body = `<p>${summary}</p>`,
  ): Memo => ({ id, title, summary, category, color, pinned, body, createdAt: time, updatedAt: time });
  const list = (...items: string[]) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;

  return [
    memo("design-review", "디자인 리뷰 회의록", "검수 기준과 다음 할 일 정리", "업무", "blue", at(0, 3), true,
      "<h2>이번 주 리뷰 요약</h2>" +
      "<p>홈과 상세 화면 시안을 함께 검토했어요. 가장 먼저 정리할 일은 <strong>간격과 글자 스타일</strong>을 토큰에 맞추는 것이에요.</p>" +
      "<h3>결정한 내용</h3>" +
      list("색은 모두 변수에 연결하기", "버튼은 화면마다 하나만 두기", "목록 미리보기는 한 줄까지만 보이기") +
      "<h3>다음 할 일</h3>" +
      "<p>다음 리뷰는 <strong>11월 6일 금요일</strong>이에요. 그 전까지 아래 항목을 마무리해요.</p>" +
      list("다크 모드에서 대비 확인하기", "긴 제목이 넘칠 때 모습 점검하기", "개발자에게 전달할 레이어 이름 정리하기")),
    memo("groceries", "장보기 목록", "우유, 계란, 사과, 커피 원두", "개인", "pink", at(0, 2)),
    memo("app-icon", "앱 아이콘 아이디어", "메모지 모서리가 접힌 모양", "아이디어", "orange", at(0, 1)),
    memo("hiking", "주말 등산 준비", "물 두 병, 간식, 바람막이 챙기기", "개인", "green", at(1, 780), true,
      "<h2>준비물</h2>" + list("물 두 병", "간식과 바람막이", "보조 배터리") +
      "<h3>출발</h3><p><strong>토요일 오전 7시</strong>에 집 앞에서 출발한다.</p>"),
    memo("books", "읽을 책", "디자인 시스템 책 두 권", "개인", "green", at(1, 720)),
    memo("onboarding", "온보딩 화면 개선", "첫 화면 문구는 짧게, 버튼은 하나만", "업무", "blue", at(2, 720)),
    memo("brand-color", "브랜드 색 후보", "파랑, 초록, 주황 세 가지 비교", "아이디어", "orange", at(3, 720)),
  ];
}
