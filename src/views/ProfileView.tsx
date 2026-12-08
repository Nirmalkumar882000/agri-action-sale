import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { MandiProfile, InvoiceSettings } from '../types';
import { getInvoiceSettings, invoicePhones, invoiceStatutoryLine } from '../utils/invoiceSettings';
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
  ExternalLink,
  Calculator,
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
  const { profile, updateProfile, activeBranch, setActiveBranch, language, t, tx, addNotification } = useApp();

  const [formData, setFormData] = useState<MandiProfile>({ ...profile, invoice: getInvoiceSettings(profile) });
  const [newBranchInput, setNewBranchInput] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [activeProfileTab, setActiveProfileTab] = useState<'identity' | 'licensing' | 'tariff' | 'sheds-bank' | 'invoice'>('identity');

  // Invoice & Bill print settings (always fully resolved, falls back to business identity)
  const inv = getInvoiceSettings(formData);
  const setInv = <K extends keyof InvoiceSettings>(key: K, value: InvoiceSettings[K]) =>
    setFormData(prev => ({ ...prev, invoice: { ...getInvoiceSettings(prev), [key]: value } }));
  const copyIdentityToInvoice = () =>
    setFormData(prev => ({
      ...prev,
      invoice: getInvoiceSettings({ ...prev, invoice: { showAltPhone: inv.showAltPhone, showEmail: inv.showEmail, showGstin: inv.showGstin, showLicense: inv.showLicense, showSignatures: inv.showSignatures } }),
    }));
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Bank & UPI Settlement settings (stored in Mandi profile or local extension)
  const [bankName, setBankName] = useState('HDFC Bank - Tirunelveli Junction');
  const [accountNo, setAccountNo] = useState('50200088991122');
  const [ifscCode, setIfscCode] = useState('HDFC0001234');
  const [upiId, setUpiId] = useState('kvstraders@hdfcbank');

  // Interactive Live Calculation Test
  const [testQuantity, setTestQuantity] = useState<number>(200);
  const [testRate, setTestRate] = useState<number>(320);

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
    updateProfile(formData);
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

  const inputCls =
    'w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden';

  // Tariff calculation preview
  const testGross = testQuantity * testRate;
  const testCommission = (testGross * (formData.defaultCommissionPercent || 0)) / 100;
  const testCoolie = testQuantity * (formData.defaultCooliePerUnit || 0);
  const testRent = testQuantity * (formData.defaultRentPerUnit || 0);
  const testMagimai = testQuantity * (formData.defaultMagimaiPerUnit || 0);
  const testTotalDeductions = testCommission + testCoolie + testRent + testMagimai;
  const testNetFarmerPayout = testGross - testTotalDeductions;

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
        <div className="lg:col-span-8 space-y-6">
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

          {/* Card: Invoice & Bill print settings (used by POS, A5, A4, Patti, vouchers, reports) */}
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
                    {tx('Shown on POS slips, A5 sheets, A4 invoices, farmer patti, vouchers and report PDFs.', 'POS சீட்டு, A5 தாள், A4 விலைப்பட்டியல், விவசாயி பட்டி, ரசீதுகள் மற்றும் அறிக்கைகளில் காட்டப்படும்.')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={copyIdentityToInvoice}
                className="px-3 py-1.5 rounded-xl text-[11px] font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {tx('Copy from Business Identity', 'வர்த்தக அடையாளத்திலிருந்து நகலெடு')}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="sm:col-span-2 pt-2 text-[11px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">{tx('Header / Title', 'தலைப்பு')}</div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{tx('Logo Badge Text (A5 box)', 'லோகோ எழுத்து (A5 பெட்டி)')}</label>
                  <input
                    type="text"
                    value={inv.logoText}
                    onChange={e => setInv('logoText', e.target.value)}
                    className={`${inputCls} font-black tracking-widest uppercase`}
                    placeholder="KVS"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{tx('Town / City (report header)', 'ஊர் (அறிக்கை தலைப்பு)')}</label>
                  <input
                    type="text"
                    value={inv.city}
                    onChange={e => setInv('city', e.target.value)}
                    className={`${inputCls}`}
                    placeholder="Tirunelveli"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{tx('Bill Title (English)', 'பில் தலைப்பு (ஆங்கிலம்)')}</label>
                  <input
                    type="text"
                    value={inv.title}
                    onChange={e => setInv('title', e.target.value)}
                    className={`${inputCls} font-bold`}
                    placeholder="KVS TRADERS"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{tx('Bill Title (Tamil)', 'பில் தலைப்பு (தமிழ்)')}</label>
                  <input
                    type="text"
                    value={inv.titleTamil}
                    onChange={e => setInv('titleTamil', e.target.value)}
                    className={`${inputCls} font-bold font-tamil`}
                    placeholder="கேவிஎஸ் டிரேடர்ஸ்"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{tx('Description (English)', 'விவரம் (ஆங்கிலம்)')}</label>
                  <input
                    type="text"
                    value={inv.description}
                    onChange={e => setInv('description', e.target.value)}
                    className={`${inputCls}`}
                    placeholder="Banana & Leaf Commission Trade"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{tx('Description (Tamil)', 'விவரம் (தமிழ்)')}</label>
                  <input
                    type="text"
                    value={inv.descriptionTamil}
                    onChange={e => setInv('descriptionTamil', e.target.value)}
                    className={`${inputCls} font-tamil`}
                    placeholder="வாழைக்காய், இலை கமிஷன் வியாபாரம்"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{tx('Address Line (English)', 'முகவரி (ஆங்கிலம்)')}</label>
                  <input
                    type="text"
                    value={inv.address}
                    onChange={e => setInv('address', e.target.value)}
                    className={`${inputCls}`}
                    placeholder="Nayinarkulam Market, Tirunelveli"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{tx('Address Line (Tamil)', 'முகவரி (தமிழ்)')}</label>
                  <input
                    type="text"
                    value={inv.addressTamil}
                    onChange={e => setInv('addressTamil', e.target.value)}
                    className={`${inputCls} font-tamil`}
                    placeholder="நயினார்குளம் மார்க்கெட், திருநெல்வேலி"
                  />
                </div>
              <div className="sm:col-span-2 pt-2 text-[11px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">{tx('Contact & Statutory', 'தொடர்பு & சட்ட விவரம்')}</div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{tx('Phone Number', 'தொலைபேசி எண்')}</label>
                  <input
                    type="text"
                    value={inv.phone}
                    onChange={e => setInv('phone', e.target.value)}
                    className={`${inputCls} font-mono`}
                    placeholder="0462-2332710"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{tx('Alternate Phone', 'மாற்று எண்')}</label>
                  <input
                    type="text"
                    value={inv.altPhone}
                    onChange={e => setInv('altPhone', e.target.value)}
                    className={`${inputCls} font-mono`}
                    placeholder="94431 82910"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{tx('Email', 'மின்னஞ்சல்')}</label>
                  <input
                    type="text"
                    value={inv.email}
                    onChange={e => setInv('email', e.target.value)}
                    className={`${inputCls}`}
                    placeholder="kvs@example.com"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{tx('GSTIN', 'ஜிஎஸ்டி எண்')}</label>
                  <input
                    type="text"
                    value={inv.gstin}
                    onChange={e => setInv('gstin', e.target.value)}
                    className={`${inputCls} font-mono uppercase`}
                    placeholder="33AAACK8921K1ZM"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{tx('Mandi License No.', 'மண்டி உரிம எண்')}</label>
                  <input
                    type="text"
                    value={inv.licenseNo}
                    onChange={e => setInv('licenseNo', e.target.value)}
                    className={`${inputCls} font-mono`}
                    placeholder="TNV-MND-BNN-2024-54"
                  />
                </div>
              <div className="sm:col-span-2 grid grid-cols-2 md:grid-cols-4 gap-2">
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                  <input type="checkbox" checked={inv.showAltPhone} onChange={e => setInv('showAltPhone', e.target.checked)} className="w-4 h-4 accent-emerald-600" />
                  <span className="font-bold text-slate-700 dark:text-slate-300">{tx('Show Alt. Phone', 'மாற்று எண் காட்டு')}</span>
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                  <input type="checkbox" checked={inv.showEmail} onChange={e => setInv('showEmail', e.target.checked)} className="w-4 h-4 accent-emerald-600" />
                  <span className="font-bold text-slate-700 dark:text-slate-300">{tx('Show Email', 'மின்னஞ்சல் காட்டு')}</span>
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                  <input type="checkbox" checked={inv.showGstin} onChange={e => setInv('showGstin', e.target.checked)} className="w-4 h-4 accent-emerald-600" />
                  <span className="font-bold text-slate-700 dark:text-slate-300">{tx('Show GSTIN', 'GSTIN காட்டு')}</span>
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                  <input type="checkbox" checked={inv.showLicense} onChange={e => setInv('showLicense', e.target.checked)} className="w-4 h-4 accent-emerald-600" />
                  <span className="font-bold text-slate-700 dark:text-slate-300">{tx('Show License', 'உரிமம் காட்டு')}</span>
                </label>
              </div>
              <div className="sm:col-span-2 pt-2 text-[11px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">{tx('Bill Text & Footer', 'பில் வாசகம் & அடிக்குறிப்பு')}</div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{tx('POS Slip Heading', 'POS சீட்டு தலைப்பு')}</label>
                  <input
                    type="text"
                    value={inv.posSlipHeading}
                    onChange={e => setInv('posSlipHeading', e.target.value)}
                    className={`${inputCls}`}
                    placeholder="** POS SALE SLIP / மண்டி சீட்டு **"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{tx('A4 Invoice Heading', 'A4 விலைப்பட்டியல் தலைப்பு')}</label>
                  <input
                    type="text"
                    value={inv.a4InvoiceHeading}
                    onChange={e => setInv('a4InvoiceHeading', e.target.value)}
                    className={`${inputCls}`}
                    placeholder="Tax Invoice / Chit"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{tx('Footer Note (English)', 'அடிக்குறிப்பு (ஆங்கிலம்)')}</label>
                  <input
                    type="text"
                    value={inv.footerNote}
                    onChange={e => setInv('footerNote', e.target.value)}
                    className={`${inputCls}`}
                    placeholder="Thank You! Visit Again."
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{tx('Footer Note (Tamil)', 'அடிக்குறிப்பு (தமிழ்)')}</label>
                  <input
                    type="text"
                    value={inv.footerNoteTamil}
                    onChange={e => setInv('footerNoteTamil', e.target.value)}
                    className={`${inputCls} font-tamil`}
                    placeholder="நன்றி! மீண்டும் வருக."
                  />
                </div>
              <div className="sm:col-span-2">
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                  <input type="checkbox" checked={inv.showSignatures} onChange={e => setInv('showSignatures', e.target.checked)} className="w-4 h-4 accent-emerald-600" />
                  <span className="font-bold text-slate-700 dark:text-slate-300">{tx('Show signature lines (Buyer Sign / For firm) on sale bills', 'விற்பனை பில்களில் கையொப்ப வரிகளைக் காட்டு')}</span>
                </label>
              </div>
              <p className="sm:col-span-2 text-[11px] text-slate-400">
                {tx('Leave a field empty to hide that line on the bill. Click "Save Changes" at the top to apply.', 'பில்லில் ஒரு வரியை மறைக்க அந்த புலத்தை காலியாக விடவும். பயன்படுத்த மேலே உள்ள "சேமிக்கவும்" அழுத்தவும்.')}
              </p>
            </div>
          </div>
          )}
        </div>

        {/* Right Sidebar: 4 Columns (Live Simulator & Print Links) */}
        <div className="lg:col-span-4 space-y-6">
          {activeProfileTab === 'invoice' && (
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="text-xs font-black text-slate-900 dark:text-white">{tx('Live Bill Preview', 'பில் நேரடி முன்னோட்டம்')}</div>

              {/* A5 sheet header */}
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">A5 {tx('Sheet', 'தாள்')}</div>
                <div className="bg-white text-black border border-black p-3 font-mono space-y-1">
                  {invoicePhones(inv) && <div className="text-right text-[10px] font-bold">Ph: {invoicePhones(inv)}</div>}
                  {inv.logoText && (
                    <div className="text-center">
                      <span className="inline-block border-2 border-black shadow-[3px_3px_0px_#000] px-4 py-0.5 text-lg font-black tracking-widest">{inv.logoText}</span>
                    </div>
                  )}
                  {(inv.descriptionTamil || inv.description) && <div className="text-center font-tamil text-[11px] font-extrabold">{inv.descriptionTamil || inv.description}</div>}
                  {(inv.addressTamil || inv.address) && <div className="text-center font-tamil text-[10px] font-bold text-slate-700">{inv.addressTamil || inv.address}</div>}
                  {(invoiceStatutoryLine(inv) || (inv.showEmail && inv.email)) && (
                    <div className="text-center text-[9px] text-slate-600">{[invoiceStatutoryLine(inv), inv.showEmail ? inv.email : ''].filter(Boolean).join(' • ')}</div>
                  )}
                  <div className="text-center text-[9px] text-slate-400">· · · {tx('bill details', 'பில் விவரங்கள்')} · · ·</div>
                  {inv.showSignatures && (
                    <div className="flex justify-between text-[9px] pt-2"><span>Buyer Sign</span><span>For {inv.title}</span></div>
                  )}
                  {(inv.footerNoteTamil || inv.footerNote) && <div className="text-center text-[9px] font-tamil text-slate-600">{inv.footerNoteTamil || inv.footerNote}</div>}
                </div>
              </div>

              {/* POS slip header */}
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">POS (80mm)</div>
                <div className="bg-white text-black border border-dashed border-slate-400 p-3 font-mono text-center space-y-0.5 max-w-[260px] mx-auto">
                  <div className="font-black text-sm uppercase tracking-wider">{inv.title}</div>
                  {(inv.descriptionTamil || inv.description) && <div className="text-[10px] font-tamil font-bold">{inv.descriptionTamil || inv.description}</div>}
                  {(inv.addressTamil || inv.address) && <div className="text-[9px] font-tamil">{inv.addressTamil || inv.address}</div>}
                  {invoicePhones(inv) && <div className="text-[9px]">Ph: {invoicePhones(inv)}</div>}
                  {invoiceStatutoryLine(inv) && <div className="text-[8px]">{invoiceStatutoryLine(inv)}</div>}
                  {inv.posSlipHeading && <div className="text-[8px] uppercase tracking-widest text-slate-500 pt-0.5">{inv.posSlipHeading}</div>}
                  <div className="text-[9px] text-slate-400 py-1">· · ·</div>
                  {(inv.footerNote || inv.footerNoteTamil) && (
                    <div className="text-[8px] text-slate-500">{inv.footerNote}{inv.footerNote && inv.footerNoteTamil ? ' / ' : ''}<span className="font-tamil">{inv.footerNoteTamil}</span></div>
                  )}
                </div>
              </div>

              {/* A4 invoice header */}
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">A4 {tx('Invoice', 'விலைப்பட்டியல்')}</div>
                <div className="bg-white text-slate-900 border border-slate-300 p-3 font-sans flex justify-between gap-2 border-b-2 border-b-emerald-800">
                  <div className="min-w-0">
                    <div className="font-black text-emerald-800 uppercase text-sm truncate">{inv.title}</div>
                    {inv.description && <div className="text-[9px] text-slate-600">{inv.description}</div>}
                    <div className="text-[9px] text-slate-500">{[inv.address, invoicePhones(inv) ? `Ph: ${invoicePhones(inv)}` : ''].filter(Boolean).join(' • ')}</div>
                  </div>
                  {inv.a4InvoiceHeading && (
                    <span className="self-start shrink-0 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[9px] uppercase">{inv.a4InvoiceHeading}</span>
                  )}
                </div>
              </div>
            </div>
          )}
          {/* Card 6: Live Mandi Tariff Calculation Simulator */}
          <div className="bg-gradient-to-br from-slate-900 to-emerald-950 text-white p-5 sm:p-6 rounded-2xl shadow-xl space-y-4 border border-emerald-900/60">
            <div className="flex items-center justify-between pb-3 border-b border-emerald-800/40">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-amber-400" />
                <h3 className="font-extrabold text-sm text-white">
                  {tx('Live Tariff Simulation', 'நேரடி கட்டண கணக்கீடு')}
                </h3>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {tx('Real-Time', 'நேரலை')}
              </span>
            </div>

            <p className="text-[11px] text-emerald-100/80 leading-relaxed">
              {tx('Test how your configured Commission %, Coolie, Rent, and Magimai charges affect a farmer settlement lot right now:', 'அமைக்கப்பட்ட கமிஷன் %, கூலி, வாடகை, மகிமை கட்டணங்கள் ஒரு விவசாயி பட்டியை எவ்வாறு பாதிக்கின்றன என்பதை இப்போதே சோதிக்கவும்:')}
            </p>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[10px] text-emerald-200/80 font-bold uppercase block mb-1">
                  {tx('Quantity (Bunches/Bundles):', 'அளவு (தார்/கட்டுகள்):')}
                </label>
                <input
                  type="number"
                  min={1}
                  value={testQuantity}
                  onChange={e => setTestQuantity(Math.max(1, parseInt(e.target.value) || 0))}
                  className="w-full p-2 rounded-xl bg-black/40 border border-emerald-700/60 text-white font-mono font-bold text-xs"
                />
              </div>

              <div>
                <label className="text-[10px] text-emerald-200/80 font-bold uppercase block mb-1">
                  {tx('Rate per Unit (₹):', 'ஒரு அலகு விலை (₹):')}
                </label>
                <input
                  type="number"
                  min={1}
                  value={testRate}
                  onChange={e => setTestRate(Math.max(1, parseInt(e.target.value) || 0))}
                  className="w-full p-2 rounded-xl bg-black/40 border border-emerald-700/60 text-white font-mono font-bold text-xs"
                />
              </div>
            </div>

            {/* Simulated Calculations Breakdown */}
            <div className="bg-black/30 p-3.5 rounded-xl border border-emerald-800/50 space-y-2 text-xs font-mono">
              <div className="flex justify-between text-slate-300">
                <span>{tx('Gross Auction Value:', 'மொத்த ஏல மதிப்பு:')}</span>
                <span className="font-bold text-white">₹{testGross.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-emerald-300">
                <span>{tx('Commission', 'கமிஷன்')} ({formData.defaultCommissionPercent}%):</span>
                <span>- ₹{testCommission.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-emerald-300">
                <span>{tx('Coolie', 'கூலி')} (₹{formData.defaultCooliePerUnit}/{tx('unit', 'அலகு')}):</span>
                <span>- ₹{testCoolie.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-emerald-300">
                <span>{tx('Rent', 'வாடகை')} (₹{formData.defaultRentPerUnit}/{tx('unit', 'அலகு')}):</span>
                <span>- ₹{testRent.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-emerald-300">
                <span>{tx('Magimai', 'மகிமை')} (₹{formData.defaultMagimaiPerUnit}/{tx('unit', 'அலகு')}):</span>
                <span>- ₹{testMagimai.toLocaleString('en-IN')}</span>
              </div>

              <div className="border-t border-emerald-700/60 pt-2 flex justify-between font-black text-amber-300 text-sm">
                <span>{tx('Farmer Net Payout:', 'விவசாயி நிகர பட்டுவாடா:')}</span>
                <span>₹{testNetFarmerPayout.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="text-[10px] text-emerald-200/70 italic text-center">
              {tx('Formula: Net Payout = Gross - (Comm + Coolie + Rent + Magimai)', 'சூத்திரம்: நிகர பட்டுவாடா = மொத்தம் - (கமிஷன் + கூலி + வாடகை + மகிமை)')}
            </div>
          </div>

          {/* Card 7: Live Receipts & Print Desk Shortcuts */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center justify-between">
              <span>{tx('Dual-Format Print Desk', 'இரட்டை வடிவ அச்சு மேசை')}</span>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase">{tx('Ready', 'தயார்')}</span>
            </h3>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tx('The Mandi profile settings configured on this page feed directly into both live printing formats:', 'இப்பக்கத்தில் அமைக்கப்படும் மண்டி சுயவிவர அமைப்புகள் இரண்டு அச்சு வடிவங்களிலும் நேரடியாகப் பயன்படுத்தப்படும்:')}
            </p>

            <div className="space-y-2.5">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center justify-between">
                  <span>{tx('80mm Thermal POS Chit', '80mm தெர்மல் POS சீட்டு')}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700">POS</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {tx('Instant slip printed for floor auction winning bids with buyer paddle & QR code.', 'ஏலத்தில் வென்ற விலைக்கு வியாபாரி எண் & QR குறியீட்டுடன் உடனடி சீட்டு அச்சிடப்படும்.')}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center justify-between">
                  <span>{tx('KVS Official A5 Portrait Sheet', 'KVS அதிகாரப்பூர்வ A5 தாள்')}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">{tx('A5 Sheet', 'A5 தாள்')}</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {tx('Traditional Tamil receipt with phone, KVS boxed badge, and full deduction grid.', 'தொலைபேசி எண், KVS முத்திரை மற்றும் முழு பிடித்த விவர அட்டவணையுடன் கூடிய பாரம்பரிய தமிழ் ரசீது.')}
                </p>
              </div>
            </div>

            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('/reports')}
                className="w-full py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>{tx('Open Reports & Print Center', 'அறிக்கைகள் & அச்சு மையத்தைத் திற')}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
