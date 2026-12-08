import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  TrendingUp,
  Package,
  Coins,
  Users,
  ChevronRight,
  WalletCards,
  Receipt,
  BookOpen,
  MapPin,
  Store,
  Sprout,
  CalendarDays,
  Clock,
  Printer,
} from 'lucide-react';
import { KvsA5Receipt } from '../components/receipts/KvsA5Receipt';
import { PosThermalReceipt } from '../components/receipts/PosThermalReceipt';
import { AuctionTransaction } from '../types';

interface DashboardViewProps {
  onNavigate: (path: string) => void;
}

/** Ticking clock in its own component so only this pill re-renders every second. */
const LiveDateTime: React.FC<{ locale: string }> = ({ locale }) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-2.5 ring-1 ring-white/15">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F59E0B] text-slate-950">
        <Clock className="size-5" />
      </span>
      <div className="leading-tight">
        <div className="font-mono text-2xl font-black tabular-nums tracking-tight text-white">
          {now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-teal-200">
          <CalendarDays className="size-3.5" />
          {now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </div>
      </div>
    </div>
  );
};

/**
 * Greeting by time of day, re-checked every minute so it changes while the page stays open.
 *  05:00–11:59 morning · 12:00–15:59 afternoon · 16:00–20:59 evening · 21:00–04:59 night
 */
const LiveGreeting: React.FC<{ tx: (en: string, ta: string) => string }> = ({ tx }) => {
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => {
    const id = setInterval(() => setHour(new Date().getHours()), 60000);
    return () => clearInterval(id);
  }, []);
  const text =
    hour >= 5 && hour < 12
      ? tx('Good morning', 'காலை வணக்கம்')
      : hour >= 12 && hour < 16
      ? tx('Good afternoon', 'மதிய வணக்கம்')
      : hour >= 16 && hour < 21
      ? tx('Good evening', 'மாலை வணக்கம்')
      : tx('Good night', 'இனிய இரவு வணக்கம்');
  return <p className="text-sm text-[#F59E0B] font-bold">{text}</p>;
};

type PeriodKey = 'all' | 'today' | 'week' | 'month' | 'year' | 'custom';

const CHART_COLORS = ['#0B7A72', '#F59E0B', '#2A6BB5', '#24894A', '#D9573B', '#8B5CF6'];

