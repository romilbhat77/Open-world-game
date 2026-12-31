import { IndianStateDef } from './indiaStates';
import { buildRegionalDialogueLines, getVoiceProfileForState, RegionalLineSet } from './regionalVoices';

export interface AmbientDialoguePair {
  id: string;
  x: number;
  z: number;
  topic: DialogueTopic;
  speakerA: string;
  speakerB: string;
  roleA: string;
  roleB: string;
  stateId: string;
  stateName: string;
  districtName: string;
  famousFood: string;
  localFruit: string;
  climateLabel: string;
  lines: RegionalLineSet[];
}

export type DialogueTopic =
  | 'chai'
  | 'mandi'
  | 'sanitation'
  | 'admin'
  | 'health'
  | 'school'
  | 'transport'
  | 'utility'
  | 'court'
  | 'mall'
  | 'farm'
  | 'factory'
  | 'office'
  | 'worship';

export interface ActiveAmbientTalk {
  speaker: string;
  listener: string;
  text: string;
  english?: string;
  languageLabel?: string;
  cadenceNote?: string;
  topic: string;
  distanceM: number;
}

const TOPIC_LABELS: Record<DialogueTopic, string> = {
  chai: 'Chai Tapri',
  mandi: 'Sabzi Mandi',
  sanitation: 'Sanitation Crew',
  admin: 'Ward Office',
  health: 'Dispensary',
  school: 'Coaching / School',
  transport: 'Auto Stand',
  utility: 'Water & Power',
  court: 'District Court',
  mall: 'Market & Mall',
  farm: 'Farm & Dairy',
  factory: 'Industrial Hub',
  office: 'IT & Exchange',
  worship: 'Neighborhood Shrine',
};

