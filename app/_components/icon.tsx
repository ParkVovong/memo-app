const sizes = {
  plus: "size-20",
  note: "size-[22px]",
  pin: "size-16",
  "chevron-right": "size-16",
  "chevron-left": "size-24",
  share: "size-24",
  more: "size-24",
  search: "size-20",
  "chevron-down": "size-16",
};

// 피그마에서 받은 SVG를 마스크로 써서, 색은 글자색(currentColor)을 따른다.
export function Icon({
  name,
  size,
  className = "",
}: {
  name: keyof typeof sizes;
  size?: "size-24";
  className?: string;
}) {
  const image = `url(/icons/${name}.svg)`;
  return (
    <span
      aria-hidden
      className={`block shrink-0 bg-current mask-size-[100%_100%] mask-no-repeat ${size ?? sizes[name]} ${className}`}
      style={{ maskImage: image }}
    />
  );
}
