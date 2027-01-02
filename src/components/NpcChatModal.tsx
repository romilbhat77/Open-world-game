import React, { useEffect, useRef, useState } from 'react';
import { Languages, MessageCircle, Send, Volume2, X } from 'lucide-react';
import { getPrimaryLanguageForState } from '../game/indiaSystemsData';
import { getVoiceProfileForState } from '../game/regionalVoices';
import { NearbyPersonInfo } from '../game/types';

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
  translated?: string;
}

interface NpcChatModalProps {
  person: NearbyPersonInfo;
  stateId: string;
  onClose: () => void;
  onTalkingChange?: (talking: boolean) => void;
}

export const NpcChatModal: React.FC<NpcChatModalProps> = ({ person, stateId, onClose, onTalkingChange }) => {
  const localLang = getPrimaryLanguageForState(stateId);
  const voiceProfile = getVoiceProfileForState(stateId);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      role: 'assistant',
      text: `${voiceProfile.greetingNative}\n(${voiceProfile.greetingEnglish})`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [translatingIdx, setTranslatingIdx] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    onTalkingChange?.(true);
    return () => {
      onTalkingChange?.(false);
    };
  }, [person.id, onTalkingChange]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const speak = (text: string, langCode: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const synth = window.speechSynthesis;
      const voices = synth.getVoices();
      const targetPrefix = langCode.split('-')[0].toLowerCase();
      const matchedVoice =
        voices.find((v) => v.lang.toLowerCase() === langCode.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix)) ||
        voices.find((v) => /hi[-_]IN|en[-_]IN/i.test(v.lang)) ||
        null;
      // Strip English parenthetical translation when reading the native regional line aloud
      const cleanNative = text.split('(')[0].trim() || text;
      const u = new SpeechSynthesisUtterance(cleanNative);
      if (matchedVoice) u.voice = matchedVoice;
      u.lang = matchedVoice?.lang || langCode;
      u.pitch = voiceProfile.pitchA;
      u.rate = voiceProfile.rateA;
      synth.speak(u);
    } catch {
      // Ignore synthesis errors
    }
  };

  const translateReply = async (idx: number) => {
    const turn = messages[idx];
    if (!turn || turn.role !== 'assistant') return;
    if (turn.translated) {
      speak(turn.translated, localLang.speechLang);
      return;
    }
    setTranslatingIdx(idx);
    try {
      const resp = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: turn.text,
          sourceLang: 'English',
          targetLang: localLang.label,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as { translated?: string };
      if (resp.ok && data.translated) {
        setMessages((prev) =>
          prev.map((m, i) => (i === idx ? { ...m, translated: data.translated } : m)),
        );
        speak(data.translated, localLang.speechLang);
      } else {
        speak(turn.text, 'en-IN');
      }
    } catch {
      speak(turn.text, 'en-IN');
    } finally {
      setTranslatingIdx(null);
    }
  };

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;
    setError(null);
    const nextHistory: ChatTurn[] = [...messages, { role: 'user', text }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    onTalkingChange?.(true);
    try {
      const resp = await fetch('/api/chat/npc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          npcName: person.name,
          role: person.role,
          stateName: person.stateName,
          districtName: person.districtName,
          language: voiceProfile.languageLabel,
          famousFood: person.famousFood,
          fruits: person.fruits,
          climateLabel: person.climateLabel,
          message: text,
          history: messages.slice(-6),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as { reply?: string; error?: string };
      const replyText =
        data.reply ||
        `नमस्ते! ${person.districtName} में आपका स्वागत है। बताइए, मैं आपकी क्या मदद करूँ? (Hello! Welcome to ${person.districtName}. How can I help you?)`;
      setMessages((prev) => [...prev, { role: 'assistant', text: replyText }]);
    } catch {
      const fallbackText = `नमस्ते! ${person.districtName} में आपका स्वागत है। बताइए, मैं आपकी क्या मदद करूँ? (Hello! Welcome to ${person.districtName}. How can I help you?)`;
      setMessages((prev) => [...prev, { role: 'assistant', text: fallbackText }]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    'What is famous here?',
    'Best local fruit?',
    'How is the weather?',
    'Fastest way to travel?',
  ];

  return (
    <div
      className="pointer-events-auto fixed bottom-4 left-1/2 z-50 w-[min(94vw,430px)] -translate-x-1/2 overflow-hidden rounded-2xl border border-amber-300/35 bg-slate-950/95 text-slate-100 shadow-2xl"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose();
        }
        e.stopPropagation();
      }}
    >
      <div className="flex items-center justify-between border-b border-slate-700/80 bg-slate-900 px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
            <MessageCircle className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-white">{person.name}</div>
            <div className="truncate text-[11px] text-amber-200/85">
              {person.role} · {person.districtName} · {voiceProfile.nativeScript}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          aria-label="Close chat"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="max-h-56 space-y-2 overflow-y-auto px-3.5 py-3 text-xs">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[88%] rounded-2xl px-3 py-2 leading-relaxed ${
                m.role === 'user'
                  ? 'bg-sky-600 text-white'
                  : 'border border-slate-700/70 bg-slate-900 text-slate-100'
              }`}
            >
              <div>{m.text}</div>
              {m.translated && (
                <div className="mt-1.5 border-t border-slate-700/80 pt-1 text-[11px] text-amber-200">
                  {m.translated}
                </div>
              )}
              {m.role === 'assistant' && (
                <div className="mt-1.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={translatingIdx === idx}
                    onClick={() => void translateReply(idx)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-sky-300 hover:bg-slate-700 disabled:opacity-50"
                  >
                    <Languages className="h-3 w-3" />
                    {translatingIdx === idx ? 'Translating…' : `${voiceProfile.languageLabel} & Speak`}
                  </button>
                  <button
                    type="button"
                    onClick={() => speak(m.text, voiceProfile.langCode)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300 hover:bg-slate-700"
                    aria-label="Speak local voice"
                  >
                    <Volume2 className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl border border-slate-700/70 bg-slate-900 px-3 py-2 text-slate-400">
              {person.name} is replying…
            </div>
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/70 px-3 py-2 text-[11px] text-rose-200">
            {error}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="flex flex-wrap gap-1.5 border-t border-slate-800 px-3 py-2">
        {quickPrompts.map((p) => (
          <button
            key={p}
            type="button"
            disabled={loading}
            onClick={() => void sendMessage(p)}
            className="cursor-pointer rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-medium text-slate-200 transition hover:border-amber-400/60 hover:text-amber-200 disabled:opacity-50"
          >
            {p}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="flex items-center gap-2 border-t border-slate-800 bg-slate-900 px-3 py-2"
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Talk to ${person.name}…`}
          className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-amber-500 text-slate-950 transition hover:bg-amber-400 disabled:opacity-40"
          aria-label="Send message"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
};
