import React, { useState, useEffect } from 'react';
import { api, formatINR } from '../services/api';
import { Truck, MapPin, CheckCircle2, Thermometer } from 'lucide-react';

export const LogisticsFleetView: React.FC = () => {
  const [routes, setRoutes] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [shipments, setShipments] = useState<any[]>([]);

  useEffect(() => {
    loadLogistics();
  }, []);

  const loadLogistics = async () => {
    try {
      const [r, v, s] = await Promise.all([
        api.getRoutes(),
        api.getVehicles(),
        api.getShipments()
      ]);
      setRoutes(r);
      setVehicles(v);
      setShipments(s);
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleRecordPOD = async (shipmentId: string, stopIndex: number) => {
    const receiver = prompt('Enter Receiver Name / Chemist Staff:', 'Chemist In-Charge');
    if (!receiver) return;

    try {
      await api.recordPOD(shipmentId, stopIndex, {
        podReceiverName: receiver,
        podSignature: `${receiver} (Digital Stamp)`,
        podNotes: 'Delivered in good condition with cold-chain verified'
      });
      loadLogistics();
    } catch (err: any) {
      alert(`POD error: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Truck className="w-6 h-6 text-sky-400" />
          Logistics, Route Planning & Proof of Delivery (POD)
        </h2>
        <p className="text-xs text-slate-400">
          Delivery fleet across Pipariya, Sohagpur, Bankhedi and Pachmarhi with live cold-chain transport & digital POD
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm">
          <h3 className="font-bold text-sm text-white mb-3 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-sky-400" />
            Active Delivery Routes (Dist. Narmadapuram)
          </h3>
          <div className="space-y-2 text-xs">
            {routes.map((rt) => (
              <div key={rt._id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center">
                <div>
                  <div className="font-bold text-white">{rt.name}</div>
                  <div className="text-[11px] text-slate-400">{rt.description}</div>
                </div>
                <span className="font-mono text-sky-400 font-bold">{rt.distanceKm} km</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm">
          <h3 className="font-bold text-sm text-white mb-3 flex items-center gap-2">
            <Truck className="w-4 h-4 text-emerald-400" />
            Distribution Fleet & Cold-Chain Vans
          </h3>
          <div className="space-y-2 text-xs">
            {vehicles.map((v) => (
              <div key={v._id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center">
                <div>
                  <div className="font-mono font-bold text-white text-sm">{v.vehicleNo}</div>
                  <div className="text-[11px] text-slate-400">Driver: {v.driverName} ({v.driverPhone})</div>
                </div>
                {v.isColdChainEquipped ? (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-950 text-sky-300 border border-sky-800 flex items-center gap-1">
                    <Thermometer className="w-3 h-3 text-sky-400" />
                    <span>Cold-Chain Van</span>
                  </span>
                ) : (
                  <span className="text-slate-400 text-[11px]">Regular Cargo</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-800 bg-slate-950/60">
          <h3 className="font-bold text-sm text-white">Dispatched Shipments & Stops</h3>
        </div>
        <div className="divide-y divide-slate-800/80 text-xs">
          {shipments.length > 0 ? shipments.map((shp) => (
            <div key={shp._id} className="p-4 space-y-3">
              <div className="flex justify-between items-center">
                <div>
                  <span className="font-mono font-bold text-sky-400 text-sm">{shp.shipmentNo}</span>
                  <span className="ml-2 font-bold text-white">{shp.routeName}</span>
                  <span className="ml-2 text-slate-400">Vehicle: {shp.vehicleNo} ({shp.driverName})</span>
                </div>
                <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${
                  shp.status === 'COMPLETED' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-sky-950 text-sky-400 border border-sky-800'
                }`}>
                  {shp.status}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {shp.stops?.map((stop: any, idx: number) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 flex justify-between items-center">
                    <div>
                      <div className="font-bold text-white">{stop.customerName}</div>
                      <div className="font-mono text-[11px] text-slate-400">Invoice: {stop.invoiceNo}</div>
                      <div className="font-mono font-bold text-emerald-400 mt-0.5">{formatINR(stop.grandTotalPaise)}</div>
                    </div>
                    {stop.status === 'DELIVERED' ? (
                      <span className="text-emerald-400 text-xs font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Delivered</span>
                      </span>
                    ) : (
                      <button
                        onClick={() => handleRecordPOD(shp._id, idx)}
                        className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] shadow transition"
                      >
                        Record POD
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )) : (
            <div className="p-8 text-center text-slate-500">No active shipments dispatched yet.</div>
          )}
        </div>
      </div>
    </div>
  );
};
