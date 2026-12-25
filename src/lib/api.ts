import { useAuthStore } from "@/store/auth.store";
import axios from "axios";
import toast from "react-hot-toast";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export const api = axios.create({
  baseURL: `${BASE_URL}/api/v1`,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = useAuthStore.getState().refreshToken;
  if (!refreshToken) return null;

  try {
    const { data } = await axios.post(`${BASE_URL}/api/v1/auth/refresh`, {
      refresh_token: refreshToken,
    });
    useAuthStore.getState().setAuth(
      useAuthStore.getState().user!,
      data.access_token,
      data.refresh_token,
    );
    return data.access_token;
  } catch {
    return null;
  }
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const url: string = original?.url ?? "";
    const status: number | undefined = error.response?.status;
    const isDebtBlock = error.response?.data?.code === "WALLET_DEBT_BLOCK";

    const isAuthEndpoint = [
      "/auth/login",
      "/auth/register",
      "/auth/refresh",
      "/auth/verify-email",
      "/auth/resend-code",
      "/auth/forgot-password",
      "/auth/verify-reset-code",
      "/auth/reset-password",
    ].some((path) => url.includes(path));

    const hadToken = !!original?.headers?.Authorization;

    if (status === 401 && hadToken && !isAuthEndpoint && !original._retry) {
      original._retry = true;

      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }

      const newToken = await refreshPromise;
      if (newToken) {
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      }

      useAuthStore.getState().logout();
      if (typeof window !== "undefined") {
        window.location.href = "/auth/login";
      }
    }

    if (!isAuthEndpoint && status !== 401 && !isDebtBlock && !original?.skipErrorToast) {
      const msg = error.response?.data?.message;
      const text = Array.isArray(msg) ? msg[0] : msg;
      if (text) toast.error(text);
    }

    return Promise.reject(error);
  },
);

export const authApi = {
  login: (data: any) => api.post("/auth/login", data),
  register: (data: any) => api.post("/auth/register", data),
  logout: () => api.post("/auth/logout"),
  profile: () => api.get("/auth/profile"),
  verifyEmail: (payload: { email: string; code: string }) =>
    api.post('/auth/verify-email', payload),
  resendCode: (payload: { email: string }) =>
    api.post('/auth/resend-code', payload),
  forgotPassword: (payload: { email: string }) =>
    api.post('/auth/forgot-password', payload),
  verifyResetCode: (payload: { email: string; code: string }) =>
    api.post('/auth/verify-reset-code', payload),
  resetPassword: (payload: { email: string; code: string; new_password: string }) =>
    api.post('/auth/reset-password', payload),
};

