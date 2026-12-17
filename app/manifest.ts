import type { MetadataRoute } from "next";

// 매니페스트에는 CSS 변수를 쓸 수 없어 토큰 값을 그대로 적는다(surface/page).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "메모",
    short_name: "메모",
    description: "메모 앱",
    lang: "ko",
    start_url: "/",
    display: "standalone",
    background_color: "#F2F4F6",
    theme_color: "#F2F4F6",
    icons: [
      { src: "/icons/app-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/app-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/app-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
