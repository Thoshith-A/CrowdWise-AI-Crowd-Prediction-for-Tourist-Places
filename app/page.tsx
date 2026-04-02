'use client';

import { motion } from 'framer-motion';
import { MapPin, Globe2, MessageCircle, Newspaper, CloudRain, Bot, ChevronDown, CreditCard } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { SearchBar } from '@/components/SearchBar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CrowdLanguageMenu } from '@/components/CrowdLanguageMenu';
import { useChatbot } from '@/lib/chatbot-context';

const SUPPORT_WHATSAPP_URL =
  'https://wa.me/918617888597?text=' +
  encodeURIComponent('Hi, I need support from CrowdWise.');

export default function HomePage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const { openChat } = useChatbot();

  const enterInitial = mounted ? { opacity: 0, y: 20 } : { opacity: 1, y: 0 };
  const enterAnimate = { opacity: 1, y: 0 };

  return (
    <main className="min-h-screen bg-background">
      {/* Header with support/tools dropdown, mirroring AgroScope layout */}
      <header className="border-b border-white/10 bg-background/60 backdrop-blur-md sticky top-0 z-40">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link
            href="/"
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <div className="rounded-full bg-accent px-3 py-1 text-sm font-semibold text-background">
              CW
            </div>
            <span className="text-lg font-display font-semibold text-foreground">
              CrowdWise
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              className="border-white/30 bg-white/5 text-sm font-medium text-white/90 gap-2"
              asChild
            >
              <Link href="/payment" className="flex items-center gap-2">
                <CreditCard className="h-4 w-4" />
                <span>Payment</span>
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="border-white/30 bg-white/5 text-sm font-medium text-white/90 gap-2"
              onClick={() =>
                window.open(SUPPORT_WHATSAPP_URL, '_blank', 'noopener,noreferrer')
              }
            >
              <MessageCircle className="h-4 w-4" />
              <span>Support</span>
            </Button>
            <CrowdLanguageMenu />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="border-white/30 bg-white/5 text-sm font-medium text-white/90 gap-2"
                >
                  <Globe2 className="h-4 w-4" />
                  All tools &amp; support
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[260px]">
                <DropdownMenuItem asChild className="gap-2 cursor-pointer">
                  <Link href="/news" className="flex w-full items-center gap-2">
                    <Newspaper className="h-4 w-4" />
                    <span>Travel &amp; crowd news</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="gap-2 cursor-pointer">
                  <Link href="/weather" className="flex w-full items-center gap-2">
                    <CloudRain className="h-4 w-4" />
                    <span>Weather forecast data</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    openChat();
                  }}
                  className="gap-2 cursor-pointer"
                >
                  <Bot className="h-4 w-4" />
                  <span>AI travel assistant</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-accent/5 via-transparent to-background" />
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-1/4 w-80 h-80 bg-success/10 rounded-full blur-3xl" />
        <div className="relative mx-auto max-w-4xl px-4 pt-16 pb-24 text-center">
          <motion.h1
            className="font-display text-4xl sm:text-5xl md:text-6xl font-bold text-foreground tracking-tight"
            initial={enterInitial}
            animate={enterAnimate}
            transition={{ duration: 0.5 }}
          >
            Know when to go.
            <br />
            <span className="text-accent">Avoid the crowds.</span>
          </motion.h1>
          <motion.p
            className="mt-6 text-lg text-white/70 max-w-2xl mx-auto"
            initial={enterInitial}
            animate={enterAnimate}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            AI-powered crowd predictions for tourist places worldwide. Plan the perfect visit.
          </motion.p>
          <motion.div
            className="mt-10 max-w-xl mx-auto"
            initial={enterInitial}
            animate={enterAnimate}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <SearchBar />
          </motion.div>
        </div>
      </div>
      <section className="border-t border-white/10 py-16 px-4">
        <div className="max-w-6xl mx-auto grid sm:grid-cols-3 gap-8">
          {[
            {
              title: 'Crowd predictions',
              description: 'Hourly and weekly patterns with confidence scores.',
              icon: MapPin,
            },
            {
              title: 'Best time to visit',
              description: 'AI recommends low-crowd windows and reminds you.',
              icon: MapPin,
            },
            {
              title: 'Alternatives nearby',
              description: 'Similar spots with fewer people, same experience.',
              icon: MapPin,
            },
          ].map((item, i) => (
            <motion.div
              key={item.title}
              className="glass-card text-left"
              initial={mounted ? { opacity: 0, y: 16 } : { opacity: 1, y: 0 }}
              animate={enterAnimate}
              transition={{ delay: 0.3 + i * 0.1 }}
            >
              <item.icon className="h-8 w-8 text-accent mb-3" />
              <h3 className="font-display font-semibold text-foreground">{item.title}</h3>
              <p className="text-sm text-white/60 mt-1">{item.description}</p>
            </motion.div>
          ))}
        </div>
      </section>
      <footer className="py-8 text-center text-sm text-white/50">
        <p>CrowdWise — AI Crowd Prediction for Tourist Places</p>
      </footer>
    </main>
  );
}
