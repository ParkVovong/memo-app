"use client";

import { loadMemos, useLoadFailed } from "../_lib/memos";
import { primaryButton } from "./screen";

export function StoreStatus() {
  if (!useLoadFailed()) return null;
  return (
    <div role="alert" className="flex flex-col gap-12 px-20 py-24">
      <p className="text-body-md text-text-secondary">메모를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>
      <button type="button" className={primaryButton} onClick={() => void loadMemos()}>
        다시 시도
      </button>
    </div>
  );
}
