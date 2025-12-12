
import React, { useState, useRef, useCallback, useEffect } from 'react';
// FIX: The type `ActiveLiveSession` is not exported from the library.
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { InterviewLanguage, InterviewTranscriptEntry } from '../types';
import Card from './common/Card';
import MicIcon from './icons/MicIcon';
import StopIcon from './icons/StopIcon';
import Spinner from './common/Spinner';

interface LiveInterviewProps {
  language: InterviewLanguage;
  onInterviewComplete: (transcript: InterviewTranscriptEntry[]) => void;
}

// FIX: Define a local interface for the live session object as `ActiveLiveSession` is not exported from @google/genai.
interface ActiveLiveSession {
  sendRealtimeInput(input: { media: { data: string; mimeType: string } }): void;
  close(): void;
}

// Audio helper functions
function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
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
}


const LiveInterview: React.FC<LiveInterviewProps> = ({ language, onInterviewComplete }) => {
  const [status, setStatus] = useState<'idle' | 'connecting' | 'active' | 'finished'>('idle');
  const [transcript, setTranscript] = useState<InterviewTranscriptEntry[]>([]);
  const statusRef = useRef(status);
  
  useEffect(() => {
    statusRef.current = status;
  }, [status]);
  
  const sessionRef = useRef<Promise<ActiveLiveSession> | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  let nextStartTime = 0;

  const stopInterview = useCallback(() => {
    if (statusRef.current === 'finished' || !sessionRef.current) return;
    
    if (sessionRef.current) {
      sessionRef.current.then(session => session.close());
    }
    
    for (const source of sourcesRef.current.values()) {
        source.stop();
    }
    sourcesRef.current.clear();

    if (scriptProcessorRef.current && audioContextRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }
    if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
    }
    if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
        mediaStreamRef.current = null;
    }

    sessionRef.current = null;
    
    setStatus('finished');
  }, []);

  const startInterview = useCallback(async () => {
    setStatus('connecting');
    setTranscript([]);

    let languageInstruction: string;
    if (language === 'English/Urdu') {
      languageInstruction = "The interview can be conducted in English, Urdu, or a mix of both (Urdish/Roman Urdu). Please adapt to the candidate's preferred language.";
    } else {
      languageInstruction = `The interview must be conducted strictly in ${language}.`;
    }

    const systemInstruction = `You are a friendly and professional interviewer conducting a job interview. The role is for a technical position. 
    Keep your questions and responses concise. ${languageInstruction} 
    Start by greeting the candidate and asking them to introduce themselves. Then ask 3-4 technical and behavioral questions. 
    Conclude the interview by thanking them for their time. Your final response MUST include the phrase "thank you for your time" to signal the end of the interview.`;
    
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

    sessionRef.current = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' }}},
          systemInstruction,
          outputAudioTranscription: {},
          inputAudioTranscription: {},
        },
        callbacks: {
            onopen: async () => {
                setStatus('active');
                mediaStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
                audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
                outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

                const source = audioContextRef.current.createMediaStreamSource(mediaStreamRef.current);
                scriptProcessorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
                
                scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
                    const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                    const l = inputData.length;
                    const int16 = new Int16Array(l);
                    for (let i = 0; i < l; i++) {
                        int16[i] = inputData[i] * 32768;
                    }
                    const pcmBlob = {
                        data: encode(new Uint8Array(int16.buffer)),
                        mimeType: 'audio/pcm;rate=16000',
                    };

                    sessionRef.current?.then((session) => {
                        session.sendRealtimeInput({ media: pcmBlob });
                    });
                };

                source.connect(scriptProcessorRef.current);
                scriptProcessorRef.current.connect(audioContextRef.current.destination);
            },
            onmessage: async (message: LiveServerMessage) => {
                const checkAndStop = (fullText: string) => {
                    if (statusRef.current !== 'active') return;
                    
                    const lowerCaseText = fullText.toLowerCase();
                    const endPhrases = [
                        'thank you for your time',
                        'that concludes the interview',
                        'آپ کا بہت شکریہ',
                    ];
            
                    if (endPhrases.some(phrase => lowerCaseText.includes(phrase))) {
                        setTimeout(() => stopInterview(), 4000); 
                    }
                };

                 if (message.serverContent?.outputTranscription) {
                    const text = message.serverContent.outputTranscription.text;
                    setTranscript(prev => {
                        const last = prev[prev.length - 1];
                        if (last && last.speaker === 'model') {
                            const newText = last.text + text;
                            checkAndStop(newText);
                            return [...prev.slice(0, -1), { speaker: 'model', text: newText }];
                        }
                        checkAndStop(text);
                        return [...prev, { speaker: 'model', text }];
                    });
                } else if (message.serverContent?.inputTranscription) {
                    const text = message.serverContent.inputTranscription.text;
                    setTranscript(prev => {
                        const last = prev[prev.length - 1];
                        if (last && last.speaker === 'user') {
                            return [...prev.slice(0, -1), { speaker: 'user', text: last.text + text }];
                        }
                        return [...prev, { speaker: 'user', text }];
                    });
                }
                
                const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                if (base64Audio && outputAudioContextRef.current) {
                    nextStartTime = Math.max(nextStartTime, outputAudioContextRef.current.currentTime);
                    const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContextRef.current, 24000, 1);
                    const source = outputAudioContextRef.current.createBufferSource();
                    source.buffer = audioBuffer;
                    source.connect(outputAudioContextRef.current.destination);
                    
                    source.addEventListener('ended', () => {
                        sourcesRef.current.delete(source);
                    });

                    source.start(nextStartTime);
                    nextStartTime += audioBuffer.duration;
                    sourcesRef.current.add(source);
                }

                const interrupted = message.serverContent?.interrupted;
                if (interrupted) {
                    for (const source of sourcesRef.current.values()) {
                        source.stop();
                        sourcesRef.current.delete(source);
                    }
                    nextStartTime = 0;
                }
            },
            onerror: (e: ErrorEvent) => {
                console.error('Live API Error:', e);
                stopInterview();
            },
            onclose: (e: CloseEvent) => {
                setStatus('finished');
            },
        },
    });

  }, [language, stopInterview]);

  useEffect(() => {
    if (status === 'finished' && transcript.length > 0) {
        onInterviewComplete(transcript);
    }
  }, [status, transcript, onInterviewComplete]);


  return (
    <Card>
      <div className="flex flex-col items-center">
        {status === 'idle' && (
          <button onClick={startInterview} className="bg-primary text-white px-6 py-3 rounded-full flex items-center gap-2 font-bold text-lg hover:bg-primary-800 transition-all">
            <MicIcon /> Start Interview
          </button>
        )}
        {(status === 'connecting' || status === 'active') && (
            <button onClick={stopInterview} className="bg-red-500 text-white px-6 py-3 rounded-full flex items-center gap-2 font-bold text-lg hover:bg-red-600 transition-all">
                <StopIcon /> End Interview
            </button>
        )}
        {status === 'connecting' && <div className="mt-4 flex items-center gap-2 text-gray-600"><Spinner /> Connecting...</div>}
        {status === 'active' && <div className="mt-4 text-primary font-semibold animate-pulse">Interview in progress...</div>}
        {status === 'finished' && <div className="mt-4 text-primary-700 font-semibold">Interview complete.</div>}
        
        <div className="w-full h-64 mt-4 bg-slate-200/50 rounded-md p-4 overflow-y-auto space-y-4">
            {transcript.map((entry, index) => (
                <div key={index} className={`flex ${entry.speaker === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`p-3 rounded-lg max-w-sm text-sm shadow-sm ${entry.speaker === 'user' ? 'bg-primary text-white' : 'bg-white text-slate-800'}`}>
                        <span className="font-bold capitalize block mb-1">{entry.speaker}</span>{entry.text}
                    </div>
                </div>
            ))}
             {transcript.length === 0 && status !== 'connecting' && (
                <div className="flex items-center justify-center h-full text-slate-500">
                    <p>The interview transcript will appear here.</p>
                </div>
            )}
        </div>
      </div>
    </Card>
  );
};

export default LiveInterview;