export function createAmbientTalkController() {
  let activePairId: string | null = null;
  let dwellPairId: string | null = null;
  let dwellSec = 0;
  let lineIndex = 0;
  let lineTimer = 0;
  let currentTalk: ActiveAmbientTalk | null = null;
  let voiceEnabled = true;
  let lastSpokenKey = '';
  let cachedVoices: SpeechSynthesisVoice[] = [];

  const refreshVoices = () => {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        cachedVoices = window.speechSynthesis.getVoices();
      }
    } catch {
      cachedVoices = [];
    }
  };

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    refreshVoices();
    try {
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    } catch {
      // Ignore browser quirks
    }
  }

  const pickRegionalVoice = (
    stateId: string,
    who: 'A' | 'B',
  ): { voice: SpeechSynthesisVoice | null; isNativeMatch: boolean; langTag: string } => {
    const profile = getVoiceProfileForState(stateId);
    if (cachedVoices.length === 0) {
      return { voice: null, isNativeMatch: false, langTag: profile.langCode };
    }

    const pickFromPool = (pool: SpeechSynthesisVoice[]) => {
      if (pool.length >= 2) return who === 'A' ? pool[0] : pool[1];
      return pool[0];
    };

    const exact = cachedVoices.filter(
      (v) => v.lang.toLowerCase() === profile.langCode.toLowerCase(),
    );
    if (exact.length > 0) {
      return { voice: pickFromPool(exact), isNativeMatch: true, langTag: profile.langCode };
    }

    const targetPrefix = profile.langCode.split('-')[0].toLowerCase();
    const prefixMatch = cachedVoices.filter((v) =>
      v.lang.toLowerCase().startsWith(targetPrefix),
    );
    if (prefixMatch.length > 0) {
      return { voice: pickFromPool(prefixMatch), isNativeMatch: true, langTag: profile.langCode };
    }

    for (const alt of profile.altLangCodes) {
      const altLower = alt.toLowerCase();
      const matches = cachedVoices.filter((v) => {
        const vl = v.lang.toLowerCase();
        return vl === altLower || vl.startsWith(altLower.split('-')[0]);
      });
      if (matches.length > 0) {
        const altPrefix = altLower.split('-')[0];
        const isIndicNative = altPrefix === targetPrefix;
        return { voice: pickFromPool(matches), isNativeMatch: isIndicNative, langTag: matches[0].lang };
      }
    }

    const indianFallback = cachedVoices.filter((v) => /hi[-_]IN|en[-_]IN/i.test(v.lang));
    if (indianFallback.length > 0) {
      return { voice: pickFromPool(indianFallback), isNativeMatch: false, langTag: indianFallback[0].lang };
    }

    return { voice: cachedVoices[0], isNativeMatch: false, langTag: cachedVoices[0].lang };
  };

  const speakLine = (
    stateId: string,
    who: 'A' | 'B',
    line: RegionalLineSet,
    distanceM: number,
    muted: boolean,
  ) => {
    if (muted || !voiceEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) {
        synth.cancel();
      }
      const profile = getVoiceProfileForState(stateId);
      const { voice, isNativeMatch, langTag } = pickRegionalVoice(stateId, who);

      // Speak native script when a native voice is available; otherwise speak authentic Romanized
      // regional speech so every state & UT always speaks audibly in its own language!
      const isLatinOnly = /^[\x00-\x7F\s.,!?'"’\-:;()]+$/.test(line.text);
      const speakPayload = isNativeMatch || isLatinOnly ? line.text : line.speakRoman;

      const utter = new SpeechSynthesisUtterance(speakPayload);
      if (voice) utter.voice = voice;
      utter.lang = voice?.lang || langTag || profile.langCode;

      // Unique regional talking tune (pitch + cadence) per state/UT and per speaker
      utter.pitch = who === 'A' ? profile.pitchA : profile.pitchB;
      utter.rate = who === 'A' ? profile.rateA : profile.rateB;

      const atten = Math.max(0.18, Math.min(0.78, 1 - distanceM / 7.5));
      utter.volume = atten;
      synth.speak(utter);
    } catch {
      // Ignore speech restrictions
    }
  };

  return {
    isVoiceEnabled: () => voiceEnabled,
    setVoiceEnabled: (enabled: boolean) => {
      voiceEnabled = enabled;
      if (!enabled) {
        try {
          window.speechSynthesis?.cancel();
        } catch {
          // Ignore
        }
      }
    },
    stop: () => {
      activePairId = null;
      currentTalk = null;
      lastSpokenKey = '';
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // Ignore
      }
    },
    update: (
      playerX: number,
      playerZ: number,
      dt: number,
      silenced: boolean,
      pairs: AmbientDialoguePair[],
    ): ActiveAmbientTalk | null => {
      if (pairs.length === 0) {
        currentTalk = null;
        return null;
      }

      let nearest: AmbientDialoguePair | null = null;
      let nearestDist = 6.5;
      for (let i = 0; i < pairs.length; i++) {
        const p = pairs[i];
        const d = Math.hypot(p.x - playerX, p.z - playerZ);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = p;
        }
      }

      if (!nearest) {
        dwellPairId = null;
        dwellSec = 0;
        if (activePairId !== null) {
          activePairId = null;
          currentTalk = null;
          lastSpokenKey = '';
          try {
            window.speechSynthesis?.cancel();
          } catch {
            // Ignore
          }
        }
        return null;
      }

      // Require lingering near the pair of 2 speakers for ~2.2s before voices become audible!
      if (dwellPairId !== nearest.id) {
        dwellPairId = nearest.id;
        dwellSec = 0;
        if (activePairId !== null) {
          activePairId = null;
          currentTalk = null;
          lastSpokenKey = '';
        }
        return null;
      }
      dwellSec += dt;
      if (dwellSec < 2.2) {
        currentTalk = null;
        return null;
      }

      if (activePairId !== nearest.id) {
        activePairId = nearest.id;
        lineIndex = 0;
        lineTimer = 0;
        lastSpokenKey = '';
      } else {
        lineTimer -= dt;
        if (lineTimer <= 0) {
          lineIndex = (lineIndex + 1) % nearest.lines.length;
        }
      }

      const line = nearest.lines[lineIndex];
      const profile = getVoiceProfileForState(nearest.stateId);
      const speaker = line.who === 'A' ? nearest.speakerA : nearest.speakerB;
      const listener = line.who === 'A' ? nearest.speakerB : nearest.speakerA;
      const speakKey = `${nearest.id}:${lineIndex}`;

      if (speakKey !== lastSpokenKey) {
        lastSpokenKey = speakKey;
        lineTimer = Math.max(4.6, Math.min(7.4, line.speakRoman.length * 0.088));
        if (!silenced) {
          speakLine(nearest.stateId, line.who, line, nearestDist, false);
        }
      }

      if (silenced) {
        try {
          const synth = window.speechSynthesis;
          if (synth && (synth.speaking || synth.pending)) synth.cancel();
        } catch {
          // Ignore
        }
      }

      currentTalk = {
        speaker,
        listener,
        text: line.text,
        english: line.english,
        languageLabel: profile.nativeScript,
        cadenceNote: profile.cadenceNote,
        topic: TOPIC_LABELS[nearest.topic] || nearest.topic,
        distanceM: Math.round(nearestDist),
      };
      return currentTalk;
    },
    getCurrent: () => currentTalk,
  };
}

export function makeDialoguePairForState(
  id: string,
  x: number,
  z: number,
  topic: DialogueTopic,
  st: IndianStateDef,
  seed: number,
  districtOverride?: string,
  placeLabel?: string,
): AmbientDialoguePair {
  const names = st.peopleNames;
  const speakerA = names[seed % names.length] || 'Ramesh';
  const speakerB = names[(seed + 1) % names.length] || 'Sunita';
  const districtName = districtOverride || st.districts[seed % st.districts.length]?.name || st.capital;
  return {
    id,
    x,
    z,
    topic,
    speakerA,
    speakerB,
    roleA: placeLabel ? `${placeLabel} · ${TOPIC_LABELS[topic]}` : TOPIC_LABELS[topic],
    roleB: 'Local Resident',
    stateId: st.id,
    stateName: st.name,
    districtName,
    famousFood: st.famousFood,
    localFruit: st.fruits[0] || 'fresh fruit',
    climateLabel: st.climateLabel,
    lines: buildRegionalDialogueLines(topic, st, placeLabel || districtName),
  };
}
