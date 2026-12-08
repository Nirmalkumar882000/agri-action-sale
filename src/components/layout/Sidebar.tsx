import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  LayoutDashboard,
  Users,
  Building2,
  PackageCheck,
  Gavel,
  Radio,
  FileSpreadsheet,
  UserCheck,
  CalendarCheck,
  WalletCards,
  ReceiptText,
  Lock,
  ArrowRight,
  Store,
  BookOpen,
  X,
  Search,
  Sprout,
  ShoppingCart,
  Wallet,
} from 'lucide-react';

interface SidebarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  isOpen?: boolean;
  onClose?: () => void;
}

interface NavItem {
  id: string;
  path: string;
  labelEn: string;
  labelTa: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  id: string;
  titleEn: string;
  titleTa: string;
  stageMeta: string;
  icon: React.ComponentType<{ className?: string }>;
  items: NavItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({ currentPath, onNavigate, isOpen, onClose }) => {
  const { language, activeRole, hasPermission, profile } = useApp();
  const brandName = language === 'ta'
    ? (profile.shopNameTamil || profile.shopName || 'கமிஷன் கடை')
    : (profile.shopName || 'COMMISSION SHOP');
  const ROLE_LABELS_TA: Record<string, string> = {
    Manager: 'மேலாளர்',
    Supervisor: 'மேற்பார்வையாளர்',
    Auctioneer: 'ஏலதாரர்',
    Accountant: 'கணக்காளர்',
    'Quality Checker': 'தர ஆய்வாளர்',
    Worker: 'தொழிலாளி',
  };
  const roleLabel = language === 'ta' ? ROLE_LABELS_TA[activeRole] ?? activeRole : activeRole;
  const [searchQuery, setSearchQuery] = useState('');
  const [isCollapsed, setIsCollapsed] = useState(false);

  const groups: NavGroup[] = [
    {
      id: 'overview',
      titleEn: 'OVERVIEW',
      titleTa: 'முகப்பு',
      stageMeta: 'Stage 1/5',
      icon: LayoutDashboard,
      items: [
        {
          id: 'dashboard',
          path: '/dashboard',
          labelEn: 'Mandi Dashboard',
          labelTa: 'மண்டி முகப்பு பலகை',
          icon: LayoutDashboard,
        },
        {
          id: 'profile',
          path: '/profile',
          labelEn: 'Mandi Profile & Settings',
          labelTa: 'மண்டி சுயவிவரம் & அமைப்புகள்',
          icon: Store,
        },
      ],
    },
    {
      id: 'parties',
      titleEn: 'PARTIES & CATALOG',
      titleTa: 'தரப்பினர்கள் & பொருட்கள்',
      stageMeta: 'Stage 2/5',
      icon: ShoppingCart,
      items: [
        {
          id: 'sellers',
          path: '/sellers',
          labelEn: 'Farmers (Sellers)',
          labelTa: 'விவசாயிகள்',
          icon: Users,
        },
        {
          id: 'buyers',
          path: '/buyers',
          labelEn: 'Buyers',
          labelTa: 'வியாபாரிகள்',
          icon: Building2,
        },
        {
          id: 'products',
          path: '/products',
          labelEn: 'Commodities & Products',
          labelTa: 'விளைபொருட்கள் & ரகங்கள்',
          icon: PackageCheck,
        },
      ],
    },
    {
      id: 'auction',
      titleEn: 'AUCTION FLOOR',
      titleTa: 'ஏல மேடை',
      stageMeta: 'Stage 3/5',
      icon: Gavel,
      items: [
        {
          id: 'offline',
          path: '/offline',
          labelEn: 'Mandi Floor Auction',
          labelTa: 'மண்டி நேரடி தரை ஏலம்',
          icon: Gavel,
        },
        {
          id: 'offline-live',
          path: '/offline/live',
          labelEn: 'Live Floor Calling Desk',
          labelTa: 'நேரலை கூவல் மேடை',
          icon: Radio,
        },
      ],
    },
    {
      id: 'finance',
      titleEn: 'LEDGER & REPORTS',
      titleTa: 'கணக்கு & அறிக்கைகள்',
      stageMeta: 'Stage 4/5',
      icon: Wallet,
      items: [
        {
          id: 'ledger',
          path: '/ledger',
          labelEn: 'Financial Ledger & Cash Book',
          labelTa: 'நிதி பேரேடு & கணக்கு ஏடு',
          icon: BookOpen,
        },
        {
          id: 'reports',
          path: '/reports',
          labelEn: 'Reports & Billing',
          labelTa: 'அறிக்கைகள் & பில்லிங்',
          icon: FileSpreadsheet,
        },
      ],
    },
    {
      id: 'workforce',
      titleEn: 'WORKFORCE & STAFF',
      titleTa: 'பணியாளர் மேலாண்மை',
      stageMeta: 'Stage 5/5',
      icon: UserCheck,
      items: [
        {
          id: 'employee-details',
          path: '/workforce/employee-details',
          labelEn: 'Employee Details',
          labelTa: 'பணியாளர் விவரம்',
          icon: UserCheck,
        },
        {
          id: 'attendance',
          path: '/workforce/attendance',
          labelEn: 'Daily Shift Attendance',
          labelTa: 'தினசரி வருகை பதிவு',
          icon: CalendarCheck,
        },
        {
          id: 'advances',
          path: '/workforce/advances',
          labelEn: 'Staff Cash Advances',
          labelTa: 'பணியாளர் முன்பணம்',
          icon: WalletCards,
        },
        {
          id: 'salary-payroll',
          path: '/workforce/salary-payroll',
          labelEn: 'Salary & Payroll',
          labelTa: 'சம்பளம் & பட்டியல்',
          icon: ReceiptText,
        },
      ],
    },
  ];

  const [activeGroupId, setActiveGroupId] = useState<string>(() => {
    const found = groups.find(g => g.items.some(i => i.path === currentPath));
    return found ? found.id : groups[0].id;
  });

  useEffect(() => {
    const found = groups.find(g => g.items.some(i => i.path === currentPath));
    if (found && found.id !== activeGroupId) {
      setActiveGroupId(found.id);
    }
  }, [currentPath]);

  const activeGroup = groups.find(g => g.id === activeGroupId) || groups[0];
  const activeGroupIndex = groups.findIndex(g => g.id === activeGroupId);
  const nextGroup = groups[(activeGroupIndex + 1) % groups.length];

  const handleNav = (path: string) => {
    const parent = groups.find(g => g.items.some(i => i.path === path));
    if (parent) setActiveGroupId(parent.id);
    if (onClose) onClose();
    onNavigate(path);
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ groupLabel: string; item: NavItem }> = [];
    groups.forEach(g => {
      g.items.forEach(item => {
        if (
          item.labelEn.toLowerCase().includes(q) ||
          item.labelTa.toLowerCase().includes(q) ||
          g.titleEn.toLowerCase().includes(q)
        ) {
          results.push({ groupLabel: language === 'ta' ? g.titleTa : g.titleEn, item });
        }
      });
    });
    return results;
  }, [searchQuery, language]);

  return (
    <aside
      className={`
        fixed inset-y-0 left-0 z-50 bg-[#02181B] border-r border-[#083035]
        flex h-full max-h-full overflow-hidden shrink-0 transition-all duration-300 ease-in-out
        lg:static lg:translate-x-0
        ${isCollapsed ? 'lg:w-[72px]' : 'w-[332px]'}
        ${isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}
      `}
    >
      {/* 72px Dark Icon Rail */}
      <div className="flex w-[72px] shrink-0 flex-col items-center border-r border-[#083035] bg-[#02181B] py-3">
        <button
          type="button"
          onClick={() => handleNav('/dashboard')}
          title={brandName}
          className="mb-4 flex size-11 items-center justify-center rounded-2xl bg-[#F59E0B] text-[#062427] shadow-lg transition-all hover:scale-105 cursor-pointer"
        >
          <Sprout className="size-6 stroke-[2.5]" />
        </button>

        <div className="no-scrollbar flex flex-1 flex-col gap-3 overflow-y-auto py-1 w-full items-center">
          {groups.map(group => {
            const GroupIcon = group.icon;
            const isActive = group.id === activeGroupId;
            return (
              <div key={group.id} className="relative flex w-full justify-center">
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1.5 rounded-r-full bg-[#F59E0B]" />
                )}
                <button
                  type="button"
                  title={language === 'ta' ? group.titleTa : group.titleEn}
                  aria-label={language === 'ta' ? group.titleTa : group.titleEn}
                  onClick={() => {
                    setActiveGroupId(group.id);
                    setSearchQuery('');
                    setIsCollapsed(false);
                    if (group.items.length > 0 && hasPermission(group.items[0].path)) {
                      handleNav(group.items[0].path);
                    }
                  }}
                  className={`flex size-11 items-center justify-center rounded-2xl transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#F59E0B] text-slate-950 shadow-md'
                      : 'text-[#3F7B82] hover:bg-[#06282D] hover:text-white'
                  }`}
                >
                  <GroupIcon className={`size-5 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 260px Submenu Panel */}
      {!isCollapsed && (
      <div className="flex w-[260px] flex-1 flex-col bg-[#042024] px-4 py-4 text-slate-200 min-h-0">
        {/* Brand Header */}
        <div className="flex items-start justify-between">
          <div className="min-w-0">
            <div className="text-[16px] font-bold tracking-tight text-white truncate">
              {brandName}
            </div>
            <div className="text-[11px] text-[#4DD0C0]/80 truncate">
              {language === 'ta' ? 'செயல்பாட்டு கட்டுப்பாடு' : 'Operations Control'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (window.innerWidth < 1024 && onClose) {
                onClose();
              } else {
                setIsCollapsed(true);
              }
            }}
            aria-label={language === 'ta' ? 'பக்கப்பட்டியை சுருக்கு' : 'Collapse sidebar'}
            title={language === 'ta' ? 'பக்கப்பட்டியை சுருக்கு' : 'Collapse sidebar'}
            className="rounded-lg p-1 text-[#4DD0C0]/80 hover:bg-[#072F34] hover:text-white cursor-pointer"
          >
            <X className="size-4 lg:hidden" />
            <span className="hidden lg:inline text-xs font-bold">&lt;</span>
          </button>
        </div>

        {/* Search Box */}
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-[#3F7B82]" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={language === 'ta' ? 'தேடுக…' : 'Search modules...'}
            className="w-full rounded-xl border border-[#0D444B] bg-[#083238] py-2 pl-8 pr-7 text-xs text-white placeholder:text-[#4D868E] outline-none focus:border-[#F59E0B]/70"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={language === 'ta' ? 'தேடலை அழி' : 'Clear search'}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#4D868E] hover:text-white cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {/* Section Header */}
        <div className="flex items-center justify-between pt-4 pb-2.5 px-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#F59E0B]">
            {searchQuery
              ? (language === 'ta' ? 'தேடல் முடிவுகள்' : 'SEARCH RESULTS')
              : language === 'ta'
              ? activeGroup.titleTa
              : activeGroup.titleEn}
          </span>
          <span className="text-[10px] font-medium text-[#4DD0C0]/70">
            {searchQuery ? (language === 'ta' ? `${searchResults.length} கிடைத்தன` : `${searchResults.length} found`) : `${activeGroupIndex + 1}/${groups.length}`}
          </span>
        </div>

        {/* Menu Items */}
        <div className="scrollbar-thin flex-1 overflow-y-auto space-y-1.5 pr-1 min-h-0">
          {searchQuery ? (
            searchResults.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#3F7B82]">
                {language === 'ta' ? 'பிரிவுகள் எதுவும் இல்லை…' : 'No modules found…'}
              </div>
            ) : (
              searchResults.map(({ groupLabel, item }, idx) => {
                const Icon = item.icon;
                const isActive = currentPath === item.path;
                const allowed = hasPermission(item.path);
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!allowed}
                    style={{ animationDelay: `${idx * 35}ms` }}
                    onClick={() => allowed && handleNav(item.path)}
                    className={`nav-in w-full text-left transition-all ${
                      !allowed ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                    } ${
                      isActive
                        ? 'flex items-center gap-3 rounded-2xl bg-[#F59E0B] px-3.5 py-2.5 text-slate-950 shadow-sm'
                        : 'group flex items-center gap-3 rounded-xl px-2 py-2 text-slate-200 hover:bg-[#072F34] hover:text-white'
                    }`}
                  >
                    {isActive ? (
                      <Icon className="size-4.5 stroke-[2.2] text-slate-950 shrink-0" />
                    ) : (
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#08353B] text-[#2DD4BF] group-hover:bg-[#0A3F46] group-hover:text-[#5EEAD4] transition-colors">
                        <Icon className="size-4" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className={`text-[13px] leading-snug truncate ${isActive ? 'font-bold' : 'font-medium'}`}>
                        {language === 'ta' ? item.labelTa : item.labelEn}
                      </div>
                      <div className={`text-[10px] truncate ${isActive ? 'text-slate-900/75' : 'text-[#4DD0C0]/70'}`}>
                        {groupLabel}
                      </div>
                    </div>
                  </button>
                );
              })
            )
          ) : (
            activeGroup.items.map((item, idx) => {
              const Icon = item.icon;
              const isActive = currentPath === item.path;
              const allowed = hasPermission(item.path);
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!allowed}
                  style={{ animationDelay: `${idx * 40}ms` }}
                  onClick={() => allowed && handleNav(item.path)}
                  className={`nav-in w-full text-left transition-all ${
                    !allowed ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                  } ${
                    isActive
                      ? 'flex items-center gap-3 rounded-2xl bg-[#F59E0B] px-3.5 py-2.5 text-slate-950 shadow-sm'
                      : 'group flex items-center gap-3 rounded-xl px-2 py-2 text-slate-200 hover:bg-[#072F34] hover:text-white'
                  }`}
                >
                  {isActive ? (
                    <Icon className="size-4.5 stroke-[2.2] text-slate-950 shrink-0" />
                  ) : (
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#08353B] text-[#2DD4BF] group-hover:bg-[#0A3F46] group-hover:text-[#5EEAD4] transition-colors">
                      <Icon className="size-4" />
                    </span>
                  )}
                  <span className={`text-[13px] leading-snug truncate flex-1 ${isActive ? 'font-bold' : 'font-medium'}`}>
                    {language === 'ta' ? item.labelTa : item.labelEn}
                  </span>
                  {!allowed && <Lock className="size-3.5 text-slate-500 shrink-0" />}
                </button>
              );
            })
          )}
        </div>

        {/* Next Stage Card */}
        <div className="mt-4 pt-3 border-t border-[#083035]">
          <button
            type="button"
            onClick={() => handleNav(nextGroup.items[0].path)}
            className="group flex w-full items-center justify-between rounded-xl bg-[#083238] hover:bg-[#0C4952] border border-[#0D444B] p-3 text-xs text-white shadow-sm transition-all cursor-pointer"
          >
            <div className="text-left min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#4DD0C0]/70">
                {language === 'ta' ? 'அடுத்த நிலை' : 'NEXT STAGE'}
              </div>
              <div className="text-xs font-bold text-white truncate mt-0.5">
                {language === 'ta' ? nextGroup.titleTa : nextGroup.titleEn}
              </div>
            </div>
            <ArrowRight className="size-4 shrink-0 text-[#F59E0B] transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>

        {/* User Footer */}
        <div className="mt-3 flex items-center gap-2.5 pt-2">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#08353B] text-xs font-bold text-[#4DD0C0]">
            {activeRole.substring(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">
              {roleLabel}
            </div>
            <div className="text-[10px] text-[#4DD0C0]/70 truncate">
              {language === 'ta' ? 'மண்டி நிர்வாகம்' : 'Mandi Admin'}
            </div>
          </div>
        </div>
      </div>
      )}
    </aside>
  );
};
