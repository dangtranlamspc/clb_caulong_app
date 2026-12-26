'use client';
import { useEffect, useState } from 'react';
import { useAuthStore } from '../../../store/auth.store';
import { authApi, profileApi } from '../../../lib/api';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import {
  User, Calendar, Shirt,
  ChevronRight, CheckCircle2, Clock, Lock,
  Trophy, CalendarDays, ClipboardList, Gem,
  Bell, LogOut, Moon
} from 'lucide-react';
import Link from 'next/link';
import { rankingsApi } from '../../../lib/api';
import { getTierTheme, RankPodiumAvatar, getTierCardBackground, RankIcon } from '@/components/member/ranks/Rank';
import { RankInfoModal } from '@/components/member/ranks/RankInfoModal';
import { PushNotificationManager } from '@/components/PushNotificationManager';
import { InstallAppButton } from '@/components/member/InstallAppButton';
import { ThemeSwitch } from '@/components/common/ThemeSwitch';

const LEVEL_CFG: Record<string, { emoji: string; cls: string; bg: string }> = {
  'Người Mới Tham Gia': { emoji: '🥚', cls: 'text-[var(--text-muted)]', bg: 'bg-[var(--surface-muted)] border-[var(--border)]' },
  'Làm Quen Sân': { emoji: '🏸', cls: 'text-[var(--success)]', bg: 'bg-[var(--success-soft)] border-[color-mix(in_srgb,var(--success)_30%,transparent)]' },
  'Bắt Nhịp': { emoji: '💪', cls: 'text-cyan-700', bg: 'bg-cyan-50 border-cyan-200' },
  'Ổn Sân': { emoji: '⚡', cls: 'text-[var(--primary)]', bg: 'bg-[var(--primary-soft)] border-[color-mix(in_srgb,var(--primary)_30%,transparent)]' },
  'Thành Thạo Sân': { emoji: '🔥', cls: 'text-[var(--warning)]', bg: 'bg-[var(--warning-soft)] border-[color-mix(in_srgb,var(--warning)_30%,transparent)]' },
  'Gắn Bó CLB': { emoji: '⭐', cls: 'text-[var(--warning)]', bg: 'bg-[var(--warning-soft)] border-[color-mix(in_srgb,var(--warning)_30%,transparent)]' },
  'Trụ Cột Sân': { emoji: '💎', cls: 'text-[var(--primary)]', bg: 'bg-[var(--primary-soft)] border-[color-mix(in_srgb,var(--primary)_30%,transparent)]' },
  'Lão Làng Sân Cầu': { emoji: '👑', cls: 'text-[var(--purple)]', bg: 'bg-[var(--purple-soft)] border-[color-mix(in_srgb,var(--purple)_30%,transparent)]' },
};

const ATTENDANCE_TIERS = [
  { min: 0, max: 1, label: 'Người Mới Tham Gia' },
  { min: 2, max: 5, label: 'Làm Quen Sân' },
  { min: 6, max: 12, label: 'Bắt Nhịp' },
  { min: 13, max: 25, label: 'Ổn Sân' },
  { min: 26, max: 45, label: 'Thành Thạo Sân' },
  { min: 46, max: 80, label: 'Gắn Bó CLB' },
  { min: 81, max: 130, label: 'Trụ Cột Sân' },
  { min: 131, max: Infinity, label: 'Lão Làng Sân Cầu' },
];

function getAttendanceLevel(totalSessions: number) {
  const tier = ATTENDANCE_TIERS.find((t) => totalSessions >= t.min && totalSessions <= t.max) ?? ATTENDANCE_TIERS[0];
  return { label: tier.label, ...LEVEL_CFG[tier.label] };
}


const LEVEL_LABELS: Record<string, string> = {
  yeu: 'Yếu',
  tb_yeu: 'TB yếu',
  tb: 'TB',
  tb_plus: 'TB+',
  ban_chuyen: 'Bán chuyên (BC)',
  chuyen_nghiep: 'Chuyên nghiệp',
};

