"use client";

import { useEffect, useRef, useState } from "react";

export function Menu({
  label,
  className,
  trigger,
  items,
}: {
  label: string;
  className: string;
  trigger: React.ReactNode;
  items: { label: string; onSelect: () => void }[];
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent) {
        if (event.key === "Escape") setOpen(false);
      } else if (!root.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button type="button" aria-label={label} aria-expanded={open} className={className} onClick={() => setOpen(!open)}>
        {trigger}
      </button>
      {open && (
        <ul className="absolute top-full right-0 z-20 rounded-md border border-border-default bg-surface-card py-8">
          {items.map((item) => (
            <li key={item.label}>
              <button
                type="button"
                className="w-full px-20 py-8 text-left text-body-md whitespace-nowrap text-text-primary"
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
