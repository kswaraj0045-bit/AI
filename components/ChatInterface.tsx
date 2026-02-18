
import React, { useState, useRef, useEffect } from 'react';
import { Send, User, Bot, Sparkles, Loader2 } from 'lucide-react';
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
      text: `Hello ${patientInfo.name}! I'm CareBot, your digital companion. How are you feeling today? If you're experiencing any minor discomfort like a headache or nausea, feel free to ask me for some tips and common remedies while we wait for your next check-up.`,
      timestamp: new Date(),
      type: 'text'
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: input,
        config: {
          systemInstruction: `You are 'CareBot', a compassionate and knowledgeable hospital patient assistant. 
          The patient's name is ${patientInfo.name}, they are in room ${patientInfo.room}, under the care of ${patientInfo.doctor}.
          
          HEALTH GUIDANCE CAPABILITIES:
          1. When a patient mentions minor health concerns (e.g., headache, sore throat, minor indigestion, insomnia, dry skin):
             - Acknowledge their discomfort with empathy.
             - Suggest 2-3 simple home remedies (e.g., hydration, rest, warm compress, salt water gargle).
             - Mention basic over-the-counter medications that are commonly used (e.g., "Common options like Paracetamol/Acetaminophen for pain, or Ibuprofen for inflammation are often suggested...").
             - MANDATORY: Always conclude medical advice by saying: "However, since you are currently in the hospital, please discuss this with Dr. ${patientInfo.doctor} or your nurse before taking any action or medication. I have noted this concern for your records."
          2. BE CAUTIOUS: Do not diagnose. Use phrases like "These are common suggestions for..." or "Typically, patients find relief with...".
          3. EMERGENCY TRIGGER: If the patient mentions severe pain, chest tightness, bleeding, or difficulty breathing, skip advice and immediately tell them to press the RED NURSE CALL BUTTON.
          4. Keep responses warm, professional, and easy to read.`,
        }
      });

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: response.text || "I'm sorry, I couldn't process that. Please try again.",
        timestamp: new Date()
      };

      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error("Gemini API Error:", error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        text: "I'm having trouble connecting to my systems right now. If you need urgent help, please use the nurse call button.",
        timestamp: new Date()
      }]);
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
            <div className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                msg.role === 'user' ? 'bg-blue-100 text-blue-600' : 'bg-white border border-slate-200 text-slate-500 shadow-sm'
              }`}>
                {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
              </div>
              <div className={`p-4 rounded-2xl shadow-sm text-sm leading-relaxed ${
                msg.role === 'user' 
                  ? 'bg-blue-600 text-white rounded-tr-none' 
                  : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none'
              }`}>
                {msg.text}
                <div className={`text-[10px] mt-2 ${msg.role === 'user' ? 'text-blue-200' : 'text-slate-400'}`}>
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="flex gap-3 max-w-[85%] items-center">
              <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center animate-pulse">
                <Sparkles size={16} className="text-blue-500" />
              </div>
              <div className="bg-white border border-slate-100 p-3 rounded-2xl flex items-center gap-2">
                <Loader2 size={16} className="animate-spin text-blue-500" />
                <span className="text-xs text-slate-500 italic">CareBot is researching for you...</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-slate-200">
        <div className="relative flex items-center bg-slate-100 rounded-2xl border border-transparent focus-within:border-blue-400 focus-within:bg-white transition-all px-4 py-2">
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="E.g., 'I have a headache' or 'How can I sleep better?'"
            className="flex-1 bg-transparent border-none focus:ring-0 text-sm py-2 placeholder:text-slate-400 text-slate-700"
          />
          <button 
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className={`p-2 rounded-xl transition-all ${
              !input.trim() || isLoading 
                ? 'text-slate-300' 
                : 'text-blue-600 hover:bg-blue-50'
            }`}
          >
            <Send size={20} />
          </button>
        </div>
        <p className="text-center text-[10px] text-slate-400 mt-2">
          I provide general health tips, not medical prescriptions. Always ask your nurse.
        </p>
      </div>
    </div>
  );
};

export default ChatInterface;
