import Link from "next/link";
import { cn } from "../lib/cn";

export type BrandProps = {
  href?: string;
  size?: "md" | "sm";
  className?: string;
};

export const BrandMark = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <rect x="1.7" y="1.7" width="20.6" height="20.6" fill="none" stroke="currentColor" strokeWidth="1.7" />
    <path d="M12 5.4l5.2 8.6H6.8z" fill="currentColor" />
    <path d="M4.6 17.4h14.8" stroke="currentColor" strokeWidth="1.7" fill="none" />
  </svg>
);

export const Brand = ({ href, size = "md", className }: BrandProps) => {
  const content = (
    <>
      <BrandMark className={size === "sm" ? "size-[18px]" : "size-[22px]"} />
      <span
        className={cn(
          "font-ui leading-none [font-stretch:114%] tracking-[0.015em] [font-weight:640]",
          size === "sm" ? "text-[14px]" : "text-[17px]",
        )}
      >
        DATUM
      </span>
    </>
  );
  const classes = cn("inline-flex items-center gap-[9px] text-ink no-underline", className);
  return href ? (
    <Link href={href} className={classes}>
      {content}
    </Link>
  ) : (
    <span className={classes}>{content}</span>
  );
};
