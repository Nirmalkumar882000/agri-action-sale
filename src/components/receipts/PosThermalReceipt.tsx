import React, { useRef } from 'react';
import { AuctionTransaction, MandiProfile } from '../../types';
import { Printer, X } from 'lucide-react';
import { printElement } from '../../utils/printElement';
import { getInvoiceSettings } from '../../utils/invoiceSettings';
import { KvsBillBody } from './KvsBillBody';

interface PosThermalReceiptProps {
  transaction: AuctionTransaction;
  profile: MandiProfile;
  onClose: () => void;
  onSwitchFormat?: (format: 'a5' | 'pos') => void;
  /** Optional: all sale lines printed on this bill (e.g. several lots of one farmer). */
  items?: AuctionTransaction[];
  /** "seller" = farmer patti (deductions + balance); "buyer" = buyer bill (market fee + total payable). */
  variant?: 'seller' | 'buyer';
  /** Buyer village / town shown on a buyer bill. */
  partyPlace?: string;
}

export const PosThermalReceipt: React.FC<PosThermalReceiptProps> = ({
  transaction,
  profile,
  onClose,
  onSwitchFormat,
  items,
  variant,
  partyPlace,
}) => {
  const inv = getInvoiceSettings(profile, 'pos');
  // Only the bill itself is printed, on 80mm paper.
  const billRef = useRef<HTMLDivElement>(null);
  const handlePrint = () => printElement(billRef.current, { paper: '80mm', title: `POS-${transaction.billNumber}` });
  // Several sale lines can share one bill; default is just this transaction.
  const lines = items && items.length ? items : [transaction];
  return (
    <div className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Floating Toolbar */}
        <div className="no-print p-3 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              80mm Thermal POS Receipt
            </span>
            <span className="text-xs font-mono bg-slate-800 px-2 py-0.5 rounded-sm">
              #{transaction.billNumber}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {onSwitchFormat && (
              <button
                type="button"
                onClick={() => onSwitchFormat('a5')}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all border border-slate-700 cursor-pointer"
                title="Switch to A5 Sheet"
              >
                A5 Sheet
              </button>
            )}
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print POS</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 80mm thermal slip – same Commission Shop bill design as the A5 sheet */}
        <div className="overflow-y-auto p-3 sm:p-4 bg-slate-100 print-chit-container">
          <div ref={billRef} className="mx-auto w-full max-w-[80mm] bg-white px-3 py-4 shadow-sm">
            <KvsBillBody lines={lines} inv={inv} size="pos" variant={variant} partyPlace={partyPlace} />
            <div className="no-print pt-3 text-center text-[10px] text-slate-400 select-none">- - - - - - [ Cut Here ] - - - - - -</div>
          </div>
        </div>
      </div>
    </div>
  );
};
