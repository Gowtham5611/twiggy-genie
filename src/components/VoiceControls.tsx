'use client';

import { useEffect, useRef, useState } from 'react';

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface VoiceControlsProps {
  disabled?: boolean;
  ttsEnabled: boolean;
  onToggleTts: () => void;
  onTranscript: (text: string, isFinal: boolean) => void;
}

export function VoiceControls({
  disabled,
  ttsEnabled,
  onToggleTts,
  onTranscript,
}: VoiceControlsProps) {
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState<'en-IN' | 'hi-IN'>('en-IN');
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const w = window as any;
    const ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!ctor) {
      setSupported(false);
    }
    return () => {
      try {
        recRef.current?.stop();
      } catch {}
    };
  }, []);

  function toggleListening() {
    setError(null);
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {}
      setListening(false);
      return;
    }

    const w = window as any;
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setSupported(false);
      return;
    }

    try {
      const rec = new Ctor() as SpeechRecognitionLike;
      rec.lang = lang;
      rec.interimResults = true;
      rec.continuous = false;
      rec.onresult = (event: any) => {
        let interim = '';
        let finalText = '';
        for (let i = 0; i < event.results.length; i += 1) {
          const piece = event.results[i][0]?.transcript ?? '';
          if (event.results[i].isFinal) finalText += piece;
          else interim += piece;
        }
        const combined = (finalText || interim).trim();
        if (combined) onTranscript(combined, Boolean(finalText));
      };
      rec.onerror = (event: any) => {
        setError(`Voice input unavailable (${event.error ?? 'error'}). Type your message instead.`);
        setListening(false);
      };
      rec.onend = () => {
        setListening(false);
      };
      recRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setError('Could not start microphone. Type your message instead.');
      setListening(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 font-ticket text-[11px]">
      {supported ? (
        <>
          <select
            aria-label="Voice language"
            value={lang}
            onChange={(e) => setLang(e.target.value as 'en-IN' | 'hi-IN')}
            disabled={listening || disabled}
            className="rounded border border-[var(--border)] bg-[var(--paper)] px-1.5 py-1 text-[11px]"
          >
            <option value="en-IN">en-IN</option>
            <option value="hi-IN">hi-IN</option>
          </select>
          <button
            type="button"
            disabled={disabled}
            onClick={toggleListening}
            className={`rounded border px-2.5 py-1 font-semibold transition-colors disabled:opacity-50 ${
              listening
                ? 'border-[var(--chilli)] bg-[var(--chilli)] text-white'
                : 'border-[var(--border)] bg-[var(--paper)] hover:border-[var(--ink)]'
            }`}
          >
            {listening ? '● Stop Mic' : '🎤 Voice'}
          </button>
        </>
      ) : (
        <span className="text-[var(--ink-muted)]">Voice unavailable — use text input</span>
      )}

      <button
        type="button"
        onClick={onToggleTts}
        aria-pressed={ttsEnabled}
        className={`rounded border px-2.5 py-1 ${
          ttsEnabled
            ? 'border-[var(--leaf)] bg-[var(--leaf)]/15 text-[var(--leaf)]'
            : 'border-[var(--border)] text-[var(--ink-muted)]'
        }`}
      >
        {ttsEnabled ? '🔊 Read Aloud ON' : '🔇 Read Aloud'}
      </button>

      {error && <span className="text-[var(--chilli)]">{error}</span>}
    </div>
  );
}

export function speakReplyIfSupported(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const cleaned = text.replace(/[*_`#]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!cleaned) return;
    const utterance = new SpeechSynthesisUtterance(cleaned.slice(0, 450));
    utterance.lang = 'en-IN';
    utterance.rate = 1.02;
    window.speechSynthesis.speak(utterance);
  } catch {}
}
