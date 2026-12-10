import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import type { PaymentMode } from '../../types';
import { computePartyBalances, liveBalanceLookup } from '../../utils/ledger';

interface PartyLedgerStatementProps {
  partyType: 'Farmer' | 'Buyer';
  partyId: string;
}

const rupee = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

/**
 * Account statement for one farmer or buyer, read from the general ledger, with an inline
 * payout (farmer) / collection (buyer) form. Recording here posts to the same ledger the
 * Financial Ledger page shows, and updates the farmer's pending payout / buyer's dues.
 *
 *   Farmer: Credit = patti net payable (sale)   Debit = payout paid    Balance = still payable
 *   Buyer : Debit  = bill amount (purchase)     Credit = payment recv  Balance = still receivable
 */
export const PartyLedgerStatement: React.FC<PartyLedgerStatementProps> = ({ partyType, partyId }) => {
  const { tx, ledgerEntries, sellers, buyers, recordFarmerPayout, recordBuyerReceipt } = useApp();
  const isFarmer = partyType === 'Farmer';

  const seller = isFarmer ? sellers.find(s => s.id === partyId) : undefined;
  const buyer = !isFarmer ? buyers.find(b => b.id === partyId) : undefined;
  // Live master balance — this is what a payment can settle.
  const pending = isFarmer ? seller?.payoutBalance || 0 : buyer?.outstandingDues || 0;

  const balances = useMemo(
    () => computePartyBalances(ledgerEntries, liveBalanceLookup(sellers, buyers)),
    [ledgerEntries, sellers, buyers]
  );
  const entries = useMemo(
    () => ledgerEntries.filter(e => e.partyType === partyType && e.partyId === partyId),
    [ledgerEntries, partyType, partyId]
  );
  const totalDebit = entries.reduce((s, e) => s + e.debit, 0);
  const totalCredit = entries.reduce((s, e) => s + e.credit, 0);
  // Sale side vs payment side, named for this party.
  const billed = isFarmer ? totalCredit : totalDebit;
  const settled = isFarmer ? totalDebit : totalCredit;

  const [amount, setAmount] = useState<string>('');
  const [mode, setMode] = useState<PaymentMode>(isFarmer ? 'Cash' : 'UPI / GPay');
  const [reference, setReference] = useState('');
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(amount);
    if (!(value > 0)) {
      setError(tx('Enter an amount above zero.', 'பூஜ்ஜியத்திற்கு மேல் தொகையை உள்ளிடவும்.'));
      return;
    }
    if (value > pending) {
      setError(
        isFarmer
          ? tx(`Only ${rupee(pending)} is pending for this farmer.`, `இந்த விவசாயிக்கு ${rupee(pending)} மட்டுமே நிலுவை.`)
          : tx(`Only ${rupee(pending)} is due from this buyer.`, `இந்த வியாபாரியிடம் ${rupee(pending)} மட்டுமே பாக்கி.`)
      );
      return;
    }
    const ok = isFarmer
      ? recordFarmerPayout(partyId, value, mode, reference.trim() || undefined)
      : recordBuyerReceipt(partyId, value, mode, reference.trim() || undefined);
    if (ok) {
      setAmount('');
      setReference('');
      setError('');
    }
  };

  return (
    <div className="space-y-3 text-xs">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
          <div className="text-[10px] font-bold uppercase text-slate-500">
            {isFarmer ? tx('Patti credited', 'பட்டி வரவு') : tx('Total billed', 'மொத்த பில்')}
          </div>
          <div className="font-mono font-bold text-slate-900">{rupee(billed)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
          <div className="text-[10px] font-bold uppercase text-slate-500">
            {isFarmer ? tx('Paid out', 'பட்டுவாடா') : tx('Received', 'வசூல்')}
          </div>
          <div className="font-mono font-bold text-emerald-700">{rupee(settled)}</div>
        </div>
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-2">
          <div className="text-[10px] font-bold uppercase text-amber-700">
            {isFarmer ? tx('Pending payout', 'நிலுவை பட்டுவாடா') : tx('Outstanding dues', 'நிலுவை பாக்கி')}
          </div>
          <div className="font-mono font-black text-amber-800">{rupee(pending)}</div>
        </div>
      </div>

      {/* Record payment */}
      <form onSubmit={submit} className="rounded-lg border border-slate-200 p-2.5 space-y-2">
        <div className="font-bold text-slate-800">
          {isFarmer ? tx('Record Farmer Payout', 'விவசாயி பட்டுவாடா பதிவு') : tx('Record Buyer Collection', 'வியாபாரி வசூல் பதிவு')}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1fr_auto] gap-2">
          <div className="flex gap-1">
            <input
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={e => { setAmount(e.target.value); setError(''); }}
              placeholder={tx('Amount ₹', 'தொகை ₹')}
              className="w-full px-2 py-1.5 rounded-md border border-slate-300 font-mono font-bold"
              disabled={pending <= 0}
            />
            <button
              type="button"
              onClick={() => { setAmount(String(pending)); setError(''); }}
              disabled={pending <= 0}
              className="px-2 rounded-md border border-slate-300 text-[10px] font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
              title={tx('Fill full pending amount', 'முழு நிலுவையை நிரப்பு')}
            >
              {tx('Full', 'முழு')}
            </button>
          </div>
          <select
            value={mode}
            onChange={e => setMode(e.target.value as PaymentMode)}
            className="px-2 py-1.5 rounded-md border border-slate-300 font-bold"
            disabled={pending <= 0}
          >
            <option value="Cash">{tx('Cash', 'ரொக்கம்')}</option>
            <option value="UPI / GPay">UPI / GPay</option>
            <option value="Bank Transfer">{tx('Bank Transfer', 'வங்கி பரிமாற்றம்')}</option>
            <option value="Cheque">{tx('Cheque', 'காசோலை')}</option>
          </select>
          <input
            type="text"
            value={reference}
            onChange={e => setReference(e.target.value)}
            placeholder={tx('Reference / UTR (optional)', 'குறிப்பு / UTR (விருப்பம்)')}
            className="px-2 py-1.5 rounded-md border border-slate-300"
            disabled={pending <= 0}
          />
          <button
            type="submit"
            disabled={pending <= 0}
            className={`px-3 py-1.5 rounded-md text-white font-bold disabled:opacity-40 ${isFarmer ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-700 hover:bg-emerald-800'}`}
          >
            {isFarmer ? tx('Pay', 'செலுத்து') : tx('Collect', 'வசூல்')}
          </button>
        </div>
        {pending <= 0 && (
          <div className="text-[11px] text-slate-500">
            {isFarmer ? tx('Nothing pending for this farmer.', 'இந்த விவசாயிக்கு நிலுவை இல்லை.') : tx('No dues from this buyer.', 'இந்த வியாபாரியிடம் பாக்கி இல்லை.')}
          </div>
        )}
        {error && <div className="text-[11px] font-bold text-rose-600">{error}</div>}
      </form>

      {/* Statement */}
      <div className="rounded-lg border border-slate-200 overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
            <tr>
              <th className="px-2 py-1.5">{tx('Date', 'தேதி')}</th>
              <th className="px-2 py-1.5">{tx('Details', 'விவரம்')}</th>
              <th className="px-2 py-1.5 text-right">{tx('Debit', 'பற்று')}</th>
              <th className="px-2 py-1.5 text-right">{tx('Credit', 'வரவு')}</th>
              <th className="px-2 py-1.5 text-right">{tx('Balance', 'இருப்பு')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {entries.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-2 py-4 text-center text-slate-400 italic">
                  {tx('No ledger entries yet.', 'இன்னும் லெட்ஜர் பதிவுகள் இல்லை.')}
                </td>
              </tr>
            ) : (
              entries.map(e => (
                <tr key={e.id}>
                  <td className="px-2 py-1.5 whitespace-nowrap font-mono text-[11px] text-slate-600">{e.date}</td>
                  <td className="px-2 py-1.5">
                    <div className="text-slate-800">{e.narration}</div>
                    <div className="text-[10px] text-slate-400">{[e.voucherNumber, e.paymentMode, e.referenceNo].filter(Boolean).join(' · ')}</div>
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono text-rose-600">{e.debit ? rupee(e.debit) : '—'}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-emerald-700">{e.credit ? rupee(e.credit) : '—'}</td>
                  <td className="px-2 py-1.5 text-right font-mono font-bold text-slate-900">{rupee(balances.get(e.id) ?? 0)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