const formatCompactINR = (value: number) => {
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)}Cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `₹${(value / 1000).toFixed(1)}k`;
  return `₹${Math.round(value)}`;
};

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const {
    t,
    tx,
    pick,
    lu,
    language,
    profile,
    sellers,
    buyers,
    products,
    lots,
    transactions,
    employees,
    hasPermission,
  } = useApp();

  // Only show data from modules the user can actually see in the sidebar.
  // Online auction is not in the sidebar, so its bills are left out of the dashboard.
  const canSee = (path: string) => hasPermission(path);
  const visibleTransactions = useMemo(() => transactions.filter(txn => txn.type !== 'DigitalOnline'), [transactions]);

  const [selectedA5Receipt, setSelectedA5Receipt] = useState<AuctionTransaction | null>(null);
  const [selectedPosReceipt, setSelectedPosReceipt] = useState<AuctionTransaction | null>(null);
  const [dateFilter, setDateFilter] = useState<PeriodKey>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const parseTxDate = (dateStr: string) => {
    if (!dateStr) return 0;
    if (dateStr.includes('/')) {
      const [d, m, y] = dateStr.split('/').map(Number);
      return new Date(y, m - 1, d).getTime();
    }
    return new Date(dateStr).getTime() || 0;
  };

  const filteredTransactions = useMemo(() => {
    if (dateFilter === 'all') return visibleTransactions;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const endOfToday = startOfToday + 86400000 - 1;

    return visibleTransactions.filter(txn => {
      const txTime = parseTxDate(txn.date);
      if (!txTime) return true;
      if (dateFilter === 'today') return txTime >= startOfToday && txTime <= endOfToday;
      if (dateFilter === 'week') {
        // This week = Monday to today, so the weekday chart lines up with the calendar week.
        const startOfWeek = startOfToday - ((now.getDay() + 6) % 7) * 86400000;
        return txTime >= startOfWeek && txTime <= endOfToday;
      }
      if (dateFilter === 'month') {
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
        return txTime >= startOfMonth && txTime <= endOfToday;
      }
      if (dateFilter === 'year') {
        const startOfYear = new Date(now.getFullYear(), 0, 1).getTime();
        return txTime >= startOfYear && txTime <= endOfToday;
      }
      if (dateFilter === 'custom') {
        const from = customFrom ? new Date(customFrom).getTime() : 0;
        const to = customTo ? new Date(customTo).getTime() + 86400000 - 1 : Infinity;
        return txTime >= from && txTime <= to;
      }
      return true;
    });
  }, [visibleTransactions, dateFilter, customFrom, customTo]);

  // Computed metrics
  const totalFloorTurnover = filteredTransactions.reduce((sum, txn) => sum + txn.grossAmount, 0);
  const totalCommission = filteredTransactions.reduce((sum, txn) => sum + txn.commissionAmount, 0);
  const pendingFarmerPayouts = sellers.reduce((sum, s) => sum + s.payoutBalance, 0);
  const farmersWithDues = sellers.filter(s => s.payoutBalance > 0).length;
  const buyerOutstanding = buyers.reduce((sum, b) => sum + b.outstandingDues, 0);
  const buyersWithDues = buyers.filter(b => b.outstandingDues > 0).length;
  const buyersBlocked = buyers.filter(b => b.status === 'Blocked').length;
  const effectiveCommissionPct = totalFloorTurnover > 0 ? (totalCommission / totalFloorTurnover) * 100 : 0;

  // Turnover grouped by weekday (Mon..Sun) for the selected period: ₹, bill count, quantity and distinct dates
  const weekdayStats = useMemo(() => {
    const stats = Array.from({ length: 7 }, () => ({ amount: 0, bills: 0, qty: 0, dates: new Set<string>() }));
    filteredTransactions.forEach(txn => {
      const time = parseTxDate(txn.date);
      if (!time) return;
      const jsDay = new Date(time).getDay(); // 0 = Sun
      const s = stats[(jsDay + 6) % 7];
      s.amount += txn.grossAmount;
      s.bills += 1;
      s.qty += txn.quantity;
      s.dates.add(txn.date);
    });
    return stats;
  }, [filteredTransactions]);
  const [weekdayMetric, setWeekdayMetric] = useState<'amount' | 'bills'>('amount');
  const weekdayValues = weekdayStats.map(s => (weekdayMetric === 'amount' ? s.amount : s.bills));
  const weekdayTurnover = weekdayStats.map(s => s.amount);
  const maxWeekday = Math.max(...weekdayValues);
  const peakIndex = maxWeekday > 0 ? weekdayValues.indexOf(maxWeekday) : -1;
  const activeDays = weekdayStats.filter(s => s.bills > 0).length;
  const tradingDates = new Set(filteredTransactions.map(t => t.date)).size;
  const weekdayLabels = [
    tx('Mon', 'திங்'),
    tx('Tue', 'செவ்'),
    tx('Wed', 'புத'),
    tx('Thu', 'வியா'),
    tx('Fri', 'வெள்'),
    tx('Sat', 'சனி'),
    tx('Sun', 'ஞாயி'),
  ];

  // Commodity mix. Bunches, leaf bundles, crates etc. are different units, so the share is
  // by sale value (₹) by default; quantity is still listed per commodity with its own unit.
  const [mixMetric, setMixMetric] = useState<'amount' | 'qty'>('amount');
  const commodityMix = useMemo(() => {
    type Row = { key: string; label: string; qty: number; amount: number; bills: number; units: Set<string> };
    const map = new Map<string, Row>();
    filteredTransactions.forEach(txn => {
      const key = txn.productName || '—';
      const entry = map.get(key) ?? { key, label: pick(txn.productName, txn.productNameTamil), qty: 0, amount: 0, bills: 0, units: new Set<string>() };
      entry.qty += txn.quantity;
      entry.amount += txn.grossAmount;
      entry.bills += 1;
      if (txn.unit) entry.units.add(txn.unit);
      map.set(key, entry);
    });
    const metric = (r: { qty: number; amount: number }) => (mixMetric === 'amount' ? r.amount : r.qty);
    const sorted = [...map.values()].sort((a, b) => metric(b) - metric(a));
    const top: Row[] = sorted.slice(0, 5);
    const restRows = sorted.slice(5);
    if (restRows.length) {
      top.push({
        key: '__others',
        label: tx(`Others (${restRows.length})`, `மற்றவை (${restRows.length})`),
        qty: restRows.reduce((s, e) => s + e.qty, 0),
        amount: restRows.reduce((s, e) => s + e.amount, 0),
        bills: restRows.reduce((s, e) => s + e.bills, 0),
        units: new Set(restRows.flatMap(r => [...r.units])),
      });
    }
    const total = top.reduce((s, e) => s + metric(e), 0);
    const totalAmount = top.reduce((s, e) => s + e.amount, 0);
    const totalQty = top.reduce((s, e) => s + e.qty, 0);
    const mixedUnits = new Set(top.flatMap(r => [...r.units])).size > 1;
    let offset = 0;
    return {
      total,
      totalAmount,
      totalQty,
      mixedUnits,
      slices: top.map((e, i) => {
        const pct = total ? (metric(e) / total) * 100 : 0;
        const unit = e.units.size === 1 ? lu([...e.units][0]) : tx('units', 'அலகுகள்');
        const slice = { ...e, unit, pct, color: CHART_COLORS[i % CHART_COLORS.length], offset };
        offset += pct;
        return slice;
      }),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredTransactions, language, mixMetric]);


  const periods: { key: PeriodKey; label: string }[] = [
    { key: 'all', label: tx('All', 'அனைத்தும்') },
    { key: 'today', label: tx('Today', 'இன்று') },
    { key: 'week', label: tx('Week', 'வாரம்') },
    { key: 'month', label: tx('Month', 'மாதம்') },
    { key: 'year', label: tx('Year', 'வருடம்') },
    { key: 'custom', label: tx('Custom', 'தனிப்பயன்') },
  ];

  const sellerName = (bill: AuctionTransaction) => {
    const s = sellers.find(x => x.id === bill.sellerId);
    return pick(bill.sellerName, s?.nameTamil);
  };
  const buyerName = (bill: AuctionTransaction) => {
    const b = buyers.find(x => x.id === bill.buyerId);
    return pick(bill.buyerTradeName, b?.tradeNameTamil);
  };

  // Name of the selected period, used in card titles so they match the filter.
  const periodName: Record<PeriodKey, string> = {
    all: tx('All time', 'மொத்தம்'),
    today: tx('Today', 'இன்று'),
    week: tx('This week', 'இந்த வாரம்'),
    month: tx('This month', 'இந்த மாதம்'),
    year: tx('This year', 'இந்த ஆண்டு'),
    custom: tx('Selected dates', 'தேர்ந்த தேதிகள்'),
  };
  const billCount = filteredTransactions.length;

  const kpis = [
    {
      label: tx(`Auction Sales · ${periodName[dateFilter]}`, `ஏல விற்பனை · ${periodName[dateFilter]}`),
      value: `₹${totalFloorTurnover.toLocaleString('en-IN')}`,
      foot: billCount
        ? tx(`${billCount} bills • avg ₹${Math.round(totalFloorTurnover / billCount).toLocaleString('en-IN')}`, `${billCount} பில்கள் • சராசரி ₹${Math.round(totalFloorTurnover / billCount).toLocaleString('en-IN')}`)
        : tx('No bills in this period', 'இக்காலத்தில் பில்கள் இல்லை'),
      icon: TrendingUp,
      accent: 'from-amber-400 to-orange-500',
      tile: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
      path: '/reports',
    },
    {
      label: tx(`Mandi Commission · ${periodName[dateFilter]}`, `மண்டி கமிஷன் · ${periodName[dateFilter]}`),
      value: `₹${totalCommission.toLocaleString('en-IN')}`,
      foot: totalFloorTurnover > 0
        ? tx(`${effectiveCommissionPct.toFixed(1)}% of sales earned`, `விற்பனையில் ${effectiveCommissionPct.toFixed(1)}% கமிஷன்`)
        : tx('No sales in this period', 'இக்காலத்தில் விற்பனை இல்லை'),
      icon: Coins,
      accent: 'from-emerald-500 to-green-600',
      tile: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
      path: '/ledger',
    },
    {
      label: tx('To Pay Farmers', 'விவசாயிகளுக்கு செலுத்த வேண்டியது'),
      value: `₹${pendingFarmerPayouts.toLocaleString('en-IN')}`,
      foot:
        farmersWithDues > 0
          ? tx(`${farmersWithDues} farmers awaiting payment`, `${farmersWithDues} விவசாயிகளுக்கு நிலுவை`)
          : tx('All farmers settled', 'அனைத்து விவசாயிகளுக்கும் தீர்வு முடிந்தது'),
      icon: Users,
      accent: 'from-violet-500 to-fuchsia-500',
      tile: 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
      path: '/sellers',
    },
    {
      label: tx('To Collect from Buyers', 'வியாபாரிகளிடம் வர வேண்டியது'),
      value: `₹${buyerOutstanding.toLocaleString('en-IN')}`,
      foot:
        buyersWithDues > 0
          ? buyersBlocked > 0
            ? tx(`${buyersWithDues} buyers owe • ${buyersBlocked} credit blocked`, `${buyersWithDues} வியாபாரிகள் பாக்கி • ${buyersBlocked} கடன் முடக்கம்`)
            : tx(`${buyersWithDues} buyers with dues`, `${buyersWithDues} வியாபாரிகளிடம் பாக்கி`)
          : tx('No buyer dues', 'வியாபாரி பாக்கி இல்லை'),
      icon: WalletCards,
      accent: 'from-sky-500 to-blue-600',
      tile: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
      path: '/buyers',
    },
  ].filter(k => canSee(k.path));

  const card = 'bg-card rounded-2xl border border-border shadow-xs';

  return (
    <div className="space-y-5">
      {/* ───────── Hero ───────── */}
      <section className="relative overflow-hidden rounded-3xl bg-[#042024] text-white shadow-xl shadow-emerald-950/20">
        {/* leaf-stripe pattern + glow */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(135deg, #5EEAD4 0 2px, transparent 2px 22px)',
          }}
        />
        <div className="pointer-events-none absolute -top-24 -right-16 size-80 rounded-full bg-[#F59E0B]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 size-72 rounded-full bg-teal-400/20 blur-3xl" />

        <div className="relative z-10 p-5 md:p-7">
          <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-5">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-teal-200 ring-1 ring-white/10">
                  <MapPin className="size-3.5" />
                  {pick(profile.marketLocation, profile.marketLocationTamil)}
                </span>
              </div>
              <LiveGreeting tx={tx} />
              <h1 className="text-2xl md:text-4xl font-black tracking-tight leading-tight truncate">
                {pick(profile.shopName, profile.shopNameTamil)}
              </h1>
              <p className="text-xs md:text-[13px] text-teal-100/80 max-w-2xl leading-relaxed">
                {pick(profile.tagline, profile.taglineTamil)}
              </p>
            </div>

            <div className="flex flex-col items-start xl:items-end gap-3 shrink-0">
              <LiveDateTime locale={language === 'ta' ? 'ta-IN' : 'en-IN'} />

              {/* Period segmented control */}
              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="tablist"
                  aria-label={tx('Period', 'காலம்')}
                  className="inline-flex flex-wrap rounded-xl bg-white/10 p-1 ring-1 ring-white/10"
                >
                  {periods.map(p => {
                    const active = dateFilter === p.key;
                    return (
                      <button
                        key={p.key}
                        role="tab"
                        aria-selected={active}
                        onClick={() => setDateFilter(p.key)}
                        className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                          active ? 'bg-white text-[#042024] shadow-sm' : 'text-teal-100 hover:bg-white/10'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              {dateFilter === 'custom' && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <input
                    type="date"
                    value={customFrom}
                    onChange={e => setCustomFrom(e.target.value)}
                    className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 font-medium text-white [color-scheme:dark]"
                  />
                  <span className="font-bold text-teal-200">{tx('to', 'வரை')}</span>
                  <input
                    type="date"
                    value={customTo}
                    onChange={e => setCustomTo(e.target.value)}
                    className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 font-medium text-white [color-scheme:dark]"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Mini live strip */}
          <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-2.5">
            {[
              { icon: Sprout, label: tx('Registered farmers', 'பதிவு விவசாயிகள்'), value: sellers.length, path: '/sellers', tone: 'bg-emerald-50 text-emerald-700' },
              { icon: Store, label: tx('Registered buyers', 'பதிவு வியாபாரிகள்'), value: buyers.length, path: '/buyers', tone: 'bg-sky-50 text-sky-700' },
              { icon: Package, label: tx('Commodities', 'விளைபொருட்கள்'), value: products.length, path: '/products', tone: 'bg-amber-50 text-amber-700' },
              { icon: Users, label: tx('Staff on roll', 'பணியாளர்கள்'), value: employees.length, path: '/workforce/employee-details', tone: 'bg-violet-50 text-violet-700' },
            ]
              .filter(s => canSee(s.path))
              .map(s => (
              <button
                key={s.label}
                type="button"
                onClick={() => onNavigate(s.path)}
                className="flex items-center gap-3 rounded-2xl bg-white px-3.5 py-3 text-left shadow-sm ring-1 ring-slate-200 transition-all hover:-translate-y-0.5 hover:shadow-md cursor-pointer dark:bg-slate-900 dark:ring-slate-700"
              >
                <span className={`relative flex size-10 shrink-0 items-center justify-center rounded-xl ${s.tone}`}>
                  <s.icon className="size-5" />
                </span>
                <div className="min-w-0">
                  <div className="text-xl font-black leading-none tabular-nums text-slate-900 dark:text-white">{s.value}</div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate mt-1">{s.label}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── KPI cards ───────── */}
      {kpis.length > 0 && (
      <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${kpis.length >= 4 ? 'xl:grid-cols-4' : kpis.length === 3 ? 'xl:grid-cols-3' : ''}`}>
        {kpis.map(k => (
          <button
            key={k.label}
            onClick={() => onNavigate(k.path)}
            className={`${card} group relative overflow-hidden p-5 text-left transition-all hover:-translate-y-0.5 hover:shadow-lg cursor-pointer`}
          >
            <span className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${k.accent}`} />
            <div className="flex items-start justify-between gap-3">
              <span className="text-xs font-bold text-muted-foreground leading-snug">{k.label}</span>
              <span className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ${k.tile}`}>
                <k.icon className="size-5" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-[28px] font-black tracking-tight text-foreground tabular-nums leading-none">{k.value}</span>
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span>{k.foot}</span>
              <ChevronRight className="size-4 opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
            </div>
          </button>
        ))}
      </div>
      )}

      {/* ───────── Charts ───────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Turnover by weekday */}
        <section className={`${card} lg:col-span-7 p-5 flex flex-col`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-foreground">{tx('Turnover by Day of Week', 'வார நாள் வாரியான விற்பனை')}</h3>
              <p className="text-xs text-muted-foreground">
                {weekdayMetric === 'amount'
                  ? tx(`Gross auction sales (₹) · ${periodName[dateFilter]}`, `மொத்த ஏல விற்பனை (₹) · ${periodName[dateFilter]}`)
                  : tx(`Number of bills · ${periodName[dateFilter]}`, `பில்களின் எண்ணிக்கை · ${periodName[dateFilter]}`)}
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="inline-flex rounded-lg bg-muted p-0.5 text-[11px] font-bold">
                {([
                  ['amount', tx('₹ Value', '₹ மதிப்பு')],
                  ['bills', tx('Bills', 'பில்கள்')],
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setWeekdayMetric(key)}
                    className={`rounded-md px-2.5 py-1 cursor-pointer transition-all ${
                      weekdayMetric === key ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="text-right">
                <div className="text-lg font-black text-foreground tabular-nums">
                  {weekdayMetric === 'amount' ? formatCompactINR(totalFloorTurnover) : billCount.toLocaleString('en-IN')}
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{tx('Total', 'மொத்தம்')}</div>
              </div>
            </div>
          </div>

          <div className="relative mt-6 h-52">
            {/* gridlines */}
            <div className="absolute inset-0 bottom-10 flex flex-col justify-between pointer-events-none">
              {[0, 1, 2, 3].map(i => (
                <div key={i} className="border-t border-dashed border-border/70" />
              ))}
            </div>
            {maxWeekday === 0 ? (
              <div className="absolute inset-0 bottom-10 flex items-center justify-center text-xs text-muted-foreground">
                {tx('No sales in this period yet', 'இக்காலத்தில் விற்பனை இல்லை')}
              </div>
            ) : null}
            <div className="relative flex h-full items-end gap-3 px-1">
              {weekdayStats.map((s, i) => {
                const value = weekdayValues[i];
                const isPeak = i === peakIndex;
                const pct = maxWeekday ? Math.max((value / maxWeekday) * 100, value > 0 ? 4 : 0) : 0;
                const valueLabel = weekdayMetric === 'amount' ? formatCompactINR(s.amount) : String(s.bills);
                const tip = s.bills
                  ? tx(
                      `${weekdayLabels[i]}: ₹${s.amount.toLocaleString('en-IN')} • ${s.bills} bills • ${s.qty} qty • ${s.dates.size} day(s)`,
                      `${weekdayLabels[i]}: ₹${s.amount.toLocaleString('en-IN')} • ${s.bills} பில்கள் • ${s.qty} அளவு • ${s.dates.size} நாள்`
                    )
                  : tx(`${weekdayLabels[i]}: no sales`, `${weekdayLabels[i]}: விற்பனை இல்லை`);
                return (
                  <div key={i} className="group flex h-full flex-1 flex-col items-center justify-end gap-1" title={tip}>
                    <div className="relative flex w-full flex-1 items-end justify-center">
                      {value > 0 && (
                        <span
                          className={`absolute left-1/2 -translate-x-1/2 text-[10px] font-bold tabular-nums whitespace-nowrap ${
                            isPeak ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'
                          }`}
                          style={{ bottom: `calc(${pct}% + 4px)` }}
                        >
                          {valueLabel}
                        </span>
                      )}
                      <div
                        className={`w-full max-w-10 rounded-t-xl transition-all duration-300 group-hover:brightness-110 ${
                          isPeak ? 'bg-gradient-to-t from-amber-500 to-amber-300' : 'bg-gradient-to-t from-[#0B7A72] to-teal-400'
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span className={`text-[11px] font-semibold leading-none ${isPeak ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'}`}>
                      {weekdayLabels[i]}
                    </span>
                    <span className="h-3 text-[9px] font-medium leading-none text-muted-foreground tabular-nums">
                      {weekdayMetric === 'amount'
                        ? s.bills > 0 ? tx(`${s.bills} bills`, `${s.bills} பில்`) : ''
                        : s.amount > 0 ? formatCompactINR(s.amount) : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Summary strip */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 border-t border-border pt-3 text-xs">
            <div>
              <div className="text-[10px] font-semibold uppercase text-muted-foreground">{tx('Busiest day', 'அதிக விற்பனை நாள்')}</div>
              <div className="font-black text-foreground">
                {peakIndex >= 0 ? `${weekdayLabels[peakIndex]} · ${formatCompactINR(weekdayTurnover[peakIndex])}` : '—'}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase text-muted-foreground">{tx('Bills', 'பில்கள்')}</div>
              <div className="font-black text-foreground tabular-nums">{billCount.toLocaleString('en-IN')}</div>
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase text-muted-foreground">{tx('Avg per bill', 'ஒரு பில் சராசரி')}</div>
              <div className="font-black text-foreground tabular-nums">
                {billCount ? `₹${Math.round(totalFloorTurnover / billCount).toLocaleString('en-IN')}` : '—'}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase text-muted-foreground">{tx('Avg per trading day', 'வியாபார நாள் சராசரி')}</div>
              <div className="font-black text-foreground tabular-nums">
                {tradingDates ? formatCompactINR(Math.round(totalFloorTurnover / tradingDates)) : '—'}
                <span className="ml-1 text-[10px] font-medium text-muted-foreground">
                  ({tx(`${tradingDates} days, ${activeDays}/7 weekdays`, `${tradingDates} நாள், ${activeDays}/7 கிழமை`)})
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Commodity mix */}
        <section className={`${card} lg:col-span-5 p-5 flex flex-col`}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-foreground">{tx('Commodity Mix', 'விளைபொருள் பங்கு')}</h3>
              <p className="text-xs text-muted-foreground">
                {mixMetric === 'amount'
                  ? tx('Share of sale value (₹) by commodity', 'விற்பனை மதிப்பில் (₹) விளைபொருள் வாரியான பங்கு')
                  : tx('Share of quantity sold by commodity', 'விற்ற அளவில் விளைபொருள் வாரியான பங்கு')}
              </p>
            </div>
            <div className="inline-flex rounded-lg bg-muted p-0.5 text-[11px] font-bold">
              {([
                ['amount', tx('₹ Value', '₹ மதிப்பு')],
                ['qty', tx('Quantity', 'அளவு')],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMixMetric(key)}
                  className={`rounded-md px-2.5 py-1 cursor-pointer transition-all ${
                    mixMetric === key ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {commodityMix.total === 0 ? (
            <div className="flex flex-1 items-center justify-center py-10 text-xs text-muted-foreground">
              {tx('No sales in this period yet', 'இக்காலத்தில் விற்பனை இல்லை')}
            </div>
          ) : (
            <>
              <div className="mt-4 flex flex-1 flex-col sm:flex-row items-center gap-5">
                <div className="relative size-40 shrink-0">
                  <svg viewBox="0 0 36 36" className="size-full -rotate-90">
                    <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="currentColor" strokeWidth="4" className="text-muted" />
                    {commodityMix.slices.map(s => (
                      <circle
                        key={s.key}
                        cx="18"
                        cy="18"
                        r="15.915"
                        fill="transparent"
                        stroke={s.color}
                        strokeWidth="4"
                        strokeDasharray={`${s.pct} ${100 - s.pct}`}
                        strokeDashoffset={-s.offset}
                      >
                        <title>{`${s.label}: ₹${s.amount.toLocaleString('en-IN')} • ${s.qty} ${s.unit} • ${s.pct.toFixed(1)}%`}</title>
                      </circle>
                    ))}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    {mixMetric === 'amount' ? (
                      <>
                        <span className="text-[10px] font-semibold uppercase text-muted-foreground">{tx('Sale value', 'விற்பனை மதிப்பு')}</span>
                        <span className="text-xl font-black text-foreground tabular-nums">{formatCompactINR(commodityMix.totalAmount)}</span>
                      </>
                    ) : (
                      <>
                        <span className="text-[10px] font-semibold uppercase text-muted-foreground">{tx('Units sold', 'விற்ற அலகுகள்')}</span>
                        <span className="text-xl font-black text-foreground tabular-nums">{commodityMix.totalQty.toLocaleString('en-IN')}</span>
                      </>
                    )}
                    <span className="text-[10px] text-muted-foreground">
                      {commodityMix.slices.length} {tx('items', 'பொருட்கள்')}
                    </span>
                  </div>
                </div>

                <ul className="w-full flex-1 min-w-0 space-y-2.5">
                  {commodityMix.slices.map(s => (
                    <li key={s.key} className="text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2 font-semibold text-foreground">
                          <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                          <span className="truncate" title={s.label}>{s.label}</span>
                        </span>
                        <span className="font-bold tabular-nums text-foreground">{s.pct < 1 && s.pct > 0 ? '<1' : Math.round(s.pct)}%</span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-muted overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${s.pct}%`, backgroundColor: s.color }} />
                      </div>
                      <div className="mt-0.5 flex justify-between text-[10px] text-muted-foreground tabular-nums">
                        <span>
                          {s.qty.toLocaleString('en-IN')} {s.unit} • {s.bills} {tx('bills', 'பில்')}
                        </span>
                        <span className="font-semibold">₹{s.amount.toLocaleString('en-IN')}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
              {mixMetric === 'qty' && commodityMix.mixedUnits && (
                <p className="mt-3 text-[10px] text-amber-700 dark:text-amber-400">
                  {tx(
                    'Note: quantities are in different units (bunch, bundle, crate…). Use ₹ Value for a like-for-like share.',
                    'குறிப்பு: அளவுகள் வெவ்வேறு அலகுகளில் உள்ளன (தார், கட்டு, கூடை…). சமமான ஒப்பீட்டிற்கு ₹ மதிப்பைப் பயன்படுத்தவும்.'
                  )}
                </p>
              )}
            </>
          )}
        </section>
      </div>

      {/* ───────── Rates & recent bills ───────── */}
      {(canSee('/products') || canSee('/reports')) && (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {canSee('/products') && (
        <section className={`${card} ${canSee('/reports') ? 'lg:col-span-2' : 'lg:col-span-3'} p-5`}>
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-bold text-foreground">{t('commodityPriceTicker')}</h3>
              <p className="text-xs text-muted-foreground">
                {tx('Benchmark rate per unit with shed charges', 'அலகு அடிப்படை விலை மற்றும் கொட்டகை கட்டணங்கள்')}
              </p>
            </div>
            <button
              onClick={() => onNavigate('/products')}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-primary hover:bg-muted cursor-pointer"
            >
              {t('viewAll')}
              <ChevronRight className="size-3.5" />
            </button>
          </div>

          {products.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-10 text-center text-xs text-muted-foreground">
              {tx('No commodities yet. Add them in Products.', 'விளைபொருட்கள் இல்லை. விளைபொருட்கள் பக்கத்தில் சேர்க்கவும்.')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                    <th className="pb-2 font-bold">{t('commodity')}</th>
                    <th className="pb-2 font-bold">{t('unit')}</th>
                    <th className="pb-2 font-bold text-right">{tx('Base Rate', 'அடிப்படை விலை')}</th>
                    <th className="pb-2 font-bold text-right">{tx('Rent', 'வாடகை')}</th>
                    <th className="pb-2 font-bold text-right">{tx('Coolie', 'கூலி')}</th>
                  </tr>
                </thead>
                <tbody>
                  {products.slice(0, 6).map((p, i) => (
                    <tr key={p.id} className="border-t border-border/70 hover:bg-muted/50 transition-colors">
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-black text-white"
                            style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                          >
                            {pick(p.name, p.nameTamil).charAt(0)}
                          </span>
                          <div className="min-w-0">
                            <div className="font-bold text-foreground truncate">{pick(p.name, p.nameTamil)}</div>
                            <div className="text-[10px] text-muted-foreground truncate">{pick(p.variety, p.varietyTamil)}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 font-semibold text-muted-foreground">{lu(p.unit)}</td>
                      <td className="py-2.5 text-right">
                        <span className="rounded-md bg-emerald-50 px-2 py-1 font-black tabular-nums text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                          ₹{p.baseRatePerUnit.toFixed(2)}
                        </span>
                      </td>
                      <td className="py-2.5 text-right tabular-nums text-muted-foreground">₹{p.rentRatePerUnit}</td>
                      <td className="py-2.5 text-right tabular-nums text-muted-foreground">₹{p.coolieRatePerUnit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        )}

        {canSee('/reports') && (
        <section className={`${card} ${canSee('/products') ? '' : 'lg:col-span-3'} p-5 flex flex-col`}>
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-bold text-foreground">{t('recentAuctionChits')}</h3>
              <p className="text-xs text-muted-foreground">{tx('Print as POS slip or A5 sheet', 'POS சீட்டு அல்லது A5 தாளாக அச்சிடலாம்')}</p>
            </div>
            <button
              onClick={() => onNavigate('/reports')}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-primary hover:bg-muted cursor-pointer"
            >
              {t('viewAll')}
              <ChevronRight className="size-3.5" />
            </button>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto max-h-[420px] pr-1">
            {transactions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border py-12 text-center text-xs text-muted-foreground">
                {tx('No bills yet. Ready for the floor auction.', 'இதுவரை பில்கள் இல்லை. நேரடி ஏலத்திற்கு தயார்.')}
              </div>
            ) : (
              transactions.map(bill => (
                <div
                  key={bill.id}
                  className="group rounded-xl border border-border p-3 transition-all hover:border-primary/40 hover:bg-muted/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] font-black text-foreground">
                      #{bill.billNumber}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {bill.date} • {bill.time}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-foreground truncate">
                        {bill.quantity} {lu(bill.unit)} • {pick(bill.productName, bill.productNameTamil)}
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        {sellerName(bill)} → {buyerName(bill)}
                      </div>
                    </div>
                    <div className="text-sm font-black tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                      ₹{bill.grossAmount.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-1.5">
                    <button
                      onClick={() => setSelectedPosReceipt(bill)}
                      className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-[10px] font-bold text-foreground hover:bg-border cursor-pointer"
                      title={tx('Print 80mm POS slip', '80mm POS சீட்டு அச்சிடு')}
                    >
                      <Printer className="size-3" /> POS
                    </button>
                    <button
                      onClick={() => setSelectedA5Receipt(bill)}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-1 text-[10px] font-bold text-emerald-900 hover:bg-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:hover:bg-emerald-900 cursor-pointer"
                      title={tx('Print A5 sheet', 'A5 தாள் அச்சிடு')}
                    >
                      <Printer className="size-3" /> {tx('A5 Sheet', 'A5 தாள்')}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
        )}
      </div>
      )}

      {selectedA5Receipt && (
        <KvsA5Receipt transaction={selectedA5Receipt} profile={profile} onClose={() => setSelectedA5Receipt(null)} />
      )}
      {selectedPosReceipt && (
        <PosThermalReceipt transaction={selectedPosReceipt} profile={profile} onClose={() => setSelectedPosReceipt(null)} />
      )}
    </div>
  );
};
