import React, { useState } from 'react';
import {
  X, MessageSquare, PhoneCall, QrCode, Mic, Radio, ShieldCheck,
  Smartphone, ScanLine, Mail, Send, Check, Copy, Sparkles, Globe
} from 'lucide-react';
import { initialBenDaState, pharmacyBranches } from '../data/pharmacyData';
import { ChannelType } from '../types/chat';

interface BenDa12ModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenChat: (channel?: ChannelType, prefill?: string) => void;
  onOpenLiveVoice: () => void;
  onOpenPrescription: () => void;
  onOpenInsurance: () => void;
}

function getChannelIcon(type: ChannelType) {
  switch (type) {
    case 'whatsapp':
      return <PhoneCall className="w-4 h-4 text-emerald-500" />;
    case 'web':
      return <MessageSquare className="w-4 h-4 text-bendary-500" />;
    case 'messenger':
      return <Globe className="w-4 h-4 text-blue-500" />;
    case 'instagram':
      return <Sparkles className="w-4 h-4 text-pink-500" />;
    case 'telegram':
      return <Send className="w-4 h-4 text-sky-500" />;
    case 'voice_live':
      return <Mic className="w-4 h-4 text-amber-500" />;
    case 'qr_counter':
      return <QrCode className="w-4 h-4 text-indigo-500" />;
    case 'sms':
      return <Radio className="w-4 h-4 text-teal-500" />;
    case 'mobile_app':
      return <Smartphone className="w-4 h-4 text-purple-500" />;
    case 'rx_ocr':
      return <ScanLine className="w-4 h-4 text-rose-500" />;
    case 'insurance':
      return <ShieldCheck className="w-4 h-4 text-emerald-600" />;
    default:
      return <Mail className="w-4 h-4 text-slate-500" />;
  }
}

export const BenDa12Modal: React.FC<BenDa12ModalProps> = ({
  isOpen,
  onClose,
  onOpenChat,
  onOpenLiveVoice,
  onOpenPrescription,
  onOpenInsurance
}) => {
  const [selectedBranchId, setSelectedBranchId] = useState(pharmacyBranches[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const selectedBranch = pharmacyBranches.find((b) => b.id === selectedBranchId) || pharmacyBranches[0];
  const qrPayload = `https://elbendary.app/benda-v6-qr?branch=${selectedBranch.id}&hotline=01200400094`;

  // Deterministic clean QR grid based on branch id
  const qrCells = Array.from({ length: 11 * 11 }, (_, idx) => {
    const r = Math.floor(idx / 11);
    const c = idx % 11;
    const isCornerFinder =
      (r < 3 && c < 3) || (r < 3 && c >= 8) || (r >= 8 && c < 3);
    if (isCornerFinder) return true;
    const hash = (selectedBranch.id.charCodeAt(idx % selectedBranch.id.length) + idx * 7) % 5;
    return hash === 0 || hash === 2;
  });

  const handleLaunchChannel = (type: ChannelType, handle?: string) => {
    if (type === 'voice_live') {
      onClose();
      onOpenLiveVoice();
      return;
    }
    if (type === 'rx_ocr') {
      onClose();
      onOpenPrescription();
      return;
    }
    if (type === 'insurance') {
      onClose();
      onOpenInsurance();
      return;
    }
    if (type === 'whatsapp') {
      window.open('https://wa.me/201200400094', '_blank', 'noopener,noreferrer');
      return;
    }
    onClose();
    onOpenChat(
      type,
      `مرحباً فريق BenDa ChaT، أتواصل عبر قناة (${type}${handle ? ` - ${handle}` : ''}) لخدمة صيدليات البنداري.`
    );
  };

  const handleCopy = (id: string, val: string) => {
    navigator.clipboard?.writeText(val);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-3xl max-w-5xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-bendary-950 to-slate-900 text-white flex items-center justify-between border-b border-slate-800 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center font-black shadow">
              B12
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black">
                منظومة BenDa ChaT & BenDa 12 الموحدة
              </h2>
              <p className="text-[11px] text-slate-300">
                12 قناة تواصل ذكية + محطة BenDa V6 QR لربط المرضى بفروع صيدليات البنداري الـ 11
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* BenDa V6 QR Counter Station */}
          <div className="bg-gradient-to-l from-slate-900 to-bendary-950 text-white rounded-3xl p-5 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-5">
            <div className="space-y-2.5 flex-1">
              <div className="inline-flex items-center gap-1.5 bg-amber-400 text-slate-950 text-[10px] font-black px-2.5 py-0.5 rounded-full">
                <QrCode className="w-3.5 h-3.5" />
                <span>BenDa V6 QR Smart Counter</span>
              </div>
              <h3 className="text-lg font-black">كود الاستشارة والطلب السريع من داخل الفرع</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                اختر أي فرع من فروع صيدليات البنداري الـ 11 لتوليد رابط وكود مسح BenDa V6 QR الفوري للعملاء على كاونتر الصيدلية.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <select
                  value={selectedBranchId}
                  onChange={(e) => setSelectedBranchId(e.target.value)}
                  className="bg-slate-800 border border-slate-700 text-white text-xs font-bold rounded-xl px-3 py-2"
                >
                  {pharmacyBranches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nameAr} — {b.cityAr}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => handleCopy('qr', qrPayload)}
                  className="bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 transition"
                >
                  {copiedId === 'qr' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'qr' ? 'تم نسخ الرابط' : 'نسخ رابط الكود'}</span>
                </button>
              </div>
            </div>

            {/* Crisp SVG QR Card */}
            <div className="bg-white p-3.5 rounded-2xl shadow-xl text-center shrink-0">
              <svg width="112" height="112" viewBox="0 0 110 110" className="mx-auto">
                <rect width="110" height="110" fill="#ffffff" />
                {qrCells.map((on, i) =>
                  on ? (
                    <rect
                      key={i}
                      x={(i % 11) * 10 + 1}
                      y={Math.floor(i / 11) * 10 + 1}
                      width="8"
                      height="8"
                      rx="1.5"
                      fill="#0f172a"
                    />
                  ) : null
                )}
              </svg>
              <div className="text-[10px] font-black text-slate-900 mt-1.5">{selectedBranch.nameAr}</div>
              <div className="text-[9px] font-mono text-bendary-700 font-bold">BenDa V6 QR</div>
            </div>
          </div>

          {/* All 12 BenDa 12 Channels Grid */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                قنوات BenDa 12 المتصلة (12 قناة تشغيلية)
              </h3>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLiveVoice();
                }}
                className="bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow transition whitespace-nowrap"
              >
                <Mic className="w-4 h-4" />
                <span>بدء مكالمة صوتية بالذكاء الاصطناعي</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {initialBenDaState.channels.map((ch) => (
                <div
                  key={ch.id}
                  className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 flex flex-col justify-between gap-3 hover:border-bendary-500 transition"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                          {getChannelIcon(ch.type)}
                        </div>
                        <span className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400">
                          CH-{String(ch.channelNumber || 1).padStart(2, '0')}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800">
                        {ch.status === 'live' ? 'بث مباشر' : 'متصل'}
                      </span>
                    </div>

                    <h4 className="text-sm font-black text-slate-900 dark:text-white leading-snug">
                      {ch.name}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      {ch.descriptionAr}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                      {ch.edgeFunction || ch.accountHandle}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleLaunchChannel(ch.type, ch.accountHandle)}
                      className="bg-bendary-600 hover:bg-bendary-700 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg transition whitespace-nowrap"
                    >
                      تشغيل القناة
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
