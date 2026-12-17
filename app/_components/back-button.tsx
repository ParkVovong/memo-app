"use client";

import { useRouter } from "next/navigation";
import { Icon } from "./icon";
import { iconButton } from "./screen";

export function BackButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="뒤로가기"
      className={iconButton}
      onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
    >
      <Icon name="chevron-left" />
    </button>
  );
}
