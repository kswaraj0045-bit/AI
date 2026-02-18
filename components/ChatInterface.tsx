
import React, { useState, useRef, useEffect } from 'react';
import { Send, User, Bot, Sparkles, Loader2, ChevronRight } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import { Message, PatientInfo } from '../types';

interface ChatInterfaceProps {
  patientInfo: PatientInfo;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ patientInfo }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      text: `नमस्ते ${patientInfo.name}! मी आरोग्य रक्षक (CareBot) आहे. \n\nमी तुम्हाला आरोग्यविषयक टिप्स देऊ शकतो. तुम्हाला आज कसे वाटत आहे? खालीलपैकी एकावर क्लिक करा किंवा टाइप करा:`,
      timestamp: new Date(),
      type: 'text'
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const suggestions = [
    { label: "डोकेदुखी (Headache)", value: "मला डोकेदुखी होत आहे" },
    { label: "ताप (Fever)", value: "मला ताप वाटत आहे" },
    { label: "पोटदुखी (Stomach ache)", value: "पोटात दुखत आहे" },
    { label: "झोप येत नाही (Insomnia)", value: "मला झोप येत नाहीये" }
  ];

  // Utility to clean AI response from markdown artifacts
  const formatResponse = (text: string) => {
    return text.replace(/\*/g, '').trim();
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = async (customText?: string) => {
    const text = (customText || input).trim();
    if (!text || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: text,
      timestamp: new Date()
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: text,
        config: {
          systemInstruction: `You are 'CareBot' (आरोग्य रक्षक), a compassionate hospital assistant for ${patientInfo.name}. Room ${patientInfo.room}. Treating Doctor: ${patientInfo.doctor}.

          CORE MISSION: 
          Help common Indian patients. Respond in Marathi/Hindi/English. Use simple language.

          GUIDANCE RULES:
          1. Minor Symptoms:
             - Suggest 2 traditional Marathi home remedies (e.g., 'Aale-Chaha', 'Halad-Doodh').
             - Mention OTC medicines like Paracetamol (ताप/दुखीसाठी).
             - MANDATORY WARNING: "सावधान: तुम्ही दवाखान्यात आहात. कोणतेही औषध घेण्यापूर्वी नर्सला किंवा डॉ. देशपांडे यांना नक्की विचारा."
          2. EMERGENCY: Serious issues? Press RED BUTTON.
          3. NO MARKDOWN: Do not use asterisks (*) for bolding or lists. Use plain text formatting.`,
        }
      });

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: formatResponse(response.text || "क्षमस्व, मला समजले नाही. कृपया पुन्हा प्रयत्न करा."),
        timestamp: new Date()
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error("Gemini API Error:", error);
      const errorMessage: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        text: "तांत्रिक अडचण येत आहे. कृपया नर्सला बोलवा.",
        timestamp: new Date()
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 overflow-hidden">
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth"
      >
        {messages.map((msg) => (
          <div 
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`flex gap-2 max-w-[92%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-1 shadow-sm ${
                msg.role === 'user' ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-blue-500'
              }`}>
                {msg.role === 'user' ? <User size={14} /> : <Bot size={14} />}
              </div>
              <div className={`p-3 rounded-2xl shadow-sm text-sm whitespace-pre-wrap leading-relaxed ${
                msg.role === 'user' 
                  ? 'bg-blue-600 text-white rounded-tr-none' 
                  : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none font-medium'
              }`}>
                {msg.text}
                <div className={`text-[9px] mt-1.5 opacity-60 flex justify-end`}>
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="flex gap-2 max-w-[85%] items-center">
              <div className="w-7 h-7 rounded-full bg-white border border-slate-200 flex items-center justify-center animate-pulse">
                <Sparkles size={14} className="text-blue-500" />
              </div>
              <div className="bg-white border border-slate-100 p-3 rounded-2xl flex items-center gap-2 shadow-sm">
                <Loader2 size={14} className="animate-spin text-blue-500" />
                <span className="text-xs text-slate-500 font-medium italic">शोधत आहे...</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {!isLoading && messages.length < 10 && (
        <div className="px-4 pb-2 flex gap-2 overflow-x-auto no-scrollbar py-2">
          {suggestions.map((s, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(s.value)}
              className="bg-white border border-blue-100 text-blue-700 text-[11px] font-bold px-3 py-1.5 rounded-full whitespace-nowrap shadow-sm hover:bg-blue-50 transition-colors flex items-center gap-1"
            >
              {s.label} <ChevronRight size={12} />
            </button>
          ))}
        </div>
      )}

      <div className="p-4 bg-white border-t border-slate-200 shadow-lg">
        <div className="relative flex items-center bg-slate-50 rounded-full border-2 border-slate-100 focus-within:border-blue-300 focus-within:bg-white transition-all px-4 py-1.5">
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleSend(); }}
            placeholder="इथे सांगा (उदा. मला डोकं दुखतंय)"
            className="flex-1 bg-transparent border-none focus:ring-0 text-sm py-2 placeholder:text-slate-400 text-slate-700 font-medium"
          />
          <button 
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading}
            className={`p-2 rounded-full transition-all ${
              !input.trim() || isLoading 
                ? 'text-slate-300 bg-slate-100' 
                : 'text-white bg-blue-600 shadow-md active:scale-95'
            }`}
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
