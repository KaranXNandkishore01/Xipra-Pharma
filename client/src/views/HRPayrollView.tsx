import React, { useState, useEffect } from 'react';
import { api, formatINR } from '../services/api';
import { Users, DollarSign, MapPin, CheckCircle2, Play } from 'lucide-react';

export const HRPayrollView: React.FC = () => {
  const [employees, setEmployees] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [payrolls, setPayrolls] = useState<any[]>([]);
  const [activeMonth] = useState('2026-11');
  const [runningPayroll, setRunningPayroll] = useState(false);

  useEffect(() => {
    loadHR();
  }, [activeMonth]);

  const loadHR = async () => {
    try {
      const [emp, att, pay] = await Promise.all([
        api.getEmployees(),
        api.getAttendance(),
        api.getPayrolls(activeMonth)
      ]);
      setEmployees(emp);
      setAttendance(att);
      setPayrolls(pay);
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleRunPayroll = async () => {
    setRunningPayroll(true);
    try {
      await api.runPayroll(activeMonth);
      loadHR();
      alert(`Payroll for ${activeMonth} processed successfully! Salary slips generated and payroll journal posted to Accounts.`);
    } catch (err: any) {
      alert(`Payroll Error: ${err.message}`);
    } finally {
      setRunningPayroll(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            Human Resources, Field MR & Monthly Payroll
          </h2>
          <p className="text-xs text-slate-500">
            Attendance with GPS field rep visits, target incentives, statutory PF/ESI deductions, and automated payroll journal posting
          </p>
        </div>

        <button
          onClick={handleRunPayroll}
          disabled={runningPayroll}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 transition disabled:opacity-50"
        >
          <Play className="w-4 h-4" />
          <span>{runningPayroll ? 'Processing Payroll...' : `Run Payroll for ${activeMonth}`}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm col-span-2">
          <h3 className="font-bold text-sm text-slate-900 mb-3">Employee Roster & Salary Structures</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {employees.map((emp) => (
              <div key={emp._id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-bold text-slate-900 text-sm">{emp.name}</span>
                    <div className="text-blue-600 font-medium">{emp.designation}</div>
                  </div>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {emp.code}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">Department: {emp.department} • Phone: {emp.phone}</div>
                <div className="pt-2 border-t border-slate-200 flex justify-between font-mono text-[11px]">
                  <span className="text-slate-500">Basic Pay:</span>
                  <span className="font-bold text-slate-900">{formatINR(emp.salaryStructure?.basicPaise || 0)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm h-fit">
          <h3 className="font-bold text-sm text-slate-900 mb-1 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-600" />
            Field MR Geo Check-in
          </h3>
          <p className="text-xs text-slate-500 mb-3">Live mobile check-ins with chemist visits</p>

          <div className="space-y-2.5 text-xs">
            {attendance.map((att) => (
              <div key={att._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900">{att.employeeName}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200">
                    {att.status}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  Time: <strong>{att.checkInTime}</strong> • Chemist: <strong className="text-slate-800">{att.chemistVisited || 'Pipariya Medicos'}</strong>
                </div>
                {att.fieldLocation && (
                  <div className="text-[10px] font-mono text-blue-600">
                    Lat: {att.fieldLocation.latitude}, Lng: {att.fieldLocation.longitude} ({att.fieldLocation.address})
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {payrolls.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-emerald-600" />
              Processed Salary Slips & Deductions ({activeMonth})
            </h3>
            <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>Payroll Journal Posted</span>
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-sans font-semibold">
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-4">Designation</th>
                  <th className="py-3 px-4 text-right">Basic + HRA</th>
                  <th className="py-3 px-4 text-right">Incentives</th>
                  <th className="py-3 px-4 text-right">Gross Pay</th>
                  <th className="py-3 px-4 text-right">PF & ESI Deductions</th>
                  <th className="py-3 px-4 text-right">Net Payable</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {payrolls.map((p) => (
                  <tr key={p._id} className="hover:bg-blue-50/60">
                    <td className="py-3 px-4 font-sans font-bold text-slate-900">{p.employeeName}</td>
                    <td className="py-3 px-4 font-sans text-slate-700">{p.designation}</td>
                    <td className="py-3 px-4 text-right text-slate-700">
                      {formatINR(p.basicPaise + p.hraPaise)}
                    </td>
                    <td className="py-3 px-4 text-right text-emerald-600 font-bold">
                      {p.incentivesPaise > 0 ? formatINR(p.incentivesPaise) : '-'}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">{formatINR(p.grossSalaryPaise)}</td>
                    <td className="py-3 px-4 text-right text-rose-600">
                      -{formatINR(p.totalDeductionsPaise)}
                    </td>
                    <td className="py-3 px-4 text-right font-black text-emerald-600 text-sm">
                      {formatINR(p.netSalaryPaise)}
                    </td>
                    <td className="py-3 px-4 text-center font-sans">
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200">
                        Paid via Bank
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
