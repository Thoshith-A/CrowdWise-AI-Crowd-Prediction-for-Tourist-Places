'use client';

import { useMemo, useState } from 'react';
import { ChevronDown, Globe2, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { WisaLanguage } from '@/lib/chatbot-context';

export const WISA_LANGUAGES: WisaLanguage[] = [
  { code: 'en-US', name: 'English (US)', flag: '🇺🇸' },
  { code: 'en-GB', name: 'English (UK)', flag: '🇬🇧' },
  { code: 'hi-IN', name: 'Hindi', flag: '🇮🇳' },
  { code: 'ta-IN', name: 'Tamil', flag: '🇮🇳' },
  { code: 'te-IN', name: 'Telugu', flag: '🇮🇳' },
  { code: 'kn-IN', name: 'Kannada', flag: '🇮🇳' },
  { code: 'ml-IN', name: 'Malayalam', flag: '🇮🇳' },
  { code: 'mr-IN', name: 'Marathi', flag: '🇮🇳' },
  { code: 'bn-IN', name: 'Bengali', flag: '🇮🇳' },
  { code: 'gu-IN', name: 'Gujarati', flag: '🇮🇳' },
  { code: 'pa-IN', name: 'Punjabi', flag: '🇮🇳' },
  { code: 'ur-PK', name: 'Urdu', flag: '🇵🇰' },
  { code: 'zh-CN', name: 'Chinese (Simplified)', flag: '🇨🇳' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', flag: '🇹🇼' },
  { code: 'ja-JP', name: 'Japanese', flag: '🇯🇵' },
  { code: 'ko-KR', name: 'Korean', flag: '🇰🇷' },
  { code: 'ar-SA', name: 'Arabic', flag: '🇸🇦' },
  { code: 'fr-FR', name: 'French', flag: '🇫🇷' },
  { code: 'de-DE', name: 'German', flag: '🇩🇪' },
  { code: 'es-ES', name: 'Spanish (Spain)', flag: '🇪🇸' },
  { code: 'es-MX', name: 'Spanish (Mexico)', flag: '🇲🇽' },
  { code: 'pt-BR', name: 'Portuguese (Brazil)', flag: '🇧🇷' },
  { code: 'pt-PT', name: 'Portuguese (Portugal)', flag: '🇵🇹' },
  { code: 'it-IT', name: 'Italian', flag: '🇮🇹' },
  { code: 'ru-RU', name: 'Russian', flag: '🇷🇺' },
  { code: 'nl-NL', name: 'Dutch', flag: '🇳🇱' },
  { code: 'pl-PL', name: 'Polish', flag: '🇵🇱' },
  { code: 'sv-SE', name: 'Swedish', flag: '🇸🇪' },
  { code: 'no-NO', name: 'Norwegian', flag: '🇳🇴' },
  { code: 'da-DK', name: 'Danish', flag: '🇩🇰' },
  { code: 'fi-FI', name: 'Finnish', flag: '🇫🇮' },
  { code: 'tr-TR', name: 'Turkish', flag: '🇹🇷' },
  { code: 'el-GR', name: 'Greek', flag: '🇬🇷' },
  { code: 'cs-CZ', name: 'Czech', flag: '🇨🇿' },
  { code: 'ro-RO', name: 'Romanian', flag: '🇷🇴' },
  { code: 'hu-HU', name: 'Hungarian', flag: '🇭🇺' },
  { code: 'sk-SK', name: 'Slovak', flag: '🇸🇰' },
  { code: 'uk-UA', name: 'Ukrainian', flag: '🇺🇦' },
  { code: 'he-IL', name: 'Hebrew', flag: '🇮🇱' },
  { code: 'th-TH', name: 'Thai', flag: '🇹🇭' },
  { code: 'vi-VN', name: 'Vietnamese', flag: '🇻🇳' },
  { code: 'id-ID', name: 'Indonesian', flag: '🇮🇩' },
  { code: 'ms-MY', name: 'Malay', flag: '🇲🇾' },
  { code: 'fil-PH', name: 'Filipino', flag: '🇵🇭' },
  { code: 'sw-KE', name: 'Swahili', flag: '🇰🇪' },
  { code: 'af-ZA', name: 'Afrikaans', flag: '🇿🇦' },
  { code: 'ca-ES', name: 'Catalan', flag: '🏴' },
  { code: 'hr-HR', name: 'Croatian', flag: '🇭🇷' },
  { code: 'bg-BG', name: 'Bulgarian', flag: '🇧🇬' },
  { code: 'sr-RS', name: 'Serbian', flag: '🇷🇸' },
  { code: 'lt-LT', name: 'Lithuanian', flag: '🇱🇹' },
  { code: 'lv-LV', name: 'Latvian', flag: '🇱🇻' },
  { code: 'et-EE', name: 'Estonian', flag: '🇪🇪' },
  { code: 'sl-SI', name: 'Slovenian', flag: '🇸🇮' },
  { code: 'fa-IR', name: 'Persian (Farsi)', flag: '🇮🇷' },
  { code: 'ne-NP', name: 'Nepali', flag: '🇳🇵' },
  { code: 'si-LK', name: 'Sinhala', flag: '🇱🇰' },
];

type Props = {
  value: WisaLanguage;
  onChange: (lang: WisaLanguage) => void;
};

export function WISALanguageSelector({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return WISA_LANGUAGES;
    return WISA_LANGUAGES.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="relative text-xs">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-white/80 hover:bg-white/10'
        )}
      >
        <span className="text-base leading-none">{value.flag || '🌐'}</span>
        <span className="max-w-[110px] truncate">{value.name}</span>
        <ChevronDown className="h-3 w-3 text-white/60" />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-56 rounded-xl border border-white/15 bg-slate-950/95 shadow-2xl">
          <div className="flex items-center gap-2 border-b border-white/10 px-2.5 py-2">
            <Search className="h-3 w-3 text-white/40" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search language..."
              className="h-6 flex-1 bg-transparent text-[11px] text-white placeholder:text-white/40 focus:outline-none"
            />
          </div>
          <div className="max-h-64 overflow-y-auto py-1 text-[11px]">
            {filtered.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => {
                  onChange(lang);
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-white/10',
                  lang.code === value.code && 'bg-cyan-500/20'
                )}
              >
                <span className="flex items-center gap-2">
                  <span>{lang.flag}</span>
                  <span className="truncate">{lang.name}</span>
                </span>
                <span className="text-[9px] text-white/40">{lang.code}</span>
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="px-3 py-2 text-[11px] text-white/50">No languages found.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

