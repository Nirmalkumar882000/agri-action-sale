import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import {
  Seller,
  Buyer,
  AuctionTransaction,
  MandiProfile,
  PaymentMode,
  SmsLogEntry,
  WhatsAppLogEntry,
  Language,
} from '../types';
import { localizeBilingual } from '../utils/i18n';
import { getInvoiceSettings, invoicePhones, invoiceStatutoryLine } from '../utils/invoiceSettings';
import {
  FileSpreadsheet,
  Download,
  Printer,
  Search,
  MessageSquare,
  FileText,
  User,
  Building2,
  Calendar,
  CheckCircle2,
  Receipt,
  Store,
  Save,
  Check,
  TrendingUp,
  ArrowUpRight,
  ArrowDownLeft,
  DollarSign,
  AlertCircle,
  Briefcase,
  ShieldAlert,
  Percent,
  CreditCard,
  Crown,
  BookOpen,
  Eye,
  Send,
  X,
  Phone,
  Filter,
  ArrowLeft,
  RotateCw,
  Maximize2,
  Sparkles,
} from 'lucide-react';
import { FarmerPattiSlip } from '../components/receipts/FarmerPattiSlip';
import { KvsA5Receipt } from '../components/receipts/KvsA5Receipt';
import { PosThermalReceipt } from '../components/receipts/PosThermalReceipt';
import { LedgerView } from './LedgerView';

interface ReportsViewProps {
  onNavigate?: (path: string) => void;
  initialTab?:
    | 'seller-report'
    | 'buyer-report'
    | 'agent-report'
    | 'sms-log'
    | 'whatsapp-log'
    | 'ledger'
    | 'sales'
    | 'pos-bill'
    | 'a5-sheet'
    | 'company-profile';
}

const getUnitLabel = (language: Language, itemType?: string, unit?: string) => {
  const L = (en: string, ta: string) => (language === 'ta' ? ta : en);
  const str = `${itemType || ''} ${unit || ''}`.toLowerCase();
  if (str.includes('leaf') || str.includes('இலை') || str.includes('bundle') || str.includes('கட்டு')) return L('Bundle', 'கட்டு');
  if (str.includes('crate') || str.includes('கூடை')) return L('Crate', 'கூடை');
  if (str.includes('bag') || str.includes('மூட்டை')) return L('Bag', 'மூட்டை');
  if (str.includes('box') || str.includes('பெட்டி')) return L('Box', 'பெட்டி');
  if (str.includes('kg') || str.includes('கிலோ')) return L('Kg', 'கிலோ');
  if (str.includes('quintal') || str.includes('குவின்டால்')) return L('Quintal', 'குவின்டால்');
  if (str.includes('piece') || str.includes('எண்ணிக்கை')) return L('Piece', 'எண்ணிக்கை');
  if (str.includes('ton') || str.includes('டன்')) return L('Ton', 'டன்');
  if (str.includes('bunch') || str.includes('தார்')) return L('Bunch', 'தார்');
  return unit
    ? localizeBilingual(unit, language).split(' ')[0]
    : localizeBilingual(itemType, language) || L('Unit', 'அளவு');
};

