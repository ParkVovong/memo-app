import type { Metadata } from "next";
import { AllMemos } from "../_components/all-memos";

export const metadata: Metadata = { title: "전체 메모" };

export default function Page() {
  return <AllMemos />;
}
