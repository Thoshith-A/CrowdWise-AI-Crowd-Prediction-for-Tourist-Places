'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react';

export type ChatRole = 'user' | 'assistant' | 'system';

export type ResponseType =
  | 'text'
  | 'day_plan'
  | 'places_carousel'
  | 'crowd_chart'
  | 'quick_replies'
  | 'error';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  type?: ResponseType;
  data?: any;
  suggestions?: string[];
  createdAt: number;
  isStreaming?: boolean;
}

export interface WisaLanguage {
  code: string; // BCP‑47, e.g. 'en-US'
  name: string;
  flag: string;
}

export interface PageContext {
  page: 'home' | 'place' | 'other';
  placeName?: string;
  placeId?: string;
  crowdScore?: number;
  lat?: number;
  lng?: number;
}

export interface UserLocation {
  lat: number;
  lng: number;
  city?: string;
}

export interface ChatbotContextValue {
  isOpen: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  isLoading: boolean;
  messages: ChatMessage[];
  language: WisaLanguage;
  pageContext: PageContext;
  userLocation?: UserLocation;

  openChat: () => void;
  closeChat: () => void;
  toggleChat: () => void;
  addMessage: (message: ChatMessage) => void;
  setLoading: (value: boolean) => void;
  sendMessage: (text: string) => Promise<void>;
  appendAssistantPartial: (
    id: string,
    delta: string,
    opts?: { type?: ResponseType; data?: any; suggestions?: string[] }
  ) => void;
  completeAssistantMessage: (id: string) => void;
  setLanguage: (lang: WisaLanguage) => void;
  updatePageContext: (ctx: Partial<PageContext>) => void;
  setUserLocation: (loc: UserLocation) => void;
  setVoiceState: (state: { isListening?: boolean; isSpeaking?: boolean }) => void;
}

interface ChatbotState {
  isOpen: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  isLoading: boolean;
  messages: ChatMessage[];
  language: WisaLanguage;
  pageContext: PageContext;
  userLocation?: UserLocation;
}

type Action =
  | { type: 'OPEN' }
  | { type: 'CLOSE' }
  | { type: 'TOGGLE' }
  | { type: 'SET_LOADING'; value: boolean }
  | { type: 'SET_VOICE_STATE'; value: { isListening?: boolean; isSpeaking?: boolean } }
  | { type: 'SET_LANGUAGE'; value: WisaLanguage }
  | { type: 'UPDATE_PAGE_CONTEXT'; value: Partial<PageContext> }
  | { type: 'SET_USER_LOCATION'; value: UserLocation }
  | { type: 'ADD_MESSAGE'; value: ChatMessage }
  | {
      type: 'APPEND_ASSISTANT_PARTIAL';
      id: string;
      delta: string;
      meta?: { type?: ResponseType; data?: any; suggestions?: string[] };
    }
  | { type: 'COMPLETE_ASSISTANT_MESSAGE'; id: string }
  | { type: 'RESET' };

const STORAGE_KEY = 'wisa_language';

const DEFAULT_LANGUAGE: WisaLanguage = {
  code: 'en-US',
  name: 'English (US)',
  flag: '🇺🇸',
};

function loadStoredLanguage(): WisaLanguage {
  if (typeof window === 'undefined') return DEFAULT_LANGUAGE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_LANGUAGE;
    const parsed = JSON.parse(raw) as WisaLanguage;
    if (!parsed?.code) return DEFAULT_LANGUAGE;
    return parsed;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

function persistLanguage(lang: WisaLanguage) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lang));
  } catch {
    // ignore
  }
}

function initialState(): ChatbotState {
  return {
    isOpen: false,
    isListening: false,
    isSpeaking: false,
    isLoading: false,
    messages: [],
    language: loadStoredLanguage(),
    pageContext: {
      page: 'other',
    },
    userLocation: undefined,
  };
}