// Ranked horizontal bar list used by the report analysis panels
const RankBars: React.FC<{
  rows: Array<{ key: string; label: string; sub?: string; value: number; note?: string }>;
  emptyText: string;
  barClass?: string;
  action?: (key: string) => React.ReactNode;
}> = ({ rows, emptyText, barClass = 'bg-emerald-600', action }) => {
  if (rows.length === 0) return <p className="text-xs text-slate-400 py-6 text-center">{emptyText}</p>;
  const max = Math.max(...rows.map(r => r.value), 1);
  return (
    <ul className="space-y-2.5">
      {rows.map(r => (
        <li key={r.key} className="text-xs">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="min-w-0 truncate">
              <span className="font-bold text-slate-800 dark:text-slate-100">{r.label}</span>
              {r.sub && <span className="text-slate-400 ml-1.5">{r.sub}</span>}
            </span>
            <span className="flex items-center gap-2 shrink-0">
              <span className="font-mono font-bold text-slate-900 dark:text-white">₹{Math.round(r.value).toLocaleString('en-IN')}</span>
              {r.note && <span className="text-[10px] text-slate-400 font-mono w-10 text-right">{r.note}</span>}
              {action?.(r.key)}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className={`h-full rounded-full ${barClass}`} style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
};

export const ReportsView: React.FC<ReportsViewProps> = ({ onNavigate, initialTab = 'seller-report' }) => {
  const {
    t,
    language,
    tx: tr,
    pick,
    profile,
    updateProfile,
    transactions,
    sellers,
    buyers,
    ledgerEntries,
    mandiExpenses,
    smsLogs,
    addSmsLog,
    whatsAppLogs,
    addWhatsAppLog,
    settleFarmerPayout,
    recordBuyerPayment,
    recordFarmerPayout,
    recordBuyerReceipt,
  } = useApp();

  // Active Main Tab
  const [activeTab, setActiveTab] = useState<
    | 'seller-report'
    | 'buyer-report'
    | 'agent-report'
    | 'sms-log'
    | 'whatsapp-log'
    | 'ledger'
    | 'sales'
    | 'pos-bill'
    | 'a5-sheet'
    | 'company-profile'
  >(initialTab);

  // Localized label for status values (data values stay English for logic)
  const statusLabel = (s: string) => {
    if (s === 'COMPLETED') return tr('COMPLETED', 'முடிந்தது');
    if (s === 'Product Received') return tr('Product Received', 'சரக்கு வரவு');
    if (s === 'SENT') return tr('SENT', 'அனுப்பப்பட்டது');
    if (s === 'DELIVERED') return tr('DELIVERED', 'சென்றடைந்தது');
    if (s === 'READ') return tr('READ', 'படிக்கப்பட்டது');
    if (s === 'FAILED') return tr('FAILED', 'தோல்வி');
    if (s === 'PENDING') return tr('PENDING', 'நிலுவையில்');
    return s;
  };

  // Filter & Generate Form States
  const [datePreset, setDatePreset] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [reportType, setReportType] = useState<string>('all');
  const [selectedSellerFilter, setSelectedSellerFilter] = useState<string>('all');
  const [selectedBuyerFilter, setSelectedBuyerFilter] = useState<string>('all');
  const [minAmount, setMinAmount] = useState<string>('');
  const [auctionSource, setAuctionSource] = useState<string>('all');
  const [lotNameFilter, setLotNameFilter] = useState<string>('all');

  // Applied Filter Snapshot
  const [appliedFilters, setAppliedFilters] = useState({
    datePreset: 'all',
    dateFrom: '',
    dateTo: '',
    reportType: 'all',
    seller: 'all',
    buyer: 'all',
    minAmount: 0,
    auctionSource: 'all',
    lotName: 'all',
  });

  // Sorting state: 'asc' | 'desc' (by date) | 'total-asc' | 'total-desc' (by amount)
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | 'total-asc' | 'total-desc'>('desc');

  // Pagination state
  const [rowsPerPage, setRowsPerPage] = useState<number>(50);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Modals state
  const [modalA5Tx, setModalA5Tx] = useState<AuctionTransaction | null>(null);
  const [modalPosTx, setModalPosTx] = useState<AuctionTransaction | null>(null);
  const [viewDetailTx, setViewDetailTx] = useState<AuctionTransaction | null>(null);
  const [viewSmsItem, setViewSmsItem] = useState<SmsLogEntry | null>(null);

  // Receipt View Desk State (Matching Screenshot 1 for View button)
  const [reportViewDesk, setReportViewDesk] = useState<'table' | 'receipt-view'>('table');
  const [previewDeskTx, setPreviewDeskTx] = useState<AuctionTransaction | null>(null);
  const [previewDeskType, setPreviewDeskType] = useState<'seller' | 'buyer' | 'agent'>('seller');
  const [previewDeskSummary, setPreviewDeskSummary] = useState<any>(null);
  const [receiptMode, setReceiptMode] = useState<'mandi-a5' | 'invoice-a4'>('mandi-a5');
  const [receiptFormat, setReceiptFormat] = useState<'mandi-tamil' | 'pos-english'>('mandi-tamil');

  // PDF Preview Modal State (Matching Screenshots 1 & 2 for PDF button)
  const [showPdfPreviewModal, setShowPdfPreviewModal] = useState<boolean>(false);
  const [pdfZoom, setPdfZoom] = useState<number>(73);
  const [pdfRotation, setPdfRotation] = useState<number>(0);

  const openReceiptDesk = (
    tx: AuctionTransaction,
    type: 'seller' | 'buyer' | 'agent',
    summary?: any
  ) => {
    setPreviewDeskTx(tx);
    setPreviewDeskType(type);
    setPreviewDeskSummary(summary || null);
    setReportViewDesk('receipt-view');
  };

  // Send Message Modal
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [shareRecipients, setShareRecipients] = useState<Array<{ key: string; name: string; mobile: string; sent?: 'SMS' | 'WhatsApp' | 'both' }>>([]);
  const [manualMobile, setManualMobile] = useState('');
  const [manualName, setManualName] = useState('');
  const [shareCopied, setShareCopied] = useState(false);
  const [messageType, setMessageType] = useState<'SMS' | 'WhatsApp'>('SMS');
  const [customMessage, setCustomMessage] = useState('');

  // Farmer Patti & Quick Action Modals
  const [selectedFarmerId, setSelectedFarmerId] = useState<string>(sellers[0]?.id || '');
  const [showPattiSlip, setShowPattiSlip] = useState(false);
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState<number>(0);
  const [payoutMode, setPayoutMode] = useState<PaymentMode>('Cash');
  const [payoutRef, setPayoutRef] = useState('');

  const [selectedBuyerId, setSelectedBuyerId] = useState<string>(buyers[0]?.id || '');
  const [showCollectModal, setShowCollectModal] = useState(false);
  const [collectAmount, setCollectAmount] = useState<number>(0);
  const [collectMode, setCollectMode] = useState<PaymentMode>('UPI / GPay');
  const [collectRef, setCollectRef] = useState('');

  // Selected Bill for POS / A5 tabs
  const [selectedBillId, setSelectedBillId] = useState<string>(transactions[0]?.id || '');
  const activeBill = transactions.find(t => t.id === selectedBillId) || transactions[0];

  // Mandi Profile data
  const [profileData, setProfileData] = useState<MandiProfile>(profile);
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    setProfileData(profile);
  }, [profile]);

  // Handle Date Preset Selection
  const handleDatePresetChange = (preset: string) => {
    setDatePreset(preset);
    const today = new Date();
    const formatDate = (d: Date) => d.toISOString().split('T')[0];

    if (preset === 'today') {
      const formatted = formatDate(today);
      setDateFrom(formatted);
      setDateTo(formatted);
    } else if (preset === 'yesterday') {
      const y = new Date(today);
      y.setDate(y.getDate() - 1);
      const formatted = formatDate(y);
      setDateFrom(formatted);
      setDateTo(formatted);
    } else if (preset === 'week') {
      const w = new Date(today);
      w.setDate(w.getDate() - 7);
      setDateFrom(formatDate(w));
      setDateTo(formatDate(today));
    } else if (preset === 'month') {
      const m = new Date(today.getFullYear(), today.getMonth(), 1);
      setDateFrom(formatDate(m));
      setDateTo(formatDate(today));
    } else if (preset === 'last-month') {
      const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const end = new Date(today.getFullYear(), today.getMonth(), 0);
      setDateFrom(formatDate(start));
      setDateTo(formatDate(end));
    } else if (preset === 'all') {
      setDateFrom('');
      setDateTo('');
    }
  };

  // Apply Filter Handler
  const handleApplyFilter = () => {
    setAppliedFilters({
      datePreset,
      dateFrom,
      dateTo,
      reportType,
      seller: selectedSellerFilter,
      buyer: selectedBuyerFilter,
      minAmount: minAmount ? Number(minAmount) : 0,
      auctionSource,
      lotName: lotNameFilter,
    });
    setCurrentPage(1);
  };

  // Clear Filter Handler
  const handleClearFilter = () => {
    setDatePreset('all');
    setDateFrom('');
    setDateTo('');
    setReportType('all');
    setSelectedSellerFilter('all');
    setSelectedBuyerFilter('all');
    setMinAmount('');
    setAuctionSource('all');
    setLotNameFilter('all');
    setAppliedFilters({
      datePreset: 'all',
      dateFrom: '',
      dateTo: '',
      reportType: 'all',
      seller: 'all',
      buyer: 'all',
      minAmount: 0,
      auctionSource: 'all',
      lotName: 'all',
    });
    setCurrentPage(1);
  };

  // Parse transaction date for filtering/sorting
  const parseTxDate = (dateStr: string): number => {
    if (!dateStr) return 0;
    // Handle DD/MM/YYYY or YYYY-MM-DD
    if (dateStr.includes('/')) {
      const parts = dateStr.split('/');
      if (parts.length === 3) {
        return new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0])).getTime();
      }
    }
    return new Date(dateStr).getTime() || 0;
  };

  // Base Filtered Transactions
  const filteredTransactions = useMemo(() => {
    let list = [...transactions];

    // Seller Filter
    if (appliedFilters.seller !== 'all') {
      list = list.filter(
        tx =>
          tx.sellerId === appliedFilters.seller ||
          tx.sellerName.toLowerCase().includes(appliedFilters.seller.toLowerCase())
      );
    }

    // Buyer Filter
    if (appliedFilters.buyer !== 'all') {
      list = list.filter(
        tx =>
          tx.buyerId === appliedFilters.buyer ||
          tx.buyerTradeName.toLowerCase().includes(appliedFilters.buyer.toLowerCase()) ||
          tx.buyerName.toLowerCase().includes(appliedFilters.buyer.toLowerCase())
      );
    }

    // Min Amount Filter
    if (appliedFilters.minAmount > 0) {
      list = list.filter(tx => tx.grossAmount >= appliedFilters.minAmount);
    }

    // Date Range Filter
    if (appliedFilters.dateFrom) {
      const fromTime = new Date(appliedFilters.dateFrom).getTime();
      list = list.filter(tx => parseTxDate(tx.date) >= fromTime);
    }
    if (appliedFilters.dateTo) {
      const toTime = new Date(appliedFilters.dateTo).getTime() + 86400000; // end of day
      list = list.filter(tx => parseTxDate(tx.date) <= toTime);
    }

    // Lot Name / Crop Variety Filter
    if (appliedFilters.lotName !== 'all') {
      list = list.filter(
        tx =>
          tx.productName.toLowerCase().includes(appliedFilters.lotName.toLowerCase()) ||
          tx.variety.toLowerCase().includes(appliedFilters.lotName.toLowerCase())
      );
    }

    // Sorting
    list.sort((a, b) => {
      if (sortOrder === 'asc') return parseTxDate(a.date) - parseTxDate(b.date);
      if (sortOrder === 'desc') return parseTxDate(b.date) - parseTxDate(a.date);
      if (sortOrder === 'total-asc') return a.grossAmount - b.grossAmount;
      if (sortOrder === 'total-desc') return b.grossAmount - a.grossAmount;
      return 0;
    });

    return list;
  }, [transactions, appliedFilters, sortOrder]);

  // Aggregated Summary by Seller (For Seller Report Table Matching Image 1 & PDF)
  const sellerSummaryList = useMemo(() => {
    // Generic grouping if custom transactions
    const map = new Map<string, {
      sellerId: string;
      sellerName: string;
      sellerVillage: string;
      totalQty: number;
      totalAmount: number;
      netAmount: number;
      rentAmount: number;
      status: string;
      sampleTx: AuctionTransaction;
      txCount: number;
      mobile: string;
    }>();

    filteredTransactions.forEach(tx => {
      const key = `${tx.sellerName}_${tx.date}`;
      const existing = map.get(key);
      const isCompleted = tx.billNumber !== '101';
      const status = isCompleted ? 'COMPLETED' : 'Product Received';

      if (!existing) {
        map.set(key, {
          sellerId: tx.sellerId,
          sellerName: tx.sellerName,
          sellerVillage: tx.sellerVillage,
          totalQty: tx.quantity,
          totalAmount: tx.grossAmount,
          netAmount: tx.netFarmerPayable || tx.grossAmount,
          rentAmount: tx.rentAmount || 0,
          status,
          sampleTx: tx,
          txCount: 1,
          mobile: sellers.find(s => s.id === tx.sellerId)?.mobile || '',
        });
      } else {
        existing.totalQty += tx.quantity;
        existing.totalAmount += tx.grossAmount;
        existing.netAmount += (tx.netFarmerPayable || tx.grossAmount);
        existing.rentAmount += (tx.rentAmount || 0);
        existing.txCount += 1;
        if (status === 'COMPLETED') existing.status = 'COMPLETED';
      }
    });

    const result = Array.from(map.values());
    result.sort((a, b) => {
      if (sortOrder === 'total-asc') return a.totalAmount - b.totalAmount;
      if (sortOrder === 'total-desc') return b.totalAmount - a.totalAmount;
      return 0;
    });
    return result;
  }, [filteredTransactions, sellers, sortOrder]);

  // Buyer Report Rows (Matching Image 2 and Buyer PDF Preview exactly)
  const buyerReportRows = useMemo(() => {
    // One row per sale, built from the live (already filtered) transactions
    return filteredTransactions.map(tx => {
      const b = buyers.find(x => x.id === tx.buyerId);
      return {
        id: tx.id,
        buyerId: tx.buyerId,
        buyerName: tx.buyerTradeName || tx.buyerName,
        mobile: b?.mobile || '',
        qty: tx.quantity,
        grossAmount: tx.grossAmount,
        sellerName: tx.sellerName,
        sellerVillage: tx.sellerVillage,
        date: tx.date,
        sampleTx: tx,
      };
    });
  }, [filteredTransactions, buyers]);

  // Filtered SMS Logs (For Image 4)
  const filteredSmsLogs = useMemo(() => {
    let list = [...smsLogs];
    if (appliedFilters.seller !== 'all') {
      list = list.filter(
        item =>
          item.sellerName.toLowerCase().includes(appliedFilters.seller.toLowerCase()) ||
          item.mobile.includes(appliedFilters.seller)
      );
    }
    return list;
  }, [smsLogs, appliedFilters.seller]);

  // Key KPI Calculations
  const totalTransactionsCount = filteredTransactions.length;
  const totalRevenue = useMemo(
    () => filteredTransactions.reduce((sum, tx) => sum + tx.grossAmount, 0),
    [filteredTransactions]
  );
  const totalCommission = useMemo(
    () => filteredTransactions.reduce((sum, tx) => sum + tx.commissionAmount, 0),
    [filteredTransactions]
  );
  const netToSellers = useMemo(
    () => filteredTransactions.reduce((sum, tx) => sum + tx.netFarmerPayable, 0),
    [filteredTransactions]
  );
  const totalBalance = netToSellers;

  // Buyer Specific KPIs
  const totalBuyerBilled = useMemo(
    () => filteredTransactions.reduce((sum, tx) => sum + tx.buyerTotalBilled, 0),
    [filteredTransactions]
  );
  const totalBuyerFee = useMemo(
    () => filteredTransactions.reduce((sum, tx) => sum + tx.buyerMarketFee, 0),
    [filteredTransactions]
  );
  const totalBuyerDues = useMemo(
    () => buyers.reduce((sum, b) => sum + b.outstandingDues, 0),
    [buyers]
  );

  // Agent Specific KPIs
  const totalMandiExpenses = useMemo(
    () => mandiExpenses.reduce((sum, e) => sum + e.amount, 0),
    [mandiExpenses]
  );
  const totalServiceCharges = useMemo(
    () => filteredTransactions.reduce((sum, tx) => sum + tx.coolieAmount + tx.rentAmount + tx.magimaiAmount, 0),
    [filteredTransactions]
  );
  const netMandiProfit = totalCommission + totalServiceCharges - totalMandiExpenses;

  // Active Label for Results
  const resultsDateLabel = useMemo(() => {
    if (appliedFilters.datePreset === 'today') return tr('Today', 'இன்று');
    if (appliedFilters.datePreset === 'yesterday') return tr('Yesterday', 'நேற்று');
    if (appliedFilters.datePreset === 'week') return tr('This Week', 'இந்த வாரம்');
    if (appliedFilters.datePreset === 'month') return tr('This Month', 'இந்த மாதம்');
    if (appliedFilters.datePreset === 'last-month') return tr('Last Month', 'கடந்த மாதம்');
    if (appliedFilters.dateFrom && appliedFilters.dateTo) {
      return tr(
        `${appliedFilters.dateFrom} to ${appliedFilters.dateTo}`,
        `${appliedFilters.dateFrom} முதல் ${appliedFilters.dateTo} வரை`
      );
    }
    return tr('All Dates', 'அனைத்து தேதிகள்');
  }, [appliedFilters, language]);

  // All printed headers come from Profile → Invoice & Bill Settings
  const inv = getInvoiceSettings(profile);
  const invPhones = invoicePhones(inv);
  const invStatutory = invoiceStatutoryLine(inv);
  const shopTitle = pick(inv.title, inv.titleTamil) || profile.shopName;
  const shopPlace = pick(inv.address, inv.addressTamil) || '';
  const shopDescription = pick(inv.description, inv.descriptionTamil) || '';

  // Export Daily / Filtered Excel / CSV (Matching Image 1 & 2 layout)
  const exportFilteredExcel = () => {
    let csvContent = '\uFEFF'; // UTF-8 BOM
    const todayStr = new Date().toLocaleDateString('en-GB');

    if (activeTab === 'seller-report') {
      csvContent += `${shopTitle}\n`;
      csvContent += `${tr('SELLER REPORT', 'விவசாயி அறிக்கை')}\n`;
      csvContent += `${shopPlace},,${todayStr}\n\n`;
      csvContent += `${tr('S.No,Seller Name,Qty,Rent,Total Amount (Rs.)', 'வ.எண்,விவசாயி பெயர்,அளவு,வாடகை,மொத்த தொகை (ரூ.)')}\n`;
      sellerSummaryList.forEach((row, idx) => {
        csvContent += `${idx + 1},"${row.sellerName} (${row.sellerVillage})",${row.totalQty},-,${row.netAmount}\n`;
      });
      const totQty = sellerSummaryList.reduce((s, r) => s + r.totalQty, 0);
      const totNet = sellerSummaryList.reduce((s, r) => s + r.netAmount, 0);
      csvContent += `\n${tr('Total Qty', 'மொத்த அளவு')}: ${totQty},${tr('Total Rent', 'மொத்த வாடகை')}: ${tr('Rs.', 'ரூ.')} 0,${tr('Total Amount', 'மொத்த தொகை')}: ${tr('Rs.', 'ரூ.')} ${totNet}\n`;
    } else if (activeTab === 'buyer-report') {
      csvContent += `${shopTitle}\n`;
      csvContent += `${tr('BUYER REPORT', 'வியாபாரி அறிக்கை')}\n`;
      csvContent += `${shopPlace},,${todayStr}\n\n`;
      csvContent += `${tr('Buyer Name,Qty,Total Amount (Rs.)', 'வியாபாரி பெயர்,அளவு,மொத்த தொகை (ரூ.)')}\n`;
      buyerReportRows.forEach(row => {
        csvContent += `"${row.buyerName}",${row.qty},${row.grossAmount}\n`;
      });
      const totQty = buyerReportRows.reduce((s, r) => s + r.qty, 0);
      const totGross = buyerReportRows.reduce((s, r) => s + r.grossAmount, 0);
      csvContent += `\n${tr('Total Qty', 'மொத்த அளவு')}: ${totQty},,${tr('Total Amount', 'மொத்த தொகை')}: ${tr('Rs.', 'ரூ.')} ${totGross}\n`;
    } else if (activeTab === 'agent-report') {
      csvContent += `${shopTitle}\n`;
      csvContent += `${tr('AGENT REPORT', 'முகவர் அறிக்கை')}\n`;
      csvContent += `${shopPlace},,${todayStr}\n\n`;
      csvContent += `${tr('S.No,Date,Buyer Name,Seller Name,Qty,Gross (Rs.),Commission (Rs.)', 'வ.எண்,தேதி,வியாபாரி பெயர்,விவசாயி பெயர்,அளவு,மொத்த விற்பனை (ரூ.),கமிஷன் (ரூ.)')}\n`;
      filteredTransactions.forEach((tx, idx) => {
        csvContent += `${idx + 1},"${tx.date}","${tx.buyerTradeName}","${tx.sellerName}",${tx.quantity},${tx.grossAmount},${tx.commissionAmount}\n`;
      });
      const totQty = filteredTransactions.reduce((s, t) => s + t.quantity, 0);
      const totGross = filteredTransactions.reduce((s, t) => s + t.grossAmount, 0);
      const totComm = filteredTransactions.reduce((s, t) => s + t.commissionAmount, 0);
      csvContent += `\n${tr('Totals', 'மொத்தம்')},,,${tr('Total Qty', 'மொத்த அளவு')}: ${totQty},${tr('Total Gross', 'மொத்த விற்பனை')}: ${tr('Rs.', 'ரூ.')} ${totGross},${tr('Total Commission', 'மொத்த கமிஷன்')}: ${tr('Rs.', 'ரூ.')} ${totComm}\n`;
    } else if (activeTab === 'sms-log') {
      csvContent += `${shopTitle}\n`;
      csvContent += `${tr('SMS DISPATCH LOG', 'SMS அனுப்புதல் பதிவு')}\n`;
      csvContent += `${shopPlace},,${todayStr}\n\n`;
      csvContent += `${tr('S.No,Seller,Mobile,Date,Time,Status,Gateway Cost', 'வ.எண்,விவசாயி,கைபேசி,தேதி,நேரம்,நிலை,கேட்வே கட்டணம்')}\n`;
      filteredSmsLogs.forEach((s, idx) => {
        csvContent += `${idx + 1},"${s.sellerName}","${s.mobile}","${s.date}","${s.time}","${statusLabel(s.status)}",${s.charges}\n`;
      });
    } else if (activeTab === 'whatsapp-log') {
      csvContent += `${shopTitle}\n`;
      csvContent += `${tr('WHATSAPP DISPATCH LOG', 'WhatsApp அனுப்புதல் பதிவு')}\n`;
      csvContent += `${shopPlace},,${todayStr}\n\n`;
      csvContent += `${tr('S.No,Party Name,Phone,Date,Time,Status', 'வ.எண்,நபர் பெயர்,தொலைபேசி,தேதி,நேரம்,நிலை')}\n`;
      whatsAppLogs.forEach((w, idx) => {
        csvContent += `${idx + 1},"${w.recipientName}","${w.mobile}","${w.date}","${w.time}","${statusLabel(w.status)}"\n`;
      });
    } else {
      csvContent += `${shopTitle} - ${tr('TRANSACTIONS', 'பரிவர்த்தனைகள்')}\n`;
      csvContent += `${tr('Bill,Date,Seller,Buyer,Produce,Qty,Rate,Gross,Commission,NetFarmer', 'பில்,தேதி,விவசாயி,வியாபாரி,சரக்கு,அளவு,விலை,மொத்தம்,கமிஷன்,விவசாயி நிகர தொகை')}\n`;
      filteredTransactions.forEach(tx => {
        csvContent += `"${tx.billNumber}","${tx.date}","${tx.sellerName}","${tx.buyerTradeName}","${pick(tx.productName, tx.productNameTamil)}",${tx.quantity},${tx.ratePerUnit},${tx.grossAmount},${tx.commissionAmount},${tx.netFarmerPayable}\n`;
      });
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${shopTitle.replace(/\s+/g, '_')}_${activeTab}_${todayStr.replace(/\//g, '-')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };
  const exportFilteredCSV = exportFilteredExcel;

  // ==================================================================
  // OVERALL ANALYSIS (computed from the live, filtered data)
  // ==================================================================
  const totalQty = useMemo(() => filteredTransactions.reduce((s, t) => s + t.quantity, 0), [filteredTransactions]);
  const avgRatePerUnit = totalQty > 0 ? totalRevenue / totalQty : 0;
  const avgBillValue = filteredTransactions.length > 0 ? totalRevenue / filteredTransactions.length : 0;
  const effectiveCommissionPct = totalRevenue > 0 ? (totalCommission / totalRevenue) * 100 : 0;

  type RankRow = { key: string; label: string; sub?: string; value: number; count: number; qty: number; mobile?: string };

  const rankBy = (getKey: (t: AuctionTransaction) => string, getLabel: (t: AuctionTransaction) => string, getSub?: (t: AuctionTransaction) => string) => {
    const map = new Map<string, RankRow>();
    filteredTransactions.forEach(t => {
      const key = getKey(t);
      const row = map.get(key);
      if (row) {
        row.value += t.grossAmount;
        row.count += 1;
        row.qty += t.quantity;
      } else {
        map.set(key, { key, label: getLabel(t), sub: getSub?.(t), value: t.grossAmount, count: 1, qty: t.quantity });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  };

  const topSellers = useMemo(() => {
    return rankBy(t => t.sellerId || t.sellerName, t => t.sellerName, t => t.sellerVillage).map(r => ({
      ...r,
      mobile: sellers.find(s => s.id === r.key)?.mobile || '',
    }));
  }, [filteredTransactions, sellers]);

  const topBuyers = useMemo(() => {
    return rankBy(t => t.buyerId || t.buyerTradeName, t => t.buyerTradeName || t.buyerName, t => t.buyerName).map(r => ({
      ...r,
      mobile: buyers.find(b => b.id === r.key)?.mobile || '',
    }));
  }, [filteredTransactions, buyers]);

  const produceMix = useMemo(
    () => rankBy(t => t.productId || t.productName, t => pick(t.productName, t.productNameTamil), t => t.variety),
    [filteredTransactions, language]
  );

  const dailyTrend = useMemo(() => {
    const map = new Map<string, { date: string; value: number; commission: number; count: number }>();
    filteredTransactions.forEach(t => {
      const row = map.get(t.date) || { date: t.date, value: 0, commission: 0, count: 0 };
      row.value += t.grossAmount;
      row.commission += t.commissionAmount;
      row.count += 1;
      map.set(t.date, row);
    });
    return Array.from(map.values())
      .sort((a, b) => parseTxDate(a.date) - parseTxDate(b.date))
      .slice(-7);
  }, [filteredTransactions]);

  const pendingFarmerPayouts = useMemo(() => sellers.reduce((s, x) => s + (x.payoutBalance || 0), 0), [sellers]);
  const sellersWithPending = useMemo(() => sellers.filter(s => (s.payoutBalance || 0) > 0).length, [sellers]);
  const completedSellerBatches = sellerSummaryList.filter(r => r.status === 'COMPLETED').length;

  const buyerCreditHealth = useMemo(() => {
    let safe = 0;
    let near = 0;
    let blocked = 0;
    buyers.forEach(b => {
      const usage = b.creditLimit > 0 ? b.outstandingDues / b.creditLimit : 0;
      if (b.status === 'Blocked' || usage >= 1) blocked += 1;
      else if (usage >= 0.8) near += 1;
      else safe += 1;
    });
    return { safe, near, blocked };
  }, [buyers]);

  const topDueBuyers = useMemo(
    () =>
      buyers
        .filter(b => b.outstandingDues > 0)
        .sort((a, b) => b.outstandingDues - a.outstandingDues)
        .slice(0, 5),
    [buyers]
  );

  const incomeBreakdown = useMemo(() => {
    const coolie = filteredTransactions.reduce((s, t) => s + (t.coolieAmount || 0), 0);
    const rent = filteredTransactions.reduce((s, t) => s + (t.rentAmount || 0), 0);
    const magimai = filteredTransactions.reduce((s, t) => s + (t.magimaiAmount || 0), 0);
    return [
      { key: 'commission', label: tr('Commission', 'கமிஷன்'), value: totalCommission },
      { key: 'fee', label: tr('Buyer Market Fee', 'வியாபாரி சந்தை கட்டணம்'), value: totalBuyerFee },
      { key: 'coolie', label: tr('Coolie', 'கூலி'), value: coolie },
      { key: 'rent', label: tr('Rent', 'வாடகை'), value: rent },
      { key: 'magimai', label: tr('Magimai', 'மகிமை'), value: magimai },
    ];
  }, [filteredTransactions, totalCommission, totalBuyerFee, language]);

  const floorSalesCount = filteredTransactions.filter(t => t.type === 'ManualFloor').length;

  // WhatsApp logs follow the same party filter as SMS logs
  const filteredWaLogs = useMemo(() => {
    const q = (appliedFilters.seller !== 'all' ? appliedFilters.seller : appliedFilters.buyer !== 'all' ? appliedFilters.buyer : '').toLowerCase();
    if (!q) return whatsAppLogs;
    return whatsAppLogs.filter(w => w.recipientName.toLowerCase().includes(q) || w.mobile.includes(q));
  }, [whatsAppLogs, appliedFilters.seller, appliedFilters.buyer]);

  const messagingStats = useMemo(() => {
    const smsSent = filteredSmsLogs.filter(s => s.status !== 'FAILED').length;
    const smsFailed = filteredSmsLogs.filter(s => s.status === 'FAILED').length;
    const smsCost = filteredSmsLogs.reduce((s, x) => s + (x.charges || 0), 0);
    const waSent = filteredWaLogs.filter(w => w.status !== 'FAILED').length;
    const waRead = filteredWaLogs.filter(w => w.status === 'READ').length;
    const waFailed = filteredWaLogs.filter(w => w.status === 'FAILED').length;
    const recipients = new Map<string, { name: string; mobile: string; sms: number; wa: number }>();
    filteredSmsLogs.forEach(s => {
      const r = recipients.get(s.mobile) || { name: s.sellerName, mobile: s.mobile, sms: 0, wa: 0 };
      r.sms += 1;
      recipients.set(s.mobile, r);
    });
    filteredWaLogs.forEach(w => {
      const r = recipients.get(w.mobile) || { name: w.recipientName, mobile: w.mobile, sms: 0, wa: 0 };
      r.wa += 1;
      recipients.set(w.mobile, r);
    });
    const topRecipients = Array.from(recipients.values())
      .sort((a, b) => b.sms + b.wa - (a.sms + a.wa))
      .slice(0, 5);
    return { smsSent, smsFailed, smsCost, waSent, waRead, waFailed, uniqueRecipients: recipients.size, topRecipients };
  }, [filteredSmsLogs, filteredWaLogs]);

  // Report summary text (used for share / broadcast)
  const rupee = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
  const buildReportSummary = (): string => {
    const head = `${shopTitle}\n${resultsDateLabel}`;
    if (activeTab === 'buyer-report') {
      const top = topBuyers[0];
      return tr(
        `${head}\nBUYER REPORT\nPurchases: ${filteredTransactions.length} bills, Qty ${totalQty}\nTotal Billed: ${rupee(totalBuyerBilled)}\nMarket Fee: ${rupee(totalBuyerFee)}\nOutstanding Dues: ${rupee(totalBuyerDues)}${top ? `\nTop Buyer: ${top.label} (${rupee(top.value)})` : ''}`,
        `${head}\nவியாபாரி அறிக்கை\nகொள்முதல்: ${filteredTransactions.length} பில்கள், அளவு ${totalQty}\nமொத்த பில் தொகை: ${rupee(totalBuyerBilled)}\nசந்தை கட்டணம்: ${rupee(totalBuyerFee)}\nநிலுவைத் தொகை: ${rupee(totalBuyerDues)}${top ? `\nமுதன்மை வியாபாரி: ${top.label} (${rupee(top.value)})` : ''}`
      );
    }
    if (activeTab === 'agent-report') {
      return tr(
        `${head}\nAGENT REPORT\nTurnover: ${rupee(totalRevenue)} (${filteredTransactions.length} bills)\nCommission: ${rupee(totalCommission)} (${effectiveCommissionPct.toFixed(2)}%)\nService Charges: ${rupee(totalServiceCharges)}\nExpenses: ${rupee(totalMandiExpenses)}\nNet Mandi Profit: ${rupee(netMandiProfit)}`,
        `${head}\nமுகவர் அறிக்கை\nவிற்றுமுதல்: ${rupee(totalRevenue)} (${filteredTransactions.length} பில்கள்)\nகமிஷன்: ${rupee(totalCommission)} (${effectiveCommissionPct.toFixed(2)}%)\nசேவை கட்டணம்: ${rupee(totalServiceCharges)}\nசெலவுகள்: ${rupee(totalMandiExpenses)}\nமண்டி நிகர லாபம்: ${rupee(netMandiProfit)}`
      );
    }
    if (activeTab === 'sms-log' || activeTab === 'whatsapp-log') {
      return tr(
        `${head}\nMESSAGE DISPATCH SUMMARY\nSMS: ${filteredSmsLogs.length} (failed ${messagingStats.smsFailed})\nWhatsApp: ${filteredWaLogs.length} (read ${messagingStats.waRead})\nRecipients: ${messagingStats.uniqueRecipients}`,
        `${head}\nசெய்தி அனுப்புதல் சுருக்கம்\nSMS: ${filteredSmsLogs.length} (தோல்வி ${messagingStats.smsFailed})\nWhatsApp: ${filteredWaLogs.length} (படித்தவை ${messagingStats.waRead})\nபெறுநர்கள்: ${messagingStats.uniqueRecipients}`
      );
    }
    const top = topSellers[0];
    return tr(
      `${head}\nSELLER REPORT\nSales: ${filteredTransactions.length} bills, Qty ${totalQty}\nGross: ${rupee(totalRevenue)}\nCommission: ${rupee(totalCommission)}\nNet to Farmers: ${rupee(netToSellers)}${top ? `\nTop Farmer: ${top.label} (${rupee(top.value)})` : ''}`,
      `${head}\nவிவசாயி அறிக்கை\nவிற்பனை: ${filteredTransactions.length} பில்கள், அளவு ${totalQty}\nமொத்த விற்பனை: ${rupee(totalRevenue)}\nகமிஷன்: ${rupee(totalCommission)}\nவிவசாயிகளுக்கு நிகர தொகை: ${rupee(netToSellers)}${top ? `\nமுதன்மை விவசாயி: ${top.label} (${rupee(top.value)})` : ''}`
    );
  };

  // ==================================================================
  // SMS / WHATSAPP SHARE PROCESS
  // ==================================================================
  type ShareRecipient = { key: string; name: string; mobile: string; sent?: 'SMS' | 'WhatsApp' | 'both' };

  const cleanMobile = (m: string) => {
    const digits = (m || '').replace(/\D/g, '');
    if (digits.length === 10) return `91${digits}`;
    if (digits.length === 12 && digits.startsWith('91')) return digits;
    if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
    return '';
  };

  const contactOptions = useMemo(
    () => [
      ...sellers.map(s => ({ key: `s-${s.id}`, name: pick(s.name, s.nameTamil), mobile: s.mobile, group: tr('Farmer', 'விவசாயி') })),
      ...buyers.map(b => ({ key: `b-${b.id}`, name: pick(b.tradeName, b.tradeNameTamil), mobile: b.mobile, group: tr('Buyer', 'வியாபாரி') })),
    ],
    [sellers, buyers, language]
  );

  const greeting = (name: string) => tr(`Dear ${name},`, `அன்புள்ள ${name},`);
  const signature = () => tr(`- ${shopTitle}${invPhones ? `, Ph: ${invPhones}` : ''}`, `- ${shopTitle}${invPhones ? `, தொலைபேசி: ${invPhones}` : ''}`);

  const openShare = (recipients: Array<{ name: string; mobile: string }>, channel: 'SMS' | 'WhatsApp', body: string, personal = true) => {
    setShareRecipients(recipients.map((r, i) => ({ key: `${r.mobile}-${i}`, name: r.name, mobile: r.mobile })));
    setMessageType(channel);
    const first = recipients[0];
    setCustomMessage(
      personal && recipients.length === 1 && first?.name ? `${greeting(first.name)}\n${body}\n${signature()}` : `${body}\n${signature()}`
    );
    setManualMobile('');
    setShowMessageModal(true);
  };

  const shareSellerRow = (row: { sellerName: string; mobile: string; totalQty: number; totalAmount: number; netAmount: number; sampleTx: AuctionTransaction; txCount: number }, channel: 'SMS' | 'WhatsApp') => {
    const tx = row.sampleTx;
    openShare(
      [{ name: row.sellerName, mobile: row.mobile }],
      channel,
      tr(
        `Sale settlement (${tx.date}): ${row.txCount} bill(s), Qty ${row.totalQty}, Gross ${rupee(row.totalAmount)}, Net payable ${rupee(row.netAmount)}.`,
        `விற்பனை தீர்வு (${tx.date}): ${row.txCount} பில், அளவு ${row.totalQty}, மொத்தம் ${rupee(row.totalAmount)}, நிகர தொகை ${rupee(row.netAmount)}.`
      )
    );
  };

  const shareBuyerRow = (row: { buyerName: string; mobile: string; qty: number; grossAmount: number; sampleTx: AuctionTransaction; buyerId: string }, channel: 'SMS' | 'WhatsApp') => {
    const tx = row.sampleTx;
    const dues = buyers.find(b => b.id === row.buyerId)?.outstandingDues || 0;
    openShare(
      [{ name: row.buyerName, mobile: row.mobile }],
      channel,
      tr(
        `Bill No ${tx.billNumber} (${tx.date}): ${tx.productName} Qty ${row.qty}, Amount ${rupee(tx.buyerTotalBilled || row.grossAmount)}. Total outstanding: ${rupee(dues)}.`,
        `பில் எண் ${tx.billNumber} (${tx.date}): ${pick(tx.productName, tx.productNameTamil)} அளவு ${row.qty}, தொகை ${rupee(tx.buyerTotalBilled || row.grossAmount)}. மொத்த நிலுவை: ${rupee(dues)}.`
      )
    );
  };

  const logDispatch = (r: ShareRecipient, channel: 'SMS' | 'WhatsApp') => {
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-GB').replace(/\//g, '-');
    const timeStr = now.toTimeString().slice(0, 8);
    if (channel === 'SMS') {
      addSmsLog({ sellerName: r.name, mobile: r.mobile, date: dateStr, time: timeStr, status: 'SENT', messageText: customMessage, charges: 0 });
    } else {
      addWhatsAppLog({ recipientName: r.name, mobile: r.mobile, date: dateStr, time: timeStr, status: 'SENT', messageText: customMessage, amount: 0 });
    }
    setShareRecipients(list =>
      list.map(x => (x.key === r.key ? { ...x, sent: x.sent && x.sent !== channel ? 'both' : channel } : x))
    );
  };

  const sendViaChannel = (r: ShareRecipient, channel: 'SMS' | 'WhatsApp') => {
    const num = cleanMobile(r.mobile);
    if (!num) {
      alert(tr(`Invalid mobile number for ${r.name}. Enter a 10-digit number.`, `${r.name} அவர்களின் கைபேசி எண் தவறானது. 10 இலக்க எண்ணை உள்ளிடவும்.`));
      return;
    }
    if (!customMessage.trim()) return;
    const text = encodeURIComponent(customMessage);
    if (channel === 'WhatsApp') {
      window.open(`https://wa.me/${num}?text=${text}`, '_blank', 'noopener');
    } else {
      window.location.href = `sms:+${num}?body=${text}`;
    }
    logDispatch(r, channel);
  };

  // SMS supports several numbers in one compose screen (Android & most phones)
  const sendSmsToAll = () => {
    const valid = shareRecipients.filter(r => cleanMobile(r.mobile));
    if (valid.length === 0 || !customMessage.trim()) return;
    window.location.href = `sms:${valid.map(r => `+${cleanMobile(r.mobile)}`).join(',')}?body=${encodeURIComponent(customMessage)}`;
    valid.forEach(r => logDispatch(r, 'SMS'));
  };

  const addShareRecipient = (name: string, mobile: string) => {
    if (!cleanMobile(mobile)) {
      alert(tr('Enter a valid 10-digit mobile number.', 'சரியான 10 இலக்க கைபேசி எண்ணை உள்ளிடவும்.'));
      return;
    }
    setShareRecipients(list =>
      list.some(x => cleanMobile(x.mobile) === cleanMobile(mobile)) ? list : [...list, { key: `${mobile}-${Date.now()}`, name, mobile }]
    );
  };

  const copyShareText = async () => {
    try {
      await navigator.clipboard.writeText(customMessage);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 1500);
    } catch {
      /* clipboard not available */
    }
  };

  const nativeShare = async () => {
    if (typeof navigator !== 'undefined' && (navigator as any).share) {
      try {
        await (navigator as any).share({ title: shopTitle, text: customMessage });
      } catch {
        /* user cancelled */
      }
    } else {
      copyShareText();
    }
  };

  const handleSendMessage = () => {
    shareRecipients.forEach(r => sendViaChannel(r, messageType));
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-150">
      {reportViewDesk === 'receipt-view' ? (
        <div className="space-y-4">
          {/* Top Row: Back to Reports + Format Tabs */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setReportViewDesk('table')}
              className="flex items-center gap-2 text-emerald-800 dark:text-emerald-400 hover:text-emerald-950 dark:hover:text-emerald-300 font-bold text-xs cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{tr('Back to Reports', 'அறிக்கைகளுக்குத் திரும்பு')}</span>
            </button>

            {/* Top Right Switch: Mandi Receipt (A5) vs Full Invoice (A4) */}
            <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl flex items-center text-xs font-bold border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setReceiptMode('mandi-a5')}
                className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                  receiptMode === 'mandi-a5'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-black'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {tr('Mandi Receipt (A5)', 'மண்டி ரசீது (A5)')}
              </button>
              <button
                type="button"
                onClick={() => setReceiptMode('invoice-a4')}
                className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                  receiptMode === 'invoice-a4'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-black'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {tr('Full Invoice (A4)', 'முழு விலைப்பட்டியல் (A4)')}
              </button>
            </div>
          </div>

          {/* Action Row: Print Buttons + Receipt Format Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            {/* Print Buttons Left */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-lg bg-[#055d44] hover:bg-[#044a36] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                {tr('Print POS Bill (A5)', 'POS பில் அச்சிடு (A5)')}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (previewDeskTx) setModalPosTx(previewDeskTx);
                }}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold transition-colors cursor-pointer"
              >
                {tr('Thermal (80mm)', 'தெர்மல் (80mm)')}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold transition-colors cursor-pointer"
              >
                {tr('Print A4', 'A4 அச்சிடு')}
              </button>
            </div>

            {/* Receipt Format Switcher Right */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500 font-medium">{tr('Receipt Format:', 'ரசீது வடிவம்:')}</span>
              <button
                type="button"
                onClick={() => setReceiptFormat('mandi-tamil')}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  receiptFormat === 'mandi-tamil'
                    ? 'bg-[#055d44] text-white shadow-xs'
                    : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                }`}
              >
                {tr('Mandi Style', 'மண்டி வடிவம்')}
              </button>
              <button
                type="button"
                onClick={() => setReceiptFormat('pos-english')}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  receiptFormat === 'pos-english'
                    ? 'bg-[#055d44] text-white shadow-xs'
                    : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                }`}
              >
                {tr('POS Slip', 'POS சீட்டு')}
              </button>
            </div>
          </div>

          {/* Centered Document Desk Viewport */}
          <div className="bg-slate-100/70 dark:bg-slate-900/40 rounded-2xl p-6 sm:p-10 flex justify-center items-start border border-slate-200 dark:border-slate-800 min-h-[600px]">
            {/* When Mandi Style (Tamil) */}
            {receiptFormat === 'mandi-tamil' && receiptMode === 'mandi-a5' && (
              <div className="max-w-[480px] w-full bg-white text-slate-900 shadow-xl rounded-sm p-8 border border-slate-200 font-mono text-xs leading-relaxed select-text">
                {/* Phone right */}
                {invPhones && (
                  <div className="text-right font-bold text-slate-800 text-xs mb-3">
                    {tr('Ph:', 'தொ.பே:')} {invPhones}
                  </div>
                )}

                {/* Boxed Firm Title */}
                <div className="text-center my-2">
                  <div className="border border-black px-6 py-1 inline-block font-bold text-sm tracking-wider uppercase">
                    {inv.logoText || shopTitle}
                  </div>
                </div>

                {/* Subtitle */}
                <div className="text-center text-xs font-bold mt-1 text-slate-800">
                  {shopDescription}
                </div>

                {/* Address */}
                <div className="text-center text-[11px] text-slate-700 mt-1 leading-snug">
                  <div>{shopPlace}</div>
                  {invStatutory && <div className="text-[10px]">{invStatutory}</div>}
                </div>

                {/* Bill No and Date */}
                <div className="flex justify-between items-center mt-5 font-bold text-xs">
                  <span>{tr('No.', 'எண்')} {previewDeskTx?.billNumber || '1186'}</span>
                  <span>{tr('Date', 'தேதி')} {previewDeskTx?.date || '25/11/2026'}</span>
                </div>

                {/* Town & Party Name */}
                <div className="mt-2 space-y-1 font-bold text-xs">
                  <div className="flex">
                    <span className="w-16">{tr('Town', 'ஊர்')}</span>
                    <span>{previewDeskTx?.sellerVillage || 'Thiruchendur'}</span>
                  </div>
                  <div className="flex">
                    <span className="w-16">{tr('Name', 'பெயர்')}</span>
                    <span>
                      {previewDeskType === 'buyer'
                        ? previewDeskTx?.buyerName || 'Sathish'
                        : previewDeskTx?.sellerName || 'Karunya'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{tr('Bunch', 'தார்')}</span>
                    <span>{tr('Bunch', 'தார்')} {previewDeskTx?.quantity || 1}</span>
                  </div>
                </div>

                {/* Separator */}
                <div className="text-center text-slate-400 my-2 select-none">
                  ********************************************
                </div>

                {/* Table Header */}
                <div className="flex justify-between font-bold text-xs px-1">
                  <span>{tr('Qty', 'அளவு')}</span>
                  <span>{tr('Amount', 'தொகை')}</span>
                </div>

                {/* Separator */}
                <div className="text-center text-slate-400 my-2 select-none">
                  ********************************************
                </div>

                {/* Item Row */}
                <div className="flex justify-between text-xs px-1 font-bold">
                  <span>
                    {previewDeskTx?.quantity || 1} {previewDeskTx?.lotId ? tr('Red Banana', 'செவ்வாழை') : (previewDeskTx ? pick(previewDeskTx.productName, previewDeskTx.productNameTamil) : '') || tr('Red Banana', 'செவ்வாழை')}
                  </span>
                  <span>{(previewDeskTx?.grossAmount || 100).toFixed(2)}</span>
                </div>

                {/* Separator */}
                <div className="text-center text-slate-400 my-2 select-none">
                  ********************************************
                </div>

                {/* Deductions breakdown */}
                <div className="space-y-1 text-xs px-1">
                  <div className="flex justify-between">
                    <span className="w-36 text-right">{tr('Rent', 'வாடகை')}</span>
                    <span>{(previewDeskTx?.rentAmount || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="w-36 text-right">{tr('Coolie', 'கூலி')}</span>
                    <span>{(previewDeskTx?.coolieAmount || 4).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="w-36 text-right">{tr('Magimai', 'மகமை')}</span>
                    <span>{(previewDeskTx?.magimaiAmount || 1).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="w-36 text-right">{tr('Commission', 'கமிஷன்')}</span>
                    <span>{(previewDeskTx?.commissionAmount || 0).toFixed(2)}</span>
                  </div>
                </div>

                {/* Separator */}
                <div className="text-center text-slate-400 my-2 select-none">
                  ********************************************
                </div>

                {/* Total row */}
                <div className="flex justify-between text-xs font-bold px-1">
                  <span>{previewDeskTx?.quantity || 1}</span>
                  <span>
                    {(
                      (previewDeskTx?.coolieAmount || 4) +
                      (previewDeskTx?.magimaiAmount || 1) +
                      (previewDeskTx?.rentAmount || 0) +
                      (previewDeskTx?.commissionAmount || 0)
                    ).toFixed(2)}
                  </span>
                  <span>{(previewDeskTx?.grossAmount || 100).toFixed(2)}</span>
                </div>

                {/* Separator */}
                <div className="text-center text-slate-400 my-2 select-none">
                  ********************************************
                </div>

                {/* Net Balance row */}
                <div className="flex justify-between text-xs font-black px-1 text-slate-900">
                  <span className="text-sm">{tr('Balance', 'மீதம்')}</span>
                  <span className="text-sm">
                    {(
                      (previewDeskTx?.grossAmount || 100) -
                      ((previewDeskTx?.coolieAmount || 4) +
                        (previewDeskTx?.magimaiAmount || 1) +
                        (previewDeskTx?.rentAmount || 0) +
                        (previewDeskTx?.commissionAmount || 0))
                    ).toFixed(2)}
                  </span>
                </div>
              </div>
            )}

            {/* When POS Slip (English) */}
            {receiptFormat === 'pos-english' && receiptMode === 'mandi-a5' && (
              <div className="max-w-[340px] w-full bg-white text-slate-950 p-6 shadow-xl border border-slate-300 font-mono text-xs">
                <div className="text-center font-bold text-sm tracking-wider uppercase mb-1">
                  {shopTitle}
                </div>
                {shopDescription && <div className="text-center text-[11px] text-slate-700">{shopDescription}</div>}
                <div className="text-center text-[11px] text-slate-600 mb-2">
                  {shopPlace}
                  {invPhones && <div>{tr('Ph:', 'தொ.பே:')} {invPhones}</div>}
                  {invStatutory && <div className="text-[10px]">{invStatutory}</div>}
                </div>
                <div className="border-t border-b border-dashed border-slate-400 py-1.5 my-2 flex justify-between text-[11px]">
                  <span>{tr('BILL', 'பில்')}: #{previewDeskTx?.billNumber || '1186'}</span>
                  <span>{previewDeskTx?.date || '25/11/2026'}</span>
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">{tr('Party:', 'நபர்:')}</span>
                    <span className="font-bold">
                      {previewDeskType === 'buyer' ? previewDeskTx?.buyerName : previewDeskTx?.sellerName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">{tr('Item:', 'சரக்கு:')}</span>
                    <span className="font-bold">{(previewDeskTx ? pick(previewDeskTx.productName, previewDeskTx.productNameTamil) : '') || tr('Red Banana', 'செவ்வாழை')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">{tr('Quantity:', 'அளவு:')}</span>
                    <span className="font-bold font-mono">{previewDeskTx?.quantity || 1}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">{tr('Rate:', 'விலை:')}</span>
                    <span className="font-bold font-mono">₹{previewDeskTx?.ratePerUnit || 100}</span>
                  </div>
                </div>
                <div className="border-t border-dashed border-slate-400 my-2" />
                <div className="flex justify-between font-bold">
                  <span>{tr('Gross Total:', 'மொத்த தொகை:')}</span>
                  <span>₹{(previewDeskTx?.grossAmount || 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-rose-600">
                  <span>{tr('Deductions:', 'பிடித்தங்கள்:')}</span>
                  <span>-₹{((previewDeskTx?.coolieAmount || 4) + (previewDeskTx?.magimaiAmount || 1)).toFixed(2)}</span>
                </div>
                <div className="border-t-2 border-slate-900 my-2" />
                <div className="flex justify-between font-black text-sm text-emerald-800">
                  <span>{tr('NET PAYABLE:', 'நிகர செலுத்த வேண்டியது:')}</span>
                  <span>₹{((previewDeskTx?.grossAmount || 100) - 5).toFixed(2)}</span>
                </div>
              </div>
            )}

            {/* When Full Invoice (A4) */}
            {receiptMode === 'invoice-a4' && (
              <div className="max-w-[650px] w-full bg-white text-slate-900 shadow-xl p-8 border border-slate-300 font-sans text-xs min-h-[600px]">
                <div className="border-b-2 border-emerald-800 pb-4 flex justify-between items-start">
                  <div>
                    <h2 className="text-xl font-black text-emerald-800 uppercase tracking-tight">{shopTitle}</h2>
                    {shopDescription && <p className="text-[11px] text-slate-600">{shopDescription}</p>}
                    <p className="text-[11px] text-slate-500">
                      {[shopPlace, invPhones ? `${tr('Ph:', 'தொ.பே:')} ${invPhones}` : ''].filter(Boolean).join(' • ')}
                    </p>
                    {(invStatutory || (inv.showEmail && inv.email)) && (
                      <p className="text-[11px] text-slate-500">{[invStatutory, inv.showEmail ? inv.email : ''].filter(Boolean).join(' • ')}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="inline-block px-3 py-1 rounded bg-emerald-100 text-emerald-800 font-bold text-xs uppercase mb-1">
                      {inv.a4InvoiceHeading}
                    </span>
                    <p className="font-mono text-xs">{tr('Inv', 'பட்டியல்')}: #{previewDeskTx?.chitNumber || 'KVS-2026-1186'}</p>
                    <p className="text-slate-500 text-xs">{tr('Date', 'தேதி')}: {previewDeskTx?.date || '25/11/2026'}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 my-4 p-3 bg-slate-50 rounded-lg text-xs">
                  <div>
                    <span className="font-bold text-slate-500 block">{tr('Farmer / Seller:', 'விவசாயி:')}</span>
                    <p className="font-bold text-slate-900">{previewDeskTx?.sellerName || 'Karunya'}</p>
                    <p className="text-slate-600">{previewDeskTx?.sellerVillage || 'Thiruchendur'}</p>
                  </div>
                  <div>
                    <span className="font-bold text-slate-500 block">{tr('Buyer / Trader:', 'வியாபாரி:')}</span>
                    <p className="font-bold text-slate-900">{previewDeskTx?.buyerTradeName || 'Sathish Traders'}</p>
                    <p className="text-slate-600">{tr('Paddle', 'ஏல எண்')}: {previewDeskTx?.buyerPaddle || 'P-08'}</p>
                  </div>
                </div>

                <table className="w-full text-xs text-left border border-slate-200 mt-4">
                  <thead className="bg-slate-100 font-bold">
                    <tr>
                      <th className="p-2 border-b">{tr('Item', 'சரக்கு')}</th>
                      <th className="p-2 border-b text-center">{tr('Qty', 'அளவு')}</th>
                      <th className="p-2 border-b text-right">{tr('Rate (₹)', 'விலை (₹)')}</th>
                      <th className="p-2 border-b text-right">{tr('Amount (₹)', 'தொகை (₹)')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="p-2 border-b">{(previewDeskTx ? pick(previewDeskTx.productName, previewDeskTx.productNameTamil) : '') || tr('Red Banana Bunch', 'செவ்வாழை தார்')}</td>
                      <td className="p-2 border-b text-center font-mono">{previewDeskTx?.quantity || 1}</td>
                      <td className="p-2 border-b text-right font-mono">₹{(previewDeskTx?.ratePerUnit || 100).toFixed(2)}</td>
                      <td className="p-2 border-b text-right font-mono font-bold">₹{(previewDeskTx?.grossAmount || 100).toFixed(2)}</td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr className="font-bold">
                      <td colSpan={3} className="p-2 text-right">{tr('Gross Total:', 'மொத்த தொகை:')}</td>
                      <td className="p-2 text-right">₹{(previewDeskTx?.grossAmount || 100).toFixed(2)}</td>
                    </tr>
                    <tr className="text-slate-600">
                      <td colSpan={3} className="p-2 text-right">{tr('Mandi Cess & Charges:', 'மண்டி வரி & கட்டணங்கள்:')}</td>
                      <td className="p-2 text-right">-₹5.00</td>
                    </tr>
                    <tr className="font-black text-sm text-emerald-800 border-t border-slate-300">
                      <td colSpan={3} className="p-2 text-right">{tr('Net Settlement:', 'நிகர தீர்வு:')}</td>
                      <td className="p-2 text-right">₹{((previewDeskTx?.grossAmount || 100) - 5).toFixed(2)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* ---------------------------------------------------- */}
          {/* 1. TOP BREADCRUMB & PAGE HEADER                      */}
          {/* ---------------------------------------------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
            <span>&gt;</span>
            <span className="text-emerald-700 dark:text-emerald-400">{tr('Reports', 'அறிக்கைகள்')}</span>
          </div>
          <div className="flex items-center gap-2.5 mt-1">
            <div className="w-7 h-7 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-black shadow-xs">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {tr('Reports', 'அறிக்கைகள்')}
            </h1>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              {tr('Analytics', 'பகுப்பாய்வு')}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {tr('Seller & Buyer Reports, Agent Revenue, SMS & WhatsApp Dispatch Logs', 'விவசாயி & வியாபாரி அறிக்கைகள், முகவர் வருவாய், SMS & WhatsApp அனுப்புதல் பதிவுகள்')}
          </p>
        </div>
      </div>

      {/* ---------------------------------------------------- */}
      {/* 2. TAB NAVIGATION (Matching All 5 Screenshots)       */}
      {/* ---------------------------------------------------- */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-1.5 flex items-center gap-1 overflow-x-auto text-xs font-bold">
        {/* Tab 1: Seller Report (Image 1) */}
        <button
          type="button"
          onClick={() => setActiveTab('seller-report')}
          className={`px-4 py-2.5 rounded-xl whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'seller-report'
              ? 'bg-emerald-800 text-white shadow-xs font-black'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          <span>{tr('Seller Report', 'விவசாயி அறிக்கை')}</span>
        </button>

        {/* Tab 2: Buyer Report (Image 2) */}
        <button
          type="button"
          onClick={() => setActiveTab('buyer-report')}
          className={`px-4 py-2.5 rounded-xl whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'buyer-report'
              ? 'bg-emerald-800 text-white shadow-xs font-black'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>{tr('Buyer Report', 'வியாபாரி அறிக்கை')}</span>
        </button>

        {/* Tab 3: Agent Report (Image 3) */}
        <button
          type="button"
          onClick={() => setActiveTab('agent-report')}
          className={`px-4 py-2.5 rounded-xl whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'agent-report'
              ? 'bg-emerald-800 text-white shadow-xs font-black'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Crown className="w-3.5 h-3.5" />
          <span>{tr('Agent Report', 'முகவர் அறிக்கை')}</span>
        </button>

        {/* Tab 4: Financial Ledger */}
        <button
          type="button"
          onClick={() => setActiveTab('ledger')}
          className={`px-4 py-2.5 rounded-xl whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'ledger'
              ? 'bg-emerald-800 text-white shadow-xs font-black'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>{tr('General Ledger', 'பொது பேரேடு')}</span>
        </button>

        {/* Tab 5: SMS Log (Image 4) */}
        <button
          type="button"
          onClick={() => setActiveTab('sms-log')}
          className={`px-4 py-2.5 rounded-xl whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'sms-log'
              ? 'bg-emerald-800 text-white shadow-xs font-black'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>{tr('SMS Log', 'SMS பதிவு')}</span>
        </button>

        {/* Tab 6: WhatsApp Log (Image 5) */}
        <button
          type="button"
          onClick={() => setActiveTab('whatsapp-log')}
          className={`px-4 py-2.5 rounded-xl whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'whatsapp-log'
              ? 'bg-emerald-800 text-white shadow-xs font-black'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Phone className="w-3.5 h-3.5 text-emerald-500" />
          <span>{tr('WhatsApp Log', 'WhatsApp பதிவு')}</span>
        </button>
      </div>

      {/* ---------------------------------------------------- */}
      {/* 3. FILTER & GENERATE CARD (Shown in all screenshots) */}
      {/* ---------------------------------------------------- */}
      {activeTab !== 'ledger' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4">
          <h3 className="font-extrabold text-sm text-slate-800 dark:text-slate-100">
            {tr('Filter & Generate', 'வடிகட்டி & உருவாக்கு')}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {/* Row 1, Col 1: Date Preset */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                {tr('Date Preset', 'தேதி தேர்வு')}
              </label>
              <select
                value={datePreset}
                onChange={e => handleDatePresetChange(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
              >
                <option value="all">{tr('Date Preset', 'தேதி தேர்வு')}</option>
                <option value="today">{tr('Today', 'இன்று')}</option>
                <option value="yesterday">{tr('Yesterday', 'நேற்று')}</option>
                <option value="week">{tr('This Week', 'இந்த வாரம்')}</option>
                <option value="month">{tr('This Month', 'இந்த மாதம்')}</option>
                <option value="last-month">{tr('Last Month', 'கடந்த மாதம்')}</option>
                <option value="custom">{tr('Custom Date', 'விருப்ப தேதி')}</option>
              </select>
            </div>

            {/* Row 1, Col 2: Date From */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                {tr('Date From', 'தொடக்க தேதி')}
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={dateFrom}
                  onChange={e => {
                    setDateFrom(e.target.value);
                    setDatePreset('custom');
                  }}
                  placeholder={tr('mm/dd/yyyy', 'மா/நா/வருடம்')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            {/* Row 1, Col 3: Date To */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                {tr('Date To', 'முடிவு தேதி')}
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={dateTo}
                  onChange={e => {
                    setDateTo(e.target.value);
                    setDatePreset('custom');
                  }}
                  placeholder={tr('mm/dd/yyyy', 'மா/நா/வருடம்')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            {/* Row 2, Col 1: Report Type */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                {tr('Report Type', 'அறிக்கை வகை')}
              </label>
              <select
                value={reportType}
                onChange={e => setReportType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
              >
                <option value="all">{tr('Report Type', 'அறிக்கை வகை')}</option>
                <option value="Seller">{tr('Seller', 'விவசாயி')}</option>
                <option value="Buyer">{tr('Buyer', 'வியாபாரி')}</option>
                <option value="Agent">{tr('Agent', 'முகவர்')}</option>
                <option value="Completed">{tr('Completed Lots', 'முடிந்த லாட்கள்')}</option>
                <option value="Product Received">{tr('Product Received', 'சரக்கு வரவு')}</option>
              </select>
            </div>

            {/* Row 2, Col 2: Seller OR Buyer (Context Sensitive) */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                {activeTab === 'buyer-report' ? tr('Buyer', 'வியாபாரி') : tr('Seller', 'விவசாயி')}
              </label>
              {activeTab === 'buyer-report' ? (
                <select
                  value={selectedBuyerFilter}
                  onChange={e => setSelectedBuyerFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
                >
                  <option value="all">{tr('Buyer', 'வியாபாரி')}</option>
                  {buyers.map(b => (
                    <option key={b.id} value={b.name}>
                      {b.name} ({b.paddleNumber} - {b.mobile})
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={selectedSellerFilter}
                  onChange={e => setSelectedSellerFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
                >
                  <option value="all">{tr('Seller', 'விவசாயி')}</option>
                  {sellers.map(s => (
                    <option key={s.id} value={s.name}>
                      {s.name} ({s.village})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Row 2, Col 3: Min Amount */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                {tr('Min Amount', 'குறைந்தபட்ச தொகை')}
              </label>
              <input
                type="number"
                value={minAmount}
                onChange={e => setMinAmount(e.target.value)}
                placeholder={tr('Min Amount', 'குறைந்தபட்ச தொகை')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            {/* Row 3, Col 1: Auction Source */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                {tr('Auction Source', 'ஏல வகை')}
              </label>
              <select
                value={auctionSource}
                onChange={e => setAuctionSource(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
              >
                <option value="all">{tr('Auction Source', 'ஏல வகை')}</option>
                <option value="Floor">{tr('Mandi Floor Auction (Manual)', 'மண்டி தள ஏலம் (கைமுறை)')}</option>
                <option value="LiveCalling">{tr('Live Floor Calling Desk', 'நேரடி தள ஏல அழைப்பு')}</option>
                <option value="Digital">{tr('Digital Remote Auction', 'டிஜிட்டல் தொலை ஏலம்')}</option>
                <option value="Fixed">{tr('Direct / Fixed Price Sale', 'நேரடி / நிலையான விலை விற்பனை')}</option>
              </select>
            </div>

            {/* Row 3, Col 2: Lot Name */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                {tr('Lot Name', 'லாட் பெயர்')}
              </label>
              <select
                value={lotNameFilter}
                onChange={e => setLotNameFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
              >
                <option value="all">{tr('Lot Name', 'லாட் பெயர்')}</option>
                <option value="Nadu">{tr('Nadu Banana Bunch', 'நாடு வாழைத் தார்')}</option>
                <option value="Poovan">{tr('Poovan Banana Leaves', 'பூவன் வாழை இலை')}</option>
                <option value="Nendran">{tr('Nendran Banana Bunch', 'நேந்திரன் வாழைத் தார்')}</option>
                <option value="Red Banana">{tr('Red Banana Bunch', 'செவ்வாழை தார்')}</option>
                <option value="Tomato">{tr('Country Hybrid Tomato', 'நாட்டு ஹைப்ரிட் தக்காளி')}</option>
              </select>
            </div>

            {/* Row 3, Col 3: Filter Buttons */}
            <div className="flex items-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleClearFilter}
                className="flex-1 py-2 px-3 rounded-xl border border-emerald-600 text-emerald-800 dark:text-emerald-400 font-bold hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-all cursor-pointer text-center"
              >
                {tr('Clear Filter', 'வடிகட்டி நீக்கு')}
              </button>
              <button
                type="button"
                onClick={handleApplyFilter}
                className="flex-1 py-2 px-3 rounded-xl bg-[#055d44] hover:bg-[#044a36] text-white font-bold transition-all shadow-xs cursor-pointer text-center"
              >
                {tr('Apply Filter', 'வடிகட்டு')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* 4. SUMMARY KPI TILES (Matching Each Active Tab)     */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'seller-report' && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {/* Card 1: Total Transactions */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              {tr('TOTAL TRANSACTIONS', 'மொத்த பரிவர்த்தனைகள்')}
            </span>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
              {sellerSummaryList.length}
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">{resultsDateLabel}</span>
          </div>

          {/* Card 2: Total Revenue */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              {tr('TOTAL REVENUE', 'மொத்த வருவாய்')}
            </span>
            <div className="text-xl sm:text-2xl font-black text-emerald-700 dark:text-emerald-400 font-mono mt-1">
              ₹{totalRevenue.toLocaleString('en-IN')}
            </div>
          </div>

          {/* Card 3: Commission */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              {tr('COMMISSION', 'கமிஷன்')}
            </span>
            <div className="text-xl sm:text-2xl font-black text-slate-800 dark:text-slate-200 font-mono mt-1">
              ₹{totalCommission.toLocaleString('en-IN')}
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">{tr('Avg 5%', 'சராசரி 5%')}</span>
          </div>

          {/* Card 4: Net to Sellers */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              {tr('NET TO SELLERS', 'விவசாயிகளுக்கு நிகர தொகை')}
            </span>
            <div className="text-xl sm:text-2xl font-black text-emerald-700 dark:text-emerald-400 font-mono mt-1">
              ₹{netToSellers.toLocaleString('en-IN')}
            </div>
          </div>

          {/* Card 5: Total Balance */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              {tr('TOTAL BALANCE', 'மொத்த நிலுவை')}
            </span>
            <div className="text-xl sm:text-2xl font-black text-emerald-700 dark:text-emerald-400 font-mono mt-1">
              ₹{totalBalance.toLocaleString('en-IN')}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'buyer-report' && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              {tr('TOTAL PURCHASES', 'மொத்த கொள்முதல்கள்')}
            </span>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
              {filteredTransactions.length}
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">{resultsDateLabel}</span>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              {tr('TOTAL BILLED', 'மொத்த பில் தொகை')}
            </span>
            <div className="text-xl sm:text-2xl font-black text-emerald-700 dark:text-emerald-400 font-mono mt-1">
              ₹{totalBuyerBilled.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              {tr('MARKET FEE', 'சந்தை கட்டணம்')}
            </span>
            <div className="text-xl sm:text-2xl font-black text-slate-800 dark:text-slate-200 font-mono mt-1">
              ₹{totalBuyerFee.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              {tr('SECURITY DEPOSITS', 'முன்வைப்புத் தொகை')}
            </span>
            <div className="text-xl sm:text-2xl font-black text-blue-600 dark:text-blue-400 font-mono mt-1">
              ₹{buyers.reduce((sum, b) => sum + b.depositAmount, 0).toLocaleString('en-IN')}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              {tr('OUTSTANDING DUES', 'நிலுவைத் தொகை')}
            </span>
            <div className="text-xl sm:text-2xl font-black text-rose-600 dark:text-rose-400 font-mono mt-1">
              ₹{totalBuyerDues.toLocaleString('en-IN')}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'agent-report' && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              {tr('GROSS TURNOVER', 'மொத்த விற்றுமுதல்')}
            </span>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
              ₹{totalRevenue.toLocaleString('en-IN')}
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">{resultsDateLabel}</span>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              {tr('COMMISSION EARNED', 'ஈட்டிய கமிஷன்')}
            </span>
            <div className="text-xl sm:text-2xl font-black text-emerald-700 dark:text-emerald-400 font-mono mt-1">
              ₹{totalCommission.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              {tr('SERVICE POOL (COOLIE/RENT)', 'சேவை கட்டணம் (கூலி/வாடகை)')}
            </span>
            <div className="text-xl sm:text-2xl font-black text-purple-600 dark:text-purple-400 font-mono mt-1">
              ₹{totalServiceCharges.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              {tr('OPERATING EXPENSES', 'இயக்கச் செலவுகள்')}
            </span>
            <div className="text-xl sm:text-2xl font-black text-rose-600 dark:text-rose-400 font-mono mt-1">
              ₹{totalMandiExpenses.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              {tr('NET MANDI PROFIT', 'மண்டி நிகர லாபம்')}
            </span>
            <div className="text-xl sm:text-2xl font-black text-emerald-700 dark:text-emerald-400 font-mono mt-1">
              ₹{netMandiProfit.toLocaleString('en-IN')}
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* 5. EMBEDDED GENERAL LEDGER TAB (Buyer/Seller/Agent) */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'ledger' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-xs">
          <LedgerView onNavigate={onNavigate} />
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* 6. RESULTS SECTION HEADER & SORTING & EXPORTS       */}
      {/* ---------------------------------------------------- */}
      {activeTab !== 'ledger' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          {/* Results Toolbar */}
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                {tr('Results', 'முடிவுகள்')} : {resultsDateLabel}
              </span>

              {/* Order / Sort Pills (Asc, Desc, Total Asc, Total Desc) */}
              <div className="flex items-center gap-1.5 ml-2">
                <button
                  type="button"
                  onClick={() => setSortOrder('asc')}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                    sortOrder === 'asc'
                      ? 'bg-[#055d44] text-white shadow-xs'
                      : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {tr('Asc', 'ஏறுவரிசை')}
                </button>

                <button
                  type="button"
                  onClick={() => setSortOrder('desc')}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                    sortOrder === 'desc'
                      ? 'bg-[#055d44] text-white shadow-xs'
                      : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {tr('Desc', 'இறங்குவரிசை')}
                </button>

                <button
                  type="button"
                  onClick={() => setSortOrder('total-asc')}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                    sortOrder === 'total-asc'
                      ? 'bg-[#055d44] text-white shadow-xs'
                      : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {tr('Total Asc', 'தொகை ஏறுவரிசை')}
                </button>

                <button
                  type="button"
                  onClick={() => setSortOrder('total-desc')}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                    sortOrder === 'total-desc'
                      ? 'bg-[#055d44] text-white shadow-xs'
                      : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {tr('Total Desc', 'தொகை இறங்குவரிசை')}
                </button>
              </div>
            </div>

            {/* Right Export Action Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPdfPreviewModal(true)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all cursor-pointer shadow-xs"
              >
                PDF
              </button>

              <button
                type="button"
                onClick={exportFilteredExcel}
                className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all cursor-pointer shadow-xs"
              >
                {tr('Excel', 'எக்செல்')}
              </button>
            </div>
          </div>

          {/* ---------------------------------------------------- */}
          {/* 7. DATA TABLES                                      */}
          {/* ---------------------------------------------------- */}

          {/* TABLE A: SELLER REPORT TABLE (Matching Image 1) */}
          {activeTab === 'seller-report' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/60 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-bold">
                  <tr>
                    <th className="py-3 px-4 w-16">{tr('S.No', 'வ.எண்')}</th>
                    <th className="py-3 px-4">{tr('Seller', 'விவசாயி')}</th>
                    <th className="py-3 px-4 text-center">{tr('Qty', 'அளவு')}</th>
                    <th className="py-3 px-4 text-right">{tr('Total Amount', 'மொத்த தொகை')}</th>
                    <th className="py-3 px-4 text-center">{tr('Status', 'நிலை')}</th>
                    <th className="py-3 px-4 text-center">{tr('Action', 'செயல்')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                  {sellerSummaryList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        {tr('No sellers match the filter criteria.', 'வடிகட்டலுக்கு பொருந்தும் விவசாயிகள் இல்லை.')}
                      </td>
                    </tr>
                  ) : (
                    sellerSummaryList.map((item, idx) => (
                      <tr
                        key={item.sellerName + idx}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        {/* S.No */}
                        <td className="py-3.5 px-4 font-mono font-medium text-slate-600 dark:text-slate-400">
                          {idx + 1}
                        </td>

                        {/* Seller Name & Village */}
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-slate-900 dark:text-white block">
                            {item.sellerName}
                          </span>
                          <span className="text-[11px] text-slate-400 block">{item.sellerVillage}</span>
                        </td>

                        {/* Quantity */}
                        <td className="py-3.5 px-4 text-center font-mono font-bold">
                          {item.totalQty}
                        </td>

                        {/* Total Amount */}
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                          ₹{item.totalAmount.toLocaleString('en-IN')}
                        </td>

                        {/* Status Badge */}
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`px-3 py-1 rounded-full text-[11px] font-bold border uppercase tracking-wide ${
                              item.status === 'COMPLETED'
                                ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/40'
                                : 'border-slate-400 text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800'
                            }`}
                          >
                            {statusLabel(item.status)}
                          </span>
                        </td>

                        {/* Actions (Eye view, Receipt/A5 Chit, Message) */}
                        <td className="py-3.5 px-4 text-center">
                          <div className="flex items-center justify-center gap-2.5">
                            {/* View Eye */}
                            <button
                              type="button"
                              onClick={() => openReceiptDesk(item.sampleTx, 'seller', item)}
                              className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 transition-colors cursor-pointer"
                              title={tr('View Mandi Receipt Desk', 'மண்டி ரசீதைப் பார்')}
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {/* A5 / Patti Chit (Orange) */}
                            <button
                              type="button"
                              onClick={() => setModalA5Tx(item.sampleTx)}
                              className="text-amber-600 hover:text-amber-700 transition-colors cursor-pointer"
                              title={tr('Print A5 Patti Slip', 'A5 பட்டி சீட்டு அச்சிடு')}
                            >
                              <Receipt className="w-4 h-4" />
                            </button>

                            {/* Share on WhatsApp / SMS */}
                            <button
                              type="button"
                              onClick={() => shareSellerRow(item, 'WhatsApp')}
                              className="text-emerald-600 hover:text-emerald-800 transition-colors cursor-pointer"
                              title={tr('Share settlement on WhatsApp', 'தீர்வை WhatsApp-ல் பகிர்')}
                            >
                              <MessageSquare className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => shareSellerRow(item, 'SMS')}
                              className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                              title={tr('Send settlement by SMS', 'தீர்வை SMS அனுப்பு')}
                            >
                              <Phone className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              {/* Table Footer: Revenue & Commission summary + Pagination */}
              <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-bold text-slate-700 dark:text-slate-300">
                <div className="flex items-center gap-6">
                  <span>{tr('Revenue', 'வருவாய்')} : ₹{totalRevenue.toLocaleString('en-IN')}</span>
                  <span>{tr('Commission', 'கமிஷன்')} : ₹{totalCommission.toLocaleString('en-IN')}</span>
                </div>

                <div className="flex items-center gap-3 text-slate-500 font-medium">
                  <div className="flex items-center gap-1.5">
                    <span>{tr('Rows per page:', 'பக்கத்திற்கு வரிகள்:')}</span>
                    <select
                      value={rowsPerPage}
                      onChange={e => setRowsPerPage(Number(e.target.value))}
                      className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold cursor-pointer"
                    >
                      <option value={10}>10</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                  </div>
                  <span>
                    {tr(`1-${sellerSummaryList.length} of ${sellerSummaryList.length}`, `${sellerSummaryList.length} இல் 1-${sellerSummaryList.length}`)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button className="p-1 rounded-md text-slate-400 hover:text-slate-600 cursor-pointer">
                      &lt;
                    </button>
                    <button className="p-1 rounded-md text-slate-400 hover:text-slate-600 cursor-pointer">
                      &gt;
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TABLE B: BUYER REPORT TABLE (Matching Image 2) */}
          {activeTab === 'buyer-report' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/60 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-bold">
                  <tr>
                    <th className="py-3 px-4 w-14">{tr('S.No', 'வ.எண்')}</th>
                    <th className="py-3 px-4">{tr('Buyer', 'வியாபாரி')}</th>
                    <th className="py-3 px-4 text-center">{tr('Qty', 'அளவு')}</th>
                    <th className="py-3 px-4 text-right">{tr('Total Amount', 'மொத்த தொகை')}</th>
                    <th className="py-3 px-4">{tr('Seller', 'விவசாயி')}</th>
                    <th className="py-3 px-4 text-center">{tr('Status', 'நிலை')}</th>
                    <th className="py-3 px-4 text-center">{tr('Action', 'செயல்')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                  {buyerReportRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        {tr('No buyer purchases recorded.', 'வியாபாரி கொள்முதல் எதுவும் பதிவாகவில்லை.')}
                      </td>
                    </tr>
                  ) : (
                    buyerReportRows.map((row, idx) => (
                      <tr
                        key={row.id + idx}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono font-medium text-slate-600 dark:text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-bold text-slate-900 dark:text-white block">
                            {row.buyerName}
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono block">
                            {row.mobile}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-bold">{row.qty}</td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                          ₹{row.grossAmount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-bold text-slate-900 dark:text-white block">
                            {row.sellerName}
                          </span>
                          <span className="text-[11px] text-slate-400 block">{row.sellerVillage}</span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="px-3 py-1 rounded-full text-[11px] font-bold border border-emerald-600 text-emerald-700 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/40 uppercase">
                            {tr('SOLD', 'விற்றது')}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => openReceiptDesk(row.sampleTx, 'buyer', row)}
                              className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 cursor-pointer"
                              title={tr('View Invoice Desk', 'விலைப்பட்டியலைப் பார்')}
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setModalA5Tx(row.sampleTx)}
                              className="text-amber-600 hover:text-amber-700 cursor-pointer"
                              title={tr('Print Invoice Chit', 'விலைப்பட்டியல் சீட்டு அச்சிடு')}
                            >
                              <Receipt className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => shareBuyerRow(row, 'WhatsApp')}
                              className="text-emerald-600 hover:text-emerald-800 cursor-pointer"
                              title={tr('Share bill on WhatsApp', 'பில்லை WhatsApp-ல் பகிர்')}
                            >
                              <MessageSquare className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => shareBuyerRow(row, 'SMS')}
                              className="text-slate-400 hover:text-slate-600 cursor-pointer"
                              title={tr('Send bill by SMS', 'பில்லை SMS அனுப்பு')}
                            >
                              <Phone className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-bold text-slate-700 dark:text-slate-300">
                <span>{tr('Revenue', 'வருவாய்')} : ₹{buyerReportRows.reduce((s, r) => s + r.grossAmount, 0).toLocaleString('en-IN')}</span>
                <div className="flex items-center gap-3 text-slate-500 font-medium">
                  <span>{tr('Rows per page:', 'பக்கத்திற்கு வரிகள்:')} 50</span>
                  <span>{tr(`1-${buyerReportRows.length} of ${buyerReportRows.length}`, `${buyerReportRows.length} இல் 1-${buyerReportRows.length}`)}</span>
                  <div className="flex items-center gap-1">
                    <button className="p-1 rounded-md text-slate-400 hover:text-slate-600">&lt;</button>
                    <button className="p-1 rounded-md text-slate-400 hover:text-slate-600">&gt;</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TABLE C: AGENT REPORT TABLE (Matching Image 3) */}
          {activeTab === 'agent-report' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/60 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-bold">
                  <tr>
                    <th className="py-3 px-4 w-14">{tr('S.No', 'வ.எண்')}</th>
                    <th className="py-3 px-4">{tr('Date', 'தேதி')}</th>
                    <th className="py-3 px-4">{tr('Buyer', 'வியாபாரி')}</th>
                    <th className="py-3 px-4 text-center">{tr('Qty', 'அளவு')}</th>
                    <th className="py-3 px-4 text-right">{tr('Total', 'மொத்தம்')}</th>
                    <th className="py-3 px-4">{tr('Seller', 'விவசாயி')}</th>
                    <th className="py-3 px-4 text-center">{tr('Status', 'நிலை')}</th>
                    <th className="py-3 px-4 text-center">{tr('Action', 'செயல்')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                  {filteredTransactions.map((tx, idx) => (
                    <tr key={tx.id + idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">{idx + 1}</td>
                      <td className="py-3 px-4 font-mono">{tx.date}</td>
                      <td className="py-3 px-4 font-bold">{tx.buyerTradeName}</td>
                      <td className="py-3 px-4 text-center font-mono font-bold">{tx.quantity}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold">₹{tx.grossAmount.toLocaleString('en-IN')}</td>
                      <td className="py-3 px-4">{tx.sellerName} ({tx.sellerVillage})</td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-3 py-1 rounded-full text-[11px] font-bold border border-emerald-600 text-emerald-700 bg-emerald-50/50 uppercase">
                          {tr('SOLD', 'விற்றது')}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => openReceiptDesk(tx, 'agent')}
                            className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
                            title={tr('View Agent Statement', 'முகவர் அறிக்கையைப் பார்')}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setModalA5Tx(tx)}
                            className="text-amber-600 hover:text-amber-700 cursor-pointer"
                            title={tr('Print A5 Sheet', 'A5 தாள் அச்சிடு')}
                          >
                            <Receipt className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex justify-between text-xs font-bold">
                <span>{tr('Revenue', 'வருவாய்')} : ₹{totalRevenue.toLocaleString('en-IN')} | {tr('Net Margin', 'நிகர லாபம்')}: ₹{netMandiProfit.toLocaleString('en-IN')}</span>
                <span className="text-slate-400 font-medium">{tr('Rows per page:', 'பக்கத்திற்கு வரிகள்:')} 50 • {tr(`1-${filteredTransactions.length} of ${filteredTransactions.length}`, `${filteredTransactions.length} இல் 1-${filteredTransactions.length}`)}</span>
              </div>
            </div>
          )}

          {/* TABLE D: SMS LOG TABLE (Matching Image 4) */}
          {activeTab === 'sms-log' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/60 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-bold">
                  <tr>
                    <th className="py-3 px-4 w-14">{tr('S.No', 'வ.எண்')}</th>
                    <th className="py-3 px-4">{tr('Seller', 'விவசாயி')}</th>
                    <th className="py-3 px-4">{tr('Mobile Number', 'கைபேசி எண்')}</th>
                    <th className="py-3 px-4">{tr('Date', 'தேதி')}</th>
                    <th className="py-3 px-4 text-center">{tr('Status', 'நிலை')}</th>
                    <th className="py-3 px-4 text-center">{tr('Action', 'செயல்')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                  {filteredSmsLogs.map((sms, idx) => (
                    <tr key={sms.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3.5 px-4 font-mono font-medium text-slate-600 dark:text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                        {sms.sellerName}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-600 dark:text-slate-300">
                        {sms.mobile}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-500">
                        {sms.date}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className={`px-3 py-1 rounded-full text-[11px] font-bold border uppercase ${sms.status === 'FAILED' ? 'border-rose-500 text-rose-600 bg-rose-50/50' : 'border-emerald-600 text-emerald-700 bg-emerald-50/50'}`}>
                          {statusLabel(sms.status)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => setViewSmsItem(sms)}
                            className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
                            title={tr('View Message Text', 'செய்தியைப் பார்')}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => { openShare([{ name: sms.sellerName, mobile: sms.mobile }], 'SMS', ''); setCustomMessage(sms.messageText); }}
                            className="text-slate-400 hover:text-emerald-700 cursor-pointer"
                            title={tr('Resend', 'மீண்டும் அனுப்பு')}
                          >
                            <Send className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex justify-between text-xs font-bold text-slate-500">
                <span>{tr('Total Messages Sent', 'அனுப்பிய மொத்த செய்திகள்')}: {filteredSmsLogs.length}</span>
                <span>{tr('Rows per page:', 'பக்கத்திற்கு வரிகள்:')} 50 • {tr(`1-${filteredSmsLogs.length} of ${filteredSmsLogs.length}`, `${filteredSmsLogs.length} இல் 1-${filteredSmsLogs.length}`)}</span>
              </div>
            </div>
          )}

          {/* TABLE E: WHATSAPP LOG TABLE (Matching Image 5) */}
          {activeTab === 'whatsapp-log' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/60 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-bold">
                  <tr>
                    <th className="py-3 px-4 w-14">{tr('S.No', 'வ.எண்')}</th>
                    <th className="py-3 px-4">{tr('Recipient / Seller', 'பெறுநர் / விவசாயி')}</th>
                    <th className="py-3 px-4">{tr('Mobile Number', 'கைபேசி எண்')}</th>
                    <th className="py-3 px-4">{tr('Date', 'தேதி')}</th>
                    <th className="py-3 px-4 text-center">{tr('Status', 'நிலை')}</th>
                    <th className="py-3 px-4 text-center">{tr('Action', 'செயல்')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                  {filteredWaLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-16 text-center text-slate-400">
                        <p className="font-bold text-sm">{tr('No WhatsApp messages yet', 'இன்னும் WhatsApp செய்திகள் இல்லை')}</p>
                        <p className="text-xs text-slate-400 mt-1">
                          {tr('Messages you share from any report are recorded here.', 'எந்த அறிக்கையிலிருந்தும் பகிரும் செய்திகள் இங்கே பதிவாகும்.')}
                        </p>
                        <button
                          type="button"
                          onClick={() => openShare([], 'WhatsApp', '')}
                          className="mt-3 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{tr('New WhatsApp Message', 'புதிய WhatsApp செய்தி')}</span>
                        </button>
                      </td>
                    </tr>
                  ) : (
                    filteredWaLogs.map((wa, idx) => (
                      <tr key={wa.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono text-slate-500">{idx + 1}</td>
                        <td className="py-3 px-4 font-bold">{wa.recipientName}</td>
                        <td className="py-3 px-4 font-mono">{wa.mobile}</td>
                        <td className="py-3 px-4 font-mono">{wa.date} <span className="text-slate-400">{wa.time}</span></td>
                        <td className="py-3 px-4 text-center">
                          <span className={`px-3 py-1 rounded-full text-[11px] font-bold border uppercase ${wa.status === 'FAILED' ? 'border-rose-500 text-rose-600 bg-rose-50/50' : 'border-emerald-600 text-emerald-700 bg-emerald-50/50'}`}>
                            {statusLabel(wa.status)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => setViewSmsItem({ id: wa.id, sellerName: wa.recipientName, mobile: wa.mobile, date: wa.date, time: wa.time, status: wa.status === 'READ' ? 'DELIVERED' : wa.status, messageText: wa.messageText, charges: wa.amount })}
                              className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
                              title={tr('View Message Text', 'செய்தியைப் பார்')}
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => { openShare([{ name: wa.recipientName, mobile: wa.mobile }], 'WhatsApp', ''); setCustomMessage(wa.messageText); }}
                              className="text-slate-400 hover:text-emerald-700 cursor-pointer"
                              title={tr('Resend', 'மீண்டும் அனுப்பு')}
                            >
                              <Send className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                <span>{tr('Total WhatsApp Messages', 'மொத்த WhatsApp செய்திகள்')} : {filteredWaLogs.length}</span>
                <button
                  type="button"
                  onClick={() => openShare([], 'WhatsApp', '')}
                  className="text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer flex items-center gap-1"
                >
                  <Send className="w-3.5 h-3.5" />
                  {tr('New message', 'புதிய செய்தி')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* 4b. OVERALL ANALYSIS PANEL (per report tab)         */}
      {/* ---------------------------------------------------- */}
      {activeTab !== 'ledger' && (() => {
        const card = 'p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs';
        const cardTitle = 'text-[11px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5';
        const pct = (v: number, total: number) => (total > 0 ? `${Math.round((v / total) * 100)}%` : '0%');
        const Fact = ({ label, value, tone }: { label: string; value: React.ReactNode; tone?: string }) => (
          <div className="flex items-center justify-between py-2 text-xs border-b border-slate-100 dark:border-slate-800 last:border-0">
            <span className="text-slate-500 dark:text-slate-400">{label}</span>
            <span className={`font-mono font-bold ${tone || 'text-slate-900 dark:text-white'}`}>{value}</span>
          </div>
        );
        const MsgBtn = ({ onClick, title }: { onClick: () => void; title: string }) => (
          <button type="button" onClick={onClick} title={title} className="p-1 rounded-md text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer">
            <Send className="w-3 h-3" />
          </button>
        );
        const salesParties = (list: Array<{ label: string; mobile?: string }>) =>
          list.filter(p => p.mobile).map(p => ({ name: p.label, mobile: p.mobile as string }));

        return (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <h3 className="font-black text-sm text-slate-900 dark:text-white">{tr('Overall Analysis', 'ஒட்டுமொத்த பகுப்பாய்வு')}</h3>
                <span className="text-[11px] text-slate-400">• {resultsDateLabel}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openShare([], 'WhatsApp', buildReportSummary(), false)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  {tr('Share summary on WhatsApp', 'சுருக்கத்தை WhatsApp-ல் பகிர்')}
                </button>
                <button
                  type="button"
                  onClick={() => openShare([], 'SMS', buildReportSummary(), false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Phone className="w-3.5 h-3.5" />
                  {tr('SMS summary', 'SMS சுருக்கம்')}
                </button>
              </div>
            </div>

            {activeTab === 'seller-report' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div className={card}>
                  <p className={cardTitle}><Crown className="w-3.5 h-3.5" />{tr('Top Farmers by Sales', 'அதிக விற்பனை விவசாயிகள்')}</p>
                  <RankBars
                    rows={topSellers.slice(0, 5).map(r => ({ ...r, note: pct(r.value, totalRevenue) }))}
                    emptyText={tr('No sales in this period.', 'இந்த காலத்தில் விற்பனை இல்லை.')}
                    action={key => {
                      const s = topSellers.find(x => x.key === key);
                      if (!s) return null;
                      return (
                        <MsgBtn
                          title={tr('Send sales summary', 'விற்பனை சுருக்கம் அனுப்பு')}
                          onClick={() =>
                            openShare([{ name: s.label, mobile: s.mobile || '' }], 'WhatsApp', tr(
                              `Your sales (${resultsDateLabel}): ${s.count} bill(s), Qty ${s.qty}, Gross ${rupee(s.value)}.`,
                              `உங்கள் விற்பனை (${resultsDateLabel}): ${s.count} பில், அளவு ${s.qty}, மொத்தம் ${rupee(s.value)}.`
                            ))
                          }
                        />
                      );
                    }}
                  />
                </div>
                <div className={card}>
                  <p className={cardTitle}><Store className="w-3.5 h-3.5" />{tr('Produce Mix', 'சரக்கு வகை பங்கு')}</p>
                  <RankBars
                    rows={produceMix.slice(0, 5).map(r => ({ ...r, note: `${r.qty}` }))}
                    emptyText={tr('No produce sold.', 'சரக்கு விற்பனை இல்லை.')}
                    barClass="bg-amber-500"
                  />
                </div>
                <div className={card}>
                  <p className={cardTitle}><BookOpen className="w-3.5 h-3.5" />{tr('Key Figures', 'முக்கிய விவரங்கள்')}</p>
                  <Fact label={tr('Farmers sold', 'விற்ற விவசாயிகள்')} value={topSellers.length} />
                  <Fact label={tr('Total quantity', 'மொத்த அளவு')} value={totalQty.toLocaleString('en-IN')} />
                  <Fact label={tr('Avg rate / unit', 'சராசரி விலை / அளவு')} value={rupee(avgRatePerUnit)} />
                  <Fact label={tr('Avg bill value', 'சராசரி பில் மதிப்பு')} value={rupee(avgBillValue)} />
                  <Fact label={tr('Settled batches', 'தீர்வான தொகுப்புகள்')} value={`${completedSellerBatches}/${sellerSummaryList.length}`} />
                  <Fact
                    label={tr(`Pending payouts (${sellersWithPending} farmers)`, `நிலுவை பட்டுவாடா (${sellersWithPending} விவசாயிகள்)`)}
                    value={rupee(pendingFarmerPayouts)}
                    tone="text-rose-600 dark:text-rose-400"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      openShare(
                        salesParties(topSellers),
                        'SMS',
                        tr(`Your produce sales for ${resultsDateLabel} are settled. Please collect your patti at the mandi office.`, `${resultsDateLabel} உங்கள் சரக்கு விற்பனை தீர்வு செய்யப்பட்டது. மண்டி அலுவலகத்தில் பட்டியைப் பெற்றுக்கொள்ளவும்.`),
                        false
                      )
                    }
                    className="mt-3 w-full py-2 rounded-xl border border-emerald-600 text-emerald-700 dark:text-emerald-400 text-xs font-bold hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {tr(`Notify all ${topSellers.length} farmers`, `அனைத்து ${topSellers.length} விவசாயிகளுக்கும் அறிவி`)}
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'buyer-report' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div className={card}>
                  <p className={cardTitle}><Crown className="w-3.5 h-3.5" />{tr('Top Buyers by Purchase', 'அதிக கொள்முதல் வியாபாரிகள்')}</p>
                  <RankBars
                    rows={topBuyers.slice(0, 5).map(r => ({ ...r, note: pct(r.value, totalRevenue) }))}
                    emptyText={tr('No purchases in this period.', 'இந்த காலத்தில் கொள்முதல் இல்லை.')}
                  />
                </div>
                <div className={card}>
                  <p className={cardTitle}><AlertCircle className="w-3.5 h-3.5" />{tr('Highest Outstanding Dues', 'அதிக நிலுவை')}</p>
                  <RankBars
                    rows={topDueBuyers.map(b => ({
                      key: b.id,
                      label: pick(b.tradeName, b.tradeNameTamil),
                      value: b.outstandingDues,
                      note: b.creditLimit > 0 ? pct(b.outstandingDues, b.creditLimit) : '',
                    }))}
                    emptyText={tr('No dues pending.', 'நிலுவை எதுவும் இல்லை.')}
                    barClass="bg-rose-500"
                    action={key => {
                      const b = buyers.find(x => x.id === key);
                      if (!b) return null;
                      return (
                        <MsgBtn
                          title={tr('Send dues reminder', 'நிலுவை நினைவூட்டல் அனுப்பு')}
                          onClick={() =>
                            openShare([{ name: pick(b.tradeName, b.tradeNameTamil), mobile: b.mobile }], 'WhatsApp', tr(
                              `Gentle reminder: your outstanding balance with us is ${rupee(b.outstandingDues)}. Kindly arrange payment at the earliest.`,
                              `நினைவூட்டல்: எங்களிடம் உங்கள் நிலுவைத் தொகை ${rupee(b.outstandingDues)}. விரைவில் செலுத்துமாறு கேட்டுக்கொள்கிறோம்.`
                            ))
                          }
                        />
                      );
                    }}
                  />
                  {topDueBuyers.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        openShare(
                          buyers.filter(b => b.outstandingDues > 0).map(b => ({ name: pick(b.tradeName, b.tradeNameTamil), mobile: b.mobile })),
                          'WhatsApp',
                          tr('Gentle reminder: kindly clear your pending mandi dues at the earliest. Contact the office for the statement.', 'நினைவூட்டல்: உங்கள் மண்டி நிலுவைத் தொகையை விரைவில் செலுத்தவும். விவரத்திற்கு அலுவலகத்தைத் தொடர்பு கொள்ளவும்.'),
                          false
                        )
                      }
                      className="mt-3 w-full py-2 rounded-xl border border-rose-500 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {tr('Dues reminder to all', 'அனைவருக்கும் நிலுவை நினைவூட்டல்')}
                    </button>
                  )}
                </div>
                <div className={card}>
                  <p className={cardTitle}><ShieldAlert className="w-3.5 h-3.5" />{tr('Credit Health', 'கடன் நிலை')}</p>
                  <div className="flex h-2.5 rounded-full overflow-hidden gap-0.5 mb-3 bg-slate-100 dark:bg-slate-800">
                    {buyerCreditHealth.safe > 0 && <div className="bg-emerald-600" style={{ flex: buyerCreditHealth.safe }} />}
                    {buyerCreditHealth.near > 0 && <div className="bg-amber-500" style={{ flex: buyerCreditHealth.near }} />}
                    {buyerCreditHealth.blocked > 0 && <div className="bg-rose-600" style={{ flex: buyerCreditHealth.blocked }} />}
                  </div>
                  <Fact label={`● ${tr('Safe (under 80% limit)', 'பாதுகாப்பு (80% கீழ்)')}`} value={buyerCreditHealth.safe} tone="text-emerald-700 dark:text-emerald-400" />
                  <Fact label={`● ${tr('Near limit (80–100%)', 'வரம்பு அருகில் (80–100%)')}`} value={buyerCreditHealth.near} tone="text-amber-600" />
                  <Fact label={`● ${tr('Blocked / over limit', 'தடை / வரம்பு மீறல்')}`} value={buyerCreditHealth.blocked} tone="text-rose-600 dark:text-rose-400" />
                  <Fact label={tr('Buyers purchased', 'கொள்முதல் செய்த வியாபாரிகள்')} value={topBuyers.length} />
                  <Fact label={tr('Avg bill value', 'சராசரி பில் மதிப்பு')} value={rupee(avgBillValue)} />
                </div>
              </div>
            )}

            {activeTab === 'agent-report' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div className={card}>
                  <p className={cardTitle}><Percent className="w-3.5 h-3.5" />{tr('Income Breakdown', 'வருமான பகுப்பு')}</p>
                  <RankBars
                    rows={incomeBreakdown.filter(r => r.value > 0).map(r => ({ ...r, note: pct(r.value, incomeBreakdown.reduce((s, x) => s + x.value, 0)) }))}
                    emptyText={tr('No income recorded.', 'வருமானம் பதிவாகவில்லை.')}
                    barClass="bg-purple-600"
                  />
                </div>
                <div className={card}>
                  <p className={cardTitle}><Calendar className="w-3.5 h-3.5" />{tr('Daily Turnover (last 7 days)', 'தினசரி விற்றுமுதல் (கடைசி 7 நாள்)')}</p>
                  <RankBars
                    rows={dailyTrend.map(d => ({ key: d.date, label: d.date, value: d.value, note: `${d.count}` }))}
                    emptyText={tr('No sales in this period.', 'இந்த காலத்தில் விற்பனை இல்லை.')}
                  />
                </div>
                <div className={card}>
                  <p className={cardTitle}><DollarSign className="w-3.5 h-3.5" />{tr('Profit & Loss', 'லாப நஷ்டம்')}</p>
                  <Fact label={tr('Commission + service income', 'கமிஷன் + சேவை வருமானம்')} value={rupee(totalCommission + totalServiceCharges)} tone="text-emerald-700 dark:text-emerald-400" />
                  <Fact label={tr('Operating expenses', 'இயக்கச் செலவுகள்')} value={`− ${rupee(totalMandiExpenses)}`} tone="text-rose-600 dark:text-rose-400" />
                  <Fact label={tr('Net mandi profit', 'மண்டி நிகர லாபம்')} value={rupee(netMandiProfit)} tone={netMandiProfit >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600'} />
                  <Fact label={tr('Effective commission', 'நடைமுறை கமிஷன்')} value={`${effectiveCommissionPct.toFixed(2)}%`} />
                  <Fact label={tr('Floor auction bills', 'தள ஏல பில்கள்')} value={`${floorSalesCount}/${filteredTransactions.length}`} />
                  <Fact label={tr('Avg bill value', 'சராசரி பில் மதிப்பு')} value={rupee(avgBillValue)} />
                </div>
              </div>
            )}

            {(activeTab === 'sms-log' || activeTab === 'whatsapp-log') && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div className={card}>
                  <p className={cardTitle}><Phone className="w-3.5 h-3.5" />{tr('SMS', 'SMS')}</p>
                  <Fact label={tr('Total dispatched', 'மொத்தம் அனுப்பியவை')} value={filteredSmsLogs.length} />
                  <Fact label={tr('Sent / delivered', 'அனுப்பியது / சென்றது')} value={messagingStats.smsSent} tone="text-emerald-700 dark:text-emerald-400" />
                  <Fact label={tr('Failed', 'தோல்வி')} value={messagingStats.smsFailed} tone="text-rose-600 dark:text-rose-400" />
                  <Fact label={tr('Gateway cost', 'கேட்வே கட்டணம்')} value={`₹${messagingStats.smsCost.toFixed(2)}`} />
                </div>
                <div className={card}>
                  <p className={cardTitle}><MessageSquare className="w-3.5 h-3.5" />{tr('WhatsApp', 'WhatsApp')}</p>
                  <Fact label={tr('Total dispatched', 'மொத்தம் அனுப்பியவை')} value={filteredWaLogs.length} />
                  <Fact label={tr('Sent / delivered', 'அனுப்பியது / சென்றது')} value={messagingStats.waSent} tone="text-emerald-700 dark:text-emerald-400" />
                  <Fact label={tr('Read', 'படிக்கப்பட்டது')} value={messagingStats.waRead} />
                  <Fact label={tr('Failed', 'தோல்வி')} value={messagingStats.waFailed} tone="text-rose-600 dark:text-rose-400" />
                </div>
                <div className={card}>
                  <p className={cardTitle}><User className="w-3.5 h-3.5" />{tr(`Most Messaged (${messagingStats.uniqueRecipients} recipients)`, `அதிக செய்தி பெற்றவர்கள் (${messagingStats.uniqueRecipients})`)}</p>
                  {messagingStats.topRecipients.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">{tr('No messages yet.', 'இன்னும் செய்திகள் இல்லை.')}</p>
                  ) : (
                    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                      {messagingStats.topRecipients.map(r => (
                        <li key={r.mobile} className="py-2 flex items-center justify-between gap-2 text-xs">
                          <span className="min-w-0">
                            <span className="font-bold text-slate-800 dark:text-slate-100 block truncate">{r.name}</span>
                            <span className="font-mono text-[11px] text-slate-400">{r.mobile}</span>
                          </span>
                          <span className="flex items-center gap-2 shrink-0 font-mono text-[11px] text-slate-500">
                            <span>SMS {r.sms}</span>
                            <span>WA {r.wa}</span>
                            <MsgBtn
                              title={tr('New message', 'புதிய செய்தி')}
                              onClick={() => openShare([{ name: r.name, mobile: r.mobile }], activeTab === 'sms-log' ? 'SMS' : 'WhatsApp', '')}
                            />
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })()}
        </>
      )}

      {/* ---------------------------------------------------- */}
      {/* 8. INTERACTIVE MODALS & PREVIEWS                     */}
      {/* ---------------------------------------------------- */}

      {/* PDF Preview Modal (Matching Exact Uploaded Screenshots for Seller & Buyer) */}
      {showPdfPreviewModal && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 dark:border-slate-800">
            {/* Modal Top Header */}
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900 shrink-0">
              <h2 className="text-base font-bold text-slate-800 dark:text-white">{tr('PDF Preview', 'PDF முன்னோட்டம்')}</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{tr('Print', 'அச்சிடு')}</span>
                </button>
                <button
                  type="button"
                  onClick={exportFilteredExcel}
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{tr('Download', 'பதிவிறக்கு')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPdfPreviewModal(false)}
                  className="px-4 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold transition-colors cursor-pointer"
                >
                  {tr('Close', 'மூடு')}
                </button>
              </div>
            </div>

            {/* Dark PDF Viewer Toolbar (Matching Chrome/Edge PDF UI) */}
            <div className="bg-[#323639] text-white px-4 py-2 flex items-center justify-between text-xs select-none border-b border-black/40 shrink-0">
              <div className="flex items-center gap-3">
                <button className="text-slate-300 hover:text-white p-1 rounded hover:bg-white/10 cursor-pointer">
                  ☰
                </button>
                <span className="text-[11px] text-slate-300 font-mono truncate max-w-[160px]">
                  pdf;filename={activeTab === 'buyer-report' ? 'buyer_report' : activeTab === 'seller-report' ? 'seller_report' : 'agent_report'}.pdf
                </span>
                <span className="text-slate-400">|</span>
                <div className="flex items-center gap-1.5 text-xs text-slate-300 font-mono">
                  <span>1 / 1</span>
                </div>
                <span className="text-slate-400">|</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPdfZoom(z => Math.max(50, z - 10))}
                    className="p-1 text-slate-300 hover:text-white hover:bg-white/10 rounded cursor-pointer"
                    title={tr('Zoom out', 'சிறிதாக்கு')}
                  >
                    -
                  </button>
                  <span className="font-mono text-xs px-1 text-slate-200">{pdfZoom}%</span>
                  <button
                    type="button"
                    onClick={() => setPdfZoom(z => Math.min(150, z + 10))}
                    className="p-1 text-slate-300 hover:text-white hover:bg-white/10 rounded cursor-pointer"
                    title={tr('Zoom in', 'பெரிதாக்கு')}
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setPdfZoom(73)}
                  className="p-1 text-slate-300 hover:text-white hover:bg-white/10 rounded cursor-pointer"
                  title={tr('Fit to page', 'பக்கத்திற்கு பொருத்து')}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPdfRotation(r => (r + 90) % 360)}
                  className="p-1 text-slate-300 hover:text-white hover:bg-white/10 rounded cursor-pointer"
                  title={tr('Rotate', 'சுழற்று')}
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
                <span className="text-slate-400">|</span>
                <span className="text-slate-300 cursor-pointer hover:text-white">Tt</span>
                <span className="text-slate-300 cursor-pointer hover:text-white">✍</span>
                <span className="text-slate-300 cursor-pointer hover:text-white">↶</span>
                <span className="text-slate-300 cursor-pointer hover:text-white">↷</span>
                <button
                  type="button"
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-slate-200 text-[11px] cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  <span>{tr('Summarize', 'சுருக்கம்')}</span>
                </button>
              </div>

              <div className="flex items-center gap-2 text-slate-300">
                <button
                  type="button"
                  onClick={exportFilteredExcel}
                  className="p-1 hover:text-white hover:bg-white/10 rounded cursor-pointer"
                  title={tr('Download File', 'கோப்பைப் பதிவிறக்கு')}
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="p-1 hover:text-white hover:bg-white/10 rounded cursor-pointer"
                  title={tr('Print Document', 'ஆவணத்தை அச்சிடு')}
                >
                  <Printer className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Viewer Workspace (Thumbnails + Canvas) */}
            <div className="flex flex-1 overflow-hidden bg-[#525659]">
              {/* Left Thumbnail Drawer */}
              <div className="w-40 bg-[#323639] p-3 flex flex-col items-center border-r border-black/40 overflow-y-auto shrink-0 select-none">
                <div className="border-2 border-blue-500 rounded p-1 bg-white w-28 h-36 shadow-lg overflow-hidden flex flex-col items-center text-[4px] leading-tight text-slate-700 cursor-pointer">
                  <div className="w-full border border-black p-0.5 text-center font-bold text-[5px] mb-1">
                    {shopTitle}
                  </div>
                  <div className="w-full border-t border-slate-300 my-0.5" />
                  <div className="w-full space-y-0.5 opacity-60">
                    <div className="h-1 bg-slate-300 rounded w-full" />
                    <div className="h-1 bg-slate-200 rounded w-3/4" />
                    <div className="h-1 bg-slate-200 rounded w-5/6" />
                    <div className="h-1 bg-slate-200 rounded w-2/3" />
                  </div>
                </div>
                <span className="text-white text-xs font-mono mt-2">1</span>
              </div>

              {/* Main Document Viewport */}
              <div className="flex-1 overflow-y-auto p-6 flex justify-center items-start print:p-0">
                <div
                  style={{
                    transform: `scale(${pdfZoom / 100}) rotate(${pdfRotation}deg)`,
                    transformOrigin: 'top center',
                    transition: 'transform 0.15s ease-out',
                  }}
                  className="w-full max-w-[680px] bg-white text-slate-900 shadow-2xl p-8 border border-slate-300 min-h-[820px] font-sans text-xs"
                >
                  {/* Top Header Box with Single Black Rectangular Border */}
                  <div className="border border-black p-4 mb-4 flex items-center justify-between">
                    <div className="font-bold text-xs uppercase tracking-wider text-black">
                      {inv.city}
                    </div>
                    <div className="text-xl font-bold tracking-tight text-center text-black">
                      {shopTitle}
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-xs uppercase tracking-wider text-black">
                        {activeTab === 'buyer-report'
                          ? tr('BUYER REPORT', 'வியாபாரி அறிக்கை')
                          : activeTab === 'seller-report'
                          ? tr('SELLER REPORT', 'விவசாயி அறிக்கை')
                          : tr('AGENT REPORT', 'முகவர் அறிக்கை')}
                      </div>
                      <div className="text-xs font-medium text-black mt-0.5">
                        25/11/2026
                      </div>
                    </div>
                  </div>

                  {/* DOCUMENT TABLE: SELLER REPORT */}
                  {activeTab === 'seller-report' && (
                    <table className="w-full border-collapse border border-black text-xs text-black">
                      <thead>
                        <tr className="border-b border-black font-bold">
                          <th className="border-r border-black p-2 text-center w-12">{tr('S.No', 'வ.எண்')}</th>
                          <th className="border-r border-black p-2 text-left">{tr('Seller Name', 'விவசாயி பெயர்')}</th>
                          <th className="border-r border-black p-2 text-center w-16">{tr('Qty', 'அளவு')}</th>
                          <th className="border-r border-black p-2 text-center w-20">{tr('Rent', 'வாடகை')}</th>
                          <th className="p-2 text-right w-36">{tr('Total Amount (Rs.)', 'மொத்த தொகை (ரூ.)')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sellerSummaryList.map((row, idx) => (
                          <tr key={row.sellerName + idx} className="border-b border-black">
                            <td className="border-r border-black p-2 text-center font-medium">{idx + 1}</td>
                            <td className="border-r border-black p-2">{row.sellerName} ({row.sellerVillage})</td>
                            <td className="border-r border-black p-2 text-center font-medium">{row.totalQty}</td>
                            <td className="border-r border-black p-2 text-center">-</td>
                            <td className="p-2 text-right font-medium">{row.netAmount.toLocaleString('en-IN')}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-black font-bold">
                          <td colSpan={2} className="border-r border-black p-2 text-right">{tr('Total Qty:', 'மொத்த அளவு:')}</td>
                          <td className="border-r border-black p-2 text-center">
                            {sellerSummaryList.reduce((s, r) => s + r.totalQty, 0)}
                          </td>
                          <td className="border-r border-black p-2 text-center">{tr('Total Rent: Rs. 0', 'மொத்த வாடகை: ரூ. 0')}</td>
                          <td className="p-2 text-right">
                            {tr('Total Amount: Rs.', 'மொத்த தொகை: ரூ.')} {sellerSummaryList.reduce((s, r) => s + r.netAmount, 0).toLocaleString('en-IN')}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  )}

                  {/* DOCUMENT TABLE: BUYER REPORT */}
                  {activeTab === 'buyer-report' && (
                    <table className="w-full border-collapse border border-black text-xs text-black">
                      <thead>
                        <tr className="border-b border-black font-bold">
                          <th className="border-r border-black p-2 text-left">{tr('Buyer Name', 'வியாபாரி பெயர்')}</th>
                          <th className="border-r border-black p-2 text-center w-20">{tr('Qty', 'அளவு')}</th>
                          <th className="p-2 text-right w-44">{tr('Total Amount (Rs.)', 'மொத்த தொகை (ரூ.)')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {buyerReportRows.map((row, idx) => (
                          <tr key={row.id + idx} className="border-b border-black">
                            <td className="border-r border-black p-2">{row.buyerName}</td>
                            <td className="border-r border-black p-2 text-center font-medium">{row.qty}</td>
                            <td className="p-2 text-right font-medium">{row.grossAmount.toLocaleString('en-IN')}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-black font-bold">
                          <td className="border-r border-black p-2 text-right">{tr('Total Qty:', 'மொத்த அளவு:')}</td>
                          <td className="border-r border-black p-2 text-center">
                            {buyerReportRows.reduce((s, r) => s + r.qty, 0)}
                          </td>
                          <td className="p-2 text-right">
                            {tr('Total Amount: Rs.', 'மொத்த தொகை: ரூ.')} {buyerReportRows.reduce((s, r) => s + r.grossAmount, 0).toLocaleString('en-IN')}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  )}

                  {/* DOCUMENT TABLE: AGENT REPORT */}
                  {activeTab === 'agent-report' && (
                    <table className="w-full border-collapse border border-black text-xs text-black">
                      <thead>
                        <tr className="border-b border-black font-bold">
                          <th className="border-r border-black p-2 text-center w-12">{tr('S.No', 'வ.எண்')}</th>
                          <th className="border-r border-black p-2 text-left">{tr('Date', 'தேதி')}</th>
                          <th className="border-r border-black p-2 text-left">{tr('Buyer Name', 'வியாபாரி பெயர்')}</th>
                          <th className="border-r border-black p-2 text-left">{tr('Seller Name', 'விவசாயி பெயர்')}</th>
                          <th className="border-r border-black p-2 text-center w-14">{tr('Qty', 'அளவு')}</th>
                          <th className="border-r border-black p-2 text-right">{tr('Gross (Rs.)', 'மொத்த விற்பனை (ரூ.)')}</th>
                          <th className="p-2 text-right">{tr('Commission (Rs.)', 'கமிஷன் (ரூ.)')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredTransactions.map((tx, idx) => (
                          <tr key={tx.id + idx} className="border-b border-black">
                            <td className="border-r border-black p-2 text-center">{idx + 1}</td>
                            <td className="border-r border-black p-2">{tx.date}</td>
                            <td className="border-r border-black p-2">{tx.buyerTradeName}</td>
                            <td className="border-r border-black p-2">{tx.sellerName}</td>
                            <td className="border-r border-black p-2 text-center">{tx.quantity}</td>
                            <td className="border-r border-black p-2 text-right">{tx.grossAmount.toLocaleString('en-IN')}</td>
                            <td className="p-2 text-right font-medium">{tx.commissionAmount.toLocaleString('en-IN')}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-black font-bold">
                          <td colSpan={4} className="border-r border-black p-2 text-right">{tr('Totals:', 'மொத்தம்:')}</td>
                          <td className="border-r border-black p-2 text-center">
                            {filteredTransactions.reduce((s, t) => s + t.quantity, 0)}
                          </td>
                          <td className="border-r border-black p-2 text-right">
                            {tr('Rs.', 'ரூ.')} {filteredTransactions.reduce((s, t) => s + t.grossAmount, 0).toLocaleString('en-IN')}
                          </td>
                          <td className="p-2 text-right">
                            {tr('Rs.', 'ரூ.')} {filteredTransactions.reduce((s, t) => s + t.commissionAmount, 0).toLocaleString('en-IN')}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* 8. INTERACTIVE MODALS & PREVIEWS                     */}
      {/* ---------------------------------------------------- */}

      {/* Detail Transaction Modal */}
      {viewDetailTx && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-5 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                <h3 className="font-black text-sm text-slate-900 dark:text-white">
                  {tr('Sale Transaction', 'விற்பனை பரிவர்த்தனை')} #{viewDetailTx.billNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewDetailTx(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">{tr('Date & Time:', 'தேதி & நேரம்:')}</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                  {viewDetailTx.date} {viewDetailTx.time}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">{tr('Seller / Farmer:', 'விவசாயி:')}</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {viewDetailTx.sellerName} ({viewDetailTx.sellerVillage})
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">{tr('Buyer / Trader:', 'வியாபாரி:')}</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {viewDetailTx.buyerTradeName} [{viewDetailTx.buyerPaddle}]
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">{tr('Produce Variety:', 'சரக்கு வகை:')}</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {pick(viewDetailTx.productName, viewDetailTx.productNameTamil)} ({viewDetailTx.variety})
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">{tr('Quantity Weighed:', 'எடையிட்ட அளவு:')}</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {viewDetailTx.quantity} {getUnitLabel(language, viewDetailTx.itemType, viewDetailTx.unit)}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">{tr('Winning Rate:', 'ஏல விலை:')}</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  ₹{viewDetailTx.ratePerUnit.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">{tr('Gross Sale Amount:', 'மொத்த விற்பனைத் தொகை:')}</span>
                <span className="font-mono font-black text-emerald-700 dark:text-emerald-400">
                  ₹{viewDetailTx.grossAmount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">{tr('Mandi Deductions (Coolie/Rent/Magimai):', 'மண்டி பிடித்தங்கள் (கூலி/வாடகை/மகமை):')}</span>
                <span className="font-mono text-rose-600">
                  -₹{(viewDetailTx.coolieAmount + viewDetailTx.rentAmount + viewDetailTx.magimaiAmount + viewDetailTx.commissionAmount).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-t-2 border-dashed border-slate-300 dark:border-slate-700 font-bold text-sm">
                <span>{tr('Net Farmer Payable:', 'விவசாயிக்கு நிகர செலுத்த வேண்டியது:')}</span>
                <span className="font-mono font-black text-emerald-700 dark:text-emerald-400">
                  ₹{viewDetailTx.netFarmerPayable.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setViewDetailTx(null);
                  setModalPosTx(viewDetailTx);
                }}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {tr('POS Slip', 'POS சீட்டு')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewDetailTx(null);
                  setModalA5Tx(viewDetailTx);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                {tr('KVS A5 Sheet', 'KVS A5 தாள்')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SMS View Modal */}
      {viewSmsItem && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-emerald-600" />
                <span>{tr('SMS Dispatch Record', 'SMS அனுப்புதல் பதிவு')}</span>
              </h3>
              <button
                type="button"
                onClick={() => setViewSmsItem(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div>
                <span className="text-slate-400">{tr('Recipient:', 'பெறுநர்:')}</span>
                <p className="font-bold text-slate-900 dark:text-white">{viewSmsItem.sellerName} ({viewSmsItem.mobile})</p>
              </div>
              <div>
                <span className="text-slate-400">{tr('Dispatched:', 'அனுப்பிய நேரம்:')}</span>
                <p className="font-mono text-slate-700 dark:text-slate-300">{viewSmsItem.date} {viewSmsItem.time}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[11px] text-slate-800 dark:text-slate-200">
                "{viewSmsItem.messageText}"
              </div>
              <div className="flex justify-between items-center text-slate-500 pt-1">
                <span>{tr('Status:', 'நிலை:')} <strong className="text-emerald-600">{statusLabel(viewSmsItem.status)}</strong></span>
                <span>{tr('Gateway Cost:', 'கேட்வே கட்டணம்:')} ₹{viewSmsItem.charges}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Share Desk Modal (SMS / WhatsApp) */}
      {showMessageModal && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full shadow-2xl flex flex-col max-h-[92vh]">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3">
              <h3 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Send className="w-4 h-4 text-emerald-600" />
                <span>{tr('Share via SMS / WhatsApp', 'SMS / WhatsApp மூலம் பகிர்')}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowMessageModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs overflow-y-auto">
              {/* Channel */}
              <div className="grid grid-cols-2 gap-2">
                {(['WhatsApp', 'SMS'] as const).map(ch => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setMessageType(ch)}
                    className={`py-2 rounded-xl border text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 ${
                      messageType === ch
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {ch === 'WhatsApp' ? <MessageSquare className="w-3.5 h-3.5" /> : <Phone className="w-3.5 h-3.5" />}
                    {ch === 'WhatsApp' ? tr('WhatsApp Web / App', 'WhatsApp வெப் / ஆப்') : tr('SMS (Phone)', 'SMS (கைபேசி)')}
                  </button>
                ))}
              </div>

              {/* Recipients */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-slate-500 font-bold">
                    {tr('Recipients', 'பெறுநர்கள்')} ({shareRecipients.length})
                  </label>
                  {shareRecipients.length > 0 && (
                    <span className="text-[11px] text-slate-400">
                      {tr('Sent', 'அனுப்பியது')}: {shareRecipients.filter(r => r.sent).length}/{shareRecipients.length}
                    </span>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800 max-h-48 overflow-y-auto">
                  {shareRecipients.length === 0 ? (
                    <p className="p-3 text-slate-400 text-center">
                      {tr('Add a farmer, buyer or mobile number below.', 'கீழே விவசாயி, வியாபாரி அல்லது கைபேசி எண்ணைச் சேர்க்கவும்.')}
                    </p>
                  ) : (
                    shareRecipients.map(r => {
                      const valid = !!cleanMobile(r.mobile);
                      return (
                        <div key={r.key} className="flex items-center gap-2 px-3 py-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-slate-900 dark:text-white truncate">{r.name}</p>
                            <p className={`font-mono text-[11px] ${valid ? 'text-slate-500' : 'text-rose-600'}`}>
                              {r.mobile || tr('No mobile number', 'கைபேசி எண் இல்லை')}
                            </p>
                          </div>
                          {r.sent && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              {r.sent === 'both' ? tr('SMS + WhatsApp', 'SMS + WhatsApp') : r.sent}
                            </span>
                          )}
                          <button
                            type="button"
                            disabled={!valid}
                            onClick={() => sendViaChannel(r, messageType)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <Send className="w-3 h-3" />
                            {r.sent ? tr('Resend', 'மீண்டும்') : tr('Send', 'அனுப்பு')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setShareRecipients(list => list.filter(x => x.key !== r.key))}
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            title={tr('Remove', 'நீக்கு')}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Add recipient */}
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
                  <select
                    value=""
                    onChange={e => {
                      const c = contactOptions.find(o => o.key === e.target.value);
                      if (c) addShareRecipient(c.name, c.mobile);
                    }}
                    className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs cursor-pointer"
                  >
                    <option value="">{tr('+ Add farmer / buyer from list', '+ பட்டியலில் இருந்து சேர்')}</option>
                    {contactOptions.map(c => (
                      <option key={c.key} value={c.key}>
                        {c.group} • {c.name} • {c.mobile}
                      </option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <input
                      value={manualName}
                      onChange={e => setManualName(e.target.value)}
                      placeholder={tr('Name', 'பெயர்')}
                      className="w-24 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                    />
                    <input
                      value={manualMobile}
                      onChange={e => setManualMobile(e.target.value.replace(/[^\d+ ]/g, ''))}
                      placeholder={tr('Mobile no.', 'கைபேசி எண்')}
                      inputMode="tel"
                      className="w-28 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!cleanMobile(manualMobile)) {
                          addShareRecipient('', manualMobile);
                          return;
                        }
                        addShareRecipient(manualName.trim() || manualMobile, manualMobile);
                        setManualMobile('');
                        setManualName('');
                      }}
                      className="px-3 rounded-xl border border-emerald-600 text-emerald-700 dark:text-emerald-400 font-bold cursor-pointer hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                    >
                      {tr('Add', 'சேர்')}
                    </button>
                  </div>
                </div>
              </div>

              {/* Message */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-500 font-bold">{tr('Message', 'செய்தி')}</label>
                  <span className={`text-[11px] font-mono ${messageType === 'SMS' && customMessage.length > 160 ? 'text-amber-600' : 'text-slate-400'}`}>
                    {customMessage.length}
                    {messageType === 'SMS' && ` / 160 • ${Math.max(1, Math.ceil(customMessage.length / 160))} ${tr('SMS part(s)', 'SMS பகுதி')}`}
                  </span>
                </div>
                <textarea
                  rows={7}
                  value={customMessage}
                  onChange={e => setCustomMessage(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono text-xs"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  {messageType === 'WhatsApp'
                    ? tr(
                        'Send opens WhatsApp (web or app) with this message filled in — press Send there to deliver it.',
                        'அனுப்பு அழுத்தினால் WhatsApp (வெப் அல்லது ஆப்) இந்த செய்தியுடன் திறக்கும் — அங்கே Send அழுத்தவும்.'
                      )
                    : tr(
                        'Send opens your phone SMS app with this message filled in. On desktop, use WhatsApp or Copy.',
                        'அனுப்பு அழுத்தினால் கைபேசி SMS ஆப் இந்த செய்தியுடன் திறக்கும். கணினியில் WhatsApp அல்லது நகலெடு பயன்படுத்தவும்.'
                      )}
                </p>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={copyShareText}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
                >
                  {shareCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <FileText className="w-3.5 h-3.5" />}
                  {shareCopied ? tr('Copied', 'நகலெடுத்தது') : tr('Copy', 'நகலெடு')}
                </button>
                <button
                  type="button"
                  onClick={nativeShare}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {tr('More apps', 'பிற ஆப்கள்')}
                </button>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowMessageModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold cursor-pointer"
                >
                  {tr('Close', 'மூடு')}
                </button>
                {messageType === 'SMS' && shareRecipients.length > 1 && (
                  <button
                    type="button"
                    onClick={sendSmsToAll}
                    className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {tr(`SMS all ${shareRecipients.length}`, `அனைவருக்கும் SMS (${shareRecipients.length})`)}
                  </button>
                )}
                {shareRecipients.length === 1 && (
                  <button
                    type="button"
                    onClick={handleSendMessage}
                    disabled={!cleanMobile(shareRecipients[0].mobile) || !customMessage.trim()}
                    className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white font-bold shadow-xs cursor-pointer disabled:cursor-not-allowed flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {messageType === 'WhatsApp' ? tr('Open WhatsApp', 'WhatsApp திற') : tr('Open SMS', 'SMS திற')}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* KVS A5 Sheet Modal */}
      {modalA5Tx && (
        <KvsA5Receipt
          transaction={modalA5Tx}
          profile={profile}
          onClose={() => setModalA5Tx(null)}
          onSwitchFormat={format => {
            if (format === 'pos') {
              const current = modalA5Tx;
              setModalA5Tx(null);
              setModalPosTx(current);
            }
          }}
        />
      )}

      {/* POS Thermal Receipt Modal */}
      {modalPosTx && (
        <PosThermalReceipt
          transaction={modalPosTx}
          profile={profile}
          onClose={() => setModalPosTx(null)}
          onSwitchFormat={format => {
            if (format === 'a5') {
              const current = modalPosTx;
              setModalPosTx(null);
              setModalA5Tx(current);
            }
          }}
        />
      )}

      {/* Farmer Patti Slip Modal */}
      {showPattiSlip && selectedFarmerId && (
        <FarmerPattiSlip
          seller={sellers.find(s => s.id === selectedFarmerId) || sellers[0]}
          transactions={transactions}
          profile={profile}
          advanceRecovery={0}
          onClose={() => setShowPattiSlip(false)}
        />
      )}
    </div>
  );
};
