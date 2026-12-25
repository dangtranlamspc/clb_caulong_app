"use client";
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  
  Calculator,
  Send,
  Divide,
  Wallet,
  Trash2,
  Plus,
  AlertTriangle,
  Mail,
  Check,
  Swords,
  Moon,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  sessionsAdminApi,
  drinksAdminApi,
  sessionBetsAdminApi,
  type SessionBetsData,
} from "@/lib/api";
import { MorphButton } from "@/components/effect-button/MorphButton";
import PenaltyModal from "@/components/admin/wallet/PenaltyModal";
import SessionPenaltiesCard, {
  SessionPenaltiesCardHandle,
} from "@/components/admin/sessions/SessionPenaltiesCard";
import { useNavLoadingStore } from "@/store/nav-loading.store";
import { CustomSelect } from "@/components/admin/sessions/CustomSelect";
import BackButton from "@/components/common/BackButton";

interface CourtItem {
  id: string;
  name: string;
  minutes: number;
  pricePerHour: number;
}

interface OtherFeeItem {
  id: string;
  amount: number;
  note: string;
  drinkId?: string | null;
  quantity?: number;
  quantityInput?: string;
  deductStock?: boolean;
}

interface Drink {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image_url?: string | null;
  is_active?: boolean;
}

let courtIdCounter = 0;

function newCourtId() {
  courtIdCounter += 1;
  return `court_${Date.now()}_${courtIdCounter}`;
}

let otherFeeItemIdCounter = 0;

function newOtherFeeItemId() {
  otherFeeItemIdCounter += 1;
  return `fee_${Date.now()}_${otherFeeItemIdCounter}`;
}

function emptyOtherFeeItem(): OtherFeeItem {
  return {
    id: newOtherFeeItemId(),
    amount: 0,
    note: "",
    drinkId: null,
    quantity: 1,
    quantityInput: "1",
    deductStock: false,
  };
}

/* sân mới lấy số kế tiếp: Sân 1, Sân 2, ... (không trùng khi đã xóa sân ở giữa) */
function newCourt(list: CourtItem[], pricePerHour = 0): CourtItem {
  const last = list.reduce((max, c) => {
    const n = Number(/^Sân\s*(\d+)$/i.exec(c.name.trim())?.[1] ?? 0);
    return Math.max(max, n);
  }, 0);
  return {
    id: newCourtId(),
    name: `Sân ${Math.max(last, list.length) + 1}`,
    minutes: 0,
    pricePerHour,
  };
}

function courtTotal(c: CourtItem): number {
  const hours = (Number(c.minutes) || 0) / 60;
  return Math.round((Number(c.pricePerHour) || 0) * hours);
}

function fmt(n: number) {
  return new Intl.NumberFormat("vi-VN").format(n) + "đ";
}

function formatNumberInput(n: number): string {
  if (!n) return "";
  return n.toLocaleString("vi-VN");
}

function parseNumberInput(raw: string): number {
  const digits = raw.replace(/\D/g, "");
  return digits ? parseInt(digits, 10) : 0;
}

/* khung nổi cho các dòng tổng: chỉ viền + bóng, không đổi nền */
const TOTAL_BOX =
  "flex justify-between gap-3 rounded-xl border border-[var(--border-strong)] px-3 py-2.5 text-sm font-semibold text-[var(--text)] shadow-[0_4px_12px_rgba(0,0,0,0.14)]";

/* bản chữ lớn hơn cho các dòng tổng quan trọng */
const TOTAL_BOX_LG = TOTAL_BOX.replace("text-sm font-semibold", "items-center text-base font-bold");

type WalletMode = "member_choice" | "grouped" | "separate" | "custom";

