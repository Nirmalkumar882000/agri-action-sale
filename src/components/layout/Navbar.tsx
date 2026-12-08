import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Role } from '../../types';
import {
  Bell,
  Globe,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Info,
  X,
  Warehouse,
  Sun,
  Moon,
  Sparkles,
  Trash2,
  ChevronDown,
  Building2,
  FileText,
  Phone,
  Mail,
  MapPin,
  Copy,
  Check,
  ExternalLink,
  Store,
  Menu,
  UserCircle2,
  Database,
} from 'lucide-react';

interface NavbarProps {
  onNavigate?: (path: string) => void;
  onToggleMobileMenu?: () => void;
  isMobileMenuOpen?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ onNavigate, onToggleMobileMenu, isMobileMenuOpen }) => {
  const {
    theme,
    toggleTheme,
    language,
    setLanguage,
    tx,
    pick,
    activeRole,
    setActiveRole,
    activeBranch,
    setActiveBranch,
    currentUser,
    profile,
    notifications,
    markNotificationRead,
    loadDemoData,
    clearAllData,
  } = useApp();

  const [showMandiDetails, setShowMandiDetails] = useState(false);
  const [showBranchDropdown, setShowBranchDropdown] = useState(false);
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const mandiDetailsRef = useRef<HTMLDivElement>(null);
  const branchRef = useRef<HTMLDivElement>(null);
  const roleRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter(n => !n.read).length;

  const roles: { role: Role; label: string; desc: string; icon: string }[] = [
    {
      role: 'Manager',
      label: tx('Manager (Admin)', 'மேலாளர்'),
      desc: tx('All modules: Sellers, Buyers, Auction, Reports, Workforce', 'அனைத்து பிரிவுகளும்: விவசாயிகள், வியாபாரிகள், ஏலம், அறிக்கைகள், பணியாளர்கள்'),
      icon: '👑',
    },
    {
      role: 'Supervisor',
      label: tx('Supervisor', 'மேற்பார்வையாளர்'),
      desc: tx('Shed arrivals, grading, live floor & workforce ops', 'கொட்டகை வரத்து, தரம் பிரித்தல், நேரடி ஏல தளம் & பணியாளர் பணிகள்'),
      icon: '🛡️',
    },
    {
      role: 'Auctioneer',
      label: tx('Auctioneer', 'ஏலதாரர்'),
      desc: tx('Calling desk, floor bids, rapid chit ticketing', 'கூவல் மேடை, தரை ஏலம், விரைவு சீட்டு பதிவு'),
      icon: '🔨',
    },
    {
      role: 'Accountant',
      label: tx('Accountant', 'கணக்காளர்'),
      desc: tx('Ledger, Patti settlements, POS invoices & payroll', 'பேரேடு, பட்டி தீர்வு, பில்கள் & சம்பளம்'),
      icon: '📊',
    },
    {
      role: 'Quality Checker',
      label: tx('Quality Checker', 'தர ஆய்வாளர்'),
      desc: tx('Banana variety inspection, leaf count & freshness', 'வாழை ரக ஆய்வு, இலை எண்ணிக்கை & புத்துணர்வு'),
      icon: '🔍',
    },
    {
      role: 'Worker',
      label: tx('Yard Worker', 'தொழிலாளி'),
      desc: tx('Bunch weighing, unloading & shed placement', 'தார் எடை, இறக்குதல் & கொட்டகை அடுக்குதல்'),
      icon: '📦',
    },
  ];

  const activeRoleLabel = roles.find(r => r.role === activeRole)?.label ?? activeRole;

  const closeAll = () => {
    setShowMandiDetails(false);
    setShowBranchDropdown(false);
    setShowRoleDropdown(false);
    setShowNotifications(false);
    setShowProfileMenu(false);
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (mandiDetailsRef.current && !mandiDetailsRef.current.contains(target)) setShowMandiDetails(false);
      if (branchRef.current && !branchRef.current.contains(target)) setShowBranchDropdown(false);
      if (roleRef.current && !roleRef.current.contains(target)) setShowRoleDropdown(false);
      if (notifRef.current && !notifRef.current.contains(target)) setShowNotifications(false);
      if (profileRef.current && !profileRef.current.contains(target)) setShowProfileMenu(false);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAll();
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleClearData = () => {
    setShowProfileMenu(false);
    if (
      confirm(
        tx(
          'Are you sure you want to remove all demo data? The system will be cleared for clean manual data entry.',
          'அனைத்து மாதிரி தரவுகளையும் அழிக்க விரும்புகிறீர்களா? புதிய நேரடி உள்ளீட்டிற்கு தரவுத்தளம் சுத்தமாக அமைக்கப்படும்.'
        )
      )
    ) {
      clearAllData();
    }
  };

  const userName = pick(currentUser?.name, currentUser?.nameTamil) || activeRoleLabel;
  const userInitial = (currentUser?.name || activeRole).trim().charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-card/95 px-4 lg:px-8 backdrop-blur transition-colors duration-200 gap-2 shrink-0">
      {/* Left: Mobile Menu Toggle & Branding Dropdown */}
      <div className="flex items-center gap-1 sm:gap-2 min-w-0">
        {onToggleMobileMenu && (
          <button
            type="button"
            onClick={onToggleMobileMenu}
            className="lg:hidden rounded-lg p-1 text-muted-foreground hover:bg-muted transition-colors cursor-pointer shrink-0"
            aria-label={isMobileMenuOpen ? tx('Close Menu', 'பட்டியலை மூடு') : tx('Open Menu', 'பட்டியலை திற')}
            title={tx('Toggle navigation menu', 'வழிசெலுத்தல் பட்டியல்')}
          >
            {isMobileMenuOpen ? (
              <X className="size-5 text-primary" />
            ) : (
              <Menu className="size-5 text-muted-foreground" />
            )}
          </button>
        )}

        <div className="relative min-w-0 flex items-center gap-2" ref={mandiDetailsRef}>
          <button
            onClick={() => {
              const next = !showMandiDetails;
              closeAll();
              setShowMandiDetails(next);
            }}
            className="flex items-center gap-2 px-3 py-1 rounded-xl border border-emerald-200/80 bg-emerald-50/60 dark:bg-emerald-950/40 dark:border-emerald-800/60 hover:bg-emerald-100/70 transition-all text-left cursor-pointer group min-w-0"
            title={tx('View Mandi profile, license & statutory details', 'மண்டி விவரம், உரிமம் & சட்டப்பூர்வ விவரங்களை காண்க')}
          >
            <Store className="w-4 h-4 text-primary shrink-0" />
            <div className="min-w-0">
              <div className="font-bold text-xs text-foreground leading-tight truncate max-w-[130px] sm:max-w-[180px]">
                {pick(profile.shopName, profile.shopNameTamil)}
              </div>
              <div className="text-[10px] font-mono text-primary leading-tight truncate">
                {profile.mandiLicenseNo}
              </div>
            </div>
          </button>

          {/* Mandi Full Details Dropdown Menu */}
          {showMandiDetails && (
            <div className="absolute left-0 top-full mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-emerald-900/10 dark:border-slate-800 p-4 z-50 animate-in fade-in zoom-in-95 duration-150 text-slate-800 dark:text-slate-100">
              <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center font-bold text-xl shadow-xs">
                    🍌
                  </div>
                  <h3 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight">
                    {pick(profile.shopName, profile.shopNameTamil)}
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                  {tx('APMC Verified', 'APMC சரிபார்க்கப்பட்டது')}
                </span>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 mb-3 italic">
                {pick(profile.tagline, profile.taglineTamil)}
              </p>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                  <div className="flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-[10px] text-slate-400 font-semibold uppercase">{tx('Mandi License No', 'மண்டி உரிம எண்')}</div>
                      <div className="font-mono font-bold text-slate-900 dark:text-white">{profile.mandiLicenseNo}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleCopy(profile.mandiLicenseNo, 'lic')}
                    className="p-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-emerald-600 cursor-pointer"
                    title={tx('Copy License', 'உரிம எண்ணை நகலெடு')}
                  >
                    {copiedKey === 'lic' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <div>
                      <div className="text-[10px] text-slate-400 font-semibold uppercase">{tx('GSTIN / Tax ID', 'ஜிஎஸ்டி எண்')}</div>
                      <div className="font-mono font-bold text-slate-900 dark:text-white">{profile.gstin}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleCopy(profile.gstin, 'gstin')}
                    className="p-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-emerald-600 cursor-pointer"
                    title={tx('Copy GSTIN', 'ஜிஎஸ்டி எண்ணை நகலெடு')}
                  >
                    {copiedKey === 'gstin' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-semibold uppercase">
                    <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    {tx('Market Yard & Location', 'சந்தை வளாகம் & இருப்பிடம்')}
                  </div>
                  <div className="font-semibold text-slate-800 dark:text-slate-200 leading-snug">
                    {pick(profile.marketLocation, profile.marketLocationTamil)}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    {pick(profile.address, profile.addressTamil)}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                    <div className="flex items-center gap-1 text-[10px] text-slate-400 font-semibold uppercase">
                      <Phone className="w-3 h-3 text-emerald-600" /> {tx('Phone', 'தொலைபேசி')}
                    </div>
                    <div className="font-bold text-slate-800 dark:text-slate-200 truncate">{profile.phone}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                    <div className="flex items-center gap-1 text-[10px] text-slate-400 font-semibold uppercase">
                      <Mail className="w-3 h-3 text-blue-600" /> {tx('Support', 'மின்னஞ்சல்')}
                    </div>
                    <div className="font-bold text-slate-800 dark:text-slate-200 truncate">{profile.email}</div>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
                  <div className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider mb-1.5">
                    {tx('Standard Mandi Tariff', 'நிலையான மண்டி கட்டணங்கள்')}
                  </div>
                  <div className="grid grid-cols-4 gap-1 text-center font-mono text-[11px]">
                    <div className="bg-white dark:bg-slate-800 p-1 rounded-sm border border-emerald-100 dark:border-emerald-900">
                      <div className="text-[9px] text-slate-400">{tx('Comm', 'கமிஷன்')}</div>
                      <div className="font-bold text-emerald-700 dark:text-emerald-400">{profile.defaultCommissionPercent}%</div>
                    </div>
                    <div className="bg-white dark:bg-slate-800 p-1 rounded-sm border border-emerald-100 dark:border-emerald-900">
                      <div className="text-[9px] text-slate-400">{tx('Coolie', 'கூலி')}</div>
                      <div className="font-bold text-slate-700 dark:text-slate-300">₹{profile.defaultCooliePerUnit}</div>
                    </div>
                    <div className="bg-white dark:bg-slate-800 p-1 rounded-sm border border-emerald-100 dark:border-emerald-900">
                      <div className="text-[9px] text-slate-400">{tx('Rent', 'வாடகை')}</div>
                      <div className="font-bold text-slate-700 dark:text-slate-300">₹{profile.defaultRentPerUnit}</div>
                    </div>
                    <div className="bg-white dark:bg-slate-800 p-1 rounded-sm border border-emerald-100 dark:border-emerald-900">
                      <div className="text-[9px] text-slate-400">{tx('Magimai', 'மகிமை')}</div>
                      <div className="font-bold text-slate-700 dark:text-slate-300">₹{profile.defaultMagimaiPerUnit}</div>
                    </div>
                  </div>
                </div>
              </div>

              {onNavigate && (
                <button
                  onClick={() => {
                    setShowMandiDetails(false);
                    onNavigate('/profile');
                  }}
                  className="mt-3 w-full py-2 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-sm cursor-pointer"
                >
                  <span>{tx('Open Mandi Profile & Settings', 'மண்டி விவரம் & அமைப்புகளை திற')}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Controls: Shed, Role, Theme, Notifications, Profile menu */}
      <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-2.5">
        {/* Branch / Shed Dropdown */}
        <div className="relative hidden md:block" ref={branchRef}>
          <button
            onClick={() => {
              const next = !showBranchDropdown;
              closeAll();
              setShowBranchDropdown(next);
            }}
            className="flex items-center gap-1.5 bg-slate-100/90 dark:bg-slate-800/90 hover:bg-slate-200/70 dark:hover:bg-slate-700/80 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-all cursor-pointer"
            title={tx('Switch operating shed / branch', 'செயல்படும் கொட்டகை / கிளையை மாற்று')}
          >
            <Warehouse className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            <span className="truncate max-w-[140px] lg:max-w-[180px] font-bold">{activeBranch}</span>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${showBranchDropdown ? 'rotate-180' : ''}`} />
          </button>

          {showBranchDropdown && (
            <div className="absolute right-0 mt-1.5 w-64 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
              <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800">
                {tx('Operating Shed Locations', 'செயல்படும் கொட்டகைகள்')}
              </div>
              <div className="py-1">
                {profile.branches.map(b => {
                  const isSelected = activeBranch === b;
                  return (
                    <button
                      key={b}
                      onClick={() => {
                        setActiveBranch(b);
                        setShowBranchDropdown(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs font-bold text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 font-black'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Warehouse className={`w-3.5 h-3.5 ${isSelected ? 'text-emerald-600' : 'text-slate-400'}`} />
                        <span>{b}</span>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* RBAC Role Dropdown */}
        <div className="relative hidden sm:block" ref={roleRef}>
          <button
            onClick={() => {
              const next = !showRoleDropdown;
              closeAll();
              setShowRoleDropdown(next);
            }}
            className="flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100/70 dark:hover:bg-amber-900/40 px-2.5 py-1.5 rounded-lg border border-amber-200 dark:border-amber-800/60 text-xs font-bold text-amber-900 dark:text-amber-300 transition-all cursor-pointer"
            title={tx('Switch staff role (controls sidebar access)', 'பணி நிலையை மாற்று (பக்கப்பட்டி அனுமதி)')}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
            <span className="hidden md:inline font-medium text-amber-800 dark:text-amber-400">{tx('Role:', 'பணி நிலை:')}</span>
            <span>{activeRoleLabel}</span>
            <ChevronDown className={`w-3.5 h-3.5 text-amber-700 dark:text-amber-400 transition-transform ${showRoleDropdown ? 'rotate-180' : ''}`} />
          </button>

          {showRoleDropdown && (
            <div className="absolute right-0 mt-1.5 w-72 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
              <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span>{tx('Select Operating Role', 'பணி நிலையை தேர்வு செய்க')}</span>
                <span className="text-[9px] text-amber-600 font-bold">{tx('Filters Sidebar', 'பக்கப்பட்டியை வடிகட்டும்')}</span>
              </div>
              <div className="py-1 max-h-80 overflow-y-auto">
                {roles.map(r => {
                  const isSelected = activeRole === r.role;
                  return (
                    <button
                      key={r.role}
                      onClick={() => {
                        setActiveRole(r.role);
                        setShowRoleDropdown(false);
                      }}
                      className={`w-full flex items-start justify-between px-3 py-2 text-xs text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-amber-50/80 dark:bg-amber-950/60 text-amber-950 dark:text-amber-200 font-bold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <span className="text-base">{r.icon}</span>
                        <div>
                          <div className="font-extrabold leading-tight">{r.label}</div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">{r.desc}</div>
                        </div>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Dark / Light Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-1.5 sm:p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer border border-slate-200 dark:border-slate-700"
          title={theme === 'dark' ? tx('Switch to Light Mode', 'பகல் பார்வைக்கு மாற்று') : tx('Switch to Dark Mode', 'இரவு பார்வைக்கு மாற்று')}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
        </button>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => {
              const next = !showNotifications;
              closeAll();
              setShowNotifications(next);
            }}
            className="relative p-1.5 sm:p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer border border-slate-200 dark:border-slate-700"
            title={tx('Mandi Alerts', 'மண்டி அறிவிப்புகள்')}
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-600 text-white rounded-full text-[10px] font-black flex items-center justify-center animate-bounce shadow-xs">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-3.5 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800 mb-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    {tx('Mandi Activity Alerts', 'மண்டி செயல்பாட்டு அறிவிப்புகள்')}
                  </h3>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                      {unreadCount} {tx('new', 'புதியவை')}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setShowNotifications(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label={tx('Close', 'மூடு')}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="max-h-72 overflow-y-auto space-y-2">
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-4">{tx('No active alerts', 'அறிவிப்புகள் இல்லை')}</p>
                ) : (
                  notifications.map(n => (
                    <div
                      key={n.id}
                      onClick={() => markNotificationRead(n.id)}
                      className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                        n.read
                          ? 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                          : 'bg-emerald-50/60 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-slate-900 dark:text-slate-100 font-medium'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold flex items-center gap-1.5">
                          {n.type === 'success' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                          {n.type === 'warning' && <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
                          {n.type === 'info' && <Info className="w-3.5 h-3.5 text-blue-600" />}
                          {pick(n.title, n.titleTa)}
                        </span>
                        <span className="text-[10px] text-slate-400">{n.timestamp}</span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">{pick(n.message, n.messageTa)}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile Menu: Demo Data, Clear, Language */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => {
              const next = !showProfileMenu;
              closeAll();
              setShowProfileMenu(next);
            }}
            aria-haspopup="menu"
            aria-expanded={showProfileMenu}
            className="flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-900 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-xs font-bold transition-all shadow-2xs cursor-pointer"
            title={tx('Profile, data & language', 'சுயவிவரம், தரவு & மொழி')}
          >
            <span className="w-6 h-6 rounded-md bg-emerald-700 text-white flex items-center justify-center text-[11px] font-black">
              {userInitial}
            </span>
            <span className="hidden xl:inline max-w-[110px] truncate">{tx('Profile', 'சுயவிவரம்')}</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showProfileMenu ? 'rotate-180' : ''}`} />
          </button>

          {showProfileMenu && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 z-50 animate-in fade-in zoom-in-95 duration-150 text-slate-800 dark:text-slate-100 overflow-hidden"
            >
              {/* User header */}
              <div className="flex items-center gap-3 p-3.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800">
                <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center font-black text-base shrink-0">
                  {userInitial}
                </div>
                <div className="min-w-0">
                  <div className="font-extrabold text-sm truncate">{userName}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {activeRoleLabel} • {activeBranch}
                  </div>
                </div>
              </div>

              {/* Mandi profile link */}
              {onNavigate && (
                <div className="p-1.5 border-b border-slate-100 dark:border-slate-800">
                  <button
                    role="menuitem"
                    onClick={() => {
                      setShowProfileMenu(false);
                      onNavigate('/profile');
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer text-left"
                  >
                    <UserCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <span>{tx('Mandi Profile & Settings', 'மண்டி சுயவிவரம் & அமைப்புகள்')}</span>
                  </button>
                </div>
              )}

              {/* Data section */}
              <div className="p-1.5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5 px-2.5 pt-1 pb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  <Database className="w-3 h-3" />
                  {tx('Data', 'தரவு')}
                </div>
                <button
                  role="menuitem"
                  onClick={() => {
                    setShowProfileMenu(false);
                    loadDemoData();
                  }}
                  className="w-full flex items-start gap-2.5 px-2.5 py-2 rounded-lg text-xs hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer text-left"
                >
                  <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">{tx('Load Demo Data', 'மாதிரி தரவை ஏற்று')}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      {tx('Fill the app with sample farmers, buyers and bills', 'மாதிரி விவசாயிகள், வியாபாரிகள், பில்களை ஏற்றும்')}
                    </div>
                  </div>
                </button>
                <button
                  role="menuitem"
                  onClick={handleClearData}
                  className="w-full flex items-start gap-2.5 px-2.5 py-2 rounded-lg text-xs hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer text-left text-red-600 dark:text-red-400"
                >
                  <Trash2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">{tx('Clear All Data', 'அனைத்து தரவையும் அழி')}</div>
                    <div className="text-[10px] text-red-500/80 dark:text-red-400/80">
                      {tx('Start fresh for manual entry', 'நேரடி உள்ளீட்டிற்கு புதிதாக தொடங்கு')}
                    </div>
                  </div>
                </button>
              </div>

              {/* Language section */}
              <div className="p-1.5">
                <div className="flex items-center gap-1.5 px-2.5 pt-1 pb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  <Globe className="w-3 h-3" />
                  {tx('Language', 'மொழி')}
                </div>
                {([
                  { code: 'en', label: 'English', sub: 'English' },
                  { code: 'ta', label: 'தமிழ்', sub: 'Tamil' },
                ] as const).map(opt => {
                  const isSelected = language === opt.code;
                  return (
                    <button
                      key={opt.code}
                      role="menuitemradio"
                      aria-checked={isSelected}
                      onClick={() => {
                        setLanguage(opt.code);
                        setShowProfileMenu(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer text-left ${
                        isSelected
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 font-extrabold'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="w-6 text-center text-[10px] font-black text-slate-400">{opt.code.toUpperCase()}</span>
                        <span>{opt.label}</span>
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
