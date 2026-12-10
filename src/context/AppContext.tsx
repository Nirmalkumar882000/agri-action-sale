import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  Role,
  Language,
  Seller,
  Buyer,
  Product,
  InwardLot,
  AuctionTransaction,
  OnlineAuction,
  OnlineBid,
  Employee,
  AttendanceRecord,
  CashAdvance,
  PayrollRecord,
  MandiProfile,
  NotificationItem,
  LedgerEntry,
  MandiExpense,
  PaymentMode,
  SmsLogEntry,
  WhatsAppLogEntry,
} from '../types';
import {
  INITIAL_MANDI_PROFILE,
  INITIAL_SELLERS,
  INITIAL_BUYERS,
  INITIAL_PRODUCTS,
  INITIAL_INWARD_LOTS,
  INITIAL_AUCTION_TRANSACTIONS,
  INITIAL_ONLINE_AUCTIONS,
  INITIAL_EMPLOYEES,
  INITIAL_ATTENDANCE,
  INITIAL_ADVANCES,
  INITIAL_LEDGER_ENTRIES,
  INITIAL_MANDI_EXPENSES,
  INITIAL_SMS_LOGS,
  INITIAL_WHATSAPP_LOGS,
} from '../utils/mockData';
import { ledgerPartyKey, ledgerPartyDelta } from '../utils/ledger';
import {
  ROLE_DEFAULT_PERMISSIONS,
  canAccessRoute,
  normalizePermissions,
  migrateLegacyPermissions,
  PERMISSION_SCHEMA_VERSION,
} from '../utils/rbac';
import { translations, localizeBilingual } from '../utils/i18n';

interface AppContextType {
  // Theme & Appearance
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;

  // Loader & Progress
  isLoading: boolean;
  loadingMessage: string;

  // Localization & Role
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  /** Inline translation: returns `en` in English mode, `ta` in Tamil mode. */
  tx: (en: string, ta: string) => string;
  /** Picks the Tamil data field when in Tamil mode (falls back to English if empty). */
  pick: (en: string | undefined | null, ta?: string | null) => string;
  /** Localizes bilingual values like "Bunch (தார்)" to the active language only. */
  lu: (value: string | undefined | null) => string;
  activeRole: Role;
  setActiveRole: (role: Role) => void;
  activeBranch: string;
  setActiveBranch: (branch: string) => void;
  currentUser: Employee;
  hasPermission: (route: string) => boolean;

  // Profile
  profile: MandiProfile;
  updateProfile: (profile: MandiProfile) => void;

  // Sellers (Banana Farmers)
  sellers: Seller[];
  addSeller: (seller: Omit<Seller, 'id' | 'createdAt'>) => Seller;
  updateSeller: (seller: Seller) => void;

  // Buyers (Wholesale Traders)
  buyers: Buyer[];
  addBuyer: (buyer: Omit<Buyer, 'id' | 'createdAt'>) => Buyer;
  updateBuyer: (buyer: Buyer) => void;

  // Products (Banana & Leaves Varieties)
  products: Product[];
  addProduct: (product: Omit<Product, 'id'>) => Product;
  updateProduct: (product: Product) => void;
  deleteProduct: (productId: string) => void;

  // Inward Lots
  lots: InwardLot[];
  addInwardLot: (lot: Omit<InwardLot, 'id'>) => InwardLot;
  updateLotStatus: (lotId: string, status: InwardLot['status'], shed?: string) => void;

  // Mandi Floor Auction Engine
  transactions: AuctionTransaction[];
  completeFloorAuctionLot: (payload: {
    lot: InwardLot;
    weighedQuantity: number;
    winningRate: number;
    /** Total sale price for the whole quantity. When set, it is the gross amount and the per-unit rate is derived from it. */
    totalAmount?: number;
    buyer: Buyer;
  }) => AuctionTransaction;
  /** Edit a saved floor bill (qty / total / buyer). Stock, dues, payout and ledger are adjusted by the difference. */
  updateFloorAuctionTransaction: (
    txnId: string,
    changes: { quantity: number; totalAmount: number; buyer: Buyer }
  ) => AuctionTransaction | null;
  /** Cancel a saved floor bill and return its quantity to the lot so it is pending auction again. */
  revertFloorAuctionTransaction: (txnId: string) => boolean;

  // Online Digital Auction Engine
  onlineAuctions: OnlineAuction[];
  createOnlineAuction: (payload: {
    lot: InwardLot;
    reservePrice: number;
    durationMinutes: number;
  }) => void;
  placeOnlineBid: (auctionId: string, amount: number, bidder: Buyer) => void;
  toggleAutoBidding: (auctionId: string) => void;
  completeDigitalAuctionLot: (auctionId: string) => AuctionTransaction | null;

  // Settlements & Payments
  settleFarmerPayout: (sellerId: string, amount?: number, paymentMode?: string) => void;
  recordBuyerPayment: (buyerId: string, amount: number, paymentMode?: string) => void;

  // Financial Ledger & Expenses
  ledgerEntries: LedgerEntry[];
  mandiExpenses: MandiExpense[];
  addLedgerEntry: (entry: Omit<LedgerEntry, 'id' | 'voucherNumber' | 'createdAt' | 'runningBalance'>) => LedgerEntry;
  recordFarmerPayout: (sellerId: string, amount: number, paymentMode?: PaymentMode, reference?: string, remarks?: string) => boolean;
  recordBuyerReceipt: (buyerId: string, amount: number, paymentMode?: PaymentMode, reference?: string, remarks?: string) => boolean;
  recordMandiExpense: (expense: Omit<MandiExpense, 'id' | 'voucherNo'>) => MandiExpense;

  // Workforce & Staff
  employees: Employee[];
  addEmployee: (emp: Omit<Employee, 'id'>) => void;
  updateEmployee: (emp: Employee) => void;
  resetEmployeePassword: (empId: string, newPass: string) => void;

  // Attendance
  attendance: AttendanceRecord[];
  markAttendance: (record: Omit<AttendanceRecord, 'id' | 'updatedAt'>) => void;
  markAllPresentForDate: (date: string, branch: string) => void;

  // Staff Advances
  advances: CashAdvance[];
  recordCashAdvance: (advance: Omit<CashAdvance, 'id' | 'voucherNumber'>) => CashAdvance;

  // Payroll
  payrolls: PayrollRecord[];
  generateMonthlyPayroll: (monthStr: string) => PayrollRecord[];
  processSalaryPayment: (payrollId: string, paymentMethod: string, remarks?: string) => void;

  // Notifications
  notifications: NotificationItem[];
  addNotification: (title: string, message: string, type?: NotificationItem['type'], titleTa?: string, messageTa?: string) => void;
  markNotificationRead: (id: string) => void;

  // Messaging & Dispatch Logs
  smsLogs: SmsLogEntry[];
  addSmsLog: (entry: Omit<SmsLogEntry, 'id'>) => SmsLogEntry;
  whatsAppLogs: WhatsAppLogEntry[];
  addWhatsAppLog: (entry: Omit<WhatsAppLogEntry, 'id'>) => WhatsAppLogEntry;

  // System
  resetAllDemoData: () => void;
  loadDemoData: () => void;
  clearAllData: () => void;
  /** Add the default farmers (skips codes that already exist). Balances start at zero. */
  loadDefaultSellers: () => void;
  /** Add the default buyers (skips codes / paddles that already exist). Dues start at zero. */
  loadDefaultBuyers: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

function getStorage<T>(key: string, initial: T): T {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : initial;
  } catch {
    return initial;
  }
}

