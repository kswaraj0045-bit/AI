
import React, { useState } from 'react';
import { X, PhoneCall, CheckCircle, AlertTriangle, UserCheck } from 'lucide-react';

interface EmergencyPanelProps {
  onClose: () => void;
}

const EmergencyPanel: React.FC<EmergencyPanelProps> = ({ onClose }) => {
  const [isAlerted, setIsAlerted] = useState(false);

  const handleCall = () => {
    setIsAlerted(true);
    // Simulate API call to nurse station
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose}></div>
      <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl relative animate-in fade-in zoom-in duration-300">
        {!isAlerted ? (
          <div className="p-8 text-center">
            <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <PhoneCall size={40} className="pulse-red" />
            </div>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Request Nurse?</h2>
            <p className="text-slate-500 text-sm mb-8 leading-relaxed">
              Press the button below to alert the nursing station that you need assistance. Someone will be with you shortly.
            </p>
            <div className="space-y-3">
              <button 
                onClick={handleCall}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-4 rounded-2xl shadow-lg transition-all"
              >
                Call Nurse Now
              </button>
              <button 
                onClick={onClose}
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold py-4 rounded-2xl transition-all"
              >
                Nevermind
              </button>
            </div>
            <div className="mt-6 p-3 bg-amber-50 rounded-xl border border-amber-100 flex gap-3 text-left">
              <AlertTriangle size={24} className="text-amber-500 shrink-0" />
              <p className="text-[10px] text-amber-700 font-medium">
                If you are experiencing severe pain, chest tightness, or trouble breathing, use the physical red button next to your bed immediately.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center bg-green-50">
            <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <UserCheck size={40} />
            </div>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Nurse Notified</h2>
            <p className="text-slate-600 text-sm mb-8">
              A notification has been sent to <strong>Dr. Sarah Miller's</strong> team. They are on their way to your room.
            </p>
            <div className="bg-white p-4 rounded-2xl border border-green-200 mb-8 shadow-sm">
                <div className="flex items-center justify-center gap-2 text-green-600 font-bold">
                    <CheckCircle size={18} /> Alert Status: Sent
                </div>
            </div>
            <button 
              onClick={onClose}
              className="w-full bg-green-600 text-white font-bold py-4 rounded-2xl shadow-lg hover:bg-green-700 transition-all"
            >
              Back to App
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmergencyPanel;
