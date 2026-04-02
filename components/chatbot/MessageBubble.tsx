'use client';

import { motion } from 'framer-motion';
import { Clipboard, Volume2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ChatMessage } from '@/lib/chatbot-context';
import { DayPlanCard, type DayPlanData } from './DayPlanCard';
import { PlacesCarousel, type CarouselPlace } from './PlacesCarousel';

type Props = {
  message: ChatMessage;
  onSpeak?: (text: string) => void;
  onSuggestionClick?: (text: string) => void;
};

export function MessageBubble({ message, onSpeak, onSuggestionClick }: Props) {
  const isUser = message.role === 'user';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
    } catch {
      // ignore
    }
  };

  const renderContent = () => {
    if (message.type === 'day_plan' && message.data) {
      return (
        <DayPlanCard data={message.data as DayPlanData} className="mt-1" />
      );
    }
    if (message.type === 'places_carousel' && message.data) {
      const places = (message.data as { places: CarouselPlace[] }).places ?? [];
      return <PlacesCarousel places={places} className="mt-1" />;
    }
    return <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className={cn(
        'mb-3 flex w-full',
        isUser ? 'justify-end' : 'justify-start'
      )}
    >
      <div
        className={cn(
          'max-w-[78%] rounded-2xl px-3 py-2.5 text-xs',
          isUser
            ? 'bg-gradient-to-tr from-sky-500 to-cyan-400 text-slate-950 rounded-br-sm'
            : 'bg-slate-900/80 border border-cyan-500/30 rounded-bl-sm'
        )}
      >
        <div className="flex items-start gap-2">
          <div className="flex-1">{renderContent()}</div>
          {!isUser && (
            <div className="flex flex-col items-center gap-1 pl-1">
              <button
                type="button"
                className="rounded-full bg-white/5 p-1 text-white/60 hover:bg-white/10"
                onClick={handleCopy}
                title="Copy"
              >
                <Clipboard className="h-3 w-3" />
              </button>
              {onSpeak && (
                <button
                  type="button"
                  className="rounded-full bg-white/5 p-1 text-white/60 hover:bg-white/10"
                  onClick={() => onSpeak(message.content)}
                  title="Play"
                >
                  <Volume2 className="h-3 w-3" />
                </button>
              )}
            </div>
          )}
        </div>
        {!isUser && message.suggestions && message.suggestions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {message.suggestions.slice(0, 4).map((suggestion, idx) => (
              <button
                key={`${suggestion}-${idx}`}
                type="button"
                onClick={() => onSuggestionClick?.(suggestion)}
                className="rounded-full border border-white/15 bg-white/5 px-2 py-1 text-[10px] text-white/80 hover:bg-white/10"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

