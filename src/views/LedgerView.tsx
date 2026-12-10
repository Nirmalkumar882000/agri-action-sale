import React, { useState, useMemo, useRef } from 'react';
import { printElement } from '../utils/printElement';
import { useApp } from '../context/AppContext';
import { LedgerEntry, PaymentMode, MandiExpense } from '../types';
import { computePartyBalances, isCashEntry, liveBalanceLookup } from '../utils/ledger';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  DollarSign,
  Filter,
  Search,
  Download,
  Printer,
  PlusCircle,
  X,
  CheckCircle2,
  Calendar,
  Building2,
  User,
  Tag,
  Receipt,
  FileSpreadsheet,
  AlertCircle,
  CreditCard,
  Briefcase,
  TrendingUp,
} from 'lucide-react';

type PeriodKey = 'all' | 'today' | 'week' | 'month' | 'year' | 'custom';

const LEDGER_TYPES: LedgerEntry['type'][] = [
  'AUCTION_SALE', 'FARMER_PAYOUT', 'BUYER_COLLECTION', 'COMMISSION_INCOME',
  'SERVICE_FEE', 'EXPENSE_PAYMENT', 'STAFF_ADVANCE', 'SALARY_PAYOUT',
];

interface LedgerViewProps {
  onNavigate?: (path: string) => void;
}

