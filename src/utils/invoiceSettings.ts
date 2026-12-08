import { BillDesignKey, InvoiceSettings, MandiProfile } from '../types';

/**
 * Bill design resolution, in layers:
 *   Business Identity  →  "All bills" (profile.invoice)  →  one bill (profile.billDesigns[bill])
 * Each layer stores only what differs from the layer below, so un-edited values keep following it.
 */

export const BILL_DESIGNS: { key: BillDesignKey; labelEn: string; labelTa: string; hintEn: string; hintTa: string }[] = [
  { key: 'a5', labelEn: 'A5 Sale Sheet', labelTa: 'A5 விற்பனை தாள்', hintEn: 'Auction bill printed on A5 paper', hintTa: 'A5 தாளில் அச்சிடும் ஏல பில்' },
  { key: 'pos', labelEn: 'POS Slip (80mm)', labelTa: 'POS சீட்டு (80mm)', hintEn: 'Thermal printer sale slip', hintTa: 'தெர்மல் பிரிண்டர் சீட்டு' },
  { key: 'a4', labelEn: 'A4 Invoice', labelTa: 'A4 விலைப்பட்டியல்', hintEn: 'Full-page invoice in Reports', hintTa: 'அறிக்கைகளில் முழுப் பக்க விலைப்பட்டியல்' },
  { key: 'patti', labelEn: 'Farmer Patti', labelTa: 'விவசாயி பட்டி', hintEn: 'Farmer settlement statement', hintTa: 'விவசாயி தீர்வு அறிக்கை' },
  { key: 'advance', labelEn: 'Staff Advance Voucher', labelTa: 'பணியாளர் அட்வான்ஸ் ரசீது', hintEn: 'Cash advance given to staff', hintTa: 'பணியாளருக்கு வழங்கிய முன்பணம்' },
  { key: 'salary', labelEn: 'Salary Slip', labelTa: 'சம்பள சீட்டு', hintEn: 'Monthly salary disbursement', hintTa: 'மாதாந்திர சம்பள வழங்கல்' },
  { key: 'report', labelEn: 'Report PDF Header', labelTa: 'அறிக்கை PDF தலைப்பு', hintEn: 'Seller / buyer / agent report PDFs', hintTa: 'விவசாயி / வியாபாரி / முகவர் அறிக்கைகள்' },
];

/** Fields each bill actually prints – used to show only the relevant inputs per bill. */
export const BILL_FIELDS: Record<BillDesignKey, (keyof InvoiceSettings)[]> = {
  a5: ['logoText', 'title', 'descriptionTamil', 'description', 'addressTamil', 'address', 'phone', 'altPhone', 'email', 'gstin', 'licenseNo', 'heading', 'footerNote', 'footerNoteTamil'],
  pos: ['title', 'descriptionTamil', 'description', 'addressTamil', 'address', 'phone', 'altPhone', 'email', 'gstin', 'licenseNo', 'heading', 'footerNote', 'footerNoteTamil'],
  a4: ['title', 'titleTamil', 'description', 'descriptionTamil', 'address', 'addressTamil', 'phone', 'altPhone', 'email', 'gstin', 'licenseNo', 'heading'],
  patti: ['title', 'titleTamil', 'address', 'phone', 'altPhone', 'email', 'gstin', 'licenseNo', 'heading', 'footerNote', 'footerNoteTamil'],
  advance: ['title', 'titleTamil', 'address', 'phone', 'altPhone', 'email', 'gstin', 'licenseNo', 'heading', 'footerNote', 'footerNoteTamil'],
  salary: ['title', 'titleTamil', 'address', 'phone', 'altPhone', 'email', 'gstin', 'licenseNo', 'heading', 'footerNote', 'footerNoteTamil'],
  report: ['title', 'titleTamil', 'city', 'address', 'addressTamil', 'phone', 'altPhone'],
};

/** Whether the on/off switches apply to a bill. */
export const BILL_HAS_SIGNATURES: Record<BillDesignKey, boolean> = {
  a5: true, pos: true, a4: false, patti: true, advance: true, salary: true, report: false,
};

const BILL_HEADINGS: Record<BillDesignKey, string> = {
  a5: '',
  pos: '', // Commission Shop bill design has no heading band; add one per bill if needed
  a4: 'Tax Invoice / Chit',
  patti: '** FARMER SETTLEMENT PATTI / உழவர் விற்பனை பட்டி **',
  advance: '** STAFF ADVANCE VOUCHER / அட்வான்ஸ் ரசீது **',
  salary: '** SALARY DISBURSEMENT SLIP / சம்பள சீட்டு **',
  report: '',
};

const assignDefined = (target: InvoiceSettings, source?: Partial<InvoiceSettings>) => {
  if (!source) return target;
  (Object.keys(source) as (keyof InvoiceSettings)[]).forEach(key => {
    const v = source[key];
    if (v !== undefined && v !== null) (target as any)[key] = v;
  });
  return target;
};

