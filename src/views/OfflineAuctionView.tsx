import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { InwardLot, AuctionTransaction, Seller, Buyer } from '../types';
import {
  Gavel,
  Play,
  Printer,
  Search,
  Plus,
  Users,
  Package,
  Clock,
  Layers,
  Calendar,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Phone,
  MapPin,
  CheckCircle2,
  Scale,
  Building2,
  Coins,
  AlertTriangle,
  X,
  Filter,
  Check,
  RefreshCw,
  Pencil,
  Undo2,
} from 'lucide-react';
import { KvsA5Receipt } from '../components/receipts/KvsA5Receipt';
import { PosThermalReceipt } from '../components/receipts/PosThermalReceipt';

interface OfflineAuctionViewProps {
  onNavigate: (path: string) => void;
  defaultView?: 'products' | 'auction';
}

export const OfflineAuctionView: React.FC<OfflineAuctionViewProps> = ({ onNavigate, defaultView = 'products' }) => {
  const {
    t,
    tx,
    pick,
    lu,
    language,
    profile,
    lots,
    sellers,
    buyers,
    products,
    transactions,
    addSeller,
    addBuyer,
    addInwardLot,
    completeFloorAuctionLot,
    updateFloorAuctionTransaction,
    revertFloorAuctionTransaction,
  } = useApp();

  // View state: 'products' (Image 2) or 'auction' (Images 3 & 5)
  const [viewMode, setViewMode] = useState<'products' | 'auction'>(defaultView);

  // Products Table Filter & Pagination States (Image 2)
  const [productSearch, setProductSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedDate, setSelectedDate] = useState('2026-11-25');
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Market Auction States (Images 3 & 5)
  const [auctionSellerTab, setAuctionSellerTab] = useState<'pending' | 'completed'>('pending');
  const [sellerSearch, setSellerSearch] = useState('');
  const [selectedSellerId, setSelectedSellerId] = useState<string>('');
  const [selectedProductFilter, setSelectedProductFilter] = useState('all');
  const [expandedLotId, setExpandedLotId] = useState<string | null>(null);
  const [lotSubTab, setLotSubTab] = useState<{ [lotId: string]: 'pending' | 'completed' }>({});

  // Bidding inputs for active lot
  const [biddingQty, setBiddingQty] = useState<{ [lotId: string]: number }>({});
  const [biddingRate, setBiddingRate] = useState<{ [lotId: string]: number }>({});
  const [biddingBuyerId, setBiddingBuyerId] = useState<{ [lotId: string]: string }>({});

  // Receipt Modal State
  const [activeReceipt, setActiveReceipt] = useState<AuctionTransaction | null>(null);
  // Last sale per lot, shown as an inline confirmation instead of opening the bill popup.
  const [lastSale, setLastSale] = useState<{ [lotId: string]: AuctionTransaction }>({});
  const [receiptFormat, setReceiptFormat] = useState<'a5' | 'pos'>('a5');

  // Inline edit of a completed bill
  const [editingTxnId, setEditingTxnId] = useState<string | null>(null);
  // Bill waiting for "Return to Pending" confirmation
  const [returnConfirmTxn, setReturnConfirmTxn] = useState<AuctionTransaction | null>(null);
  const [editForm, setEditForm] = useState<{ qty: number; amount: number; buyerId: string }>({ qty: 0, amount: 0, buyerId: '' });

  // Quick Action Modals
  const [showAddSellerModal, setShowAddSellerModal] = useState(false);
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showAddBuyerModal, setShowAddBuyerModal] = useState(false);

  // Form states for Add Seller
  const [newSeller, setNewSeller] = useState({
    name: '',
    nameTamil: '',
    village: '',
    mobile: '',
    district: 'Tirunelveli',
    taluk: 'Ambasamudram',
  });

  // Form states for Add Product (Inward Lot)
  const [newLot, setNewLot] = useState({
    sellerId: sellers[0]?.id || '',
    productName: 'Nadu Banana Bunch',
    productNameTamil: 'நாட்டு வாழைக்காய் - தார்',
    variety: 'NADU',
    category: 'Banana' as const,
    itemType: 'Bunch' as const,
    unit: 'Bunch (தார்)' as const,
    quantity: 20,
    shedLocation: 'Main Shed 1 - Front Bay',
    vehicleNumber: 'TN-72-AB-1234',
  });

  // Form states for Add Buyer
  const [newBuyer, setNewBuyer] = useState({
    name: '',
    tradeName: '',
    mobile: '',
    paddleNumber: 'P-' + Math.floor(20 + Math.random() * 80),
    depositAmount: 50000,
  });

  // Active / Ready Lots
  const activeLots = useMemo(() => lots.filter(l => l.availableQuantity > 0), [lots]);

  // Group lots by seller for Market Auction Queue (Image 3)
  const sellerGroups = useMemo(() => {
    return sellers
      .map(seller => {
        const sellerLots = lots.filter(l => l.sellerId === seller.id);
        const pending = sellerLots.filter(l => l.availableQuantity > 0);
        const completed = sellerLots.filter(l => l.availableQuantity === 0);
        return {
          seller,
          sellerLots,
          totalLots: sellerLots.length,
          pendingLots: pending,
          completedLots: completed,
          isCompleted: sellerLots.length > 0 && pending.length === 0,
        };
      })
      .filter(g => g.totalLots > 0);
  }, [sellers, lots]);

  // Filtered sellers for Auction Queue
  const filteredSellers = useMemo(() => {
    return sellerGroups.filter(g => {
      const matchTab = auctionSellerTab === 'pending' ? !g.isCompleted : g.isCompleted;
      const q = sellerSearch.trim().toLowerCase();
      const matchSearch =
        !q ||
        g.seller.name.toLowerCase().includes(q) ||
        (g.seller.nameTamil && g.seller.nameTamil.toLowerCase().includes(q)) ||
        g.seller.village.toLowerCase().includes(q) ||
        g.seller.code.toLowerCase().includes(q);
      return matchTab && matchSearch;
    });
  }, [sellerGroups, auctionSellerTab, sellerSearch]);

  // Active Selected Seller in Market Auction
  const activeSellerGroup = useMemo(() => {
    if (selectedSellerId) {
      const found = sellerGroups.find(g => g.seller.id === selectedSellerId);
      if (found) return found;
    }
    return filteredSellers[0] || sellerGroups[0] || null;
  }, [sellerGroups, selectedSellerId, filteredSellers]);

  // Filtered lots for the active seller based on top product filter
  const activeSellerLots = useMemo((): InwardLot[] => {
    if (!activeSellerGroup) return [];
    let list: InwardLot[] = activeSellerGroup.sellerLots;
    if (selectedProductFilter !== 'all') {
      list = list.filter((l: InwardLot) => {
        if (selectedProductFilter === 'Bunch') return l.itemType === 'Bunch' || (l.unit && l.unit.includes('தார்'));
        if (selectedProductFilter === 'Leaf') return l.itemType === 'Leaf' || l.itemType === 'Bundle' || (l.unit && l.unit.includes('கட்டு'));
        if (selectedProductFilter === 'Vegetables') return l.itemType === 'Crate' || l.itemType === 'Bag' || l.itemType === 'Box';
        return true;
      });
    }
    return list;
  }, [activeSellerGroup, selectedProductFilter]);

  // Set default expanded lot
  React.useEffect(() => {
    if (activeSellerLots.length > 0 && !expandedLotId) {
      setExpandedLotId(activeSellerLots[0].id);
    }
  }, [activeSellerLots, expandedLotId]);

  // Initialize bidding inputs for a lot if not set
  // Whenever a lot's saved balance changes (after a sale), reset its Qty box to the new balance.
  // This reads the real stored quantity, so the form can never drift from what is left.
  const prevAvailable = useRef<{ [lotId: string]: number }>({});
  useEffect(() => {
    const changed: { [lotId: string]: number } = {};
    lots.forEach(l => {
      const before = prevAvailable.current[l.id];
      if (before !== undefined && before !== l.availableQuantity) changed[l.id] = l.availableQuantity;
      prevAvailable.current[l.id] = l.availableQuantity;
    });
    if (Object.keys(changed).length) setBiddingQty(prev => ({ ...prev, ...changed }));
  }, [lots]);

  // Guards against one key press / click submitting the same sale twice.
  const submitLock = useRef(false);

  const getBiddingValues = (lot: InwardLot) => {
    const qty =
      biddingQty[lot.id] !== undefined ? Math.min(biddingQty[lot.id], lot.availableQuantity) : lot.availableQuantity;
    // "rate" here is the TOTAL price for the entered quantity (not per unit).
    const rate = biddingRate[lot.id] !== undefined ? biddingRate[lot.id] : 0;
    const buyerId = biddingBuyerId[lot.id] || buyers[0]?.id || '';
    return { qty, rate, buyerId };
  };

  // Products Table Data Filtering (Image 2)
  const filteredProductsTable = useMemo(() => {
    return lots.filter(lot => {
      const q = productSearch.trim().toLowerCase();
      const matchSearch =
        !q ||
        lot.productName.toLowerCase().includes(q) ||
        lot.sellerName.toLowerCase().includes(q) ||
        lot.sellerVillage.toLowerCase().includes(q) ||
        lot.variety.toLowerCase().includes(q) ||
        lot.lotNumber.toLowerCase().includes(q);

      const matchCategory =
        selectedCategory === 'all' ||
        (selectedCategory === 'Banana' && (lot.itemType === 'Bunch' || lot.productName.toLowerCase().includes('banana'))) ||
        (selectedCategory === 'Leaf' && (lot.itemType === 'Leaf' || lot.itemType === 'Bundle')) ||
        (selectedCategory === 'Vegetable' && (lot.itemType === 'Crate' || lot.itemType === 'Bag'));

      return matchSearch && matchCategory;
    });
  }, [lots, productSearch, selectedCategory]);

  // Metric Stats for Image 2
  const totalSellersCount = useMemo(() => new Set(lots.map(l => l.sellerId)).size, [lots]);
  const totalProductsCount = useMemo(() => new Set(lots.map(l => l.variety)).size, [lots]);
  const pendingAuctionsCount = activeLots.length;
  const totalQuantitySum = useMemo(() => activeLots.reduce((acc, l) => acc + l.availableQuantity, 0), [activeLots]);

  // Handle Quick Add Seller
  const handleSaveSeller = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSeller.name.trim() || !newSeller.mobile.trim()) {
      alert(tx('Please enter Farmer Name and Mobile', 'விவசாயி பெயர் மற்றும் கைபேசி எண்ணை உள்ளிடவும்'));
      return;
    }
    const created = addSeller({
      code: 'FRM-' + Math.floor(100 + Math.random() * 900),
      name: newSeller.name,
      nameTamil: newSeller.nameTamil || newSeller.name,
      village: newSeller.village || 'Tirunelveli Rural',
      mobile: newSeller.mobile,
      district: newSeller.district,
      taluk: newSeller.taluk,
      pincode: '627001',
      aadhaar: 'XXXX-XXXX-XXXX',
      bankDetails: {
        accountHolder: newSeller.name,
        accountNumber: '918020000000',
        ifsc: 'SBIN0001234',
        bankName: 'State Bank of India',
      },
      active: true,
      rating: 4.8,
      payoutBalance: 0,
      totalLotsCount: 0,
      totalVolume: 0,
    });
    alert(tx(`Farmer "${created.name}" registered successfully!`, `விவசாயி "${created.name}" வெற்றிகரமாகப் பதிவு செய்யப்பட்டார்!`));
    setShowAddSellerModal(false);
    setNewSeller({ name: '', nameTamil: '', village: '', mobile: '', district: 'Tirunelveli', taluk: 'Ambasamudram' });
  };

  // Handle Quick Add Product / Inward Lot
  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const sel = sellers.find(s => s.id === newLot.sellerId) || sellers[0];
    if (!sel) {
      alert(tx('Please select or add a seller first.', 'முதலில் ஒரு விவசாயியைத் தேர்ந்தெடுக்கவும் அல்லது சேர்க்கவும்.'));
      return;
    }
    const created = addInwardLot({
      lotNumber: String(lots.length + 50),
      sellerId: sel.id,
      sellerName: sel.name,
      sellerVillage: sel.village,
      sellerMobile: sel.mobile,
      productId: 'prod-' + Date.now(),
      productName: newLot.productName,
      productNameTamil: newLot.productNameTamil,
      variety: newLot.variety,
      varietyTamil: newLot.productNameTamil,
      category: newLot.category,
      itemType: newLot.itemType,
      unit: newLot.unit,
      initialQuantity: Number(newLot.quantity),
      availableQuantity: Number(newLot.quantity),
      arrivalDate: new Date().toISOString().split('T')[0],
      shedLocation: newLot.shedLocation,
      vehicleNumber: newLot.vehicleNumber,
      status: 'Inwarded',
    });
    alert(tx(`Produce Lot #${created.lotNumber} (${created.productName}) inwarded successfully!`, `லாட் #${created.lotNumber} (${created.productNameTamil || created.productName}) வெற்றிகரமாக வரவு வைக்கப்பட்டது!`));
    setShowAddProductModal(false);
  };

  // Handle Quick Add Buyer
  const handleSaveBuyer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBuyer.tradeName.trim() || !newBuyer.mobile.trim()) {
      alert(tx('Please enter Buyer Shop Name and Mobile', 'வியாபாரி கடை பெயர் மற்றும் கைபேசி எண்ணை உள்ளிடவும்'));
      return;
    }
    const created = addBuyer({
      code: 'BYR-' + Math.floor(100 + Math.random() * 900),
      tradeName: newBuyer.tradeName,
      name: newBuyer.name || newBuyer.tradeName,
      mobile: newBuyer.mobile,
      paddleNumber: newBuyer.paddleNumber,
      depositAmount: Number(newBuyer.depositAmount),
      creditLimit: 150000,
      outstandingDues: 0,
      city: 'Tirunelveli',
      address: 'Mandi Yard Trading Platform',
      gstin: '33AABCK1234F1Z5',
      licenseNo: 'LIC-MND-' + Math.floor(1000 + Math.random() * 9000),
      status: 'Active',
    });
    alert(tx(`Trader "${created.tradeName}" registered with Paddle ${created.paddleNumber}!`, `வியாபாரி "${created.tradeName}" ஏல எண் ${created.paddleNumber} உடன் பதிவு செய்யப்பட்டார்!`));
    setShowAddBuyerModal(false);
    setNewBuyer({
      name: '',
      tradeName: '',
      mobile: '',
      paddleNumber: 'P-' + Math.floor(20 + Math.random() * 80),
      depositAmount: 50000,
    });
  };

  // Handle Auction Sale Completion
  const handleCompleteSaleForLot = (lot: InwardLot) => {
    if (submitLock.current) return;
    submitLock.current = true;
    setTimeout(() => {
      submitLock.current = false;
    }, 400);

    const { qty, rate, buyerId } = getBiddingValues(lot);
    const buyer = buyers.find(b => b.id === buyerId) || buyers[0];

    if (!buyer) {
      alert(tx('Please select a wholesale trader with a paddle number.', 'ஏல எண் உள்ள மொத்த வியாபாரியைத் தேர்ந்தெடுக்கவும்.'));
      return;
    }
    const parsedQty = Number(qty);
    const parsedRate = Number(rate);

    if (isNaN(parsedQty) || parsedQty <= 0 || parsedQty > lot.availableQuantity) {
      alert(tx(`Please enter a valid quantity (1 to ${lot.availableQuantity}).`, `சரியான அளவை உள்ளிடவும் (1 முதல் ${lot.availableQuantity} வரை).`));
      return;
    }
    if (isNaN(parsedRate) || parsedRate <= 0) {
      alert(tx('Please enter the total sale price.', 'மொத்த விற்பனை விலையை உள்ளிடவும்.'));
      return;
    }

    const txn = completeFloorAuctionLot({
      lot,
      weighedQuantity: parsedQty,
      winningRate: parsedRate / parsedQty,
      totalAmount: parsedRate,
      buyer,
    });

    // Maintain current seller selection so view stays stable
    setSelectedSellerId(lot.sellerId);

    // No popup: refresh the form with the remaining balance so the next sale can be keyed in straight away.
    // (Qty is reset to the new balance by the effect above once the lot is updated.)
    const remaining = Math.max(0, lot.availableQuantity - parsedQty);
    setBiddingRate(prev => ({ ...prev, [lot.id]: 0 }));
    setLastSale(prev => ({ ...prev, [lot.id]: txn }));

    // Stay on Pending while stock is left; move to Completed once the lot is fully sold.
    setLotSubTab(prev => ({ ...prev, [lot.id]: remaining > 0 ? 'pending' : 'completed' }));
  };

  const startEditTxn = (txn: AuctionTransaction) => {
    setEditingTxnId(txn.id);
    setEditForm({ qty: txn.quantity, amount: txn.grossAmount, buyerId: txn.buyerId });
  };

  const handleSaveTxnEdit = (txn: AuctionTransaction) => {
    const lot = lots.find(l => l.id === txn.lotId);
    const maxQty = lot ? lot.availableQuantity + txn.quantity : Infinity;
    const qty = Number(editForm.qty);
    const amount = Number(editForm.amount);
    const buyer = buyers.find(b => b.id === editForm.buyerId);
    if (!buyer) {
      alert(tx('Please select a trader.', 'வியாபாரியைத் தேர்ந்தெடுக்கவும்.'));
      return;
    }
    if (isNaN(qty) || qty <= 0 || qty > maxQty) {
      alert(tx(`Please enter a valid quantity (1 to ${maxQty}).`, `சரியான அளவை உள்ளிடவும் (1 முதல் ${maxQty} வரை).`));
      return;
    }
    if (isNaN(amount) || amount <= 0) {
      alert(tx('Please enter the total sale price.', 'மொத்த விற்பனை விலையை உள்ளிடவும்.'));
      return;
    }
    const updated = updateFloorAuctionTransaction(txn.id, { quantity: qty, totalAmount: amount, buyer });
    if (!updated) return;
    setEditingTxnId(null);
    if (lot) {
      setLastSale(prev => ({ ...prev, [lot.id]: updated }));
      // Reducing the qty frees stock, so the seller goes back to the pending queue.
      if (lot.availableQuantity + txn.quantity - qty > 0) {
        setAuctionSellerTab('pending');
        setLotSubTab(prev => ({ ...prev, [lot.id]: 'pending' }));
      }
    }
  };

  // Opens the in-app confirmation modal; the actual cancel happens in confirmReturnToPending.
  const handleReturnToPending = (txn: AuctionTransaction) => setReturnConfirmTxn(txn);

  const confirmReturnToPending = () => {
    const txn = returnConfirmTxn;
    setReturnConfirmTxn(null);
    if (!txn) return;
    if (!revertFloorAuctionTransaction(txn.id)) return;
    setEditingTxnId(null);
    setLastSale(prev => {
      const next = { ...prev };
      if (next[txn.lotId]?.id === txn.id) delete next[txn.lotId];
      return next;
    });
    // Stock is back on the lot: show this seller under Pending and open the calling form.
    setSelectedSellerId(txn.sellerId);
    setAuctionSellerTab('pending');
    setExpandedLotId(txn.lotId);
    setLotSubTab(prev => ({ ...prev, [txn.lotId]: 'pending' }));
  };

  return (
    <div className="space-y-4">
      {/* ========================================================================= */}
      {/* MODE 1: MANUAL AUCTION PRODUCTS DASHBOARD (Matches Image 2 Exactly)       */}
      {/* ========================================================================= */}
      {viewMode === 'products' ? (
        <div className="space-y-5 animate-in fade-in duration-150">
          {/* Header & Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {tx('Manual Auction Products', 'நேரடி ஏலப் பொருட்கள்')}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {tx("Manage products that will participate in today's auction.", 'இன்றைய ஏலத்தில் பங்கேற்கும் பொருட்களை நிர்வகிக்கவும்.')}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setShowAddSellerModal(true)}
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold border border-slate-300 dark:border-slate-700 flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{tx('Add Seller', 'விவசாயி சேர்')}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAddProductModal(true)}
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold border border-slate-300 dark:border-slate-700 flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{tx('Add Product', 'பொருள் சேர்')}</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('auction')}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-2 shadow-md shadow-emerald-600/25 transition-all hover:scale-105 active:scale-95 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>{tx('Start Auction', 'ஏலம் தொடங்கு')}</span>
              </button>
            </div>
          </div>

          {/* 4 Metric KPI Cards (Matching Image 2) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* 1. Total Sellers */}
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-900/40 flex items-center justify-center shrink-0">
                <Users className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                  {totalSellersCount}
                </div>
                <div className="text-xs font-bold text-slate-500 dark:text-slate-400">{tx('Total Sellers', 'மொத்த விவசாயிகள்')}</div>
              </div>
            </div>

            {/* 2. Total Products */}
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-900/40 flex items-center justify-center shrink-0">
                <Package className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                  {totalProductsCount}
                </div>
                <div className="text-xs font-bold text-slate-500 dark:text-slate-400">{tx('Total Products', 'மொத்த பொருட்கள்')}</div>
              </div>
            </div>

            {/* 3. Pending Auctions */}
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-900/40 flex items-center justify-center shrink-0">
                <Clock className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                  {pendingAuctionsCount}
                </div>
                <div className="text-xs font-bold text-slate-500 dark:text-slate-400">{tx('Pending Auctions', 'நிலுவை ஏலங்கள்')}</div>
              </div>
            </div>

            {/* 4. Total Quantity */}
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-900/40 flex items-center justify-center shrink-0">
                <Layers className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                  {totalQuantitySum}
                </div>
                <div className="text-xs font-bold text-slate-500 dark:text-slate-400">{tx('Total Quantity', 'மொத்த அளவு')}</div>
              </div>
            </div>
          </div>

          {/* Table Card: Products Ready For Auction (Matching Image 2) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            {/* Table Header Filter Bar */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 bg-white dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {tx('Products Ready For Auction', 'ஏலத்திற்குத் தயாரான பொருட்கள்')}
                </h3>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap w-full md:w-auto">
                {/* Search Bar */}
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder={tx('Search products, sellers...', 'பொருட்கள், விவசாயிகளைத் தேடு...')}
                    value={productSearch}
                    onChange={e => setProductSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:border-emerald-500 font-medium"
                  />
                  {productSearch && (
                    <button
                      type="button"
                      onClick={() => setProductSearch('')}
                      className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Date Input */}
                <div className="relative">
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={e => setSelectedDate(e.target.value)}
                    className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono font-medium focus:outline-hidden cursor-pointer"
                  />
                </div>

                {/* Product Count Pill */}
                <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                  {filteredProductsTable.length} {tx('products', 'பொருட்கள்')}
                </span>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50/80 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-3.5">{tx('S.NO', 'வ.எண்')}</th>
                    <th className="py-3 px-3.5">{tx('SELLER NAME', 'விவசாயி பெயர்')}</th>
                    <th className="py-3 px-3.5">{tx('PRODUCT', 'பொருள்')}</th>
                    <th className="py-3 px-3.5">{tx('VARIETY', 'ரகம்')}</th>
                    <th className="py-3 px-3.5">{tx('CATEGORY', 'வகை')}</th>
                    <th className="py-3 px-3.5 text-center">{tx('QUANTITY', 'அளவு')}</th>
                    <th className="py-3 px-3.5">{tx('UNIT', 'அலகு')}</th>
                    <th className="py-3 px-3.5">{tx('DATE & TIME', 'தேதி & நேரம்')}</th>
                    <th className="py-3 px-3.5 text-center">{tx('STATUS', 'நிலை')}</th>
                    <th className="py-3 px-3.5 text-center">{tx('ACTION', 'செயல்')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                  {filteredProductsTable.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-400">
                        <Package className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                        <p className="font-bold text-xs text-slate-600 dark:text-slate-400">
                          {tx('No products added yet.', 'இதுவரை பொருட்கள் எதுவும் சேர்க்கப்படவில்லை.')}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {tx(`Click "+ Add Product" to inward produce lots for today's auction.`, 'இன்றைய ஏலத்திற்கு லாட்களை வரவு வைக்க "+ பொருள் சேர்" அழுத்தவும்.')}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredProductsTable
                      .slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage)
                      .map((lot, idx) => {
                        const isAvailable = lot.availableQuantity > 0;
                        return (
                          <tr
                            key={lot.id}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <td className="py-3 px-3.5 font-mono text-slate-500 dark:text-slate-400">
                              {(currentPage - 1) * rowsPerPage + idx + 1}
                            </td>
                            <td className="py-3 px-3.5">
                              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                <span>{lot.sellerName}</span>
                              </div>
                              <div className="text-[10px] text-slate-400 uppercase font-mono">
                                {lot.sellerVillage}
                              </div>
                            </td>
                            <td className="py-3 px-3.5 font-bold text-slate-800 dark:text-slate-200">
                              {pick(lot.productName, lot.productNameTamil)}
                            </td>
                            <td className="py-3 px-3.5 font-mono font-bold text-slate-700 dark:text-slate-300 uppercase">
                              {lot.variety}
                            </td>
                            <td className="py-3 px-3.5 font-medium text-slate-600 dark:text-slate-400">
                              {lot.category ? lu(lot.category) : lot.itemType === 'Leaf' ? tx('Leaves', 'இலைகள்') : tx('Bananas', 'வாழை')}
                            </td>
                            <td className="py-3 px-3.5 text-center font-mono font-black text-slate-900 dark:text-white text-xs">
                              {lot.availableQuantity}
                            </td>
                            <td className="py-3 px-3.5 font-medium text-slate-600 dark:text-slate-400">
                              {lu(lot.unit)}
                            </td>
                            <td className="py-3 px-3.5 text-slate-500 dark:text-slate-400 font-mono text-[11px] whitespace-nowrap">
                              {lot.arrivalDate || '2026-11-25'}
                            </td>
                            <td className="py-3 px-3.5 text-center">
                              {isAvailable ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                  {tx('Ready', 'தயார்')}
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                                  {tx('Sold', 'விற்கப்பட்டது')}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3.5 text-center">
                              {isAvailable ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedSellerId(lot.sellerId);
                                    setExpandedLotId(lot.id);
                                    setViewMode('auction');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-xs transition-all hover:scale-105 active:scale-95 cursor-pointer inline-flex items-center gap-1"
                                >
                                  <Gavel className="w-3 h-3" />
                                  <span>{tx('Start Bidding', 'ஏலம் தொடங்கு')}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedSellerId(lot.sellerId);
                                    setExpandedLotId(lot.id);
                                    setViewMode('auction');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-[11px] cursor-pointer"
                                >
                                  {tx('View Chits', 'சீட்டுகளைப் பார்')}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination / Table Footer */}
            <div className="p-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <span>{tx('Rows per page', 'ஒரு பக்கத்தில் வரிசைகள்')}:</span>
                <select
                  value={rowsPerPage}
                  onChange={e => {
                    setRowsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="p-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono">
                  {filteredProductsTable.length === 0
                    ? tx('0-0 of 0', '0-இல் 0-0')
                    : tx(
                        `${(currentPage - 1) * rowsPerPage + 1}-${Math.min(
                          currentPage * rowsPerPage,
                          filteredProductsTable.length
                        )} of ${filteredProductsTable.length}`,
                        `${filteredProductsTable.length}-இல் ${(currentPage - 1) * rowsPerPage + 1}-${Math.min(
                          currentPage * rowsPerPage,
                          filteredProductsTable.length
                        )}`
                      )}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    className="p-1 rounded-md border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    disabled={currentPage * rowsPerPage >= filteredProductsTable.length}
                    onClick={() => setCurrentPage(p => p + 1)}
                    className="p-1 rounded-md border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    ›
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ========================================================================= */
        /* MODE 2: MARKET AUCTION CALLING DESK (Matches Images 3 & 5 Exactly)       */
        /* ========================================================================= */
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Top Bar with Back Arrow, Title, Product Select, Date & Add Buyer Button */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setViewMode('products')}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                title={tx('Back to Manual Auction Products', 'நேரடி ஏலப் பொருட்களுக்குத் திரும்பு')}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <h2 className="text-base sm:text-lg font-black uppercase text-slate-900 dark:text-white tracking-wide">
                  {tx('MARKET AUCTION', 'மண்டி ஏலம்')}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tx('Conduct auction for registered seller products.', 'பதிவு செய்த விவசாயிகளின் பொருட்களுக்கு ஏலம் நடத்தவும்.')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              {/* Product Filter Dropdown */}
              <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] font-bold text-slate-400 uppercase">{tx('Product', 'பொருள்')}:</span>
                <select
                  value={selectedProductFilter}
                  onChange={e => setSelectedProductFilter(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-hidden cursor-pointer"
                >
                  <option value="all">{tx('All Products', 'அனைத்து பொருட்கள்')}</option>
                  <option value="Bunch">{tx('Bananas (Bunch)', 'வாழை (தார்)')}</option>
                  <option value="Leaf">{tx('Leaves (Bundle)', 'இலை (கட்டு)')}</option>
                  <option value="Vegetables">{tx('Vegetables / Fruits', 'காய்கறிகள் / பழங்கள்')}</option>
                </select>
              </div>

              {/* Date Badge */}
              <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>11/25/2026</span>
              </div>

              {/* + Add Buyer Button */}
              <button
                type="button"
                onClick={() => setShowAddBuyerModal(true)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 shadow-md shadow-emerald-600/25 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{tx('+ Add Buyer', '+ வியாபாரி சேர்')}</span>
              </button>
            </div>
          </div>

          {/* Main 2-Column Market Auction Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left Column: Auction Queue (Sellers) - 4 Cols on Desktop */}
            <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 shadow-xs flex flex-col space-y-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">{tx('Auction Queue', 'ஏல வரிசை')}</h3>

              {/* Tabs: Pending Sellers | Completed Sellers */}
              <div className="flex border-b border-slate-200 dark:border-slate-800 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setAuctionSellerTab('pending')}
                  className={`pb-2 px-3 border-b-2 transition-all cursor-pointer ${
                    auctionSellerTab === 'pending'
                      ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400 font-black'
                      : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  {tx('Pending Sellers', 'நிலுவை விவசாயிகள்')} ({sellerGroups.filter(g => !g.isCompleted).length})
                </button>
                <button
                  type="button"
                  onClick={() => setAuctionSellerTab('completed')}
                  className={`pb-2 px-3 border-b-2 transition-all cursor-pointer ${
                    auctionSellerTab === 'completed'
                      ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400 font-black'
                      : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  {tx('Completed Sellers', 'முடிந்த விவசாயிகள்')} ({sellerGroups.filter(g => g.isCompleted).length})
                </button>
              </div>

              {/* Search Seller Input */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  placeholder={tx('Search Seller', 'விவசாயியைத் தேடு')}
                  value={sellerSearch}
                  onChange={e => setSellerSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:border-emerald-500 font-medium"
                />
                {sellerSearch && (
                  <button
                    type="button"
                    onClick={() => setSellerSearch('')}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Seller Cards List */}
              <div className="space-y-2 overflow-y-auto max-h-[560px] pr-0.5">
                {filteredSellers.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-xs">
                    {auctionSellerTab === 'pending'
                      ? tx('No pending sellers found.', 'நிலுவையில் உள்ள விவசாயிகள் இல்லை.')
                      : tx('No completed sellers found.', 'ஏலம் முடிந்த விவசாயிகள் இல்லை.')}
                  </div>
                ) : (
                  filteredSellers.map(g => {
                    const isSelected = activeSellerGroup?.seller.id === g.seller.id;
                    const completedCount = g.completedLots.length;
                    const totalCount = g.totalLots;

                    return (
                      <div
                        key={g.seller.id}
                        onClick={() => {
                          setSelectedSellerId(g.seller.id);
                          if (g.pendingLots.length > 0) {
                            setExpandedLotId(g.pendingLots[0].id);
                          } else if (g.completedLots.length > 0) {
                            setExpandedLotId(g.completedLots[0].id);
                          }
                        }}
                        className={`p-3 rounded-xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-500 shadow-xs'
                            : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-black text-slate-900 dark:text-white truncate">
                            {pick(g.seller.name, g.seller.nameTamil)} <span className="font-normal text-slate-500">({g.seller.village})</span>
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 shrink-0">
                            {completedCount}/{totalCount}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          #{g.seller.code} • {pick(g.seller.name, g.seller.nameTamil)}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Column: Active Seller Details & Produce Accordions - 8 Cols on Desktop */}
            <div className="lg:col-span-8 space-y-4">
              {activeSellerGroup ? (
                <>
                  {/* Active Seller Header Card (Matching Image 3) */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-1">
                    <div className="text-[11px] font-mono font-bold text-slate-400">
                      #{activeSellerGroup.seller.code} • {pick(activeSellerGroup.seller.name, activeSellerGroup.seller.nameTamil)}
                    </div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">
                      {pick(activeSellerGroup.seller.name, activeSellerGroup.seller.nameTamil)}, {activeSellerGroup.seller.village}
                    </h3>
                    <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1 flex-wrap">
                      <span className="flex items-center gap-1 font-mono">
                        <Phone className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{activeSellerGroup.seller.mobile}</span>
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-rose-500" />
                        <span>{activeSellerGroup.seller.village}, {activeSellerGroup.seller.district}</span>
                      </span>
                    </div>
                  </div>

                  {/* Collapsible Produce Items Accordion List (Matching Images 3 & 5) */}
                  <div className="space-y-3">
                    {activeSellerLots.length === 0 ? (
                      <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 text-center text-slate-400 text-xs">
                        {tx('No lots found for this seller matching the selected product filter.', 'தேர்ந்தெடுத்த பொருள் வடிகட்டிக்கு ஏற்ப இந்த விவசாயிக்கு லாட்கள் இல்லை.')}
                      </div>
                    ) : (
                      activeSellerLots.map((lot: InwardLot) => {
                        const isExpanded = expandedLotId === lot.id;
                        const isSoldOut = lot.availableQuantity <= 0;
                        // A sold-out lot has nothing pending, so it only shows its completed bills.
                        const activeSubTab = isSoldOut ? 'completed' : lotSubTab[lot.id] || 'pending';
                        const { qty, rate, buyerId } = getBiddingValues(lot);
                        const grossTotal = Number(rate) || 0;
                        const perUnit = qty > 0 ? grossTotal / qty : 0;
                        const selectedBuyer = buyers.find(b => b.id === buyerId) || buyers[0];

                        // Completed transactions for this lot
                        const lotTransactions = transactions.filter(
                          txn => txn.billNumber === lot.lotNumber || txn.sellerId === lot.sellerId
                        );

                        return (
                          <div
                            key={lot.id}
                            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden transition-all"
                          >
                            {/* Accordion Header (Matching Image 3) */}
                            <div
                              onClick={() => setExpandedLotId(isExpanded ? null : lot.id)}
                              className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 select-none"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-700 dark:text-emerald-300 shrink-0">
                                  🌿
                                </div>
                                <div>
                                  <div className="font-black text-sm text-slate-900 dark:text-white">
                                    {pick(lot.productName, lot.productNameTamil)}
                                  </div>
                                  <div className="text-[11px] text-slate-400 font-tamil">
                                    {pick(lot.variety, lot.varietyTamil)}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                {lot.availableQuantity > 0 ? (
                                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300">
                                    {tx(`${lot.availableQuantity} remaining`, `${lot.availableQuantity} மீதம்`)}
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                                    {tx('Sold Out', 'முழுவதும் விற்றது')}
                                  </span>
                                )}
                                <span className="text-xs font-mono font-bold text-slate-500">
                                  {lot.availableQuantity}/{lot.initialQuantity}
                                </span>
                                {isExpanded ? (
                                  <ChevronUp className="w-4 h-4 text-slate-400" />
                                ) : (
                                  <ChevronDown className="w-4 h-4 text-slate-400" />
                                )}
                              </div>
                            </div>

                            {/* Accordion Expanded Body (Matching Image 5) */}
                            {isExpanded && (
                              <div className="p-4 pt-1 border-t border-slate-100 dark:border-slate-800 space-y-3.5 bg-slate-50/50 dark:bg-slate-950/40">
                                {/* Sub-Tabs: Pending | Completed */}
                                <div className="flex border-b border-slate-200 dark:border-slate-800 text-xs font-bold">
                                  {!isSoldOut && (
                                  <button
                                    type="button"
                                    onClick={() => setLotSubTab(prev => ({ ...prev, [lot.id]: 'pending' }))}
                                    className={`pb-2 px-3 border-b-2 transition-all cursor-pointer ${
                                      activeSubTab === 'pending'
                                        ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400 font-black'
                                        : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                                    }`}
                                  >
                                    {tx('Pending', 'நிலுவை')} (1)
                                  </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setLotSubTab(prev => ({ ...prev, [lot.id]: 'completed' }))}
                                    className={`pb-2 px-3 border-b-2 transition-all cursor-pointer ${
                                      activeSubTab === 'completed'
                                        ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400 font-black'
                                        : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                                    }`}
                                  >
                                    {tx('Completed', 'முடிந்தவை')} ({lotTransactions.length})
                                  </button>
                                </div>

                                {/* Inline confirmation for the last sale (replaces the bill popup) */}
                                {lastSale[lot.id] && (() => {
                                  const sale = lastSale[lot.id];
                                  return (
                                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                                      <div className="flex items-center gap-2 min-w-0">
                                        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                                        <span className="truncate">
                                          <strong>{tx('Bill', 'பில்')} #{sale.billNumber} {tx('saved', 'சேமிக்கப்பட்டது')}</strong>
                                          {' • '}
                                          {sale.quantity} {lu(sale.unit)} → {pick(sale.buyerTradeName, buyers.find(b => b.id === sale.buyerId)?.tradeNameTamil)}
                                          {' • '}
                                          <strong>₹{sale.grossAmount.toLocaleString('en-IN')}</strong>
                                          {' • '}
                                          {lot.availableQuantity > 0
                                            ? tx(`Balance: ${lot.availableQuantity} ${lu(lot.unit)}`, `மீதம்: ${lot.availableQuantity} ${lu(lot.unit)}`)
                                            : tx('Lot fully sold', 'லாட் முழுவதும் விற்கப்பட்டது')}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setActiveReceipt(sale);
                                            setReceiptFormat('pos');
                                          }}
                                          className="px-2 py-1 rounded-md border border-emerald-300 bg-white text-[11px] font-bold hover:bg-emerald-100 dark:bg-slate-900 dark:border-emerald-700 cursor-pointer"
                                        >
                                          {tx('Print POS', 'POS அச்சு')}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setActiveReceipt(sale);
                                            setReceiptFormat('a5');
                                          }}
                                          className="px-2 py-1 rounded-md border border-emerald-300 bg-white text-[11px] font-bold hover:bg-emerald-100 dark:bg-slate-900 dark:border-emerald-700 cursor-pointer"
                                        >
                                          {tx('Print A5', 'A5 அச்சு')}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setLastSale(prev => {
                                            const next = { ...prev };
                                            delete next[lot.id];
                                            return next;
                                          })}
                                          className="p-1 rounded-md text-emerald-700 hover:bg-emerald-100 dark:text-emerald-300 cursor-pointer"
                                          aria-label={tx('Dismiss', 'மூடு')}
                                        >
                                          <X className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })()}

                                {/* PENDING TAB: Interactive Auction Calling Row (Image 5) */}
                                {activeSubTab === 'pending' ? (
                                  lot.availableQuantity <= 0 ? (
                                    <div className="py-6 text-center text-slate-400 text-xs">
                                      {tx('All produce in this lot has been successfully sold! Check the "Completed" tab to reprint sale chits.', 'இந்த லாட்டின் அனைத்து சரக்கும் விற்கப்பட்டது! விற்பனை சீட்டுகளை மீண்டும் அச்சிட "முடிந்தவை" தாவலைப் பார்க்கவும்.')}
                                    </div>
                                  ) : (
                                    <div className="space-y-3">
                                      {/* Form Grid: Qty | Buyer Name | Rate (₹) */}
                                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                                        {/* Qty Input (3 Cols) */}
                                        <div className="md:col-span-3 space-y-1">
                                          <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                                            <span>{tx('Qty', 'அளவு')} ({lu(lot.unit)})</span>
                                            <span className="text-[10px] text-emerald-600 font-mono">{tx('Max', 'அதிகபட்சம்')}: {lot.availableQuantity}</span>
                                          </div>
                                          <input
                                            type="number"
                                            min={1}
                                            max={lot.availableQuantity}
                                            value={qty}
                                            onChange={e =>
                                              setBiddingQty(prev => ({ ...prev, [lot.id]: Number(e.target.value) }))
                                            }
                                            onKeyDown={e => {
                                              if (e.key === 'Enter') {
                                                e.preventDefault();
                                                handleCompleteSaleForLot(lot);
                                              }
                                            }}
                                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono font-bold text-base focus:outline-hidden focus:border-emerald-600"
                                          />
                                        </div>

                                        {/* Buyer Name Select (5 Cols) */}
                                        <div className="md:col-span-5 space-y-1">
                                          <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                                            <span>{tx('Buyer Name', 'வியாபாரி பெயர்')}</span>
                                            <button
                                              type="button"
                                              onClick={() => setShowAddBuyerModal(true)}
                                              className="text-[10px] text-emerald-600 font-bold hover:underline cursor-pointer"
                                            >
                                              {tx('+ Quick Add', '+ விரைவு சேர்')}
                                            </button>
                                          </div>
                                          <select
                                            value={buyerId}
                                            onChange={e =>
                                              setBiddingBuyerId(prev => ({ ...prev, [lot.id]: e.target.value }))
                                            }
                                            onKeyDown={e => {
                                              if (e.key === 'Enter') {
                                                e.preventDefault();
                                                handleCompleteSaleForLot(lot);
                                              }
                                            }}
                                            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold text-xs focus:outline-hidden focus:border-emerald-600 cursor-pointer"
                                          >
                                            {buyers.map(b => (
                                              <option key={b.id} value={b.id}>
                                                [{b.paddleNumber}] {pick(b.tradeName, b.tradeNameTamil)} ({b.name})
                                              </option>
                                            ))}
                                          </select>
                                        </div>

                                        {/* Total Price (₹) Input (4 Cols) */}
                                        <div className="md:col-span-4 space-y-1">
                                          <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                                            <span>{tx('Total Price (₹)', 'மொத்த விலை (₹)')}</span>
                                            <span className="text-[10px] text-amber-600 font-mono">{tx('Floor Calling', 'தள ஏல அழைப்பு')}</span>
                                          </div>
                                          <input
                                            type="number"
                                            min={1}
                                            value={rate || ''}
                                            placeholder={tx('Enter total amount', 'மொத்த தொகையை உள்ளிடவும்')}
                                            onChange={e =>
                                              setBiddingRate(prev => ({ ...prev, [lot.id]: Number(e.target.value) }))
                                            }
                                            onKeyDown={e => {
                                              if (e.key === 'Enter') {
                                                e.preventDefault();
                                                handleCompleteSaleForLot(lot);
                                              }
                                            }}
                                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 font-mono font-black text-base focus:outline-hidden focus:border-emerald-600"
                                          />
                                        </div>
                                      </div>

                                      {/* Quick Increments & Presets Toolbar */}
                                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                                        <div className="flex items-center gap-1">
                                          <span className="text-slate-400 font-bold uppercase text-[10px]">{tx('Calls', 'அழைப்புகள்')}:</span>
                                          {[10, 50, 100, 500, 1000].map(inc => (
                                            <button
                                              key={inc}
                                              type="button"
                                              onClick={() =>
                                                setBiddingRate(prev => ({
                                                  ...prev,
                                                  [lot.id]: (rate || 0) + inc,
                                                }))
                                              }
                                              className="px-2 py-0.5 rounded-md bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-200 font-mono font-bold border border-amber-300 dark:border-amber-800 transition-all active:scale-95 cursor-pointer"
                                            >
                                              +₹{inc}
                                            </button>
                                          ))}
                                        </div>

                                        <div className="flex items-center gap-1 font-mono text-xs">
                                          <span className="text-slate-400 font-sans text-[11px]">{tx('Gross Total', 'மொத்தத் தொகை')}:</span>
                                          <strong className="text-slate-900 dark:text-white font-black text-base">
                                            ₹{grossTotal.toLocaleString('en-IN')}
                                          </strong>
                                          {grossTotal > 0 && qty > 0 && (
                                            <span className="text-[10px] text-slate-400">
                                              (₹{perUnit.toLocaleString('en-IN', { maximumFractionDigits: 2 })} / {lu(lot.unit)})
                                            </span>
                                          )}
                                        </div>
                                      </div>

                                      {/* Complete Sale Action Button (Green) */}
                                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            // Reset inputs
                                            setBiddingQty(prev => ({ ...prev, [lot.id]: lot.availableQuantity }));
                                            setBiddingRate(prev => ({ ...prev, [lot.id]: 0 }));
                                          }}
                                          className="px-3 py-2 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 text-xs font-bold cursor-pointer"
                                        >
                                          {tx('Reset', 'மீட்டமை')}
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => handleCompleteSaleForLot(lot)}
                                          className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center gap-2 shadow-md shadow-emerald-600/30 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                                        >
                                          <Gavel className="w-4 h-4" />
                                          <span>{tx('Complete Sale (Enter)', 'விற்பனையை முடி (Enter)')} • ₹{grossTotal.toLocaleString('en-IN')}</span>
                                        </button>
                                      </div>
                                    </div>
                                  )
                                ) : (
                                  /* COMPLETED TAB: Transactions for this produce */
                                  <div className="space-y-2">
                                    {lotTransactions.length === 0 ? (
                                      <div className="text-center py-6 text-slate-400 text-xs">
                                        {tx('No sales completed for this produce yet.', 'இந்தப் பொருளுக்கு இதுவரை விற்பனை எதுவும் முடியவில்லை.')}
                                      </div>
                                    ) : (
                                      lotTransactions.map(txn => {
                                        if (editingTxnId === txn.id) {
                                          const txnLot = lots.find(l => l.id === txn.lotId);
                                          const maxQty = txnLot ? txnLot.availableQuantity + txn.quantity : undefined;
                                          return (
                                            <div
                                              key={txn.id}
                                              className="p-3 rounded-xl border-2 border-amber-300 dark:border-amber-700 bg-amber-50/60 dark:bg-amber-950/20 text-xs space-y-2"
                                            >
                                              <div className="flex items-center gap-2">
                                                <span className="font-mono font-bold text-slate-900 dark:text-white">
                                                  {tx('Edit Bill', 'பில் திருத்து')} #{txn.billNumber}
                                                </span>
                                                <span className="text-[10px] text-slate-400 font-mono">{txn.time}</span>
                                              </div>
                                              <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end">
                                                <div className="md:col-span-3 space-y-1">
                                                  <div className="flex justify-between font-bold text-slate-700 dark:text-slate-300">
                                                    <span>{tx('Qty', 'அளவு')} ({lu(txn.unit)})</span>
                                                    {maxQty !== undefined && (
                                                      <span className="text-[10px] text-emerald-600 font-mono">{tx('Max', 'அதிகபட்சம்')}: {maxQty}</span>
                                                    )}
                                                  </div>
                                                  <input
                                                    type="number"
                                                    min={1}
                                                    max={maxQty}
                                                    value={editForm.qty || ''}
                                                    onChange={e => setEditForm(f => ({ ...f, qty: Number(e.target.value) }))}
                                                    onKeyDown={e => e.key === 'Enter' && handleSaveTxnEdit(txn)}
                                                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono font-bold focus:outline-hidden focus:border-amber-500"
                                                  />
                                                </div>
                                                <div className="md:col-span-5 space-y-1">
                                                  <div className="font-bold text-slate-700 dark:text-slate-300">{tx('Buyer Name', 'வியாபாரி பெயர்')}</div>
                                                  <select
                                                    value={editForm.buyerId}
                                                    onChange={e => setEditForm(f => ({ ...f, buyerId: e.target.value }))}
                                                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold focus:outline-hidden focus:border-amber-500 cursor-pointer"
                                                  >
                                                    {buyers.map(b => (
                                                      <option key={b.id} value={b.id}>
                                                        [{b.paddleNumber}] {pick(b.tradeName, b.tradeNameTamil)} ({b.name})
                                                      </option>
                                                    ))}
                                                  </select>
                                                </div>
                                                <div className="md:col-span-4 space-y-1">
                                                  <div className="font-bold text-slate-700 dark:text-slate-300">{tx('Total Price (₹)', 'மொத்த விலை (₹)')}</div>
                                                  <input
                                                    type="number"
                                                    min={1}
                                                    value={editForm.amount || ''}
                                                    onChange={e => setEditForm(f => ({ ...f, amount: Number(e.target.value) }))}
                                                    onKeyDown={e => e.key === 'Enter' && handleSaveTxnEdit(txn)}
                                                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 font-mono font-black focus:outline-hidden focus:border-amber-500"
                                                  />
                                                </div>
                                              </div>
                                              <div className="flex items-center justify-end gap-2 pt-1">
                                                <button
                                                  type="button"
                                                  onClick={() => setEditingTxnId(null)}
                                                  className="px-3 py-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 font-bold cursor-pointer"
                                                >
                                                  {tx('Cancel', 'ரத்து')}
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => handleSaveTxnEdit(txn)}
                                                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black flex items-center gap-1 cursor-pointer"
                                                >
                                                  <Check className="w-3.5 h-3.5" />
                                                  {tx('Save Changes', 'மாற்றங்களைச் சேமி')}
                                                </button>
                                              </div>
                                            </div>
                                          );
                                        }
                                        return (
                                        <div
                                          key={txn.id}
                                          className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-between text-xs"
                                        >
                                          <div>
                                            <div className="flex items-center gap-2">
                                              <span className="font-mono font-bold text-slate-900 dark:text-white">
                                                {tx('Bill', 'பில்')} #{txn.billNumber}
                                              </span>
                                              <span className="text-[10px] text-slate-400 font-mono">{txn.time}</span>
                                            </div>
                                            <div className="text-slate-600 dark:text-slate-400 font-medium mt-0.5">
                                              {tx('Trader', 'வியாபாரி')}: <strong>{txn.buyerTradeName}</strong> ({txn.buyerPaddle}) • {txn.quantity} {lu(txn.unit)} • ₹{txn.grossAmount.toLocaleString('en-IN')}
                                            </div>
                                          </div>

                                          <div className="flex items-center gap-3">
                                            <div className="text-right font-mono font-black text-emerald-700 dark:text-emerald-400 text-sm">
                                              ₹{txn.grossAmount.toLocaleString('en-IN')}
                                            </div>
                                            <div className="flex items-center gap-1">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setActiveReceipt(txn);
                                                  setReceiptFormat('pos');
                                                }}
                                                className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-[10px] font-bold border border-slate-300 dark:border-slate-600 cursor-pointer"
                                              >
                                                POS
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setActiveReceipt(txn);
                                                  setReceiptFormat('a5');
                                                }}
                                                className="px-2 py-1 rounded-md bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-emerald-900 dark:text-emerald-300 text-[10px] font-bold border border-emerald-300 dark:border-emerald-800 cursor-pointer"
                                              >
                                                A5
                                              </button>
                                              {txn.type === 'ManualFloor' && (
                                                <>
                                                  <button
                                                    type="button"
                                                    onClick={() => startEditTxn(txn)}
                                                    title={tx('Edit bill', 'பில் திருத்து')}
                                                    className="px-2 py-1 rounded-md bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 text-[10px] font-bold border border-amber-300 dark:border-amber-800 flex items-center gap-1 cursor-pointer"
                                                  >
                                                    <Pencil className="w-3 h-3" />
                                                    {tx('Edit', 'திருத்து')}
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={() => handleReturnToPending(txn)}
                                                    title={tx('Cancel bill & return qty to pending', 'பில் ரத்து செய்து நிலுவைக்கு திருப்பு')}
                                                    className="px-2 py-1 rounded-md bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-[10px] font-bold border border-rose-300 dark:border-rose-800 flex items-center gap-1 cursor-pointer"
                                                  >
                                                    <Undo2 className="w-3 h-3" />
                                                    {tx('Return to Pending', 'நிலுவைக்கு திருப்பு')}
                                                  </button>
                                                </>
                                              )}
                                            </div>
                                          </div>
                                        </div>
                                        );
                                      })
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              ) : (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center text-slate-400 text-xs">
                  {tx('Select a seller from the left queue to conduct auction.', 'ஏலம் நடத்த இடது வரிசையிலிருந்து ஒரு விவசாயியைத் தேர்ந்தெடுக்கவும்.')}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: ADD SELLER MODAL                                                 */}
      {/* ========================================================================= */}
      {showAddSellerModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-emerald-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                <h3 className="font-extrabold text-sm">{tx('Add New Farmer', 'புதிய விவசாயி சேர்')}</h3>
              </div>
              <button
                onClick={() => setShowAddSellerModal(false)}
                className="p-1 rounded-md text-emerald-200 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSeller} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  {tx('Farmer Full Name', 'விவசாயி முழுப் பெயர்')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder={tx('e.g. S. Palanisamy', 'உ.தா. சு. பழனிசாமி')}
                  value={newSeller.name}
                  onChange={e => setNewSeller({ ...newSeller, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  {tx('Village / Town', 'ஊர் / நகரம்')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder={tx('e.g. Alangulam', 'உ.தா. ஆலங்குளம்')}
                  value={newSeller.village}
                  onChange={e => setNewSeller({ ...newSeller, village: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                    {tx('Mobile Number', 'கைபேசி எண்')} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    placeholder="9842100000"
                    value={newSeller.mobile}
                    onChange={e => setNewSeller({ ...newSeller, mobile: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:border-emerald-600 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">{tx('District', 'மாவட்டம்')}</label>
                  <input
                    type="text"
                    value={newSeller.district}
                    onChange={e => setNewSeller({ ...newSeller, district: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setShowAddSellerModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 font-bold cursor-pointer"
                >
                  {tx('Cancel', 'ரத்து')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  {tx('Save Seller', 'விவசாயியைச் சேமி')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: ADD PRODUCT / INWARD PRODUCE LOT MODAL                           */}
      {/* ========================================================================= */}
      {showAddProductModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-emerald-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4" />
                <h3 className="font-extrabold text-sm">{tx('Add Inward Produce Lot for Auction', 'ஏலத்திற்கான வரவு லாட் சேர்')}</h3>
              </div>
              <button
                onClick={() => setShowAddProductModal(false)}
                className="p-1 rounded-md text-emerald-200 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  {tx('Select Farmer', 'விவசாயியைத் தேர்ந்தெடு')} <span className="text-red-500">*</span>
                </label>
                <select
                  value={newLot.sellerId}
                  onChange={e => setNewLot({ ...newLot, sellerId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold focus:outline-hidden focus:border-emerald-600 cursor-pointer"
                >
                  {sellers.map(s => (
                    <option key={s.id} value={s.id}>
                      {pick(s.name, s.nameTamil)} ({s.village}) - {s.code}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">{tx('Produce Name', 'பொருள் பெயர்')}</label>
                  <select
                    required
                    value={newLot.productName}
                    onChange={e => {
                      const selectedName = e.target.value;
                      const prod = products.find(p => p.name === selectedName);
                      setNewLot({
                        ...newLot,
                        productName: selectedName,
                        variety: prod ? prod.variety : newLot.variety,
                        unit: (prod ? prod.unit : newLot.unit) as any,
                      });
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:outline-hidden focus:border-emerald-600 cursor-pointer"
                  >
                    {products.map(p => (
                      <option key={p.id} value={p.name}>
                        {pick(p.name, p.nameTamil)} ({pick(p.variety, p.varietyTamil)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">{tx('Variety Code', 'ரகக் குறியீடு')}</label>
                  <input
                    type="text"
                    required
                    value={newLot.variety}
                    onChange={e => setNewLot({ ...newLot, variety: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:border-emerald-600 uppercase font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">{tx('Quantity', 'அளவு')}</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={newLot.quantity}
                    onChange={e => setNewLot({ ...newLot, quantity: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:border-emerald-600 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">{tx('Unit', 'அலகு')}</label>
                  <select
                    value={newLot.unit}
                    onChange={e => setNewLot({ ...newLot, unit: e.target.value as any })}
                    className="w-full px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-hidden focus:border-emerald-600 cursor-pointer"
                  >
                    <option value="Bunch (தார்)">{lu('Bunch (தார்)')}</option>
                    <option value="Bundle (கட்டு)">{lu('Bundle (கட்டு)')}</option>
                    <option value="Crate (கூடை)">{lu('Crate (கூடை)')}</option>
                    <option value="Bag (மூட்டை)">{lu('Bag (மூட்டை)')}</option>
                    <option value="Kg">{tx('Kg', 'கிலோ')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">{tx('Shed Platform', 'கொட்டகை இடம்')}</label>
                  <input
                    type="text"
                    value={newLot.shedLocation}
                    onChange={e => setNewLot({ ...newLot, shedLocation: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setShowAddProductModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 font-bold cursor-pointer"
                >
                  {tx('Cancel', 'ரத்து')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  {tx('Inward Product', 'பொருளை வரவு வை')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* CONFIRM: RETURN BILL TO PENDING                                           */}
      {/* ========================================================================= */}
      {returnConfirmTxn && (() => {
        const t = returnConfirmTxn;
        const txnLot = lots.find(l => l.id === t.lotId);
        return (
          <div
            className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-3 sm:p-4"
            onClick={() => setReturnConfirmTxn(null)}
            onKeyDown={e => e.key === 'Escape' && setReturnConfirmTxn(null)}
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="return-confirm-title"
              onClick={e => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            >
              <div className="p-5 flex gap-3">
                <div className="w-10 h-10 shrink-0 rounded-full bg-rose-100 dark:bg-rose-950 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                </div>
                <div className="min-w-0 space-y-1">
                  <h3 id="return-confirm-title" className="font-extrabold text-sm text-slate-900 dark:text-white">
                    {tx(`Return Bill #${t.billNumber} to Pending?`, `பில் #${t.billNumber} நிலுவைக்கு திருப்பவா?`)}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {tx('This bill will be cancelled and its quantity goes back to the auction queue.', 'இந்த பில் ரத்து செய்யப்பட்டு அதன் அளவு மீண்டும் ஏல வரிசைக்கு செல்லும்.')}
                  </p>
                </div>
              </div>

              <div className="mx-5 mb-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-3 text-xs space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{tx('Product', 'பொருள்')}</span>
                  <span className="font-bold text-slate-900 dark:text-white text-right">{pick(t.productName, t.productNameTamil)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{tx('Trader', 'வியாபாரி')}</span>
                  <span className="font-bold text-slate-900 dark:text-white text-right">{t.buyerTradeName} ({t.buyerPaddle})</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{tx('Quantity returned', 'திரும்பும் அளவு')}</span>
                  <span className="font-bold font-mono text-slate-900 dark:text-white">
                    {t.quantity} {lu(t.unit)}
                    {txnLot && (
                      <span className="text-emerald-600 font-medium">
                        {' '}({txnLot.availableQuantity} → {Math.min(txnLot.initialQuantity, txnLot.availableQuantity + t.quantity)})
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{tx('Bill amount reversed', 'திரும்பப்பெறும் தொகை')}</span>
                  <span className="font-black font-mono text-rose-600">₹{t.grossAmount.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950/40 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  autoFocus
                  onClick={() => setReturnConfirmTxn(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {tx('Keep Bill', 'பில்லை வைத்திரு')}
                </button>
                <button
                  type="button"
                  onClick={confirmReturnToPending}
                  className="px-4 py-2 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  {tx('Yes, Return to Pending', 'ஆம், நிலுவைக்கு திருப்பு')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* MODAL 3: QUICK ADD BUYER MODAL                                            */}
      {/* ========================================================================= */}
      {showAddBuyerModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-emerald-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4" />
                <h3 className="font-extrabold text-sm">{tx('Quick Add Buyer', 'விரைவு வியாபாரி சேர்ப்பு')}</h3>
              </div>
              <button
                onClick={() => setShowAddBuyerModal(false)}
                className="p-1 rounded-md text-emerald-200 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBuyer} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  {tx('Trader Shop Name', 'வியாபாரி கடை பெயர்')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder={tx('e.g. Nellai Leaves & Fruits Agency', 'உ.தா. நெல்லை இலை & பழ ஏஜென்சி')}
                  value={newBuyer.tradeName}
                  onChange={e => setNewBuyer({ ...newBuyer, tradeName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">{tx('Contact Person Name', 'தொடர்பு நபர் பெயர்')}</label>
                <input
                  type="text"
                  placeholder={tx('e.g. K. Krishnan', 'உ.தா. க. கிருஷ்ணன்')}
                  value={newBuyer.name}
                  onChange={e => setNewBuyer({ ...newBuyer, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                    {tx('Mobile Phone', 'கைபேசி')} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    placeholder="9789012345"
                    value={newBuyer.mobile}
                    onChange={e => setNewBuyer({ ...newBuyer, mobile: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:border-emerald-600 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">{tx('Floor Paddle #', 'ஏல எண் #')}</label>
                  <input
                    type="text"
                    required
                    value={newBuyer.paddleNumber}
                    onChange={e => setNewBuyer({ ...newBuyer, paddleNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:border-emerald-600 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setShowAddBuyerModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 font-bold cursor-pointer"
                >
                  {tx('Cancel', 'ரத்து')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  {tx('Register Buyer', 'வியாபாரியைப் பதிவு செய்')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* INSTANT PRINT MODAL FOR POS / A5 SALE CHITS                               */}
      {/* ========================================================================= */}
      {activeReceipt && (
        receiptFormat === 'a5' ? (
          <KvsA5Receipt
            transaction={activeReceipt}
            profile={profile}
            onClose={() => setActiveReceipt(null)}
            onSwitchFormat={setReceiptFormat}
          />
        ) : (
          <PosThermalReceipt
            transaction={activeReceipt}
            profile={profile}
            onClose={() => setActiveReceipt(null)}
            onSwitchFormat={setReceiptFormat}
          />
        )
      )}
    </div>
  );
};