function setStorage<T>(key: string, val: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {
    console.error('Storage write error', e);
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Theme state
  const [theme, setThemeState] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('kvs_theme');
      if (saved === 'dark' || saved === 'light') return saved;
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
    } catch { }
    return 'light';
  });

  // Loader state
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');

  // Sync theme with DOM and localStorage
  useEffect(() => {
    try {
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      localStorage.setItem('kvs_theme', theme);
    } catch (e) {
      console.error('Theme sync error', e);
    }
  }, [theme]);

  const toggleTheme = () => {
    setThemeState(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  const setTheme = (t: 'light' | 'dark') => {
    setThemeState(t);
  };

  const [language, setLanguageState] = useState<Language>(() => getStorage('kvs_lang', 'ta'));
  const [activeRole, setActiveRoleState] = useState<Role>(() => getStorage('kvs_role', 'Manager'));
  const [activeBranch, setActiveBranchState] = useState<string>(() =>
    getStorage('kvs_branch', INITIAL_MANDI_PROFILE.activeBranch)
  );

  const [profile, setProfileState] = useState<MandiProfile>(() => {
    // One-time rename: replace the old "KVS" shop name saved in this browser with "Commission Shop".
    const stored = getStorage<MandiProfile>('kvs_profile', INITIAL_MANDI_PROFILE);
    const json = JSON.stringify(stored);
    if (!/KVS|கேவிஎஸ்|கே\.வி\.எஸ்/.test(json)) return stored;
    const renamed = JSON.parse(
      json
        .replace(/KVS TRADERS|KVS Traders/g, 'COMMISSION SHOP')
        .replace(/கேவிஎஸ் டிரேடர்ஸ்|கே\.வி\.எஸ் டிரேடர்ஸ்/g, 'கமிஷன் கடை')
        .replace(/"KVS"/g, '"COMMISSION SHOP"')
        .replace(/\bKVS\b/g, 'Commission Shop')
        .replace(/கேவிஎஸ்|கே\.வி\.எஸ்/g, 'கமிஷன் கடை')
    ) as MandiProfile;
    setStorage('kvs_profile', renamed);
    return renamed;
  });
  const [sellers, setSellersState] = useState<Seller[]>(() =>
    getStorage('kvs_sellers', INITIAL_SELLERS)
  );
  const [buyers, setBuyersState] = useState<Buyer[]>(() =>
    getStorage('kvs_buyers', INITIAL_BUYERS)
  );
  const [products, setProductsState] = useState<Product[]>(() =>
    getStorage('kvs_products', INITIAL_PRODUCTS)
  );
  const [lots, setLotsState] = useState<InwardLot[]>(() =>
    getStorage('kvs_lots', INITIAL_INWARD_LOTS)
  );
  const [transactions, setTransactionsState] = useState<AuctionTransaction[]>(() =>
    getStorage('kvs_txs', INITIAL_AUCTION_TRANSACTIONS)
  );
  const [onlineAuctions, setOnlineAuctionsState] = useState<OnlineAuction[]>(() =>
    getStorage('kvs_online_auctions', INITIAL_ONLINE_AUCTIONS)
  );
  // Permissions are normalised on load so employees saved with the old coarse keys
  // ("auction", "reports", "workforce") are upgraded to the per-page keys.
  const [employees, setEmployeesState] = useState<Employee[]>(() => {
    const stored = getStorage<Employee[]>('kvs_employees', INITIAL_EMPLOYEES);
    const needsMigration = getStorage<string>('kvs_perm_schema', '1') !== PERMISSION_SCHEMA_VERSION;
    const upgraded = stored.map(e => ({
      ...e,
      permissions: needsMigration && stored !== INITIAL_EMPLOYEES
        ? migrateLegacyPermissions(e.permissions)
        : normalizePermissions(e.permissions),
    }));
    if (needsMigration) {
      setStorage('kvs_employees', upgraded);
      setStorage('kvs_perm_schema', PERMISSION_SCHEMA_VERSION);
    }
    return upgraded;
  });
  const [attendance, setAttendanceState] = useState<AttendanceRecord[]>(() =>
    getStorage('kvs_attendance', INITIAL_ATTENDANCE)
  );
  const [advances, setAdvancesState] = useState<CashAdvance[]>(() =>
    getStorage('kvs_advances', INITIAL_ADVANCES)
  );
  const [payrolls, setPayrollsState] = useState<PayrollRecord[]>(() =>
    getStorage('kvs_payrolls', [])
  );
  const [ledgerEntries, setLedgerEntriesState] = useState<LedgerEntry[]>(() =>
    getStorage('kvs_ledger_entries', INITIAL_LEDGER_ENTRIES)
  );
  const [mandiExpenses, setMandiExpensesState] = useState<MandiExpense[]>(() =>
    getStorage('kvs_mandi_expenses', INITIAL_MANDI_EXPENSES)
  );

  // Always-current copy of the ledger. Several entries can be posted in the same click
  // (sale → buyer + farmer + commission, or payout right after a sale); reading the
  // render-time `ledgerEntries` would make each write overwrite the previous one.
  const ledgerRef = useRef<LedgerEntry[]>(ledgerEntries);
  const setLedgerEntries = (data: LedgerEntry[]) => {
    ledgerRef.current = data;
    setLedgerEntriesState(data);
    setStorage('kvs_ledger_entries', data);
  };

  const setMandiExpenses = (data: MandiExpense[]) => {
    setMandiExpensesState(data);
    setStorage('kvs_mandi_expenses', data);
  };

  const [smsLogs, setSmsLogsState] = useState<SmsLogEntry[]>(() =>
    getStorage('kvs_sms_logs', INITIAL_SMS_LOGS)
  );
  const setSmsLogs = (data: SmsLogEntry[]) => {
    setSmsLogsState(data);
    setStorage('kvs_sms_logs', data);
  };
  const addSmsLog = (entry: Omit<SmsLogEntry, 'id'>) => {
    const newEntry: SmsLogEntry = {
      id: 'sms-' + Date.now(),
      ...entry,
    };
    const updated = [newEntry, ...smsLogs];
    setSmsLogs(updated);
    return newEntry;
  };

  const [whatsAppLogs, setWhatsAppLogsState] = useState<WhatsAppLogEntry[]>(() =>
    getStorage('kvs_whatsapp_logs', INITIAL_WHATSAPP_LOGS)
  );
  const setWhatsAppLogs = (data: WhatsAppLogEntry[]) => {
    setWhatsAppLogsState(data);
    setStorage('kvs_whatsapp_logs', data);
  };
  const addWhatsAppLog = (entry: Omit<WhatsAppLogEntry, 'id'>) => {
    const newEntry: WhatsAppLogEntry = {
      id: 'wa-' + Date.now(),
      ...entry,
    };
    const updated = [newEntry, ...whatsAppLogs];
    setWhatsAppLogs(updated);
    return newEntry;
  };

  const [notifications, setNotificationsState] = useState<NotificationItem[]>(() =>
    getStorage('kvs_notifications', [
      {
        id: 'n-1',
        title: 'Commission Shop Operating Desk',
        message: 'Floor auction desk is ready for banana & leaf trading.',
        titleTa: 'கமிஷன் கடை செயல்பாட்டு மேடை',
        messageTa: 'வாழை & இலை வியாபாரத்திற்கு தரை ஏல மேடை தயார்.',
        type: 'info',
        timestamp: '08:00 AM',
        read: false,
      },
    ])
  );

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    setStorage('kvs_lang', lang);
  };

  const setActiveRole = (role: Role) => {
    setActiveRoleState(role);
    setStorage('kvs_role', role);
  };

  const setActiveBranch = (branch: string) => {
    setActiveBranchState(branch);
    setStorage('kvs_branch', branch);
  };

  const updateProfile = (p: MandiProfile) => {
    setProfileState(p);
    setStorage('kvs_profile', p);
    addNotification('Company Profile Updated', 'Mandi details and statutory rates updated.', 'success', 'நிறுவன விவரம் புதுப்பிக்கப்பட்டது', 'மண்டி விவரங்கள் மற்றும் கட்டண விகிதங்கள் புதுப்பிக்கப்பட்டன.');
  };

  const setSellers = (data: Seller[]) => {
    setSellersState(data);
    setStorage('kvs_sellers', data);
  };

  const setBuyers = (data: Buyer[]) => {
    setBuyersState(data);
    setStorage('kvs_buyers', data);
  };

  const setProducts = (data: Product[]) => {
    setProductsState(data);
    setStorage('kvs_products', data);
  };

  const setLots = (data: InwardLot[]) => {
    setLotsState(data);
    setStorage('kvs_lots', data);
  };

  const setTransactions = (data: AuctionTransaction[]) => {
    setTransactionsState(data);
    setStorage('kvs_txs', data);
  };

  const setOnlineAuctions = (data: OnlineAuction[] | ((prev: OnlineAuction[]) => OnlineAuction[])) => {
    setOnlineAuctionsState(prev => {
      const next = typeof data === 'function' ? data(prev) : data;
      setStorage('kvs_online_auctions', next);
      return next;
    });
  };

  const setEmployees = (data: Employee[]) => {
    const normalized = data.map(e => ({ ...e, permissions: normalizePermissions(e.permissions) }));
    setEmployeesState(normalized);
    setStorage('kvs_employees', normalized);
  };

  const setAttendance = (data: AttendanceRecord[]) => {
    setAttendanceState(data);
    setStorage('kvs_attendance', data);
  };

  const setAdvances = (data: CashAdvance[]) => {
    setAdvancesState(data);
    setStorage('kvs_advances', data);
  };

  const setPayrolls = (data: PayrollRecord[]) => {
    setPayrollsState(data);
    setStorage('kvs_payrolls', data);
  };

  const setNotifications = (data: NotificationItem[]) => {
    setNotificationsState(data);
    setStorage('kvs_notifications', data);
  };

  const t = (key: string): string => {
    return translations[language][key] || translations.en[key] || key;
  };

  const tx = (en: string, ta: string): string => (language === 'ta' ? ta : en);

  const pick = (en: string | undefined | null, ta?: string | null): string =>
    language === 'ta' && ta ? ta : localizeBilingual(en ?? '', language);

  const lu = (value: string | undefined | null): string => localizeBilingual(value, language);

  const currentUser: Employee = employees.find(e => e.role === activeRole) || {
    id: 'user-default',
    code: 'EMP-001',
    name: 'Active Mandi Operator',
    mobile: '9842100000',
    role: activeRole,
    joiningDate: '2024-01-01',
    salaryBasis: 'Monthly',
    baseSalary: 30000,
    overtimeRatePerHour: 150,
    portalAccess: true,
    permissions: ROLE_DEFAULT_PERMISSIONS[activeRole],
    branches: [activeBranch],
  };

  const hasPermission = (routePath: string): boolean => {
    const userPerms = currentUser.permissions || ROLE_DEFAULT_PERMISSIONS[activeRole];
    return canAccessRoute(routePath, userPerms);
  };

  const addNotification = (
    title: string,
    message: string,
    type: NotificationItem['type'] = 'info',
    titleTa?: string,
    messageTa?: string
  ) => {
    const item: NotificationItem = {
      id: 'notif-' + Date.now(),
      title,
      message,
      titleTa,
      messageTa,
      type,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      read: false,
    };
    setNotifications([item, ...notifications.slice(0, 19)]);
  };

  const markNotificationRead = (id: string) => {
    setNotifications(notifications.map(n => (n.id === id ? { ...n, read: true } : n)));
  };

  // 1. Sellers Management
  const addSeller = (data: Omit<Seller, 'id' | 'createdAt'>): Seller => {
    const newSeller: Seller = {
      ...data,
      id: 's-' + (sellers.length + 1) + '-' + Date.now().toString().slice(-4),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setSellers([newSeller, ...sellers]);
    addNotification('Farmer Onboarded', `${newSeller.name} (${newSeller.village}) registered.`, 'success', 'விவசாயி சேர்க்கப்பட்டார்', `${newSeller.nameTamil || newSeller.name} (${newSeller.village}) பதிவு செய்யப்பட்டார்.`);
    return newSeller;
  };

  const updateSeller = (data: Seller) => {
    setSellers(sellers.map(s => (s.id === data.id ? data : s)));
  };

  // 2. Buyers Management
  const addBuyer = (data: Omit<Buyer, 'id' | 'createdAt'>): Buyer => {
    const newBuyer: Buyer = {
      ...data,
      id: 'b-' + (buyers.length + 1) + '-' + Date.now().toString().slice(-4),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setBuyers([newBuyer, ...buyers]);
    addNotification('Trader Registered', `${newBuyer.tradeName} (Paddle ${newBuyer.paddleNumber}) added.`, 'success', 'வியாபாரி பதிவு செய்யப்பட்டார்', `${newBuyer.tradeNameTamil || newBuyer.tradeName} (டோக்கன் ${newBuyer.paddleNumber}) சேர்க்கப்பட்டார்.`);
    return newBuyer;
  };

  const updateBuyer = (data: Buyer) => {
    setBuyers(buyers.map(b => (b.id === data.id ? data : b)));
  };

  // 3. Products Management
  const addProduct = (data: Omit<Product, 'id'>): Product => {
    const newProduct: Product = {
      ...data,
      id: 'p-' + (products.length + 1),
    };
    setProducts([...products, newProduct]);
    addNotification('Variety Registered', `${newProduct.name} rate benchmarked.`, 'success', 'ரகம் பதிவு செய்யப்பட்டது', `${newProduct.nameTamil || newProduct.name} அடிப்படை விலை நிர்ணயிக்கப்பட்டது.`);
    return newProduct;
  };

  const updateProduct = (data: Product) => {
    setProducts(products.map(p => (p.id === data.id ? data : p)));
  };

  const deleteProduct = (productId: string) => {
    setProducts(products.filter(p => p.id !== productId));
    addNotification('Commodity Removed', 'Produce variety removed from catalog.', 'info', 'பொருள் நீக்கப்பட்டது', 'விளைபொருள் ரகம் பட்டியலிலிருந்து நீக்கப்பட்டது.');
  };

  // 4. Inward Produce Lots
  const addInwardLot = (data: Omit<InwardLot, 'id'>): InwardLot => {
    const newLot: InwardLot = {
      ...data,
      id: 'lot-' + (lots.length + 1) + '-' + Date.now().toString().slice(-4),
    };
    setLots([newLot, ...lots]);

    setSellers(
      sellers.map(s => {
        if (s.id === newLot.sellerId) {
          return {
            ...s,
            totalLotsCount: s.totalLotsCount + 1,
            totalVolume: s.totalVolume + newLot.initialQuantity,
          };
        }
        return s;
      })
    );

    addNotification('Produce Inwarded', `${newLot.productName} (${newLot.initialQuantity} ${localizeBilingual(newLot.unit, 'en')}) received.`, 'info', 'வரத்து பதிவு செய்யப்பட்டது', `${newLot.productNameTamil || newLot.productName} (${newLot.initialQuantity} ${localizeBilingual(newLot.unit, 'ta')}) பெறப்பட்டது.`);
    return newLot;
  };

  const updateLotStatus = (lotId: string, status: InwardLot['status'], shed?: string) => {
    setLots(lots.map(l => (l.id === lotId ? { ...l, status, ...(shed ? { shedLocation: shed } : {}) } : l)));
  };

  // Financial Ledger Entry Creator
  // Every entry is saved; the list is newest-first. runningBalance is the balance of that
  // party's own account after the entry (see ledgerPartyKey / ledgerPartyDelta).
  const appendLedgerEntries = (
    entries: Omit<LedgerEntry, 'id' | 'voucherNumber' | 'createdAt' | 'runningBalance'>[]
  ): LedgerEntry[] => {
    let list = ledgerRef.current;
    const created: LedgerEntry[] = [];
    entries.forEach(entry => {
      const key = ledgerPartyKey(entry);
      const prevBalance = list.reduce((s, e) => (ledgerPartyKey(e) === key ? s + ledgerPartyDelta(e) : s), 0);
      const newEntry: LedgerEntry = {
        ...entry,
        id: 'led-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
        voucherNumber: `LED-${new Date().getFullYear()}-${String(list.length + 1).padStart(3, '0')}`,
        runningBalance: prevBalance + ledgerPartyDelta(entry),
        createdAt: new Date().toISOString(),
      };
      list = [newEntry, ...list];
      created.push(newEntry);
    });
    setLedgerEntries(list);
    return created;
  };

  const addLedgerEntry = (
    entry: Omit<LedgerEntry, 'id' | 'voucherNumber' | 'createdAt' | 'runningBalance'>
  ): LedgerEntry => appendLedgerEntries([entry])[0];

  // 5. Floor Auction Completion & Instant KVS Chit Generation
  const completeFloorAuctionLot = (payload: {
    lot: InwardLot;
    weighedQuantity: number;
    winningRate: number;
    totalAmount?: number;
    buyer: Buyer;
  }): AuctionTransaction => {
    const { lot, weighedQuantity, buyer, totalAmount } = payload;
    const prod = products.find(p => p.id === lot.productId);

    const grossAmount = totalAmount !== undefined ? totalAmount : weighedQuantity * payload.winningRate;
    const winningRate =
      totalAmount !== undefined && weighedQuantity > 0
        ? Math.round((totalAmount / weighedQuantity) * 100) / 100
        : payload.winningRate;

    // Specific Mandi Deductions matching real KVS receipt
    const coolieAmount = prod?.coolieRatePerUnit || profile.defaultCooliePerUnit || 16.0;
    const rentAmount = profile.defaultRentPerUnit ?? prod?.rentRatePerUnit ?? 60.0;
    const magimaiAmount = profile.defaultMagimaiPerUnit ?? prod?.magimaiRatePerUnit ?? 1.0;
    const commissionPercent = profile.defaultCommissionPercent ?? prod?.commissionPercent ?? 10.0;
    const commissionAmount = Math.round((grossAmount * commissionPercent) / 100);

    const totalDeductions = coolieAmount + rentAmount + magimaiAmount + commissionAmount;
    const netFarmerPayable = Math.max(0, grossAmount - totalDeductions);

    const buyerMarketFee = Math.round((grossAmount * (prod?.marketFeePercent || 1.0)) / 100);
    const buyerTotalBilled = grossAmount + buyerMarketFee;

    const now = new Date();
    const billNumber = String(transactions.length + 54);
    const chitNumber = `KVS-2026-${String(transactions.length + 54).padStart(3, '0')}`;
    const dateFormatted = now.toLocaleDateString('en-GB'); // DD/MM/YYYY
    const timeFormatted = now.toTimeString().slice(0, 8);

    const tx: AuctionTransaction = {
      id: 'tx-' + Date.now(),
      billNumber,
      chitNumber,
      date: dateFormatted,
      time: timeFormatted,
      lotId: lot.id,
      sellerId: lot.sellerId,
      sellerName: lot.sellerName,
      sellerVillage: lot.sellerVillage,
      buyerId: buyer.id,
      buyerName: buyer.name,
      buyerTradeName: buyer.tradeName,
      buyerPaddle: buyer.paddleNumber,
      productId: lot.productId,
      productName: lot.productName,
      productNameTamil: lot.productNameTamil,
      variety: lot.variety,
      itemType: lot.itemType,
      unit: lot.unit,
      quantity: weighedQuantity,
      ratePerUnit: winningRate,
      grossAmount,
      coolieAmount,
      rentAmount,
      magimaiAmount,
      commissionPercent,
      commissionAmount,
      totalDeductions,
      netFarmerPayable,
      buyerMarketFee,
      buyerTotalBilled,
      type: 'ManualFloor',
      gatePassIssued: true,
    };

    setTransactions([tx, ...transactions]);

    // Deduct stock
    const remaining = Math.max(0, lot.availableQuantity - weighedQuantity);
    setLots(
      lots.map(l =>
        l.id === lot.id
          ? {
            ...l,
            availableQuantity: remaining,
            status: remaining === 0 ? 'Sold' : 'InAuction',
          }
          : l
      )
    );

    // Update buyer outstanding dues
    setBuyers(
      buyers.map(b =>
        b.id === buyer.id
          ? {
            ...b,
            outstandingDues: b.outstandingDues + buyerTotalBilled,
            status:
              b.outstandingDues + buyerTotalBilled > b.depositAmount + b.creditLimit
                ? 'Blocked'
                : b.outstandingDues + buyerTotalBilled > (b.depositAmount + b.creditLimit) * 0.8
                  ? 'Warning'
                  : 'Active',
          }
          : b
      )
    );

    // Update farmer balance
    setSellers(
      sellers.map(s =>
        s.id === lot.sellerId
          ? {
            ...s,
            payoutBalance: s.payoutBalance + netFarmerPayable,
          }
          : s
      )
    );

    // Record in Financial General Ledger (buyer debit = farmer net + mandi commission & charges)
    appendLedgerEntries(billLedgerRows(tx, 1, 'Auction Bill', 'ஏல பில்'));

    addNotification(
      'Mandi Sale Completed',
      `Bill #${billNumber}: ${lot.productName} awarded to ${buyer.tradeName} for ₹${grossAmount}`,
      'success',
      'மண்டி விற்பனை முடிந்தது',
      `பில் #${billNumber}: ${lot.productNameTamil || lot.productName} — ${buyer.tradeNameTamil || buyer.tradeName} அவர்களுக்கு ₹${grossAmount}க்கு விற்கப்பட்டது`
    );

    return tx;
  };

  const buyerStatusFor = (b: Buyer, dues: number): Buyer['status'] =>
    dues > b.depositAmount + b.creditLimit
      ? 'Blocked'
      : dues > (b.depositAmount + b.creditLimit) * 0.8
        ? 'Warning'
        : 'Active';

  // Ledger rows that reverse (sign = -1) or re-post (sign = 1) the money side of a bill.
  const billLedgerRows = (
    t: AuctionTransaction,
    sign: 1 | -1,
    label: string,
    labelTamil: string
  ): Omit<LedgerEntry, 'id' | 'voucherNumber' | 'createdAt' | 'runningBalance'>[] => {
    const now = new Date();
    const date = now.toLocaleDateString('en-GB');
    const time = now.toTimeString().slice(0, 8);
    const amt = (v: number) => (sign === 1 ? { debit: v, credit: 0 } : { debit: 0, credit: v });
    const amtCr = (v: number) => (sign === 1 ? { debit: 0, credit: v } : { debit: v, credit: 0 });
    const serviceCharges = Math.max(0, (t.grossAmount || 0) - (t.commissionAmount || 0) - (t.netFarmerPayable || 0));
    const marketFee = Math.max(0, (t.buyerTotalBilled || 0) - (t.grossAmount || 0));
    return [
      {
        date, time, type: 'AUCTION_SALE', partyType: 'Buyer', partyId: t.buyerId, partyName: t.buyerTradeName,
        partyCode: t.buyerPaddle, ...amt(t.buyerTotalBilled), paymentMode: 'Credit', referenceNo: t.chitNumber,
        narration: `${label}: Bill #${t.billNumber} – ${t.quantity} ${t.unit} ${t.productName} (${t.buyerTradeName})`,
        narrationTamil: `${labelTamil}: பில் #${t.billNumber} – ${t.quantity} ${t.unit}`,
        category: 'Produce Sale',
      },
      {
        date, time, type: 'AUCTION_SALE', partyType: 'Farmer', partyId: t.sellerId, partyName: t.sellerName,
        partyCode: sellers.find(s => s.id === t.sellerId)?.code || t.sellerId, ...amtCr(t.netFarmerPayable), paymentMode: 'Credit', referenceNo: t.chitNumber,
        narration: `${label}: Farmer Patti Bill #${t.billNumber} (Net ₹${t.netFarmerPayable.toLocaleString('en-IN')})`,
        narrationTamil: `${labelTamil}: விவசாயி பட்டி பில் #${t.billNumber}`,
        category: 'Patti Settlement',
      },
      {
        date, time, type: 'COMMISSION_INCOME', partyType: 'Mandi', partyName: profile.shopName,
        ...amtCr(t.commissionAmount), paymentMode: 'Credit', referenceNo: t.chitNumber,
        narration: `${label}: Commission (${t.commissionPercent}%) Bill #${t.billNumber}`,
        narrationTamil: `${labelTamil}: கமிஷன் பில் #${t.billNumber}`,
        category: 'Commission',
      },
      // Coolie + rent + magimai kept by the shop (capped so a zero-net bill still balances).
      ...(serviceCharges > 0
        ? [{
          date, time, type: 'SERVICE_FEE' as const, partyType: 'Mandi' as const, partyName: profile.shopName,
          ...amtCr(serviceCharges), paymentMode: 'Credit' as const, referenceNo: t.chitNumber,
          narration: `${label}: Coolie / Rent / Magimai Bill #${t.billNumber}`,
          narrationTamil: `${labelTamil}: கூலி / வாடகை / மகமை பில் #${t.billNumber}`,
          category: 'Service Charges',
        }]
        : []),
      ...(marketFee > 0
        ? [{
          date, time, type: 'SERVICE_FEE' as const, partyType: 'Mandi' as const, partyName: profile.shopName,
          ...amtCr(marketFee), paymentMode: 'Credit' as const, referenceNo: t.chitNumber,
          narration: `${label}: Buyer Market Fee Bill #${t.billNumber}`,
          narrationTamil: `${labelTamil}: வியாபாரி சந்தை கட்டணம் பில் #${t.billNumber}`,
          category: 'Market Fee',
        }]
        : []),
    ];
  };

  // 5b. Edit a saved floor bill
  const updateFloorAuctionTransaction = (
    txnId: string,
    changes: { quantity: number; totalAmount: number; buyer: Buyer }
  ): AuctionTransaction | null => {
    const old = transactions.find(t => t.id === txnId);
    if (!old) return null;
    const { quantity, totalAmount, buyer } = changes;
    if (!(quantity > 0) || !(totalAmount > 0)) return null;

    const lot = lots.find(l => l.id === old.lotId);
    if (lot && quantity > lot.availableQuantity + old.quantity) return null;

    const prod = products.find(p => p.id === old.productId);
    const grossAmount = totalAmount;
    const commissionAmount = Math.round((grossAmount * old.commissionPercent) / 100);
    const totalDeductions = old.coolieAmount + old.rentAmount + old.magimaiAmount + commissionAmount;
    const netFarmerPayable = Math.max(0, grossAmount - totalDeductions);
    const buyerMarketFee = Math.round((grossAmount * (prod?.marketFeePercent || 1.0)) / 100);
    const buyerTotalBilled = grossAmount + buyerMarketFee;

    const updated: AuctionTransaction = {
      ...old,
      buyerId: buyer.id,
      buyerName: buyer.name,
      buyerTradeName: buyer.tradeName,
      buyerPaddle: buyer.paddleNumber,
      quantity,
      ratePerUnit: Math.round((grossAmount / quantity) * 100) / 100,
      grossAmount,
      commissionAmount,
      totalDeductions,
      netFarmerPayable,
      buyerMarketFee,
      buyerTotalBilled,
    };

    setTransactions(transactions.map(t => (t.id === txnId ? updated : t)));

    if (lot) {
      const remaining = Math.max(0, lot.availableQuantity + old.quantity - quantity);
      setLots(
        lots.map(l =>
          l.id === lot.id ? { ...l, availableQuantity: remaining, status: remaining === 0 ? 'Sold' : 'InAuction' } : l
        )
      );
    }

    setBuyers(
      buyers.map(b => {
        let dues = b.outstandingDues;
        if (b.id === old.buyerId) dues = Math.max(0, dues - old.buyerTotalBilled);
        if (b.id === buyer.id) dues = dues + buyerTotalBilled;
        if (dues === b.outstandingDues) return b;
        return { ...b, outstandingDues: dues, status: buyerStatusFor(b, dues) };
      })
    );

    setSellers(
      sellers.map(s =>
        s.id === old.sellerId
          ? { ...s, payoutBalance: Math.max(0, s.payoutBalance - old.netFarmerPayable + netFarmerPayable) }
          : s
      )
    );

    appendLedgerEntries([
      ...billLedgerRows(old, -1, 'Bill Edit Reversal', 'பில் திருத்த மாற்றம்'),
      ...billLedgerRows(updated, 1, 'Bill Edited', 'பில் திருத்தப்பட்டது'),
    ]);

    addNotification(
      'Bill Updated',
      `Bill #${old.billNumber} updated: ${quantity} ${old.unit} → ${buyer.tradeName} for ₹${grossAmount}`,
      'info',
      'பில் திருத்தப்பட்டது',
      `பில் #${old.billNumber}: ${quantity} ${old.unit} → ${buyer.tradeNameTamil || buyer.tradeName} ₹${grossAmount}`
    );

    return updated;
  };

  // 5c. Cancel a saved floor bill and send its stock back to pending auction
  const revertFloorAuctionTransaction = (txnId: string): boolean => {
    const old = transactions.find(t => t.id === txnId);
    if (!old) return false;

    setTransactions(transactions.filter(t => t.id !== txnId));

    setLots(
      lots.map(l => {
        if (l.id !== old.lotId) return l;
        const restored = Math.min(l.initialQuantity, l.availableQuantity + old.quantity);
        return { ...l, availableQuantity: restored, status: restored > 0 ? 'InAuction' : 'Sold' };
      })
    );

    setBuyers(
      buyers.map(b => {
        if (b.id !== old.buyerId) return b;
        const dues = Math.max(0, b.outstandingDues - old.buyerTotalBilled);
        return { ...b, outstandingDues: dues, status: buyerStatusFor(b, dues) };
      })
    );

    setSellers(
      sellers.map(s =>
        s.id === old.sellerId ? { ...s, payoutBalance: Math.max(0, s.payoutBalance - old.netFarmerPayable) } : s
      )
    );

    appendLedgerEntries(billLedgerRows(old, -1, 'Bill Cancelled (Returned to Pending)', 'பில் ரத்து (நிலுவைக்கு திரும்பியது)'));

    addNotification(
      'Bill Returned to Pending',
      `Bill #${old.billNumber} cancelled – ${old.quantity} ${old.unit} of ${old.productName} back in auction queue`,
      'warning',
      'பில் நிலுவைக்கு திரும்பியது',
      `பில் #${old.billNumber} ரத்து – ${old.quantity} ${old.unit} மீண்டும் ஏல வரிசையில்`
    );

    return true;
  };

  // 6. Online Digital Auction
  const createOnlineAuction = (payload: {
    lot: InwardLot;
    reservePrice: number;
    durationMinutes: number;
  }) => {
    const { lot, reservePrice, durationMinutes } = payload;
    const newAuction: OnlineAuction = {
      id: 'oa-' + (onlineAuctions.length + 1) + '-' + Date.now().toString().slice(-4),
      auctionCode: 'ONL-' + new Date().getFullYear() + '-' + String(onlineAuctions.length + 1).padStart(2, '0'),
      lotId: lot.id,
      productName: lot.productName,
      productNameTamil: lot.productNameTamil,
      variety: lot.variety,
      varietyTamil: lot.varietyTamil,
      itemType: lot.itemType,
      sellerName: lot.sellerName,
      sellerVillage: lot.sellerVillage,
      quantity: lot.availableQuantity,
      unit: lot.unit,
      reservePrice,
      currentHighestBid: reservePrice,
      bidsCount: 0,
      bidsHistory: [],
      durationSeconds: durationMinutes * 60,
      remainingSeconds: durationMinutes * 60,
      startTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'Live',
      antiSniped: false,
      autoBidActive: true,
    };

    setOnlineAuctions([newAuction, ...onlineAuctions]);
    updateLotStatus(lot.id, 'InAuction');
    addNotification('Digital Auction Started', `${newAuction.productName} is now live for remote bidding!`, 'info', 'இணைய ஏலம் தொடங்கியது', `${newAuction.productNameTamil || newAuction.productName} இப்போது இணைய ஏலத்தில் உள்ளது!`);
  };

  const placeOnlineBid = (auctionId: string, amount: number, bidder: Buyer) => {
    setOnlineAuctions((prev: OnlineAuction[]) =>
      prev.map(a => {
        if (a.id !== auctionId || a.status !== 'Live') return a;
        if (amount <= a.currentHighestBid) return a;

        const newBid: OnlineBid = {
          id: 'bid-' + Date.now(),
          bidderId: bidder.id,
          bidderName: bidder.name,
          bidderTradeName: bidder.tradeName,
          paddleNumber: bidder.paddleNumber,
          amount,
          timestamp: new Date().toLocaleTimeString(),
        };

        let extraSecs = 0;
        let antiSniped = a.antiSniped;
        if (a.remainingSeconds <= 30) {
          extraSecs = 60;
          antiSniped = true;
        }

        return {
          ...a,
          currentHighestBid: amount,
          currentLeaderBuyerId: bidder.id,
          currentLeaderBuyerName: bidder.tradeName,
          currentLeaderPaddle: bidder.paddleNumber,
          bidsCount: a.bidsCount + 1,
          bidsHistory: [newBid, ...a.bidsHistory],
          remainingSeconds: a.remainingSeconds + extraSecs,
          antiSniped,
        };
      })
    );
  };

  const toggleAutoBidding = (auctionId: string) => {
    setOnlineAuctions((prev: OnlineAuction[]) =>
      prev.map(a => (a.id === auctionId ? { ...a, autoBidActive: !a.autoBidActive } : a))
    );
  };

  const completeDigitalAuctionLot = (auctionId: string): AuctionTransaction | null => {
    const auction = onlineAuctions.find(a => a.id === auctionId);
    if (!auction || !auction.currentLeaderBuyerId) return null;

    const lot = lots.find(l => l.id === auction.lotId);
    const buyer = buyers.find(b => b.id === auction.currentLeaderBuyerId);
    if (!buyer || !lot) return null;

    const prod = products.find(p => p.id === lot.productId);
    const weighedQuantity = auction.quantity;
    const winningRate = auction.currentHighestBid;
    const grossAmount = weighedQuantity * winningRate;

    const coolieAmount = prod?.coolieRatePerUnit || profile.defaultCooliePerUnit || 16.0;
    const rentAmount = profile.defaultRentPerUnit ?? prod?.rentRatePerUnit ?? 60.0;
    const magimaiAmount = profile.defaultMagimaiPerUnit ?? prod?.magimaiRatePerUnit ?? 1.0;
    const commissionPercent = profile.defaultCommissionPercent ?? prod?.commissionPercent ?? 10.0;
    const commissionAmount = Math.round((grossAmount * commissionPercent) / 100);

    const totalDeductions = coolieAmount + rentAmount + magimaiAmount + commissionAmount;
    const netFarmerPayable = Math.max(0, grossAmount - totalDeductions);

    const buyerMarketFee = Math.round((grossAmount * (prod?.marketFeePercent || 1.0)) / 100);
    const buyerTotalBilled = grossAmount + buyerMarketFee;

    const now = new Date();
    const billNumber = String(transactions.length + 54);
    const chitNumber = `KVS-2026-${String(transactions.length + 54).padStart(3, '0')}`;
    const dateFormatted = now.toLocaleDateString('en-GB');
    const timeFormatted = now.toTimeString().slice(0, 8);

    const tx: AuctionTransaction = {
      id: 'tx-' + Date.now(),
      billNumber,
      chitNumber,
      date: dateFormatted,
      time: timeFormatted,
      lotId: lot.id,
      sellerId: lot.sellerId,
      sellerName: lot.sellerName,
      sellerVillage: lot.sellerVillage,
      buyerId: buyer.id,
      buyerName: buyer.name,
      buyerTradeName: buyer.tradeName,
      buyerPaddle: buyer.paddleNumber,
      productId: lot.productId,
      productName: lot.productName,
      productNameTamil: lot.productNameTamil,
      variety: lot.variety,
      itemType: lot.itemType,
      unit: lot.unit,
      quantity: weighedQuantity,
      ratePerUnit: winningRate,
      grossAmount,
      coolieAmount,
      rentAmount,
      magimaiAmount,
      commissionPercent,
      commissionAmount,
      totalDeductions,
      netFarmerPayable,
      buyerMarketFee,
      buyerTotalBilled,
      type: 'DigitalOnline',
      gatePassIssued: true,
    };

    setTransactions([tx, ...transactions]);

    setOnlineAuctions((prev: OnlineAuction[]) =>
      prev.map(a =>
        a.id === auctionId
          ? {
            ...a,
            status: 'Awarded' as const,
            remainingSeconds: 0,
            winningBid: winningRate,
            winningBuyerName: buyer.tradeName,
          }
          : a
      )
    );

    setLots(
      lots.map(l =>
        l.id === lot.id
          ? {
            ...l,
            availableQuantity: 0,
            status: 'Sold' as const,
          }
          : l
      )
    );

    setBuyers(
      buyers.map(b =>
        b.id === buyer.id
          ? {
            ...b,
            outstandingDues: b.outstandingDues + buyerTotalBilled,
            status:
              b.outstandingDues + buyerTotalBilled > b.depositAmount + b.creditLimit
                ? ('Blocked' as const)
                : b.outstandingDues + buyerTotalBilled > (b.depositAmount + b.creditLimit) * 0.8
                  ? ('Warning' as const)
                  : ('Active' as const),
          }
          : b
      )
    );

    setSellers(
      sellers.map(s =>
        s.id === lot.sellerId
          ? {
            ...s,
            payoutBalance: s.payoutBalance + netFarmerPayable,
          }
          : s
      )
    );

    // Record in Financial General Ledger (buyer debit = farmer net + mandi commission & charges)
    appendLedgerEntries(billLedgerRows(tx, 1, 'Digital Auction Bill', 'டிஜிட்டல் ஏல பில்'));

    addNotification(
      'Digital Auction Hammer Fell',
      `Bill #${billNumber}: ${lot.productName} awarded to ${buyer.tradeName} for ₹${grossAmount.toLocaleString()}`,
      'success',
      'இணைய ஏலம் நிறைவடைந்தது',
      `பில் #${billNumber}: ${lot.productNameTamil || lot.productName} — ${buyer.tradeNameTamil || buyer.tradeName} அவர்களுக்கு ₹${grossAmount.toLocaleString()}க்கு வழங்கப்பட்டது`
    );

    return tx;
  };

  const recordFarmerPayout = (
    sellerId: string,
    amount: number,
    paymentMode: PaymentMode = 'Cash',
    reference?: string,
    remarks?: string
  ) => {
    const seller = sellers.find(s => s.id === sellerId);
    if (!seller) return false;
    // Pay only what is pending, so the ledger and the farmer balance always agree.
    const payoutAmount = Math.min(Math.max(0, Math.round(amount * 100) / 100), seller.payoutBalance);
    if (payoutAmount <= 0) {
      addNotification('Nothing to Pay', `${seller.name} has no pending balance.`, 'warning', 'செலுத்த எதுவும் இல்லை', `${seller.nameTamil || seller.name} அவர்களுக்கு நிலுவை இல்லை.`);
      return false;
    }

    const remainingPayable = Math.max(0, Math.round((seller.payoutBalance - payoutAmount) * 100) / 100);
    setSellers(sellers.map(s => (s.id === sellerId ? { ...s, payoutBalance: remainingPayable } : s)));

    const now = new Date();
    addLedgerEntry({
      date: now.toLocaleDateString('en-GB'),
      time: now.toTimeString().slice(0, 8),
      type: 'FARMER_PAYOUT',
      partyType: 'Farmer',
      partyId: seller.id,
      partyName: seller.name,
      partyCode: seller.code,
      debit: payoutAmount,
      credit: 0,
      paymentMode,
      referenceNo: reference || `PAY-${seller.code}-${Date.now().toString().slice(-4)}`,
      narration: remarks || `Farmer settlement payout paid to ${seller.name} (${seller.village}) via ${paymentMode}`,
      narrationTamil: `விவசாயி ${seller.nameTamil || seller.name} (${seller.village}) பட்டி பட்டுவாடா - ${paymentMode}`,
      category: 'Patti Settlement',
    });

    addNotification(
      'Farmer Settlement Completed',
      `Paid ₹${payoutAmount.toLocaleString('en-IN')} to ${seller.name} via ${paymentMode}. Pending now ₹${remainingPayable.toLocaleString('en-IN')}.`,
      'success',
      'விவசாயி தீர்வு முடிந்தது',
      `${seller.nameTamil || seller.name} அவர்களுக்கு ${paymentMode} மூலம் ₹${payoutAmount.toLocaleString('en-IN')} வழங்கப்பட்டது. மீதி நிலுவை ₹${remainingPayable.toLocaleString('en-IN')}.`
    );
    return true;
  };

  const recordBuyerReceipt = (
    buyerId: string,
    amount: number,
    paymentMode: PaymentMode = 'Bank Transfer',
    reference?: string,
    remarks?: string
  ) => {
    const buyer = buyers.find(b => b.id === buyerId);
    if (!buyer) return false;
    // Collect only what is due, so the ledger and the buyer's dues always agree.
    const receiptAmount = Math.min(Math.max(0, Math.round(amount * 100) / 100), buyer.outstandingDues);
    if (receiptAmount <= 0) {
      addNotification('Nothing to Collect', `${buyer.tradeName} has no outstanding dues.`, 'warning', 'வசூலிக்க எதுவும் இல்லை', `${buyer.tradeNameTamil || buyer.tradeName} அவர்களுக்கு பாக்கி இல்லை.`);
      return false;
    }

    const remainingDues = Math.max(0, Math.round((buyer.outstandingDues - receiptAmount) * 100) / 100);
    setBuyers(
      buyers.map(b =>
        b.id === buyerId
          ? {
              ...b,
              outstandingDues: remainingDues,
              status:
                remainingDues > b.depositAmount + b.creditLimit
                  ? ('Blocked' as const)
                  : remainingDues > (b.depositAmount + b.creditLimit) * 0.8
                    ? ('Warning' as const)
                    : ('Active' as const),
            }
          : b
      )
    );

    const now = new Date();
    addLedgerEntry({
      date: now.toLocaleDateString('en-GB'),
      time: now.toTimeString().slice(0, 8),
      type: 'BUYER_COLLECTION',
      partyType: 'Buyer',
      partyId: buyer.id,
      partyName: buyer.tradeName,
      partyCode: buyer.paddleNumber,
      debit: 0,
      credit: receiptAmount,
      paymentMode,
      referenceNo: reference || `RCT-${buyer.paddleNumber}-${Date.now().toString().slice(-4)}`,
      narration: remarks || `Payment received from trader ${buyer.tradeName} (${buyer.paddleNumber}) via ${paymentMode}`,
      narrationTamil: `வியாபாரி ${buyer.tradeNameTamil || buyer.tradeName} (${buyer.paddleNumber}) வசூல் வரவு - ${paymentMode}`,
      category: 'Buyer Collection',
    });

    addNotification(
      'Trader Payment Received',
      `Received ₹${receiptAmount.toLocaleString('en-IN')} from ${buyer.tradeName} via ${paymentMode}. Dues now ₹${remainingDues.toLocaleString('en-IN')}.`,
      'success',
      'வியாபாரி பணம் பெறப்பட்டது',
      `${buyer.tradeNameTamil || buyer.tradeName} அவர்களிடமிருந்து ${paymentMode} மூலம் ₹${receiptAmount.toLocaleString('en-IN')} பெறப்பட்டது. மீதி பாக்கி ₹${remainingDues.toLocaleString('en-IN')}.`
    );
    return true;
  };

  const recordMandiExpense = (data: Omit<MandiExpense, 'id' | 'voucherNo'>): MandiExpense => {
    const voucherNo = `EXP-${new Date().getFullYear()}-${String(mandiExpenses.length + 1).padStart(2, '0')}`;
    const newExpense: MandiExpense = {
      ...data,
      id: 'exp-' + Date.now(),
      voucherNo,
    };
    const updated = [newExpense, ...mandiExpenses];
    setMandiExpenses(updated);

    const now = new Date();
    addLedgerEntry({
      date: data.date || now.toLocaleDateString('en-GB'),
      time: data.time || now.toTimeString().slice(0, 8),
      type: 'EXPENSE_PAYMENT',
      partyType: 'Expense',
      partyName: data.paidTo || data.category,
      debit: data.amount,
      credit: 0,
      paymentMode: data.paymentMode,
      referenceNo: voucherNo,
      narration: data.remarks || `Mandi Operational Expense: ${data.category} paid to ${data.paidTo}`,
      narrationTamil: `மண்டி நிர்வாக செலவு: ${data.categoryTamil || data.category} - ${data.paidTo}`,
      category: data.category,
    });

    addNotification(
      'Mandi Expense Recorded',
      `Disbursed ₹${data.amount.toLocaleString('en-IN')} for ${data.category} (${data.paidTo}).`,
      'warning',
      'மண்டி செலவு பதிவு செய்யப்பட்டது',
      `${data.categoryTamil || data.category} (${data.paidTo}) க்கு ₹${data.amount.toLocaleString('en-IN')} செலவிடப்பட்டது.`
    );
    return newExpense;
  };

  const settleFarmerPayout = (sellerId: string, amount?: number, paymentMode: string = 'Cash') => {
    const seller = sellers.find(s => s.id === sellerId);
    if (!seller) return;
    const settleAmount = amount !== undefined ? amount : seller.payoutBalance;
    recordFarmerPayout(sellerId, settleAmount, (paymentMode as PaymentMode) || 'Cash');
  };

  const recordBuyerPayment = (buyerId: string, amount: number, paymentMode: string = 'Bank Transfer') => {
    recordBuyerReceipt(buyerId, amount, (paymentMode as PaymentMode) || 'Bank Transfer');
  };

  // Real-time ticking
  useEffect(() => {
    const interval = setInterval(() => {
      setOnlineAuctions((prevAuctions: OnlineAuction[]) => {
        let changed = false;
        const next = prevAuctions.map(auction => {
          if (auction.status !== 'Live') return auction;
          changed = true;

          const newRemaining = Math.max(0, auction.remainingSeconds - 1);
          if (newRemaining === 0) {
            const hasMetReserve = auction.currentHighestBid >= auction.reservePrice;
            return {
              ...auction,
              remainingSeconds: 0,
              status: (hasMetReserve ? 'Awarded' : 'Unsold') as OnlineAuction['status'],
              winningBid: hasMetReserve ? auction.currentHighestBid : undefined,
              winningBuyerName: hasMetReserve ? auction.currentLeaderBuyerName : undefined,
            };
          }

          let simulatedAuction = { ...auction, remainingSeconds: newRemaining };
          if (
            auction.autoBidActive &&
            newRemaining > 5 &&
            newRemaining % 8 === 0 &&
            Math.random() > 0.4 &&
            buyers.length > 0
          ) {
            const randomBuyer = buyers[Math.floor(Math.random() * buyers.length)];
            if (randomBuyer.id !== auction.currentLeaderBuyerId) {
              const increments = [10, 25, 50];
              const inc = increments[Math.floor(Math.random() * increments.length)];
              const newAmount = auction.currentHighestBid + inc;

              const rivalBid: OnlineBid = {
                id: 'bid-sim-' + Date.now(),
                bidderId: randomBuyer.id,
                bidderName: randomBuyer.name,
                bidderTradeName: randomBuyer.tradeName,
                paddleNumber: randomBuyer.paddleNumber,
                amount: newAmount,
                timestamp: new Date().toLocaleTimeString(),
              };

              let extraSecs = 0;
              let antiSniped = simulatedAuction.antiSniped;
              if (newRemaining <= 30) {
                extraSecs = 60;
                antiSniped = true;
              }

              simulatedAuction = {
                ...simulatedAuction,
                currentHighestBid: newAmount,
                currentLeaderBuyerId: randomBuyer.id,
                currentLeaderBuyerName: randomBuyer.tradeName,
                currentLeaderPaddle: randomBuyer.paddleNumber,
                bidsCount: simulatedAuction.bidsCount + 1,
                bidsHistory: [rivalBid, ...simulatedAuction.bidsHistory],
                remainingSeconds: newRemaining + extraSecs,
                antiSniped,
              };
            }
          }

          return simulatedAuction;
        });

        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [buyers]);

  // 7. Workforce Management
  const addEmployee = (empData: Omit<Employee, 'id'>) => {
    const newEmp: Employee = {
      ...empData,
      id: 'emp-' + (employees.length + 1) + '-' + Date.now().toString().slice(-4),
    };
    setEmployees([...employees, newEmp]);
    addNotification('Staff Member Added', `${newEmp.name} registered.`, 'success', 'பணியாளர் சேர்க்கப்பட்டார்', `${newEmp.nameTamil || newEmp.name} பதிவு செய்யப்பட்டார்.`);
  };

  const updateEmployee = (emp: Employee) => {
    setEmployees(employees.map(e => (e.id === emp.id ? emp : e)));
  };

  const resetEmployeePassword = (empId: string, newPass: string) => {
    setEmployees(employees.map(e => (e.id === empId ? { ...e, password: newPass } : e)));
    addNotification('Password Updated', 'Staff portal password reset successfully.', 'info', 'கடவுச்சொல் மாற்றப்பட்டது', 'பணியாளர் கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது.');
  };

  // 8. Attendance
  const markAttendance = (data: Omit<AttendanceRecord, 'id' | 'updatedAt'>) => {
    const existingIndex = attendance.findIndex(a => a.date === data.date && a.employeeId === data.employeeId);
    let updated: AttendanceRecord[];
    if (existingIndex >= 0) {
      updated = [...attendance];
      updated[existingIndex] = {
        ...updated[existingIndex],
        status: data.status,
        overtimeHours: data.overtimeHours,
        branch: data.branch,
        updatedAt: new Date().toISOString(),
      };
    } else {
      const record: AttendanceRecord = {
        ...data,
        id: 'att-' + Date.now(),
        updatedAt: new Date().toISOString(),
      };
      updated = [record, ...attendance];
    }
    setAttendance(updated);
  };

  const markAllPresentForDate = (date: string, branch: string) => {
    const newRecords: AttendanceRecord[] = employees.map(emp => ({
      id: 'att-' + emp.id + '-' + date,
      date,
      employeeId: emp.id,
      status: 'P',
      overtimeHours: 0,
      branch,
      updatedAt: new Date().toISOString(),
    }));

    const filtered = attendance.filter(a => a.date !== date);
    setAttendance([...newRecords, ...filtered]);
    addNotification('Attendance Marked', `All staff marked Present for ${date}.`, 'success', 'வருகை பதிவு செய்யப்பட்டது', `${date} அன்று அனைத்து பணியாளர்களும் வருகை என பதிவு செய்யப்பட்டது.`);
  };

  // 9. Staff Advances
  const recordCashAdvance = (data: Omit<CashAdvance, 'id' | 'voucherNumber'>): CashAdvance => {
    const voucherNumber = 'ADV-2026-' + Math.floor(100 + Math.random() * 900);
    const newAdv: CashAdvance = {
      ...data,
      id: 'adv-' + Date.now(),
      voucherNumber,
    };
    setAdvances([newAdv, ...advances]);

    const now = new Date();
    addLedgerEntry({
      date: now.toLocaleDateString('en-GB'),
      time: now.toTimeString().slice(0, 8),
      type: 'STAFF_ADVANCE',
      partyType: 'Staff',
      partyId: data.employeeId,
      partyName: data.employeeName,
      debit: data.amount,
      credit: 0,
      paymentMode: 'Cash',
      referenceNo: voucherNumber,
      narration: `Staff Advance disbursed to ${data.employeeName} (${data.reason})`,
      narrationTamil: `பணியாளர் அட்வான்ஸ் ரொக்கம்: ${data.employeeName} (${data.reason})`,
      category: 'Staff Advance',
    });

    addNotification('Cash Advance Disbursed', `₹${data.amount.toLocaleString('en-IN')} disbursed to ${data.employeeName}.`, 'warning', 'அட்வான்ஸ் வழங்கப்பட்டது', `${data.employeeName} அவர்களுக்கு ₹${data.amount.toLocaleString('en-IN')} அட்வான்ஸ் வழங்கப்பட்டது.`);
    return newAdv;
  };

  // 10. Salary & Payroll
  const generateMonthlyPayroll = (monthStr: string): PayrollRecord[] => {
    const records: PayrollRecord[] = employees.map(emp => {
      const empAtt = attendance.filter(a => a.employeeId === emp.id && a.date.startsWith(monthStr));
      const daysPresent = empAtt.filter(a => a.status === 'P').length;
      const daysHalf = empAtt.filter(a => a.status === 'HD').length;
      const daysAbsent = empAtt.filter(a => a.status === 'A').length;
      const daysLeave = empAtt.filter(a => a.status === 'L').length;

      const totalWorkedDays = daysPresent + daysHalf * 0.5;
      const totalOtHours = empAtt.reduce((sum, a) => sum + (a.overtimeHours || 0), 0);
      const overtimePay = Math.round(totalOtHours * (emp.overtimeRatePerHour || 100));

      let baseSalaryEarned = 0;
      if (emp.salaryBasis === 'Daily') {
        baseSalaryEarned = Math.round(totalWorkedDays * emp.baseSalary);
      } else {
        const dayRate = emp.baseSalary / 26;
        baseSalaryEarned = Math.round(totalWorkedDays * dayRate);
      }

      const grossSalary = baseSalaryEarned + overtimePay;

      const activeAdv = advances
        .filter(adv => adv.employeeId === emp.id && adv.status === 'Active')
        .reduce((sum, adv) => sum + adv.amount, 0);

      const advanceDeduction = Math.min(activeAdv, Math.round(grossSalary * 0.5));
      const otherDeduction = 0;
      const netSalary = Math.max(0, grossSalary - advanceDeduction - otherDeduction);

      return {
        id: 'pay-' + emp.id + '-' + monthStr,
        payrollMonth: monthStr,
        employeeId: emp.id,
        employeeCode: emp.code,
        employeeName: emp.name,
        role: emp.role,
        baseSalary: emp.baseSalary,
        daysPresent,
        daysHalf,
        daysAbsent,
        daysLeave,
        overtimeHours: totalOtHours,
        overtimePay,
        grossSalary,
        advanceDeduction,
        otherDeduction,
        netSalary,
        paymentStatus: 'Pending',
      };
    });

    setPayrolls(records);
    return records;
  };

  const processSalaryPayment = (payrollId: string, paymentMethod: string, remarks?: string) => {
    const target = payrolls.find(p => p.id === payrollId);
    if (!target) return;

    const updatedPayrolls = payrolls.map(p =>
      p.id === payrollId
        ? {
          ...p,
          paymentStatus: 'Processed' as const,
          paidDate: new Date().toISOString().slice(0, 10),
          paidFromAccount: paymentMethod,
          remarks,
        }
        : p
    );
    setPayrolls(updatedPayrolls);

    if (target.advanceDeduction > 0) {
      let remainingToRecover = target.advanceDeduction;
      const updatedAdvances = advances.map(adv => {
        if (adv.employeeId === target.employeeId && adv.status === 'Active' && remainingToRecover > 0) {
          if (adv.amount <= remainingToRecover) {
            remainingToRecover -= adv.amount;
            return {
              ...adv,
              status: 'Recovered' as const,
              recoveredInMonth: target.payrollMonth,
            };
          }
        }
        return adv;
      });
      setAdvances(updatedAdvances);
    }

    const now = new Date();
    addLedgerEntry({
      date: now.toLocaleDateString('en-GB'),
      time: now.toTimeString().slice(0, 8),
      type: 'SALARY_PAYOUT',
      partyType: 'Staff',
      partyId: target.employeeId,
      partyName: target.employeeName,
      debit: target.netSalary,
      credit: 0,
      paymentMode: (paymentMethod as any) || 'Bank Transfer',
      referenceNo: target.id,
      narration: `Monthly Salary Payout for ${target.payrollMonth} to ${target.employeeName} (${remarks || paymentMethod})`,
      narrationTamil: `மாதாந்திர சம்பளம் பட்டுவாடா: ${target.payrollMonth} - ${target.employeeName}`,
      category: 'Salary Payroll',
    });

    addNotification(
      'Wage Disbursed',
      `Net pay ₹${target.netSalary.toLocaleString('en-IN')} paid to ${target.employeeName}.`,
      'success',
      'சம்பளம் வழங்கப்பட்டது',
      `${target.employeeName} அவர்களுக்கு நிகர சம்பளம் ₹${target.netSalary.toLocaleString('en-IN')} வழங்கப்பட்டது.`
    );
  };

  const loadDemoData = () => {
    setIsLoading(true);
    setLoadingMessage(language === 'ta' ? 'மாதிரி வாழை மண்டி தரவுகள் ஏற்றப்படுகின்றன...' : 'Loading Demo Banana Mandi Data...');
    setTimeout(() => {
      setProfileState(INITIAL_MANDI_PROFILE);
      setStorage('kvs_profile', INITIAL_MANDI_PROFILE);

      setSellersState(INITIAL_SELLERS);
      setStorage('kvs_sellers', INITIAL_SELLERS);

      setBuyersState(INITIAL_BUYERS);
      setStorage('kvs_buyers', INITIAL_BUYERS);

      setProductsState(INITIAL_PRODUCTS);
      setStorage('kvs_products', INITIAL_PRODUCTS);

      setLotsState(INITIAL_INWARD_LOTS);
      setStorage('kvs_lots', INITIAL_INWARD_LOTS);

      setTransactionsState(INITIAL_AUCTION_TRANSACTIONS);
      setStorage('kvs_txs', INITIAL_AUCTION_TRANSACTIONS);

      setOnlineAuctionsState(INITIAL_ONLINE_AUCTIONS);
      setStorage('kvs_online_auctions', INITIAL_ONLINE_AUCTIONS);

      setEmployees(INITIAL_EMPLOYEES);

      setAttendanceState(INITIAL_ATTENDANCE);
      setStorage('kvs_attendance', INITIAL_ATTENDANCE);

      setAdvancesState(INITIAL_ADVANCES);
      setStorage('kvs_advances', INITIAL_ADVANCES);

      setPayrollsState([]);
      setStorage('kvs_payrolls', []);

      ledgerRef.current = INITIAL_LEDGER_ENTRIES;
      setLedgerEntriesState(INITIAL_LEDGER_ENTRIES);
      setStorage('kvs_ledger_entries', INITIAL_LEDGER_ENTRIES);

      setMandiExpensesState(INITIAL_MANDI_EXPENSES);
      setStorage('kvs_mandi_expenses', INITIAL_MANDI_EXPENSES);

      setIsLoading(false);
      setLoadingMessage('');
      addNotification(
        'Demo Data Loaded',
        'Sample farmers, buyers and auction bills are ready.',
        'success',
        'மாதிரி தரவு ஏற்றப்பட்டது',
        'மாதிரி விவசாயிகள், வியாபாரிகள், ஏல சீட்டுகள் தயார்.'
      );
    }, 400);
  };

  const clearAllData = () => {
    setIsLoading(true);
    setLoadingMessage(language === 'ta' ? 'அனைத்து தரவுகளும் அழிக்கப்பட்டு புதிய தரவுத்தளம் அமைக்கப்படுகிறது...' : 'Clearing demo data for 100% manual entry...');
    setTimeout(() => {
      setSellersState([]);
      setStorage('kvs_sellers', []);

      setBuyersState([]);
      setStorage('kvs_buyers', []);

      setLotsState([]);
      setStorage('kvs_lots', []);

      setTransactionsState([]);
      setStorage('kvs_txs', []);

      setOnlineAuctionsState([]);
      setStorage('kvs_online_auctions', []);

      setAttendanceState([]);
      setStorage('kvs_attendance', []);

      setAdvancesState([]);
      setStorage('kvs_advances', []);

      setPayrollsState([]);
      setStorage('kvs_payrolls', []);

      ledgerRef.current = [];
      setLedgerEntriesState([]);
      setStorage('kvs_ledger_entries', []);

      setMandiExpensesState([]);
      setStorage('kvs_mandi_expenses', []);

      setIsLoading(false);
      setLoadingMessage('');
      addNotification(
        'Database Cleared',
        'Demo data removed. Ready for manual entry; all records are saved on this device.',
        'info',
        'தரவுத்தளம் சுத்தப்படுத்தப்பட்டது',
        'இப்போது நீங்கள் நேரடி விவரங்களை உள்ளிடலாம். அனைத்து உள்ளீடுகளும் இந்த சாதனத்தில் சேமிக்கப்படும்.'
      );
    }, 400);
  };

  const loadDefaultSellers = () => {
    const existing = new Set(sellers.map(s => s.code.toUpperCase()));
    const toAdd: Seller[] = INITIAL_SELLERS
      .filter(s => !existing.has(s.code.toUpperCase()))
      .map(s => ({ ...s, payoutBalance: 0, totalLotsCount: 0, totalVolume: 0 }));
    if (toAdd.length === 0) {
      addNotification('Nothing to Add', 'All default farmers are already registered.', 'info', 'சேர்க்க எதுவும் இல்லை', 'அனைத்து இயல்புநிலை விவசாயிகளும் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளனர்.');
      return;
    }
    setSellers([...sellers, ...toAdd]);
    addNotification('Default Farmers Loaded', `${toAdd.length} default farmers added.`, 'success', 'இயல்புநிலை விவசாயிகள் சேர்க்கப்பட்டனர்', `${toAdd.length} இயல்புநிலை விவசாயிகள் சேர்க்கப்பட்டனர்.`);
  };

  const loadDefaultBuyers = () => {
    const codes = new Set(buyers.map(b => b.code.toUpperCase()));
    const paddles = new Set(buyers.map(b => b.paddleNumber.toUpperCase()));
    const toAdd: Buyer[] = INITIAL_BUYERS
      .filter(b => !codes.has(b.code.toUpperCase()) && !paddles.has(b.paddleNumber.toUpperCase()))
      .map(b => ({ ...b, outstandingDues: 0, status: 'Active' as const }));
    if (toAdd.length === 0) {
      addNotification('Nothing to Add', 'All default buyers are already registered.', 'info', 'சேர்க்க எதுவும் இல்லை', 'அனைத்து இயல்புநிலை வியாபாரிகளும் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளனர்.');
      return;
    }
    setBuyers([...buyers, ...toAdd]);
    addNotification('Default Buyers Loaded', `${toAdd.length} default buyers added.`, 'success', 'இயல்புநிலை வியாபாரிகள் சேர்க்கப்பட்டனர்', `${toAdd.length} இயல்புநிலை வியாபாரிகள் சேர்க்கப்பட்டனர்.`);
  };

  const resetAllDemoData = () => {
    loadDemoData();
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        setTheme,
        isLoading,
        loadingMessage,
        language,
        setLanguage,
        t,
        tx,
        pick,
        lu,
        activeRole,
        setActiveRole,
        activeBranch,
        setActiveBranch,
        currentUser,
        hasPermission,
        profile,
        updateProfile,
        sellers,
        addSeller,
        updateSeller,
        buyers,
        addBuyer,
        updateBuyer,
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        lots,
        addInwardLot,
        updateLotStatus,
        transactions,
        completeFloorAuctionLot,
        updateFloorAuctionTransaction,
        revertFloorAuctionTransaction,
        onlineAuctions,
        createOnlineAuction,
        placeOnlineBid,
        toggleAutoBidding,
        completeDigitalAuctionLot,
        settleFarmerPayout,
        recordBuyerPayment,
        ledgerEntries,
        mandiExpenses,
        addLedgerEntry,
        recordFarmerPayout,
        recordBuyerReceipt,
        recordMandiExpense,
        employees,
        addEmployee,
        updateEmployee,
        resetEmployeePassword,
        attendance,
        markAttendance,
        markAllPresentForDate,
        advances,
        recordCashAdvance,
        payrolls,
        generateMonthlyPayroll,
        processSalaryPayment,
        notifications,
        addNotification,
        markNotificationRead,
        smsLogs,
        addSmsLog,
        whatsAppLogs,
        addWhatsAppLog,
        resetAllDemoData,
        loadDemoData,
        clearAllData,
        loadDefaultSellers,
        loadDefaultBuyers,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return ctx;
};
