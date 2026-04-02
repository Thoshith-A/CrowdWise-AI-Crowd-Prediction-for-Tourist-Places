'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Mic, MicOff, Send, X, MessageCircle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useChatbot, type ChatMessage } from '@/lib/chatbot-context';
import { WISAAvatar } from './WISAAvatar';
import { VoiceVisualizer } from './VoiceVisualizer';
import { WISALanguageSelector, WISA_LANGUAGES } from './LanguageSelector';
import { MessageBubble } from './MessageBubble';
import type { ChatApiResponse } from '@/app/api/ai/chat/route';

declare global {
  interface Window {
    webkitSpeechRecognition?: any;
    SpeechRecognition?: any;
  }
}

type RecognitionInstance = SpeechRecognition | null;

export function WISAChatbot() {
  const {
    isOpen,
    isListening,
    isSpeaking,
    isLoading,
    messages,
    language,
    closeChat,
    toggleChat,
    setLanguage,
    appendAssistantPartial,
    completeAssistantMessage,
    pageContext,
    userLocation,
    setVoiceState,
    addMessage,
    setLoading,
  } = useChatbot();

  const [input, setInput] = useState('');
  const [interimText, setInterimText] = useState('');
  const [muted, setMuted] = useState(false);
  const [speechRate, setSpeechRate] = useState(0.95);

  const recognitionRef = useRef<RecognitionInstance>(null);
  const recognitionActiveRef = useRef(false);
  const micStoppedByUserRef = useRef(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const currentLanguage = useMemo(() => {
    const found = WISA_LANGUAGES.find((l) => l.code === language.code);
    return found ?? WISA_LANGUAGES[0];
  }, [language.code]);

  const canUseSpeech =
    typeof window !== 'undefined' &&
    (window.SpeechRecognition || window.webkitSpeechRecognition) &&
    typeof window.speechSynthesis !== 'undefined';

  useEffect(() => {
    if (!chatEndRef.current) return;
    chatEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isOpen]);

  // Keep browser speech recognition aligned with the selected WISA language
  useEffect(() => {
    const rec = recognitionRef.current as any;
    if (!rec) return;
    try {
      rec.lang = currentLanguage.code;
    } catch {
      // ignore if implementation doesn't allow setting lang
    }
  }, [currentLanguage.code]);

  // Auto-manage mic when the chat panel is opened/closed
  useEffect(() => {
    if (!canUseSpeech) return;
    if (isOpen) {
      if (!recognitionActiveRef.current) {
        startListening();
      }
    } else {
      stopListening();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, canUseSpeech]);

  const initRecognition = () => {
    if (!canUseSpeech) return null;
    if (recognitionRef.current) return recognitionRef.current;

    const SpeechRec = (window.SpeechRecognition || window.webkitSpeechRecognition) as any;
    const rec = new SpeechRec();
    rec.lang = currentLanguage.code;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    recognitionRef.current = rec as RecognitionInstance;
    return recognitionRef.current;
  };

  const stopSpeaking = () => {
    if (typeof window === 'undefined') return;
    window.speechSynthesis.cancel();
  };

  const speak = (text: string) => {
    if (muted || typeof window === 'undefined' || !window.speechSynthesis) return;
    stopSpeaking();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = currentLanguage.code;
    utterance.rate = speechRate;
    utterance.pitch = 1.05;
    const voices = window.speechSynthesis.getVoices();
    const baseCode = currentLanguage.code.split('-')[0];
    const match =
      voices.find((v) => v.lang === currentLanguage.code) ||
      voices.find((v) => v.lang.startsWith(baseCode)) ||
      voices.find((v) => v.lang.startsWith('en'));
    if (match) utterance.voice = match;
    utterance.onend = () => {
      // eslint-disable-next-line no-use-before-define
      setVoiceState({ isSpeaking: false });
    };
    // eslint-disable-next-line no-use-before-define
    setVoiceState({ isSpeaking: true });
    window.speechSynthesis.speak(utterance);
  };

  const startListening = () => {
    const rec = initRecognition();
    if (!rec || recognitionActiveRef.current) return;
    // Always align recognition language with the currently selected WISA language
    try {
      // @ts-expect-error Web Speech API typings
      rec.lang = currentLanguage.code;
    } catch {
      // ignore if browser implementation doesn't expose lang
    }
    recognitionActiveRef.current = true;
    micStoppedByUserRef.current = false;
    setInterimText('');

    setVoiceState({ isListening: true });

    rec.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = '';
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalTranscript += transcript;
        else interim += transcript;
      }
      if (interim) setInterimText(interim);
      if (finalTranscript) {
        setInterimText('');
        // Put the recognized speech into the "Ask WISA..." box
        // so the user can see/edit it before sending.
        setInput((prev) =>
          prev ? `${prev.trim()} ${finalTranscript.trim()}` : finalTranscript.trim()
        );
      }
    };
    rec.onerror = (event: SpeechRecognitionErrorEvent) => {
      recognitionActiveRef.current = false;
      setInterimText('');
      setVoiceState({ isListening: false });
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        // Surface a clear hint so users can fix mic permissions
        // eslint-disable-next-line no-alert
        alert(
          'Microphone access is blocked for this site. Please allow microphone permissions for localhost:3000 in your browser settings and try again.'
        );
      }
    };
    rec.onend = () => {
      recognitionActiveRef.current = false;
      setInterimText('');
      setVoiceState({ isListening: false });
      // Keep mic effectively "always on" unless user explicitly turned it off
      if (!micStoppedByUserRef.current && isOpen && canUseSpeech) {
        try {
          recognitionActiveRef.current = true;
          rec.start();
          setVoiceState({ isListening: true });
        } catch {
          recognitionActiveRef.current = false;
        }
      }
    };
    try {
      rec.start();
    } catch {
      recognitionActiveRef.current = false;
    }
  };

  const stopListening = () => {
    const rec = recognitionRef.current;
    micStoppedByUserRef.current = true;
    if (rec && recognitionActiveRef.current) {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
    recognitionActiveRef.current = false;
    setInterimText('');
    setVoiceState({ isListening: false });
  };

  const handleSend = async (override?: string) => {
    const text = (override ?? input).trim();
    if (!text || isLoading) return;
    setInput('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      createdAt: Date.now(),
    };
    addMessage(userMsg);
    setLoading(true);

    const assistantId = `a-${Date.now() + 1}`;
    addMessage({
      id: assistantId,
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
      isStreaming: true,
    });

    try {
      const body = {
        messages: [
          ...messages.map((m) => ({ role: m.role, content: m.content })),
          { role: 'user' as const, content: text },
        ],
        language: currentLanguage,
        pageContext: {
          page: pageContext.page,
          placeName: pageContext.placeName,
          placeId: pageContext.placeId,
          crowdScore: pageContext.crowdScore,
          lat: pageContext.lat,
          lng: pageContext.lng,
        },
        userLocation,
      };
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        throw new Error(`Chat request failed: ${res.status}`);
      }
      const data = (await res.json()) as ChatApiResponse;
      appendAssistantPartial(assistantId, data.message, {
        type: data.type,
        data: data.data,
        suggestions: data.suggestions,
      });
      completeAssistantMessage(assistantId);
      if (!muted && data.message) speak(data.message);
    } catch {
      appendAssistantPartial(
        assistantId,
        'Something went wrong while contacting WISA brain. Please try again in a moment.',
        {
          type: 'error',
          suggestions: [
            'Plan my day with least crowd times',
            'Suggest less-crowded alternatives nearby',
            'What is the best hour to visit?',
          ],
        }
      );
      completeAssistantMessage(assistantId);
    } finally {
      setLoading(false);
    }
  };

  const stateForAvatar: 'idle' | 'listening' | 'speaking' =
    isListening ? 'listening' : isSpeaking ? 'speaking' : 'idle';

  const showQuickSuggestions = messages.length === 0;

  return (
    <>
      {/* Floating button */}
      <button
        type="button"
        onClick={toggleChat}
        className={cn(
          'fixed z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-tr from-cyan-400 to-sky-600 shadow-lg shadow-cyan-500/40 border border-white/20',
          'bottom-6 right-5 md:bottom-8 md:right-8'
        )}
        aria-label="Open WISA chatbot"
      >
        <MessageCircle className="h-7 w-7 text-slate-950" />
      </button>

      {/* Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.aside
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 26, stiffness: 260 }}
            className={cn(
              'fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-slate-950/95 backdrop-blur-xl border-l border-cyan-500/20 shadow-[0_0_50px_rgba(0,212,255,0.25)]',
              'md:w-[400px]'
            )}
          >
            {/* Header */}
            <header className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-3">
                <WISAAvatar state={stateForAvatar} />
                <div className="text-xs">
                  <p className="font-semibold text-white tracking-wide">WISA</p>
                  <p className="text-[11px] text-white/60">AI Travel Scout</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <WISALanguageSelector
                  value={currentLanguage}
                  onChange={(lang) => setLanguage(lang)}
                />
                <button
                  type="button"
                  onClick={closeChat}
                  className="rounded-full border border-white/15 bg-white/5 p-1.5 text-white/70 hover:bg-white/10"
                  aria-label="Close chat"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-3 py-3 text-xs">
              {showQuickSuggestions && (
                <div className="mb-3 space-y-2 text-[11px] text-white/70">
                  <p className="text-xs font-medium text-white">
                    Hi! I&apos;m WISA 👋
                  </p>
                  <p>
                    Tell me where you&apos;d like to go and I&apos;ll help you plan a
                    crowd‑free visit.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {[
                      'Plan my day at a famous landmark',
                      'Best time to visit this week',
                      'Suggest nearby alternatives',
                      'How does CrowdWise work?',
                    ].map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => {
                          setInput(q);
                          void handleSend(q);
                        }}
                        className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] text-white/80 hover:bg-white/10"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m) => (
                <MessageBubble
                  key={m.id}
                  message={m}
                  onSpeak={speak}
                  onSuggestionClick={(suggestion) => {
                    setInput(suggestion);
                    void handleSend(suggestion);
                  }}
                />
              ))}
              <div ref={chatEndRef} />
              {isLoading && (
                <div className="mt-2 flex items-center gap-2 text-[11px] text-white/60">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                  <span>WISA is thinking...</span>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="border-t border-white/10 px-3 py-2">
              <div className="flex items-end gap-2">
                <div className="relative flex-1">
                  <textarea
                    rows={1}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask WISA anything about crowds, places, or planning..."
                    className="max-h-28 min-h-[40px] w-full resize-none rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2 text-xs text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-cyan-400"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void handleSend();
                      }
                    }}
                  />
                  {interimText && (
                    <div className="pointer-events-none absolute inset-x-3 bottom-2 text-[11px] text-white/30">
                      {interimText}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!canUseSpeech) return;
                    if (recognitionActiveRef.current) stopListening();
                    else startListening();
                  }}
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-full border text-white transition-colors',
                    recognitionActiveRef.current
                      ? 'border-red-500 bg-red-600/80'
                      : 'border-white/20 bg-white/5 hover:bg-white/10'
                  )}
                  title={canUseSpeech ? 'Hold to talk' : 'Voice not supported in this browser'}
                >
                  {recognitionActiveRef.current ? (
                    <MicOff className="h-4 w-4" />
                  ) : (
                    <Mic className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void handleSend()}
                  disabled={isLoading}
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-full text-slate-950',
                    isLoading ? 'bg-cyan-300/70 cursor-not-allowed' : 'bg-cyan-500 hover:bg-cyan-400'
                  )}
                  aria-label="Send"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-1 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[10px] text-white/40">
                  <VoiceVisualizer active={recognitionActiveRef.current} />
                  <span>{canUseSpeech ? 'Voice ready' : 'Voice not supported in this browser'}</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-white/50">
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    className={cn(
                      'rounded-full border px-2 py-0.5',
                      muted ? 'border-white/30 text-white/70' : 'border-cyan-400 text-cyan-200'
                    )}
                  >
                    {muted ? 'Unmute' : 'Voice on'}
                  </button>
                  <select
                    value={String(speechRate)}
                    onChange={(e) => setSpeechRate(Number(e.target.value))}
                    className="rounded-full border border-white/20 bg-transparent px-2 py-0.5 text-[10px] text-white/70 focus:outline-none"
                  >
                    <option value="0.75">0.75x</option>
                    <option value="0.95">1x</option>
                    <option value="1.25">1.25x</option>
                    <option value="1.5">1.5x</option>
                  </select>
                </div>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}