function getMemberLevel(user: any) {
  if (!user) return { line1: 'Chưa có level' };

  if (user.member_type === 'co_dinh') {
    const isVip = user.member_subtype === 'vip';
    return {
      line1: isVip ? 'Thành viên VIP' : 'Thành viên thường',
      line2: user.level ? LEVEL_LABELS[user.level] : undefined,
    };
  }

  if (user.member_type === 'vang_lai') {
    const count = user.attendance_count ?? 0;
    const isKhachQuen = user.vang_lai_status === 'khach_quen' || count >= 5;
    return {
      line1: user.vang_lai_label ?? (isKhachQuen ? 'Khách quen' : 'Khách mới'),
    };
  }

  return { line1: 'Chưa có level' };
}

function EnergyBar({ points, total, tier }: { points: number; total: number; tier: string }) {
  const [animatedWidth, setAnimatedWidth] = useState(0);
  const targetWidth = Math.min(100, (points / total) * 100);
  const theme = getTierTheme(tier);

  useEffect(() => {
    const timer = setTimeout(() => setAnimatedWidth(targetWidth), 150);
    return () => clearTimeout(timer);
  }, [targetWidth]);

  return (
    <div className="w-full max-w-[220px] mt-1">
      <div
        className="relative h-4 w-full rounded-full overflow-hidden border"
        style={{ background: theme.track, borderColor: `${theme.accent}55` }}
      >
        <div
          className="h-full rounded-full relative overflow-hidden"
          style={{
            width: `${animatedWidth}%`,
            background: `linear-gradient(90deg, ${theme.mid}, ${theme.glow}, ${theme.accent})`,
            transition: 'width 700ms ease-out',
            willChange: 'width',
          }}
        >
          <div
            className="absolute top-0 left-0 h-full w-1/2"
            style={{
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.6), transparent)',
              animation: 'energy-shimmer 2s linear infinite',
              willChange: 'transform',
            }}
          />
        </div>

        <div className="absolute inset-0 rounded-full bg-gradient-to-b from-white/25 to-transparent pointer-events-none" />

        {animatedWidth > 0 && (
          <div
            className="absolute top-1/2 h-2.5 w-2.5 rounded-full pointer-events-none"
            style={{
              left: `${animatedWidth}%`,
              transform: 'translate(-50%, -50%)',
              background: `radial-gradient(circle, ${theme.accent} 0%, transparent 70%)`,
              animation: 'energy-pulse 1.5s ease-in-out infinite',
              willChange: 'opacity, transform',
            }}
          />
        )}
      </div>

      <style jsx>{`
        @keyframes energy-shimmer {
          0% { transform: translateX(-220%); }
          100% { transform: translateX(220%); }
        }
        @keyframes energy-pulse {
          0%, 100% { opacity: 0.4; transform: translate(-50%, -50%) scale(0.9); }
          50% { opacity: 1; transform: translate(-50%, -50%) scale(1.3); }
        }
      `}</style>
    </div>
  );
}

const POINTS_PER_TIER = 50;

export default function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const [profile, setProfile] = useState<any>(null);
  const [myRank, setMyRank] = useState<any>(null);
  const [myStats, setMyStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showRankInfo, setShowRankInfo] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await authApi.logout();
    } finally {
      sessionStorage.removeItem('admin_landed');
      useAuthStore.getState().logout();
      window.location.href = '/auth/login';
    }
  };

  const attendanceLevel = getAttendanceLevel(myStats?.badminton?.total_sessions ?? 0);

  useEffect(() => {
    Promise.all([
      profileApi.getMe(),
      rankingsApi.myStats(),
      rankingsApi.myRank(),
    ]).then(([p, s, r]) => {
      setProfile(p.data);
      setUser(p.data);
      setMyStats(s.data);
      setMyRank(r.data);
    }).finally(() => setLoading(false));
  }, []);

  const data = profile || user;
  const tier = myRank?.tier;
  const points = myRank?.points ?? 0;
  const theme = getTierTheme(tier);

  const memberLevel = getMemberLevel(data);

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-[var(--surface)] rounded-2xl p-5 animate-pulse">
            <div className="h-4 bg-[var(--surface-muted)] rounded w-32 mb-4" />
            <div className="space-y-3">
              {[...Array(3)].map((_, j) => <div key={j} className="h-10 bg-[var(--surface-muted)] rounded-xl" />)}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 md:grid md:grid-cols-2 md:gap-5 md:items-start">

