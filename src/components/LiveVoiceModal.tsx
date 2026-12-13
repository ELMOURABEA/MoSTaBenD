import React, { useEffect, useRef, useState } from 'react';
import { X, Mic, MicOff, PhoneOff, Volume2, Sparkles, AlertCircle } from 'lucide-react';

interface LiveVoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface TranscriptEntry {
  id: string;
  role: 'user' | 'pharmacist';
  text: string;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToInt16(base64: string): Int16Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Int16Array(bytes.buffer);
}

export const LiveVoiceModal: React.FC<LiveVoiceModalProps> = ({ isOpen, onClose }) => {
  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const captureCtxRef = useRef<AudioContext | null>(null);
  const playbackCtxRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const isMutedRef = useRef(false);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const stopAllPlayback = () => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // Ignore stopped node
      }
    });
    activeSourcesRef.current = [];
    if (playbackCtxRef.current) {
      nextStartTimeRef.current = playbackCtxRef.current.currentTime;
    }
  };

  const cleanup = () => {
    stopAllPlayback();
    try {
      wsRef.current?.close();
    } catch {
      // Ignore
    }
    wsRef.current = null;
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;
    try {
      captureCtxRef.current?.close();
      playbackCtxRef.current?.close();
    } catch {
      // Ignore
    }
    captureCtxRef.current = null;
    playbackCtxRef.current = null;
  };

  const schedulePcmPlayback = (base64Pcm: string) => {
    const ctx = playbackCtxRef.current;
    if (!ctx) return;

    const int16 = base64ToInt16(base64Pcm);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) {
      float32[i] = int16[i] / 32768;
    }

    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const startTime = Math.max(ctx.currentTime, nextStartTimeRef.current);
    source.start(startTime);
    nextStartTimeRef.current = startTime + buffer.duration;
    activeSourcesRef.current.push(source);
    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
    };
  };

  const startSession = async () => {
    cleanup();
    setStatus('connecting');
    setErrorMsg(null);
    setTranscripts([]);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { sampleRate: 16000, channelCount: 1, echoCancellation: true, noiseSuppression: true }
      });
      micStreamRef.current = stream;

      const playbackCtx = new AudioContext({ sampleRate: 24000 });
      playbackCtxRef.current = playbackCtx;
      nextStartTimeRef.current = playbackCtx.currentTime;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/api/live-voice`);
      wsRef.current = ws;

      ws.onopen = () => {
        const captureCtx = new AudioContext({ sampleRate: 16000 });
        captureCtxRef.current = captureCtx;
        const source = captureCtx.createMediaStreamSource(stream);
        const processor = captureCtx.createScriptProcessor(4096, 1, 1);

        processor.onaudioprocess = (event) => {
          if (isMutedRef.current || ws.readyState !== WebSocket.OPEN) return;
          const input = event.inputBuffer.getChannelData(0);
          const pcm = new Int16Array(input.length);
          for (let i = 0; i < input.length; i++) {
            const clamped = Math.max(-1, Math.min(1, input[i]));
            pcm[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
          }
          ws.send(
            JSON.stringify({
              type: 'audio',
              data: arrayBufferToBase64(pcm.buffer),
              mimeType: 'audio/pcm;rate=16000'
            })
          );
        };

        source.connect(processor);
        processor.connect(captureCtx.destination);
      };

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.type === 'ready') {
            setStatus('connected');
          } else if (msg.type === 'audio' && msg.data) {
            schedulePcmPlayback(msg.data);
          } else if (msg.type === 'interrupted') {
            stopAllPlayback();
          } else if (msg.type === 'inputTranscript' && msg.text) {
            setTranscripts((prev) => [...prev.slice(-12), { id: 'u-' + Date.now(), role: 'user', text: msg.text }]);
          } else if (msg.type === 'outputTranscript' && msg.text) {
            setTranscripts((prev) => [...prev.slice(-12), { id: 'p-' + Date.now(), role: 'pharmacist', text: msg.text }]);
          } else if (msg.type === 'error') {
            setErrorMsg(msg.message || 'تعذر إتمام المكالمة الصوتية');
            setStatus('error');
          }
        } catch {
          // Ignore malformed packet
        }
      };

      ws.onerror = () => {
        setErrorMsg('تعذر الاتصال بخدمة الصوت المباشر حالياً.');
        setStatus('error');
      };

      ws.onclose = () => {
        setStatus((prev) => (prev === 'error' ? 'error' : 'idle'));
      };
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'يرجى السماح بصلاحية الميكروفون لبدء المحادثة الصوتية المباشرة.'
          : 'تعذر الوصول إلى الميكروفون أو بدء الجلسة الصوتية.'
      );
      setStatus('error');
    }
  };

  useEffect(() => {
    if (isOpen) {
      startSession();
    } else {
      cleanup();
      setStatus('idle');
    }
    return () => cleanup();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-slate-950 text-white rounded-3xl max-w-md w-full border border-slate-800 shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center">
              <Volume2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-sm">BenDa Voice AI — المكالمة الصوتية المباشرة</h3>
              <p className="text-[11px] text-slate-400">الصيدلي الإكلينيكي المتحدث • قناة BenDa 12 (#6)</p>
            </div>
          </div>

          <button
            onClick={() => {
              cleanup();
              onClose();
            }}
            className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-center">
          <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
            <div
              className={`w-24 h-24 rounded-full flex items-center justify-center border-2 transition ${
                status === 'connected'
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-lg shadow-emerald-500/20'
                  : status === 'connecting'
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300 animate-pulse'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
            >
              {status === 'connected' ? <Sparkles className="w-10 h-10" /> : <Mic className="w-10 h-10" />}
            </div>
          </div>

          <div>
            <div className="text-sm font-black">
              {status === 'connecting' && 'جاري الاتصال بصيدلي BenDa Voice AI...'}
              {status === 'connected' && (isMuted ? 'الميكروفون مكتوم مؤقتاً' : 'تحدث الآن — الصيدلي الذكي يستمع إليك')}
              {status === 'error' && 'تعذر بدء الجلسة الصوتية'}
              {status === 'idle' && 'انتهت المكالمة'}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              اسأل عن الجرعات، البدائل، أو أقرب فرع لصيدليات البنداري مباشرة بصوتك.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-200 flex items-center gap-2 text-right">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {transcripts.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 max-h-44 overflow-y-auto space-y-2 text-right text-xs">
              {transcripts.map((t) => (
                <div
                  key={t.id}
                  className={`p-2 rounded-xl ${
                    t.role === 'user' ? 'bg-bendary-950/70 text-slate-100' : 'bg-slate-800 text-emerald-200'
                  }`}
                >
                  <span className="font-bold text-[10px] block opacity-70 mb-0.5">
                    {t.role === 'user' ? 'أنت' : 'صيدلي BenDa Voice AI'}
                  </span>
                  <span>{t.text}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
                isMuted ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-white'
              }`}
            >
              {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span>{isMuted ? 'تشغيل الميكروفون' : 'كتم الصوت'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                cleanup();
                onClose();
              }}
              className="bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 transition"
            >
              <PhoneOff className="w-4 h-4" />
              <span>إنهاء المكالمة</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
