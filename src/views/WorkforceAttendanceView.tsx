import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { AttendanceStatus } from '../types';
import {
  CalendarCheck,
  Save,
  CheckCheck,
  Calendar,
  Warehouse,
  Clock,
  Sparkles,
} from 'lucide-react';

export const WorkforceAttendanceView: React.FC = () => {
  const {
    t,
    tx,
    pick,
    employees,
    attendance,
    markAttendance,
    markAllPresentForDate,
    activeBranch,
    profile,
  } = useApp();

  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [selectedBranch, setSelectedBranch] = useState<string>(activeBranch);
  const [activeTab, setActiveTab] = useState<'daily' | 'monthly'>('daily');

  // Local editing state for attendance on this selected date
  const getRecord = (empId: string) => {
    return (
      attendance.find(a => a.employeeId === empId && a.date === selectedDate) || {
        status: 'P' as AttendanceStatus,
        overtimeHours: 0,
      }
    );
  };

  const handleStatusChange = (empId: string, status: AttendanceStatus) => {
    const current = getRecord(empId);
    markAttendance({
      date: selectedDate,
      employeeId: empId,
      status,
      overtimeHours: current.overtimeHours,
      branch: selectedBranch,
    });
  };

  const handleOtChange = (empId: string, otHours: number) => {
    const current = getRecord(empId);
    markAttendance({
      date: selectedDate,
      employeeId: empId,
      status: current.status,
      overtimeHours: Math.max(0, otHours),
      branch: selectedBranch,
    });
  };

  const roleLabel = (r: string) =>
    ({
      Manager: tx('Manager', 'மேலாளர்'),
      Supervisor: tx('Supervisor', 'மேற்பார்வையாளர்'),
      Auctioneer: tx('Auctioneer', 'ஏலதாரர்'),
      Accountant: tx('Accountant', 'கணக்காளர்'),
      'Quality Checker': tx('Quality Checker', 'தர ஆய்வாளர்'),
      Worker: tx('Worker', 'தொழிலாளி'),
    } as Record<string, string>)[r] ?? r;

  const handleMarkAllPresent = () => {
    markAllPresentForDate(selectedDate, selectedBranch);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">{t('shiftAttendance')}</h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t('attendanceSubtitle')}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleMarkAllPresent}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-emerald-50 hover:text-emerald-900 text-slate-700 text-xs font-bold transition-all border border-slate-200"
          >
            <CheckCheck className="w-4 h-4 text-emerald-600" />
            <span>{t('markAllPresent')}</span>
          </button>
          <button
            onClick={() =>
              alert(
                tx(
                  'Attendance records committed to LocalStorage and linked to Payroll engine!',
                  'வருகைப் பதிவுகள் சேமிக்கப்பட்டு சம்பளக் கணக்கீட்டுடன் இணைக்கப்பட்டன!'
                )
              )
            }
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-all shadow-md shadow-emerald-700/20"
          >
            <Save className="w-4 h-4" />
            <span>{t('saveAttendance')}</span>
          </button>
        </div>
      </div>

      {/* Date & Branch Controls */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-700" />
            <span className="text-xs font-bold text-slate-700">{tx('Date:', 'தேதி:')}</span>
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="p-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-900 bg-white"
            />
          </div>

          <div className="flex items-center gap-2">
            <Warehouse className="w-4 h-4 text-emerald-700" />
            <span className="text-xs font-bold text-slate-700">{tx('Branch:', 'கிளை:')}</span>
            <select
              value={selectedBranch}
              onChange={e => setSelectedBranch(e.target.value)}
              className="p-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-900 bg-white"
            >
              {profile.branches.map(b => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          {tx('Records directly feed the Monthly Salary & Payroll Engine.', 'இந்தப் பதிவுகள் நேரடியாக மாதச் சம்பளக் கணக்கீட்டில் சேரும்.')}
        </div>
      </div>

      {/* Attendance Grid */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="py-3 px-4">{tx('Code', 'குறியீடு')}</th>
                <th className="py-3 px-4">{tx('Staff Name', 'பணியாளர் பெயர்')}</th>
                <th className="py-3 px-4">{tx('Role', 'பொறுப்பு')}</th>
                <th className="py-3 px-4 text-center">{tx('Attendance', 'வருகை')}</th>
                <th className="py-3 px-4 text-center">{tx('Overtime (Hours)', 'கூடுதல் நேரம் (மணி)')}</th>
                <th className="py-3 px-4 text-right">{tx('Estimated OT Pay', 'கூடுதல் நேர ஊதியம் (மதிப்பீடு)')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {employees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    {tx(
                      'No employees registered. Add staff members in Workforce Employees or load demo data.',
                      'பணியாளர்கள் யாரும் பதிவு செய்யப்படவில்லை. பணியாளர்கள் பகுதியில் சேர்க்கவும் அல்லது மாதிரி தரவை ஏற்றவும்.'
                    )}
                  </td>
                </tr>
              ) : (
                employees.map(emp => {
                const rec = getRecord(emp.id);
                const otEarnings = rec.overtimeHours * (emp.overtimeRatePerHour || 100);

                return (
                  <tr key={emp.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-700">{emp.code}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{pick(emp.name, emp.nameTamil)}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-sm text-[10px] font-bold bg-slate-100 text-slate-700">
                        {roleLabel(emp.role)}
                      </span>
                    </td>

                    {/* Interactive P / A / HD / L Toggles */}
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
                        <button
                          type="button"
                          onClick={() => handleStatusChange(emp.id, 'P')}
                          className={`min-w-8 h-7 px-2 rounded-lg text-xs font-black transition-all whitespace-nowrap ${
                            rec.status === 'P'
                              ? 'bg-emerald-600 text-white shadow-xs scale-105'
                              : 'text-slate-600 hover:bg-slate-200'
                          }`}
                          title={tx('Present Full Day', 'முழு நாள் வருகை')}
                        >
                          {tx('Present', 'வருகை')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(emp.id, 'A')}
                          className={`min-w-8 h-7 px-2 rounded-lg text-xs font-black transition-all whitespace-nowrap ${
                            rec.status === 'A'
                              ? 'bg-red-600 text-white shadow-xs scale-105'
                              : 'text-slate-600 hover:bg-slate-200'
                          }`}
                          title={tx('Absent', 'விடுப்பு')}
                        >
                          {tx('Absent', 'விடுப்பு')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(emp.id, 'HD')}
                          className={`min-w-8 h-7 px-2 rounded-lg text-xs font-black transition-all whitespace-nowrap ${
                            rec.status === 'HD'
                              ? 'bg-amber-500 text-slate-950 shadow-xs scale-105'
                              : 'text-slate-600 hover:bg-slate-200'
                          }`}
                          title={tx('Half Day (0.5 Worked Day)', 'அரை நாள் (0.5 வேலை நாள்)')}
                        >
                          {tx('Half Day', 'அரை நாள்')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(emp.id, 'L')}
                          className={`min-w-8 h-7 px-2 rounded-lg text-xs font-black transition-all whitespace-nowrap ${
                            rec.status === 'L'
                              ? 'bg-blue-600 text-white shadow-xs scale-105'
                              : 'text-slate-600 hover:bg-slate-200'
                          }`}
                          title={tx('Approved Leave', 'அனுமதிக்கப்பட்ட விடுப்பு')}
                        >
                          {tx('Leave', 'அனுமதி விடுப்பு')}
                        </button>
                      </div>
                    </td>

                    {/* Overtime Hours Input */}
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center gap-1.5">
                        <input
                          type="number"
                          step={0.5}
                          min={0}
                          max={12}
                          value={rec.overtimeHours}
                          onChange={e => handleOtChange(emp.id, Number(e.target.value))}
                          className="w-16 px-2 py-1 rounded-md border border-slate-300 text-center font-mono font-bold text-xs"
                        />
                        <span className="text-[10px] text-slate-400">{tx('hrs', 'மணி')}</span>
                      </div>
                    </td>

                    {/* OT Earnings */}
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-800">
                      ₹{otEarnings.toLocaleString('en-IN')}
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
