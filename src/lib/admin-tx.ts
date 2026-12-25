/**
 * Tên hiển thị (admin và thành viên) cho giao dịch "Nạp tiền thủ công".
 * Chỉ đổi lúc hiển thị: title lưu trong DB giữ nguyên vì backend dùng nó để lọc lịch sử nạp.
 */
export const isManualTopupTx = (tx: any) => tx?.title === "Nạp tiền thủ công";

export const adminTxTitle = (tx: any): string => {
  if (isManualTopupTx(tx)) return "Admin nạp giúp";
  // phần tiền thắng còn dư sau khi trừ chi phí buổi, hoàn vào ví
  if (tx?.title === "Tiền thắng độ") return "Hoàn tiền dư của buổi";
  return friendlyText(tx?.title);
};

/** Đổi cách gọi trong nội dung đã lưu ở DB (vd "Tiền thắng độ"), chỉ lúc hiển thị. */
export function friendlyText(text?: string | null): string {
  return (text ?? "").replace(/(thắng|thua) độ(?!\p{L})/giu, "$1");
}

/** Tiêu đề trong modal chi tiết: ưu tiên nội dung admin đã nhập khi nạp giúp. */
export const txDetailTitle = (tx: any): string =>
  (isManualTopupTx(tx) && tx.description?.trim()) || adminTxTitle(tx);
