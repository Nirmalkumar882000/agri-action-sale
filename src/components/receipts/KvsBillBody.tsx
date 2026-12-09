import React from 'react';
import { AuctionTransaction, InvoiceSettings } from '../../types';
import { invoicePhones, invoiceStatutoryLine } from '../../utils/invoiceSettings';

/**
 * The Commission Shop bill layout (matches the shop's printed bill):
 *   Ph / shop-name box / description / address
 *   எண் · தேதி, ஊர், பெயர், தார் · இலை totals
 *   ***** அளவு · தொகை *****, item lines
 *   ***** வாடகை / கூலி / மகமை / கமிஷன் *****
 *   qty · deductions · gross  ***** Balance
 * Shared by the A5 sheet and the 80mm POS slip so both always print the same design.
 */

interface KvsBillBodyProps {
  /** One or more sale lines of the same bill. */
  lines: AuctionTransaction[];
  inv: InvoiceSettings;
  size: 'a5' | 'pos';
  /**
   * "seller" (default) = farmer patti: deductions (rent/coolie/magimai/commission) and net Balance.
   * "buyer" = buyer bill: buyer name, items, market fee and total payable — no farmer deductions.
   */
  variant?: 'seller' | 'buyer';
  /** Buyer village / town (buyer bill only). */
  partyPlace?: string;
}

const isLeaf = (t: AuctionTransaction) =>
  /leaf|bundle|இலை|கட்டு/i.test(`${t.itemType || ''} ${t.unit || ''}`);

/** Short English item word printed in the line, e.g. "Leaf", "Bunch". */
const itemWord = (t: AuctionTransaction) => {
  if (isLeaf(t)) return 'Leaf';
  if (/bunch|தார்/i.test(`${t.itemType || ''} ${t.unit || ''}`)) return 'Bunch';
  return t.itemType || t.variety || '';
};

const money = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const Stars: React.FC = () => (
  <div className="overflow-hidden whitespace-nowrap select-none leading-none tracking-[0.1em] text-black" aria-hidden="true">
    {'*'.repeat(160)}
  </div>
);

