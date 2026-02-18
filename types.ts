
export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  timestamp: Date;
  type?: 'text' | 'voice' | 'alert';
}

export interface PatientInfo {
  name: string;
  room: string;
  doctor: string;
}

export enum BotMode {
  CHAT = 'CHAT',
  VOICE = 'VOICE'
}
