import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Buyer } from '../types';
import { PartyLedgerStatement } from '../components/ledger/PartyLedgerStatement';
import { TAMIL_NADU_DISTRICTS, DISTRICT_NAMES } from '../utils/tamilNaduData';
import {
  Building2,
  UserPlus,
  Search,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  MessageSquare,
  Landmark,
  X,
  CreditCard,
  Eye,
  BadgeCheck,
} from 'lucide-react';

interface BuyersViewProps {
  onNavigate?: (path: string) => void;
}

export const BuyersView: React.FC<BuyersViewProps> = ({ onNavigate }) => {
  const { t, tx, pick, lu, buyers, addBuyer, updateBuyer, transactions, loadDefaultBuyers } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedBuyerLedgerRaw, setSelectedBuyerLedger] = useState<Buyer | null>(null);
  // Always show the latest buyer record (dues change after a collection).
  const selectedBuyerLedger = selectedBuyerLedgerRaw
    ? buyers.find(b => b.id === selectedBuyerLedgerRaw.id) || selectedBuyerLedgerRaw
    : null;
  const [whatsAppBuyer, setWhatsAppBuyer] = useState<Buyer | null>(null);
  const [activeTab, setActiveTab] = useState<'directory' | 'credit'>('directory');

  // New Buyer Form State
  const [formData, setFormData] = useState({
    name: '',
    tradeName: '',
    tradeNameTamil: '',
    mobile: '',
    gstin: '',
    licenseNo: '',
    village: '',
    city: '',
    district: 'Tirunelveli',
    taluk: 'Tirunelveli',
    address: '',
    depositAmount: 100000,
    creditLimit: 300000,
    paddleNumber: 'P-' + Math.floor(10 + Math.random() * 90),
  });

  const handleCreateBuyer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.tradeName || !formData.mobile) {
      alert(tx('Please fill Buyer Name, Trade Name and Mobile Number', 'வியாபாரி பெயர், கடை பெயர் மற்றும் கைபேசி எண்ணை நிரப்பவும்'));
      return;
    }

    addBuyer({
      code: 'BYR-' + Math.floor(200 + Math.random() * 800),
      name: formData.name,
      tradeName: formData.tradeName,
      tradeNameTamil: formData.tradeNameTamil || formData.tradeName,
      mobile: formData.mobile,
      gstin: '',
      licenseNo: '',
      village: formData.village.trim(),
      city: `${formData.taluk}, ${formData.district}`,
      address: formData.address || 'Wholesale Market Complex',
      depositAmount: Number(formData.depositAmount),
      creditLimit: Number(formData.creditLimit),
      outstandingDues: 0,
      paddleNumber: formData.paddleNumber,
      status: 'Active',
    });

    setShowAddModal(false);
    setFormData({
      name: '',
      tradeName: '',
      tradeNameTamil: '',
      mobile: '',
      gstin: '',
      licenseNo: '',
      village: '',
      city: '',
      district: 'Tirunelveli',
      taluk: 'Tirunelveli',
      address: '',
      depositAmount: 100000,
      creditLimit: 300000,
      paddleNumber: 'P-' + Math.floor(10 + Math.random() * 90),
    });
  };

  const filteredBuyers = buyers.filter(b => {
    const q = searchQuery.toLowerCase();
    return (
      b.tradeName.toLowerCase().includes(q) ||
      b.name.toLowerCase().includes(q) ||
      b.paddleNumber.toLowerCase().includes(q) ||
      b.mobile.includes(q) ||
      b.city.toLowerCase().includes(q) ||
      (b.village ?? '').toLowerCase().includes(q)
    );
  });

  const totalDeposits = buyers.reduce((sum, b) => sum + b.depositAmount, 0);
  const totalCredit = buyers.reduce((sum, b) => sum + b.creditLimit, 0);
  const totalDues = buyers.reduce((sum, b) => sum + b.outstandingDues, 0);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">{t('buyerManagement')}</h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t('buyerSubtitle')}</p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-all shadow-md shadow-emerald-700/20"
        >
          <UserPlus className="w-4 h-4" />
          <span>{t('addBuyer')}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-slate-500 text-xs font-bold mb-1">{t('totalTraders')}</div>
          <div className="text-xl font-black text-slate-900 font-mono-numbers">{buyers.length}</div>
          <div className="text-[11px] text-emerald-700 font-medium mt-1">{tx('Licensed Buyers', 'உரிமம் பெற்ற வியாபாரிகள்')}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-slate-500 text-xs font-bold mb-1">{t('totalSecurityDeposits')}</div>
          <div className="text-xl font-black text-emerald-800 font-mono-numbers">
            ₹{totalDeposits.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-emerald-700 font-medium mt-1">{tx('Bank Guarantees & Cash', 'வங்கி உத்தரவாதம் & ரொக்கம்')}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-slate-500 text-xs font-bold mb-1">{t('creditUtilized')}</div>
          <div className="text-xl font-black text-slate-900 font-mono-numbers">
            ₹{totalCredit.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 font-medium mt-1">{tx('Authorized Mandi Limits', 'அனுமதிக்கப்பட்ட மண்டி வரம்புகள்')}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-slate-500 text-xs font-bold mb-1">{t('outstandingReceivables')}</div>
          <div className="text-xl font-black text-amber-900 font-mono-numbers">
            ₹{totalDues.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-amber-700 font-medium mt-1">{tx('Ledger Receivables', 'பேரேட்டு வரவு நிலுவை')}</div>
        </div>
      </div>

      {/* Tabs & Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Sub Navigation Tabs */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 pt-3 bg-slate-50/50">
          <div className="flex items-center gap-4 text-xs font-bold">
            <button
              onClick={() => setActiveTab('directory')}
              className={`pb-3 border-b-2 transition-all ${
                activeTab === 'directory'
                  ? 'border-emerald-600 text-emerald-800'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tx('Buyers Directory', 'வியாபாரிகள் பட்டியல்')}
            </button>
            <button
              onClick={() => setActiveTab('credit')}
              className={`pb-3 border-b-2 transition-all flex items-center gap-1.5 ${
                activeTab === 'credit'
                  ? 'border-emerald-600 text-emerald-800'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>{tx('Credit Requests & Deposits', 'கடன் கோரிக்கைகள் & வைப்புத்தொகை')}</span>
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            </button>
          </div>

          <div className="relative w-64 pb-2">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
            <input
              type="text"
              placeholder={tx('Search by trade name, paddle, phone...', 'கடை பெயர், டோக்கன், கைபேசி மூலம் தேடுக...')}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1 rounded-md border border-slate-200 text-xs focus:outline-hidden focus:border-emerald-500 bg-white"
            />
          </div>
        </div>

        {/* Directory View */}
        {activeTab === 'directory' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="py-3 px-4">{t('paddleNumber')}</th>
                  <th className="py-3 px-4">{t('buyerTradeName')}</th>
                  <th className="py-3 px-4">{t('contactPerson')}</th>
                  <th className="py-3 px-4 text-right">{t('depositAmt')}</th>
                  <th className="py-3 px-4 text-right">{t('creditLimit')}</th>
                  <th className="py-3 px-4 text-right">{t('dues')}</th>
                  <th className="py-3 px-4 text-center">{t('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredBuyers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      {buyers.length === 0 ? (
                        <div className="flex flex-col items-center gap-3">
                          <span>{tx('No buyers registered yet. Click [+ Add Buyer] or load the defaults.', 'வியாபாரிகள் இல்லை. [+ வியாபாரி சேர்] அழுத்தவும் அல்லது இயல்புநிலையை ஏற்றவும்.')}</span>
                          <button
                            type="button"
                            onClick={loadDefaultBuyers}
                            className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold shadow-sm"
                          >
                            {tx('Load Default Buyers', 'இயல்புநிலை வியாபாரிகளை ஏற்று')}
                          </button>
                        </div>
                      ) : (
                        tx('No buyers match your search.', 'தேடலுக்குப் பொருந்தும் வியாபாரிகள் இல்லை.')
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredBuyers.map(buyer => {
                  return (
                    <tr key={buyer.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <span className="inline-block px-2 py-1 rounded-md bg-emerald-700 text-white font-mono font-black text-xs shadow-xs">
                          {buyer.paddleNumber}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{pick(buyer.tradeName, buyer.tradeNameTamil)}</div>
                        <div className="text-[10px] text-slate-400">{buyer.village ? `${buyer.village}, ${buyer.city}` : buyer.city}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">{buyer.name}</div>
                        <div className="text-[10px] font-mono text-slate-500">{buyer.mobile}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-medium text-emerald-800">
                        ₹{buyer.depositAmount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-medium text-slate-700">
                        ₹{buyer.creditLimit.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                        ₹{buyer.outstandingDues.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setSelectedBuyerLedger(buyer)}
                            className="p-1.5 rounded-md text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                            title={tx('View buyer details & purchases', 'வியாபாரி விவரம் & கொள்முதல் காண்க')}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setWhatsAppBuyer(buyer)}
                            className="p-1.5 rounded-md text-slate-600 hover:text-green-700 hover:bg-green-50 transition-colors cursor-pointer"
                            title={tx('Send WhatsApp Statement', 'வாட்ஸ்அப் கணக்கு அறிக்கை அனுப்புக')}
                          >
                            <MessageSquare className="w-4 h-4 text-green-600" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }))}
              </tbody>
            </table>
          </div>
        )}

        {/* Credit Management Tab */}
        {activeTab === 'credit' && (
          <div className="p-4 space-y-4">
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">{tx('Mandi Live Credit Ceiling Safeguard', 'மண்டி நேரடி கடன் வரம்பு பாதுகாப்பு')}</p>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  {tx(
                    'The floor auction console will automatically inspect trader limit balances. If purchases exceed their advance security deposit + credit limit, an audible and visual lock is applied.',
                    'ஏல மேசை ஒவ்வொரு வியாபாரியின் வரம்பு இருப்பையும் தானாகச் சரிபார்க்கும். கொள்முதல் தொகை முன்வைப்புத்தொகை + கடன் வரம்பை மீறினால், ஒலி மற்றும் காட்சி எச்சரிக்கையுடன் ஏலம் பூட்டப்படும்.'
                  )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {buyers.map(b => {
                const totalCap = b.depositAmount + b.creditLimit;
                const percent = Math.min(100, Math.round((b.outstandingDues / (totalCap || 1)) * 100));

                return (
                  <div key={b.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 text-xs">{pick(b.tradeName, b.tradeNameTamil)}</span>
                      <span className="font-mono text-xs font-black bg-emerald-700 text-white px-2 py-0.5 rounded-sm">
                        {b.paddleNumber}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>{tx('Limit Utilization', 'வரம்பு பயன்பாடு')}</span>
                        <span className="font-bold text-slate-700">{percent}%</span>
                      </div>
                      <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            percent >= 100
                              ? 'bg-red-500'
                              : percent >= 80
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                          style={{ width: `${percent}%` }}
                        ></div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-200">
                      <div>
                        <div className="text-[10px] text-slate-400">{tx('Security Deposit:', 'வைப்புத்தொகை:')}</div>
                        <div className="font-bold text-emerald-800 font-mono">₹{b.depositAmount.toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">{tx('Current Dues:', 'தற்போதைய நிலுவை:')}</div>
                        <div className="font-bold text-slate-900 font-mono">₹{b.outstandingDues.toLocaleString()}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Add Buyer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-[95vw] sm:max-w-xl max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-emerald-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5" />
                <h3 className="font-extrabold text-sm">{t('addBuyer')}</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-md text-emerald-200 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateBuyer} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">
                    {tx('Trade / Shop Name', 'வணிக / கடை பெயர்')} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={tx('e.g. Sri Murugan Traders', 'எ.கா. Sri Murugan Traders')}
                    value={formData.tradeName}
                    onChange={e => setFormData({ ...formData, tradeName: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">{tx('Contact Person Name', 'தொடர்பு நபர் பெயர்')}</label>
                  <input
                    type="text"
                    required
                    placeholder={tx('e.g. C. Shanmugam', 'எ.கா. C. Shanmugam')}
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">
                    {tx('Mobile Phone', 'கைபேசி எண்')} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    placeholder="9843000000"
                    value={formData.mobile}
                    onChange={e => setFormData({ ...formData, mobile: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">{tx('Floor Auction Paddle Token #', 'ஏல டோக்கன் எண்')}</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      required
                      placeholder={tx('e.g. P-25', 'எ.கா. P-25')}
                      value={formData.paddleNumber}
                      onChange={e => setFormData({ ...formData, paddleNumber: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600 font-mono font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const existing = new Set(buyers.map(b => b.paddleNumber));
                        let nextNum = Math.floor(10 + Math.random() * 89);
                        while (existing.has(`P-${nextNum}`)) {
                          nextNum = Math.floor(10 + Math.random() * 89);
                        }
                        setFormData({ ...formData, paddleNumber: `P-${nextNum}` });
                      }}
                      title={tx('Auto-generate unique paddle token', 'தனித்த டோக்கன் எண்ணைத் தானாக உருவாக்கு')}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-[11px] whitespace-nowrap cursor-pointer"
                    >
                      {tx('Auto', 'தானியங்கி')}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200">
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
                        city: `${taluks[0] || ''}, ${newDistrict}`,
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
                    onChange={e =>
                      setFormData({
                        ...formData,
                        taluk: e.target.value,
                        city: `${e.target.value}, ${formData.district}`,
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:border-emerald-600 cursor-pointer"
                  >
                    {(TAMIL_NADU_DISTRICTS[formData.district] || [formData.taluk]).map(tk => (
                      <option key={tk} value={tk}>
                        {tk}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">{tx('Village / Town', 'ஊர் / நகரம்')}</label>
                  <input
                    type="text"
                    placeholder={tx('e.g. Palayamkottai', 'எ.கா. பாளையங்கோட்டை')}
                    value={formData.village}
                    onChange={e => setFormData({ ...formData, village: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">{tx('Advance Security Deposit (₹)', 'முன் வைப்புத்தொகை (₹)')}</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.depositAmount}
                    onChange={e => setFormData({ ...formData, depositAmount: Number(e.target.value) })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600 font-mono font-bold text-emerald-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">{tx('Credit Limit Ceiling (₹)', 'கடன் உச்சவரம்பு (₹)')}</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.creditLimit}
                    onChange={e => setFormData({ ...formData, creditLimit: Number(e.target.value) })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600 font-mono font-bold"
                  />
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
                  {tx('Save Buyer', 'வியாபாரியைச் சேமி')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Buyer Ledger Modal */}
      {selectedBuyerLedger && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-sm">{pick(selectedBuyerLedger.tradeName, selectedBuyerLedger.tradeNameTamil)} - {tx('Buyer Details', 'வியாபாரி விவரம்')}</h3>
                <p className="text-xs text-slate-400">
                  {selectedBuyerLedger.code} • {tx('Paddle', 'டோக்கன்')}: {selectedBuyerLedger.paddleNumber}
                </p>
              </div>
              <button
                onClick={() => setSelectedBuyerLedger(null)}
                className="p-1 rounded-md text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 max-h-[70vh] overflow-y-auto text-xs">
              {(() => {
                const b = selectedBuyerLedger;
                const totalLimit = b.depositAmount + b.creditLimit;
                const ratio = b.outstandingDues / (totalLimit || 1);
                const available = Math.max(0, totalLimit - b.outstandingDues);
                const bills = transactions.filter(txn => txn.buyerId === b.id);
                const purchased = bills.reduce((sum, txn) => sum + txn.buyerTotalBilled, 0);
                // Bill dates are DD/MM/YYYY, so turn them into sortable YYYYMMDD + time before comparing.
                const sortKey = (d: string, tm: string) => d.split('/').reverse().join('') + tm;
                const lastBill = [...bills].sort((x, y) => sortKey(y.date, y.time).localeCompare(sortKey(x.date, x.time)))[0];
                const row = (label: string, value: React.ReactNode, mono = false) => (
                  <div className="flex items-start justify-between gap-3 py-1">
                    <span className="text-slate-500">{label}</span>
                    <span className={`text-right font-semibold text-slate-900 ${mono ? 'font-mono' : ''}`}>{value}</span>
                  </div>
                );
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500 mb-1">{tx('Contact', 'தொடர்பு')}</div>
                      {row(tx('Person', 'நபர்'), b.name || '—')}
                      {row(tx('Mobile', 'கைபேசி'), b.mobile || '—', true)}
                      {row(tx('Place', 'இடம்'), b.village ? `${b.village}, ${b.city}` : b.city || '—')}
                      {row(tx('Since', 'பதிவு'), b.createdAt ? new Date(b.createdAt).toLocaleDateString('en-GB') : '—', true)}
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{tx('Credit', 'கடன்')}</span>
                        {ratio >= 1.0 ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 border border-red-300">
                            <ShieldAlert className="w-3 h-3" />
                            {t('blocked')}
                          </span>
                        ) : ratio >= 0.8 ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                            <AlertTriangle className="w-3 h-3" />
                            {t('warning')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-800 border border-green-300">
                            <ShieldCheck className="w-3 h-3" />
                            {t('safe')}
                          </span>
                        )}
                      </div>
                      {row(tx('Deposit', 'வைப்புத்தொகை'), `₹${b.depositAmount.toLocaleString('en-IN')}`, true)}
                      {row(tx('Credit limit', 'கடன் வரம்பு'), `₹${b.creditLimit.toLocaleString('en-IN')}`, true)}
                      {row(tx('Outstanding', 'நிலுவை'), <span className="text-red-700">₹{b.outstandingDues.toLocaleString('en-IN')}</span>, true)}
                      {row(tx('Available', 'மீதமுள்ள வரம்பு'), <span className="text-emerald-700">₹{available.toLocaleString('en-IN')}</span>, true)}
                      <div className="mt-1.5 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${ratio >= 1 ? 'bg-red-500' : ratio >= 0.8 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                          style={{ width: `${Math.min(100, ratio * 100)}%` }}
                        />
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-500">{tx(`${Math.round(ratio * 100)}% of limit used`, `வரம்பில் ${Math.round(ratio * 100)}% பயன்பாடு`)}</div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500 mb-1">{tx('Purchases', 'கொள்முதல்')}</div>
                      {row(tx('Bills', 'பில்கள்'), bills.length, true)}
                      {row(tx('Total purchased', 'மொத்த கொள்முதல்'), `₹${purchased.toLocaleString('en-IN')}`, true)}
                      {row(tx('Units bought', 'வாங்கிய அளவு'), bills.reduce((sum, txn) => sum + txn.quantity, 0).toLocaleString('en-IN'), true)}
                      {row(tx('Last purchase', 'கடைசி கொள்முதல்'), lastBill ? lastBill.date : '—', true)}
                    </div>
                  </div>
                );
              })()}

              <h4 className="font-bold text-slate-800 pt-2 border-t border-slate-200">{tx('Buyer Ledger (Bills & Collections):', 'வியாபாரி லெட்ஜர் (பில் & வசூல்):')}</h4>
              <PartyLedgerStatement partyType="Buyer" partyId={selectedBuyerLedger.id} />

              <h4 className="font-bold text-slate-800 pt-2 border-t border-slate-200">{tx('Auction Purchases:', 'ஏல கொள்முதல்கள்:')}</h4>
              {transactions.filter(txn => txn.buyerId === selectedBuyerLedger.id).length === 0 ? (
                <p className="text-slate-400 italic">{tx('No auction purchases yet.', 'இன்னும் ஏல கொள்முதல் இல்லை.')}</p>
              ) : (
                transactions
                  .filter(txn => txn.buyerId === selectedBuyerLedger.id)
                  .map(txn => (
                    <div
                      key={txn.id}
                      className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between"
                    >
                      <div>
                        <div className="font-bold text-slate-900">{txn.chitNumber} • {pick(txn.productName, txn.productNameTamil)}</div>
                        <div className="text-[11px] text-slate-500">
                          {txn.date} • {txn.quantity} {lu(txn.unit)} • {tx('Farmer', 'விவசாயி')}: {txn.sellerName}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold font-mono text-slate-900">
                          ₹{txn.buyerTotalBilled.toLocaleString('en-IN')}
                        </div>
                        <div className="text-[10px] text-emerald-700 font-bold">{tx('Gate Pass Issued', 'கேட் பாஸ் வழங்கப்பட்டது')}</div>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Statement Modal */}
      {whatsAppBuyer && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-green-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                <h3 className="font-extrabold text-sm">{tx('Send WhatsApp Statement', 'வாட்ஸ்அப் கணக்கு அறிக்கை அனுப்புக')}</h3>
              </div>
              <button
                onClick={() => setWhatsAppBuyer(null)}
                className="p-1 rounded-md text-green-200 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-green-50 rounded-xl border border-green-200 font-mono text-[11px] text-green-950 space-y-2">
                <p className="font-bold">
                  {tx('Hello', 'வணக்கம்')} {pick(whatsAppBuyer.tradeName, whatsAppBuyer.tradeNameTamil)},
                </p>
                <p>
                  {tx("Your today's purchase and balance details:", 'உங்கள் இன்றைய கொள்முதல் மற்றும் பாக்கி விவரம்:')}
                  <br />
                  {tx('Token No.', 'டோக்கன் எண்')}: {whatsAppBuyer.paddleNumber}
                  <br />
                  {tx('Total Balance', 'மொத்த பாக்கி')}: <strong>₹{whatsAppBuyer.outstandingDues.toLocaleString('en-IN')}</strong>
                </p>
                <p>{tx('Kindly arrange immediate payment. - Commission Shop.', 'உடனடி பட்டுவாடா செய்யுமாறு கேட்டுக்கொள்கிறோம். - கமிஷன் கடை.')}</p>
              </div>

              <div className="text-slate-500 text-[11px]">
                {tx('To', 'பெறுநர்')}: <span className="font-mono font-bold text-slate-800">+91 {whatsAppBuyer.mobile}</span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  onClick={() => setWhatsAppBuyer(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  {tx('Close', 'மூடு')}
                </button>
                <button
                  onClick={() => {
                    alert(tx(`WhatsApp statement dispatched to ${whatsAppBuyer.mobile}!`, `${whatsAppBuyer.mobile} எண்ணுக்கு வாட்ஸ்அப் அறிக்கை அனுப்பப்பட்டது!`));
                    setWhatsAppBuyer(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold flex items-center gap-1.5 shadow-md shadow-green-600/20"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{tx('Send Statement', 'அறிக்கை அனுப்பு')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
