'use client';

import { useEffect, useMemo, useState } from 'react';
import { Globe2, ChevronDown, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: any;
  }
}

type LanguageOption = {
  code: string; // e.g. 'hi', 'ta', 'fr', 'zh-CN'
  label: string;
};

// Curated list of 57 popular languages for travel users.
const LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ta', label: 'Tamil' },
  { code: 'te', label: 'Telugu' },
  { code: 'bn', label: 'Bengali' },
  { code: 'gu', label: 'Gujarati' },
  { code: 'kn', label: 'Kannada' },
  { code: 'ml', label: 'Malayalam' },
  { code: 'mr', label: 'Marathi' },
  { code: 'pa', label: 'Punjabi' },
  { code: 'or', label: 'Odia' },
  { code: 'ur', label: 'Urdu' },
  { code: 'as', label: 'Assamese' },
  { code: 'sa', label: 'Sanskrit' },
  { code: 'ne', label: 'Nepali' },
  { code: 'si', label: 'Sinhala' },
  { code: 'dz', label: 'Dzongkha' },
  { code: 'th', label: 'Thai' },
  { code: 'lo', label: 'Lao' },
  { code: 'km', label: 'Khmer' },
  { code: 'vi', label: 'Vietnamese' },
  { code: 'id', label: 'Indonesian' },
  { code: 'ms', label: 'Malay' },
  { code: 'zh-CN', label: 'Chinese (Simplified)' },
  { code: 'zh-TW', label: 'Chinese (Traditional)' },
  { code: 'ja', label: 'Japanese' },
  { code: 'ko', label: 'Korean' },
  { code: 'ru', label: 'Russian' },
  { code: 'uk', label: 'Ukrainian' },
  { code: 'pl', label: 'Polish' },
  { code: 'cs', label: 'Czech' },
  { code: 'sk', label: 'Slovak' },
  { code: 'sl', label: 'Slovenian' },
  { code: 'hu', label: 'Hungarian' },
  { code: 'ro', label: 'Romanian' },
  { code: 'bg', label: 'Bulgarian' },
  { code: 'sr', label: 'Serbian' },
  { code: 'hr', label: 'Croatian' },
  { code: 'el', label: 'Greek' },
  { code: 'tr', label: 'Turkish' },
  { code: 'he', label: 'Hebrew' },
  { code: 'ar', label: 'Arabic' },
  { code: 'fa', label: 'Persian' },
  { code: 'fr', label: 'French' },
  { code: 'es', label: 'Spanish' },
  { code: 'pt', label: 'Portuguese' },
  { code: 'de', label: 'German' },
  { code: 'it', label: 'Italian' },
  { code: 'nl', label: 'Dutch' },
  { code: 'sv', label: 'Swedish' },
  { code: 'no', label: 'Norwegian' },
  { code: 'da', label: 'Danish' },
  { code: 'fi', label: 'Finnish' },
  { code: 'is', label: 'Icelandic' },
  { code: 'af', label: 'Afrikaans' },
  { code: 'sw', label: 'Swahili' },
  { code: 'am', label: 'Amharic' },
  { code: 'yo', label: 'Yoruba' },
  { code: 'zu', label: 'Zulu' },
];

function getGoogleLangCode(code: string): string {
  const map: Record<string, string> = {
    'zh-CN': 'zh-CN',
    'zh-TW': 'zh-TW',
  };
  return map[code] ?? code;
}

function setGoogleCookie(target: string) {
  if (typeof document === 'undefined') return;
  const cookie = `googtrans=/en/${target};path=/;`;
  document.cookie = cookie;
}

function applyInlineTranslate(code: string) {
  if (typeof document === 'undefined') return;

  if (code === 'en') {
    setGoogleCookie('en');
    window.location.reload();
    return;
  }

  const combo = document.querySelector('.goog-te-combo') as HTMLSelectElement | null;
  if (!combo) return;

  const googleCode = getGoogleLangCode(code);
  const option = Array.from(combo.options).find(
    (o) =>
      o.value === googleCode ||
      o.value === code ||
      o.value.endsWith(code) ||
      o.value.startsWith(code + '|')
  );
  combo.value = option ? option.value : googleCode;
  combo.dispatchEvent(new Event('change'));
}

function whenGoogleTranslateReady(fn: () => void, maxWait = 8000) {
  if (typeof document === 'undefined') return;
  if (document.querySelector('.goog-te-combo')) {
    fn();
    return;
  }
  const start = Date.now();
  const id = setInterval(() => {
    if (document.querySelector('.goog-te-combo')) {
      clearInterval(id);
      fn();
    } else if (Date.now() - start > maxWait) {
      clearInterval(id);
    }
  }, 200);
}

function ensureGoogleWidget() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (document.querySelector('.goog-te-combo')) return;

  window.googleTranslateElementInit = () => {
    if (!window.google?.translate) return;
    // eslint-disable-next-line no-new
    new window.google.translate.TranslateElement(
      {
        pageLanguage: 'en',
        includedLanguages: LANGUAGES.map((l) => getGoogleLangCode(l.code)).join(','),
        autoDisplay: false,
      },
      'google_translate_element'
    );
  };

  const existingScript = document.querySelector(
    'script[src*="translate_a/element.js"]'
  ) as HTMLScriptElement | null;
  if (existingScript) return;

  const script = document.createElement('script');
  script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  script.async = true;
  document.body.appendChild(script);
}

export function CrowdLanguageMenu() {
  const [search, setSearch] = useState('');

  useEffect(() => {
    ensureGoogleWidget();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return LANGUAGES;
    return LANGUAGES.filter(
      (l) =>
        l.label.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    );
  }, [search]);

  return (
    <>
      {/* Hidden container for Google Translate widget */}
      <div id="google_translate_element" className="hidden" />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="default"
            className="bg-white text-slate-900 hover:bg-white/90 text-sm font-semibold gap-2 px-4 py-2 shadow-md"
          >
            <Globe2 className="h-4 w-4 text-sky-600" />
            Language
            <ChevronDown className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="min-w-[260px] max-h-[360px] overflow-hidden border border-white/20 bg-slate-900/95 text-white shadow-2xl rounded-xl p-0"
        >
          <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2">
            <Search className="h-3.5 w-3.5 text-white/50" />
            <input
              className="h-7 flex-1 bg-transparent text-xs text-white placeholder:text-white/40 focus:outline-none"
              placeholder="Search language..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="max-h-[310px] overflow-y-auto py-1">
            {filtered.map((lang) => (
              <DropdownMenuItem
                key={lang.code}
                className="flex cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-xs hover:bg-white/10"
                onClick={() => {
                  const target = getGoogleLangCode(lang.code);
                  setGoogleCookie(target);
                  whenGoogleTranslateReady(() => applyInlineTranslate(target));
                }}
              >
                <span>{lang.label}</span>
                <span className="text-[10px] text-white/40">{lang.code}</span>
              </DropdownMenuItem>
            ))}
            {filtered.length === 0 && (
              <div className="px-3 py-3 text-xs text-white/50">No languages found.</div>
            )}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}


