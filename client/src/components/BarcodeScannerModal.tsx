import React, { useState } from 'react';
import { StockItem } from '../types';
import { formatINR } from '../services/api';
import { X, Barcode, Search, AlertTriangle, Thermometer } from 'lucide-react';

interface BarcodeScannerModalProps {
  stockItems: StockItem[];
  isOpen: boolean;
  onClose: () => void;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({ stockItems, isOpen, onClose }) => {
  const [scannedCode, setScannedCode] = useState('');
  const [matchedItem, setMatchedItem] = useState<StockItem | null>(null);
  const [searched, setSearched] = useState(false);

  if (!isOpen) return null;

  const handleScanOrSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = scannedCode.trim().toUpperCase();
    if (!query) return;

    const found = stockItems.find(
      s => s.batchNo.toUpperCase() === query || s.sku.toUpperCase() === query
    );
    setMatchedItem(found || null);
    setSearched(true);
  };

  const sampleBarcodes = ['AUG26A01', 'DOL26C14', 'LAN26F02', 'PAN26B22', 'AUG25Z99'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-xl bg-sky-950 border border-sky-800 text-sky-400">
            <Barcode className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-base text-white">Batch Barcode Scanner</h3>
            <p className="text-xs text-slate-400">Physical picking, GRN receipt and cycle count audit scan</p>
          </div>
        </div>

        <div className="mb-4">
          <div className="text-[11px] font-semibold text-slate-400 mb-1.5">Click sample batch to simulate scanner gun:</div>
          <div className="flex flex-wrap gap-1.5">
            {sampleBarcodes.map(b => (
              <button
                key={b}
                type="button"
                onClick={() => {
                  setScannedCode(b);
                  const found = stockItems.find(s => s.batchNo.toUpperCase() === b);
                  setMatchedItem(found || null);
                  setSearched(true);
                }}
                className="px-2 py-1 text-xs font-mono rounded bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 transition"
              >
                {b}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleScanOrSubmit} className="flex gap-2 mb-4">
          <div className="relative flex-1">
            <input
              type="text"
              autoFocus
              value={scannedCode}
              onChange={(e) => setScannedCode(e.target.value)}
              placeholder="Scan or enter Batch No (e.g. AUG26A01)..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 font-mono uppercase"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold flex items-center gap-1.5 transition"
          >
            <Search className="w-4 h-4" />
            <span>Verify</span>
          </button>
        </form>

        {searched && (
          <div>
            {matchedItem ? (
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-semibold text-sky-400 uppercase tracking-wide">
                      {matchedItem.sku}
                    </span>
                    <h4 className="text-base font-bold text-white">{matchedItem.productName}</h4>
                    <p className="text-xs text-slate-400">{matchedItem.composition}</p>
                  </div>
                  <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${
                    matchedItem.daysToExpiry <= 30
                      ? 'bg-rose-950 text-rose-400 border border-rose-800'
                      : matchedItem.daysToExpiry <= 60
                      ? 'bg-amber-950 text-amber-400 border border-amber-800'
                      : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                  }`}>
                    {matchedItem.daysToExpiry <= 0
                      ? 'EXPIRED'
                      : matchedItem.daysToExpiry <= 60
                      ? `Near Expiry (${matchedItem.daysToExpiry}d)`
                      : 'Active Batch'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-800/80">
                  <div>
                    <span className="text-slate-400">Batch Number:</span>
                    <div className="font-mono font-bold text-white text-sm">{matchedItem.batchNo}</div>
                  </div>
                  <div>
                    <span className="text-slate-400">Expiry Date:</span>
                    <div className="font-mono font-semibold text-slate-200">
                      {new Date(matchedItem.expiryDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400">Warehouse On-Hand:</span>
                    <div className="font-mono font-bold text-emerald-400 text-sm">
                      {matchedItem.onHand} units ({matchedItem.available} unreserved)
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400">Retail Rate (PTR):</span>
                    <div className="font-mono font-bold text-white text-sm">{formatINR(matchedItem.ptrPaise)}</div>
                  </div>
                </div>

                {matchedItem.storageClass === 'COLD_CHAIN' && (
                  <div className="flex items-center gap-2 p-2 rounded bg-sky-950/60 border border-sky-800 text-sky-300 text-xs">
                    <Thermometer className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>Cold-Chain Item: Store between 2-8°C at Chiller Ch-01</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800/60 text-center text-rose-300 text-xs flex items-center justify-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                <span>No batch record found matching "{scannedCode}". Verify batch number.</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
