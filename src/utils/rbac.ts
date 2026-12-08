import { Role } from '../types';

/**
 * One permission per sidebar page. Grouped exactly like the sidebar so the
 * Employee "Access" editor mirrors what staff will actually see.
 *
 * Keep this list in sync with the sidebar (src/components/layout/Sidebar.tsx).
 */
export interface PermissionModule {
  key: string;
  path: string;
  labelEn: string;
  labelTa: string;
}

export interface PermissionGroup {
  id: string;
  titleEn: string;
  titleTa: string;
  modules: PermissionModule[];
}

export const PERMISSION_GROUPS: PermissionGroup[] = [
  {
    id: 'overview',
    titleEn: 'Overview',
    titleTa: 'முகப்பு',
    modules: [
      { key: 'dashboard', path: '/dashboard', labelEn: 'Mandi Dashboard', labelTa: 'மண்டி முகப்பு பலகை' },
      { key: 'profile', path: '/profile', labelEn: 'Mandi Profile & Settings', labelTa: 'மண்டி சுயவிவரம் & அமைப்புகள்' },
    ],
  },
  {
    id: 'parties',
    titleEn: 'Parties & Catalog',
    titleTa: 'தரப்பினர்கள் & பொருட்கள்',
    modules: [
      { key: 'sellers', path: '/sellers', labelEn: 'Farmers (Sellers)', labelTa: 'விவசாயிகள்' },
      { key: 'buyers', path: '/buyers', labelEn: 'Buyers', labelTa: 'வியாபாரிகள்' },
      { key: 'products', path: '/products', labelEn: 'Commodities & Products', labelTa: 'விளைபொருட்கள் & ரகங்கள்' },
    ],
  },
  {
    id: 'auction',
    titleEn: 'Auction Floor',
    titleTa: 'ஏல மேடை',
    modules: [
      { key: 'auction_floor', path: '/offline', labelEn: 'Mandi Floor Auction', labelTa: 'மண்டி நேரடி தரை ஏலம்' },
      { key: 'auction_live', path: '/offline/live', labelEn: 'Live Floor Calling Desk', labelTa: 'நேரலை கூவல் மேடை' },
    ],
  },
  {
    id: 'finance',
    titleEn: 'Ledger & Reports',
    titleTa: 'கணக்கு & அறிக்கைகள்',
    modules: [
      { key: 'ledger', path: '/ledger', labelEn: 'Financial Ledger & Cash Book', labelTa: 'நிதி பேரேடு & கணக்கு ஏடு' },
      { key: 'reports_billing', path: '/reports', labelEn: 'Reports & Billing', labelTa: 'அறிக்கைகள் & பில்லிங்' },
    ],
  },
  {
    id: 'workforce',
    titleEn: 'Workforce & Staff',
    titleTa: 'பணியாளர் மேலாண்மை',
    modules: [
      { key: 'staff_employees', path: '/workforce/employee-details', labelEn: 'Employee Details', labelTa: 'பணியாளர் விவரம்' },
      { key: 'staff_attendance', path: '/workforce/attendance', labelEn: 'Daily Shift Attendance', labelTa: 'தினசரி வருகை பதிவு' },
      { key: 'staff_advances', path: '/workforce/advances', labelEn: 'Staff Cash Advances', labelTa: 'பணியாளர் முன்பணம்' },
      { key: 'staff_payroll', path: '/workforce/salary-payroll', labelEn: 'Salary & Payroll', labelTa: 'சம்பளம் & பட்டியல்' },
    ],
  },
];

export const ALL_PERMISSION_MODULES: PermissionModule[] = PERMISSION_GROUPS.flatMap(g => g.modules);
export const ALL_PERMISSION_KEYS: string[] = ALL_PERMISSION_MODULES.map(m => m.key);

/** Every employee can always open the dashboard (it is the landing page). */
export const MANDATORY_PERMISSIONS = ['dashboard'];

/** Route → permission key. Routes not listed here (e.g. the retired /online page) are denied. */
export const ROUTE_PERMISSION_MAP: Record<string, string> = Object.fromEntries(
  ALL_PERMISSION_MODULES.map(m => [m.path, m.key])
);

/** Older builds stored coarse keys; expand them to the per-page keys. */
const LEGACY_PERMISSION_MAP: Record<string, string[]> = {
  auction: ['auction_floor', 'auction_live'],
  manual_auctions: ['auction_floor', 'auction_live'],
  auctions_sale: [], // online auction page has been removed from the sidebar
  reports: ['ledger', 'reports_billing'],
  workforce: ['staff_employees', 'staff_attendance', 'staff_advances', 'staff_payroll'],
  always: [],
};

/**
 * Converts any saved permission list (old or new format) to the current per-page keys:
 * expands legacy keys, drops unknown ones, removes duplicates, and adds the dashboard.
 * Result is ordered like the sidebar.
 */
export function normalizePermissions(perms: string[] | undefined | null): string[] {
  const set = new Set<string>(MANDATORY_PERMISSIONS);
  (perms ?? []).forEach(p => {
    const expanded = LEGACY_PERMISSION_MAP[p];
    if (expanded) expanded.forEach(k => set.add(k));
    else if (ALL_PERMISSION_KEYS.includes(p)) set.add(p);
  });
  return ALL_PERMISSION_KEYS.filter(k => set.has(k));
}

/**
 * One-time upgrade for employees saved before per-page permissions existed.
 * The Profile page used to be open to everyone, so it is kept on during the upgrade;
 * after that it is an ordinary tick box.
 */
export const PERMISSION_SCHEMA_VERSION = '2';
export function migrateLegacyPermissions(perms: string[] | undefined | null): string[] {
  return normalizePermissions([...(perms ?? []), 'profile']);
}

export const ROLE_DEFAULT_PERMISSIONS: Record<Role, string[]> = {
  Manager: [...ALL_PERMISSION_KEYS],
  Supervisor: [
    'dashboard',
    'sellers',
    'buyers',
    'products',
    'auction_floor',
    'auction_live',
    'ledger',
    'reports_billing',
    'staff_employees',
    'staff_attendance',
    'staff_advances',
    'staff_payroll',
  ],
  Auctioneer: ['dashboard', 'sellers', 'products', 'auction_floor', 'auction_live'],
  Accountant: [
    'dashboard',
    'profile',
    'sellers',
    'buyers',
    'ledger',
    'reports_billing',
    'staff_employees',
    'staff_attendance',
    'staff_advances',
    'staff_payroll',
  ],
  'Quality Checker': ['dashboard', 'products'],
  Worker: ['dashboard', 'products'],
};

export function canAccessRoute(routePath: string, userPermissions: string[]): boolean {
  const required = ROUTE_PERMISSION_MAP[routePath];
  if (!required) return false;
  return normalizePermissions(userPermissions).includes(required);
}