<div className="contents md:block md:space-y-4 md:min-w-0">
      <div className="order-1 relative bg-gradient-to-br from-blue-600 via-blue-700 to-teal-600 rounded-3xl px-5 py-6 overflow-hidden">
        <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-[color-mix(in_srgb,var(--surface)_10%,transparent)]" />
        <div className="absolute -bottom-10 -left-6 w-24 h-24 rounded-full bg-[color-mix(in_srgb,var(--surface)_5%,transparent)]" />

        <div className="relative flex items-center gap-3">
          <div className="relative flex-shrink-0 flex items-center justify-center" style={{ width: 130, height: 100 }}>
            <RankPodiumAvatar
              tier={tier}
              avatar={data?.avatar_url}
              name={data?.full_name}
              size={100}
              frameScale={4}
            />
          </div>

          <div className="flex-1 min-w-0 flex flex-col gap-1.5 py-1 pl-10">
            <h2 className="text-white text-lg font-black leading-tight truncate">
              {data?.full_name}
            </h2>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[13px] text-white/90 font-semibold whitespace-nowrap">
                {memberLevel.line1}
              </span>
              {memberLevel.line2 && (
                <>
                  <span className="text-white/40 text-[13px]">·</span>
                  <span className="text-[13px] text-yellow-300 font-medium whitespace-nowrap">
                    {memberLevel.line2}
                  </span>
                </>
              )}
            </div>

            <span className="inline-flex items-center gap-1.5 w-fit text-xs font-semibold px-2.5 py-1 rounded-full bg-[color-mix(in_srgb,var(--surface)_15%,transparent)] backdrop-blur-sm border border-white/25 text-white">
              <span>{attendanceLevel.emoji}</span>
              <span>{attendanceLevel.label}</span>
            </span>
          </div>
        </div>
      </div>

      <div
        className="order-2 rounded-2xl p-4 pt-3 shadow-lg flex flex-col items-center justify-start gap-1 relative overflow-hidden"
        style={{
          backgroundColor: theme.dark,
          backgroundImage: getTierCardBackground(tier),
        }}
      >
        <div
          style={{
            width: 250,
            height: 260,
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
          }}
        >
          <RankIcon tier={tier} size={280} scale={1.6} offsetY={15} />
        </div>
        <p className="text-sx font-bold text-white drop-shadow relative z-10 -mt-2">{tier}</p>
        <p className="text-xs text-white/70 relative z-10">{points}/{POINTS_PER_TIER} điểm đến hạng tiếp theo</p>
        <EnergyBar points={points} total={POINTS_PER_TIER} tier={tier} />
      </div>

      <div className={`order-4 bg-[var(--surface)] rounded-2xl flex items-center gap-3 p-4 shadow-sm border ${data?.is_active ? 'border-[color-mix(in_srgb,var(--success)_30%,transparent)]' : 'border-[color-mix(in_srgb,var(--danger)_30%,transparent)]'
        }`}>
        {data?.is_active
          ? <CheckCircle2 className="w-5 h-5 text-[var(--success)] flex-shrink-0" />
          : <Clock className="w-5 h-5 text-[var(--danger)] flex-shrink-0" />
        }
        <div>
          <p className="text-sm font-semibold text-[var(--text)]">
            {data?.is_active ? 'Tài khoản đang hoạt động' : 'Tài khoản bị vô hiệu hóa'}
          </p>
          <p className="text-xs text-[var(--text-faint)]">
            Tham gia từ{' '}
            {data?.created_at
              ? format(new Date(data.created_at), 'dd MMMM yyyy', { locale: vi })
              : '—'}
          </p>
        </div>
      </div>