/** Values straight from the Business Identity (no custom invoice settings). */
const identityDefaults = (profile: MandiProfile): InvoiceSettings => {
  const [primaryPhone = '', ...otherPhones] = (profile.phone || '').split('/').map(p => p.trim());
  return {
    logoText: profile.shopName || 'COMMISSION SHOP',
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
    heading: '',
    posSlipHeading: BILL_HEADINGS.pos,
    a4InvoiceHeading: BILL_HEADINGS.a4,
    // The KVS bill ends at "Balance"; a footer can be added in Invoice & Bill Settings.
    footerNote: '',
    footerNoteTamil: '',
  };
};

/** What a bill gets from "All bills" before its own overrides. */
export const getInheritedSettings = (profile: MandiProfile, bill?: BillDesignKey): InvoiceSettings => {
  const common = assignDefined(identityDefaults(profile), profile.invoice);
  if (!bill) return identityDefaults(profile);
  return {
    ...common,
    // Older saved POS/A4 headings still apply until a per-bill heading is set.
    heading: bill === 'pos' ? common.posSlipHeading : bill === 'a4' ? common.a4InvoiceHeading : BILL_HEADINGS[bill],
    // Staff vouchers have always carried signature lines.
    showSignatures: bill === 'advance' || bill === 'salary' ? true : common.showSignatures,
    // A footer set under "All bills" is meant for sale bills; staff/report bills start blank.
    ...(bill === 'a5' || bill === 'pos' ? {} : { footerNote: '', footerNoteTamil: '' }),
  };
};

/** Final settings for printing. Pass the bill to apply that bill's own design. */
export const getInvoiceSettings = (profile: MandiProfile, bill?: BillDesignKey): InvoiceSettings => {
  const inherited = getInheritedSettings(profile, bill);
  if (!bill) return assignDefined(inherited, profile.invoice);
  return assignDefined({ ...inherited }, profile.billDesigns?.[bill]);
};

/** Fields that are taken from the Business Identity until the user types a custom value. */
export const LINKED_INVOICE_FIELDS: (keyof InvoiceSettings)[] = [
  'logoText', 'title', 'titleTamil', 'description', 'descriptionTamil', 'address', 'addressTamil',
  'city', 'phone', 'altPhone', 'email', 'gstin', 'licenseNo',
];

/** Values the common settings would use with no custom overrides. */
export const getInvoiceDefaults = (profile: MandiProfile): InvoiceSettings => identityDefaults(profile);

const diffAgainst = (base: InvoiceSettings, overrides?: Partial<InvoiceSettings>): Partial<InvoiceSettings> => {
  const out: Partial<InvoiceSettings> = {};
  // Walk the base keys (fixed order) so equal settings always serialise identically.
  (Object.keys(base) as (keyof InvoiceSettings)[]).forEach(key => {
    const v = overrides?.[key];
    if (v !== undefined && v !== null && v !== base[key]) (out as any)[key] = v;
  });
  return out;
};

/** Common ("All bills") overrides that really differ from the Business Identity. */
export const normalizeInvoiceOverrides = (profile: MandiProfile): Partial<InvoiceSettings> =>
  diffAgainst(identityDefaults(profile), profile.invoice);

/** Per-bill overrides that really differ from what the bill inherits; empty bills are dropped. */
export const normalizeBillDesigns = (profile: MandiProfile): MandiProfile['billDesigns'] => {
  const withCommon = { ...profile, invoice: normalizeInvoiceOverrides(profile) };
  const out: NonNullable<MandiProfile['billDesigns']> = {};
  BILL_DESIGNS.forEach(({ key }) => {
    const diff = diffAgainst(getInheritedSettings(withCommon, key), profile.billDesigns?.[key]);
    if (Object.keys(diff).length) out[key] = diff;
  });
  return out;
};

/** Profile with both override layers cleaned – use before saving or comparing. */
export const normalizeProfileDesigns = (profile: MandiProfile): MandiProfile => ({
  ...profile,
  invoice: normalizeInvoiceOverrides(profile),
  billDesigns: normalizeBillDesigns(profile),
});

/** "0462-2332710 / 94431 82910" style phone line honouring the alt-phone toggle. */
export const invoicePhones = (inv: InvoiceSettings): string =>
  [inv.phone, inv.showAltPhone ? inv.altPhone : ''].filter(Boolean).join(' / ');

/** Optional "GSTIN: … • Lic: …" line; empty string when both are hidden. */
export const invoiceStatutoryLine = (inv: InvoiceSettings): string =>
  [inv.showGstin && inv.gstin ? `GSTIN: ${inv.gstin}` : '', inv.showLicense && inv.licenseNo ? `Lic: ${inv.licenseNo}` : '']
    .filter(Boolean)
    .join(' • ');
