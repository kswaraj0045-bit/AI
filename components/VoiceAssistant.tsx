
import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, X, PhoneCall, Radio, Activity, Volume2, AlertCircle, RefreshCw } from 'lucide-react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';

interface VoiceAssistantProps {
  onExit: () => void;
}

const VoiceAssistant: React.FC<VoiceAssistantProps> = ({ onExit }) => {
  const [isActive, setIsActive] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [status, setStatus] = useState('Voice mode initialized');
  const [error, setError] = useState<string | null>(null);
  const [transcription, setTranscription] = useState('');

  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const sessionRef = useRef<any>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const streamRef = useRef<MediaStream | null>(null);

  const cleanup = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(console.error);
    }
    if (outputAudioContextRef.current) {
      outputAudioContextRef.current.close().catch(console.error);
    }
    for (const source of sourcesRef.current) {
      try { source.stop(); } catch (e) {}
    }
    sourcesRef.current.clear();
    setIsActive(false);
    setIsSpeaking(false);
  };

  const decode = (base64: string) => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  };

  const decodeAudioData = async (
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number,
  ): Promise<AudioBuffer> => {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
      }
    }
    return buffer;
  };

  const encode = (bytes: Uint8Array) => {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  };

  const createBlob = (data: Float32Array): any => {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
      int16[i] = data[i] * 32768;
    }
    return {
      data: encode(new Uint8Array(int16.buffer)),
      mimeType: 'audio/pcm;rate=16000',
    };
  };

  const startVoiceSession = async () => {
    setError(null);
    try {
      setStatus('Requesting Microphone...');
      
      // Ensure we clean up any old contexts/streams before restarting
      cleanup();

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      // Resume contexts immediately to satisfy browser requirements
      if (inputCtx.state === 'suspended') await inputCtx.resume();
      if (outputCtx.state === 'suspended') await outputCtx.resume();
      
      audioContextRef.current = inputCtx;
      outputAudioContextRef.current = outputCtx;

      setStatus('Connecting to CareBot...');
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setStatus('Active - Listening...');
            setIsActive(true);
            const source = inputCtx.createMediaStreamSource(stream);
            const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
              const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              sessionPromise.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputCtx.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.outputTranscription) {
               setTranscription(prev => prev + ' ' + message.serverContent?.outputTranscription?.text);
            }

            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio) {
              setIsSpeaking(true);
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
              const audioBuffer = await decodeAudioData(decode(base64Audio), outputCtx, 24000, 1);
              const source = outputCtx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(outputCtx.destination);
              source.addEventListener('ended', () => {
                sourcesRef.current.delete(source);
                if (sourcesRef.current.size === 0) setIsSpeaking(false);
              });
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              sourcesRef.current.add(source);
            }

            if (message.serverContent?.interrupted) {
              for (const s of sourcesRef.current) {
                try { s.stop(); } catch (e) {}
              }
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
              setIsSpeaking(false);
            }
          },
          onerror: (e) => {
            console.error('Live API Error:', e);
            setStatus('Connection Error');
            setError('The connection to CareBot was interrupted. Please try again.');
          },
          onclose: () => {
            setStatus('Connection Closed');
            setIsActive(false);
          },
        },
        config: {
          responseModalities: [Modality.AUDIO],
          outputAudioTranscription: {},
          systemInstruction: "You are a friendly and compassionate hospital assistant called CareBot. Speak calmly. You help patients with hospital navigation, medication timing, and general comfort. Always recommend calling a nurse for medical emergencies.",
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
          }
        }
      });
      
      sessionRef.current = await sessionPromise;
    } catch (err: any) {
      console.error('Microphone Error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setError('Microphone access was denied. Please allow microphone permissions in your browser settings.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setError('No microphone was found. Please connect a microphone and try again.');
      } else {
        setError('Permission dismissed or microphone error. Please click "Enable Microphone" to try again.');
      }
      setStatus('Microphone Error');
    }
  };

  useEffect(() => {
    startVoiceSession();
    return () => cleanup();
  }, []);

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 bg-gradient-to-b from-blue-600 to-blue-800 text-white overflow-hidden relative">
      <button 
        onClick={onExit}
        className="absolute top-6 right-6 p-2 bg-white/10 hover:bg-white/20 rounded-full transition-all z-10"
      >
        <X size={24} />
      </button>

      {error ? (
        <div className="flex flex-col items-center text-center max-w-sm animate-in fade-in slide-in-from-bottom-4">
          <div className="bg-red-500/20 p-6 rounded-full mb-6 border border-red-500/30">
            <AlertCircle size={48} className="text-red-300" />
          </div>
          <h2 className="text-2xl font-bold mb-3">Microphone Error</h2>
          <p className="text-blue-100/80 mb-8 leading-relaxed">
            {error}
          </p>
          <button 
            onClick={startVoiceSession}
            className="bg-white text-blue-700 px-8 py-3 rounded-full font-bold shadow-lg hover:bg-blue-50 transition-all flex items-center gap-2"
          >
            <RefreshCw size={20} /> Enable Microphone
          </button>
        </div>
      ) : (
        <>
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 rounded-full text-xs font-medium mb-4 backdrop-blur-md">
               <Radio size={12} className={isActive ? "animate-pulse text-green-400" : "text-slate-300"} />
               {status}
            </div>
            <h2 className="text-3xl font-bold mb-2">Voice Assistant</h2>
            <p className="text-blue-100/70 max-w-xs mx-auto">Just speak naturally. I'm here to listen and help you stay comfortable.</p>
          </div>

          <div className="relative w-64 h-64 flex items-center justify-center mb-12">
            <div className={`absolute inset-0 rounded-full border-2 border-white/10 transition-transform duration-1000 ${isActive ? 'scale-110' : 'scale-100'}`}></div>
            <div className={`absolute inset-4 rounded-full border border-white/20 transition-transform duration-700 ${isSpeaking ? 'scale-105' : 'scale-100'}`}></div>
            
            <div className={`w-48 h-48 rounded-full flex items-center justify-center transition-all duration-300 ${
              isSpeaking ? 'bg-white shadow-[0_0_50px_rgba(255,255,255,0.5)]' : 'bg-white/20'
            }`}>
              {isSpeaking ? (
                <div className="flex items-end gap-1.5">
                  {[1,2,3,4,5].map(i => (
                    <div key={i} className="w-2 bg-blue-600 rounded-full animate-bounce" style={{ height: `${20 + (i*8)}px`, animationDelay: `${i*0.1}s` }}></div>
                  ))}
                </div>
              ) : (
                <Mic size={48} className={isActive ? 'text-white' : 'text-white/40'} />
              )}
            </div>
          </div>

          <div className="max-w-md w-full bg-black/10 rounded-2xl p-6 backdrop-blur-sm border border-white/10 h-32 overflow-y-auto">
            <p className="text-sm font-medium text-blue-200 mb-2 flex items-center gap-2">
                <Volume2 size={14} /> Hearing:
            </p>
            <p className="text-sm text-white/80 italic">
              {transcription || "Listening for your voice..."}
            </p>
          </div>
        </>
      )}

      <div className="mt-auto pt-8 flex gap-4">
        <button className="bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-full font-bold transition-all flex items-center gap-2">
          <Activity size={20} /> Symptom Check
        </button>
        <button 
            onClick={() => window.alert("Nurse is being notified via Emergency System...")}
            className="bg-red-500 text-white px-6 py-3 rounded-full font-bold shadow-lg hover:bg-red-600 transition-all flex items-center gap-2"
        >
          <PhoneCall size={20} /> Emergency Call
        </button>
      </div>
    </div>
  );
};

export default VoiceAssistant;
