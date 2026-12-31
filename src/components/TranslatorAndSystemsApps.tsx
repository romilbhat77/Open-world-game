import { useEffect, useMemo, useState } from 'react';
import {
  getPrimaryLanguageForState,
  getStateCultureFabric,
  NATIONAL_SYMBOLS_INFO,
  REGIONAL_LANGUAGES,
  WORLD_INDIA_POPULATION_LABEL,
} from '../game/indiaSystemsData';
import { StateId } from '../game/indiaStates';
import { HudSnapshot } from '../game/types';

function speakText(text: string, lang: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang || 'hi-IN';
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors on restricted devices
  }
}

type PhraseKey = keyof (typeof REGIONAL_LANGUAGES)[number]['phrases'];

const PHRASE_LABELS: Array<{ key: PhraseKey; label: string }> = [
  { key: 'hello', label: 'Hello' },
  { key: 'howAreYou', label: 'How are you?' },
  { key: 'thankYou', label: 'Thank you' },
  { key: 'whereMarket', label: 'Where is market?' },
  { key: 'howMuch', label: 'How much?' },
  { key: 'goodFood', label: 'Food is tasty' },
  { key: 'needHelp', label: 'Need help' },
  { key: 'moveAside', label: 'Move aside' },
];

interface TranslatorAppProps {
  stateId: string;
  stateName: string;
  stateLanguage: string;
}

export function TranslatorApp({ stateId, stateName, stateLanguage }: TranslatorAppProps) {
  const defaultTarget = useMemo(() => getPrimaryLanguageForState(stateId), [stateId]);
  const [fromCode, setFromCode] = useState('en');
  const [toCode, setToCode] = useState(defaultTarget.code === 'en' ? 'hi' : defaultTarget.code);
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fromLang = REGIONAL_LANGUAGES.find((l) => l.code === fromCode) ?? REGIONAL_LANGUAGES[0];
  const toLang = REGIONAL_LANGUAGES.find((l) => l.code === toCode) ?? REGIONAL_LANGUAGES[1];

  const handleSwap = () => {
    setFromCode(toCode);
    setToCode(fromCode);
    setInput(output);
    setOutput(input);
  };

  const handlePhrase = (key: PhraseKey) => {
    setError(null);
    setInput(fromLang.phrases[key]);
    setOutput(toLang.phrases[key]);
  };

  const handleTranslate = async () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    setError(null);

    // Check instant offline phrasebook match first
    const matched = PHRASE_LABELS.find(
      (p) => fromLang.phrases[p.key].toLowerCase() === trimmed.toLowerCase(),
    );
    if (matched) {
      setOutput(toLang.phrases[matched.key]);
      return;
    }

    setLoading(true);
    try {
      const resp = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: trimmed,
          sourceLang: fromLang.label,
          targetLang: toLang.label,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as { translated?: string; error?: string };
      if (!resp.ok || !data.translated) {
        setError(data.error || 'Could not translate right now. Try a quick phrase below.');
        return;
      }
      setOutput(data.translated);
    } catch {
      setError('Network error reaching translator. Quick phrases work offline.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#38bdf8]">Language Translator</span>
        <span className="truncate text-[9px] text-[#94a3b8]">{stateName}</span>
      </div>

      <div className="rounded-lg border border-[#38bdf8]/30 bg-[#0c4a6e]/30 px-2 py-1 text-[9px] text-[#bae6fd]">
        Local here: <b className="text-white">{stateLanguage}</b> · Default: {defaultTarget.label}
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
        <select
          aria-label="Source language"
          value={fromCode}
          onChange={(e) => setFromCode(e.target.value)}
          className="w-full cursor-pointer rounded-lg border border-[#334155] bg-[#1e293b] px-1.5 py-1.5 text-[10px] font-semibold text-white outline-none"
        >
          {REGIONAL_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label} ({l.nativeName})
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleSwap}
          aria-label="Swap languages"
          className="cursor-pointer rounded-lg border border-[#334155] bg-[#1e293b] px-2 py-1 text-xs font-bold text-[#fbbf24] hover:border-[#38bdf8]"
        >
          ⇄
        </button>
        <select
          aria-label="Target language"
          value={toCode}
          onChange={(e) => setToCode(e.target.value)}
          className="w-full cursor-pointer rounded-lg border border-[#334155] bg-[#1e293b] px-1.5 py-1.5 text-[10px] font-semibold text-white outline-none"
        >
          {REGIONAL_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label} ({l.nativeName})
            </option>
          ))}
        </select>
      </div>

      <textarea
        rows={2}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => e.stopPropagation()}
        placeholder={`Type in ${fromLang.label}…`}
        className="w-full resize-none rounded-lg border border-[#334155] bg-[#1e293b] px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
      />

      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={() => void handleTranslate()}
          disabled={loading || !input.trim()}
          className="flex-1 cursor-pointer rounded-lg bg-[#0284c7] py-1.5 text-[10px] font-bold text-white hover:bg-[#0369a1] disabled:opacity-45"
        >
          {loading ? 'Translating…' : `Translate to ${toLang.label}`}
        </button>
        <button
          type="button"
          onClick={() => setToCode(defaultTarget.code)}
          className="cursor-pointer rounded-lg border border-[#334155] bg-[#1e293b] px-2 py-1.5 text-[9px] font-semibold text-[#fbbf24] hover:border-[#fbbf24]"
        >
          Local
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/60 px-2.5 py-1.5 text-[9px] text-rose-200">
          {error}
        </div>
      )}

      {output && (
        <div className="rounded-xl border border-[#4ade80]/45 bg-[#14532d]/40 p-2.5">
          <div className="flex items-center justify-between text-[9px] text-[#bbf7d0]">
            <span>{toLang.label} · {toLang.nativeName}</span>
            <button
              type="button"
              onClick={() => speakText(output, toLang.speechLang)}
              className="cursor-pointer rounded bg-[#16a34a] px-2 py-0.5 text-[9px] font-bold text-white hover:bg-[#15803d]"
            >
              🔊 Speak
            </button>
          </div>
          <div className="mt-1 text-xs font-semibold leading-snug text-white">{output}</div>
        </div>
      )}

      <div>
        <div className="mb-1 text-[9px] font-semibold text-[#94a3b8]">Instant Phrasebook</div>
        <div className="flex flex-wrap gap-1">
          {PHRASE_LABELS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => handlePhrase(p.key)}
              className="cursor-pointer rounded border border-[#334155] bg-[#1e293b] px-2 py-1 text-[9px] font-medium text-[#e2e8f0] hover:border-[#38bdf8]"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

