// 화면 틀. 피그마 화면마다 위 여백이 64 또는 48이다.
export function Screen({
  top,
  children,
}: {
  top: "pt-64" | "pt-48";
  children: React.ReactNode;
}) {
  return (
    <div className={`mx-auto flex w-full max-w-[390px] flex-1 flex-col gap-16 px-16 ${top}`}>
      {children}
    </div>
  );
}

/** 주 버튼 자리. 스크롤해도 화면 아래에 붙는다. */
export function BottomBar({ children }: { children: React.ReactNode }) {
  return <div className="sticky bottom-0 bg-surface-page pb-34">{children}</div>;
}

export const primaryButton =
  "flex w-full items-center justify-center gap-8 rounded-md bg-primary px-24 py-16 text-button-md text-text-on-primary";

export const iconButton = "flex size-[40px] items-center justify-center rounded-sm";