export const profileApi = {
  getMe: () => api.get("/users/me/profile"),
  markHandbookSeen: () => api.patch("/users/me/handbook-seen"),
  updateMe: (data: any) => api.put("/users/me/profile", data),
  updatePassword: (data: any) => api.patch("/users/me/password", data),
  uploadAvatar: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.patch("/users/me/avatar", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};

export const sessionsApi = {
  list: (params?: any) => api.get("/sessions", { params }),
  get: (id: string) => api.get(`/sessions/${id}`),
  getAllCosts: (params?: { month?: number; year?: number }) =>
    api.get("/sessions/costs/summary", { params }),
  getCostDetail: (id: string) => api.get(`/sessions/${id}/cost-detail`),
  getParticipants: (id: string) => api.get(`/sessions/${id}/participants`),
  markInterested: (id: string) => api.post(`/sessions/${id}/interested`),
};

export const registrationsApi = {
  register: (data: { session_id: string; notes?: string }) =>
    api.post("/registrations", data),
  getMyRegistrations: (params?: any) =>
    api.get("/registrations/my", { params }),
  listBySession: (sessionId: string, params?: any) =>
    api.get(`/registrations/session/${sessionId}`, { params }),
  submitPayment: (
    id: string,
    data: {
      payment_reference: string;
      payment_proof_url?: string;
      pay_type?: "solo" | "grouped";
      grouped_amount?: number;
    },
  ) => api.patch(`/registrations/${id}/payment`, data),
  cancel: (id: string) => api.delete(`/registrations/${id}`),
  getQR: (id: string) => api.get(`/registrations/${id}/qr`),
  uploadPaymentProof: (id: string, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post(`/registrations/${id}/payment-proof`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  requestCash: (
    id: string,
    data?: {
      pay_type?: "solo" | "grouped";
      grouped_amount?: number;
    },
  ) => api.patch(`/registrations/${id}/request-cash`, data ?? {}),
  addGuest: (
    registrationId: string,
    data: {
      user_id?: string;
      guest_full_name?: string;
      guest_gender?: string;
      guest_skill_level?: string;
      guest_email?: string;
      notes?: string;
    },
  ) => api.post(`/registrations/${registrationId}/guests`, data),
  getDetail: (id: string) => api.get(`/registrations/${id}`, { skipErrorToast: true } as any),
  respond: (id: string, action: "accept" | "decline") =>
    api.patch(`/registrations/${id}/respond`, { action }),
  setPayFor: (id: string, ids: string[]) =>
    api.patch(`/registrations/${id}/pay-for`, { target_registration_ids: ids }),

};

export const rankingsApi = {
  leaderboard: (params?: { month?: number; year?: number; view?: "year" }) =>
    api.get("/rankings/leaderboard", { params }),
  myRank: () => api.get("/rankings/my-rank"),
  myStats: () => api.get("/rankings/my-stats"),
  winRate: (params?: { month?: number; year?: number; view?: 'month' | 'year' }) =>
    api.get('/rankings/win-rate', { params }),
  rankLeaderboard: () => api.get("/rankings/rank-leaderboard"),
};

export const matchesApi = {
  getOne: (id: string) => api.get(`/matches/${id}`),
  list: (params?: any) => api.get("/matches/my", { params }),
  get: (id: string) => api.get(`/matches/${id}`),
  create: (data: any) => api.post("/matches", data),
  accept: (id: string) => api.patch(`/matches/${id}/accept`),
  decline: (id: string, reason?: string) =>
    api.patch(`/matches/${id}/decline`, { reason }),
  submitResult: (
    id: string,
    data: {
      score_a: number;
      score_b: number;
      played_at?: string;
      note?: string;
    },
  ) => api.patch(`/matches/${id}/result`, data),
  getUnseenResults: () => api.get("/matches/results/unseen"),
  markResultSeen: (id: string) => api.patch(`/matches/${id}/seen`),
  cancel: (id: string) => api.patch(`/matches/${id}/cancel`),
};

export const usersApi = {
  birthdaysThisMonth: () => api.get("/users/birthday/this-month"),
  searchMembers: (q: string) =>
    api.get("/users/search/members", { params: { q } }),
  sendBirthdayWish: (memberId: string, payload: { message: string }) =>
    api.post(`/users/${memberId}/birthday-wish`, payload),
};

export const notificationsApi = {
  list: (params?: any) => api.get("/notifications", { params }),
  unreadCount: () => api.get("/notifications/unread-count"),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch("/notifications/read-all"),
  delete: (id: string) => api.delete(`/notifications/${id}`),
  deleteAll: () => api.delete("/notifications"),
};

export const walletApi = {
  getMe: () => api.get("/wallet/me"),
  getTransactions: (params?: { type?: string; reference_id?: string; page?: number; limit?: number }) =>
    api.get("/wallet/me/transactions", { params }),
  getSessionBill: (txId: string) =>
    api.get(`/wallet/me/transactions/${txId}/session-bill`),
  requestTopup: (data: {
    amount: number;
    payment_method?: "transfer" | "cash";
    payment_reference?: string;
    payment_proof_url?: string;
    note?: string;
  }) => api.post("/wallet/topup", data),
  getMyTopupRequests: (params?: any) =>
    api.get("/wallet/me/topup-requests", { params }),
  payRegistration: (registrationId: string) =>
    api.post(`/wallet/registrations/${registrationId}/pay`),
  confirmGuestPayment: (
    hostRegistrationId: string,
    mode: "grouped" | "separate",
  ) =>
    api.patch(
      `/wallet/registrations/${hostRegistrationId}/confirm-guest-payment`,
      { mode },
    ),
  transfer: (data: { to_user_id: string; amount: number; note?: string }) =>
    api.post("/wallet/transfer", data),
};

export const activitiesApi = {
  list: (params?: any) => api.get("/activities", { params }),
  get: (id: string) => api.get(`/activities/${id}`),
  getMyStatus: (id: string) => api.get(`/activities/${id}/my-status`),
  registerShirtOrder: (
    id: string,
    data: {
      shirt_type_id: string;
      color_id?: string;
      gender: "nam" | "nu";
      size: string;
      quantity?: number;
      jersey_number?: string;
      print_name?: string;
    },
  ) => api.post(`/activities/${id}/register/shirt-order`, data),
  registerTournament: (
    id: string,
    data: { team_name: string; player2_user_id?: string },
  ) => api.post(`/activities/${id}/register/tournament`, data),
  registerOfflineEvent: (
    id: string,
    data: { guest_count?: number; notes?: string },
  ) => api.post(`/activities/${id}/register/offline-event`, data),
  vote: (id: string, optionIds: string[]) =>
    api.post(`/activities/${id}/vote`, { option_ids: optionIds }),
  payShirtOrder: (
    activityId: string,
    data: {
      registration_id?: string;
      method: "wallet" | "transfer" | "cash";
      payment_reference?: string;
    },
  ) => api.post(`/activities/${activityId}/register/shirt-order/payment`, data),
  payTournament: (
    id: string,
    data: {
      method: "wallet" | "transfer" | "cash";
      payment_reference?: string;
    },
  ) => api.post(`/activities/${id}/register/tournament/payment`, data),
  registerTournamentPublic: (id: string, data: any) =>
    api.post(`/activities/${id}/register/tournament/public`, data),
  payTournamentPublic: (
    registrationId: string,
    data: { method: "wallet" | "transfer" | "cash"; payment_reference?: string },
  ) => api.post(`/registrations/${registrationId}/tournament-payment`, data),
  getShirtOrderRegistrationDetail: (regId: string) =>
    api.get(`/activities/shirt-order-registrations/${regId}`, {
      skipErrorToast: true,
    } as any),
  cancelRegistration(activityId: string, registrationId?: string) {
    return api.delete(`/activities/${activityId}/register`, {
      params: {
        registration_id: registrationId,
      },
    });
  },
  updateShirtOrderQuantity: (activityId: string, regId: string, quantity: number) =>
    api.patch(`/activities/${activityId}/register/shirt-order/${regId}/quantity`, { quantity }),

  registerShirtOrderBatch: (activityId: string, items: any[]) =>
    api.post(`/activities/${activityId}/register/shirt-order/batch`, { items }),

  payShirtOrderBatch: (activityId: string, dto: any) =>
    api.post(`/activities/${activityId}/register/shirt-order/payment-batch`, dto),


  registerAndPayShirtOrderBatch: (activityId: string, dto: any) =>
    api.post(`/activities/${activityId}/register/shirt-order/batch-with-payment`, dto),

  payAdminPendingShirtOrder: (
    regId: string,
    data: { method: "wallet" | "transfer" | "cash"; payment_reference?: string },
  ) => api.post(`/activities/register/shirt-order/${regId}/admin-pending-payment`, data),

  getShirtOrderRegistrationsDetailBatch: (ids: string[]) =>
    api.get(`/activities/shirt-order-registrations/detail-batch`, {
      params: { ids: ids.join(",") },
      skipErrorToast: true,
    } as any),

  payAdminPendingShirtOrderBatch: (
    registrationIds: string[],
    data: { method: "wallet" | "transfer" | "cash"; payment_reference?: string },
  ) =>
    api.post(`/activities/register/shirt-order/admin-pending-payment-batch`, {
      registration_ids: registrationIds,
      ...data,
    }),

  cancelShirtOrderQuantity: (activityId: string, regId: string, quantity: number) =>
    api.patch(`/activities/${activityId}/register/shirt-order/${regId}/cancel-quantity`, { quantity }),

  getTournamentSchedule: (activityId: string) =>
    api.get(`/activities/${activityId}/tournament/schedule`),

  getTournamentTeams: (activityId: string) =>
    api.get(`/activities/${activityId}/tournament/teams`),

  getMatchLineups: (matchId: string) =>
    api.get(`/activities/tournament-matches/${matchId}/lineups`),

  getPointAdjustments: (activityId: string) =>
    api.get(`/activities/${activityId}/tournament/point-adjustments`),
};

//admin

export const dashboardAdminApi = {
  getStats: () => api.get("/users/dashboard"),
  getMemberTypeCounts: () => api.get("/users/member-type-counts"),
  getWalletSummary: () => api.get("/wallet/admin/summary"),
  getMonthlyFinance: (params?: { month?: number; year?: number }) =>
    api.get("/wallet/admin/monthly-finance", { params }),
  getFinanceHistory: (params?: { months?: number; year?: number }) =>
    api.get("/wallet/admin/finance-history", { params }),
  getFinanceYears: () => api.get("/wallet/admin/finance-years"),

  getTopTopups: (params?: { month?: number; year?: number; limit?: number }) =>
    api.get("/wallet/admin/top-topups", { params }),
};

export const membersAdminApi = {
  list: (params?: any) => api.get("/users", { params }),
  get: (id: string) => api.get(`/users/${id}`),
  create: (data: any) => api.post("/users", data),
  update: (id: string, data: any) => api.put(`/users/${id}`, data),
  updatePassword: (id: string, data: any) =>
    api.patch(`/users/${id}/password`, data),
  toggleActive: (id: string) => api.patch(`/users/${id}/toggle-active`),
  deletePreview: (id: string) => api.get(`/users/${id}/delete-preview`),
  delete: (id: string, body?: any) => api.delete(`/users/${id}`, { data: body }),
  export: (params?: any) =>
    api.get("/users/export", { params, responseType: "blob" }),
  searchMembers: (q: string) =>
    api.get("/users/search/members", { params: { q } }),
  searchAllMembers: (q?: string) =>
    api.get("/users/search/members/all", { params: { q } }),
  approve: (id: string) => api.patch(`/users/${id}/approve`),
  reject: (id: string) => api.patch(`/users/${id}/reject`),
  toggleProfileLock: (id: string) => api.patch(`/users/${id}/toggle-profile-lock`),
  toggleDebtBlock: (id: string) => api.patch(`/users/${id}/toggle-debt-block`),

};

export const sessionsAdminApi = {
  list: (params?: any) => api.get("/sessions", { params }),
  get: (id: string) => api.get(`/sessions/${id}`),
  create: (data: any) => api.post("/sessions", data),
  update: (id: string, data: any) => api.put(`/sessions/${id}`, data),
  updateStatus: (id: string, data: { status: string }) =>
    api.patch(`/sessions/${id}/status`, data),
  delete: (id: string) => api.delete(`/sessions/${id}`),
  getRegistrations: (id: string) => api.get(`/sessions/${id}/registrations`),
  getCost: (id: string) => api.get(`/sessions/${id}/cost`),
  finish: (id: string, data: any) => api.patch(`/sessions/${id}/finish`, data),
  complete: (id: string) => api.patch(`/sessions/${id}/complete`),
  rollbackFinish: (
    id: string,
    dto?: { refund_penalties?: boolean; email_registration_ids?: string[] },
  ) => api.patch(`/sessions/${id}/rollback-finish`, dto ?? {}),
};

export type SessionBetPerson = {
  id: string;
  full_name: string;
  avatar_url: string | null;
};

export type SessionBet = {
  id: string;
  index: number;
  status: "pending" | "pending_approval" | "finished";
  winner: "A" | "B" | null;
  /** Đội thắng do member khai báo (status = pending_approval) */
  submitted_winner: "A" | "B" | null;
  created_source: "admin" | "member";
  created_by_name: string | null;
  stake_per_player: number;
  created_at: string;
  finished_at: string | null;
  /** 2 người (2v2) hoặc 3 người (3v3) */
  team_a: SessionBetPerson[];
  team_b: SessionBetPerson[];
};

export type SessionBetLedgerRow = {
  registration_id: string;
  is_guest: boolean;
  full_name: string;
  avatar_url: string | null;
  won: number;
  lost: number;
  won_amount: number;
  lost_amount: number;
  /** dương = trả thêm, âm = được giảm */
  net: number;
};

export type SessionBetPlayer = {
  registration_id: string;
  is_guest: boolean;
  status: "pending" | "approved";
  source: "admin" | "member";
  full_name: string;
  avatar_url: string | null;
};

export type MyBetStatus = {
  status: "none" | "pending" | "approved";
  session_open: boolean;
  checked_in: boolean;
  can_request: boolean;
};

export type SessionBetsData = {
  players: SessionBetPlayer[];
  bets: SessionBet[];
  ledger: SessionBetLedgerRow[];
  finished_count: number;
  pending_count: number;
  approval_count: number;
};

export type MemberBetCandidate = {
  registration_id: string;
  full_name: string;
  avatar_url: string | null;
  is_guest: boolean;
};

export type MyBetMatch = {
  id: string;
  status: "pending" | "pending_approval" | "finished";
  winner: "A" | "B" | null;
  submitted_winner: "A" | "B" | null;
  stake_per_player: number;
  created_at: string;
  is_mine: boolean;
  team_a: string[];
  team_b: string[];
};

export const sessionBetsAdminApi = {
  list: (sessionId: string) =>
    api.get<SessionBetsData>(`/sessions/${sessionId}/bets`),
  create: (
    sessionId: string,
    data: {
      team_a_p1: string;
      team_a_p2?: string;
      team_b_p1: string;
      team_b_p2?: string;
      team_a_p3?: string;
      team_b_p3?: string;
      stake_per_player: number;
    },
  ) => api.post(`/sessions/${sessionId}/bets`, data),
  setResult: (sessionId: string, betId: string, winner: "A" | "B") =>
    api.patch(`/sessions/${sessionId}/bets/${betId}/result`, { winner }),
  cancel: (sessionId: string, betId: string) =>
    api.delete(`/sessions/${sessionId}/bets/${betId}`),
  approveBet: (sessionId: string, betId: string) =>
    api.patch(`/sessions/${sessionId}/bets/${betId}/approve`),
  rejectBet: (sessionId: string, betId: string) =>
    api.patch(`/sessions/${sessionId}/bets/${betId}/reject`),
  addPlayers: (sessionId: string, registrationIds: string[]) =>
    api.post(`/sessions/${sessionId}/bets/players`, {
      registration_ids: registrationIds,
    }),
  approvePlayer: (sessionId: string, registrationId: string) =>
    api.patch(`/sessions/${sessionId}/bets/players/${registrationId}/approve`),
  removePlayer: (sessionId: string, registrationId: string) =>
    api.delete(`/sessions/${sessionId}/bets/players/${registrationId}`),
};

export const sessionBetsMemberApi = {
  me: (sessionId: string) =>
    api.get<MyBetStatus>(`/sessions/${sessionId}/bet-player`),
  request: (sessionId: string) =>
    api.post(`/sessions/${sessionId}/bet-player`),
  cancel: (sessionId: string) =>
    api.delete(`/sessions/${sessionId}/bet-player`),
  candidates: (sessionId: string) =>
    api.get<{ my_registration_id: string; players: MemberBetCandidate[] }>(
      `/sessions/${sessionId}/bet-player/candidates`,
    ),
  myMatches: (sessionId: string) =>
    api.get<MyBetMatch[]>(`/sessions/${sessionId}/bet-player/matches`),
  createMatch: (
    sessionId: string,
    data: {
      team_a_p1: string;
      team_a_p2?: string;
      team_b_p1: string;
      team_b_p2?: string;
      team_a_p3?: string;
      team_b_p3?: string;
      stake_per_player: number;
      winner: "A" | "B";
    },
  ) => api.post(`/sessions/${sessionId}/bet-player/matches`, data),
  withdrawMatch: (sessionId: string, betId: string) =>
    api.delete(`/sessions/${sessionId}/bet-player/matches/${betId}`),
};

export const registrationsAdminApi = {
  list: (params?: any) => api.get("/registrations", { params }),
  approveRegistration: (id: string) =>
    api.patch(`/registrations/${id}/approve`),
  rejectRegistrationRequest: (id: string) =>
    api.patch(`/registrations/${id}/reject-registration`),
  confirm: (id: string, notes?: string) =>
    api.patch(`/registrations/${id}/confirm`, { notes }),
  reject: (id: string, notes?: string) =>
    api.patch(`/registrations/${id}/reject`, { notes }),
  setAmount: (id: string, amount: number) =>
    api.patch(`/registrations/${id}/amount`, { amount }),
  adminAdd: (data: any) => api.post("/registrations/admin-add", data),
  addGuest: (id: string, data: any) =>
    api.post(`/registrations/${id}/guests`, data),
  checkinPresent: (id: string) =>
    api.patch(`/registrations/${id}/checkin-present`),
  checkinAbsent: (id: string) =>
    api.patch(`/registrations/${id}/checkin-absent`),
  getAdminDetail: (id: string) => api.get(`/registrations/${id}/admin-detail`, { skipErrorToast: true } as any),
  getCheckedInSessions: (userId: string) =>
    api.get("/registrations/checked-in-sessions", { params: { user_id: userId } }),
  updateGuest: (
    id: string,
    data: { guest_full_name?: string; guest_skill_level?: string | null },
  ) => api.patch(`/registrations/${id}/guest`, data),
};

export const matchesAdminApi = {
  list: (params?: any) => api.get("/matches", { params }),
  approve: (
    id: string,
    data?: { score_a?: number; score_b?: number; note?: string },
  ) => api.patch(`/matches/${id}/approve`, data ?? {}),
  reject: (id: string, reason: string) =>
    api.patch(`/matches/${id}/reject`, { reject_reason: reason }),
  adminCreate: (data: any) => api.post("/matches/admin-create", data),
  delete: (id: string) => api.delete(`/matches/${id}`),
  rollback: (id: string) => api.patch(`/matches/${id}/rollback`),
  statusCounts: () => api.get("/matches/status-counts"),
};

export const rankingsAdminApi = {
  leaderboard: (params?: { month?: number; year?: number; view?: 'month' | 'year' }) =>
    api.get("/rankings/leaderboard", { params }),
  reviceLeaderboard: () => api.get("/rankings/revice"),
  winRate: () => api.get("/rankings/win-rate"),
  myStats: () => api.get("/rankings/my-stats"),
  rankLeaderboard: () => api.get("/rankings/rank-leaderboard"),
  myRank: () => api.get("/rankings/my-rank"),
  rankHistory: (limit?: number) =>
    api.get("/rankings/rank-history", { params: { limit } }),
  lpChart: (limit?: number) =>
    api.get("/rankings/lp-chart", { params: { limit } }),
};

export const walletAdminApi = {
  getSessionBill: (userId: string, txId: string) =>
    api.get(`/wallet/admin/users/${userId}/transactions/${txId}/session-bill`),
  getSummary: () => api.get("/wallet/admin/summary"),
  listMembers: (params?: any) => api.get("/wallet/admin/members", { params }),
  getMemberTopups: (userId: string) =>
    api.get(`/wallet/admin/users/${userId}/topups`),
  getTopupTotals: (params?: any) =>
    api.get("/wallet/admin/topup-totals", { params }),
  exportMemberReport: (userId: string) =>
    api.get(`/wallet/admin/users/${userId}/export`, { responseType: "blob" }),
  getMemberWallet: (userId: string) =>
    api.get(`/wallet/admin/users/${userId}`),
  getMemberTransactions: (userId: string, params?: any) =>
    api.get(`/wallet/admin/users/${userId}/transactions`, { params }),
  manualTopup: (userId: string, amount: number, note?: string) =>
    api.post(`/wallet/admin/users/${userId}/topup`, { amount, note }),
  manualAdjust: (userId: string, amount: number, note?: string) =>
    api.post(`/wallet/admin/users/${userId}/adjust`, { amount, note }),
  listTopupRequests: (params?: any) =>
    api.get("/wallet/admin/topup-requests", { params }),
  approveTopup: (id: string) =>
    api.patch(`/wallet/admin/topup-requests/${id}/approve`),
  rejectTopup: (id: string, reason: string) =>
    api.patch(`/wallet/admin/topup-requests/${id}/reject`, { reason }),
  getMonthlyFinance: (params?: { month?: number; year?: number }) =>
    api.get("/wallet/admin/monthly-finance", { params }),
  getFinanceHistory: (params?: { months?: number; year?: number }) =>
    api.get("/wallet/admin/finance-history", { params }),
  getFinanceYears: () => api.get("/wallet/admin/finance-years"),
  exportReport: () => api.get("/wallet/admin/export", { responseType: "blob" }),
  deleteTransactions: (userId: string, transactionIds: string[]) =>
    api.delete(`/wallet/admin/users/${userId}/transactions`, {
      data: { transaction_ids: transactionIds },
    }),

  sendDebtReminder: (userId: string) =>
    api.post(`/wallet/admin/users/${userId}/debt-reminder`),

  payOnBehalf: (
    toUserId: string,
    data: { from_user_id: string; amount: number; note?: string },
  ) => api.post(`/wallet/admin/users/${toUserId}/pay-on-behalf`, data),
  transfer: (
    fromUserId: string,
    body: { to_user_id: string; amount: number; note?: string },
  ) => api.post(`/wallet/admin/users/${fromUserId}/transfer`, body),
};

export const eventsAdminApi = {
  list: (params?: any) => api.get("/admin/activities", { params }),
  get: (id: string) => api.get(`/admin/activities/${id}`),
  create: (data: any) => api.post("/admin/activities", data),
  update: (id: string, data: any) => api.put(`/admin/activities/${id}`, data),
  updateStatus: (id: string, status: string) =>
    api.patch(`/admin/activities/${id}/status`, { status }),
  delete: (id: string) => api.delete(`/admin/activities/${id}`),
  getRegistrations: (id: string) =>
    api.get(`/admin/activities/${id}/registrations`),
  confirmShirtOrder: (regId: string) =>
    api.patch(`/admin/activities/shirt-order-registrations/${regId}/confirm`),
  markShirtOrderDeliveredBatch: (registrationIds: string[]) =>
    api.patch(`/admin/activities/shirt-order-registrations/deliver-batch`, {
      registration_ids: registrationIds,
    }),
  deductWalletShirtOrder: (regId: string) =>
    api.patch(`/admin/activities/shirt-order-registrations/${regId}/deduct-wallet`),
  removeRegistration: (type: string, regId: string) =>
    api.delete(`/admin/activities/${type}/registrations/${regId}`),
  createPoll: (data: any) => api.post("/admin/activities/polls", data),
  getPollOptions: (id: string) =>
    api.get(`/admin/activities/${id}/poll-options`),
  updatePollOptions: (id: string, options: any[]) =>
    api.put(`/admin/activities/${id}/poll-options`, { options }),
  confirmTournamentPayment: (regId: string, paymentMethod?: "transfer" | "cash") =>
    api.patch(`/admin/activities/tournament-registrations/${regId}/confirm`, {
      payment_method: paymentMethod,
    }),
  drawTeams: (id: string, data: any) =>
    api.post(`/admin/activities/${id}/tournament/draw-teams`, data),
  getTournamentTeams: (id: string) =>
    api.get(`/admin/activities/${id}/tournament/teams`),
  rejectTournamentPayment: (regId: string) =>
    api.post(`/admin/activities/tournament-registrations/${regId}/reject-payment`),
  adminAddShirtOrderRegistration: (
    activityId: string,
    data: {
      user_id?: string;
      guest_full_name?: string;
      guest_phone?: string;
      shirt_type_id: string;
      color_id?: string;
      gender: "nam" | "nu";
      size: string;
      quantity?: number;
      jersey_number?: string;
      print_name?: string;
      payment_method?: "wallet" | "transfer" | "cash";
    },
  ) =>
    api.post(
      `/admin/activities/${activityId}/shirt-order-registrations`,
      data,
    ),
  rejectShirtOrder: (regId: string) =>
    api.patch(`/admin/activities/shirt-order-registrations/${regId}/reject`),

  approveCancelRequest: (regId: string) =>
    api.patch(`/admin/activities/shirt-order-registrations/${regId}/approve-cancel`),
  rejectCancelRequest: (regId: string, reason?: string) =>
    api.patch(`/admin/activities/shirt-order-registrations/${regId}/reject-cancel`, { reason }),
  getOverview: (params?: { month?: number; year?: number }) =>
    api.get("/admin/activities/overview", { params }),
  finalizeShirtOrder: (activityId: string) =>
    api.post(`/admin/activities/${activityId}/shirt-order/finalize`),
  reopenActivity: (activityId: string) =>
    api.post(`/admin/activities/${activityId}/reopen`),
  reopenActivityWithDeadline: (activityId: string, deadline: string) =>
    api.post(`/admin/activities/${activityId}/reopen-with-deadline`, { deadline }),
  getShirtOrderRegistrationDetail: (registrationId: string) =>
    api.get(`/admin/activities/registrations/${registrationId}/detail`),
  confirmShirtOrderBatch: (ids: string[]) =>
    api.patch(`/admin/activities/shirt-order-registrations/confirm-batch`, { registration_ids: ids }),

  rejectShirtOrderBatch: (ids: string[]) =>
    api.patch(`/admin/activities/shirt-order-registrations/reject-batch`, { registration_ids: ids }),

  getShirtOrderRegistrationsDetailBatch: (ids: string[]) =>
    api.get(`/admin/activities/registrations/detail-batch`, {
      params: { ids: ids.join(",") },
      skipErrorToast: true,
    } as any),

  updateTournamentRegistration: (regId: string, data: { role?: string; level?: string | null; notes?: string }) =>
    api.patch(`/admin/activities/tournament-registrations/${regId}`, data),

  adminAddTournamentRegistration: (
    activityId: string,
    data: {
      user_id?: string;
      guest_full_name?: string;
      guest_phone?: string;
      guest_email?: string;
      guest_gender?: "nam" | "nu";
      role: "nam" | "nu";
      level?: "A" | "B+" | "B" | "C";
      notes?: string;
      payment_method?: "wallet" | "member_choice";
    },
  ) => api.post(`/admin/activities/${activityId}/tournament-registrations`, data),

  clearTournamentTeams: (id: string) =>
    api.delete(`/admin/activities/${id}/tournament/teams`),

  exportTournamentTeams: (id: string) =>
    api.get(`/admin/activities/${id}/tournament/teams/export`, {
      responseType: "blob",
    }),

  adminAddShirtOrderRegistrationBatch: (
    activityId: string,
    data: {
      user_id?: string;
      guest_full_name?: string;
      guest_phone?: string;
      items: {
        shirt_type_id: string;
        color_id?: string;
        gender: "nam" | "nu";
        size: string;
        quantity?: number;
        jersey_number?: string;
        print_name?: string;
      }[];
      payment_method?: "wallet" | "transfer" | "cash";
    },
  ) =>
    api.post(
      `/admin/activities/${activityId}/shirt-order-registrations/batch`,
      data,
    ),

  removeShirtOrderRegistrationsBatch: (ids: string[]) =>
    api.delete(`/admin/activities/shirt-order-registrations/batch`, {
      data: { registration_ids: ids },
    }),

  renameTournamentTeam: (teamId: string, name: string) =>
    api.patch(`/admin/activities/tournament-teams/${teamId}/rename`, { name }),

  generateTournamentSchedule: (id: string) =>
    api.post(`/admin/activities/${id}/tournament/generate-schedule`),
  getTournamentSchedule: (id: string) =>
    api.get(`/admin/activities/${id}/tournament/schedule`),


  setMatchSchedule: (matchId: string, scheduledAt: string | null, courtNumber?: number | null) =>
    api.patch(`/admin/activities/tournament-matches/${matchId}/schedule`, {
      scheduled_at: scheduledAt,
      court_number: courtNumber,
    }),

  setRoundSchedule: (id: string, roundNumber: number, scheduledAt: string) =>
    api.patch(
      `/admin/activities/${id}/tournament/rounds/${roundNumber}/schedule`,
      { scheduled_at: scheduledAt },
    ),

  confirmTournamentSchedule: (id: string, force?: boolean) =>
    api.post(`/admin/activities/${id}/tournament/confirm-schedule`, { force }),

  markMatchResult: (
    matchId: string,
    dto: {
      team1_score: number;
      team2_score: number;
      content_scores?: { content_id: string; label: string; score1: number; score2: number }[];
      reset_playoff?: boolean
    }
  ) => api.patch(`/admin/activities/tournament-matches/${matchId}/result`, dto),

  startMatch: (matchId: string) =>
    api.patch(`/admin/activities/tournament-matches/${matchId}/start`),

  endTournament: (id: string) =>
    api.patch(`/admin/activities/${id}/tournament/end`),

  resetTournamentResults: (id: string) =>
    api.patch(`/admin/activities/${id}/tournament/reset-results`),

  getMatchLineups: (matchId: string) =>
    api.get(`/admin/activities/tournament-matches/${matchId}/lineups`),

  upsertMatchLineup: (
    matchId: string,
    dto: { content_id: string; content_label: string; team1_player_ids: string[]; team2_player_ids: string[] },
  ) => api.put(`/admin/activities/tournament-matches/${matchId}/lineups`, dto),

  removeMatchLineup: (matchId: string, contentId: string) =>
    api.delete(`/admin/activities/tournament-matches/${matchId}/lineups/${contentId}`),

  generateNextRoundMatches: (id: string) =>
    api.post(`/admin/activities/${id}/tournament/next-round`),

  getPointAdjustments: (id: string) =>
    api.get(`/admin/activities/${id}/tournament/point-adjustments`),

  addPointAdjustment: (id: string, data: { team_id: string; delta: number; reason: string }) =>
    api.post(`/admin/activities/${id}/tournament/point-adjustments`, data),

  removePointAdjustment: (adjId: string) =>
    api.delete(`/admin/activities/tournament-point-adjustments/${adjId}`),
};


export const uploadsAdminApi = {
  upload: (file: File, folder: string = "uploads") => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post(`/admin/uploads?folder=${folder}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};

export const drinksAdminApi = {
  list: (includeInactive?: boolean) =>
    api.get("/admin/drinks", { params: { includeInactive } }),

  get: (id: string) => api.get(`/admin/drinks/${id}`),

  create: (data: { name: string; price: number; quantity?: number; file?: File }) => {
    const formData = new FormData();
    formData.append("name", data.name);
    formData.append("price", String(data.price));
    if (data.quantity !== undefined) formData.append("quantity", String(data.quantity));
    if (data.file) formData.append("file", data.file);
    return api.post("/admin/drinks", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  consume: (id: string, quantity: number) =>
    api.patch(`/admin/drinks/${id}/consume`, { quantity }),

  update: (
    id: string,
    data: { name?: string; price?: number; quantity?: number; file?: File },
  ) => {
    const formData = new FormData();
    if (data.name !== undefined) formData.append("name", data.name);
    if (data.price !== undefined) formData.append("price", String(data.price));
    if (data.quantity !== undefined) formData.append("quantity", String(data.quantity));
    if (data.file) formData.append("file", data.file);
    return api.patch(`/admin/drinks/${id}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  restock: (id: string, quantity: number, note?: string) =>
    api.patch(`/admin/drinks/${id}/stock`, { quantity, note }),

  toggleActive: (id: string) => api.patch(`/admin/drinks/${id}/toggle-active`),

  delete: (id: string) => api.delete(`/admin/drinks/${id}`),
};


export const guestShirtOrderApi = {
  getActivity: (id: string) => api.get(`/activities/${id}/public`),
  checkJerseyNumber: (id: string, number: string) =>
    api.get(`/activities/${id}/shirt-order/check-number`, {
      params: { number },
    }),
  submitOrder: (id: string, data: any) =>
    api.post(`/activities/${id}/register/shirt-order/guest-cart`, data),
  uploadPaymentProof: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post(`/uploads/public?folder=payment-proofs`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};


export const handbookAdminApi = {
  tree: () => api.get("/admin/handbook-pages/tree"),
  list: () => api.get("/admin/handbook-pages"),
  get: (id: string) => api.get(`/admin/handbook-pages/${id}`),
  create: (data: any) => api.post("/admin/handbook-pages", data),
  update: (id: string, data: any) => api.patch(`/admin/handbook-pages/${id}`, data),
  delete: (id: string) => api.delete(`/admin/handbook-pages/${id}`),
  reorder: (orderedIds: string[], parent_id?: string | null) =>
    api.patch("/admin/handbook-pages/reorder", { orderedIds, parent_id }),
};

export const handbookPublicApi = {
  tree: () => api.get("/handbook-pages"),
};


export const feedbackApi = {
  send: (message: string, image_url?: string) =>
    api.post('/feedback', { message, image_url }),
  uploadImage: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post('/feedback/upload-image', formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  getMine: () => api.get('/feedback/me'),

  listAdmin: (params?: { search?: string; status?: 'all' | 'read' | 'unread'; page?: number; limit?: number }) =>
    api.get('/feedback/admin', { params }),
  getUserThread: (userId: string) => api.get(`/feedback/admin/user/${userId}`),
  markAllRead: (userId: string) => api.patch(`/feedback/admin/user/${userId}/read`),
  markRead: (id: string) => api.patch(`/feedback/admin/${id}/read`),
  deleteFeedback: (id: string) => api.delete(`/feedback/admin/${id}`),
  getUnreadCount: () => api.get('/feedback/admin/unread-count'),
};


export const fundApi = {
  getSummary: (month?: number, year?: number) =>
    api.get("/fund/summary", { params: { month, year } }),

  listTransactions: (params?: {
    type?: "thu" | "chi";
    category?: "phat" | "dong_gop" | "tai_tro" | "mua_sam" | "tiec_team" | "chi_khac";
    status?: "pending" | "approved" | "rejected" | "reversed";
    payment_status?: "awaiting_choice" | "submitted" | "confirmed" | "rejected";
    search?: string;
    month?: number;
    year?: number;
    session_id?: string;
    deducted_member_id?: string;
    page?: number;
    limit?: number;
  }) => api.get("/fund/transactions", { params }),

  createTransaction: (data: {
    type: "thu" | "chi";
    category: "phat" | "dong_gop" | "tai_tro" | "mua_sam" | "tiec_team" | "chi_khac";
    title: string;
    description?: string;
    amount: number;
    deduct_from_member_id?: string;
    payment_method?: "wallet" | "member_choice";
    session_id?: string;
  }) => api.post("/fund/transactions", data),

  requestTransaction: (data: {
    type: "thu" | "chi";
    category: "phat" | "dong_gop" | "tai_tro" | "mua_sam" | "tiec_team" | "chi_khac";
    title: string;
    description?: string;
    amount: number;
    session_id?: string;
  }) => api.post("/fund/transactions/request", data),

  approve: (id: string) => api.post(`/fund/transactions/${id}/approve`),
  reject: (id: string, reason: string) => api.post(`/fund/transactions/${id}/reject`, { reason }),
  remove: (id: string) => api.delete(`/fund/transactions/${id}`),
  cancel: (id: string) => api.post(`/fund/${id}/cancel`),
  exportReport: (month?: number, year?: number) =>
    api.get("/fund/export", { params: { month, year }, responseType: "blob" }),

  getMyContributions: (params?: {
    category?: "phat" | "dong_gop" | "tai_tro" | "mua_sam" | "tiec_team" | "chi_khac";
    payment_status?: "awaiting_choice" | "submitted" | "confirmed" | "rejected";
    page?: number;
    limit?: number;
  }) => api.get("/fund/contributions/my", { params }),

  contributeSelf: (data: {
    category: "dong_gop" | "tai_tro";
    title: string;
    description?: string;
    amount: number;
    method: "wallet" | "bank_transfer" | "cash";
    payment_reference?: string;
    payment_proof_url?: string;
  }) => api.post("/fund/contribute", data),

  submitContributionPayment: (
    id: string,
    data: { method: "wallet" | "bank_transfer" | "cash"; payment_reference?: string; payment_proof_url?: string },
  ) => api.post(`/fund/contributions/${id}/payment`, data),

  confirmContribution: (id: string, notes?: string) =>
    api.post(`/fund/contributions/${id}/confirm`, { notes }),

  rejectContribution: (id: string, reason: string) =>
    api.post(`/fund/contributions/${id}/reject`, { reason }),

  listPendingConfirmations: (params?: { page?: number; limit?: number }) =>
    api.get("/fund/transactions", { params: { ...params, payment_status: "submitted" } }),

  createPenalty: (data: {
    session_id?: string;
    deduct_from_member_id: string;
    penalty_type: "late_early" | "special" | "other";
    amount: number;
    title: string;
    description?: string;
    payment_method?: "wallet" | "member_choice";
  }) =>
    api.post("/fund/penalties", {
      type: "thu",
      category: "phat",
      title: data.title,
      description: data.description,
      amount: data.amount,
      deduct_from_member_id: data.deduct_from_member_id,
      payment_method: data.payment_method,
      session_id: data.session_id,
      penalty_type: data.penalty_type,
    }),

  listPenalties: (params?: {
    session_id?: string;
    deducted_member_id?: string;
    status?: "pending" | "approved" | "rejected" | "reversed";
    payment_status?: "awaiting_choice" | "submitted" | "confirmed" | "rejected";
    search?: string;
    month?: number;
    year?: number;
    page?: number;
    limit?: number;
  }) => api.get("/fund/penalties", { params }),

  getPenaltiesFundSummary: () => api.get("/fund/penalties/fund-summary"),

  getPendingPenaltyConfirmations: () => api.get("/fund/penalties/pending-confirmations"),

  getPenaltiesBySession: (sessionId: string) =>
    api.get(`/fund/penalties/session/${sessionId}`),

  retryPenaltyWalletDeduction: (id: string) =>
    api.post(`/fund/penalties/${id}/retry-wallet`),

  confirmPenaltyPayment: (id: string, notes?: string) =>
    api.post(`/fund/penalties/${id}/confirm`, { notes }),

  rejectPenaltyPayment: (id: string, reason: string) =>
    api.post(`/fund/penalties/${id}/reject`, { reason }),

  processExpiredPenalties: () => api.post("/fund/penalties/process-expired"),

  removePenalty: (id: string) => api.delete(`/fund/penalties/${id}`),

  // MEMBER
  getMyPenalties: (params?: {
    payment_status?: "awaiting_choice" | "submitted" | "confirmed" | "rejected";
    page?: number;
    limit?: number;
  }) => api.get("/fund/penalties/me", { params }),

  getPenaltyById: (id: string) =>
    api.get(`/fund/penalties/${id}`, { skipErrorToast: true } as any),

  submitPenaltyPayment: (
    id: string,
    data: { method: "wallet" | "bank_transfer" | "cash"; payment_reference?: string; payment_proof_url?: string },
  ) => api.post(`/fund/penalties/${id}/submit-payment`, data),

  getTopPenalizedMembers: (params?: { month?: number; year?: number; limit?: number }) =>
    api.get("/fund/penalties/top-members", { params }),
};


export const notificationsAdminApi = {
  list: (unread?: boolean) =>
    api.get("/admin/notifications", { params: { unread: unread ? "true" : undefined } }),
  unreadCount: () => api.get("/admin/notifications/unread-count"),
  markRead: (id: string) => api.patch(`/admin/notifications/${id}/read`),
  markAllRead: () => api.patch("/admin/notifications/read-all"),
  delete: (id: string) => api.delete(`/admin/notifications/${id}`),
  deleteAll: () => api.delete("/admin/notifications"),
  resolve: (id: string, action: "approved" | "rejected") =>
    api.patch(`/admin/notifications/${id}/resolve`, { action }),
};


export const pushApi = {
  subscribe: (sub: PushSubscriptionJSON) => api.post("/push/subscribe", sub),
  unsubscribe: (endpoint: string) => api.post("/push/unsubscribe", { endpoint }),
};

export const userDrinksApi = {
  getMyInventory: () => api.get("/users/me/drinks"),
  getMyHistory: (params?: { page?: number; limit?: number }) =>
    api.get("/users/me/drinks/history", { params }),
  gift: (data: { drink_id: string; to_user_id: string; quantity: number; note?: string }) =>
    api.post("/users/me/drinks/gift", data),
  selfAdd: (data: { drink_id: string; quantity: number; note?: string }) =>
    api.post("/users/me/drinks/self-add", data),
  selfDeduct: (data: { drink_id: string; quantity: number; note?: string }) =>
    api.post("/users/me/drinks/self-deduct", data),
  sendToClub: (data: { drink_id: string; quantity: number; note?: string }) =>
    api.post("/users/me/drinks/send-to-club", data),
  getMyRequests: (params?: { page?: number; limit?: number }) =>
    api.get("/users/me/drinks/requests", { params }),
};

export const drinksApi = {
  list: () => api.get("/drinks"),
};

export const userDrinksAdminApi = {
  getInventory: (userId: string) => api.get(`/users/${userId}/drinks`),
  getHistory: (userId: string, params?: { page?: number; limit?: number }) =>
    api.get(`/users/${userId}/drinks/history`, { params }),
  grant: (userId: string, data: { drink_id: string; quantity: number; note?: string }) =>
    api.post(`/users/${userId}/drinks/grant`, data),
  deduct: (userId: string, data: { drink_id: string; quantity: number; note?: string }) =>
    api.post(`/users/${userId}/drinks/deduct`, data),

  getOverviewStats: () => api.get("/users/drinks/overview/stats"),
  getOverviewMembers: (params?: { search?: string; page?: number; limit?: number }) =>
    api.get("/users/drinks/overview/members", { params }),
  getOverviewHistory: (params?: { page?: number; limit?: number; type?: string; search?: string }) =>
    api.get("/users/drinks/overview/history", { params }),
  deleteOverviewHistory: (ids: string[]) =>
    api.delete("/users/drinks/overview/history", { data: { ids } }),
  getRequests: (params?: { status?: string; page?: number; limit?: number }) =>
    api.get("/users/drinks/requests", { params }),
  getPendingRequestsCount: () => api.get("/users/drinks/requests/pending-count"),
  approveRequest: (id: string) => api.patch(`/users/drinks/requests/${id}/approve`),
  rejectRequest: (id: string, reason?: string) =>
    api.patch(`/users/drinks/requests/${id}/reject`, { reason }),
  transfer: (userId: string, data: { to_user_id: string; drink_id: string; quantity: number; note?: string }) =>
    api.post(`/users/${userId}/drinks/transfer`, data),

  getDrinksBreakdown: () => api.get(`/users/drinks/overview/breakdown`),
  getMembersOwningDrink: (drinkId: string, params: { search?: string; page?: number; limit?: number }) =>
    api.get(`/users/drinks/overview/by-drink/${drinkId}/members`, { params }),
};

export const clubDrinksAdminApi = {
  getStock: () => api.get("/admin/club-drinks"),

  restock: (payload: { drink_id: string; quantity: number; note?: string }) =>
    api.post("/admin/club-drinks/restock", payload),

  consume: (payload: { drink_id: string; quantity: number; note?: string }) =>
    api.post("/admin/club-drinks/consume", payload),
};

export const locationsAdminApi = {
  list: (includeInactive?: boolean) =>
    api.get("/locations", { params: { includeInactive } }),
  create: (data: { name: string; address?: string }) => api.post("/locations", data),
  update: (id: string, data: { name?: string; address?: string; is_active?: boolean }) =>
    api.put(`/locations/${id}`, data),
  delete: (id: string) => api.delete(`/locations/${id}`),
};

export const announcementsAdminApi = {
  list: (params?: { status?: string; page?: number; limit?: number }) =>
    api.get("/admin/announcements", { params }),
  get: (id: string) => api.get(`/admin/announcements/${id}`),
  create: (data: {
    title: string;
    message: string;
    audience: "all" | "selected";
    recipient_ids?: string[];
    action: "draft" | "schedule" | "send_now";
    scheduled_at?: string;
  }) => api.post("/admin/announcements", data),
  update: (
    id: string,
    data: {
      title: string;
      message: string;
      audience: "all" | "selected";
      recipient_ids?: string[];
      action: "draft" | "schedule" | "send_now";
      scheduled_at?: string;
    },
  ) => api.put(`/admin/announcements/${id}`, data),
  sendNow: (id: string) => api.post(`/admin/announcements/${id}/send`),
  unschedule: (id: string) => api.post(`/admin/announcements/${id}/unschedule`),
  remove: (id: string) => api.delete(`/admin/announcements/${id}`),
};


export const diningApi = {
  my: () => api.get("/dining/my"),
  open: () => api.get("/dining/open"),
  register: (id: string) => api.post(`/dining/${id}/register`),
  cancelRegistration: (id: string) => api.delete(`/dining/${id}/register`),
  get: (id: string) => api.get(`/dining/${id}`),
  payWallet: (pid: string) => api.post(`/dining/participants/${pid}/pay-wallet`),
  submitPayment: (
    pid: string,
    data: { method: "bank_transfer" | "cash"; payment_reference?: string },
  ) => api.patch(`/dining/participants/${pid}/submit-payment`, data),
};

export const diningAdminApi = {
  list: () => api.get("/dining"),
  create: (data: any) => api.post("/dining", data),
  get: (id: string) => api.get(`/dining/${id}`),
  update: (id: string, data: any) => api.put(`/dining/${id}`, data),
  delete: (id: string) => api.delete(`/dining/${id}`),
  addParticipants: (id: string, data: { user_ids?: string[]; guest_full_name?: string }) =>
    api.post(`/dining/${id}/participants`, data),
  removeParticipant: (pid: string) => api.delete(`/dining/participants/${pid}`),
  split: (id: string) => api.patch(`/dining/${id}/split`),
  reopen: (id: string) => api.patch(`/dining/${id}/reopen`),
  settle: (pid: string, method: "wallet" | "bank_transfer" | "cash") =>
    api.patch(`/dining/participants/${pid}/settle`, { method }),
  rejectSubmission: (pid: string) => api.patch(`/dining/participants/${pid}/reject-submission`),
  issueBill: (id: string, data: {
    total_bill: number;
    amounts: { participant_id: string; amount: number; settle_method?: "wallet" | "bank_transfer" | "cash" }[];
  }) => api.patch(`/dining/${id}/issue-bill`, data),
  receipt: (pid: string) => api.get(`/dining/participants/${pid}/receipt`),
  approveRegistration: (pid: string) => api.patch(`/dining/participants/${pid}/approve`),
  rejectRegistration: (pid: string) => api.patch(`/dining/participants/${pid}/reject-registration`),
};




// Hàm send() theo thời gian thực đang tự động chuyển sang sử dụng REST API. Cơ chế này sẽ bị loại bỏ trong tương lai. Vui lòng sử dụng trực tiếp httpSend() để gửi dữ liệu qua REST.