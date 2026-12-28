import Image from "next/image";

export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <Image
      className={`brand-mark ${className}`.trim()}
      src="/neytra-academy-mark.svg"
      alt=""
      width={42}
      height={42}
      unoptimized
    />
  );
}
