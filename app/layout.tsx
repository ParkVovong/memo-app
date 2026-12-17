import type { Metadata, Viewport } from "next";
import { Noto_Sans_KR } from "next/font/google";
import { StoreStatus } from "./_components/store-status";
import "./globals.css";

// 한글 글리프는 화면에 필요한 조각만 자동으로 받는다. subsets는 미리 받을 범위다.
const notoSansKr = Noto_Sans_KR({
  variable: "--font-noto-sans-kr",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "메모",
  description: "메모 앱",
  appleWebApp: { capable: true, title: "메모" },
};

// 상태 표시줄 색은 surface/page를 따른다.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F2F4F6" },
    { media: "(prefers-color-scheme: dark)", color: "#101014" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${notoSansKr.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <StoreStatus />
        {children}
      </body>
    </html>
  );
}
