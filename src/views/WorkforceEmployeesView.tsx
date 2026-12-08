import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Employee, Role } from '../types';
import {
  ROLE_DEFAULT_PERMISSIONS,
  PERMISSION_GROUPS,
  ALL_PERMISSION_KEYS,
  MANDATORY_PERMISSIONS,
  normalizePermissions,
} from '../utils/rbac';
import {
  UserCheck,
  UserPlus,
  Key,
  Lock,
  Unlock,
  ShieldAlert,
  Search,
  X,
  Building2,
  Check,
  Calendar,
  Briefcase,
  ShieldCheck,
} from 'lucide-react';

const ROLES: Role[] = ['Manager', 'Supervisor', 'Auctioneer', 'Accountant', 'Quality Checker', 'Worker'];

/**
 * Page-access picker grouped exactly like the sidebar.
 * Dashboard is always on (it is everyone's landing page).
 */
const AccessEditor: React.FC<{ value: string[]; onChange: (next: string[]) => void }> = ({ value, onChange }) => {
  const { tx } = useApp();
  const selected = new Set(value);
  const setKeys = (keys: string[], on: boolean) => {
    const next = new Set(selected);
    keys.forEach(k => {
      if (MANDATORY_PERMISSIONS.includes(k)) return;
      if (on) next.add(k);
      else next.delete(k);
    });
    onChange(normalizePermissions([...next]));
  };
  const total = ALL_PERMISSION_KEYS.length;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-bold text-slate-700">
          {tx(`Page access: ${value.length} of ${total} pages`, `பக்க அனுமதி: ${total} இல் ${value.length} பக்கங்கள்`)}
        </span>
        <span className="flex gap-2">
          <button type="button" onClick={() => setKeys(ALL_PERMISSION_KEYS, true)} className="font-bold text-emerald-700 hover:underline">
            {tx('Select all', 'அனைத்தும்')}
          </button>
          <button type="button" onClick={() => setKeys(ALL_PERMISSION_KEYS, false)} className="font-bold text-slate-500 hover:underline">
            {tx('Clear', 'அழி')}
          </button>
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {PERMISSION_GROUPS.map(g => {
          const keys = g.modules.map(m => m.key);
          const on = keys.filter(k => selected.has(k)).length;
          const all = on === keys.length;
          return (
            <div key={g.id} className="rounded-xl border border-slate-200 bg-white">
              <label className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-100 cursor-pointer select-none">
                <span className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wide text-slate-600">
                  <input
                    type="checkbox"
                    checked={all}
                    ref={el => {
                      if (el) el.indeterminate = on > 0 && !all;
                    }}
                    onChange={() => setKeys(keys, !all)}
                    className="rounded-sm text-emerald-600 focus:ring-emerald-500"
                  />
                  {tx(g.titleEn, g.titleTa)}
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {on}/{keys.length}
                </span>
              </label>
              <div className="px-3 py-2 space-y-1.5">
                {g.modules.map(m => {
                  const locked = MANDATORY_PERMISSIONS.includes(m.key);
                  return (
                    <label
                      key={m.key}
                      className={`flex items-center gap-2 text-[11px] select-none ${locked ? 'text-slate-400' : 'text-slate-700 cursor-pointer'}`}
                    >
                      <input
                        type="checkbox"
                        checked={selected.has(m.key)}
                        disabled={locked}
                        onChange={() => setKeys([m.key], !selected.has(m.key))}
                        className="rounded-sm text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>{tx(m.labelEn, m.labelTa)}</span>
                      {locked && <span className="text-[9px]">({tx('always', 'எப்போதும்')})</span>}
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const WorkforceEmployeesView: React.FC = () => {
  const {
    t,
    tx,
    pick,
    employees,
    addEmployee,
    updateEmployee,
    resetEmployeePassword,
    addNotification,
    activeRole,
    profile,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [resetPassEmp, setResetPassEmp] = useState<Employee | null>(null);
  const [newPassword, setNewPassword] = useState('Agent@12970');
  const [editEmp, setEditEmp] = useState<Employee | null>(null);
  const [editRole, setEditRole] = useState<Role>('Worker');
  const [editPerms, setEditPerms] = useState<string[]>([]);

  const openEditAccess = (emp: Employee) => {
    setEditEmp(emp);
    setEditRole(emp.role);
    setEditPerms(normalizePermissions(emp.permissions));
  };

  const saveEditAccess = () => {
    if (!editEmp) return;
    updateEmployee({ ...editEmp, role: editRole, permissions: normalizePermissions(editPerms) });
    addNotification(
      'Access Updated',
      `${editEmp.name}: ${editPerms.length} pages allowed.`,
      'success',
      'அனுமதி புதுப்பிக்கப்பட்டது',
      `${editEmp.nameTamil || editEmp.name}: ${editPerms.length} பக்கங்கள் அனுமதி.`
    );
    setEditEmp(null);
  };

  // Add Employee Form State
  const [formData, setFormData] = useState({
    name: '',
    nameTamil: '',
    mobile: '',
    role: 'Supervisor' as Role,
    joiningDate: new Date().toISOString().slice(0, 10),
    salaryBasis: 'Monthly' as 'Monthly' | 'Daily' | 'Weekly',
    baseSalary: 28000,
    overtimeRatePerHour: 150,
    portalAccess: true,
    password: 'Agent@12970',
    permissions: normalizePermissions(ROLE_DEFAULT_PERMISSIONS['Supervisor']),
    branches: ['Main Mandi Yard 1'],
  });

  const handleRoleChange = (selectedRole: Role) => {
    const isPortalAllowed = ['Manager', 'Supervisor', 'Auctioneer', 'Accountant'].includes(selectedRole);
    setFormData({
      ...formData,
      role: selectedRole,
      portalAccess: isPortalAllowed,
      permissions: normalizePermissions(ROLE_DEFAULT_PERMISSIONS[selectedRole]),
    });
  };


  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.mobile) {
      alert(tx('Please enter Name and Mobile', 'பெயர் மற்றும் கைபேசி எண்ணை உள்ளிடவும்'));
      return;
    }

    addEmployee({
      code: 'EMP-' + Math.floor(1000 + Math.random() * 9000),
      name: formData.name,
      nameTamil: formData.nameTamil || formData.name,
      mobile: formData.mobile,
      role: formData.role,
      joiningDate: formData.joiningDate,
      salaryBasis: formData.salaryBasis,
      baseSalary: Number(formData.baseSalary),
      overtimeRatePerHour: Number(formData.overtimeRatePerHour),
      portalAccess: formData.portalAccess,
      password: formData.password,
      permissions: normalizePermissions(formData.permissions),
      branches: formData.branches,
    });

    setShowAddModal(false);
  };

  const filteredEmployees = employees.filter(e => {
    const q = searchQuery.toLowerCase();
    return (
      e.name.toLowerCase().includes(q) ||
      e.code.toLowerCase().includes(q) ||
      e.role.toLowerCase().includes(q) ||
      e.mobile.includes(q)
    );
  });


  const roleLabel = (r: string) =>
    ({
      Manager: tx('Manager', 'மேலாளர்'),
      Supervisor: tx('Supervisor', 'மேற்பார்வையாளர்'),
      Auctioneer: tx('Auctioneer', 'ஏலதாரர்'),
      Accountant: tx('Accountant', 'கணக்காளர்'),
      'Quality Checker': tx('Quality Checker', 'தர ஆய்வாளர்'),
      Worker: tx('Worker', 'தொழிலாளி'),
    } as Record<string, string>)[r] ?? r;

  const salaryBasisLabel = (b: string) =>
    ({
      Monthly: tx('Monthly', 'மாதாந்திர'),
      Daily: tx('Daily', 'தினசரி'),
      Weekly: tx('Weekly', 'வாராந்திர'),
    } as Record<string, string>)[b] ?? b;


  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">{t('employeeDetails')}</h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t('employeeSubtitle')}</p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-all shadow-md shadow-emerald-700/20"
        >
          <UserPlus className="w-4 h-4" />
          <span>{t('addEmployee')}</span>
        </button>
      </div>

      {/* Staff Directory Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3 items-center justify-between bg-slate-50/50">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder={tx('Search staff by name, code, role, phone...', 'பெயர், குறியீடு, பொறுப்பு, கைபேசி மூலம் பணியாளரைத் தேடுக...')}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-hidden focus:border-emerald-600 bg-white"
            />
          </div>
          <div className="text-xs text-slate-500 font-medium">
            {tx('Active Staff', 'பணியில் உள்ளவர்கள்')}: <strong className="text-slate-900">{employees.length}</strong>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="py-3 px-4">{t('employeeCode')}</th>
                <th className="py-3 px-4">{t('fullName')}</th>
                <th className="py-3 px-4">{t('assignedRole')}</th>
                <th className="py-3 px-4">{tx('Phone', 'கைபேசி')}</th>
                <th className="py-3 px-4">{tx('Salary Basis', 'சம்பள முறை')}</th>
                <th className="py-3 px-4 text-right">{t('baseWage')}</th>
                <th className="py-3 px-4 text-center">{t('portalAccess')}</th>
                <th className="py-3 px-4">{tx('Page Access', 'பக்க அனுமதி')}</th>
                <th className="py-3 px-4 text-center">{tx('Actions', 'செயல்கள்')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEmployees.map(emp => (
                <tr key={emp.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-slate-700">{emp.code}</td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-900">{pick(emp.name, emp.nameTamil)}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-900 border border-indigo-200">
                      {roleLabel(emp.role)}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-600">{emp.mobile}</td>
                  <td className="py-3 px-4 text-slate-600">
                    {salaryBasisLabel(emp.salaryBasis)} ({tx('OT', 'கூடுதல் நேரம்')}: ₹{emp.overtimeRatePerHour}/{tx('hr', 'மணி')})
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                    ₹{emp.baseSalary.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      onClick={() =>
                        updateEmployee({ ...emp, portalAccess: !emp.portalAccess })
                      }
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold transition-all ${
                        emp.portalAccess
                          ? 'bg-green-100 text-green-800 border border-green-300'
                          : 'bg-red-100 text-red-800 border border-red-300'
                      }`}
                    >
                      {emp.portalAccess ? (
                        <>
                          <Unlock className="w-3 h-3 text-green-700" />
                          <span>{tx('Enabled', 'இயக்கத்தில்')}</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3 h-3 text-red-700" />
                          <span>{tx('Locked', 'பூட்டப்பட்டது')}</span>
                        </>
                      )}
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    {(() => {
                      const perms = new Set(normalizePermissions(emp.permissions));
                      return (
                        <div className="max-w-xs space-y-1">
                          <div className="text-[10px] font-bold text-slate-500">
                            {tx(`${perms.size} of ${ALL_PERMISSION_KEYS.length} pages`, `${ALL_PERMISSION_KEYS.length} இல் ${perms.size} பக்கங்கள்`)}
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {PERMISSION_GROUPS.map(g => {
                              const allowed = g.modules.filter(m => perms.has(m.key));
                              if (allowed.length === 0) return null;
                              const full = allowed.length === g.modules.length;
                              return (
                                <span
                                  key={g.id}
                                  title={allowed.map(m => tx(m.labelEn, m.labelTa)).join(', ')}
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                                    full
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                      : 'bg-amber-50 text-amber-800 border-amber-200'
                                  }`}
                                >
                                  {tx(g.titleEn, g.titleTa)} {full ? '' : `${allowed.length}/${g.modules.length}`}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </td>
                  <td className="py-3 px-4 text-center whitespace-nowrap">
                    <button
                      onClick={() => openEditAccess(emp)}
                      className="inline-flex items-center gap-1 px-2 py-1 mr-1 rounded-md text-[11px] font-bold text-emerald-700 border border-emerald-200 hover:bg-emerald-50 transition-colors"
                      title={tx('Edit role & page access', 'பொறுப்பு & பக்க அனுமதியை மாற்று')}
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {tx('Access', 'அனுமதி')}
                    </button>
                    <button
                      onClick={() => setResetPassEmp(emp)}
                      className="p-1.5 rounded-md text-slate-600 hover:text-amber-700 hover:bg-amber-50 transition-colors"
                      title={tx('Reset Staff Password', 'பணியாளர் கடவுச்சொல்லை மாற்று')}
                    >
                      <Key className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Employee Wizard Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-emerald-400" />
                <h3 className="font-extrabold text-sm">{t('addEmployee')}</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-md text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              {/* Step 1: General Info */}
              <div className="space-y-3">
                <h4 className="font-bold text-slate-700 uppercase tracking-wider text-[11px] pb-1 border-b border-slate-200">
                  {tx('Step 1: General Staff Information', 'படி 1: பணியாளர் பொது விவரங்கள்')}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">
                      {tx('Full Name', 'முழுப் பெயர் (ஆங்கிலத்தில்)')} <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={tx('e.g. V. Muthukumar', 'எ.கா. V. Muthukumar')}
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1 font-tamil">
                      {tx('Tamil Name', 'பெயர் (தமிழில்)')}
                    </label>
                    <input
                      type="text"
                      placeholder="எ.கா. வி. முத்துக்குமார்"
                      value={formData.nameTamil}
                      onChange={e => setFormData({ ...formData, nameTamil: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600 font-tamil"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">
                      {tx('Mobile Phone (Login ID)', 'கைபேசி எண் (உள்நுழைவு ID)')} <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      placeholder="9842100000"
                      value={formData.mobile}
                      onChange={e => setFormData({ ...formData, mobile: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">{tx('Joining Date', 'பணியில் சேர்ந்த தேதி')}</label>
                    <input
                      type="date"
                      value={formData.joiningDate}
                      onChange={e => setFormData({ ...formData, joiningDate: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">{tx('Salary Basis', 'சம்பள முறை')}</label>
                    <select
                      value={formData.salaryBasis}
                      onChange={e =>
                        setFormData({
                          ...formData,
                          salaryBasis: e.target.value as 'Monthly' | 'Daily' | 'Weekly',
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600"
                    >
                      <option value="Monthly">{tx('Monthly Salary', 'மாதச் சம்பளம்')}</option>
                      <option value="Daily">{tx('Daily Wage', 'தினக் கூலி')}</option>
                      <option value="Weekly">{tx('Weekly', 'வாராந்திர')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">
                      {tx('Base Salary (₹)', 'அடிப்படைச் சம்பளம் (₹)')}
                    </label>
                    <input
                      type="number"
                      required
                      value={formData.baseSalary}
                      onChange={e => setFormData({ ...formData, baseSalary: Number(e.target.value) })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">
                      {tx('Overtime Rate (₹ / Hour)', 'கூடுதல் நேர விகிதம் (₹ / மணி)')}
                    </label>
                    <input
                      type="number"
                      required
                      value={formData.overtimeRatePerHour}
                      onChange={e =>
                        setFormData({ ...formData, overtimeRatePerHour: Number(e.target.value) })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-hidden focus:border-emerald-600 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Step 2: Role & Dynamic RBAC Presets */}
              <div className="space-y-3 pt-2">
                <h4 className="font-bold text-slate-700 uppercase tracking-wider text-[11px] pb-1 border-b border-slate-200">
                  {tx('Step 2: Assign Mandi Role & RBAC Suite', 'படி 2: மண்டி பொறுப்பு & அணுகல் அனுமதிகள்')}
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ROLES.map(r => (
                    <button
                      type="button"
                      key={r}
                      onClick={() => handleRoleChange(r)}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-left ${
                        formData.role === r
                          ? 'bg-emerald-700 text-white border-emerald-800 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {roleLabel(r)}
                    </button>
                  ))}
                </div>

                {/* Page access, grouped like the sidebar */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <AccessEditor
                    value={formData.permissions}
                    onChange={next => setFormData({ ...formData, permissions: next })}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold shadow-md shadow-emerald-700/20"
                >
                  {tx('Complete Staff Setup', 'பணியாளர் பதிவை முடி')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Role & Page Access Modal */}
      {editEmp && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="font-extrabold text-sm">{tx('Edit Role & Page Access', 'பொறுப்பு & பக்க அனுமதி மாற்றம்')}</h3>
                  <p className="text-[11px] text-slate-400">
                    {pick(editEmp.name, editEmp.nameTamil)} • {editEmp.code}
                  </p>
                </div>
              </div>
              <button onClick={() => setEditEmp(null)} className="p-1 rounded-md text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-700">{tx('Role', 'பொறுப்பு')}</span>
                  <button
                    type="button"
                    onClick={() => setEditPerms(normalizePermissions(ROLE_DEFAULT_PERMISSIONS[editRole]))}
                    className="text-[11px] font-bold text-emerald-700 hover:underline"
                  >
                    {tx('Reset to role defaults', 'பொறுப்பின் இயல்பு அனுமதிக்கு மாற்று')}
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ROLES.map(r => (
                    <button
                      type="button"
                      key={r}
                      onClick={() => {
                        setEditRole(r);
                        setEditPerms(normalizePermissions(ROLE_DEFAULT_PERMISSIONS[r]));
                      }}
                      className={`p-2 rounded-xl border text-xs font-bold transition-all text-left ${
                        editRole === r
                          ? 'bg-emerald-700 text-white border-emerald-800 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {roleLabel(r)}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-slate-500">
                  {tx(
                    'Changing the role loads that role’s default pages. You can then tick or untick individual pages.',
                    'பொறுப்பை மாற்றினால் அதன் இயல்பு பக்கங்கள் ஏற்றப்படும். பின்னர் தனித்தனியாக மாற்றலாம்.'
                  )}
                </p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <AccessEditor value={editPerms} onChange={setEditPerms} />
              </div>

              {editEmp.role === activeRole && (
                <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  {tx(
                    'This employee matches the role you are viewing as, so the sidebar will update as soon as you save.',
                    'இந்த பணியாளர் தற்போதைய பொறுப்புடன் பொருந்துவதால், சேமித்தவுடன் பக்கப்பட்டி மாறும்.'
                  )}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button onClick={() => setEditEmp(null)} className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold">
                  {t('cancel')}
                </button>
                <button onClick={saveEditAccess} className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold shadow-md shadow-emerald-700/20">
                  {tx('Save Access', 'அனுமதியை சேமி')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Password Reset Modal */}
      {resetPassEmp && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Key className="w-5 h-5 text-amber-400" />
                <h3 className="font-extrabold text-sm">{tx('Reset Password', 'கடவுச்சொல் மாற்றம்')}</h3>
              </div>
              <button
                onClick={() => setResetPassEmp(null)}
                className="p-1 rounded-md text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <p className="text-slate-600">
                {tx('Set new portal login password for', 'புதிய உள்நுழைவு கடவுச்சொல் அமைக்கவும் —')} <strong>{pick(resetPassEmp.name, resetPassEmp.nameTamil)}</strong> ({resetPassEmp.code}):
              </p>
              <div>
                <label className="block text-slate-600 font-semibold mb-1">{tx('New Password', 'புதிய கடவுச்சொல்')}</label>
                <input
                  type="text"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono font-bold"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  onClick={() => setResetPassEmp(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={() => {
                    resetEmployeePassword(resetPassEmp.id, newPassword);
                    setResetPassEmp(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
                >
                  {tx('Update Password', 'கடவுச்சொல்லைப் புதுப்பி')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
