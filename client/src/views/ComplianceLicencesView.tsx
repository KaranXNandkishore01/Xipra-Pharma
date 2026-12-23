import React, { useState, useEffect } from 'react';
import { ScheduleHRecord, Licence } from '../types';
import { api } from '../services/api';
import { FileCheck2, ShieldCheck, History } from 'lucide-react';

export const ComplianceLicencesView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'schedule-h' | 'licences' | 'audit'>('schedule-h');
  const [scheduleRecords, setScheduleRecords] = useState<ScheduleHRecord[]>([]);
  const [licences, setLicences] = useState<Licence[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  useEffect(() => {
    loadComplianceData();
  }, [activeTab]);

  const loadComplianceData = async () => {
    try {
      if (activeTab === 'schedule-h') {
        const res = await api.getScheduleHRegister();
        setScheduleRecords(res);
      } else if (activeTab === 'licences') {
        const res = await api.getLicences();
        setLicences(res);
      } else if (activeTab === 'audit') {
        const res = await api.getAuditLogs();
        setAuditLogs(res);
      }
    } catch (err: any) {
      console.error('Compliance error:', err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileCheck2 className="w-6 h-6 text-blue-600" />
            Statutory Compliance & Schedule H Registers
          </h2>
          <p className="text-xs text-slate-500">
            Mandatory Schedule H/H1 registers under Drugs & Cosmetics Rules 1945, licence renewals, and immutable audit trails
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-1 flex text-xs">
          <button
            onClick={() => setActiveTab('schedule-h')}
            className={`px-3.5 py-1.5 rounded-lg font-semibold transition ${
              activeTab === 'schedule-h' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Schedule H / H1 Register
          </button>
          <button
            onClick={() => setActiveTab('licences')}
            className={`px-3.5 py-1.5 rounded-lg font-semibold transition ${
              activeTab === 'licences' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Drug Licences (20B/21B)
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-3.5 py-1.5 rounded-lg font-semibold transition ${
              activeTab === 'audit' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            System Audit Trail
          </button>
        </div>
      </div>

      {activeTab === 'schedule-h' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Schedule H / H1 / Narcotics Register (Form 21 / 20B Sales)
              </h3>
              <p className="text-[11px] text-slate-500">
                Prescriber doctor, patient, chemist drug licence and batch dispense log inspected by Drug Inspectors
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-sans font-semibold">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Invoice No</th>
                  <th className="py-3 px-4">Customer (Chemist)</th>
                  <th className="py-3 px-4">Chemist D.L. No</th>
                  <th className="py-3 px-4">Drug & Schedule</th>
                  <th className="py-3 px-4">Batch No</th>
                  <th className="py-3 px-4 text-center">Qty</th>
                  <th className="py-3 px-4">Prescriber Doctor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {scheduleRecords.map((r) => (
                  <tr key={r._id} className="hover:bg-blue-50/60">
                    <td className="py-2.5 px-4 text-slate-700">{new Date(r.date).toLocaleDateString('en-IN')}</td>
                    <td className="py-2.5 px-4 text-blue-600 font-bold">{r.invoiceNo}</td>
                    <td className="py-2.5 px-4 font-sans font-medium text-slate-900">{r.customerName}</td>
                    <td className="py-2.5 px-4 text-slate-700">{r.customerLicenceNo}</td>
                    <td className="py-2.5 px-4 font-sans">
                      <span className="font-bold text-slate-900">{r.productName}</span>
                      <span className="ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                        {r.drugSchedule}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-amber-600 font-bold">{r.batchNo}</td>
                    <td className="py-2.5 px-4 text-center font-bold text-slate-900 text-sm">{r.qty}</td>
                    <td className="py-2.5 px-4 font-sans text-slate-500 text-[11px]">{r.doctorName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'licences' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {licences.map((lic) => {
            const exp = new Date(lic.validTo);
            const daysLeft = Math.ceil((exp.getTime() - Date.now()) / (1000 * 3600 * 24));
            const isCritical = daysLeft <= 60;

            return (
              <div key={lic._id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
                <div className="flex justify-between items-start">
                  <span className="px-2.5 py-1 rounded bg-blue-50 text-blue-600 font-mono text-xs font-bold border border-blue-200">
                    Form {lic.licenceType}
                  </span>
                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                    isCritical ? 'bg-rose-50 text-rose-600 border border-rose-200' : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                  }`}>
                    {daysLeft > 0 ? `${daysLeft} Days Left` : 'EXPIRED'}
                  </span>
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">{lic.ownerName}</h4>
                  <div className="text-xs font-mono text-slate-700 mt-1">Licence: {lic.licenceNo}</div>
                </div>
                <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-200 space-y-0.5 font-mono">
                  <div>Valid From: {new Date(lic.validFrom).toLocaleDateString('en-IN')}</div>
                  <div>Valid To: {new Date(lic.validTo).toLocaleDateString('en-IN')}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 bg-slate-50">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <History className="w-4 h-4 text-blue-600" />
              Immutable System Audit Logs (State Changes & Approvals)
            </h3>
          </div>
          <div className="divide-y divide-slate-200 text-xs">
            {auditLogs.length > 0 ? auditLogs.map((log) => (
              <div key={log._id} className="p-3.5 hover:bg-blue-50/60 flex justify-between items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded font-bold font-mono text-[10px] bg-blue-50 text-blue-700 border border-blue-200">
                      {log.action}
                    </span>
                    <span className="font-bold text-slate-900">{log.entity}</span>
                    <span className="text-slate-500">by {log.actorName}</span>
                  </div>
                  {log.reason && <p className="text-[11px] text-amber-700 mt-1 italic">Reason: "{log.reason}"</p>}
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  {new Date(log.createdAt).toLocaleString('en-IN')}
                </span>
              </div>
            )) : (
              <div className="p-8 text-center text-slate-500">No audit log entries yet.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