interface IndiaSystemsAppProps {
  snap: HudSnapshot;
  onBankWithdraw: (amount: number, label?: string) => void;
  onBankDeposit: (amount: number) => void;
}

export function IndiaSystemsApp({ snap, onBankWithdraw, onBankDeposit }: IndiaSystemsAppProps) {
  const [tab, setTab] = useState<'digital' | 'culture' | 'symbols'>('digital');
  const [upiAmount, setUpiAmount] = useState('250');
  const [upiTo, setUpiTo] = useState('Local Kirana@upi');
  const [upiStatus, setUpiStatus] = useState<string | null>(null);
  const [incomeRs, setIncomeRs] = useState('600000');
  const [istTime, setIstTime] = useState('');

  useEffect(() => {
    const updateClock = () => {
      try {
        setIstTime(
          new Intl.DateTimeFormat('en-IN', {
            timeZone: 'Asia/Kolkata',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
          }).format(new Date()),
        );
      } catch {
        setIstTime(new Date().toLocaleTimeString());
      }
    };
    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const culture = useMemo(
    () => getStateCultureFabric(snap.stateId as StateId),
    [snap.stateId],
  );
  const primaryLang = useMemo(
    () => getPrimaryLanguageForState(snap.stateId),
    [snap.stateId],
  );

  const incomeNum = Math.max(0, Number(incomeRs) || 0);
  const estGst18 = Math.round((Number(upiAmount) || 0) * 0.18);
  const estIncomeTax =
    incomeNum <= 300000
      ? 0
      : incomeNum <= 700000
        ? Math.round((incomeNum - 300000) * 0.05)
        : incomeNum <= 1000000
          ? 20000 + Math.round((incomeNum - 700000) * 0.1)
          : 50000 + Math.round((incomeNum - 1000000) * 0.15);

  const handleUpiPay = () => {
    const amt = Math.round(Number(upiAmount) || 0);
    if (amt <= 0) {
      setUpiStatus('Enter a valid INR amount.');
      return;
    }
    if (amt > snap.bankBalance) {
      setUpiStatus('Insufficient bank balance.');
      return;
    }
    onBankWithdraw(amt, `UPI · ${upiTo || 'Merchant'}`);
    setUpiStatus(`Paid ₹${amt.toLocaleString()} via UPI to ${upiTo || 'Merchant'}.`);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#fbbf24]">India Systems</span>
        <span className="font-mono text-[9px] tabular-nums text-[#4ade80]">
          {WORLD_INDIA_POPULATION_LABEL.split('·')[0].trim()}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1">
        {(
          [
            { id: 'digital', label: 'Law & UPI' },
            { id: 'culture', label: 'Culture' },
            { id: 'symbols', label: 'Symbols' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`cursor-pointer rounded-lg py-1 text-[10px] font-bold ${
              tab === t.id ? 'bg-[#f59e0b] text-[#0f172a]' : 'bg-[#1e293b] text-[#cbd5e1]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'digital' && (
        <div className="flex flex-col gap-2">
          {/* Citizen Identity Card */}
          <div className="rounded-xl border border-[#38bdf8]/40 bg-[#0f2942] p-2.5">
            <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wide text-[#7dd3fc]">
              <span>Digital Citizen ID</span>
              <span className="text-[#4ade80]">Verified</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[10px]">
              <span className="text-[#cbd5e1]">Aadhaar (Sim)</span>
              <span className="font-mono tabular-nums text-white">XXXX-XXXX-4821</span>
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[#cbd5e1]">Passport</span>
              <span className="font-mono tabular-nums text-white">IND-S-90427</span>
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[#cbd5e1]">Land Deed</span>
              <span className="truncate font-mono text-[9px] text-[#fbbf24]">
                {snap.currentDistrictName} Plot #14
              </span>
            </div>
          </div>

          {/* UPI Network Simulator */}
          <div className="rounded-xl border border-[#4ade80]/35 bg-[#1e293b] p-2.5">
            <div className="flex items-center justify-between text-[10px] font-bold text-[#4ade80]">
              <span>UPI Instant Pay</span>
              <span className="font-mono tabular-nums text-[#fbbf24]">
                ₹{snap.bankBalance.toLocaleString()}
              </span>
            </div>
            <div className="mt-1.5 grid grid-cols-[1fr_72px] gap-1.5">
              <input
                type="text"
                value={upiTo}
                onChange={(e) => setUpiTo(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
                placeholder="UPI ID"
                className="rounded border border-[#334155] bg-[#0f172a] px-2 py-1 text-[10px] text-white outline-none"
              />
              <input
                type="number"
                value={upiAmount}
                onChange={(e) => setUpiAmount(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
                className="rounded border border-[#334155] bg-[#0f172a] px-2 py-1 font-mono text-[10px] tabular-nums text-white outline-none"
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={handleUpiPay}
                className="flex-1 cursor-pointer rounded bg-[#16a34a] py-1 text-[10px] font-bold text-white"
              >
                Pay UPI
              </button>
              <button
                type="button"
                onClick={() => onBankDeposit(1000)}
                className="cursor-pointer rounded bg-[#0284c7] px-2 py-1 text-[9px] font-bold text-white"
              >
                +₹1,000
              </button>
            </div>
            {upiStatus && <div className="mt-1 text-[9px] text-[#bbf7d0]">{upiStatus}</div>}
            <div className="mt-1 text-[9px] text-[#94a3b8]">
              18% GST estimate on payment: <span className="font-mono tabular-nums text-white">₹{estGst18}</span>
            </div>
          </div>

          {/* Tax Estimator */}
          <div className="rounded-xl border border-[#334155] bg-[#1e293b] p-2.5 text-[10px]">
            <div className="font-bold text-[#fbbf24]">Income Tax Estimator (₹)</div>
            <div className="mt-1 flex items-center justify-between gap-2">
              <input
                type="number"
                value={incomeRs}
                onChange={(e) => setIncomeRs(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
                className="w-28 rounded border border-[#334155] bg-[#0f172a] px-2 py-1 font-mono tabular-nums text-white outline-none"
              />
              <span className="font-mono tabular-nums text-[#7dd3fc]">
                Est. Tax: ₹{estIncomeTax.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Core Laws */}
          <div className="rounded-xl border border-[#334155] bg-[#1e293b] p-2.5">
            <div className="text-[10px] font-bold text-[#e2e8f0]">Legal & Civic Framework</div>
            <ul className="mt-1 space-y-1 text-[9px] leading-snug text-[#cbd5e1]">
              {NATIONAL_SYMBOLS_INFO.laws.map((law) => (
                <li key={law}>• {law}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {tab === 'culture' && (
        <div className="flex flex-col gap-2 text-[10px]">
          <div className="rounded-xl border border-[#f59e0b]/40 bg-[#451a03]/35 p-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#fde68a]">{snap.stateName}</span>
              <span className="font-mono text-[9px] tabular-nums text-[#4ade80]">
                Pop: {culture.populationLabel}
              </span>
            </div>
            <div className="mt-1 text-[9px] text-[#fed7aa]">
              {primaryLang.greeting} ({primaryLang.label})
            </div>
          </div>

          <div className="space-y-1.5 rounded-xl border border-[#334155] bg-[#1e293b] p-2.5 leading-snug">
            <div><b className="text-[#38bdf8]">Language:</b> {snap.currentStateLanguage}</div>
            <div><b className="text-[#fbbf24]">Festivals:</b> {culture.festival}</div>
            <div><b className="text-[#f472b6]">Folklore:</b> {culture.folklore}</div>
            <div><b className="text-[#c084fc]">Music & Dance:</b> {culture.danceMusic}</div>
            <div><b className="text-[#4ade80]">Customs:</b> {culture.custom}</div>
            <div><b className="text-[#fb923c]">Food:</b> {snap.currentStateFood}</div>
          </div>

          <div className="space-y-1.5 rounded-xl border border-[#334155] bg-[#1e293b] p-2.5 leading-snug">
            <div className="font-bold text-[#4ade80]">Geography & Institutions</div>
            <div><b className="text-[#cbd5e1]">Landforms:</b> {culture.landform}</div>
            <div><b className="text-[#38bdf8]">Water Bodies:</b> {culture.waterBody}</div>
            <div><b className="text-[#86efac]">Protected Area:</b> {culture.protectedArea}</div>
            <div><b className="text-[#fde68a]">Wildlife:</b> {culture.wildlife}</div>
            <div><b className="text-[#93c5fd]">Legislature:</b> {culture.assemblyName}</div>
            <div><b className="text-[#e2e8f0]">Judiciary:</b> {culture.highCourt}</div>
          </div>
        </div>
      )}

      {tab === 'symbols' && (
        <div className="flex flex-col gap-2 text-[10px]">
          <div className="rounded-xl border border-[#334155] bg-[#1e293b] p-2.5">
            <div className="mb-1.5 flex h-9 w-full flex-col overflow-hidden rounded border border-[#475569]">
              <div className="flex-1 bg-[#ff9933]" />
              <div className="flex flex-1 items-center justify-center bg-white">
                <span className="h-2.5 w-2.5 rounded-full border border-[#000080]" />
              </div>
              <div className="flex-1 bg-[#138808]" />
            </div>
            <div className="text-[9px] leading-snug text-[#e2e8f0]">{NATIONAL_SYMBOLS_INFO.flag}</div>
          </div>

          <div className="rounded-xl border border-[#334155] bg-[#1e293b] p-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#fbbf24]">IST Live Clock</span>
              <span className="font-mono text-xs font-bold tabular-nums text-[#4ade80]">
                {istTime || 'UTC+05:30'}
              </span>
            </div>
            <div className="mt-0.5 text-[9px] text-[#94a3b8]">{NATIONAL_SYMBOLS_INFO.timeZone}</div>
            <div className="mt-1 text-[9px] text-[#cbd5e1]">{NATIONAL_SYMBOLS_INFO.standards}</div>
          </div>

          <div className="rounded-xl border border-[#334155] bg-[#1e293b] p-2.5">
            <div className="font-bold text-[#e2e8f0]">Currency Notes & Coins</div>
            <div className="mt-1 flex flex-wrap gap-1 font-mono text-[9px] tabular-nums">
              {NATIONAL_SYMBOLS_INFO.currencyNotes.map((n) => (
                <span key={n} className="rounded bg-[#14532d] px-1.5 py-0.5 text-[#bbf7d0]">{n}</span>
              ))}
            </div>
            <div className="mt-1 flex flex-wrap gap-1 font-mono text-[9px] tabular-nums">
              {NATIONAL_SYMBOLS_INFO.coins.map((c) => (
                <span key={c} className="rounded bg-[#78350f] px-1.5 py-0.5 text-[#fde68a]">{c}</span>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#334155] bg-[#1e293b] p-2.5">
            <div className="font-bold text-[#fbbf24]">National Emblem & Anthem</div>
            <div className="mt-0.5 text-[9px] text-[#cbd5e1]">{NATIONAL_SYMBOLS_INFO.emblem}</div>
            <div className="mt-1 text-[9px] font-semibold text-white">{NATIONAL_SYMBOLS_INFO.anthemTitle}</div>
            <div className="mt-0.5 italic text-[9px] text-[#94a3b8]">
              {NATIONAL_SYMBOLS_INFO.anthemOpening}
            </div>
            <button
              type="button"
              onClick={() => speakText(NATIONAL_SYMBOLS_INFO.anthemOpening, 'hi-IN')}
              className="mt-1.5 cursor-pointer rounded bg-[#0284c7] px-2.5 py-1 text-[9px] font-bold text-white"
            >
              🔊 Recite Opening
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
