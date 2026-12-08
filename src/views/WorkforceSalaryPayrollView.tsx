import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { PayrollRecord } from '../types';
import {
  ReceiptText,
  Calendar,
  CreditCard,
  Printer,
  CheckCircle2,
  AlertCircle,
  Coins,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  X,
} from 'lucide-react';
import { SalarySlipReceipt } from '../components/receipts/SalarySlipReceipt';

export const WorkforceSalaryPayrollView: React.FC = () => {
  const {
    t,
    tx,
    pick,
    language,
    profile,
    employees,
    attendance,
    advances,
    payrolls,
    generateMonthlyPayroll,
    processSalaryPayment,
  } = useApp();

  const [currentMonth, setCurrentMonth] = useState('2026-11');
  const [selectedSlip, setSelectedSlip] = useState<PayrollRecord | null>(null);
  const [payingRecord, setPayingRecord] = useState<PayrollRecord | null>(null);
  const [paymentAccount, setPaymentAccount] = useState<'Cash Drawer' | 'HDFC Current' | 'Axis Bank'>('Cash Drawer');

  // Generate or load payroll records for currentMonth on mount / month change
  useEffect(() => {
    generateMonthlyPayroll(currentMonth);
  }, [currentMonth, attendance, advances]);

  const monthRecords = payrolls.filter(p => p.payrollMonth === currentMonth);

  const totalGrossPayroll = monthRecords.reduce((sum, p) => sum + p.grossSalary, 0);
  const totalAdvancesDeducted = monthRecords.reduce((sum, p) => sum + p.advanceDeduction, 0);
  const totalNetDisbursement = monthRecords.reduce((sum, p) => sum + p.netSalary, 0);

  const handleConfirmPayment = () => {
    if (!payingRecord) return;
    processSalaryPayment(payingRecord.id, paymentAccount);
    setPayingRecord(null);
  };

  const roleLabel = (r: string) =>
    ({
      Manager: tx('Manager', 'மேலாளர்'),
      Supervisor: tx('Supervisor', 'மேற்பார்வையாளர்'),
      Auctioneer: tx('Auctioneer', 'ஏலதாரர்'),
      Accountant: tx('Accountant', 'கணக்காளர்'),
      'Quality Checker': tx('Quality Checker', 'தர ஆய்வாளர்'),
      Worker: tx('Worker', 'தொழிலாளி'),
    } as Record<string, string>)[r] ?? r;

  const employeeDisplayName = (employeeId: string, fallback: string) =>
    pick(fallback, employees.find(e => e.id === employeeId)?.nameTamil);

  const changeMonth = (delta: number) => {
    const [y, m] = currentMonth.split('-').map(Number);
    let newM = m + delta;
    let newY = y;
    if (newM > 12) {
      newM = 1;
      newY++;
    } else if (newM < 1) {
      newM = 12;
      newY--;
    }
    setCurrentMonth(`${newY}-${String(newM).padStart(2, '0')}`);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">{t('salaryPayrollEngine')}</h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t('payrollSubtitle')}</p>
        </div>

        {/* Month Selector */}
        <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs">
          <button
            onClick={() => changeMonth(-1)}
            className="p-1 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-mono text-xs font-black text-slate-800 px-2">
            {new Date(currentMonth + '-01').toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-US', {
              month: 'long',
              year: 'numeric',
            })}
          </span>
          <button
            onClick={() => changeMonth(1)}
            className="p-1 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-slate-500 text-xs font-bold mb-1">{tx('Monthly Gross Wage Bill', 'மாத மொத்தச் சம்பளச் செலவு')}</div>
          <div className="text-xl font-black text-slate-900 font-mono-numbers">
            ₹{totalGrossPayroll.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 font-medium mt-1">{tx('Base Wages + Overtime Pay', 'அடிப்படைச் சம்பளம் + கூடுதல் நேர ஊதியம்')}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-slate-500 text-xs font-bold mb-1">{tx('Advances Auto-Deducted', 'தானாகப் பிடித்தம் செய்த அட்வான்ஸ்')}</div>
          <div className="text-xl font-black text-purple-900 font-mono-numbers">
            ₹{totalAdvancesDeducted.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-purple-700 font-medium mt-1">{tx('Recovered into Mandi Cash', 'மண்டி ரொக்கத்தில் வரவு வைக்கப்பட்டது')}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-slate-500 text-xs font-bold mb-1">{tx('Net Salary Disbursement', 'நிகரச் சம்பளப் பட்டுவாடா')}</div>
          <div className="text-xl font-black text-emerald-800 font-mono-numbers">
            ₹{totalNetDisbursement.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-emerald-700 font-medium mt-1">{tx('Approved for Payout', 'பட்டுவாடாவுக்கு அனுமதிக்கப்பட்டது')}</div>
        </div>
      </div>

      {/* Payroll Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
            {tx('Monthly Automated Wage Roll', 'மாதச் சம்பளப் பட்டியல்')} ({monthRecords.length} {tx('Staff Members', 'பணியாளர்கள்')})
          </span>
          <span className="text-xs text-slate-500 font-medium">
            {tx('Based on 26 mandi working days & live shift attendance', '26 மண்டி வேலை நாட்கள் & தினசரி வருகையின் அடிப்படையில்')}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="py-3 px-4">{tx('Code', 'குறியீடு')}</th>
                <th className="py-3 px-4">{tx('Staff Name', 'பணியாளர் பெயர்')}</th>
                <th className="py-3 px-4">{tx('Role', 'பொறுப்பு')}</th>
                <th className="py-3 px-4 text-center">{tx('Days Worked', 'வேலை நாட்கள்')}</th>
                <th className="py-3 px-4 text-center">{tx('OT Pay', 'கூடுதல் நேர ஊதியம்')}</th>
                <th className="py-3 px-4 text-right">{tx('Gross Salary', 'மொத்தச் சம்பளம்')}</th>
                <th className="py-3 px-4 text-right">{tx('Advance Recovery', 'அட்வான்ஸ் பிடித்தம்')}</th>
                <th className="py-3 px-4 text-right">{tx('Net Payable', 'நிகரச் சம்பளம்')}</th>
                <th className="py-3 px-4 text-center">{tx('Payment Status', 'பட்டுவாடா நிலை')}</th>
                <th className="py-3 px-4 text-center">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {monthRecords.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-400">
                    {tx(
                      'No payroll records for this month. Add staff members in Workforce Employees first or click "Demo Data".',
                      'இந்த மாதத்துக்குச் சம்பளப் பதிவுகள் இல்லை. முதலில் பணியாளர்கள் பகுதியில் சேர்க்கவும் அல்லது "மாதிரி தரவு" அழுத்தவும்.'
                    )}
                  </td>
                </tr>
              ) : (
                monthRecords.map(rec => {
                  const isPaid = rec.paymentStatus === 'Processed';

                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-700">{rec.employeeCode}</td>
                      <td className="py-3 px-4 font-bold text-slate-900">{employeeDisplayName(rec.employeeId, rec.employeeName)}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-sm text-[10px] font-bold bg-slate-100 text-slate-700">
                          {roleLabel(rec.role)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-mono">
                        <span className="font-bold text-slate-800">{rec.daysPresent + rec.daysHalf * 0.5}</span>
                        <span className="text-[10px] text-slate-400 block">
                          ({tx('Present', 'வருகை')}: {rec.daysPresent}, {tx('Half Day', 'அரை நாள்')}: {rec.daysHalf}, {tx('Absent', 'விடுப்பு')}: {rec.daysAbsent})
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-emerald-800">
                        ₹{rec.overtimePay.toLocaleString()} ({rec.overtimeHours} {tx('h', 'மணி')})
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                        ₹{rec.grossSalary.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-purple-900">
                        {rec.advanceDeduction > 0 ? `(-) ₹${rec.advanceDeduction.toLocaleString()}` : '₹0'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-emerald-800 text-sm">
                        ₹{rec.netSalary.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${isPaid
                            ? 'bg-green-100 text-green-800 border border-green-200'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                            }`}
                        >
                          {isPaid ? tx('Processed', 'வழங்கப்பட்டது') : tx('Pending', 'நிலுவையில்')}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {!isPaid ? (
                            <button
                              onClick={() => setPayingRecord(rec)}
                              className="px-2.5 py-1 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] shadow-xs"
                            >
                              {tx('Pay', 'வழங்கு')}
                            </button>
                          ) : (
                            <span className="text-[10px] font-mono text-slate-400">{tx('Paid', 'வழங்கப்பட்டது')}</span>
                          )}
                          <button
                            onClick={() => setSelectedSlip(rec)}
                            className="p-1 rounded-md text-slate-600 hover:text-emerald-700 hover:bg-emerald-50"
                            title={tx('Print Official Salary Slip', 'சம்பளச் சீட்டை அச்சிடு')}
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Process Payment Modal */}
      {payingRecord && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-emerald-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                <h3 className="font-extrabold text-sm">{t('processPayment')}</h3>
              </div>
              <button
                onClick={() => setPayingRecord(null)}
                className="p-1 rounded-md text-emerald-200 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">{tx('Employee:', 'பணியாளர்:')}</span>
                  <strong className="text-slate-800">{employeeDisplayName(payingRecord.employeeId, payingRecord.employeeName)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{tx('Gross Wage:', 'மொத்தச் சம்பளம்:')}</span>
                  <span className="font-mono">₹{payingRecord.grossSalary.toLocaleString()}</span>
                </div>
                {payingRecord.advanceDeduction > 0 && (
                  <div className="flex justify-between text-purple-900 font-bold">
                    <span>{tx('Advance Recovery Deducted:', 'அட்வான்ஸ் பிடித்தம்:')}</span>
                    <span className="font-mono">(-) ₹{payingRecord.advanceDeduction.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1 border-t border-slate-200 text-sm font-black text-emerald-800">
                  <span>{tx('Net Payout Amount:', 'நிகரப் பட்டுவாடா தொகை:')}</span>
                  <span className="font-mono">₹{payingRecord.netSalary.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  {tx('Disburse From Mandi Account:', 'வழங்கும் மண்டி கணக்கு:')}
                </label>
                <select
                  value={paymentAccount}
                  onChange={e => setPaymentAccount(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-bold text-slate-900 bg-white"
                >
                  <option value="Cash Drawer">{tx('Mandi Yard Cash Drawer', 'மண்டி ரொக்கப் பெட்டி')}</option>
                  <option value="HDFC Current">{tx('HDFC Mandi Current Account', 'HDFC மண்டி நடப்புக் கணக்கு')}</option>
                  <option value="Axis Bank">{tx('Axis Agricultural Payout Account', 'Axis விவசாயப் பட்டுவாடா கணக்கு')}</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  onClick={() => setPayingRecord(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={handleConfirmPayment}
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold shadow-md shadow-emerald-700/20"
                >
                  {tx('Confirm Payout', 'பட்டுவாடாவை உறுதிசெய்')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Salary Slip Print Modal */}
      {selectedSlip && (
        <SalarySlipReceipt
          payroll={selectedSlip}
          employee={employees.find(e => e.id === selectedSlip.employeeId)}
          profile={profile}
          onClose={() => setSelectedSlip(null)}
        />
      )}
    </div>
  );
};
