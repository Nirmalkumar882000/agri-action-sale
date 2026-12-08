import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { CashAdvance } from '../types';
import {
  WalletCards,
  Plus,
  Printer,
  Search,
  CheckCircle2,
  Clock,
  Landmark,
  X,
  FileText,
} from 'lucide-react';
import { AdvanceReceipt } from '../components/receipts/AdvanceReceipt';

export const WorkforceAdvancesView: React.FC = () => {
  const { t, tx, pick, profile, employees, advances, recordCashAdvance } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<CashAdvance | null>(null);

  // New Advance Form State
  const [formData, setFormData] = useState({
    employeeId: employees[0]?.id || '',
    amount: 3000,
    disbursementAccount: 'Cash Drawer' as 'Cash Drawer' | 'HDFC Current' | 'Axis Bank',
    reason: 'Festival Advance' as 'Festival Advance' | 'Medical Emergency' | 'Family Travel' | 'Personal',
    remarks: '',
  });

  // Keep employeeId synchronized when employees update
  React.useEffect(() => {
    if (employees.length > 0 && (!formData.employeeId || !employees.some(e => e.id === formData.employeeId))) {
      setFormData(prev => ({ ...prev, employeeId: employees[0].id }));
    }
  }, [employees]);

  const roleLabel = (r: string) =>
    ({
      Manager: tx('Manager', 'மேலாளர்'),
      Supervisor: tx('Supervisor', 'மேற்பார்வையாளர்'),
      Auctioneer: tx('Auctioneer', 'ஏலதாரர்'),
      Accountant: tx('Accountant', 'கணக்காளர்'),
      'Quality Checker': tx('Quality Checker', 'தர ஆய்வாளர்'),
      Worker: tx('Worker', 'தொழிலாளி'),
    } as Record<string, string>)[r] ?? r;

  const reasonLabel = (r: string) =>
    ({
      'Festival Advance': tx('Festival Advance', 'பண்டிகை அட்வான்ஸ்'),
      'Medical Emergency': tx('Medical Emergency', 'மருத்துவ அவசரம்'),
      'Family Travel': tx('Family Travel', 'குடும்பப் பயணம்'),
      Personal: tx('Personal', 'தனிப்பட்ட தேவை'),
    } as Record<string, string>)[r] ?? r;

  const accountLabel = (a: string) =>
    ({
      'Cash Drawer': tx('Cash Drawer', 'ரொக்கப் பெட்டி'),
      'HDFC Current': tx('HDFC Current', 'HDFC நடப்புக் கணக்கு'),
      'Axis Bank': tx('Axis Bank', 'Axis வங்கி'),
    } as Record<string, string>)[a] ?? a;

  const totalGiven = advances.reduce((sum, a) => sum + a.amount, 0);
  const totalRecovered = advances
    .filter(a => a.status === 'Recovered')
    .reduce((sum, a) => sum + a.amount, 0);
  const netOutstanding = totalGiven - totalRecovered;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find(e => e.id === formData.employeeId);
    if (!emp) {
      alert(tx('Please select an employee', 'பணியாளரைத் தேர்ந்தெடுக்கவும்'));
      return;
    }

    const newAdv = recordCashAdvance({
      date: new Date().toISOString().slice(0, 10),
      employeeId: emp.id,
      employeeName: emp.name,
      amount: Number(formData.amount),
      disbursementAccount: formData.disbursementAccount,
      reason: formData.reason,
      remarks: formData.remarks,
      status: 'Active',
    });

    setShowAddModal(false);
    setSelectedReceipt(newAdv);
  };

  const filteredAdvances = advances.filter(a => {
    const q = searchQuery.toLowerCase();
    return (
      a.employeeName.toLowerCase().includes(q) ||
      a.voucherNumber.toLowerCase().includes(q) ||
      a.reason.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">{t('staffAdvances')}</h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t('advancesSubtitle')}</p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-all shadow-md shadow-emerald-700/20"
        >
          <Plus className="w-4 h-4" />
          <span>{t('recordAdvance')}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-slate-500 text-xs font-bold mb-1">{t('totalAdvancesDisbursed')}</div>
          <div className="text-xl font-black text-slate-900 font-mono-numbers">
            ₹{totalGiven.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 font-medium mt-1">{tx('Across all staff', 'அனைத்துப் பணியாளர்களுக்கும்')}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-slate-500 text-xs font-bold mb-1">{t('totalRecovered')}</div>
          <div className="text-xl font-black text-emerald-800 font-mono-numbers">
            ₹{totalRecovered.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-emerald-700 font-medium mt-1">{tx('Deducted in past payrolls', 'முந்தைய சம்பளங்களில் பிடித்தம் செய்யப்பட்டது')}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-slate-500 text-xs font-bold mb-1">{t('netAdvancesOutstanding')}</div>
          <div className="text-xl font-black text-amber-900 font-mono-numbers">
            ₹{netOutstanding.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-amber-700 font-medium mt-1">
            {tx('Auto-queued for next wage run', 'அடுத்த சம்பளத்தில் தானாகப் பிடித்தம் செய்யப்படும்')}
          </div>
        </div>
      </div>

      {/* Advances Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3 items-center justify-between bg-slate-50/50">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder={tx('Search voucher, staff name, purpose...', 'சீட்டு எண், பணியாளர் பெயர், காரணம் மூலம் தேடுக...')}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-hidden focus:border-emerald-600 bg-white"
            />
          </div>
          <div className="text-xs text-slate-500 font-medium">
            {tx('Active Records', 'பதிவுகள்')}: <strong className="text-slate-900">{filteredAdvances.length}</strong>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="py-3 px-4">{tx('Voucher #', 'சீட்டு எண்')}</th>
                <th className="py-3 px-4">{tx('Disbursed Date', 'வழங்கிய தேதி')}</th>
                <th className="py-3 px-4">{tx('Staff Member', 'பணியாளர்')}</th>
                <th className="py-3 px-4">{tx('Purpose / Reason', 'காரணம்')}</th>
                <th className="py-3 px-4">{tx('Disbursement Mode', 'வழங்கிய முறை')}</th>
                <th className="py-3 px-4 text-right">{tx('Amount (₹)', 'தொகை (₹)')}</th>
                <th className="py-3 px-4 text-center">{tx('Status', 'நிலை')}</th>
                <th className="py-3 px-4 text-center">{tx('Voucher', 'சீட்டு')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAdvances.map(adv => (
                <tr key={adv.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-slate-800">{adv.voucherNumber}</td>
                  <td className="py-3 px-4 text-slate-500 font-mono">{adv.date}</td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-900">
                      {pick(adv.employeeName, employees.find(e => e.id === adv.employeeId)?.nameTamil)}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-medium text-slate-700">{reasonLabel(adv.reason)}</span>
                    {adv.remarks && (
                      <span className="block text-[10px] text-slate-400 italic">{adv.remarks}</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{accountLabel(adv.disbursementAccount)}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                    ₹{adv.amount.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        adv.status === 'Recovered'
                          ? 'bg-green-100 text-green-800 border border-green-200'
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {adv.status === 'Recovered'
                        ? tx('Recovered in Payroll', 'சம்பளத்தில் பிடித்தம் செய்யப்பட்டது')
                        : tx('Active (Pending)', 'நிலுவையில்')}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      onClick={() => setSelectedReceipt(adv)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-emerald-100 text-slate-700 hover:text-emerald-900 text-[11px] font-bold transition-colors"
                    >
                      <Printer className="w-3 h-3" />
                      <span>{tx('Voucher', 'சீட்டு')}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Disburse Cash Advance Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-emerald-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <WalletCards className="w-5 h-5" />
                <h3 className="font-extrabold text-sm">{t('recordAdvance')}</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-md text-emerald-200 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  {tx('Select Staff Member', 'பணியாளரைத் தேர்ந்தெடுக்கவும்')} <span className="text-red-500">*</span>
                </label>
                {employees.length === 0 ? (
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg text-amber-900 dark:text-amber-300 text-xs">
                    {tx(
                      'No employees registered yet. Add staff members in Workforce Employees first or click "Demo Data".',
                      'இன்னும் பணியாளர்கள் பதிவு செய்யப்படவில்லை. முதலில் பணியாளர்கள் பகுதியில் சேர்க்கவும் அல்லது "மாதிரி தரவு" அழுத்தவும்.'
                    )}
                  </div>
                ) : (
                  <select
                    required
                    value={formData.employeeId}
                    onChange={e => setFormData({ ...formData, employeeId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:border-emerald-600 font-bold"
                  >
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {pick(emp.name, emp.nameTamil)} ({emp.code} - {roleLabel(emp.role)})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  {tx('Cash Advance Amount (₹)', 'அட்வான்ஸ் தொகை (₹)')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min={100}
                  required
                  value={formData.amount}
                  onChange={e => setFormData({ ...formData, amount: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600 font-mono font-bold text-lg text-emerald-800"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">{tx('Disbursement Account', 'வழங்கும் கணக்கு')}</label>
                <select
                  value={formData.disbursementAccount}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      disbursementAccount: e.target.value as any,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600"
                >
                  <option value="Cash Drawer">{tx('Mandi Cash Drawer', 'மண்டி ரொக்கப் பெட்டி')}</option>
                  <option value="HDFC Current">{tx('HDFC Current Account', 'HDFC நடப்புக் கணக்கு')}</option>
                  <option value="Axis Bank">{tx('Axis Mandi Account', 'Axis மண்டி கணக்கு')}</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">{tx('Reason / Purpose', 'காரணம் / நோக்கம்')}</label>
                <select
                  value={formData.reason}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      reason: e.target.value as any,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600"
                >
                  <option value="Festival Advance">{tx('Festival Advance (Deepavali / Pongal)', 'பண்டிகை அட்வான்ஸ் (தீபாவளி / பொங்கல்)')}</option>
                  <option value="Medical Emergency">{tx('Medical Emergency', 'மருத்துவ அவசரம்')}</option>
                  <option value="Family Travel">{tx('Family Travel', 'குடும்பப் பயணம்')}</option>
                  <option value="Personal">{tx('Personal Loan / Advance', 'தனிப்பட்ட கடன் / அட்வான்ஸ்')}</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">{tx('Remarks (Optional)', 'குறிப்பு (விருப்பத்தேர்வு)')}</label>
                <input
                  type="text"
                  placeholder={tx('Notes for ledger entry...', 'பேரேட்டுப் பதிவுக்கான குறிப்பு...')}
                  value={formData.remarks}
                  onChange={e => setFormData({ ...formData, remarks: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold shadow-md shadow-emerald-700/20"
                >
                  {tx('Disburse & Print Voucher', 'வழங்கி சீட்டை அச்சிடு')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Advance Voucher Receipt Modal */}
      {selectedReceipt && (
        <AdvanceReceipt
          advance={selectedReceipt}
          employee={employees.find(e => e.id === selectedReceipt.employeeId)}
          profile={profile}
          onClose={() => setSelectedReceipt(null)}
        />
      )}
    </div>
  );
};