export const KvsBillBody: React.FC<KvsBillBodyProps> = ({ lines, inv, size, variant = 'seller', partyPlace }) => {
  const first = lines[0];
  const isBuyerBill = variant === 'buyer';
  const sum = (pick: (t: AuctionTransaction) => number) => lines.reduce((s, t) => s + (pick(t) || 0), 0);

  const totalQty = sum(t => t.quantity);
  const gross = sum(t => t.grossAmount);
  const rent = sum(t => t.rentAmount);
  const coolie = sum(t => t.coolieAmount);
  const magimai = sum(t => t.magimaiAmount);
  const commission = sum(t => t.commissionAmount);
  const deductions = sum(t => t.totalDeductions);
  const balance = sum(t => t.netFarmerPayable);
  // Buyer side: what the buyer pays = goods value + market fee
  const buyerTotal = sum(t => t.buyerTotalBilled || t.grossAmount);
  const marketFee = Math.max(0, buyerTotal - gross);
  const bunchQty = sum(t => (isLeaf(t) ? 0 : t.quantity));
  const leafQty = sum(t => (isLeaf(t) ? t.quantity : 0));

  // A farmer's produce can be sold to several buyers; show who bought each line when that happens.
  const multiBuyer = new Set(lines.map(l => l.buyerId || l.buyerTradeName || l.buyerName)).size > 1;
  const billNos = Array.from(new Set(lines.map(l => l.billNumber).filter(Boolean))).join(', ');

  const phones = invoicePhones(inv);
  const statutory = invoiceStatutoryLine(inv);
  const pos = size === 'pos';

  // Font scale per paper size
  const t = pos
    ? { base: 'text-[11px]', small: 'text-[10px]', head: 'text-[12px]', logo: 'text-lg px-4', big: 'text-[12px]', gap: 'space-y-1.5', items: 'min-h-[40px]' }
    : { base: 'text-[13px]', small: 'text-[12px]', head: 'text-[15px]', logo: 'text-2xl px-6', big: 'text-[15px]', gap: 'space-y-2', items: 'min-h-[110px]' };

  // Deductions and totals share one 3-column grid so the numbers line up like the printed bill.
  const grid = 'grid grid-cols-[45%_25%_30%] items-baseline';

  return (
    <div className={`bg-white text-black font-mono ${t.base} leading-snug ${t.gap}`}>
      {/* Phone */}
      {phones && <div className={`text-right font-bold ${t.head}`}>Ph:{phones}</div>}

      {/* Logo box */}
      {inv.logoText && (
        <div className="text-center">
          <span className={`inline-block border-2 border-black rounded-[3px] py-0.5 font-black ${inv.logoText.length > 8 ? 'tracking-[0.1em]' : 'tracking-[0.25em]'} ${t.logo}`}>
            {inv.logoText}
          </span>
        </div>
      )}

      {/* Description & address */}
      {(inv.descriptionTamil || inv.description || inv.addressTamil || inv.address) && (
        <div className={`text-center font-tamil ${t.head} leading-snug`}>
          {(inv.descriptionTamil || inv.description) && <div>{inv.descriptionTamil || inv.description}</div>}
          {(inv.addressTamil || inv.address) && <div>{inv.addressTamil || inv.address}</div>}
        </div>
      )}
      {(statutory || (inv.showEmail && inv.email)) && (
        <div className={`text-center ${t.small}`}>{[statutory, inv.showEmail ? inv.email : ''].filter(Boolean).join(' • ')}</div>
      )}
      {inv.heading && <div className={`text-center font-bold tracking-widest ${t.small}`}>{inv.heading}</div>}

      {/* Bill no & date */}
      <div className="flex justify-between font-bold pt-1">
        <span><span className="font-tamil">எண்</span>&nbsp; {billNos || first.billNumber}</span>
        <span><span className="font-tamil">தேதி</span>&nbsp; {first.date}</span>
      </div>

      {/* Town / name — the farmer on a patti, the buyer on a buyer bill */}
      <div className="grid grid-cols-[auto_1fr] gap-x-3 font-bold">
        <span className="font-tamil">ஊர்</span>
        <span>{isBuyerBill ? partyPlace || '—' : first.sellerVillage}</span>
        <span className="font-tamil">பெயர்</span>
        <span>
          {isBuyerBill
            ? [first.buyerTradeName || first.buyerName, first.buyerPaddle ? `(${first.buyerPaddle})` : ''].filter(Boolean).join(' ')
            : first.sellerName}
        </span>
      </div>

      {/* Bunch / leaf totals */}
      <div className="flex justify-between font-bold">
        <span><span className="font-tamil">தார்</span>{bunchQty > 0 && <>&nbsp;&nbsp;{bunchQty}</>}</span>
        <span><span className="font-tamil">இலை</span>{leafQty > 0 && <>&nbsp;&nbsp;&nbsp;{leafQty}</>}</span>
      </div>

      <Stars />
      <div className="flex justify-between font-tamil">
        <span>அளவு</span>
        <span>தொகை</span>
      </div>
      <Stars />

      {/* Item lines */}
      <div className={t.items}>
        {lines.map(l => (
          <div key={l.id} className="grid grid-cols-[25%_50%_25%] py-0.5">
            <span>{l.quantity}</span>
            <span className="min-w-0">
              {itemWord(l)}
              {(isBuyerBill || multiBuyer) && l.ratePerUnit ? <> @{l.ratePerUnit}</> : null}
              {!isBuyerBill && multiBuyer && (
                <span className={`block truncate ${t.small}`}>
                  {[l.buyerPaddle, l.buyerTradeName || l.buyerName].filter(Boolean).join(' · ')}
                </span>
              )}
            </span>
            <span className="text-right">{money(l.grossAmount)}</span>
          </div>
        ))}
      </div>

      <Stars />

      {isBuyerBill ? (
        <>
          {/* Buyer bill: goods value + market fee = total payable (farmer deductions never shown here) */}
          <div className={`${grid} font-bold ${t.big}`}>
            <span>{totalQty}</span>
            <span className="text-right font-tamil">சரக்கு மதிப்பு</span>
            <span className="text-right">{money(gross)}</span>
          </div>
          {marketFee > 0 && (
            <div className={`${grid} ${t.big}`}>
              <span />
              <span className="text-right font-tamil">சந்தை கட்டணம்</span>
              <span className="text-right">{money(marketFee)}</span>
            </div>
          )}
          <Stars />
          <div className={`flex justify-between font-black ${t.big}`}>
            <span>Total</span>
            <span>{money(buyerTotal)}</span>
          </div>
        </>
      ) : (
      <>
      {/* Deductions */}
      <div className={pos ? 'space-y-0.5' : 'space-y-1.5'}>
        {[
          ['வாடகை', rent],
          ['கூலி', coolie],
          ['மகமை', magimai],
          ['கமிஷன்', commission],
        ].map(([label, value]) => (
          <div key={label as string} className={`${grid} ${t.big}`}>
            <span className="text-right pr-4 font-tamil">{label}</span>
            <span className="text-right">{money(value as number)}</span>
            <span />
          </div>
        ))}
      </div>

      <Stars />

      {/* Totals: qty · deductions · gross */}
      <div className={`${grid} font-black ${t.big}`}>
        <span>{totalQty}</span>
        <span className="text-right">{money(deductions)}</span>
        <span className="text-right">{money(gross)}</span>
      </div>

      <Stars />

      {/* Balance */}
      <div className={`flex justify-between font-black ${t.big}`}>
        <span>Balance</span>
        <span>{money(balance)}</span>
      </div>
      </>
      )}

      {inv.showSignatures && (
        <div className={`pt-4 flex justify-between ${t.small}`}>
          <span className="border-t border-black pt-1 px-2">Buyer Sign</span>
          <span className="border-t border-black pt-1 px-2">For {inv.title}</span>
        </div>
      )}
      {(inv.footerNote || inv.footerNoteTamil) && (
        <div className={`text-center pt-1 ${t.small}`}>
          {inv.footerNote}
          {inv.footerNote && inv.footerNoteTamil ? ' / ' : ''}
          <span className="font-tamil">{inv.footerNoteTamil}</span>
        </div>
      )}
    </div>
  );
};
