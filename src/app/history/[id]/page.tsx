import { redirect } from 'next/navigation';

// Chi tiết đăng ký giờ là modal trên trang danh sách; giữ đường dẫn cũ để không hỏng link đã lưu
export default function HistoryDetailPage({
    params,
    searchParams,
}: {
    params: { id: string };
    searchParams: { session?: string };
}) {
    const query = new URLSearchParams({ reg: params.id });
    if (searchParams.session) query.set('session', searchParams.session);
    redirect(`/history?${query}`);
}