function reducer(state: ChatbotState, action: Action): ChatbotState {
  switch (action.type) {
    case 'OPEN':
      return { ...state, isOpen: true };
    case 'CLOSE':
      return { ...state, isOpen: false, isListening: false, isSpeaking: false };
    case 'TOGGLE':
      return { ...state, isOpen: !state.isOpen };
    case 'SET_LOADING':
      return { ...state, isLoading: action.value };
    case 'SET_VOICE_STATE':
      return {
        ...state,
        isListening: action.value.isListening ?? state.isListening,
        isSpeaking: action.value.isSpeaking ?? state.isSpeaking,
      };
    case 'SET_LANGUAGE':
      persistLanguage(action.value);
      return { ...state, language: action.value };
    case 'UPDATE_PAGE_CONTEXT':
      return { ...state, pageContext: { ...state.pageContext, ...action.value } };
    case 'SET_USER_LOCATION':
      return { ...state, userLocation: action.value };
    case 'ADD_MESSAGE': {
      const next = [...state.messages, action.value];
      // keep last 10 for memory
      const trimmed = next.slice(-10);
      return { ...state, messages: trimmed };
    }
    case 'APPEND_ASSISTANT_PARTIAL': {
      const updated = state.messages.map((m) => {
        if (m.id !== action.id) return m;
        const next: ChatMessage = {
          ...m,
          content: m.content + action.delta,
          isStreaming: true,
        };
        if (action.meta?.type) next.type = action.meta.type;
        if (action.meta?.data !== undefined) next.data = action.meta.data;
        if (action.meta?.suggestions) next.suggestions = action.meta.suggestions;
        return next;
      });
      return { ...state, messages: updated };
    }
    case 'COMPLETE_ASSISTANT_MESSAGE': {
      const updated = state.messages.map((m) =>
        m.id === action.id ? { ...m, isStreaming: false } : m
      );
      return { ...state, messages: updated, isLoading: false };
    }
    case 'RESET':
      return initialState();
    default:
      return state;
  }
}

const ChatbotContext = createContext<ChatbotContextValue | null>(null);

export function ChatbotProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const userMessage: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: trimmed,
        createdAt: Date.now(),
      };
      dispatch({ type: 'ADD_MESSAGE', value: userMessage });
      dispatch({ type: 'SET_LOADING', value: true });
      dispatch({ type: 'OPEN' });
      // Actual API call + streaming will be handled inside the WISAChatbot component,
      // which will use appendAssistantPartial / completeAssistantMessage.
    },
    [dispatch]
  );

  const contextValue: ChatbotContextValue = useMemo(
    () => ({
      isOpen: state.isOpen,
      isListening: state.isListening,
      isSpeaking: state.isSpeaking,
      isLoading: state.isLoading,
      messages: state.messages,
      language: state.language,
      pageContext: state.pageContext,
      userLocation: state.userLocation,

      openChat: () => dispatch({ type: 'OPEN' }),
      closeChat: () => dispatch({ type: 'CLOSE' }),
      toggleChat: () => dispatch({ type: 'TOGGLE' }),
      addMessage: (message) => dispatch({ type: 'ADD_MESSAGE', value: message }),
      setLoading: (value) => dispatch({ type: 'SET_LOADING', value }),
      sendMessage,
      appendAssistantPartial: (id, delta, meta) =>
        dispatch({ type: 'APPEND_ASSISTANT_PARTIAL', id, delta, meta }),
      completeAssistantMessage: (id) => dispatch({ type: 'COMPLETE_ASSISTANT_MESSAGE', id }),
      setLanguage: (lang) => dispatch({ type: 'SET_LANGUAGE', value: lang }),
      updatePageContext: (ctx) => dispatch({ type: 'UPDATE_PAGE_CONTEXT', value: ctx }),
      setUserLocation: (loc) => dispatch({ type: 'SET_USER_LOCATION', value: loc }),
      setVoiceState: (value) => dispatch({ type: 'SET_VOICE_STATE', value }),
    }),
    [state, sendMessage, dispatch]
  );

  return <ChatbotContext.Provider value={contextValue}>{children}</ChatbotContext.Provider>;
}

export function useChatbot(): ChatbotContextValue {
  const ctx = useContext(ChatbotContext);
  if (!ctx) throw new Error('useChatbot must be used within ChatbotProvider');
  return ctx;
}

