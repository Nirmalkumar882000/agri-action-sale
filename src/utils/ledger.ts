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

/** Balance of each entry's own party account after that entry. `entries` is newest-first. */
export const computePartyBalances = (entries: LedgerEntry[]): Map<string, number> => {
  const totals = new Map<string, number>();
  const result = new Map<string, number>();
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i];
    const key = ledgerPartyKey(e);
    const next = (totals.get(key) || 0) + ledgerPartyDelta(e);
    totals.set(key, next);
    result.set(e.id, next);
  }
  return result;
};
