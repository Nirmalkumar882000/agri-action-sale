import { InvoiceSettings, MandiProfile } from '../types';

/**
 * Invoice header/footer details for every printed bill.
 * Values saved in Profile → "Invoice & Bill Settings" win; anything not set yet
 * falls back to the main business identity, so older saved profiles keep working.
 */
export const getInvoiceSettings = (profile: MandiProfile): InvoiceSettings => {
  const [primaryPhone = '', ...otherPhones] = (profile.phone || '').split('/').map(p => p.trim());
  const defaults: InvoiceSettings = {
    logoText: (profile.shopName || 'KVS').split(/\s+/)[0],
    title: profile.shopName,
    titleTamil: profile.shopNameTamil,
    description: profile.tagline,
    descriptionTamil: profile.taglineTamil,
    address: profile.marketLocation,
    addressTamil: profile.marketLocationTamil,
    city: (profile.marketLocation || '').split(',').pop()?.trim() || '',
    phone: primaryPhone,
    altPhone: otherPhones.join(' / '),
    email: profile.email,
    gstin: profile.gstin,
    licenseNo: profile.mandiLicenseNo,
    showAltPhone: false,
    showEmail: false,
    showGstin: false,
    showLicense: false,
    showSignatures: false,
    posSlipHeading: '** POS SALE SLIP / மண்டி சீட்டு **',
    a4InvoiceHeading: 'Tax Invoice / Chit',
    footerNote: 'Thank You! Visit Again.',
    footerNoteTamil: 'நன்றி! மீண்டும் வருக.',
  };
  const saved = profile.invoice || {};
  const merged = { ...defaults };
  (Object.keys(saved) as (keyof InvoiceSettings)[]).forEach(key => {
    const v = saved[key];
    if (v !== undefined && v !== null) (merged as any)[key] = v;
  });
  return merged;
};

/** "Ph: 0462-2332710 / 94431 82910" style phone line honouring the alt-phone toggle. */
export const invoicePhones = (inv: InvoiceSettings): string =>
  [inv.phone, inv.showAltPhone ? inv.altPhone : ''].filter(Boolean).join(' / ');

/** Optional "GSTIN: … • Lic: …" line; empty string when both are hidden. */
export const invoiceStatutoryLine = (inv: InvoiceSettings): string =>
  [inv.showGstin && inv.gstin ? `GSTIN: ${inv.gstin}` : '', inv.showLicense && inv.licenseNo ? `Lic: ${inv.licenseNo}` : '']
    .filter(Boolean)
    .join(' • ');
