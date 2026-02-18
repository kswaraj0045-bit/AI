
import React, { useState, useEffect, useRef } from 'react';
import { 
  Heart, 
  MessageSquare, 
  Mic, 
  PhoneCall, 
  Info, 
  Navigation, 
  Calendar, 
  Clock,
  AlertCircle,
  X,
  Send
} from 'lucide-react';
import { Message, PatientInfo, BotMode } from './types';
import ChatInterface from './components/ChatInterface';
import VoiceAssistant from './components/VoiceAssistant';
import EmergencyPanel from './components/EmergencyPanel';
import PatientDashboard from './components/PatientDashboard';

const App: React.FC = () => {
  const [mode, setMode] = useState<BotMode>(BotMode.CHAT);
  const [isEmergencyOpen, setIsEmergencyOpen] = useState(false);
  const [patientInfo] = useState<PatientInfo>({
    name: "Alex Johnson",
    room: "402B - West Wing",
    doctor: "Dr. Sarah Miller"
  });

  const toggleVoiceMode = () => {
    setMode(prev => prev === BotMode.CHAT ? BotMode.VOICE : BotMode.CHAT);
  };

  return (
    <div className="h-screen flex flex-col bg-slate-50 max-w-4xl mx-auto shadow-2xl">
      {/* Header */}
      <header className="glass-morphism sticky top-0 z-50 px-6 py-4 flex items-center justify-between border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-xl text-white">
            <Heart size={24} fill="white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">CareBot</h1>
            <p className="text-xs text-slate-500 font-medium flex items-center gap-1">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
              Patient Assistance Online
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
           <button 
            onClick={toggleVoiceMode}
            className={`p-3 rounded-full transition-all ${mode === BotMode.VOICE ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            title="Voice Assistant"
          >
            <Mic size={20} />
          </button>
          <button 
            onClick={() => setIsEmergencyOpen(true)}
            className="bg-red-500 hover:bg-red-600 text-white p-3 rounded-full pulse-red transition-all"
            title="Nurse Call"
          >
            <PhoneCall size={20} />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden flex flex-col relative">
        {/* Patient Status Strip */}
        <div className="bg-white border-b border-slate-100 px-6 py-2 flex items-center justify-between text-sm text-slate-600 overflow-x-auto whitespace-nowrap">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1"><Info size={14} className="text-blue-500" /> Room {patientInfo.room}</span>
            <span className="flex items-center gap-1"><Calendar size={14} className="text-blue-500" /> Dr. {patientInfo.doctor}</span>
          </div>
          <div className="flex items-center gap-4">
             <span className="flex items-center gap-1"><Clock size={14} className="text-blue-500" /> Next Medication: 2:00 PM</span>
          </div>
        </div>

        {mode === BotMode.CHAT ? (
          <ChatInterface patientInfo={patientInfo} />
        ) : (
          <VoiceAssistant onExit={toggleVoiceMode} />
        )}
      </main>

      {/* Quick Access Footer Tabs (Optional for larger devices, but good for mobile ux) */}
      <nav className="bg-white border-t border-slate-200 px-4 py-2 grid grid-cols-4 gap-1">
        <button className="flex flex-col items-center gap-1 py-2 text-blue-600">
          <MessageSquare size={20} />
          <span className="text-[10px] font-medium">Assistant</span>
        </button>
        <button className="flex flex-col items-center gap-1 py-2 text-slate-400 hover:text-slate-600">
          <Navigation size={20} />
          <span className="text-[10px] font-medium">Wayfinding</span>
        </button>
        <button className="flex flex-col items-center gap-1 py-2 text-slate-400 hover:text-slate-600">
          <Calendar size={20} />
          <span className="text-[10px] font-medium">Schedule</span>
        </button>
        <button className="flex flex-col items-center gap-1 py-2 text-slate-400 hover:text-slate-600">
          <Info size={20} />
          <span className="text-[10px] font-medium">Resources</span>
        </button>
      </nav>

      {/* Modals */}
      {isEmergencyOpen && (
        <EmergencyPanel onClose={() => setIsEmergencyOpen(false)} />
      )}

      {/* Global Disclaimer */}
      <div className="bg-slate-900 text-slate-400 text-[10px] px-4 py-1 text-center">
        This AI provides information only. Not a medical professional. For emergencies, press the red button or call 911.
      </div>
    </div>
  );
};

export default App;