</div>
<div className="contents md:block md:space-y-4 md:min-w-0">
      <div className="grid grid-cols-2 gap-3 order-3">
        <div className="bg-[var(--surface)] rounded-2xl p-3 text-center shadow-sm">
          <p className="text-xl font-black text-[var(--primary)]">{myStats?.badminton?.total_points}</p>
          <p className="text-[10px] text-[var(--text-faint)] mt-0.5 flex items-center justify-center gap-1">
            <img
              src="https://res.cloudinary.com/ds6mtnyyk/image/upload/v1782118304/cau-long-icon_qeymuc.png"
              alt="Cầu lông"
              className="w-8 h-8 object-contain"
            />
            Cầu lông
          </p>
        </div>
        <div className="bg-[var(--surface)] rounded-2xl p-3 text-center shadow-sm">
          <p className="text-xl font-black text-[var(--warning)]">{myStats?.sessions_this_month ?? 0}</p>
          <p className="text-[10px] text-[var(--text-faint)] mt-0.5">Buổi tháng này</p>
        </div>
      </div>

      <div className="order-5 bg-[var(--surface)] rounded-2xl overflow-hidden shadow-sm">
        <Link
          href="/profile/settings"
          className="flex items-center gap-3 px-4 py-3.5 hover:bg-[var(--surface-hover)] transition-colors border-b border-[var(--border)]"
        >
          <div className="w-8 h-8 rounded-xl bg-[var(--primary-soft)] flex items-center justify-center flex-shrink-0">
            <User className="w-4 h-4 text-[var(--primary)]" />
          </div>
          <span className="flex-1 text-sm font-medium text-[var(--text)]">Chỉnh sửa hồ sơ</span>
          <ChevronRight className="w-4 h-4 text-[var(--text-faint)]" />
        </Link>

        <button
          onClick={() => setShowRankInfo(true)}
          className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-[var(--surface-hover)] transition-colors border-b border-[var(--border)] text-left"
        >
          <div className="w-8 h-8 rounded-xl bg-cyan-50 flex items-center justify-center flex-shrink-0">
            <Trophy className="w-4 h-4 text-cyan-600" />
          </div>
          <span className="flex-1 text-sm font-medium text-[var(--text)]">Thông tin các rank</span>
          <ChevronRight className="w-4 h-4 text-[var(--text-faint)]" />
        </button>

        <Link
          href="/profile/change-password"
          className="flex items-center gap-3 px-4 py-3.5 hover:bg-[var(--surface-hover)] transition-colors border-b border-[var(--border)]"
        >
          <div className="w-8 h-8 rounded-xl bg-[var(--warning-soft)] flex items-center justify-center flex-shrink-0">
            <Lock className="w-4 h-4 text-[var(--warning)]" />
          </div>
          <span className="flex-1 text-sm font-medium text-[var(--text)]">Đổi mật khẩu</span>
          <ChevronRight className="w-4 h-4 text-[var(--text-faint)]" />
        </Link>

        <InstallAppButton />

        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border)]">
          <div className="w-8 h-8 rounded-xl bg-[var(--pink-soft)] flex items-center justify-center flex-shrink-0">
            <Bell className="w-4 h-4 text-[var(--pink)]" />
          </div>
          <div className="flex-1">
            <span className="text-sm font-medium text-[var(--text)]">Thông báo đẩy</span>
            <p className="text-xs text-[var(--text-faint)]">Nhận thông báo ngay cả khi không mở app</p>
          </div>
          <PushNotificationManager />
        </div>
        <Link
          href="/history"
          className="flex items-center gap-3 px-4 py-3.5 hover:bg-[var(--surface-hover)] transition-colors border-b border-[var(--border)]"
        >
          <div className="w-8 h-8 rounded-xl bg-[var(--primary-soft)] flex items-center justify-center flex-shrink-0">
            <ClipboardList className="w-4 h-4 text-[var(--primary)]" />
          </div>
          <div className="flex-1">
            <span className="text-sm font-medium text-[var(--text)]">Lịch sử đăng ký</span>
            <p className="text-xs text-[var(--text-faint)]">Các buổi đã tham gia</p>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--text-faint)]" />
        </Link>

        <div className="flex items-center gap-3 px-4 py-3.5">
          <div className="w-8 h-8 rounded-xl bg-[var(--purple-soft)] flex items-center justify-center flex-shrink-0">
            <Moon className="w-4 h-4 text-[var(--purple)]" />
          </div>
          <span className="flex-1 text-sm font-medium text-[var(--text)]">Giao diện tối</span>
          <ThemeSwitch />
        </div>
      </div>

      <button
        type="button"
        onClick={handleLogout}
        disabled={loggingOut}
        className="order-6 w-full flex items-center justify-center gap-2 bg-[var(--surface)] rounded-2xl p-4 shadow-sm border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] text-sm font-semibold text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors disabled:opacity-60"
      >
        <LogOut className="w-4 h-4" />
        {loggingOut ? 'Đang đăng xuất…' : 'Đăng xuất'}
      </button>
</div>
      {showRankInfo && <RankInfoModal onClose={() => setShowRankInfo(false)} />}
    </div>
  );
}