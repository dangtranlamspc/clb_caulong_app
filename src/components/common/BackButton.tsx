"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** Có href thì render thành link, không thì là button */
  href?: string;
  /** Chữ cạnh icon */
  label?: ReactNode;
  /** icon: nút vuông chỉ có icon | stacked: icon trên, chữ dưới (thanh công cụ admin) */
  variant?: "default" | "icon" | "stacked";
};

const BASE =
  "inline-flex shrink-0 items-center justify-center rounded-xl border border-blue-500 bg-blue-600 font-semibold text-white transition-all hover:bg-blue-700 active:scale-95 disabled:opacity-50";

const VARIANT = {
  default: "gap-1.5 px-4 py-2.5 text-sm",
  icon: "h-9 w-9",
  stacked: "h-12 min-w-0 flex-col gap-0.5 px-1 text-[10px] leading-none",
};

/** Nút "Quay lại" dùng chung toàn app. */
export default function BackButton({
  href,
  label = "Quay lại",
  variant = "default",
  className = "",
  type = "button",
  ...rest
}: Props) {
  const cls = `${BASE} ${VARIANT[variant]} ${className}`;
  const ariaLabel = rest["aria-label"] ?? (variant === "icon" ? "Quay lại" : undefined);
  const content = (
    <>
      <ArrowLeft className="h-4 w-4 shrink-0" />
      {variant !== "icon" && label}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={cls} aria-label={ariaLabel} title={rest.title}>
        {content}
      </Link>
    );
  }

  return (
    <button {...rest} type={type} className={cls} aria-label={ariaLabel}>
      {content}
    </button>
  );
}
