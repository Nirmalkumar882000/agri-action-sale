import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { MandiProfile, InvoiceSettings, AuctionTransaction, BillDesignKey, Seller, CashAdvance, PayrollRecord } from '../types';
import {
  getInvoiceSettings,
  getInheritedSettings,
  normalizeProfileDesigns,
  LINKED_INVOICE_FIELDS,
  BILL_DESIGNS,
  BILL_FIELDS,
  BILL_HAS_SIGNATURES,
  invoicePhones,
  invoiceStatutoryLine,
} from '../utils/invoiceSettings';
import { KvsA5Receipt } from '../components/receipts/KvsA5Receipt';
import { KvsBillBody } from '../components/receipts/KvsBillBody';
import { PosThermalReceipt } from '../components/receipts/PosThermalReceipt';
import { FarmerPattiSlip } from '../components/receipts/FarmerPattiSlip';
import { AdvanceReceipt } from '../components/receipts/AdvanceReceipt';
import { SalarySlipReceipt } from '../components/receipts/SalarySlipReceipt';

type DesignTarget = 'common' | BillDesignKey;

// Used for the bill preview when no auction bill exists yet.
const SAMPLE_PREVIEW_TXN: AuctionTransaction = {
  id: 'preview', billNumber: '101', chitNumber: 'PREVIEW-101', date: new Date().toLocaleDateString('en-GB'),
  time: '10:30:00', lotId: '', sellerId: '', sellerName: 'R.M. Mani', sellerVillage: 'Paruthipadu',
  buyerId: '', buyerName: 'Murugan', buyerTradeName: 'Sri Murugan Banana Traders', buyerPaddle: 'P-01',
  productId: '', productName: 'Nadu Banana Bunch', productNameTamil: 'நாட்டு வாழைக்காய் - தார்', variety: 'NADU',
  itemType: 'Bunch', unit: 'Bunch (தார்)', quantity: 10, ratePerUnit: 300, grossAmount: 3000,
  coolieAmount: 16, rentAmount: 60, magimaiAmount: 1, commissionPercent: 10, commissionAmount: 300,
  totalDeductions: 377, netFarmerPayable: 2623, buyerMarketFee: 30, buyerTotalBilled: 3030,
  type: 'ManualFloor', gatePassIssued: true,
};
import {
  Store,
  Building2,
  FileText,
  MapPin,
  Phone,
  Mail,
  ShieldCheck,
  Percent,
  Coins,
  Warehouse,
  CheckCircle2,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  QrCode,
  CreditCard,
  Check,
  Copy,
  Receipt,
} from 'lucide-react';