export default function SessionFinishPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const router = useRouter();
  const [session, setSession] = useState<any>(null);
  const [registrations, setRegs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [betData, setBetData] = useState<SessionBetsData | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitPhase, setSubmitPhase] = useState<
    "idle" | "loading" | "success"
  >("idle");

  const [courts, setCourts] = useState<CourtItem[]>(() => [newCourt([])]);

  const [emailIds, setEmailIds] = useState<Set<string>>(new Set());

  const [drinks, setDrinks] = useState<Drink[]>([]);

  const startNavLoading = useNavLoadingStore((s) => s.start);

  const courtFee = courts.reduce((sum, c) => sum + courtTotal(c), 0);

  const [shuttleCount, setShuttleCount] = useState(0);
  const [shuttlePrice, setShuttlePrice] = useState(0);

  const [amounts, setAmounts] = useState<Record<string, number>>({});
  const [guestAmounts, setGuestAmounts] = useState<Record<string, number>>({});
  const [otherFeeItems, setOtherFeeItems] = useState<
    Record<string, OtherFeeItem[]>
  >({});

  // Chi phí sau 22h: nhập chung (tiền sân + số bông × giá bông), chia đều cho người được bấm nút mặt trăng
  const [lateCourts, setLateCourts] = useState<CourtItem[]>(() => [newCourt([])]);
  const lateCourtFee = lateCourts.reduce((sum, c) => sum + courtTotal(c), 0);
  const [lateShuttleCount, setLateShuttleCount] = useState(0);
  const [lateShuttlePrice, setLateShuttlePrice] = useState(0);
  const [lateIds, setLateIds] = useState<Set<string>>(new Set());
  // Số admin sửa tay cho từng người (ưu tiên hơn số tự chia đều)
  const [lateCourtManual, setLateCourtManual] = useState<Record<string, number>>({});
  const [lateShuttleManual, setLateShuttleManual] = useState<Record<string, number>>({});

  const [walletDeductIds, setWalletDeductIds] = useState<Set<string>>(
    new Set(),
  );

  const [lockedIds, setLockedIds] = useState<Set<string>>(new Set());

  // const [walletModes, setWalletModes] = useState<
  //   Record<string, "member_choice" | "grouped" | "separate">
  // >({});

  const [walletModes, setWalletModes] = useState<Record<string, WalletMode>>({});

  const [groupedGuestIds, setGroupedGuestIds] = useState<Record<string, Set<string>>>({});

  const [penaltyTarget, setPenaltyTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const penaltiesCardRef = useRef<SessionPenaltiesCardHandle>(null);

  // const setWalletMode = (
  //   registrationId: string,
  //   mode: "member_choice" | "grouped" | "separate",
  // ) => {
  //   setWalletModes((prev) => ({ ...prev, [registrationId]: mode }));
  // };

  const setWalletMode = (registrationId: string, mode: WalletMode) => {
    setWalletModes((prev) => ({ ...prev, [registrationId]: mode }));
    if (mode === "custom") {
      // mặc định tick tất cả, admin bỏ tick người muốn tách
      setGroupedGuestIds((prev) =>
        prev[registrationId]
          ? prev
          : {
            ...prev,
            [registrationId]: new Set(
              registrations
                .filter((r) => r.host_registration_id === registrationId)
                .map((r) => r.id),
            ),
          },
      );
    }
  };

  const toggleGroupedGuest = (hostId: string, guestId: string) => {
    setGroupedGuestIds((prev) => {
      const next = new Set(prev[hostId] ?? []);
      if (next.has(guestId)) next.delete(guestId);
      else next.add(guestId);
      return { ...prev, [hostId]: next };
    });
  };

  const isGuestGrouped = (hostId: string, guestId: string) => {
    const mode = walletModes[hostId] ?? "grouped";
    if (mode === "grouped") return true;
    if (mode === "custom") return groupedGuestIds[hostId]?.has(guestId) ?? false;
    return false;
  };

  const paysSeparately = (hostId: string, guestId: string) => {
    const mode = walletModes[hostId] ?? "grouped";
    return (
      mode === "separate" ||
      (mode === "custom" && !isGuestGrouped(hostId, guestId))
    );
  };

  const effectiveQuantity = (item: OtherFeeItem) =>
    item.quantity && item.quantity >= 1 ? item.quantity : 1;

  const effectiveAmount = (item: OtherFeeItem) => {
    if (item.drinkId) {
      const drink = drinks.find((d) => d.id === item.drinkId);
      if (drink) return drink.price * effectiveQuantity(item);
    }
    return Number(item.amount) || 0;
  };

  const otherFeeSum = (regId: string) =>
    (otherFeeItems[regId] ?? []).reduce((s, i) => s + effectiveAmount(i), 0);

  const otherFeeNoteJoined = (regId: string) => {
    const items = (otherFeeItems[regId] ?? []).filter(
      (i) => effectiveAmount(i) > 0 || i.note.trim(),
    );
    if (items.length === 0) return undefined;

    return items
      .map((i) => {
        const amountText = fmt(effectiveAmount(i));
        const label = i.drinkId
          ? `${i.note.trim() || "Nước"} x${effectiveQuantity(i)}`
          : i.note.trim();
        return label ? `${amountText} - ${label}` : amountText;
      })
      .join("\n");
  };

  const handleQuantityBlur = (regId: string, itemId: string) => {
    setOtherFeeItems((prev) => ({
      ...prev,
      [regId]: (prev[regId] ?? []).map((i) => {
        if (i.id !== itemId) return i;
        if (i.quantity && i.quantity >= 1) return i;
        const drink = i.drinkId ? drinks.find((d) => d.id === i.drinkId) : null;
        return {
          ...i,
          quantity: 1,
          quantityInput: "1",
          amount: drink ? drink.price * 1 : i.amount,
        };
      }),
    }));
  };

  const addOtherFeeItem = (regId: string) => {
    setOtherFeeItems((prev) => ({
      ...prev,
      [regId]: [...(prev[regId] ?? []), emptyOtherFeeItem()],
    }));
  };

  const removeOtherFeeItem = (regId: string, itemId: string) => {
    setOtherFeeItems((prev) => {
      const items = prev[regId] ?? [];
      if (items.length <= 1) return prev;
      return { ...prev, [regId]: items.filter((i) => i.id !== itemId) };
    });
  };


  const isMailEligible = (r: any) => {
    if (!r.host_registration_id) {
      return r.is_guest;
    }
    // const host = registrations.find((h) => h.id === r.host_registration_id);
    // if (host?.is_guest) return false;
    // return (
    //   walletDeductIds.has(host?.id) &&
    //   (walletModes[host?.id] ?? "grouped") === "separate"
    // );

    const host = registrations.find((h) => h.id === r.host_registration_id);
    if (host?.is_guest) return false;
    return !!host && walletDeductIds.has(host.id) && paysSeparately(host.id, r.id);
  };

  const eligibleRegs = registrations.filter(isMailEligible);
  const mailAll = eligibleRegs.length > 0 && eligibleRegs.every((r) => emailIds.has(r.id));

  const toggleMailAll = () => {
    if (mailAll) {
      setEmailIds((prev) => {
        const next = new Set(prev);
        eligibleRegs.forEach((r) => next.delete(r.id));
        return next;
      });
    } else {
      setEmailIds((prev) => {
        const next = new Set(prev);
        eligibleRegs.forEach((r) => next.add(r.id));
        return next;
      });
    }
  };

  const toggleEmailFor = (registrationId: string) => {
    setEmailIds((prev) => {
      const next = new Set(prev);
      if (next.has(registrationId)) next.delete(registrationId);
      else next.add(registrationId);
      return next;
    });
  };

  const updateOtherFeeItem = (
    regId: string,
    itemId: string,
    field: "amount" | "note" | "drinkId" | "quantity" | "deductStock",
    value: string | number | boolean,
  ) => {
    setOtherFeeItems((prev) => ({
      ...prev,
      [regId]: (prev[regId] ?? []).map((i) => {
        if (i.id !== itemId) return i;

        if (field === "drinkId") {
          const drinkId = (value as string) || null;
          if (!drinkId) {
            return {
              ...i,
              drinkId: null,
              deductStock: false,
              amount: 0,
              note: "",
            };
          }
          const drink = drinks.find((d) => d.id === drinkId);
          const qty = i.quantity && i.quantity > 0 ? i.quantity : 1;
          return {
            ...i,
            drinkId,
            quantity: qty,
            quantityInput: String(qty),
            note: drink?.name ?? i.note,
            amount: (drink?.price ?? 0) * qty,
          };
        }

        if (field === "quantity") {
          const raw = String(value);
          const numeric = raw === "" ? 0 : parseInt(raw, 10) || 0;
          if (i.drinkId) {
            const drink = drinks.find((d) => d.id === i.drinkId);
            return {
              ...i,
              quantity: numeric,
              quantityInput: raw,
              amount: (drink?.price ?? 0) * numeric,
            };
          }
          return { ...i, quantity: numeric, quantityInput: raw };
        }

        if (field === "deductStock") {
          return { ...i, deductStock: value as boolean };
        }

        return { ...i, [field]: value };
      }),
    }));
  };

  useEffect(() => {
    if (!id) return;
    Promise.all([
      sessionsAdminApi.get(id),
      sessionsAdminApi.getRegistrations(id),
    ])
      .then(([{ data: s }, { data: r }]) => {
        setSession(s);
        if (Array.isArray(s.court_breakdown) && s.court_breakdown.length > 0) {
          setCourts(
            s.court_breakdown.map((c: any) => ({
              id: newCourtId(),
              name: c.name ?? "",
              minutes: c.minutes ?? 0,
              pricePerHour: c.price_per_hour ?? 0,
            })),
          );
        } else {
          setCourts([newCourt([], s.court_fee ?? 0)]);
        }
        if (Array.isArray(s.late_court_breakdown) && s.late_court_breakdown.length > 0) {
          setLateCourts(
            s.late_court_breakdown.map((c: any) => ({
              id: newCourtId(),
              name: c.name ?? "",
              minutes: c.minutes ?? 0,
              pricePerHour: c.price_per_hour ?? 0,
            })),
          );
        }
        setShuttleCount(s.shuttle_count ?? 0);
        setShuttlePrice(s.shuttle_price ?? 0);

        const confirmed = r.filter(
          (reg: any) => reg.participation_status !== "declined",
        );
        setRegs(confirmed);

        const priceMale = s.price_male ?? s.price_per_slot ?? 0;
        const priceFemale = s.price_female ?? s.price_per_slot ?? 0;

        const hosts = confirmed.filter((reg: any) => !reg.host_registration_id);
        const guests = confirmed.filter(
          (reg: any) => !!reg.host_registration_id,
        );

        const initAmounts: Record<string, number> = {};
        hosts.forEach((h: any) => {
          const hostGender = h.is_guest ? h.guest_gender : h.users?.gender;
          const hostDefault = hostGender === "female" ? priceFemale : priceMale;
          initAmounts[h.id] = h.base_amount ?? h.amount_override ?? hostDefault;
        });
        setAmounts(initAmounts);

        const initGuestAmounts: Record<string, number> = {};
        guests.forEach((g: any) => {
          const gGender = g.guest_gender;
          initGuestAmounts[g.id] =
            g.base_amount ?? (gGender === "female" ? priceFemale : priceMale);
        });
        setGuestAmounts(initGuestAmounts);

        const initOtherFeeItems: Record<string, OtherFeeItem[]> = {};
        confirmed.forEach((reg: any) => {
          initOtherFeeItems[reg.id] = reg.other_fee_amount
            ? [
              {
                ...emptyOtherFeeItem(),
                amount: reg.other_fee_amount,
                note: reg.other_fee_note ?? "",
              },
            ]
            : [emptyOtherFeeItem()];
        });
        setOtherFeeItems(initOtherFeeItems);

        // Mở lại buổi: khôi phục phần sau 22h đã lưu riêng trên từng đăng ký
        const initLateIds = new Set<string>();
        const initLateCourt: Record<string, number> = {};
        const initLateShuttle: Record<string, number> = {};
        confirmed.forEach((reg: any) => {
          const c = reg.late_court_amount ?? 0;
          const sh = reg.late_shuttle_amount ?? 0;
          if (c + sh > 0) {
            initLateIds.add(reg.id);
            initLateCourt[reg.id] = c;
            initLateShuttle[reg.id] = sh;
          }
        });
        setLateIds(initLateIds);
        setLateCourtManual(initLateCourt);
        setLateShuttleManual(initLateShuttle);
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!id) return;
    sessionBetsAdminApi
      .list(id)
      .then(({ data }) => setBetData(data))
      .catch((err: any) => {
        console.error("[SessionFinishPage] Không tải được dữ liệu đánh độ:", err);
      });
  }, [id]);

  useEffect(() => {
    drinksAdminApi
      .list()
      .then(({ data }: any) => {
        setDrinks((data ?? []).filter((d: Drink) => d.is_active !== false));
      })
      .catch((err: any) => {
        console.error("[SessionFinishPage] Không tải được danh sách nước:", err);
      });
  }, []);

  const shuttleCost = shuttleCount * shuttlePrice;
  const splittableCost = courtFee + shuttleCost;
  const totalOtherFees = Object.values(otherFeeItems).reduce(
    (sum, items) => sum + items.reduce((s, i) => s + effectiveAmount(i), 0),
    0,
  );

  const nameOfReg = (r: any) =>
    r.is_guest ? r.guest_full_name : r.users?.full_name;

  const lateShuttleFee = lateShuttleCount * lateShuttlePrice;
  const lateSelected = registrations.filter((r) => lateIds.has(r.id));

  const splitEvenly = (total: number, ids: string[]) => {
    const out: Record<string, number> = {};
    if (total <= 0 || ids.length === 0) return out;
    const base = Math.floor(total / ids.length);
    let rem = total - base * ids.length;
    ids.forEach((id) => {
      out[id] = base + (rem > 0 ? 1 : 0);
      if (rem > 0) rem -= 1;
    });
    return out;
  };
  const lateSelectedIds = lateSelected.map((r) => r.id);
  const lateCourtShares = splitEvenly(lateCourtFee, lateSelectedIds);
  const lateShuttleShares = splitEvenly(lateShuttleFee, lateSelectedIds);

  const lateCourtOf = (regId: string) =>
    lateCourtManual[regId] ?? lateCourtShares[regId] ?? 0;
  const lateShuttleOf = (regId: string) =>
    lateShuttleManual[regId] ?? lateShuttleShares[regId] ?? 0;
  const lateOf = (regId: string) => lateCourtOf(regId) + lateShuttleOf(regId);
  const totalLate = registrations.reduce((s, r) => s + lateOf(r.id), 0);

  const resetLateManual = () => {
    setLateCourtManual({});
    setLateShuttleManual({});
  };

  const toggleLateId = (regId: string) => {
    // bỏ số sửa tay của người này để số chia đều được tính lại
    setLateCourtManual((prev) => {
      const { [regId]: _omit, ...rest } = prev;
      return rest;
    });
    setLateShuttleManual((prev) => {
      const { [regId]: _omit, ...rest } = prev;
      return rest;
    });
    setLateIds((prev) => {
      const next = new Set(prev);
      if (next.has(regId)) next.delete(regId);
      else next.add(regId);
      return next;
    });
  };

  const totalCost = splittableCost + totalOtherFees + totalLate;

  const hostRows = registrations.filter((r) => !r.host_registration_id);
  const guestsOf = (hostId: string) =>
    registrations.filter((r) => r.host_registration_id === hostId);

  // Tiền đánh độ (dương = trả thêm, âm = được giảm). Backend tự cộng/trừ khi kết thúc,
  // ở đây chỉ để admin xem trước nên KHÔNG đưa vào amounts gửi lên.
  const betNetOf = (regId: string): number =>
    betData?.ledger.find((l) => l.registration_id === regId)?.net ?? 0;
  const withBet = (regId: string, base: number) =>
    Math.max(0, base + betNetOf(regId));
  // thắng độ vượt chi phí buổi -> phần dư trả lại (member được tick Ví: cộng ví, còn lại: chuyển khoản)
  const renderTotals = (reg: any, cost: number) => {
    const bet = betNetOf(reg.id);
    const total = cost + bet;
    const box =
      "flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 whitespace-nowrap";
    const label = "text-xs font-medium text-[var(--text-faint)]";
    const value = "text-base font-bold text-[var(--text)]";
    return (
      <div className="flex flex-col items-end gap-1.5">
        <div className="flex flex-wrap justify-end gap-1.5">
          <div className={box}>
            <span className={label}>{bet ? "Tổng chi phí" : "Tổng thu"}</span>
            <span className={value}>{fmt(cost)}</span>
          </div>
          {!!bet && (
            <div
              className={`${box} text-sm font-bold ${bet > 0 ? "text-[var(--danger)]" : "text-[var(--success)]"}`}
              title="Tiền đánh độ đã ghi nhận"
            >
              {bet > 0 ? "Thua độ +" : "Thắng độ −"}
              {fmt(Math.abs(bet))}
            </div>
          )}
        </div>
        {!!bet && total >= 0 && (
          <div className={box}>
            <span className={label}>Tổng thu</span>
            <span className={value}>{fmt(total)}</span>
          </div>
        )}
        {total < 0 && (
          <div className={`${box} !whitespace-normal text-right text-sm font-bold text-[var(--warning)]`}>
            {reg.user_id && !reg.is_guest &&
            (walletDeductIds.has(reg.id) || walletDeductIds.has(reg.host_registration_id))
              ? `Dư ${fmt(-total)} — cộng vào ví`
              : `Tiền thừa ${fmt(-total)} — Khách nhận lại`}
          </div>
        )}
      </div>
    );
  };

  const totalCollected =
    Object.values(amounts).reduce((a, b) => a + (Number(b) || 0), 0) +
    Object.values(guestAmounts).reduce((a, b) => a + (Number(b) || 0), 0) +
    totalOtherFees +
    totalLate;

  const toggleWalletDeduct = (registrationId: string) => {
    setWalletDeductIds((prev) => {
      const next = new Set(prev);
      if (next.has(registrationId)) next.delete(registrationId);
      else next.add(registrationId);
      return next;
    });
  };

  const handleSplitEqually = () => {
    const allMembers = registrations;
    const n = allMembers.length;
    if (n === 0) {
      toast.error("Chưa có ai đăng ký để chia tiền");
      return;
    }

    const base = Math.floor(splittableCost / n);
    let remainder = splittableCost - base * n;

    const nextAmounts = { ...amounts };
    const nextGuestAmounts = { ...guestAmounts };

    allMembers.forEach((m: any) => {
      const extra = remainder > 0 ? 1 : 0;
      if (remainder > 0) remainder -= 1;
      const share = base + extra;

      if (!m.host_registration_id) {
        nextAmounts[m.id] = share;
      } else {
        nextGuestAmounts[m.id] = share;
      }
    });

    setAmounts(nextAmounts);
    setGuestAmounts(nextGuestAmounts);
    setLockedIds(new Set());
    toast.success(`Đã chia đều ${fmt(splittableCost)} cho ${n} người`);
  };

  const handleAmountChange = (registrationId: string, value: number) => {
    const target = registrations.find((r) => r.id === registrationId);
    if (!target) return;
    const isHost = !target.host_registration_id;

    const newLockedIds = new Set(lockedIds);
    newLockedIds.add(registrationId);

    const newAmounts = { ...amounts };
    const newGuestAmounts = { ...guestAmounts };

    if (isHost) newAmounts[registrationId] = value;
    else newGuestAmounts[registrationId] = value;

    const getAmount = (r: any) =>
      r.host_registration_id
        ? (newGuestAmounts[r.id] ?? 0)
        : (newAmounts[r.id] ?? 0);

    const lockedSum = registrations.reduce(
      (sum, r) =>
        newLockedIds.has(r.id) ? sum + (Number(getAmount(r)) || 0) : sum,
      0,
    );

    const unlockedMembers = registrations.filter(
      (r) => !newLockedIds.has(r.id),
    );
    const remaining = Math.max(0, splittableCost - lockedSum);

    if (unlockedMembers.length > 0) {
      const base = Math.floor(remaining / unlockedMembers.length);
      let rem = remaining - base * unlockedMembers.length;
      unlockedMembers.forEach((m) => {
        const extra = rem > 0 ? 1 : 0;
        if (rem > 0) rem -= 1;
        const share = base + extra;
        if (m.host_registration_id) newGuestAmounts[m.id] = share;
        else newAmounts[m.id] = share;
      });
    }

    setLockedIds(newLockedIds);
    setAmounts(newAmounts);
    setGuestAmounts(newGuestAmounts);
  };

  const goBack = () => {
    startNavLoading();
    router.push(`/admin/sessions/${id}`);
  };

  const handleSubmit = async () => {
    if (!id) return;
    if (lateCourtFee + lateShuttleFee > 0 && totalLate <= 0) {
      toast.error("Đã nhập chi phí đánh thêm nhưng chưa bấm nút 🌙 ở người nào để chia");
      return;
    }
    setSubmitPhase("loading");
    setSubmitting(true);
    try {
      const allAmounts: {
        registration_id: string;
        amount: number;
        base_amount: number;
        other_fee_amount: number;
        other_fee_note?: string;
        late_court_amount: number;
        late_shuttle_amount: number;
        send_email: boolean;
      }[] = [];

      hostRows.forEach((h) => {
        const base = Number(amounts[h.id]) || 0;
        const other = otherFeeSum(h.id);
        allAmounts.push({
          registration_id: h.id,
          amount: base + other,
          base_amount: base,
          other_fee_amount: other,
          other_fee_note: otherFeeNoteJoined(h.id),
          late_court_amount: lateCourtOf(h.id),
          late_shuttle_amount: lateShuttleOf(h.id),
          send_email: emailIds.has(h.id),
        });

        guestsOf(h.id).forEach((g) => {
          const gBase = Number(guestAmounts[g.id]) || 0;
          const gOther = otherFeeSum(g.id);
          allAmounts.push({
            registration_id: g.id,
            amount: gBase + gOther,
            base_amount: gBase,
            other_fee_amount: gOther,
            other_fee_note: otherFeeNoteJoined(g.id),
            late_court_amount: lateCourtOf(g.id),
            late_shuttle_amount: lateShuttleOf(g.id),
            send_email: emailIds.has(g.id),
          });
        });
      });

      await sessionsAdminApi.finish(id, {
        court_fee: courtFee,
        court_breakdown: courts
          .filter((c) => c.pricePerHour > 0 || c.minutes > 0)
          .map((c) => ({
            name: c.name.trim() || "Sân (chưa đặt tên)",
            minutes: Number(c.minutes) || undefined,
            price_per_hour: Number(c.pricePerHour) || 0,
            total: courtTotal(c),
          })),
        late_court_breakdown: lateCourts
          .filter((c) => c.pricePerHour > 0 || c.minutes > 0)
          .map((c) => ({
            name: c.name.trim() || "Sân (chưa đặt tên)",
            minutes: Number(c.minutes) || undefined,
            price_per_hour: Number(c.pricePerHour) || 0,
            total: courtTotal(c),
          })),
        shuttle_count: shuttleCount,
        shuttle_price: shuttlePrice,
        other_fee: totalOtherFees,
        amounts: allAmounts,
        wallet_deduct: Array.from(walletDeductIds),
        wallet_deduct_modes: Object.fromEntries(
          Array.from(walletDeductIds)
            .filter((regId) => guestsOf(regId).length > 0)
            .map((regId) => [regId, walletModes[regId] ?? "grouped"]),
        ),
        wallet_grouped_guest_ids: Object.fromEntries(
          Array.from(walletDeductIds)
            .filter((regId) => walletModes[regId] === "custom")
            .map((regId) => [regId, Array.from(groupedGuestIds[regId] ?? [])]),
        ),
      });

      const deductions = new Map<string, number>();
      Object.values(otherFeeItems).forEach((items) => {
        items.forEach((item) => {
          if (item.drinkId && item.deductStock) {
            const qty = item.quantity && item.quantity > 0 ? item.quantity : 1;
            deductions.set(item.drinkId, (deductions.get(item.drinkId) ?? 0) + qty);
          }
        });
      });

      if (deductions.size > 0) {
        const results = await Promise.allSettled(
          Array.from(deductions.entries()).map(([drinkId, qty]) =>
            drinksAdminApi.consume(drinkId, qty),
          ),
        );
        const failedCount = results.filter((r) => r.status === "rejected").length;
        if (failedCount > 0) {
          toast.error(
            `Gửi hóa đơn thành công nhưng trừ kho thất bại cho ${failedCount} loại nước, vui lòng kiểm tra lại kho thủ công`,
          );
        }
      }

      setSubmitPhase("success");
      toast.success("Đã kết thúc buổi và gửi hóa đơn thanh toán!");
      setTimeout(() => {
        startNavLoading();
        router.push(`/admin/sessions/${id}`);
      }, 600);
    } catch (err) {
      setSubmitPhase("idle");
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  const drinkSelectOptions = [
    { value: "", label: "✏️ Khoản khác (nhập tay)" },
    ...drinks.map((d) => ({
      value: d.id,
      label: d.name,
      imageUrl: d.image_url ?? null,
    })),
  ];

  const renderCourtList = (
    list: CourtItem[],
    setList: Dispatch<SetStateAction<CourtItem[]>>,
    onFeeChange?: () => void,
  ) => {
    const removeCourt = (courtId: string) => {
      setList((prev) => (prev.length <= 1 ? prev : prev.filter((c) => c.id !== courtId)));
      onFeeChange?.();
    };
    const updateCourt = (
      courtId: string,
      field: "name" | "minutes" | "pricePerHour",
      value: string | number,
    ) => {
      setList((prev) =>
        prev.map((c) => (c.id === courtId ? { ...c, [field]: value } : c)),
      );
      // đổi tên sân không làm đổi tiền nên giữ nguyên số đã sửa tay
      if (field !== "name") onFeeChange?.();
    };

    return (
      <>
      <div className="space-y-3">
        {list.map((c, idx) => (
          <div
            key={c.id}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-faint)]">
                {c.name.trim() || `Sân ${idx + 1}`}
              </span>
              {list.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeCourt(c.id)}
                  className="p-1 rounded-lg text-[var(--text-faint)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors"
                  title="Xóa sân này"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-1">
                <label className="block text-[11px] text-[var(--text-faint)] mb-1">
                  Tên sân
                </label>
                <input
                  type="text"
                  value={c.name}
                  onChange={(e) => updateCourt(c.id, "name", e.target.value)}
                  className="input-field text-sm w-full"
                  placeholder={`Sân ${idx + 1}`}
                />
              </div>
              <div className="col-span-1">
                <label className="block text-[11px] text-[var(--text-faint)] mb-1">
                  Số phút
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={c.minutes || ""}
                  onChange={(e) =>
                    updateCourt(c.id, "minutes", parseNumberInput(e.target.value))
                  }
                  className="input-field text-sm text-right w-full"
                  placeholder="60"
                />
              </div>
              <div className="col-span-1">
                <label className="block text-[11px] text-[var(--text-faint)] mb-1">
                  Giá / tiếng
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatNumberInput(c.pricePerHour)}
                  onChange={(e) =>
                    updateCourt(c.id, "pricePerHour", parseNumberInput(e.target.value))
                  }
                  className="input-field text-sm text-right w-full"
                  placeholder="0"
                />
              </div>
            </div>

            <div className={TOTAL_BOX_LG}>
              <span>
                Tổng ({c.minutes || 0} phút × {fmt(c.pricePerHour || 0)}/tiếng)
              </span>
              <span className="shrink-0 tabular-nums">{fmt(courtTotal(c))}</span>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => {
          setList((prev) => [...prev, newCourt(prev)]);
        }}
        className="mt-2 flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
      >
        <Plus className="w-4 h-4" /> Thêm sân
      </button>
      </>
    );
  };

  const renderLateFeeRow = (regId: string) => {
    const show = lateCourtFee + lateShuttleFee > 0 || lateIds.size > 0;
    if (!show) return null;
    const active = lateIds.has(regId);
    return (
      <div
        className={`rounded-lg border p-2 space-y-1.5 ${
          active
            ? "border-indigo-300 bg-indigo-500/5"
            : "border-[var(--border)]"
        }`}
      >
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
          <Moon className="w-3 h-3" /> Đánh thêm
          {lateOf(regId) > 0 && (
            <span className="ml-auto font-semibold text-[var(--warning)]">
              +{fmt(lateOf(regId))}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] text-[var(--text-faint)] mb-0.5">
              Sân
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={formatNumberInput(lateCourtOf(regId))}
              onChange={(e) =>
                setLateCourtManual((prev) => ({
                  ...prev,
                  [regId]: parseNumberInput(e.target.value),
                }))
              }
              className="input-field w-full text-right text-xs"
              placeholder="0"
            />
          </div>
          <div>
            <label className="block text-[10px] text-[var(--text-faint)] mb-0.5">
              Cầu
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={formatNumberInput(lateShuttleOf(regId))}
              onChange={(e) =>
                setLateShuttleManual((prev) => ({
                  ...prev,
                  [regId]: parseNumberInput(e.target.value),
                }))
              }
              className="input-field w-full text-right text-xs"
              placeholder="0"
            />
          </div>
        </div>
      </div>
    );
  };

  const renderMoonButton = (regId: string, small = false) => {
    const active = lateIds.has(regId);
    return (
      <button
        type="button"
        onClick={() => toggleLateId(regId)}
        title={active ? "Bỏ chia chi phí đánh thêm" : "Chia chi phí đánh thêm cho người này"}
        className={`flex-shrink-0 ${small ? "h-7 px-2" : "h-10 w-12 sm:h-8 sm:w-auto sm:px-3"} rounded-lg flex items-center justify-center gap-1.5 border-2 transition-all ${
          active
            ? "bg-indigo-600 border-indigo-600 text-white"
            : "border-[var(--border)] text-[var(--text-faint)] hover:border-indigo-400 hover:text-indigo-500"
        }`}
      >
        <Moon className={small ? "w-3.5 h-3.5 flex-shrink-0" : "w-4 h-4 flex-shrink-0"} />
      </button>
    );
  };

  const renderOtherFeeEditor = (
    regId: string,
    placeholder: string,
    wrapperClassName: string,
  ) => {
    const items = otherFeeItems[regId] ?? [];
    return (
      <div className={wrapperClassName}>
        {items.map((item) => {
          const selectedDrink = item.drinkId
            ? drinks.find((d) => d.id === item.drinkId)
            : null;

          return (
            <div
              key={item.id}
              className="rounded-lg border border-[var(--border)] bg-[color-mix(in_srgb,var(--surface)_70%,transparent)] p-2 space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <CustomSelect
                    value={item.drinkId ?? ""}
                    onChange={(val) =>
                      updateOtherFeeItem(regId, item.id, "drinkId", val)
                    }
                    options={drinkSelectOptions}
                    placeholder="✏️ Khoản khác (nhập tay)"
                    triggerClassName="input-field w-full flex items-center justify-between text-left text-xs text-[var(--text-muted)]"
                  />
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatNumberInput(item.amount)}
                  onChange={(e) =>
                    updateOtherFeeItem(
                      regId,
                      item.id,
                      "amount",
                      parseNumberInput(e.target.value),
                    )
                  }
                  className="input-field w-20 text-right text-xs text-[var(--text-muted)] flex-shrink-0"
                  placeholder="0"
                />
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeOtherFeeItem(regId, item.id)}
                    className="flex-shrink-0 p-1.5 rounded-lg text-[var(--text-faint)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors"
                    title="Xóa dòng này"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {selectedDrink ? (
                <div className="flex items-center gap-2 pl-1">
                  <span className="text-[11px] text-[var(--text-faint)]">SL</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={item.quantityInput ?? String(item.quantity ?? "")}
                    onChange={(e) =>
                      updateOtherFeeItem(
                        regId,
                        item.id,
                        "quantity",
                        e.target.value.replace(/\D/g, ""),
                      )
                    }
                    onBlur={() => handleQuantityBlur(regId, item.id)}
                    className="input-field w-14 text-right text-xs text-[var(--text-muted)]"
                  />
                  <span className="text-[11px] text-[var(--text-faint)] whitespace-nowrap">
                    × {fmt(selectedDrink.price)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateOtherFeeItem(
                        regId,
                        item.id,
                        "deductStock",
                        !item.deductStock,
                      )
                    }
                    className={`ml-auto flex-shrink-0 flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border-2 transition-all ${item.deductStock
                      ? "bg-amber-500 border-amber-500 text-white"
                      : "border-[var(--border)] text-[var(--text-faint)] hover:border-[color-mix(in_srgb,var(--warning)_30%,transparent)] hover:text-[var(--warning)]"
                      }`}
                    title={
                      item.deductStock
                        ? "Sẽ trừ tồn kho khi gửi hóa đơn"
                        : "Không trừ tồn kho"
                    }
                  >
                    {item.deductStock ? "Trừ kho" : "Không trừ kho"}
                  </button>
                </div>
              ) : (
                <input
                  type="text"
                  value={item.note}
                  onChange={(e) =>
                    updateOtherFeeItem(regId, item.id, "note", e.target.value)
                  }
                  className="input-field w-full text-xs text-[var(--text-muted)]"
                  placeholder={placeholder}
                />
              )}
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => addOtherFeeItem(regId)}
          className="flex items-center gap-1 text-xs font-medium text-[var(--primary)] hover:text-[var(--primary)] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> Thêm khoản khác
        </button>
      </div>
    );
  };

  if (loading)
    return (
      <div className="max-w-2xl mx-auto">
        <div className="h-48 bg-[var(--surface-muted)] animate-pulse rounded-2xl" />
      </div>
    );
  if (!session) return null;

  return (
    <>
      <style>{`
        @keyframes tickPop {
          0%   { transform: scale(0.4) rotate(-12deg); opacity: 0; }
          60%  { transform: scale(1.25) rotate(4deg); opacity: 1; }
          100% { transform: scale(1) rotate(0); opacity: 1; }
        }
        .tick-pop { animation: tickPop 0.28s cubic-bezier(0.34, 1.56, 0.64, 1); }
        @keyframes rowFlash {
          0%   { box-shadow: 0 0 0 0 rgba(59,130,246,0.35); }
          100% { box-shadow: 0 0 0 10px rgba(59,130,246,0); }
        }
        .tick-flash { animation: rowFlash 0.45s ease-out; }
    `}</style>
      <div className="max-w-2xl mx-auto space-y-4 pb-28 md:pb-4 lg:landscape:max-w-7xl">
        <div className="flex items-center gap-3">
          <BackButton onClick={goBack} variant="icon" className="hidden md:inline-flex" />
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Calculator className="w-5 h-5 flex-shrink-0 text-[var(--primary)]" />
            <h1 className="text-xl font-bold text-[var(--text)] truncate">
              Kết thúc buổi: {session.title}
            </h1>
          </div>
          <div className="hidden md:flex items-center gap-3 flex-shrink-0 ml-auto">
            <button
              onClick={goBack}
              className="px-4 py-2.5 rounded-lg text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)] transition-colors"
              disabled={submitPhase !== "idle"}
            >
              Hủy
            </button>
            <MorphButton
              phase={submitPhase}
              idleIcon={<Send className="w-4 h-4" />}
              label="Gửi hóa đơn thanh toán"
              idleClassName="bg-green-500 hover:bg-green-600 text-white"
              successClassName="bg-green-500 text-white"
              idleWidthClass="min-w-[11rem]"
              onClick={handleSubmit}
              disabled={submitPhase !== "idle"}
            />
          </div>
        </div>

        {/* Desktop / tablet ngang: chi phí bên trái, tiền từng người bên phải */}
        <div className="space-y-4 lg:landscape:grid lg:landscape:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:landscape:items-start lg:landscape:gap-6 lg:landscape:space-y-0">
          <div className="min-w-0 space-y-4">
            <div className="card space-y-4">
              <p className="text-xs font-semibold text-[var(--text-faint)] uppercase tracking-wide">
                Chi phí thực tế
              </p>
              <div>
                <label className="block text-sm font-medium text-[var(--text)] mb-2">
                  🏟 Tiền sân
                </label>
                {renderCourtList(courts, setCourts)}

                <div className={`${TOTAL_BOX} mt-3`}>
                  <span>Tổng tiền sân</span>
                  <span className="tabular-nums">{fmt(courtFee)}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">
                    Số bông cầu
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatNumberInput(shuttleCount)}
                    onChange={(e) =>
                      setShuttleCount(parseNumberInput(e.target.value))
                    }
                    className="input-field"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">
                    Giá 1 bông
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatNumberInput(shuttlePrice)}
                    onChange={(e) =>
                      setShuttlePrice(parseNumberInput(e.target.value))
                    }
                    className="input-field"
                    placeholder="0"
                  />
                </div>
              </div>
              <div className={TOTAL_BOX}>
                  <span>Tổng tiền cầu</span>
                  <span className="tabular-nums">{fmt(shuttleCost)}</span>
                </div>
              <div className={TOTAL_BOX_LG}>
                <span>Tổng chi phí (chưa khoản khác)</span>
                <span className="tabular-nums">{fmt(splittableCost)}</span>
              </div>
            </div>

            <div className="card space-y-3">
              <p className="text-xs font-semibold text-[var(--text-faint)] uppercase tracking-wide">
                🌙 Chi phí đánh thêm
              </p>
              <div>
                {renderCourtList(lateCourts, setLateCourts, resetLateManual)}
                <div className={`${TOTAL_BOX} mt-3`}>
                  <span>Tổng tiền sân đánh thêm</span>
                  <span className="tabular-nums">{fmt(lateCourtFee)}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">
                    Số bông cầu
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatNumberInput(lateShuttleCount)}
                    onChange={(e) => {
                      setLateShuttleCount(parseNumberInput(e.target.value));
                      resetLateManual();
                    }}
                    className="input-field"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">
                    Giá 1 bông
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatNumberInput(lateShuttlePrice)}
                    onChange={(e) => {
                      setLateShuttlePrice(parseNumberInput(e.target.value));
                      resetLateManual();
                    }}
                    className="input-field"
                    placeholder="0"
                  />
                </div>
              </div>
              <div className={TOTAL_BOX}>
                  <span>Tổng tiền cầu đánh thêm</span>
                  <span className="tabular-nums">{fmt(lateShuttleFee)}</span>
                </div>
              <div className={TOTAL_BOX_LG}>
                <span>Tổng tiền đánh thêm</span>
                <span className="tabular-nums">{fmt(lateCourtFee + lateShuttleFee)}</span>
              </div>
              <p className="text-xs text-[var(--text-faint)]">
                Bấm nút 🌙 ở từng người bên dưới để chia đều tổng này cho những
                người được chọn
                {lateSelected.length > 0 &&
                  ` (${lateSelected.length} người · ~${fmt(Math.floor((lateCourtFee + lateShuttleFee) / lateSelected.length))}/người)`}
                .
              </p>
              {/* Tạm ẩn: chọn người chia theo danh sách chip (đã thay bằng nút 🌙 ở từng người) */}
            </div>

            {id && <SessionPenaltiesCard ref={penaltiesCardRef} sessionId={id} />}

            {betData && betData.bets.length > 0 && (
              <div className="card space-y-2">
                <div className="flex items-center gap-2">
                  <Swords className="w-4 h-4 text-[var(--primary)]" />
                  <p className="text-xs font-semibold text-[var(--text-faint)] uppercase tracking-wide">
                    Đánh độ trong buổi
                  </p>
                </div>
                <p className="text-sm text-[var(--text-muted)]">
                  {betData.finished_count} trận đã có kết quả. Người thua được cộng
                  thêm, người thắng được trừ bớt trong hóa đơn — hệ thống tự áp dụng
                  khi bạn bấm kết thúc buổi.
                </p>
                {betData.pending_count > 0 && (
                  <div className="flex items-start gap-2 rounded-xl bg-[var(--warning-soft)] px-3 py-2 text-xs text-[var(--warning)]">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-px" />
                    <span>
                      Còn {betData.pending_count} trận chưa có kết quả. Hãy xác nhận
                      hoặc huỷ ở màn hình buổi đánh trước khi kết thúc, nếu không hệ
                      thống sẽ không cho chốt hóa đơn.
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="min-w-0">
            <div className="card !p-0 overflow-hidden">
              <div className="flex flex-col gap-2 px-4 pt-4 pb-3">
                <p className="text-xs font-semibold text-[var(--text-faint)] uppercase tracking-wide">
                  Số tiền từng người phải trả
                </p>
                <div className="flex items-center justify-end gap-2">
                  <button
                    onClick={toggleMailAll}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${mailAll
                      ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                      : "bg-[var(--surface-muted)] hover:bg-[var(--border-strong)] text-[var(--text-muted)]"
                      }`}
                  >
                    <Mail className="w-4 h-4" /> {mailAll ? "Mail all: Bật" : "Mail all"}
                  </button>
                  <button
                    onClick={handleSplitEqually}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold whitespace-nowrap transition-colors"
                  >
                    <Divide className="w-4 h-4" /> Chia đều
                  </button>
                </div>
              </div>



              <div className="p-4 space-y-4">
                {hostRows.map((h) => {
                  const guests = guestsOf(h.id);
                  const name = h.is_guest ? h.guest_full_name : h.users?.full_name;
                  const isRealUser = !!h.user_id && !h.is_guest;
                  const isWalletDeduct = walletDeductIds.has(h.id);

                  return (
                    <div
                      key={h.id}
                      className={`rounded-2xl border-2 p-3 space-y-3 transition-colors duration-300 ${isWalletDeduct
                        ? "border-[color-mix(in_srgb,var(--primary)_30%,transparent)] bg-[var(--primary-soft)]"
                        : "border-[var(--border)] bg-[var(--surface)]"
                        }`}
                    >
                      <div
                        className={`rounded-xl border p-3 space-y-2 transition-colors ${isWalletDeduct
                          ? "border-[color-mix(in_srgb,var(--primary)_30%,transparent)] bg-[var(--primary-soft)]"
                          : "border-[var(--border)] bg-[var(--surface-muted)]"
                          }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <p className="text-sm font-semibold text-[var(--text)] truncate">
                                {name}
                                {h.is_guest && (
                                  <span className="text-xs text-[var(--text-faint)] ml-1">(khách)</span>
                                )}
                              </p>
                              {isWalletDeduct && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] flex-shrink-0">
                                  <Wallet className="w-2.5 h-2.5" /> Ví BNB
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 flex-shrink-0 ml-auto">
                              {renderMoonButton(h.id)}
                              {h.is_guest && (
                                <button
                                  type="button"
                                  onClick={() => toggleEmailFor(h.id)}
                                  title={emailIds.has(h.id) ? "Sẽ gửi mail" : "Không gửi mail"}
                                  className={`flex-shrink-0 h-10 w-12 sm:h-8 sm:w-auto sm:px-3 rounded-lg flex items-center justify-center gap-1.5 border-2 transition-all ${emailIds.has(h.id)
                                    ? "bg-emerald-600 border-emerald-600 text-white"
                                    : "border-[var(--border)] text-[var(--text-faint)] hover:border-[color-mix(in_srgb,var(--success)_30%,transparent)] hover:text-[var(--success)]"
                                    }`}
                                >
                                  <Mail className="w-4 h-4 flex-shrink-0" />
                                  <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">Mail</span>
                                </button>
                              )}
                              {isRealUser && (
                                <button
                                  type="button"
                                  onClick={() => toggleWalletDeduct(h.id)}
                                  title={isWalletDeduct ? "Bỏ trừ ví" : "Trừ thẳng ví BNB"}
                                  className={`flex-shrink-0 h-10 w-12 sm:h-8 sm:w-auto sm:px-3 rounded-lg flex items-center justify-center gap-1.5 border-2 transition-all ${isWalletDeduct
                                    ? "bg-blue-600 border-blue-600 text-white"
                                    : "border-[var(--border)] text-[var(--text-faint)] hover:border-[color-mix(in_srgb,var(--primary)_30%,transparent)] hover:text-[var(--primary)]"
                                    }`}
                                >
                                  <Wallet className="w-4 h-4 flex-shrink-0" />
                                  <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">
                                    Ví
                                  </span>
                                </button>
                              )}
                              {isRealUser && (
                                <button
                                  type="button"
                                  onClick={() => setPenaltyTarget({ id: h.user_id, name })}
                                  title="Phạt thành viên này"
                                  className="flex-shrink-0 h-10 w-12 sm:h-8 sm:w-auto sm:px-3 rounded-lg flex items-center justify-center gap-1.5 border-2 bg-red-500 border-red-500 text-white sm:bg-transparent sm:border-[var(--border)] sm:text-[var(--text-faint)] sm:hover:border-[color-mix(in_srgb,var(--danger)_30%,transparent)] sm:hover:text-[var(--danger)] transition-all"
                                >
                                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                                  <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">
                                    Phạt
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>

                          <input
                            type="text"
                            inputMode="numeric"
                            value={formatNumberInput(amounts[h.id] ?? 0)}
                            onChange={(e) =>
                              handleAmountChange(h.id, parseNumberInput(e.target.value))
                            }
                            className="input-field w-full text-right text-sm"
                            placeholder="0"
                          />
                        </div>

                        {renderLateFeeRow(h.id)}

                        {renderOtherFeeEditor(
                          h.id,
                          "💰 Khoản khác của host...",
                          "space-y-1.5 pl-2",
                        )}

                        {renderTotals(h, (Number(amounts[h.id]) || 0) + otherFeeSum(h.id) + lateOf(h.id))}
                      </div>

                      {guests.length > 0 && (
                        <div
                          className={`grid transition-all duration-300 ease-in-out ${isWalletDeduct
                            ? "grid-rows-[1fr] opacity-100"
                            : "grid-rows-[0fr] opacity-0"
                            }`}
                        >
                          <div className="overflow-hidden">
                            {/* <div className="pt-1 pb-1">
                            <p className="text-[11px] font-medium text-[var(--text-faint)] mb-1.5">
                              Cách xử lý thanh toán cho khách đi cùng
                            </p>
                            <div className="grid grid-cols-3 gap-1 p-1 bg-[var(--surface-muted)] rounded-xl">
                              {[
                                { val: "member_choice", label: "Member tự chọn" },
                                { val: "grouped", label: "Gộp trừ ví" },
                                { val: "separate", label: "Tách riêng" },
                              ].map(({ val, label }) => {
                                const active =
                                  (walletModes[h.id] ?? "grouped") === val;
                                return (
                                  <button
                                    key={val}
                                    type="button"
                                    onClick={() => setWalletMode(h.id, val as any)}
                                    className={`px-2 py-3 min-h-[38px] rounded-lg text-[11px] sm:text-xs font-medium text-center leading-tight transition-all ${active
                                      ? "bg-blue-600 text-white shadow-sm"
                                      : "text-[var(--text-muted)] hover:bg-[var(--border-strong)]/70"
                                      }`}
                                  >
                                    {label}
                                  </button>
                                );
                              })}
                            </div>
                          </div> */}
                            <div className="pt-1 pb-1">
                              <p className="text-[11px] font-medium text-[var(--text-faint)] mb-1.5">
                                Cách xử lý thanh toán cho khách đi cùng
                              </p>
                              <div
                                className={`grid gap-1 p-1 bg-[var(--surface-muted)] rounded-xl ${guests.length >= 2 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"
                                  }`}
                              >
                                {[
                                  { val: "member_choice", label: "Member tự chọn" },
                                  { val: "grouped", label: "Gộp trừ ví" },
                                  { val: "separate", label: "Tách riêng" },
                                  ...(guests.length >= 2 ? [{ val: "custom", label: "Chọn người gộp" }] : []),
                                ].map(({ val, label }) => {
                                  const active = (walletModes[h.id] ?? "grouped") === val;
                                  return (
                                    <button
                                      key={val}
                                      type="button"
                                      onClick={() => setWalletMode(h.id, val as WalletMode)}
                                      className={`px-2 py-3 min-h-[38px] rounded-lg text-[11px] sm:text-xs font-medium text-center leading-tight transition-all ${active ? "bg-blue-600 text-white shadow-sm" : "text-[var(--text-muted)] hover:bg-[var(--border-strong)]/70"
                                        }`}
                                    >
                                      {label}
                                    </button>
                                  );
                                })}
                              </div>

                              {walletModes[h.id] === "custom" && (
                                <div className="mt-2 rounded-xl border border-[color-mix(in_srgb,var(--primary)_30%,transparent)] bg-[var(--surface)] p-2 space-y-1.5">
                                  <p className="text-[11px] text-[var(--text-faint)] px-1">
                                    Chạm để chọn người thanh toán chung ví với {name}. Người không chọn sẽ
                                    tự thanh toán riêng.
                                  </p>
                                  {guests.map((g: any) => {
                                    const gName = g.is_guest ? g.guest_full_name : g.users?.full_name;
                                    const grouped = isGuestGrouped(h.id, g.id);
                                    const fallback = g.user_id ? "Trừ ví riêng" : "Tiền mặt";
                                    return (
                                      <button
                                        key={g.id}
                                        type="button"
                                        onClick={() => toggleGroupedGuest(h.id, g.id)}
                                        className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl border-2 text-left transition-all duration-200 active:scale-[0.98] ${grouped
                                          ? "border-blue-500 bg-[var(--primary-soft)]"
                                          : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
                                          }`}
                                      >
                                        <span
                                          className={`relative flex-shrink-0 w-7 h-7 rounded-lg border-2 flex items-center justify-center transition-all duration-200 ${grouped
                                            ? "bg-blue-600 border-blue-600"
                                            : "bg-[var(--surface)] border-[var(--border-strong)]"
                                            }`}
                                        >
                                          {grouped && (
                                            <>
                                              <Check
                                                key={`tick-${grouped}`}
                                                className="w-4.5 h-4.5 text-white tick-pop"
                                                strokeWidth={3.5}
                                              />
                                              <span
                                                key={`flash-${grouped}`}
                                                className="absolute inset-0 rounded-lg tick-flash pointer-events-none"
                                              />
                                            </>
                                          )}
                                        </span>

                                        <span
                                          className={`flex-1 min-w-0 text-sm truncate transition-colors ${grouped ? "font-semibold text-[var(--primary)]" : "text-[var(--text)]"
                                            }`}
                                        >
                                          {gName}
                                        </span>

                                        <span
                                          className={`text-[11px] font-semibold px-2 py-1 rounded-full flex-shrink-0 transition-colors duration-200 ${grouped
                                            ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                                            : g.user_id
                                              ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                                              : "bg-[var(--success-soft)] text-[var(--success)]"
                                            }`}
                                        >
                                          {grouped ? "Gộp ví host" : fallback}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {guests.length > 0 && (
                        <div className="relative pl-6">
                          <div
                            className={`absolute left-2 top-0 bottom-4 w-px ${isWalletDeduct ? "bg-blue-300" : "bg-gray-300"
                              }`}
                          />

                          <div className="space-y-3">
                            {guests.map((g: any) => (
                              <div key={g.id} className="relative">
                                <div
                                  className={`absolute -left-4 top-5 w-4 h-px ${isWalletDeduct ? "bg-blue-300" : "bg-gray-300"
                                    }`}
                                />

                                <div
                                  className={`rounded-xl border p-3 space-y-2 transition-colors ${isWalletDeduct
                                    ? "border-[color-mix(in_srgb,var(--primary)_30%,transparent)] bg-[var(--primary-soft)]"
                                    : "border-[color-mix(in_srgb,var(--purple)_30%,transparent)] bg-[var(--purple-soft)]"
                                    }`}
                                >
                                  <div className="space-y-2">
                                    <div className="flex items-center gap-2">
                                      <p className="flex-1 text-xs text-[var(--purple)] truncate">
                                        +{" "}
                                        {g.is_guest
                                          ? g.guest_full_name
                                          : g.users?.full_name}
                                        <span className="text-[var(--text-faint)] ml-1">
                                          (đi cùng)
                                        </span>
                                        {isWalletDeduct && (
                                          <span className="text-[var(--primary)] ml-1">
                                            · chờ xác nhận
                                          </span>
                                        )}
                                      </p>

                                      {renderMoonButton(g.id, true)}
                                      {/* {!h.is_guest &&
                                      isWalletDeduct &&
                                      (walletModes[h.id] ?? "grouped") === "separate" && ( */}
                                      {!h.is_guest && isWalletDeduct && paysSeparately(h.id, g.id) && (
                                        <button
                                          type="button"
                                          onClick={() => toggleEmailFor(g.id)}
                                          title={emailIds.has(g.id) ? "Sẽ gửi mail" : "Không gửi mail"}
                                          className={`flex-shrink-0 h-7 px-2 sm:px-3 rounded-lg flex items-center justify-center gap-1.5 border-2 transition-all ${emailIds.has(g.id)
                                            ? "bg-emerald-600 border-emerald-600 text-white"
                                            : "border-[var(--border)] text-[var(--text-faint)] hover:border-[color-mix(in_srgb,var(--success)_30%,transparent)] hover:text-[var(--success)]"
                                            }`}
                                        >
                                          <Mail className="w-3.5 h-3.5 flex-shrink-0" />
                                          <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">Mail</span>
                                        </button>
                                      )}

                                      {!!g.user_id && !g.is_guest && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setPenaltyTarget({
                                              id: g.user_id,
                                              name: g.users?.full_name,
                                            })
                                          }
                                          title="Phạt thành viên này"
                                          className="flex-shrink-0 h-7 px-2 sm:px-3 rounded-lg flex items-center justify-center gap-1.5 border-2 bg-red-500 border-red-500 text-white sm:bg-transparent sm:border-[var(--border)] sm:text-[var(--text-faint)] sm:hover:border-[color-mix(in_srgb,var(--danger)_30%,transparent)] sm:hover:text-[var(--danger)] transition-all"
                                        >
                                          <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                                          <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">
                                            Phạt
                                          </span>
                                        </button>
                                      )}
                                    </div>

                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      value={formatNumberInput(
                                        guestAmounts[g.id] ?? 0,
                                      )}
                                      onChange={(e) =>
                                        handleAmountChange(
                                          g.id,
                                          parseNumberInput(e.target.value),
                                        )
                                      }
                                      className="input-field w-full text-right text-sm"
                                      placeholder="0"
                                    />
                                  </div>

                                  {renderLateFeeRow(g.id)}

                        {renderOtherFeeEditor(
                                    g.id,
                                    "💰 Khoản khác của khách...",
                                    "space-y-1.5",
                                  )}

                                  {renderTotals(g, (Number(guestAmounts[g.id]) || 0) + otherFeeSum(g.id) + lateOf(g.id))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-between text-sm font-bold px-4 py-3 bg-[var(--surface-muted)] border-t border-[var(--border)]">
                <span>Tổng cộng</span>
                <span className="text-[var(--primary)]">{fmt(totalCollected)}</span>
              </div>

              {walletDeductIds.size > 0 && (
                <div className="px-4 py-3 bg-[var(--primary-soft)] border-t border-[color-mix(in_srgb,var(--primary)_30%,transparent)] flex items-center gap-2 text-xs text-[var(--primary)]">
                  <Wallet className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>
                    {walletDeductIds.size} thành viên sẽ được trừ thẳng ví BNB — tổng{" "}
                    {fmt(
                      Array.from(walletDeductIds).reduce((sum, regId) => {
                        return (
                          sum +
                          withBet(
                            regId,
                            (Number(amounts[regId]) || 0) + otherFeeSum(regId) + lateOf(regId),
                          )
                        );
                      }, 0),
                    )}
                  </span>
                </div>
              )}

              {penaltyTarget && (
                <PenaltyModal
                  open={!!penaltyTarget}
                  onClose={() => {
                    setPenaltyTarget(null);
                    penaltiesCardRef.current?.refresh();
                  }}
                  sessionId={id}
                  memberId={penaltyTarget.id}
                  memberName={penaltyTarget.name}
                />
              )}
            </div>
          </div>
        </div>

        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[color-mix(in_srgb,var(--surface)_92%,transparent)] px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
          <div className="mx-auto flex max-w-2xl items-center gap-2">
            <BackButton
              onClick={goBack}
              disabled={submitPhase !== "idle"}
              variant="stacked"
              className="flex-1"
            />
            <div className="flex-[2] [&>button]:w-full">
              <MorphButton
                phase={submitPhase}
                idleIcon={<Send className="w-4 h-4" />}
                label="Gửi hóa đơn thanh toán"
                idleClassName="bg-green-500 hover:bg-green-600 text-white"
                successClassName="bg-green-500 text-white"
                idleWidthClass="w-full"
                onClick={handleSubmit}
                disabled={submitPhase !== "idle"}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}