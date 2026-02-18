
import React, { useState, useEffect, useRef } from 'react';
import { Mic, X, Radio, Volume2, AlertCircle, RefreshCw } from 'lucide-react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';

interface VoiceAssistantProps {
  onExit: () => void;
}

const VoiceAssistant: React.FC<VoiceAssistantProps> = ({ onExit }) => {
  const [isActive, setIsActive] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [status, setStatus] = useState('सुरू होत आहे...');
  const [error, setError] = useState<string | null>(null);
  const [transcription, setTranscription] = useState('');

  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const streamRef = useRef<MediaStream | null>(null);

  const formatText = (text: string) => text.replace(/\*/g, '').trim();

  const cleanup = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
    }
    if (outputAudioContextRef.current) {
      outputAudioContextRef.current.close().catch(() => {});
    }
    sourcesRef.current.forEach((source) => {
      try { source.stop(); } catch (e) {}
    });
    sourcesRef.current.clear();
    setIsActive(false);
    setIsSpeaking(false);
  };

  const decode = (base64: string) => {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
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
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  };

  const createBlob = (data: Float32Array): any => {
    const int16 = new Int16Array(data.length);
    for (let i = 0; i < data.length; i++) {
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
      setStatus('मायक्रोफोन तपासत आहे...');
      cleanup();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      if (inputCtx.state === 'suspended') await inputCtx.resume();
      if (outputCtx.state === 'suspended') await outputCtx.resume();
      
      audioContextRef.current = inputCtx;
      outputAudioContextRef.current = outputCtx;

      setStatus('कनेक्ट होत आहे...');
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setStatus('मी ऐकत आहे, बोला...');
            setIsActive(true);
            const source = inputCtx.createMediaStreamSource(stream);
            const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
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
              setTranscription((prev) => formatText(prev + ' ' + message.serverContent?.outputTranscription?.text));
            }

            if (message.serverContent?.interrupted) {
              sourcesRef.current.forEach((s) => { try { s.stop(); } catch (e) {} });
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
              setIsSpeaking(false);
            }

            const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData) {
              setIsSpeaking(true);
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
              const buffer = await decodeAudioData(decode(audioData), outputCtx, 24000, 1);
              const source = outputCtx.createBufferSource();
              source.buffer = buffer;
              source.connect(outputCtx.destination);
              source.addEventListener('ended', () => {
                sourcesRef.current.delete(source);
                if (sourcesRef.current.size === 0) setIsSpeaking(false);
              });
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(source);
            }
          },
          onerror: (e) => {
            console.error(e);
            setStatus('त्रुटी आली आहे');
            setError('कनेक्शनमध्ये अडचण आली. कृपया पुन्हा प्रयत्न करा.');
          },
          onclose: () => {
            setStatus('बंद झाले');
            setIsActive(false);
          },
        },
        config: {
          responseModalities: [Modality.AUDIO],
          outputAudioTranscription: {},
          systemInstruction: "You are CareBot (आरोग्य रक्षक). Respond in Marathi. Be kind. Use simple words. No markdown. If you mention home remedies, include warning to check with Dr. Anjali Deshpande.",
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
          }
        }
      });
    } catch (err) {
      setError('मायक्रोफोन परमिशन आवश्यक आहे. कृपया सेटिंग तपासा.');
      setStatus('Mic Error');
    }
  };

  useEffect(() => {
    startVoiceSession();
    return () => cleanup();
  }, []);

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 bg-gradient-to-b from-blue-700 to-blue-900 text-white overflow-hidden relative">
      <button 
        onClick={onExit} 
        className="absolute top-6 right-6 p-2 bg-white/10 hover:bg-white/20 rounded-full transition-all z-10"
      >
        <X size={24} />
      </button>

      {error ? (
        <div className="flex flex-col items-center text-center max-w-sm p-6 bg-white/10 rounded-3xl backdrop-blur-md">
          <AlertCircle size={48} className="text-red-300 mb-6" />
          <p className="text-blue-100 font-bold mb-8">{error}</p>
          <button 
            onClick={startVoiceSession} 
            className="bg-white text-blue-700 px-8 py-3 rounded-full font-black flex items-center gap-2 shadow-xl active:scale-95 transition-transform"
          >
            <RefreshCw size={20} /> पुन्हा प्रयत्न करा
          </button>
        </div>
      ) : (
        <>
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/20 rounded-full text-[11px] font-black mb-6 backdrop-blur-md uppercase tracking-widest border border-white/20 shadow-lg">
               <Radio size={14} className={isActive ? "animate-pulse text-green-400" : "text-slate-300"} /> {status}
            </div>
            <h2 className="text-4xl font-black mb-2 tracking-tight">मी ऐकत आहे...</h2>
            <p className="text-blue-100/70 font-bold">बोलून मदत घ्या (मराठी/हिंदी/English)</p>
          </div>

          <div className="relative w-72 h-72 flex items-center justify-center mb-12">
            <div className={`absolute inset-0 rounded-full border-4 border-white/10 ${isActive ? 'scale-110' : 'scale-100'} transition-transform duration-1000`}></div>
            <div className={`absolute inset-4 rounded-full border-2 border-white/10 ${isSpeaking ? 'scale-105' : 'scale-100'} transition-transform duration-700`}></div>
            
            <div className={`w-56 h-56 rounded-full flex items-center justify-center transition-all duration-300 shadow-2xl relative z-10 ${isSpeaking ? 'bg-white' : 'bg-white/20'}`}>
              {isSpeaking ? (
                <div className="flex items-end gap-2 h-20">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div 
                      key={i} 
                      className="w-2.5 bg-blue-600 rounded-full animate-bounce" 
                      style={{ height: `${30 + (i * 10)}px`, animationDelay: `${i * 0.1}s` }}
                    ></div>
                  ))}
                </div>
              ) : (
                <Mic size={64} className={isActive ? 'text-white' : 'text-white/30'} />
              )}
            </div>
          </div>

          <div className="max-w-md w-full bg-white/10 rounded-3xl p-6 backdrop-blur-md border border-white/10 h-32 overflow-y-auto shadow-inner">
            <p className="text-xs font-black text-blue-200 mb-2 flex items-center gap-2 uppercase tracking-wider">
              <Volume2 size={14} /> तुम्ही बोललेले शब्द:
            </p>
            <p className="text-sm text-white/90 font-bold leading-relaxed">
              {transcription || "मी तुमचे बोलणे ऐकण्यास सज्ज आहे..."}
            </p>
          </div>
        </>
      )}
    </div>
  );
};

export default VoiceAssistant;