interface ProfileViewProps {
  onNavigate?: (path: string) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ onNavigate }) => {
  const { profile, updateProfile, activeBranch, setActiveBranch, language, t, tx, addNotification, transactions, sellers, advances, payrolls, employees } = useApp();

  // invoice / billDesigns hold only custom overrides; everything else is inherited live.
  const [formData, setFormData] = useState<MandiProfile>(() => normalizeProfileDesigns(profile));
  const [newBranchInput, setNewBranchInput] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [activeProfileTab, setActiveProfileTab] = useState<'identity' | 'licensing' | 'tariff' | 'sheds-bank' | 'invoice'>('identity');

  // ── Invoice & Bill design ──
  // 'common' = All bills (inherits Business Identity); a bill key = that bill only (inherits All bills).
  const [designTarget, setDesignTarget] = useState<DesignTarget>('common');
  const bill = designTarget === 'common' ? undefined : designTarget;
  const inv = getInvoiceSettings(formData, bill);
  const inherited = getInheritedSettings(formData, bill);
  const layerOverrides = (p: MandiProfile): Partial<InvoiceSettings> =>
    (bill ? p.billDesigns?.[bill] : p.invoice) || {};
  const writeLayer = (p: MandiProfile, overrides: Partial<InvoiceSettings>): MandiProfile =>
    bill ? { ...p, billDesigns: { ...(p.billDesigns || {}), [bill]: overrides } } : { ...p, invoice: overrides };
  const isLinked = (key: keyof InvoiceSettings) => !(key in layerOverrides(formData));
  const showsField = (key: keyof InvoiceSettings) => !bill || BILL_FIELDS[bill].includes(key);
  const setInv = <K extends keyof InvoiceSettings>(key: K, value: InvoiceSettings[K]) =>
    setFormData(prev => {
      const overrides: Partial<InvoiceSettings> = { ...layerOverrides(prev) };
      // Same as the inherited value → drop the override so the field stays linked.
      if (value === getInheritedSettings(prev, bill)[key]) delete overrides[key];
      else overrides[key] = value;
      return writeLayer(prev, overrides);
    });
  const relinkInv = (key: keyof InvoiceSettings) =>
    setFormData(prev => {
      const overrides = { ...layerOverrides(prev) };
      delete overrides[key];
      return writeLayer(prev, overrides);
    });
  const resetLayer = () =>
    setFormData(prev => {
      if (bill) return writeLayer(prev, {});
      const overrides = { ...layerOverrides(prev) };
      LINKED_INVOICE_FIELDS.forEach(k => delete overrides[k]);
      return writeLayer(prev, overrides);
    });
  const customCount = Object.keys(layerOverrides(formData)).filter(k => bill || LINKED_INVOICE_FIELDS.includes(k as keyof InvoiceSettings)).length;
  const billCustomCount = (key: BillDesignKey) => Object.keys(formData.billDesigns?.[key] || {}).length;

  // Unsaved-change tracking and real-bill preview
  const isDirty = JSON.stringify(normalizeProfileDesigns(formData)) !== JSON.stringify(normalizeProfileDesigns(profile));
  const [previewFormat, setPreviewFormat] = useState<BillDesignKey | null>(null);
  const previewTxn: AuctionTransaction = transactions[0] || SAMPLE_PREVIEW_TXN;
  const previewSeller: Seller | undefined = sellers.find(s => s.id === previewTxn.sellerId) || sellers[0];
  const previewAdvance: CashAdvance | undefined = advances[0];
  const previewPayroll: PayrollRecord | undefined = payrolls[0];
  const canOpenFull = (key: BillDesignKey) =>
    key === 'a5' || key === 'pos' || (key === 'patti' && !!previewSeller) || (key === 'advance' && !!previewAdvance) || (key === 'salary' && !!previewPayroll);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Bank & UPI Settlement settings (stored in Mandi profile or local extension)
  const [bankName, setBankName] = useState('HDFC Bank - Tirunelveli Junction');
  const [accountNo, setAccountNo] = useState('50200088991122');
  const [ifscCode, setIfscCode] = useState('HDFC0001234');
  const [upiId, setUpiId] = useState('kvstraders@hdfcbank');


  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleAddBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBranchInput.trim()) return;
    if (formData.branches.includes(newBranchInput.trim())) {
      alert(tx('This shed or branch location already exists.', 'இந்த மேடை அல்லது கிளை ஏற்கனவே உள்ளது.'));
      return;
    }
    const updatedBranches = [...formData.branches, newBranchInput.trim()];
    setFormData({ ...formData, branches: updatedBranches });
    setNewBranchInput('');
  };

  const handleRemoveBranch = (branchToRemove: string) => {
    if (formData.branches.length <= 1) {
      alert(tx('At least one operating shed must be maintained.', 'குறைந்தபட்சம் ஒரு இயங்கும் மேடையாவது இருக்க வேண்டும்.'));
      return;
    }
    const updatedBranches = formData.branches.filter(b => b !== branchToRemove);
    let nextActive = formData.activeBranch;
    if (formData.activeBranch === branchToRemove) {
      nextActive = updatedBranches[0];
      setActiveBranch(nextActive);
    }
    setFormData({
      ...formData,
      branches: updatedBranches,
      activeBranch: nextActive,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeProfileDesigns(formData);
    setFormData(cleaned);
    updateProfile(cleaned);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 4000);
  };

  const handleResetDefaults = () => {
    if (
      confirm(
        tx(
          'Reset all Mandi profile and statutory settings to default KVS values?',
          'அனைத்து மண்டி சுயவிவர மற்றும் சட்டப்பூர்வ அமைப்புகளையும் KVS இயல்புநிலை மதிப்புகளுக்கு மீட்டமைக்கவா?'
        )
      )
    ) {
      const defaultProf: MandiProfile = {
        shopName: 'KVS TRADERS',
        shopNameTamil: 'கே.வி.எஸ் டிரேடர்ஸ்',
        tagline: 'Banana & Banana Leaves Wholesale Commission Mandi',
        taglineTamil: 'வாழைக்காய் & வாழை இலை கமிஷன் மண்டி',
        marketLocation: 'Nayinarkulam APMC Market Yard, Tirunelveli - 627006',
        marketLocationTamil: 'நயினார்குளம் மார்க்கெட், திருநெல்வேலி',
        mandiLicenseNo: 'TNV-MND-BNN-2024-889',
        gstin: '33AABCK8899Z1ZX',
        address: 'Shop No. 12 & 14, Commercial Banana Complex, Nayinarkulam, Tirunelveli - 627006',
        addressTamil: 'கடை எண் 12 & 14, வாழை வணிக வளாகம், நயினார்குளம், திருநெல்வேலி - 627006',
        phone: '94431 23456 / 98421 87654',
        email: 'kvs.traders.mandi@gmail.com',
        defaultCommissionPercent: 10,
        defaultCooliePerUnit: 2,
        defaultRentPerUnit: 1,
        defaultMagimaiPerUnit: 1,
        activeBranch: 'Main Shed 1 (Nayinarkulam)',
        branches: [
          'Main Shed 1 (Nayinarkulam)',
          'North Yard Shed 2 (Gate 3)',
          'Auction Shed 3 (Thiruchendur Rd)',
        ],
      };
      setFormData(defaultProf);
      updateProfile(defaultProf);
      addNotification(
        tx('Profile Reset', 'சுயவிவரம் மீட்டமைக்கப்பட்டது'),
        tx('Reset to default KVS Traders Mandi profile.', 'KVS டிரேடர்ஸ் மண்டியின் இயல்புநிலை சுயவிவரத்திற்கு மீட்டமைக்கப்பட்டது.'),
        'info'
      );
    }
  };

  // "Linked / Custom" tag next to each field. Linked = inherited from the layer below.
  const linkBadge = (key: keyof InvoiceSettings) => {
    if (!bill && !LINKED_INVOICE_FIELDS.includes(key)) return null;
    const source = bill ? tx('All bills', 'அனைத்து பில்கள்') : tx('Business Identity', 'வர்த்தக அடையாளம்');
    return isLinked(key) ? (
      <span
        className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded-md whitespace-nowrap"
        title={tx(`Follows ${source} automatically`, `${source} தானாகப் பின்பற்றும்`)}
      >
        {bill ? tx('From All bills', 'பொது') : tx('Linked', 'இணைப்பு')}
      </span>
    ) : (
      <button
        type="button"
        onClick={() => relinkInv(key)}
        className="text-[10px] font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.5 rounded-md hover:underline cursor-pointer whitespace-nowrap"
        title={tx(`Custom value. Click to use "${String(inherited[key])}" from ${source}`, `தனிப்பயன். ${source} மதிப்பைப் பயன்படுத்த அழுத்தவும்`)}
      >
        {bill ? tx('This bill only · Reset', 'இந்த பில் மட்டும் · மீட்டமை') : tx('Custom · Reset', 'தனிப்பயன் · மீட்டமை')}
      </button>
    );
  };

  const inputCls =
    'w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden';


  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Top Header & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-600 via-emerald-700 to-green-700 flex items-center justify-center text-white shadow-lg shadow-emerald-700/25 shrink-0">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                {language === 'ta' ? 'மண்டி சுயவிவரம் & ஒழுங்குமுறை அமைப்புகள்' : 'Mandi Profile & Statutory Settings'}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                {tx('Official APMC Desk', 'அதிகாரப்பூர்வ APMC மேசை')}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {language === 'ta'
                ? 'அரசு உரிமம், ஜிஎஸ்டி, மண்டி ஏல மேடைகள், கமிஷன் மற்றும் கூலி விதிமுறைகள்'
                : 'Configure legal identity, APMC Mandi License, GSTIN, Sheds, Tariff Rates, and Settlement Accounts'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
            title={tx('Reset to official KVS defaults', 'அதிகாரப்பூர்வ KVS இயல்புநிலைக்கு மீட்டமை')}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{tx('Reset Defaults', 'இயல்புநிலைக்கு மீட்டமை')}</span>
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-emerald-700 hover:bg-emerald-600 text-white shadow-md shadow-emerald-700/25 transition-all cursor-pointer active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>{language === 'ta' ? 'சேமிக்கவும்' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {/* Success Notification Alert Banner */}
      {saveSuccess && (
        <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 animate-in fade-in slide-in-from-top-2 duration-200 shadow-sm">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div>
              <p className="text-xs font-bold">
                {language === 'ta'
                  ? 'மண்டி சுயவிவர அமைப்புகள் வெற்றிகரமாக சேமிக்கப்பட்டன!'
                  : 'Mandi profile & statutory settings successfully saved!'}
              </p>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                {tx('All POS invoices, KVS A5 Sheets, farmer settlements, and header titles are updated immediately across the system.', 'அனைத்து POS பில்கள், KVS A5 தாள்கள், விவசாயி பட்டிகள் மற்றும் தலைப்புகள் உடனடியாக புதுப்பிக்கப்பட்டன.')}
              </p>
            </div>
          </div>
          <button
            onClick={() => setSaveSuccess(false)}
            className="text-xs font-bold text-emerald-700 hover:text-emerald-950 dark:hover:text-white px-2 py-1"
          >
            {tx('Dismiss', 'மூடு')}
          </button>
        </div>
      )}

      {/* 4 Summary Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{tx('APMC Mandi License', 'APMC மண்டி உரிமம்')}</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 font-mono font-black text-sm sm:text-base text-slate-900 dark:text-white truncate">
            {formData.mandiLicenseNo}
          </div>
          <div className="flex items-center gap-1.5 mt-1 text-[11px] text-emerald-700 dark:text-emerald-400 font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            {tx('Verified & Compliant', 'சரிபார்க்கப்பட்டது & இணக்கமானது')}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{tx('Operating Shed', 'இயங்கும் மேடை')}</span>
            <Warehouse className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 font-black text-sm sm:text-base text-slate-900 dark:text-white truncate">
            {formData.activeBranch.split(' ')[0]}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate mt-1">
            {formData.branches.length} {tx('locations configured', 'இடங்கள் அமைக்கப்பட்டுள்ளன')}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{tx('Default Commission', 'இயல்புநிலை கமிஷன்')}</span>
            <Percent className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-2 font-mono font-black text-sm sm:text-base text-amber-600 dark:text-amber-400">
            {formData.defaultCommissionPercent}%
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-1">
            {tx('Standard Mandi Cut', 'நிலையான மண்டி கமிஷன்')}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{tx('Coolie + Rent + Cess', 'கூலி + வாடகை + மகிமை')}</span>
            <Coins className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 font-mono font-black text-sm sm:text-base text-slate-900 dark:text-white">
            ₹{formData.defaultCooliePerUnit + formData.defaultRentPerUnit + formData.defaultMagimaiPerUnit}
            <span className="text-xs font-normal text-slate-400"> / {tx('unit', 'அலகு')}</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-1">
            ₹{formData.defaultCooliePerUnit} {tx('C', 'கூ')} + ₹{formData.defaultRentPerUnit} {tx('R', 'வா')} + ₹{formData.defaultMagimaiPerUnit} {tx('M', 'ம')}
          </div>
        </div>
      </div>

      {/* Profile Section Tabs */}
      <div className="bg-card rounded-2xl border p-1.5 flex items-center gap-1 overflow-x-auto text-xs font-bold shadow-card">
        {[
          { key: 'identity', labelEn: 'Business Identity', labelTa: 'வர்த்தக அடையாளம்' },
          { key: 'licensing', labelEn: 'Licensing & Tax', labelTa: 'உரிமம் & வரி' },
          { key: 'tariff', labelEn: 'Tariff & Deductions', labelTa: 'கமிஷன் & கூலி' },
          { key: 'sheds-bank', labelEn: 'Sheds & Banking', labelTa: 'மேடைகள் & வங்கி' },
          { key: 'invoice', labelEn: 'Invoice & Bill Settings', labelTa: 'பில் & விலைப்பட்டியல் அமைப்பு' },
        ].map(tab => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveProfileTab(tab.key as any)}
            className={`px-4 py-2 rounded-xl whitespace-nowrap transition-all cursor-pointer ${
              activeProfileTab === tab.key
                ? 'bg-primary text-primary-foreground shadow-xs font-bold'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            {tx(tab.labelEn, tab.labelTa)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Form: 8 Columns */}
        <div className={`${activeProfileTab === 'invoice' ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-6`}>
          {/* Card 1: Shop & Firm Identity */}
          {activeProfileTab === 'identity' && (
          <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
                  {language === 'ta' ? 'மண்டி வர்த்தக அடையாள விபரம்' : 'Mandi Business & Firm Identity'}
                </h2>
              </div>
              <span className="text-[11px] text-slate-400 font-mono">{tx('Prints on POS & A5', 'POS & A5 இல் அச்சிடப்படும்')}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Shop Name (English)', 'கடை பெயர் (ஆங்கிலம்)')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.shopName}
                  onChange={e => setFormData({ ...formData, shopName: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-bold bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  placeholder={tx('e.g. KVS TRADERS', 'எ.கா. KVS TRADERS')}
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Shop Name (Tamil)', 'கடை பெயர் (தமிழ்)')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.shopNameTamil}
                  onChange={e => setFormData({ ...formData, shopNameTamil: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-bold font-tamil bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  placeholder={tx('e.g. கே.வி.எஸ் டிரேடர்ஸ்', 'எ.கா. கே.வி.எஸ் டிரேடர்ஸ்')}
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Tagline / Specialization (English)', 'வாசகம் / சிறப்பு (ஆங்கிலம்)')}
                </label>
                <input
                  type="text"
                  value={formData.tagline}
                  onChange={e => setFormData({ ...formData, tagline: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  placeholder="Banana & Banana Leaves Wholesale Commission Mandi"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Tagline (Tamil)', 'வாசகம் (தமிழ்)')}
                </label>
                <input
                  type="text"
                  value={formData.taglineTamil}
                  onChange={e => setFormData({ ...formData, taglineTamil: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-tamil bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  placeholder="வாழைக்காய் & வாழை இலை கமிஷன் மண்டி"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Market Yard Location (English)', 'மார்க்கெட் இடம் (ஆங்கிலம்)')}
                </label>
                <input
                  type="text"
                  value={formData.marketLocation}
                  onChange={e => setFormData({ ...formData, marketLocation: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  placeholder="Nayinarkulam APMC Market Yard, Tirunelveli"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Market Yard Location (Tamil)', 'மார்க்கெட் இடம் (தமிழ்)')}
                </label>
                <input
                  type="text"
                  value={formData.marketLocationTamil}
                  onChange={e => setFormData({ ...formData, marketLocationTamil: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-tamil bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  placeholder="நயினார்குளம் மார்க்கெட், திருநெல்வேலி"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Full Mandi Address (English)', 'மண்டியின் முழு முகவரி (ஆங்கிலம்)')}
                </label>
                <textarea
                  rows={2}
                  value={formData.address}
                  onChange={e => setFormData({ ...formData, address: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  placeholder="Shop No. 12 & 14, Commercial Banana Complex, Nayinarkulam, Tirunelveli - 627006"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Primary Mobile / Phone Numbers', 'முதன்மை கைபேசி / தொலைபேசி எண்கள்')}
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full pl-9 p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    placeholder="94431 23456 / 98421 87654"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Contact / Support Email', 'தொடர்பு மின்னஞ்சல்')}
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                  <input
                    type="email"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full pl-9 p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    placeholder="kvs.traders.mandi@gmail.com"
                  />
                </div>
              </div>
            </div>
          </div>

          )}

          {/* Card 2: Statutory Licensing & Tax Info */}
          {activeProfileTab === 'licensing' && (
          <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
                  {language === 'ta' ? 'அரசு உரிமம் & வரி பதிவு விவரங்கள்' : 'Statutory Licensing & Tax Registrations'}
                </h2>
              </div>
              <span className="text-[10px] font-black uppercase text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-900">
                {tx('Mandatory for Trade', 'வணிகத்திற்கு கட்டாயம்')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('APMC Mandi License Number', 'APMC மண்டி உரிம எண்')}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={formData.mandiLicenseNo}
                    onChange={e => setFormData({ ...formData, mandiLicenseNo: e.target.value })}
                    className="flex-1 p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-mono font-bold bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    placeholder="TNV-MND-BNN-2024-889"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopy(formData.mandiLicenseNo, 'lic')}
                    className="px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                    title={tx('Copy License', 'உரிம எண்ணை நகலெடு')}
                  >
                    {copiedKey === 'lic' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('GSTIN / Goods & Services Tax ID', 'GSTIN / சரக்கு & சேவை வரி எண்')}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={formData.gstin}
                    onChange={e => setFormData({ ...formData, gstin: e.target.value })}
                    className="flex-1 p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-mono font-bold bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    placeholder="33AABCK8899Z1ZX"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopy(formData.gstin, 'gstin')}
                    className="px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                    title={tx('Copy GSTIN', 'GSTIN நகலெடு')}
                  >
                    {copiedKey === 'gstin' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          )}

          {/* Card 3: Mandi Tariff & Standard Commission Charges */}
          {activeProfileTab === 'tariff' && (
          <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Coins className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
                  {language === 'ta' ? 'கமிஷன் & கூலி கட்டண விதிகள்' : 'Mandi Tariff, Commission & Statutory Deductions'}
                </h2>
              </div>
              <span className="text-[11px] text-slate-400 font-mono">{tx('Deducted from Farmer Patti', 'விவசாயி பட்டியில் பிடித்தம்')}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Commission %', 'கமிஷன் %')}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="30"
                    required
                    value={formData.defaultCommissionPercent}
                    onChange={e => setFormData({ ...formData, defaultCommissionPercent: parseFloat(e.target.value) || 0 })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-mono font-bold bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                  <span className="absolute right-3 top-2.5 font-bold text-slate-400">%</span>
                </div>
                <span className="text-[10px] text-slate-400 mt-0.5 block">{tx('Standard 10% cut', 'வழக்கமான 10% கமிஷன்')}</span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Coolie / Unit (₹)', 'கூலி / அலகு (₹)')}
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    required
                    value={formData.defaultCooliePerUnit}
                    onChange={e => setFormData({ ...formData, defaultCooliePerUnit: parseFloat(e.target.value) || 0 })}
                    className="w-full pl-7 p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-mono font-bold bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-0.5 block">{tx('Coolie per bunch/bundle', 'ஒரு தார்/கட்டுக்கு கூலி')}</span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Rent / Unit (₹)', 'வாடகை / அலகு (₹)')}
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    required
                    value={formData.defaultRentPerUnit}
                    onChange={e => setFormData({ ...formData, defaultRentPerUnit: parseFloat(e.target.value) || 0 })}
                    className="w-full pl-7 p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-mono font-bold bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-0.5 block">{tx('Rent per unit', 'ஒரு அலகுக்கு வாடகை')}</span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Magimai / Unit (₹)', 'மகிமை / அலகு (₹)')}
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    required
                    value={formData.defaultMagimaiPerUnit}
                    onChange={e => setFormData({ ...formData, defaultMagimaiPerUnit: parseFloat(e.target.value) || 0 })}
                    className="w-full pl-7 p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-mono font-bold bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-0.5 block">{tx('Magimai charity cess', 'மகிமை தர்ம வரி')}</span>
              </div>
            </div>
          </div>

          )}

          {/* Card 4: Operating Shed Locations */}
          {activeProfileTab === 'sheds-bank' && (
          <>
          <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Warehouse className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
                  {language === 'ta' ? 'மண்டி ஏல மேடைகள் & கிடங்குகள்' : 'Operating Mandi Sheds & Yard Branches'}
                </h2>
              </div>
              <span className="text-[11px] text-slate-400 font-mono">{tx('Multi-Branch Support', 'பல கிளை ஆதரவு')}</span>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                {tx('Active Shed for Current Session:', 'தற்போதைய அமர்வுக்கான மேடை:')}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {formData.branches.map(branch => {
                  const isCurActive = formData.activeBranch === branch;
                  return (
                    <div
                      key={branch}
                      className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                        isCurActive
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-bold shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setFormData({ ...formData, activeBranch: branch });
                          setActiveBranch(branch);
                        }}
                        className="flex items-center gap-2 text-left cursor-pointer flex-1"
                      >
                        <Warehouse className={`w-4 h-4 ${isCurActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                        <span className="text-xs truncate">{branch}</span>
                      </button>

                      {formData.branches.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveBranch(branch)}
                          className="p-1 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors ml-1 cursor-pointer"
                          title={tx('Remove Shed', 'மேடையை நீக்கு')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Add New Shed Form */}
              <form onSubmit={handleAddBranch} className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={newBranchInput}
                  onChange={e => setNewBranchInput(e.target.value)}
                  placeholder={tx('e.g. South Yard Shed 4 (Express Gate)', 'எ.கா. தெற்கு யார்டு மேடை 4 (எக்ஸ்பிரஸ் கேட்)')}
                  className="flex-1 p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
                <button
                  type="submit"
                  className="flex items-center gap-1 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{tx('Add Shed', 'மேடை சேர்')}</span>
                </button>
              </form>
            </div>
          </div>

          {/* Card 5: Bank & Digital Settlement Accounts */}
          <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
                  {language === 'ta' ? 'மண்டி வங்கி கணக்கு & UPI விபரங்கள்' : 'Mandi Bank Accounts & Digital Settlement'}
                </h2>
              </div>
              <span className="text-[11px] text-slate-400 font-mono">RTGS / NEFT / UPI</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Settlement Bank & Branch', 'பட்டுவாடா வங்கி & கிளை')}
                </label>
                <input
                  type="text"
                  value={bankName}
                  onChange={e => setBankName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  placeholder="HDFC Bank - Tirunelveli Junction"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Current Account Number', 'நடப்புக் கணக்கு எண்')}
                </label>
                <input
                  type="text"
                  value={accountNo}
                  onChange={e => setAccountNo(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-mono font-bold bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  placeholder="50200088991122"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('IFSC Code', 'IFSC குறியீடு')}
                </label>
                <input
                  type="text"
                  value={ifscCode}
                  onChange={e => setIfscCode(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-mono font-bold uppercase bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  placeholder="HDFC0001234"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {tx('Mandi Official UPI VPA', 'மண்டி அதிகாரப்பூர்வ UPI முகவரி')}
                </label>
                <div className="relative">
                  <QrCode className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={upiId}
                    onChange={e => setUpiId(e.target.value)}
                    className="w-full pl-9 p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    placeholder="kvstraders@hdfcbank"
                  />
                </div>
              </div>
            </div>
          </div>
          </>
          )}

          {/* Card: Invoice & Bill design – "All bills" or one bill at a time */}
          {activeProfileTab === 'invoice' && (
          <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                <div>
                  <h2 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
                    {tx('Invoice & Bill Print Settings', 'பில் & விலைப்பட்டியல் அச்சு அமைப்புகள்')}
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    {tx('Design all bills together, or pick one bill to give it its own look.', 'அனைத்து பில்களையும் ஒன்றாக அல்லது ஒவ்வொரு பில்லையும் தனியாக வடிவமைக்கவும்.')}
                  </p>
                </div>
              </div>
              {isDirty ? (
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="px-3 py-1.5 rounded-xl text-[11px] font-black bg-emerald-700 hover:bg-emerald-600 text-white flex items-center gap-1 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {tx('Save & apply', 'சேமித்து பயன்படுத்து')}
                </button>
              ) : (
                <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  {tx('Saved & applied', 'சேமிக்கப்பட்டது')}
                </span>
              )}
            </div>

            {/* Bill design selector */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs">
              <div className="sm:col-span-7">
                <label htmlFor="bill-design-select" className="block font-black text-slate-800 dark:text-slate-200 mb-1">
                  {tx('Bill to design', 'வடிவமைக்கும் பில்')}
                </label>
                <select
                  id="bill-design-select"
                  value={designTarget}
                  onChange={e => setDesignTarget(e.target.value as DesignTarget)}
                  className={`${inputCls} font-bold cursor-pointer`}
                >
                  <option value="common">{tx('All bills (common design)', 'அனைத்து பில்கள் (பொது வடிவம்)')}</option>
                  {BILL_DESIGNS.map(d => (
                    <option key={d.key} value={d.key}>
                      {tx(d.labelEn, d.labelTa)}
                      {billCustomCount(d.key) ? tx(` • ${billCustomCount(d.key)} custom`, ` • ${billCustomCount(d.key)} தனிப்பயன்`) : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-5 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                {bill
                  ? (() => {
                      const d = BILL_DESIGNS.find(x => x.key === bill)!;
                      return tx(`${d.hintEn}. Unchanged fields come from "All bills".`, `${d.hintTa}. மாற்றாத புலங்கள் "அனைத்து பில்கள்" இலிருந்து வரும்.`);
                    })()
                  : tx('Shared by every bill. Unchanged fields follow Business Identity.', 'அனைத்து பில்களுக்கும் பொது. மாற்றாத புலங்கள் வர்த்தக அடையாளத்தைப் பின்பற்றும்.')}
              </div>
              {customCount > 0 && (
                <div className="sm:col-span-12">
                  <button
                    type="button"
                    onClick={resetLayer}
                    className="px-3 py-1.5 rounded-lg text-[11px] font-bold border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {bill
                      ? tx(`Reset this bill to All bills (${customCount} custom)`, `இந்த பில்லை பொது வடிவத்திற்கு மீட்டமை (${customCount})`)
                      : tx(`Reset ${customCount} custom field(s) to Business Identity`, `${customCount} தனிப்பயன் புலங்களை மீட்டமை`)}
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {(showsField('logoText') || showsField('city') || showsField('title') || showsField('titleTamil') || showsField('description') || showsField('descriptionTamil') || showsField('address') || showsField('addressTamil')) && (<div className="sm:col-span-2 pt-2 text-[11px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">{tx("Header / Title", "தலைப்பு")}</div>)}
                {showsField('logoText') && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="font-bold text-slate-700 dark:text-slate-300">{tx("Logo Badge Text (A5 box)", "லோகோ எழுத்து (A5 பெட்டி)")}</label>
                    {linkBadge('logoText')}
                  </div>
                  <input
                    type="text"
                    value={inv.logoText}
                    onChange={e => setInv('logoText', e.target.value)}
                    className={`${inputCls} font-black tracking-widest uppercase`}
                    placeholder={inherited.logoText || "KVS"}
                  />
                </div>
                )}
                {showsField('city') && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="font-bold text-slate-700 dark:text-slate-300">{tx("Town / City (report header)", "ஊர் (அறிக்கை தலைப்பு)")}</label>
                    {linkBadge('city')}
                  </div>
                  <input
                    type="text"
                    value={inv.city}
                    onChange={e => setInv('city', e.target.value)}
                    className={`${inputCls}`}
                    placeholder={inherited.city || "Tirunelveli"}
                  />
                </div>
                )}
                {showsField('title') && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="font-bold text-slate-700 dark:text-slate-300">{tx("Bill Title (English)", "பில் தலைப்பு (ஆங்கிலம்)")}</label>
                    {linkBadge('title')}
                  </div>
                  <input
                    type="text"
                    value={inv.title}
                    onChange={e => setInv('title', e.target.value)}
                    className={`${inputCls} font-bold`}
                    placeholder={inherited.title || "KVS TRADERS"}
                  />
                </div>
                )}
                {showsField('titleTamil') && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="font-bold text-slate-700 dark:text-slate-300">{tx("Bill Title (Tamil)", "பில் தலைப்பு (தமிழ்)")}</label>
                    {linkBadge('titleTamil')}
                  </div>
                  <input
                    type="text"
                    value={inv.titleTamil}
                    onChange={e => setInv('titleTamil', e.target.value)}
                    className={`${inputCls} font-bold font-tamil`}
                    placeholder={inherited.titleTamil || ""}
                  />
                </div>
                )}
                {showsField('description') && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="font-bold text-slate-700 dark:text-slate-300">{tx("Description (English)", "விவரம் (ஆங்கிலம்)")}</label>
                    {linkBadge('description')}
                  </div>
                  <input
                    type="text"
                    value={inv.description}
                    onChange={e => setInv('description', e.target.value)}
                    className={`${inputCls}`}
                    placeholder={inherited.description || ""}
                  />
                </div>
                )}
                {showsField('descriptionTamil') && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="font-bold text-slate-700 dark:text-slate-300">{tx("Description (Tamil)", "விவரம் (தமிழ்)")}</label>
                    {linkBadge('descriptionTamil')}
                  </div>
                  <input
                    type="text"
                    value={inv.descriptionTamil}
                    onChange={e => setInv('descriptionTamil', e.target.value)}
                    className={`${inputCls} font-tamil`}
                    placeholder={inherited.descriptionTamil || ""}
                  />
                </div>
                )}
                {showsField('address') && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="font-bold text-slate-700 dark:text-slate-300">{tx("Address Line (English)", "முகவரி (ஆங்கிலம்)")}</label>
                    {linkBadge('address')}
                  </div>
                  <input
                    type="text"
                    value={inv.address}
                    onChange={e => setInv('address', e.target.value)}
                    className={`${inputCls}`}
                    placeholder={inherited.address || ""}
                  />
                </div>
                )}
                {showsField('addressTamil') && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="font-bold text-slate-700 dark:text-slate-300">{tx("Address Line (Tamil)", "முகவரி (தமிழ்)")}</label>
                    {linkBadge('addressTamil')}
                  </div>
                  <input
                    type="text"
                    value={inv.addressTamil}
                    onChange={e => setInv('addressTamil', e.target.value)}
                    className={`${inputCls} font-tamil`}
                    placeholder={inherited.addressTamil || ""}
                  />
                </div>
                )}
              {(showsField('phone') || showsField('altPhone') || showsField('email') || showsField('gstin') || showsField('licenseNo')) && (<div className="sm:col-span-2 pt-2 text-[11px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">{tx("Contact & Statutory", "தொடர்பு & சட்ட விவரம்")}</div>)}
                {showsField('phone') && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="font-bold text-slate-700 dark:text-slate-300">{tx("Phone Number", "தொலைபேசி எண்")}</label>
                    {linkBadge('phone')}
                  </div>
                  <input
                    type="text"
                    value={inv.phone}
                    onChange={e => setInv('phone', e.target.value)}
                    className={`${inputCls} font-mono`}
                    placeholder={inherited.phone || ""}
                  />
                </div>
                )}
                {showsField('altPhone') && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="font-bold text-slate-700 dark:text-slate-300">{tx("Alternate Phone", "மாற்று எண்")}</label>
                    {linkBadge('altPhone')}
                  </div>
                  <input
                    type="text"
                    value={inv.altPhone}
                    onChange={e => setInv('altPhone', e.target.value)}
                    className={`${inputCls} font-mono`}
                    placeholder={inherited.altPhone || ""}
                  />
                </div>
                )}
                {showsField('email') && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="font-bold text-slate-700 dark:text-slate-300">{tx("Email", "மின்னஞ்சல்")}</label>
                    {linkBadge('email')}
                  </div>
                  <input
                    type="text"
                    value={inv.email}
                    onChange={e => setInv('email', e.target.value)}
                    className={`${inputCls}`}
                    placeholder={inherited.email || ""}
                  />
                </div>
                )}
                {showsField('gstin') && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="font-bold text-slate-700 dark:text-slate-300">{tx("GSTIN", "ஜிஎஸ்டி எண்")}</label>
                    {linkBadge('gstin')}
                  </div>
                  <input
                    type="text"
                    value={inv.gstin}
                    onChange={e => setInv('gstin', e.target.value)}
                    className={`${inputCls} font-mono uppercase`}
                    placeholder={inherited.gstin || ""}
                  />
                </div>
                )}
                {showsField('licenseNo') && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="font-bold text-slate-700 dark:text-slate-300">{tx("Mandi License No.", "மண்டி உரிம எண்")}</label>
                    {linkBadge('licenseNo')}
                  </div>
                  <input
                    type="text"
                    value={inv.licenseNo}
                    onChange={e => setInv('licenseNo', e.target.value)}
                    className={`${inputCls} font-mono`}
                    placeholder={inherited.licenseNo || ""}
                  />
                </div>
                )}
              {(showsField('altPhone') || showsField('email') || showsField('gstin') || showsField('licenseNo')) && (
                <div className="sm:col-span-2 grid grid-cols-2 md:grid-cols-4 gap-2">
                  <label className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                    <span className="flex items-center gap-2">
                      <input type="checkbox" checked={inv.showAltPhone} onChange={e => setInv('showAltPhone', e.target.checked)} className="w-4 h-4 accent-emerald-600" />
                      <span className="font-bold text-slate-700 dark:text-slate-300">{tx("Show Alt. Phone", "மாற்று எண் காட்டு")}</span>
                    </span>
                    {bill && !isLinked('showAltPhone') && (
                      <button type="button" onClick={e => { e.preventDefault(); relinkInv('showAltPhone'); }} className="text-[10px] font-bold text-amber-700 hover:underline cursor-pointer">
                        {tx('Reset', 'மீட்டமை')}
                      </button>
                    )}
                  </label>
                  <label className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                    <span className="flex items-center gap-2">
                      <input type="checkbox" checked={inv.showEmail} onChange={e => setInv('showEmail', e.target.checked)} className="w-4 h-4 accent-emerald-600" />
                      <span className="font-bold text-slate-700 dark:text-slate-300">{tx("Show Email", "மின்னஞ்சல் காட்டு")}</span>
                    </span>
                    {bill && !isLinked('showEmail') && (
                      <button type="button" onClick={e => { e.preventDefault(); relinkInv('showEmail'); }} className="text-[10px] font-bold text-amber-700 hover:underline cursor-pointer">
                        {tx('Reset', 'மீட்டமை')}
                      </button>
                    )}
                  </label>
                  <label className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                    <span className="flex items-center gap-2">
                      <input type="checkbox" checked={inv.showGstin} onChange={e => setInv('showGstin', e.target.checked)} className="w-4 h-4 accent-emerald-600" />
                      <span className="font-bold text-slate-700 dark:text-slate-300">{tx("Show GSTIN", "GSTIN காட்டு")}</span>
                    </span>
                    {bill && !isLinked('showGstin') && (
                      <button type="button" onClick={e => { e.preventDefault(); relinkInv('showGstin'); }} className="text-[10px] font-bold text-amber-700 hover:underline cursor-pointer">
                        {tx('Reset', 'மீட்டமை')}
                      </button>
                    )}
                  </label>
                  <label className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                    <span className="flex items-center gap-2">
                      <input type="checkbox" checked={inv.showLicense} onChange={e => setInv('showLicense', e.target.checked)} className="w-4 h-4 accent-emerald-600" />
                      <span className="font-bold text-slate-700 dark:text-slate-300">{tx("Show License", "உரிமம் காட்டு")}</span>
                    </span>
                    {bill && !isLinked('showLicense') && (
                      <button type="button" onClick={e => { e.preventDefault(); relinkInv('showLicense'); }} className="text-[10px] font-bold text-amber-700 hover:underline cursor-pointer">
                        {tx('Reset', 'மீட்டமை')}
                      </button>
                    )}
                  </label>
                </div>
              )}
              {((showsField('heading') || showsField('footerNote') || showsField('footerNoteTamil')) || !bill || BILL_HAS_SIGNATURES[bill]) && (<div className="sm:col-span-2 pt-2 text-[11px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">{tx("Bill Heading & Footer", "பில் தலைப்பு வரி & அடிக்குறிப்பு")}</div>)}
              {!bill && (
                <p className="sm:col-span-2 -mt-2 text-[11px] text-slate-400">
                  {tx('Bill headings (e.g. "** POS SALE SLIP **") are set per bill – choose a bill in the dropdown above.', 'பில் தலைப்பு வரிகள் ஒவ்வொரு பில்லுக்கும் தனி – மேலே உள்ள பட்டியலில் பில்லைத் தேர்வு செய்யவும்.')}
                </p>
              )}
              {bill && showsField('heading') && (
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="font-bold text-slate-700 dark:text-slate-300">{tx('Bill Heading', 'பில் தலைப்பு வரி')}</label>
                    {linkBadge('heading')}
                  </div>
                  <input
                    type="text"
                    value={inv.heading}
                    onChange={e => setInv('heading', e.target.value)}
                    className={inputCls}
                    placeholder={inherited.heading || tx('No heading', 'தலைப்பு இல்லை')}
                  />
                </div>
              )}
                {showsField('footerNote') && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="font-bold text-slate-700 dark:text-slate-300">{tx("Footer Note (English)", "அடிக்குறிப்பு (ஆங்கிலம்)")}</label>
                    {linkBadge('footerNote')}
                  </div>
                  <input
                    type="text"
                    value={inv.footerNote}
                    onChange={e => setInv('footerNote', e.target.value)}
                    className={`${inputCls}`}
                    placeholder={inherited.footerNote || ""}
                  />
                </div>
                )}
                {showsField('footerNoteTamil') && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="font-bold text-slate-700 dark:text-slate-300">{tx("Footer Note (Tamil)", "அடிக்குறிப்பு (தமிழ்)")}</label>
                    {linkBadge('footerNoteTamil')}
                  </div>
                  <input
                    type="text"
                    value={inv.footerNoteTamil}
                    onChange={e => setInv('footerNoteTamil', e.target.value)}
                    className={`${inputCls} font-tamil`}
                    placeholder={inherited.footerNoteTamil || ""}
                  />
                </div>
                )}
              {(!bill || BILL_HAS_SIGNATURES[bill]) && (
                <div className="sm:col-span-2">
                  <label className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                    <span className="flex items-center gap-2">
                      <input type="checkbox" checked={inv.showSignatures} onChange={e => setInv('showSignatures', e.target.checked)} className="w-4 h-4 accent-emerald-600" />
                      <span className="font-bold text-slate-700 dark:text-slate-300">{tx("Show signature lines", "கையொப்ப வரிகளைக் காட்டு")}</span>
                    </span>
                    {bill && !isLinked('showSignatures') && (
                      <button type="button" onClick={e => { e.preventDefault(); relinkInv('showSignatures'); }} className="text-[10px] font-bold text-amber-700 hover:underline cursor-pointer">
                        {tx('Reset', 'மீட்டமை')}
                      </button>
                    )}
                  </label>
                </div>
              )}
              <p className="sm:col-span-2 text-[11px] text-slate-400">
                {bill
                  ? tx('Green fields come from "All bills". Typing a value makes it apply to this bill only. Leave a field empty to hide that line.', 'பச்சை புலங்கள் "அனைத்து பில்கள்" இலிருந்து வருகின்றன. மதிப்பை உள்ளிட்டால் இந்த பில்லுக்கு மட்டும். வரியை மறைக்க காலியாக விடவும்.')
                  : tx('"Linked" fields follow Business Identity automatically. Typing a different value makes it Custom. Leave a field empty to hide that line.', '"இணைப்பு" புலங்கள் வர்த்தக அடையாளத்தை தானாகப் பின்பற்றும். வேறு மதிப்பை உள்ளிட்டால் தனிப்பயன் ஆகும். வரியை மறைக்க காலியாக விடவும்.')}
              </p>
            </div>
          </div>
          )}
        </div>

        {/* Right Sidebar: live bill preview (Invoice & Bill Settings tab only) */}
        {activeProfileTab === 'invoice' && (
        <div className="lg:col-span-4 space-y-6">
          {activeProfileTab === 'invoice' && (() => {
            const shown: BillDesignKey[] = bill ? [bill] : ['a5', 'pos', 'a4'];
            const renderMini = (key: BillDesignKey) => {
              const p = getInvoiceSettings(formData, key);
              switch (key) {
                // A5 and POS use the real KVS bill layout, so the preview is exact.
                case 'a5':
                case 'pos':
                  return (
                    <div className={`bg-white border border-slate-300 mx-auto ${key === 'pos' ? 'max-w-[260px] p-3' : 'p-4'}`}>
                      <KvsBillBody lines={[previewTxn]} inv={p} size={key === 'pos' ? 'pos' : 'a5'} />
                    </div>
                  );
                case 'a4': return (<div className="bg-white text-slate-900 border border-slate-300 p-3 font-sans flex justify-between gap-2 border-b-2 border-b-emerald-800">
                  <div className="min-w-0">
                    <div className="font-black text-emerald-800 uppercase text-sm truncate">{p.title}</div>
                    {p.description && <div className="text-[9px] text-slate-600">{p.description}</div>}
                    <div className="text-[9px] text-slate-500">{[p.address, invoicePhones(p) ? `Ph: ${invoicePhones(p)}` : ''].filter(Boolean).join(' • ')}</div>
                    {(invoiceStatutoryLine(p) || (p.showEmail && p.email)) && (
                      <div className="text-[9px] text-slate-500">{[invoiceStatutoryLine(p), p.showEmail ? p.email : ''].filter(Boolean).join(' • ')}</div>
                    )}
                  </div>
                  {p.heading && <span className="self-start shrink-0 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[9px] uppercase">{p.heading}</span>}
                </div>);
                case 'report': return (<div className="bg-white text-black border border-black p-3 font-sans flex items-center justify-between gap-2">
                  <div className="text-[9px] font-bold uppercase tracking-wider">{p.city}</div>
                  <div className="text-sm font-bold text-center">{p.title}</div>
                  <div className="text-[9px] font-bold uppercase text-right">{tx('SELLER REPORT', 'விவசாயி அறிக்கை')}</div>
                </div>);
                default: return (<div className="bg-white text-slate-900 border border-slate-300 p-3 font-mono text-center space-y-0.5">
                  <div className="font-extrabold text-sm uppercase tracking-wider">{p.title}</div>
                  {p.titleTamil && <div className="text-[10px] font-tamil font-semibold text-slate-700">{p.titleTamil}</div>}
                  {p.address && <div className="text-[9px] text-slate-600">{p.address}</div>}
                  {[invoicePhones(p) ? `Phone: ${invoicePhones(p)}` : '', invoiceStatutoryLine(p), p.showEmail ? p.email : ''].filter(Boolean).length > 0 && (
                    <div className="text-[9px] text-slate-600">{[invoicePhones(p) ? `Phone: ${invoicePhones(p)}` : '', invoiceStatutoryLine(p), p.showEmail ? p.email : ''].filter(Boolean).join(' • ')}</div>
                  )}
                  {p.heading && <div className="inline-block bg-slate-100 px-2 text-[9px] font-bold tracking-widest">{p.heading}</div>}
                  <div className="text-[9px] text-slate-400 py-1">· · · {tx('details', 'விவரங்கள்')} · · ·</div>
                  {p.showSignatures && <div className="flex justify-between text-[8px] font-sans"><span>{tx('Sign', 'கையொப்பம்')}</span><span>For {p.title}</span></div>}
                  {(p.footerNote || p.footerNoteTamil) && (
                    <div className="text-[8px] text-slate-500">{p.footerNote}{p.footerNote && p.footerNoteTamil ? ' / ' : ''}<span className="font-tamil">{p.footerNoteTamil}</span></div>
                  )}
                </div>);
              }
            };
            return (
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-black text-slate-900 dark:text-white">{tx('Live Bill Preview', 'பில் நேரடி முன்னோட்டம்')}</div>
                {isDirty && (
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400 px-1.5 py-0.5 rounded-md">
                    {tx('Unsaved', 'சேமிக்கப்படவில்லை')}
                  </span>
                )}
              </div>
              {!bill && (
                <p className="text-[10px] text-slate-400 -mt-2">
                  {tx('Showing the main bills. Pick a bill in the dropdown to preview others.', 'முக்கிய பில்கள் காட்டப்படுகின்றன. மற்றவற்றைப் பார்க்க பட்டியலில் தேர்வு செய்யவும்.')}
                </p>
              )}
              {shown.map(key => {
                const meta = BILL_DESIGNS.find(d => d.key === key)!;
                return (
                  <div key={key}>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-bold uppercase text-slate-400">{tx(meta.labelEn, meta.labelTa)}</span>
                      {canOpenFull(key) && (
                        <button
                          type="button"
                          onClick={() => setPreviewFormat(key)}
                          className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                        >
                          {tx('Open full bill', 'முழு பில் திற')}
                        </button>
                      )}
                    </div>
                    {renderMini(key)}
                  </div>
                );
              })}
              <p className="text-[10px] text-slate-400">
                {transactions.length
                  ? tx(`Full bills use your latest records (bill #${previewTxn.billNumber}) with the settings above, before saving.`, `முழு பில்கள் சமீபத்திய பதிவுகளை (பில் #${previewTxn.billNumber}) மேலே உள்ள அமைப்புகளுடன் காட்டும்.`)
                  : tx('Full bills use a sample bill (no auction bills yet).', 'மாதிரி பில் (இன்னும் ஏல பில்கள் இல்லை).')}
              </p>
            </div>
            );
          })()}
        </div>
        )}
      </div>

      {/* Full bill preview using the real receipt layouts with the current (unsaved) settings */}
      {(previewFormat === 'a5' || previewFormat === 'pos') && (previewFormat === 'a5' ? (
        <KvsA5Receipt transaction={previewTxn} profile={formData} onClose={() => setPreviewFormat(null)} onSwitchFormat={fmt => setPreviewFormat(fmt)} />
      ) : (
        <PosThermalReceipt transaction={previewTxn} profile={formData} onClose={() => setPreviewFormat(null)} onSwitchFormat={fmt => setPreviewFormat(fmt)} />
      ))}
      {previewFormat === 'patti' && previewSeller && (
        <FarmerPattiSlip
          seller={previewSeller}
          transactions={transactions.filter(t => t.sellerId === previewSeller.id).slice(0, 5)}
          profile={formData}
          advanceRecovery={0}
          onClose={() => setPreviewFormat(null)}
        />
      )}
      {previewFormat === 'advance' && previewAdvance && (
        <AdvanceReceipt
          advance={previewAdvance}
          employee={employees.find(e => e.id === previewAdvance.employeeId)}
          profile={formData}
          onClose={() => setPreviewFormat(null)}
        />
      )}
      {previewFormat === 'salary' && previewPayroll && (
        <SalarySlipReceipt
          payroll={previewPayroll}
          employee={employees.find(e => e.id === previewPayroll.employeeId)}
          profile={formData}
          onClose={() => setPreviewFormat(null)}
        />
      )}
    </div>
  );
};
