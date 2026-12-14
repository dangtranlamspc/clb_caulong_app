import type { CSSProperties } from "react";

/**
 * Khung "nổi" kiểu viền khối 3D (không phát sáng, không phải hover):
 *  - viền trên/trái sáng hơn, viền dưới/phải đậm hơn
 *  - một "gờ" đặc ngay dưới đáy + bóng đen mỏng (trung tính, không tô màu)
 */
export function floatStyle(tone: string, strong = false): CSSProperties {
  const mix = (pct: number, base = "transparent") =>
    `color-mix(in srgb, ${tone} ${pct}%, ${base})`;
  return {
    borderTopColor: `color-mix(in srgb, ${tone} ${strong ? 70 : 60}%, white 30%)`,
    borderLeftColor: mix(strong ? 60 : 50),
    borderRightColor: mix(strong ? 45 : 38, "black"),
    borderBottomColor: mix(strong ? 50 : 42, "black"),
    background: `linear-gradient(180deg, ${mix(strong ? 15 : 11)}, ${mix(5)})`,
    boxShadow: [
      // gờ đặc ở đáy → cảm giác khối nổi lên khỏi nền
      `0 3px 0 0 color-mix(in srgb, ${tone} 30%, black 70%)`,
      // bóng đổ trung tính, không phát sáng
      "0 7px 10px -5px rgba(0,0,0,0.55)",
      // mép sáng bên trong ở cạnh trên
      "inset 0 1px 0 rgba(255,255,255,0.10)",
    ].join(", "),
  };
}
