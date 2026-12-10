import type { LedgerEntry } from '../types';

type LedgerLike = Pick<LedgerEntry, 'partyType' | 'partyId' | 'partyName' | 'debit' | 'credit' | 'paymentMode'>;

/**
 * One account per party: each farmer, each buyer, each staff member, the shop itself (Mandi)
 * and each expense head. Running balances are kept per account, never mixed.
 */
export const ledgerPartyKey = (e: Pick<LedgerEntry, 'partyType' | 'partyId' | 'partyName'>): string => {
  if (e.partyType === 'Mandi') return 'Mandi';
  return `${e.partyType}:${e.partyId || e.partyName}`;
};

/**
 * How one entry moves its party's balance, so the balance is always "what is outstanding":
 * - Buyer  : debit = goods billed (owes more), credit = payment received  → balance = receivable
 * - Farmer : credit = patti net payable,       debit = payout paid        → balance = payable
 * - Staff  : debit = advance / salary paid                                 → balance = paid out
 * - Mandi  : credit = commission & fees earned                             → balance = income
 * - Expense: debit = expense paid                                          → balance = spent
 */
export const ledgerPartyDelta = (e: LedgerLike): number => {
  if (e.partyType === 'Buyer' || e.partyType === 'Staff' || e.partyType === 'Expense') return e.debit - e.credit;
  return e.credit - e.debit;
};

/** True when real money moved (cash / bank / UPI / cheque); false for book entries on credit. */
export const isCashEntry = (e: Pick<LedgerEntry, 'paymentMode'>): boolean => e.paymentMode !== 'Credit';

/**
 * Balance of each entry's own party account after that entry. `entries` is newest-first.
 *
 * `currentBalance` (optional) returns the party's live master balance (farmer payoutBalance /
 * buyer outstandingDues) for a ledger key. When given, that party's running balances are
 * anchored to it: the newest row equals the live balance and older rows are worked back from
 * it. This covers an opening balance that was never posted as a ledger entry (seed / imported
 * data), which otherwise makes the running balance drift negative while the master shows ₹0.
 */
export const computePartyBalances = (
  entries: LedgerEntry[],
  currentBalance?: (key: string) => number | undefined
): Map<string, number> => {
  const totals = new Map<string, number>();
  const result = new Map<string, number>();
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i];
    const key = ledgerPartyKey(e);
    const next = (totals.get(key) || 0) + ledgerPartyDelta(e);
    totals.set(key, next);
    result.set(e.id, next);
  }
  if (!currentBalance) return result;

  // Opening balance per party = live balance − sum of all its ledger movements.
  const opening = new Map<string, number>();
  totals.forEach((total, key) => {
    const live = currentBalance(key);
    if (live !== undefined) opening.set(key, Math.round((live - total) * 100) / 100);
  });
  entries.forEach(e => {
    const offset = opening.get(ledgerPartyKey(e));
    if (offset) result.set(e.id, Math.round(((result.get(e.id) || 0) + offset) * 100) / 100);
  });
  return result;
};

/** Live master balance lookup for computePartyBalances (farmers and buyers only). */
export const liveBalanceLookup = (
  sellers: { id: string; payoutBalance: number }[],
  buyers: { id: string; outstandingDues: number }[]
) => {
  const map = new Map<string, number>();
  sellers.forEach(s => map.set(`Farmer:${s.id}`, s.payoutBalance || 0));
  buyers.forEach(b => map.set(`Buyer:${b.id}`, b.outstandingDues || 0));
  return (key: string) => map.get(key);
};