export const LedgerView: React.FC<LedgerViewProps> = ({ onNavigate }) => {
  const {
    t,
    language,
    tx,
    pick,
    profile,
    ledgerEntries,
    transactions,
    sellers,
    buyers,
    mandiExpenses,
    recordFarmerPayout,
    recordBuyerReceipt,
    recordMandiExpense,
  } = useApp();

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [accountFilter, setAccountFilter] = useState<'ALL' | 'Farmer' | 'Buyer' | 'Mandi' | 'Staff' | 'Expense'>('ALL');
  const [sellerFilter, setSellerFilter] = useState<string>('ALL');
  const [buyerFilter, setBuyerFilter] = useState<string>('ALL');
  const [paymentModeFilter, setPaymentModeFilter] = useState<'ALL' | PaymentMode>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | LedgerEntry['type']>('ALL');
  // Date period: All / Today / This week (Mon–today) / This month / This year / Custom range
  const [periodFilter, setPeriodFilter] = useState<PeriodKey>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  // Modals state
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);

  // Farmer Payout Form state
  const [payoutSellerId, setPayoutSellerId] = useState(sellers[0]?.id || '');
  const selectedSeller = sellers.find(s => s.id === payoutSellerId) || sellers[0];
  const [payoutAmount, setPayoutAmount] = useState<number>(selectedSeller?.payoutBalance || 0);
  const [payoutMode, setPayoutMode] = useState<PaymentMode>('Cash');
  const [payoutRef, setPayoutRef] = useState('');
  const [payoutRemarks, setPayoutRemarks] = useState('');

  // Buyer Receipt Form state
  const [receiptBuyerId, setReceiptBuyerId] = useState(buyers[0]?.id || '');
  const selectedBuyer = buyers.find(b => b.id === receiptBuyerId) || buyers[0];
  const [receiptAmount, setReceiptAmount] = useState<number>(selectedBuyer?.outstandingDues || 0);
  const [receiptMode, setReceiptMode] = useState<PaymentMode>('UPI / GPay');
  const [receiptRef, setReceiptRef] = useState('');
  const [receiptRemarks, setReceiptRemarks] = useState('');
  // Validation message shown inside the payout / collection form
  const [formError, setFormError] = useState('');

  // Mandi Expense Form state
  const [expenseCategory, setExpenseCategory] = useState<MandiExpense['category']>('Coolie & Labor');
  const [expenseAmount, setExpenseAmount] = useState<number>(500);
  const [expensePaidTo, setExpensePaidTo] = useState('');
  const [expenseFromAccount, setExpenseFromAccount] = useState('Cash Drawer');
  const [expenseMode, setExpenseMode] = useState<PaymentMode>('Cash');
  const [expenseRemarks, setExpenseRemarks] = useState('');

  // Display label helpers (UI only — stored values stay unchanged)
  const partyTypeLabel = (p: LedgerEntry['partyType']): string => {
    switch (p) {
      case 'Farmer': return tx('Farmer', 'விவசாயி');
      case 'Buyer': return tx('Buyer', 'வியாபாரி');
      case 'Mandi': return tx('Mandi', 'மண்டி');
      case 'Staff': return tx('Staff', 'பணியாளர்');
      case 'Expense': return tx('Expense', 'செலவு');
      default: return p;
    }
  };

  const entryTypeLabel = (type: LedgerEntry['type']): string => {
    switch (type) {
      case 'AUCTION_SALE': return tx('Auction Sale', 'ஏல விற்பனை');
      case 'FARMER_PAYOUT': return tx('Farmer Payout', 'விவசாயி பட்டுவாடா');
      case 'BUYER_COLLECTION': return tx('Buyer Collection', 'வியாபாரி வசூல்');
      case 'COMMISSION_INCOME': return tx('Commission Income', 'கமிஷன் வருவாய்');
      case 'SERVICE_FEE': return tx('Service Fee', 'சேவை கட்டணம்');
      case 'EXPENSE_PAYMENT': return tx('Expense Payment', 'செலவு செலுத்துதல்');
      case 'STAFF_ADVANCE': return tx('Staff Advance', 'பணியாளர் முன்பணம்');
      case 'SALARY_PAYOUT': return tx('Salary Payout', 'சம்பளம் வழங்கல்');
      default: return String(type).replace('_', ' ');
    }
  };

  const paymentModeLabel = (mode: PaymentMode): string => {
    switch (mode) {
      case 'Cash': return tx('Cash', 'ரொக்கம்');
      case 'Bank Transfer': return tx('Bank Transfer', 'வங்கி பரிமாற்றம்');
      case 'UPI / GPay': return 'UPI / GPay';
      case 'Cheque': return tx('Cheque', 'காசோலை');
      case 'Credit': return tx('Credit', 'கடன்');
      default: return mode;
    }
  };

  const partyDisplayName = (entry: LedgerEntry): string => {
    if (entry.partyId && entry.partyType === 'Farmer') {
      const s = sellers.find(sel => sel.id === entry.partyId);
      return pick(entry.partyName, s?.nameTamil);
    }
    if (entry.partyId && entry.partyType === 'Buyer') {
      const b = buyers.find(buy => buy.id === entry.partyId);
      return pick(entry.partyName, b?.tradeNameTamil);
    }
    return entry.partyName;
  };

  // ── Filters ──
  // Ledger dates are DD/MM/YYYY.
  const entryTime = (date: string) => {
    if (!date) return 0;
    if (date.includes('/')) {
      const [d, m, y] = date.split('/').map(Number);
      return new Date(y, m - 1, d).getTime();
    }
    return new Date(date).getTime() || 0;
  };

  const periodRange = useMemo((): [number, number] | null => {
    if (periodFilter === 'all') return null;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const endOfToday = startOfToday + 86400000 - 1;
    switch (periodFilter) {
      case 'today':
        return [startOfToday, endOfToday];
      case 'week':
        return [startOfToday - ((now.getDay() + 6) % 7) * 86400000, endOfToday];
      case 'month':
        return [new Date(now.getFullYear(), now.getMonth(), 1).getTime(), endOfToday];
      case 'year':
        return [new Date(now.getFullYear(), 0, 1).getTime(), endOfToday];
      case 'custom': {
        const from = customFrom ? new Date(customFrom + 'T00:00:00').getTime() : -Infinity;
        const to = customTo ? new Date(customTo + 'T00:00:00').getTime() + 86400000 - 1 : Infinity;
        return [from, to];
      }
    }
    return null;
  }, [periodFilter, customFrom, customTo]);

  // Bill references (chit numbers) linked to the chosen seller / buyer, so their related
  // buyer debits and commission lines show up too – not only their own account lines.
  const sellerRefs = useMemo(
    () => new Set(transactions.filter(t => t.sellerId === sellerFilter).map(t => t.chitNumber)),
    [transactions, sellerFilter]
  );
  const buyerRefs = useMemo(
    () => new Set(transactions.filter(t => t.buyerId === buyerFilter).map(t => t.chitNumber)),
    [transactions, buyerFilter]
  );

  // Step 1: period + seller + buyer (used for tab counts and the period totals)
  const scopedEntries = useMemo(() => {
    return ledgerEntries.filter(entry => {
      if (periodRange) {
        const time = entryTime(entry.date);
        if (!time || time < periodRange[0] || time > periodRange[1]) return false;
      }
      if (sellerFilter !== 'ALL') {
        const own = entry.partyType === 'Farmer' && entry.partyId === sellerFilter;
        if (!own && !(entry.referenceNo && sellerRefs.has(entry.referenceNo))) return false;
      }
      if (buyerFilter !== 'ALL') {
        const own = entry.partyType === 'Buyer' && entry.partyId === buyerFilter;
        if (!own && !(entry.referenceNo && buyerRefs.has(entry.referenceNo))) return false;
      }
      return true;
    });
  }, [ledgerEntries, periodRange, sellerFilter, buyerFilter, sellerRefs, buyerRefs]);

  const matchesAccount = (entry: LedgerEntry) => {
    if (accountFilter === 'Farmer') return entry.partyType === 'Farmer';
    if (accountFilter === 'Buyer') return entry.partyType === 'Buyer';
    if (accountFilter === 'Mandi') return entry.partyType === 'Mandi' || entry.partyType === 'Expense';
    if (accountFilter === 'Staff') return entry.partyType === 'Staff';
    if (accountFilter === 'Expense') return entry.partyType === 'Expense';
    return true;
  };

  // Step 2: account tab, voucher type, payment mode and search
  const filteredEntries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return scopedEntries.filter(entry => {
      if (!matchesAccount(entry)) return false;
      if (paymentModeFilter !== 'ALL' && entry.paymentMode !== paymentModeFilter) return false;
      if (typeFilter !== 'ALL' && entry.type !== typeFilter) return false;
      if (q) {
        return (
          entry.partyName.toLowerCase().includes(q) ||
          entry.voucherNumber.toLowerCase().includes(q) ||
          (entry.referenceNo || '').toLowerCase().includes(q) ||
          entry.narration.toLowerCase().includes(q) ||
          (entry.narrationTamil || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopedEntries, accountFilter, paymentModeFilter, typeFilter, searchTerm]);

  const filteredDebit = filteredEntries.reduce((sum, e) => sum + e.debit, 0);
  const filteredCredit = filteredEntries.reduce((sum, e) => sum + e.credit, 0);

  const periodLabels: Record<PeriodKey, string> = {
    all: tx('All', 'அனைத்தும்'),
    today: tx('Today', 'இன்று'),
    week: tx('This Week', 'இந்த வாரம்'),
    month: tx('This Month', 'இந்த மாதம்'),
    year: tx('This Year', 'இந்த ஆண்டு'),
    custom: tx('Custom', 'தனிப்பயன்'),
  };
  const activeFilterCount =
    (periodFilter !== 'all' ? 1 : 0) +
    (sellerFilter !== 'ALL' ? 1 : 0) +
    (buyerFilter !== 'ALL' ? 1 : 0) +
    (accountFilter !== 'ALL' ? 1 : 0) +
    (typeFilter !== 'ALL' ? 1 : 0) +
    (paymentModeFilter !== 'ALL' ? 1 : 0) +
    (searchTerm.trim() ? 1 : 0);
  const resetFilters = () => {
    setPeriodFilter('all');
    setCustomFrom('');
    setCustomTo('');
    setSellerFilter('ALL');
    setBuyerFilter('ALL');
    setAccountFilter('ALL');
    setTypeFilter('ALL');
    setPaymentModeFilter('ALL');
    setSearchTerm('');
  };

  // Overall Financial Aggregates
  // Inflow / outflow follow the selected period, seller and buyer.
  // Inflow / outflow = real money only (cash, bank, UPI, cheque). Credit bills are book entries:
  // they show up as Trader Receivables / Farmer Payables instead.
  const totalCredit = useMemo(() => scopedEntries.filter(isCashEntry).reduce((sum, e) => sum + e.credit, 0), [scopedEntries]);
  // Balance of each entry's own party account (farmer payable, buyer receivable, mandi income…).
  // Anchored to the live farmer / buyer balance so the newest row always matches "Total Pending".
  const partyBalances = useMemo(
    () => computePartyBalances(ledgerEntries, liveBalanceLookup(sellers, buyers)),
    [ledgerEntries, sellers, buyers]
  );
  const totalDebit = useMemo(() => scopedEntries.filter(isCashEntry).reduce((sum, e) => sum + e.debit, 0), [scopedEntries]);
  // Pending of only the farmers / buyers shown in the table (each party counted once),
  // instead of every party in the system.
  const filteredPending = useMemo(() => {
    const seen = new Set<string>();
    let sum = 0;
    filteredEntries.forEach(e => {
      if (!e.partyId || (e.partyType !== 'Farmer' && e.partyType !== 'Buyer')) return;
      const key = `${e.partyType}:${e.partyId}`;
      if (seen.has(key)) return;
      seen.add(key);
      sum += e.partyType === 'Farmer'
        ? sellers.find(s => s.id === e.partyId)?.payoutBalance ?? 0
        : buyers.find(b => b.id === e.partyId)?.outstandingDues ?? 0;
    });
    return sum;
  }, [filteredEntries, sellers, buyers]);
  const netCashBalance = totalCredit - totalDebit;

  const totalFarmerPayables = useMemo(() => sellers.reduce((sum, s) => sum + s.payoutBalance, 0), [sellers]);
  const totalBuyerReceivables = useMemo(() => buyers.reduce((sum, b) => sum + b.outstandingDues, 0), [buyers]);

  // Handle Farmer Payout Submission
  const handleFarmerPayoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSeller) return;
    if (!(payoutAmount > 0)) {
      setFormError(tx('Enter an amount above zero.', 'பூஜ்ஜியத்திற்கு மேல் தொகையை உள்ளிடவும்.'));
      return;
    }
    if (payoutAmount > selectedSeller.payoutBalance) {
      setFormError(
        tx(
          `Only ₹${selectedSeller.payoutBalance.toLocaleString('en-IN')} is pending for this farmer.`,
          `இந்த விவசாயிக்கு ₹${selectedSeller.payoutBalance.toLocaleString('en-IN')} மட்டுமே நிலுவை.`
        )
      );
      return;
    }
    const ok = recordFarmerPayout(
      selectedSeller.id,
      payoutAmount,
      payoutMode,
      payoutRef || undefined,
      payoutRemarks || undefined
    );
    if (!ok) return;
    setShowPayoutModal(false);
    setPayoutRemarks('');
    setPayoutRef('');
    setFormError('');
  };

  // Handle Buyer Receipt Submission
  const handleBuyerReceiptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBuyer) return;
    if (!(receiptAmount > 0)) {
      setFormError(tx('Enter an amount above zero.', 'பூஜ்ஜியத்திற்கு மேல் தொகையை உள்ளிடவும்.'));
      return;
    }
    if (receiptAmount > selectedBuyer.outstandingDues) {
      setFormError(
        tx(
          `Only ₹${selectedBuyer.outstandingDues.toLocaleString('en-IN')} is due from this buyer.`,
          `இந்த வியாபாரியிடம் ₹${selectedBuyer.outstandingDues.toLocaleString('en-IN')} மட்டுமே பாக்கி.`
        )
      );
      return;
    }
    const ok = recordBuyerReceipt(
      selectedBuyer.id,
      receiptAmount,
      receiptMode,
      receiptRef || undefined,
      receiptRemarks || undefined
    );
    if (!ok) return;
    setShowReceiptModal(false);
    setReceiptRemarks('');
    setReceiptRef('');
    setFormError('');
  };

  // Open the payout / collection form for the farmer or buyer the ledger is filtered to (else the first one).
  const openPayoutModal = () => {
    const s = (sellerFilter !== 'ALL' && sellers.find(x => x.id === sellerFilter)) || selectedSeller;
    if (s) {
      setPayoutSellerId(s.id);
      setPayoutAmount(s.payoutBalance);
    }
    setFormError('');
    setShowPayoutModal(true);
  };
  const openReceiptModal = () => {
    const b = (buyerFilter !== 'ALL' && buyers.find(x => x.id === buyerFilter)) || selectedBuyer;
    if (b) {
      setReceiptBuyerId(b.id);
      setReceiptAmount(b.outstandingDues);
    }
    setFormError('');
    setShowReceiptModal(true);
  };

  // Handle Mandi Expense Submission
  const handleMandiExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (expenseAmount <= 0) return;
    const now = new Date();
    recordMandiExpense({
      date: now.toLocaleDateString('en-GB'),
      time: now.toTimeString().slice(0, 8),
      category: expenseCategory,
      amount: expenseAmount,
      paymentMode: expenseMode,
      paidTo: expensePaidTo || expenseCategory,
      paidFromAccount: expenseFromAccount,
      remarks: expenseRemarks || `Operational expense for ${expenseCategory}`,
    });
    setShowExpenseModal(false);
    setExpenseRemarks('');
    setExpensePaidTo('');
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = 'Voucher,Date,Time,Type,AccountType,PartyName,Debit,Credit,RunningBalance,PaymentMode,Reference,Narration\n';
    const rows = filteredEntries
      .map(
        e =>
          `"${e.voucherNumber}","${e.date}","${e.time}","${e.type}","${e.partyType}","${e.partyName}",${e.debit},${e.credit},${partyBalances.get(e.id) ?? e.runningBalance},"${e.paymentMode}","${e.referenceNo || ''}","${e.narration}"`
      )
      .join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Commission_Shop_Ledger_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  // Print just the ledger table (A4 landscape), not the whole screen.
  const ledgerTableRef = useRef<HTMLDivElement>(null);
  const handlePrintLedger = () =>
    printElement(ledgerTableRef.current, { paper: 'A4-landscape', title: `Ledger-${new Date().toLocaleDateString('en-GB').split('/').join('-')}` });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-sm bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-black uppercase tracking-wider">
              {language === 'ta' ? 'முழுமையான நிதி லெட்ஜர்' : 'General Ledger & Accounts'}
            </span>
            <h2 className="text-xl font-black text-slate-900 dark:text-white">
              {language === 'ta' ? 'மண்டி நிதி லெட்ஜர் & கணக்கு புத்தகம்' : 'Mandi Financial Ledger & Cash Book'}
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {language === 'ta'
              ? 'விவசாயி பட்டுவாடா, வியாபாரி வசூல், மண்டி கமிஷன், கூலி மற்றும் நிர்வாக செலவுகளின் முழுமையான கணக்கு பதிவேடு.'
              : 'Complete Double-Entry Ledger: Farmer settlements, trader collections, mandi commission, labor, and operational expenses.'}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={openPayoutModal}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>{language === 'ta' ? '+ விவசாயி பட்டுவாடா' : '+ Farmer Payout'}</span>
          </button>

          <button
            onClick={openReceiptModal}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
          >
            <ArrowDownLeft className="w-4 h-4" />
            <span>{language === 'ta' ? '+ வியாபாரி வசூல்' : '+ Buyer Collection'}</span>
          </button>

          <button
            onClick={() => setShowExpenseModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{language === 'ta' ? '+ மண்டி செலவு' : '+ Mandi Expense'}</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{tx('CSV', 'CSV பதிவிறக்கம்')}</span>
          </button>

          <button
            onClick={handlePrintLedger}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 text-white text-xs font-bold transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{language === 'ta' ? 'அச்சு' : 'Print'}</span>
          </button>
        </div>
      </div>

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Credit / Inflow */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {tx('Total Inflow (Collections)', 'மொத்த வரவு')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400">
            ₹{totalCredit.toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            {tx('Cash / bank / UPI received', 'ரொக்கம் / வங்கி / UPI வரவு')} · {periodLabels[periodFilter]}
          </div>
        </div>

        {/* Total Debit / Outflow */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {tx('Total Outflow (Disbursals)', 'மொத்த பற்று')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-rose-600 dark:text-rose-400">
            ₹{totalDebit.toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            {tx('Farmer payouts, staff & expenses paid', 'விவசாயி பட்டுவாடா, சம்பளம் & செலவுகள்')} · {periodLabels[periodFilter]}
          </div>
        </div>

        {/* Pending Trader Receivables */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {language === 'ta' ? 'வியாபாரி வர வேண்டிய பாக்கி' : 'Trader Receivables (Dues)'}
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-blue-600 dark:text-blue-400">
            ₹{totalBuyerReceivables.toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            {buyers.filter(b => b.outstandingDues > 0).length} {language === 'ta' ? 'வியாபாரிகளிடம் பாக்கி' : 'traders have balance'}
          </div>
        </div>

        {/* Pending Farmer Payables */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {language === 'ta' ? 'விவசாயிகளுக்கு கொடுக்க வேண்டியவை' : 'Farmer Payables (Pending)'}
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-amber-600 dark:text-amber-400">
            ₹{totalFarmerPayables.toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            {sellers.filter(s => s.payoutBalance > 0).length} {tx('farmers pending payout', 'விவசாயிகளுக்கு பட்டி பாக்கி')}
          </div>
        </div>
      </div>

      {/* 3-Tier Core Ledger Tabs: All Accounts | Seller Ledger | Buyer Ledger | Agent Ledger */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-1.5 shadow-xs flex items-center gap-1.5 overflow-x-auto text-xs font-bold">
        <button
          type="button"
          onClick={() => {
            setAccountFilter('ALL');
          }}
          className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            accountFilter === 'ALL'
              ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-xs font-black'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Wallet className="w-3.5 h-3.5" />
          <span>{language === 'ta' ? 'அனைத்து கணக்குகள்' : 'All Accounts'}</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
            {scopedEntries.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAccountFilter('Farmer');
          }}
          className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            accountFilter === 'Farmer'
              ? 'bg-amber-600 text-white shadow-xs font-black'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          <span>{tx('Seller (Farmer) Ledger', 'விவசாயி பேரேடு')}</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
            {scopedEntries.filter(e => e.partyType === 'Farmer').length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAccountFilter('Buyer');
          }}
          className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            accountFilter === 'Buyer'
              ? 'bg-blue-600 text-white shadow-xs font-black'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>{tx('Buyer (Trader) Ledger', 'வியாபாரி பேரேடு')}</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
            {scopedEntries.filter(e => e.partyType === 'Buyer').length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAccountFilter('Mandi');
          }}
          className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            accountFilter === 'Mandi'
              ? 'bg-purple-600 text-white shadow-xs font-black'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>{tx('Agent (Mandi P&L) Ledger', 'முகவர் (மண்டி லாப-நஷ்ட) பேரேடு')}</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
            {scopedEntries.filter(e => e.partyType === 'Mandi' || e.partyType === 'Expense').length}
          </span>
        </button>
      </div>

      {/* Filters: period, seller, buyer, account, voucher type, payment mode, search */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        {/* Row 1: period */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-xs font-black text-slate-700 dark:text-slate-300">
              <Calendar className="w-4 h-4 text-emerald-600" />
              {tx('Period', 'காலம்')}
            </span>
            <div role="tablist" aria-label={tx('Period', 'காலம்')} className="inline-flex flex-wrap rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
              {(Object.keys(periodLabels) as PeriodKey[]).map(key => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={periodFilter === key}
                  onClick={() => setPeriodFilter(key)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    periodFilter === key
                      ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {periodLabels[key]}
                </button>
              ))}
            </div>
            {periodFilter === 'custom' && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <input
                  type="date"
                  value={customFrom}
                  max={customTo || undefined}
                  onChange={e => setCustomFrom(e.target.value)}
                  aria-label={tx('From date', 'தொடக்க தேதி')}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium dark:[color-scheme:dark]"
                />
                <span className="font-bold text-slate-400">{tx('to', 'வரை')}</span>
                <input
                  type="date"
                  value={customTo}
                  min={customFrom || undefined}
                  onChange={e => setCustomTo(e.target.value)}
                  aria-label={tx('To date', 'முடிவு தேதி')}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium dark:[color-scheme:dark]"
                />
              </div>
            )}
          </div>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="self-start lg:self-auto px-3 py-1.5 rounded-lg text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-bold flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              {tx(`Clear all filters (${activeFilterCount})`, `அனைத்து வடிகட்டிகளையும் நீக்கு (${activeFilterCount})`)}
            </button>
          )}
        </div>

        {/* Row 2: search + dropdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2">
          <div className="relative sm:col-span-2 lg:col-span-4">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder={tx('Search voucher #, party, bill ref, remarks...', 'வவுச்சர், பார்ட்டி, பில் எண், குறிப்பு தேடுக...')}
              className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label={tx('Clear search', 'தேடலை நீக்கு')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Seller (farmer) */}
          <select
            value={sellerFilter}
            onChange={e => setSellerFilter(e.target.value)}
            aria-label={tx('Seller filter', 'விவசாயி வடிகட்டி')}
            className={`lg:col-span-2 px-3 py-2 text-xs rounded-xl border font-bold focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer ${
              sellerFilter !== 'ALL'
                ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
            }`}
          >
            <option value="ALL">{tx('All Sellers', 'அனைத்து விவசாயிகள்')}</option>
            {sellers.map(s => (
              <option key={s.id} value={s.id}>
                {pick(s.name, s.nameTamil)} ({s.village})
              </option>
            ))}
          </select>

          {/* Buyer (trader) */}
          <select
            value={buyerFilter}
            onChange={e => setBuyerFilter(e.target.value)}
            aria-label={tx('Buyer filter', 'வியாபாரி வடிகட்டி')}
            className={`lg:col-span-2 px-3 py-2 text-xs rounded-xl border font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer ${
              buyerFilter !== 'ALL'
                ? 'border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
            }`}
          >
            <option value="ALL">{tx('All Buyers', 'அனைத்து வியாபாரிகள்')}</option>
            {buyers.map(b => (
              <option key={b.id} value={b.id}>
                [{b.paddleNumber}] {pick(b.tradeName, b.tradeNameTamil)}
              </option>
            ))}
          </select>

          {/* Account */}
          <select
            value={accountFilter}
            onChange={e => setAccountFilter(e.target.value as any)}
            aria-label={tx('Account filter', 'கணக்கு வடிகட்டி')}
            className="lg:col-span-2 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="ALL">{tx('All Accounts', 'அனைத்து கணக்குகளும்')}</option>
            <option value="Farmer">{tx('Farmers (Sellers)', 'விவசாயி கணக்கு')}</option>
            <option value="Buyer">{tx('Traders (Buyers)', 'வியாபாரி கணக்கு')}</option>
            <option value="Mandi">{tx('Mandi Revenue', 'மண்டி கமிஷன் வருவாய்')}</option>
            <option value="Expense">{tx('Mandi Expenses', 'நிர்வாக செலவுகள்')}</option>
            <option value="Staff">{tx('Staff Suite', 'பணியாளர் / முன்பணம்')}</option>
          </select>

          {/* Voucher type */}
          <select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value as any)}
            aria-label={tx('Voucher type filter', 'வவுச்சர் வகை வடிகட்டி')}
            className="lg:col-span-1 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="ALL">{tx('All Types', 'அனைத்து வகைகள்')}</option>
            {LEDGER_TYPES.map(type => (
              <option key={type} value={type}>{entryTypeLabel(type)}</option>
            ))}
          </select>

          {/* Payment mode */}
          <select
            value={paymentModeFilter}
            onChange={e => setPaymentModeFilter(e.target.value as any)}
            aria-label={tx('Payment mode filter', 'செலுத்து முறை வடிகட்டி')}
            className="lg:col-span-1 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="ALL">{tx('All Modes', 'அனைத்து முறைகள்')}</option>
            <option value="Cash">{tx('Cash', 'ரொக்கம்')}</option>
            <option value="Bank Transfer">{tx('Bank Transfer', 'வங்கி பரிமாற்றம்')}</option>
            <option value="UPI / GPay">UPI / GPay</option>
            <option value="Cheque">{tx('Cheque', 'காசோலை')}</option>
            <option value="Credit">{tx('Credit Ledger', 'கடன் கணக்கு')}</option>
          </select>
        </div>

        {/* Result summary for the current filters */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <span className="text-slate-500 dark:text-slate-400">
            <strong className="text-slate-900 dark:text-white">{filteredEntries.length}</strong> {tx('entries', 'பதிவுகள்')}
            {periodFilter !== 'all' && <> · {periodLabels[periodFilter]}</>}
            {periodFilter === 'custom' && (customFrom || customTo) && (
              <> ({customFrom ? new Date(customFrom + 'T00:00:00').toLocaleDateString('en-GB') : '…'} – {customTo ? new Date(customTo + 'T00:00:00').toLocaleDateString('en-GB') : '…'})</>
            )}
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            {tx('Total Commission', 'மொத்த கமிஷன்')}:{' '}
            <strong className="font-mono text-purple-600 dark:text-purple-400">
              ₹{filteredEntries
                .filter(e => e.type === 'COMMISSION_INCOME')
                .reduce((s, e) => s + e.credit, 0)
                .toLocaleString('en-IN')}
            </strong>
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            {tx('Total Credit', 'மொத்த வரவு')}: <strong className="font-mono text-emerald-600">₹{filteredCredit.toLocaleString('en-IN')}</strong>
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            {tx('Total Debit', 'மொத்த பற்று')}: <strong className="font-mono text-rose-600">₹{filteredDebit.toLocaleString('en-IN')}</strong>
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            {tx('Total Pending', 'மொத்த நிலுவை')}:{' '}
            <strong className="font-mono text-amber-600 dark:text-amber-400">
              ₹{filteredPending.toLocaleString('en-IN')}
            </strong>
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            {tx('Net', 'நிகரம்')}:{' '}
            <strong className={`font-mono ${filteredCredit - filteredDebit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              ₹{(filteredCredit - filteredDebit).toLocaleString('en-IN')}
            </strong>
          </span>
        </div>
      </div>

      {/* Ledger Table */}
      <div ref={ledgerTableRef} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-black text-sm text-slate-900 dark:text-white uppercase tracking-wider">
              {language === 'ta' ? 'பொது கணக்கு ஏடு' : 'General Ledger Transactions'}
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold">
              {filteredEntries.length} {language === 'ta' ? 'பதிவுகள்' : 'entries'}
            </span>
          </div>
          <span className="text-xs text-slate-400">
            {language === 'ta' ? 'இருப்பு கணக்கிடப்பட்டது' : 'Running Balance Tracked'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 uppercase font-black text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">{language === 'ta' ? 'வவுச்சர் #' : 'Voucher #'}</th>
                <th className="py-3 px-4">{language === 'ta' ? 'தேதி & நேரம்' : 'Date / Time'}</th>
                <th className="py-3 px-4">{language === 'ta' ? 'கணக்கு / பார்ட்டி' : 'Account / Party'}</th>
                <th className="py-3 px-4">{language === 'ta' ? 'வகை' : 'Voucher Type'}</th>
                <th className="py-3 px-4 text-right text-rose-600">{tx('Debit (₹)', 'பற்று (₹)')}</th>
                <th className="py-3 px-4 text-right text-emerald-600">{tx('Credit (₹)', 'வரவு (₹)')}</th>
                <th className="py-3 px-4 text-right">{tx('Pending (₹)', 'நிலுவை (₹)')}</th>
                <th className="py-3 px-4">{language === 'ta' ? 'செலுத்து முறை' : 'Mode'}</th>
                <th className="py-3 px-4">{language === 'ta' ? 'குறிப்பு & விவரம்' : 'Narration / Remarks'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
              {filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                    <p className="font-bold">{language === 'ta' ? 'பதிவுகள் ஏதுமில்லை' : 'No ledger entries match your filter.'}</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {language === 'ta' ? 'புதிய வவுச்சர் உள்ளிட மேலே உள்ள பட்டன்களை பயன்படுத்தவும்.' : 'Click any of the action buttons above to record a new entry.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredEntries.map(entry => (
                  <tr key={entry.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                    {/* Voucher */}
                    <td className="py-3 px-4 font-mono font-bold text-slate-700 dark:text-slate-300">
                      {entry.voucherNumber}
                    </td>

                    {/* Date & Time */}
                    <td className="py-3 px-4 whitespace-nowrap text-slate-500 dark:text-slate-400">
                      <div>{entry.date}</div>
                      <div className="text-[10px] text-slate-400">{entry.time}</div>
                    </td>

                    {/* Account / Party */}
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <span>{partyDisplayName(entry)}</span>
                        {entry.partyCode && (
                          <span className="px-1.5 py-0.2 rounded-sm bg-slate-100 dark:bg-slate-800 text-[10px] font-mono text-slate-500">
                            {entry.partyCode}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            entry.partyType === 'Farmer'
                              ? 'bg-amber-500'
                              : entry.partyType === 'Buyer'
                                ? 'bg-emerald-500'
                                : entry.partyType === 'Mandi'
                                  ? 'bg-purple-500'
                                  : entry.partyType === 'Expense'
                                    ? 'bg-rose-500'
                                    : 'bg-blue-500'
                          }`}
                        />
                        <span>{partyTypeLabel(entry.partyType)}</span>
                        {entry.referenceNo && <span>• {tx('Ref', 'குறிப்பு எண்')}: {entry.referenceNo}</span>}
                      </div>
                    </td>

                    {/* Type Badge */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          entry.type === 'AUCTION_SALE'
                            ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                            : entry.type === 'FARMER_PAYOUT'
                              ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                              : entry.type === 'BUYER_COLLECTION'
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                : entry.type === 'COMMISSION_INCOME'
                                  ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300'
                                  : entry.type === 'EXPENSE_PAYMENT'
                                    ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {entryTypeLabel(entry.type)}
                      </span>
                    </td>

                    {/* Debit */}
                    <td className="py-3 px-4 text-right font-bold text-rose-600 dark:text-rose-400 font-mono">
                      {entry.debit > 0 ? `₹${entry.debit.toLocaleString('en-IN')}` : '—'}
                    </td>

                    {/* Credit */}
                    <td className="py-3 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                      {entry.credit > 0 ? `₹${entry.credit.toLocaleString('en-IN')}` : '—'}
                    </td>

                    {/* Pending Amount */}
                    <td className="py-3 px-4 text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                      {/* Running balance of this party's account right after this entry
                          (bill-by-bill), not the party's current total repeated on every row. */}
                      {entry.partyType === 'Farmer' || entry.partyType === 'Buyer'
                        ? `₹${(partyBalances.get(entry.id) ?? entry.runningBalance ?? 0).toLocaleString('en-IN')}`
                        : '—'}
                    </td>

                    {/* Mode */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-medium">
                        {paymentModeLabel(entry.paymentMode)}
                      </span>
                    </td>

                    {/* Narration */}
                    <td className="py-3 px-4 max-w-xs text-slate-600 dark:text-slate-400 text-xs">
                      <div>{pick(entry.narration, entry.narrationTamil)}</div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: Farmer Payout Modal */}
      {showPayoutModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl max-w-lg w-[95vw] sm:w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="font-black text-slate-900 dark:text-white text-base">
                  {language === 'ta' ? 'விவசாயி பட்டி பட்டுவாடா பதிவு' : 'Record Farmer Settlement Payout'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {language === 'ta' ? 'விவசாயிக்கு ரொக்கம் அல்லது வங்கி மூலம் தொகை செலுத்துதல்.' : 'Disburse pending settlement to registered farmer.'}
                </p>
              </div>
              <button onClick={() => setShowPayoutModal(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFarmerPayoutSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Select Farmer', 'விவசாயியைத் தேர்வு செய்க')}
                </label>
                <select
                  value={selectedSeller?.id || ''}
                  onChange={e => {
                    setPayoutSellerId(e.target.value);
                    const s = sellers.find(sel => sel.id === e.target.value);
                    if (s) setPayoutAmount(s.payoutBalance);
                    setFormError('');
                  }}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                >
                  {sellers.map(s => (
                    <option key={s.id} value={s.id}>
                      {pick(s.name, s.nameTamil)} ({s.village}) — {tx('Pending', 'நிலுவை')}: ₹{s.payoutBalance.toLocaleString('en-IN')}
                    </option>
                  ))}
                </select>
                {selectedSeller && (
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{tx('A/c', 'கணக்கு')}: {selectedSeller.bankDetails.bankName || tx('Cash Payout', 'ரொக்க பட்டுவாடா')}</span>
                    <span className="font-bold text-amber-600">{tx('Pending', 'நிலுவை')}: ₹{selectedSeller.payoutBalance.toLocaleString('en-IN')}</span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Payout Amount (₹)', 'செலுத்தும் தொகை (₹)')}
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={payoutAmount}
                    onChange={e => { setPayoutAmount(Number(e.target.value)); setFormError(''); }}
                    className="w-full pl-8 pr-3 py-2 text-sm font-black rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    required
                  />
                </div>
                {formError && <div className="mt-1 text-[11px] font-bold text-rose-600">{formError}</div>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {tx('Payment Mode', 'செலுத்து முறை')}
                  </label>
                  <select
                    value={payoutMode}
                    onChange={e => setPayoutMode(e.target.value as PaymentMode)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                  >
                    <option value="Cash">{tx('Cash', 'ரொக்கம்')}</option>
                    <option value="Bank Transfer">{tx('Bank Transfer (NEFT/IMPS)', 'வங்கி பரிமாற்றம் (NEFT/IMPS)')}</option>
                    <option value="UPI / GPay">UPI / GPay</option>
                    <option value="Cheque">{tx('Cheque', 'காசோலை')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {language === 'ta' ? 'பரிவர்த்தனை / UTR குறிப்பு' : 'Reference / UTR #'}
                  </label>
                  <input
                    type="text"
                    value={payoutRef}
                    onChange={e => setPayoutRef(e.target.value)}
                    placeholder={tx('e.g. UTR-98214', 'எ.கா. UTR-98214')}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Narration / Remarks', 'விவரம் / குறிப்பு')}
                </label>
                <input
                  type="text"
                  value={payoutRemarks}
                  onChange={e => setPayoutRemarks(e.target.value)}
                  placeholder={tx('e.g. Cleared settlement for Poovan lots', 'எ.கா. பூவன் லாட்டுகளுக்கான பட்டி தீர்வு')}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowPayoutModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {language === 'ta' ? 'ரத்து' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shadow-md cursor-pointer"
                >
                  {language === 'ta' ? 'பட்டுவாடா உறுதி செய்' : 'Confirm Payout'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Buyer Receipt Modal */}
      {showReceiptModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl max-w-lg w-[95vw] sm:w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="font-black text-slate-900 dark:text-white text-base">
                  {language === 'ta' ? 'வியாபாரி தொகை வசூல் பதிவு' : 'Record Trader Payment Collection'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {language === 'ta' ? 'வியாபாரியிடம் இருந்து பெற்ற தொகை வரவு வைத்து கடன் பாக்கி குறைத்தல்.' : 'Receive trade payments from buyer.'}
                </p>
              </div>
              <button onClick={() => setShowReceiptModal(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBuyerReceiptSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Select Trader', 'வியாபாரியைத் தேர்வு செய்க')}
                </label>
                <select
                  value={selectedBuyer?.id || ''}
                  onChange={e => {
                    setReceiptBuyerId(e.target.value);
                    const b = buyers.find(buy => buy.id === e.target.value);
                    if (b) setReceiptAmount(b.outstandingDues);
                    setFormError('');
                  }}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                >
                  {buyers.map(b => (
                    <option key={b.id} value={b.id}>
                      {pick(b.tradeName, b.tradeNameTamil)} [{b.paddleNumber}] — {tx('Dues', 'பாக்கி')}: ₹{b.outstandingDues.toLocaleString('en-IN')}
                    </option>
                  ))}
                </select>
                {selectedBuyer && (
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{tx('Deposit', 'வைப்புத்தொகை')}: ₹{selectedBuyer.depositAmount.toLocaleString('en-IN')}</span>
                    <span className="font-bold text-emerald-600">{tx('Dues', 'பாக்கி')}: ₹{selectedBuyer.outstandingDues.toLocaleString('en-IN')}</span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Received Amount (₹)', 'வசூல் தொகை (₹)')}
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={receiptAmount}
                    onChange={e => { setReceiptAmount(Number(e.target.value)); setFormError(''); }}
                    className="w-full pl-8 pr-3 py-2 text-sm font-black rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    required
                  />
                </div>
                {formError && <div className="mt-1 text-[11px] font-bold text-rose-600">{formError}</div>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {tx('Payment Mode', 'செலுத்து முறை')}
                  </label>
                  <select
                    value={receiptMode}
                    onChange={e => setReceiptMode(e.target.value as PaymentMode)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                  >
                    <option value="UPI / GPay">UPI / GPay / PhonePe</option>
                    <option value="Bank Transfer">{tx('Bank Transfer (NEFT/RTGS)', 'வங்கி பரிமாற்றம் (NEFT/RTGS)')}</option>
                    <option value="Cash">{tx('Cash', 'ரொக்கம்')}</option>
                    <option value="Cheque">{tx('Cheque', 'காசோலை')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {language === 'ta' ? 'பரிவர்த்தனை ID / குறிப்பு' : 'UPI Txn / Cheque #'}
                  </label>
                  <input
                    type="text"
                    value={receiptRef}
                    onChange={e => setReceiptRef(e.target.value)}
                    placeholder={tx('e.g. UPI-9843-12', 'எ.கா. UPI-9843-12')}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Narration / Remarks', 'விவரம் / குறிப்பு')}
                </label>
                <input
                  type="text"
                  value={receiptRemarks}
                  onChange={e => setReceiptRemarks(e.target.value)}
                  placeholder={tx('e.g. Floor auction dues clearance', 'எ.கா. ஏல பாக்கி தீர்வு')}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowReceiptModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {language === 'ta' ? 'ரத்து' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md cursor-pointer"
                >
                  {language === 'ta' ? 'வசூல் பதிவு செய்' : 'Record Collection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Mandi Operational Expense Modal */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl max-w-lg w-[95vw] sm:w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="font-black text-slate-900 dark:text-white text-base">
                  {language === 'ta' ? 'மண்டி நிர்வாக செலவு பதிவு' : 'Record Mandi Operational Expense'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {language === 'ta' ? 'எடை கூலி, மின்சாரம், பராமரிப்பு, தேநீர் போன்ற செலவுகள்.' : 'Disburse daily operational & labor costs.'}
                </p>
              </div>
              <button onClick={() => setShowExpenseModal(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleMandiExpenseSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Expense Category', 'செலவு வகை')}
                </label>
                <select
                  value={expenseCategory}
                  onChange={e => setExpenseCategory(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                >
                  <option value="Coolie & Labor">{tx('Coolie & Labor', 'சுமை & எடை கூலி')}</option>
                  <option value="Electricity & Water">{tx('Electricity & Water', 'மின்சாரம் & குடிநீர்')}</option>
                  <option value="Platform Maintenance">{tx('Platform & Shed Maintenance', 'மண்டி பராமரிப்பு')}</option>
                  <option value="Tea & Refreshment">{tx('Tea & Refreshment', 'தேநீர் & சிற்றுண்டி')}</option>
                  <option value="Stationery & Printing">{tx('Stationery & Printing', 'எழுதுபொருள் & ரசீது அச்சு')}</option>
                  <option value="Fuel & Transport">{tx('Fuel & Transport', 'எரிபொருள் & போக்குவரத்து')}</option>
                  <option value="License & Statutory">{tx('License & Statutory', 'உரிமம் & சட்டப்பூர்வ கட்டணம்')}</option>
                  <option value="Other">{tx('Other', 'இதர செலவு')}</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {tx('Amount (₹)', 'செலவு தொகை (₹)')}
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                    <input
                      type="number"
                      min="1"
                      value={expenseAmount}
                      onChange={e => setExpenseAmount(Number(e.target.value))}
                      className="w-full pl-8 pr-3 py-2 text-sm font-black rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {tx('Payment Mode', 'செலுத்து முறை')}
                  </label>
                  <select
                    value={expenseMode}
                    onChange={e => setExpenseMode(e.target.value as PaymentMode)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                  >
                    <option value="Cash">{tx('Cash Drawer', 'ரொக்கப் பெட்டி')}</option>
                    <option value="Bank Transfer">{tx('Bank Transfer (HDFC/Axis)', 'வங்கி பரிமாற்றம் (HDFC/Axis)')}</option>
                    <option value="UPI / GPay">UPI / GPay</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Paid To (Person / Vendor)', 'பெறுபவர் பெயர்')}
                </label>
                <input
                  type="text"
                  value={expensePaidTo}
                  onChange={e => setExpensePaidTo(e.target.value)}
                  placeholder={tx('e.g. Nayinarkulam Porter Gang', 'எ.கா. நயினார்குளம் சுமைதூக்கும் குழு')}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Remarks', 'விளக்கம் / குறிப்பு')}
                </label>
                <input
                  type="text"
                  value={expenseRemarks}
                  onChange={e => setExpenseRemarks(e.target.value)}
                  placeholder={tx('e.g. Weighment scale calibration & bunch handling', 'எ.கா. எடை தராசு சரிபார்ப்பு & தார் கையாளுதல்')}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowExpenseModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {language === 'ta' ? 'ரத்து' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-md cursor-pointer"
                >
                  {language === 'ta' ? 'செலவு சேமி' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
