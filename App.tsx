
import React, { useState } from 'react';
import { 
  Heart, 
  MessageSquare, 
  Mic, 
  PhoneCall, 
  Info, 
  Navigation, 
  Calendar, 
  Clock 
} from 'lucide-react';
import { PatientInfo, BotMode } from './types';
import ChatInterface from './components/ChatInterface';
import VoiceAssistant from './components/VoiceAssistant';
import EmergencyPanel from './components/EmergencyPanel';

const App: React.FC = () => {
  const [mode, setMode] = useState<BotMode>(BotMode.CHAT);
  const [isEmergencyOpen, setIsEmergencyOpen] = useState(false);
  const [patientInfo] = useState<PatientInfo>({
    name: "अजय पाटील (Ajay Patil)",
    room: "४०२-ब, पश्चिम विभाग (West Wing)",
    doctor: "डॉ. अंजली देशपांडे (Dr. Anjali Deshpande)"
  });

  const toggleVoiceMode = () => {
    setMode((prev) => (prev === BotMode.CHAT ? BotMode.VOICE : BotMode.CHAT));
  };

  return (
    <div className="h-screen flex flex-col bg-slate-50 max-w-4xl mx-auto shadow-2xl relative">
      {/* Header */}
      <header className="glass-morphism sticky top-0 z-50 px-6 py-4 flex items-center justify-between border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-xl text-white">
            <Heart size={24} fill="white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800 leading-tight">
              CareBot <span className="text-blue-600 block text-xs font-semibold">आरोग्य रक्षक</span>
            </h1>
            <p className="text-[10px] text-slate-500 font-medium flex items-center gap-1">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
              सुरू आहे (Online)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={toggleVoiceMode}
            className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold transition-all ${mode === BotMode.VOICE ? 'bg-blue-600 text-white shadow-lg' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            <Mic size={18} />
            <span className="text-sm hidden sm:inline">बोलून सांगा</span>
          </button>
          <button 
            onClick={() => setIsEmergencyOpen(true)}
            className="bg-red-500 hover:bg-red-600 text-white p-3 rounded-full pulse-red transition-all shadow-lg"
            title="नर्सला बोलवा"
          >
            <PhoneCall size={20} />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden flex flex-col relative bg-[#fdfdfd]">
        {/* Patient Status Strip */}
        <div className="bg-white border-b border-slate-100 px-6 py-3 flex flex-wrap items-center justify-between text-xs sm:text-sm text-slate-600 gap-2 shadow-sm z-10">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 font-medium">
              <div className="w-6 h-6 bg-blue-50 text-blue-600 rounded flex items-center justify-center">
                <Info size={14} />
              </div>
              खोली: {patientInfo.room}
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <div className="w-6 h-6 bg-blue-50 text-blue-600 rounded flex items-center justify-center">
                <Calendar size={14} />
              </div>
              डॉक्टर: {patientInfo.doctor}
            </span>
          </div>
          <div className="flex items-center gap-2 bg-orange-50 text-orange-700 px-3 py-1 rounded-full text-[11px] border border-orange-100 font-bold">
            <Clock size={14} /> औषधाची वेळ: दु. २:००
          </div>
        </div>

        {mode === BotMode.CHAT ? (
          <ChatInterface patientInfo={patientInfo} />
        ) : (
          <VoiceAssistant onExit={toggleVoiceMode} />
        )}
      </main>

      {/* Footer Navigation */}
      <nav className="bg-white border-t border-slate-200 px-4 py-2 grid grid-cols-4 gap-1">
        <button className="flex flex-col items-center gap-1 py-2 text-blue-600 border-t-2 border-blue-600">
          <MessageSquare size={20} />
          <span className="text-[10px] font-bold">सहाय्यक</span>
        </button>
        <button className="flex flex-col items-center gap-1 py-2 text-slate-400">
          <Navigation size={20} />
          <span className="text-[10px] font-bold">मार्गदर्शन</span>
        </button>
        <button className="flex flex-col items-center gap-1 py-2 text-slate-400">
          <Calendar size={20} />
          <span className="text-[10px] font-bold">वेळापत्रक</span>
        </button>
        <button className="flex flex-col items-center gap-1 py-2 text-slate-400">
          <Info size={20} />
          <span className="text-[10px] font-bold">मदत</span>
        </button>
      </nav>

      {isEmergencyOpen && (
        <EmergencyPanel onClose={() => setIsEmergencyOpen(false)} />
      )}

      <div className="bg-slate-900 text-slate-400 text-[10px] px-4 py-1.5 text-center tracking-wide">
        फक्त मार्गदर्शनासाठी. कोणत्याही सल्ल्यासाठी डॉ. देशपांडे यांना विचारा.
      </div>
    </div>
  );
};

export default App;
