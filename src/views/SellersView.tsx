import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Seller } from '../types';
import { PartyLedgerStatement } from '../components/ledger/PartyLedgerStatement';
import { TAMIL_NADU_DISTRICTS, DISTRICT_NAMES } from '../utils/tamilNaduData';
import {
  Users,
  UserPlus,
  Search,
  Eye,
  MessageSquare,
  Landmark,
  FileSpreadsheet,
  CheckCircle2,
  Phone,
  MapPin,
  X,
  CreditCard,
  ArrowRight,
} from 'lucide-react';

interface SellersViewProps {
  onNavigate?: (path: string) => void;
}

export const SellersView: React.FC<SellersViewProps> = ({ onNavigate }) => {
  const { t, tx, pick, lu, sellers, addSeller, transactions, loadDefaultSellers } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedSellerHistoryRaw, setSelectedSellerHistory] = useState<Seller | null>(null);
  // Always show the latest farmer record (balance changes after a payout).
  const selectedSellerHistory = selectedSellerHistoryRaw
    ? sellers.find(s => s.id === selectedSellerHistoryRaw.id) || selectedSellerHistoryRaw
    : null;
  const [whatsAppSeller, setWhatsAppSeller] = useState<Seller | null>(null);

  // New Seller Form State
  const [formData, setFormData] = useState({
    name: '',
    nameTamil: '',
    mobile: '',
    village: '',
    taluk: 'Oddanchatram',
    district: 'Dindigul',
    pincode: '624619',
    aadhaar: '',
    accountHolder: '',
    bankName: '',
    accountNumber: '',
    ifsc: '',
  });

  const handleCreateSeller = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.mobile) {
      alert(tx('Please enter Farmer Name and Mobile Number', 'விவசாயி பெயர் மற்றும் கைபேசி எண்ணை உள்ளிடவும்'));
      return;
    }

    addSeller({
      code: 'FRM-' + Math.floor(100 + Math.random() * 900),
      name: formData.name,
      nameTamil: formData.nameTamil || formData.name,
      mobile: formData.mobile,
      village: formData.village || 'Oddanchatram Rural',
      taluk: formData.taluk,
      district: formData.district,
      pincode: formData.pincode,
      aadhaar: formData.aadhaar || 'XXXX-XXXX-XXXX',
      bankDetails: {
        accountHolder: formData.accountHolder || formData.name,
        bankName: formData.bankName || 'State Bank of India',
        accountNumber: formData.accountNumber || '109283749281',
        ifsc: formData.ifsc || 'SBIN0000891',
      },
      active: true,
      payoutBalance: 0,
      totalLotsCount: 0,
      totalVolume: 0,
      rating: 5.0,
    });

    setShowAddModal(false);
    setFormData({
      name: '',
      nameTamil: '',
      mobile: '',
      village: '',
      taluk: 'Oddanchatram',
      district: 'Dindigul',
      pincode: '624619',
      aadhaar: '',
      accountHolder: '',
      bankName: '',
      accountNumber: '',
      ifsc: '',
    });
  };

  const filteredSellers = sellers.filter(s => {
    const q = searchQuery.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.mobile.includes(q) ||
      s.village.toLowerCase().includes(q) ||
      s.code.toLowerCase().includes(q)
    );
  });

  const totalVolume = sellers.reduce((sum, s) => sum + s.totalVolume, 0);
  const totalPending = sellers.reduce((sum, s) => sum + s.payoutBalance, 0);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">{t('sellerManagement')}</h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t('sellerSubtitle')}</p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-all shadow-md shadow-emerald-700/20"
        >
          <UserPlus className="w-4 h-4" />
          <span>{t('addSeller')}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-slate-500 text-xs font-bold mb-1">{t('totalFarmers')}</div>
          <div className="text-xl font-black text-slate-900 font-mono-numbers">{sellers.length}</div>
          <div className="text-[11px] text-emerald-700 font-medium mt-1">{tx('Verified Registry', 'சரிபார்க்கப்பட்ட பதிவேடு')}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-slate-500 text-xs font-bold mb-1">{t('activeInwardFarmers')}</div>
          <div className="text-xl font-black text-slate-900 font-mono-numbers">
            {sellers.filter(s => s.totalLotsCount > 0).length}
          </div>
          <div className="text-[11px] text-slate-500 font-medium mt-1">{tx('Supplied produce', 'சரக்கு வழங்கியவர்கள்')}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-slate-500 text-xs font-bold mb-1">{t('totalProduceSupplied')}</div>
          <div className="text-xl font-black text-slate-900 font-mono-numbers">
            {(totalVolume / 100).toFixed(1)} <span className="text-xs font-normal text-slate-500">{tx('Qtl', 'குவிண்டால்')}</span>
          </div>
          <div className="text-[11px] text-emerald-700 font-medium mt-1">{tx('Cumulative weight', 'மொத்த எடை')}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-slate-500 text-xs font-bold mb-1">{t('pendingPayouts')}</div>
          <div className="text-xl font-black text-purple-900 font-mono-numbers">
            ₹{totalPending.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-purple-700 font-medium mt-1">{tx('Direct Bank / Cash Dues', 'வங்கி / ரொக்க நிலுவை')}</div>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Search Bar */}
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3 items-center justify-between bg-slate-50/50">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder={tx('Search by name, mobile, village, code...', 'பெயர், கைபேசி, ஊர், குறியீடு மூலம் தேடுக...')}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-hidden focus:border-emerald-500 bg-white"
            />
          </div>
          <div className="text-xs text-slate-500 font-medium">
            {tx('Showing', 'காட்டப்படுவது')} <strong className="text-slate-900">{filteredSellers.length}</strong> / {sellers.length} {tx('farmers', 'விவசாயிகள்')}
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="py-3 px-4">{t('farmerCode')}</th>
                <th className="py-3 px-4">{t('farmerName')}</th>
                <th className="py-3 px-4">{t('farmerMobile')}</th>
                <th className="py-3 px-4">{t('village')}</th>
                <th className="py-3 px-4 text-right">{t('payoutBalance')}</th>
                <th className="py-3 px-4 text-center">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSellers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    {sellers.length === 0 ? (
                      <div className="flex flex-col items-center gap-3">
                        <span>{tx('No farmers registered yet.', 'இன்னும் விவசாயிகள் பதிவு செய்யப்படவில்லை.')}</span>
                        <button
                          type="button"
                          onClick={loadDefaultSellers}
                          className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold shadow-sm"
                        >
                          {tx('Load Default Farmers', 'இயல்புநிலை விவசாயிகளை ஏற்று')}
                        </button>
                      </div>
                    ) : (
                      tx('No farmers found matching search query.', 'தேடலுக்குப் பொருந்தும் விவசாயிகள் இல்லை.')
                    )}
                  </td>
                </tr>
              ) : (
                filteredSellers.map(seller => (
                  <tr key={seller.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-700">{seller.code}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{pick(seller.name, seller.nameTamil)}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-mono">{seller.mobile}</td>
                    <td className="py-3 px-4 text-slate-600">
                      <div>{seller.village}</div>
                      <div className="text-[10px] text-slate-400">{seller.taluk}, {seller.district}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-bold font-mono text-purple-900">
                      ₹{seller.payoutBalance.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setSelectedSellerHistory(seller)}
                          className="p-1.5 rounded-md text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                          title={tx('View farmer details & sales', 'விவசாயி விவரம் & விற்பனை காண்க')}
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setWhatsAppSeller(seller)}
                          className="p-1.5 rounded-md text-slate-600 hover:text-green-700 hover:bg-green-50 transition-colors cursor-pointer"
                          title={tx('Send WhatsApp Balance / Notification', 'வாட்ஸ்அப் நிலுவை / அறிவிப்பு அனுப்புக')}
                        >
                          <MessageSquare className="w-4 h-4 text-green-600" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Farmer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-[95vw] sm:max-w-xl max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-emerald-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5" />
                <h3 className="font-extrabold text-sm">{t('addSeller')}</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-md text-emerald-200 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSeller} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              <div className="space-y-3">
                <h4 className="font-bold text-slate-700 uppercase tracking-wider text-[11px] pb-1 border-b border-slate-200">
                  {tx('1. Farmer Personal Information', '1. விவசாயி தனிப்பட்ட விவரங்கள்')}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">
                      {tx('Farmer Full Name', 'விவசாயி முழுப் பெயர் (ஆங்கிலத்தில்)')} <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={tx('e.g. K. Murugan', 'எ.கா. K. Murugan')}
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1 font-tamil">
                      {tx('Name in Tamil', 'பெயர் (தமிழில்)')}
                    </label>
                    <input
                      type="text"
                      placeholder="எ.கா. கே. முருகன்"
                      value={formData.nameTamil}
                      onChange={e => setFormData({ ...formData, nameTamil: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600 font-tamil"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">
                      {tx('Mobile Number (10 Digits)', 'கைபேசி எண் (10 இலக்கம்)')} <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      placeholder="9842100000"
                      value={formData.mobile}
                      onChange={e => setFormData({ ...formData, mobile: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">{tx('Aadhaar Card No.', 'ஆதார் அட்டை எண்')}</label>
                    <input
                      type="text"
                      placeholder="XXXX-XXXX-XXXX"
                      value={formData.aadhaar}
                      onChange={e => setFormData({ ...formData, aadhaar: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">{tx('Village / Town', 'ஊர் / நகரம்')}</label>
                    <input
                      type="text"
                      placeholder="Virupachi"
                      value={formData.village}
                      onChange={e => setFormData({ ...formData, village: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">{tx('District (Tamil Nadu)', 'மாவட்டம் (தமிழ்நாடு)')}</label>
                    <select
                      value={formData.district}
                      onChange={e => {
                        const newDistrict = e.target.value;
                        const taluks = TAMIL_NADU_DISTRICTS[newDistrict] || [];
                        setFormData({
                          ...formData,
                          district: newDistrict,
                          taluk: taluks[0] || '',
                        });
                      }}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:border-emerald-600 cursor-pointer"
                    >
                      {DISTRICT_NAMES.map(dist => (
                        <option key={dist} value={dist}>
                          {dist}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">{tx('Taluk', 'வட்டம்')}</label>
                    <select
                      value={formData.taluk}
                      onChange={e => setFormData({ ...formData, taluk: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:border-emerald-600 cursor-pointer"
                    >
                      {(TAMIL_NADU_DISTRICTS[formData.district] || [formData.taluk]).map(t => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <h4 className="font-bold text-slate-700 uppercase tracking-wider text-[11px] pb-1 border-b border-slate-200 flex items-center gap-1.5">
                  <Landmark className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{tx('2. Direct Bank Settlement Details (Optional)', '2. வங்கி பட்டுவாடா விவரங்கள் (விருப்பத்தேர்வு)')}</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">{tx('Account Holder Name', 'கணக்கு வைத்திருப்பவர் பெயர்')}</label>
                    <input
                      type="text"
                      placeholder={tx('Name as per Passbook', 'பாஸ்புக்கில் உள்ளபடி பெயர்')}
                      value={formData.accountHolder}
                      onChange={e => setFormData({ ...formData, accountHolder: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">{tx('Bank Name & Branch', 'வங்கி பெயர் & கிளை')}</label>
                    <input
                      type="text"
                      placeholder="Canara Bank, Oddanchatram"
                      value={formData.bankName}
                      onChange={e => setFormData({ ...formData, bankName: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">{tx('Account Number', 'கணக்கு எண்')}</label>
                    <input
                      type="text"
                      placeholder="1098201004821"
                      value={formData.accountNumber}
                      onChange={e => setFormData({ ...formData, accountNumber: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">{tx('IFSC Code', 'IFSC குறியீடு')}</label>
                    <input
                      type="text"
                      placeholder="CNRB0001098"
                      value={formData.ifsc}
                      onChange={e => setFormData({ ...formData, ifsc: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600 font-mono uppercase"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-all"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold transition-all shadow-md shadow-emerald-700/20"
                >
                  {t('saveFarmer')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Farmer Sales History Modal */}
      {selectedSellerHistory && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-sm">{pick(selectedSellerHistory.name, selectedSellerHistory.nameTamil)} - {tx('Farmer Details', 'விவசாயி விவரம்')}</h3>
                <p className="text-xs text-slate-400">
                  {selectedSellerHistory.code} • {selectedSellerHistory.village} • {tx('Balance', 'நிலுவை')}: ₹{selectedSellerHistory.payoutBalance.toLocaleString('en-IN')}
                </p>
              </div>
              <button
                onClick={() => setSelectedSellerHistory(null)}
                className="p-1 rounded-md text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto text-xs">
              {/* Farmer details: bank account + supplied volume */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                    {t('bankAccount')}
                  </div>
                  <div className="font-bold text-slate-900">{selectedSellerHistory.bankDetails.bankName || '—'}</div>
                  <div className="mt-1 space-y-0.5 text-[11px] text-slate-600">
                    <div>
                      {tx('A/c Holder', 'கணக்கு உரிமையாளர்')}:{' '}
                      <span className="font-semibold text-slate-800">{selectedSellerHistory.bankDetails.accountHolder || '—'}</span>
                    </div>
                    <div>
                      {tx('A/c No', 'கணக்கு எண்')}:{' '}
                      <span className="font-mono font-semibold text-slate-800">{selectedSellerHistory.bankDetails.accountNumber || '—'}</span>
                    </div>
                    <div>
                      IFSC: <span className="font-mono font-semibold text-slate-800">{selectedSellerHistory.bankDetails.ifsc || '—'}</span>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                    {t('lotsSupplied')}
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-black text-slate-900 font-mono">{selectedSellerHistory.totalLotsCount}</span>
                    <span className="font-semibold text-slate-600">{tx('Lots', 'லாட்கள்')}</span>
                  </div>
                  <div className="mt-1 space-y-0.5 text-[11px] text-slate-600">
                    <div>
                      {tx('Total units', 'மொத்த அலகுகள்')}:{' '}
                      <span className="font-mono font-semibold text-slate-800">{selectedSellerHistory.totalVolume.toLocaleString('en-IN')}</span>
                    </div>
                    <div>
                      {tx('Mobile', 'கைபேசி')}: <span className="font-mono font-semibold text-slate-800">{selectedSellerHistory.mobile}</span>
                    </div>
                    <div>
                      {tx('Pending balance', 'நிலுவை தொகை')}:{' '}
                      <span className="font-mono font-bold text-purple-900">₹{selectedSellerHistory.payoutBalance.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>
              </div>

              <h4 className="font-bold text-slate-800 pt-2 border-t border-slate-200">
                {tx('Farmer Ledger (Patti & Payouts):', 'விவசாயி லெட்ஜர் (பட்டி & பட்டுவாடா):')}
              </h4>
              <PartyLedgerStatement partyType="Farmer" partyId={selectedSellerHistory.id} />

              <h4 className="font-bold text-slate-800 pt-2 border-t border-slate-200">
                {tx('Completed Auction Transactions:', 'முடிந்த ஏல பரிவர்த்தனைகள்:')}
              </h4>
              {transactions.filter(txn => txn.sellerId === selectedSellerHistory.id).length === 0 ? (
                <p className="text-slate-400 italic">{tx('No auction sales recorded today.', 'இன்று ஏல விற்பனை எதுவும் பதிவாகவில்லை.')}</p>
              ) : (
                <div className="space-y-2">
                  {transactions
                    .filter(txn => txn.sellerId === selectedSellerHistory.id)
                    .map(txn => (
                      <div
                        key={txn.id}
                        className="p-3 rounded-lg border border-slate-200 bg-emerald-50/40 flex items-center justify-between"
                      >
                        <div>
                          <div className="font-bold text-slate-900">{txn.chitNumber} • {pick(txn.productName, txn.productNameTamil)}</div>
                          <div className="text-[11px] text-slate-500">
                            {tx('Buyer', 'வியாபாரி')}: {txn.buyerTradeName} • {tx('Rate', 'விலை')}: ₹{txn.ratePerUnit}/{lu(txn.unit)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold font-mono text-emerald-900">
                            {tx('Net', 'நிகரம்')}: ₹{txn.netFarmerPayable.toLocaleString('en-IN')}
                          </div>
                          <div className="text-[10px] text-slate-400">{txn.time}</div>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Message Preview Modal */}
      {whatsAppSeller && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-green-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                <h3 className="font-extrabold text-sm">{tx('Send Mandi WhatsApp Notice', 'மண்டி வாட்ஸ்அப் அறிவிப்பு அனுப்புக')}</h3>
              </div>
              <button
                onClick={() => setWhatsAppSeller(null)}
                className="p-1 rounded-md text-green-200 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-green-50 rounded-xl border border-green-200 font-mono text-[11px] text-green-950 space-y-2">
                <p className="font-bold">
                  {tx(
                    `Hello ${whatsAppSeller.name},`,
                    `வணக்கம் ${pick(whatsAppSeller.name, whatsAppSeller.nameTamil)} அய்யா,`
                  )}
                </p>
                <p>
                  {tx('Your mandi account status:', 'உங்கள் மண்டி கணக்கு நிலவரம்:')}
                  <br />
                  {tx('Lots sold', 'விற்பனை லாட்கள்')}: {whatsAppSeller.totalLotsCount}
                  <br />
                  {tx('Balance amount payable', 'வழங்க வேண்டிய நிலுவை தொகை')}: <strong>₹{whatsAppSeller.payoutBalance.toLocaleString('en-IN')}</strong>
                </p>
                <p>{tx('Thank you for your supply! - Commission Shop.', 'தங்கள் வரவுக்கு நன்றி! - கமிஷன் கடை.')}</p>
              </div>

              <div className="text-slate-500 text-[11px]">
                {tx('To', 'பெறுநர்')}: <span className="font-mono font-bold text-slate-800">+91 {whatsAppSeller.mobile}</span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  onClick={() => setWhatsAppSeller(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  {tx('Close', 'மூடு')}
                </button>
                <button
                  onClick={() => {
                    alert(tx(`WhatsApp message dispatched to ${whatsAppSeller.mobile}!`, `${whatsAppSeller.mobile} எண்ணுக்கு வாட்ஸ்அப் செய்தி அனுப்பப்பட்டது!`));
                    setWhatsAppSeller(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold flex items-center gap-1.5 shadow-md shadow-green-600/20"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{tx('Send WhatsApp', 'வாட்ஸ்அப் அனுப்பு')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
