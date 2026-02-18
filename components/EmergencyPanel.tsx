
import React, { useState } from 'react';
import { X, PhoneCall, CheckCircle, AlertTriangle, UserCheck } from 'lucide-react';

interface EmergencyPanelProps {
  onClose: () => void;
}

const EmergencyPanel: React.FC<EmergencyPanelProps> = ({ onClose }) => {
  const [isAlerted, setIsAlerted] = useState(false);

  const handleCall = () => {
    setIsAlerted(true);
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
            <h2 className="text-2xl font-bold text-slate-800 mb-2">नर्सला बोलवावे का?</h2>
            <p className="text-slate-500 text-sm mb-8 leading-relaxed">
              Press the button to alert the station. (नर्सला बोलावण्यासाठी खालील बटण दाबा.)
            </p>
            <div className="space-y-3">
              <button 
                onClick={handleCall}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-4 rounded-2xl shadow-lg transition-all"
              >
                Call Nurse Now / नर्सला बोलवा
              </button>
              <button 
                onClick={onClose}
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold py-4 rounded-2xl transition-all"
              >
                Cancel / रद्द करा
              </button>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center bg-green-50">
            <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <UserCheck size={40} />
            </div>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">नर्सला कळवले आहे</h2>
            <p className="text-slate-600 text-sm mb-8 leading-relaxed">
              Dr. Miller's team is notified. They are on their way. (डॉक्टरांच्या टीमला निरोप दिला आहे, ते लवकरच येतील.)
            </p>
            <button 
              onClick={onClose}
              className="w-full bg-green-600 text-white font-bold py-4 rounded-2xl shadow-lg hover:bg-green-700 transition-all"
            >
              OK / ठीक आहे
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmergencyPanel;
