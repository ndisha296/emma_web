import React, { useEffect, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { QrCode, X, Camera, AlertCircle, Sparkles } from 'lucide-react';

export default function QrScannerModal({ isOpen, onClose, onScanSuccess }) {
  const [manualCode, setManualCode] = useState('');
  const [cameraError, setCameraError] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    let scanner = null;
    const scannerId = 'emma-qr-reader-container';

    // Initialize HTML5 QR Code Scanner
    try {
      scanner = new Html5QrcodeScanner(
        scannerId,
        {
          fps: 10,
          qrbox: { width: 240, height: 240 },
          aspectRatio: 1.0,
          showTorchButtonIfSupported: true
        },
        false
      );

      scanner.render(
        (decodedText) => {
          handleSuccess(decodedText);
          try {
            scanner.clear();
          } catch (e) {}
        },
        (error) => {
          // scanning frame error, ignore
        }
      );
    } catch (err) {
      console.warn('Camera scanner initialization failed:', err);
      setCameraError('Camera access not available in this environment. You can enter or paste the User QR ID below.');
    }

    return () => {
      if (scanner) {
        try {
          scanner.clear();
        } catch (e) {}
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSuccess = (rawText) => {
    try {
      // Check if it's JSON payload from EMMA pass
      const parsed = JSON.parse(rawText);
      if (parsed.type === 'EMMA_USER_PASS' || parsed.userId) {
        onScanSuccess({
          userId: parsed.userId,
          qrCodeId: parsed.qrId,
          fullName: parsed.name,
          phone: parsed.phone
        });
        onClose();
        return;
      }
    } catch (e) {
      // Not JSON, treat as raw QR Code ID
    }

    onScanSuccess({
      qrCodeId: rawText,
      fullName: 'Scanned User (' + rawText.slice(-4) + ')'
    });
    onClose();
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    handleSuccess(manualCode.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full border border-gray-100 p-6">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-100 text-emerald-800 rounded-xl">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-gray-900 text-base">Scan User Profile QR</h3>
              <p className="text-xs text-gray-500">Auto-fill participant details for drive</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-full text-gray-400 hover:text-gray-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Camera stream container */}
        <div className="my-4">
          <div id="emma-qr-reader-container" className="rounded-2xl overflow-hidden border border-gray-200" />
          {cameraError && (
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-xs mt-2">
              {cameraError}
            </div>
          )}
        </div>

        {/* Manual QR Input Alternative */}
        <form onSubmit={handleManualSubmit} className="pt-2 border-t border-gray-100">
          <label className="block text-xs font-bold text-gray-700 mb-1">
            Or Enter User QR Code ID Manually:
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="e.g. EMMA-7821-4491"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              className="flex-1 py-2 px-3 rounded-xl border border-gray-200 focus:border-emerald-500 text-xs font-mono outline-none"
            />
            <button
              type="submit"
              className="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm"
            >
              Verify
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
