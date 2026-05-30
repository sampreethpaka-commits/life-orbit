'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/store';
import { isSupabaseConfigured } from '@/lib/supabase-client';
import { GlassPanel } from '@/components/GlassPanel';
import Link from 'next/link';
import {
  MessageSquare,
  Sparkles,
  Send,
  RefreshCw,
  AlertCircle,
  TrendingUp,
  Smile,
  Activity,
  Moon,
  Info,
  ChevronRight,
  Brain,
  Trash2
} from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

interface OrbitMemorySnapshot {
  created_at: string;
  mood: number;
  stress_level: number;
  energy_level: number;
  sleep_hours: number;
  work_hours: number;
  social_hours: number;
}

// 3 days of high-fidelity mock data for Preview Mode
const MOCK_MEMORY_SNAPSHOTS: OrbitMemorySnapshot[] = [
  {
    created_at: new Date().toISOString(),
    mood: 8,
    stress_level: 3,
    energy_level: 8,
    sleep_hours: 8.0,
    work_hours: 6.5,
    social_hours: 3.5
  },
  {
    created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    mood: 6,
    stress_level: 6,
    energy_level: 5,
    sleep_hours: 6.5,
    work_hours: 8.5,
    social_hours: 1.5
  },
  {
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    mood: 4,
    stress_level: 8,
    energy_level: 3,
    sleep_hours: 5.0,
    work_hours: 11.0,
    social_hours: 0.5
  }
];

export default function ReflectionPage() {
  const { user } = useAppStore();

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  
  // Real check-in data and state
  const [memoryHistory, setMemoryHistory] = useState<OrbitMemorySnapshot[]>([]);
  const [hasCheckedIns, setHasCheckedIns] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  
  // Loading & submit states
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll messages to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isSubmitting]);

  // Load check-in statistics & session history
  useEffect(() => {
    if (!user?.id) return;
    const userId = user.id;

    async function loadData() {
      try {
        setIsLoadingSession(true);
        setError(null);

        // 1. Fetch Orbit Memory to check for logs
        const memoryResponse = await fetch(`/api/memory?userId=${userId}`);
        let actualMemory: OrbitMemorySnapshot[] = [];
        if (memoryResponse.ok) {
          const data = await memoryResponse.json();
          if (data && data.length > 0) {
            actualMemory = data;
            setMemoryHistory(data);
          }
        }

        const meetsRequirement = actualMemory.length >= 1;
        setHasCheckedIns(meetsRequirement);

        // Auto-restore demo conversation if user previously started one and has no check-ins
        const savedDemo = localStorage.getItem(`lifeorbit_reflection_history_demo_${userId}`);
        if (savedDemo && !meetsRequirement) {
          try {
            const parsed = JSON.parse(savedDemo);
            if (parsed && parsed.length > 0) {
              setMessages(parsed);
              setIsDemoMode(true);
              setMemoryHistory(MOCK_MEMORY_SNAPSHOTS);
              setSessionId('mock-session-id');
              setIsLoadingSession(false);
              return;
            }
          } catch (e) {
            console.error('Error parsing saved demo history:', e);
          }
        }

        // 2. Fetch or initialize active chat session
        const historyResponse = await fetch(`/api/reflection/history?userId=${userId}`);
        if (historyResponse.ok) {
          const session = await historyResponse.json();
          if (session) {
            setSessionId(session.id);
            if (session.id === 'fallback-session-id') {
              const localHistory = localStorage.getItem(`lifeorbit_reflection_history_${userId}`);
              if (localHistory) {
                try {
                  const parsed = JSON.parse(localHistory);
                  if (parsed && parsed.length > 0) {
                    setMessages(parsed);
                    setIsLoadingSession(false);
                    return;
                  }
                } catch (e) {
                  console.error('Error parsing local reflection history:', e);
                }
              }
            }
            setMessages(session.conversation_history || []);
          }
        }
      } catch (err) {
        console.error('[Reflection Dashboard] Failed to load data:', err);
        setError('Connection to reflection engine failed.');
      } finally {
        setIsLoadingSession(false);
      }
    }

    loadData();
  }, [user]);

  // Enable preview mode manually
  const handleEnablePreviewMode = async () => {
    if (!user?.id) return;
    setIsLoadingSession(true);
    setIsDemoMode(true);
    setMemoryHistory(MOCK_MEMORY_SNAPSHOTS);

    // Initial greeting simulation
    setSessionId('mock-session-id');
    const initialDemoHistory: Message[] = [
      {
        role: 'assistant',
        content: "It looks like you haven't had much recovery time recently, and stress has been running a bit high.",
        created_at: new Date().toISOString()
      },
      {
        role: 'assistant',
        content: "What part of your current routine feels like it's taking the most energy from you right now?",
        created_at: new Date().toISOString()
      }
    ];
    setMessages(initialDemoHistory);
    localStorage.setItem(`lifeorbit_reflection_history_demo_${user.id}`, JSON.stringify(initialDemoHistory));
    setIsLoadingSession(false);
  };

  // Submit chat message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isSubmitting || !user?.id) return;

    const userText = inputText.trim();
    setInputText('');
    setIsSubmitting(true);
    setError(null);

    // Add user message locally
    const newUserMsg: Message = {
      role: 'user',
      content: userText,
      created_at: new Date().toISOString()
    };
    const updatedWithUser = [...messages, newUserMsg];
    setMessages(updatedWithUser);

    if (sessionId === 'fallback-session-id') {
      localStorage.setItem(`lifeorbit_reflection_history_${user.id}`, JSON.stringify(updatedWithUser));
    }

    if (isDemoMode) {
      // Simulate typing speed and trigger a realistic guided response
      setTimeout(async () => {
        let validation = "I'm here to listen, and you're in a completely safe space to share whatever is on your mind.";
        let question = "What feels most important to talk through today?";
        
        const lowered = userText.toLowerCase();
        if (
          lowered.includes('died') ||
          lowered.includes('death') ||
          lowered.includes('grief') ||
          lowered.includes('lost') ||
          lowered.includes('loss') ||
          lowered.includes('heartbreak') ||
          lowered.includes('broken') ||
          lowered.includes('hopeless') ||
          lowered.includes('breakup') ||
          lowered.includes('funeral') ||
          lowered.includes('mourning') ||
          lowered.includes('passed away')
        ) {
          if (
            lowered.includes('girlfriend') ||
            lowered.includes('boyfriend') ||
            lowered.includes('wife') ||
            lowered.includes('husband') ||
            lowered.includes('friend') ||
            lowered.includes('mom') ||
            lowered.includes('dad') ||
            lowered.includes('mother') ||
            lowered.includes('father') ||
            lowered.includes('brother') ||
            lowered.includes('sister') ||
            lowered.includes('child') ||
            lowered.includes('son') ||
            lowered.includes('daughter') ||
            lowered.includes('dog') ||
            lowered.includes('cat') ||
            lowered.includes('pet')
          ) {
            validation = "I’m really sorry you’re carrying something this painful.\n\nLosing someone close can make even ordinary moments feel heavy and unfamiliar for a while.\n\nYou don’t need to explain everything perfectly here.\n\nI’m listening.";
            question = "What’s been hurting the most lately?";
          } else {
            validation = "I'm so sorry you're going through this right now. Carrying a deep heartbreak or loss can make everything feel completely heavy and unfamiliar.\n\nYou don't have to navigate all this or make sense of it immediately.\n\nI'm here to listen.";
            question = "What's been feeling the most painful or present for you lately?";
          }
        } else if (lowered.includes('lonely') || lowered.includes('alone') || lowered.includes('isolated') || lowered.includes('nobody')) {
          validation = "That can feel painfully isolating.";
          question = "Do you feel like you've had emotional support lately?";
        } else if (lowered.includes('sleep') || lowered.includes('tired') || lowered.includes('exhausted') || lowered.includes('fatigue') || lowered.includes('drained') || lowered.includes('burnout')) {
          validation = "You seem really drained.";
          question = "Have you been getting any real time to rest?";
        } else if (lowered.includes('sad') || lowered.includes('bad mood') || lowered.includes('down') || lowered.includes('gloomy') || lowered.includes('depressed') || lowered.includes('heavy') || lowered.includes('hurt') || lowered.includes('pain') || lowered.includes('bad')) {
          validation = "That sounds really heavy.";
          question = "What's bothering you the most right now?";
        } else if (lowered.includes('anxious') || lowered.includes('anxiety') || lowered.includes('worry') || lowered.includes('worried') || lowered.includes('scared') || lowered.includes('panic') || lowered.includes('tense')) {
          validation = "Anxiety has a way of making everything feel urgent.";
          question = "What's one thing we can focus on right here in this moment?";
        } else if (lowered.includes('angry') || lowered.includes('mad') || lowered.includes('frustrated') || lowered.includes('annoyed') || lowered.includes('pissed') || lowered.includes('irritated')) {
          validation = "It makes complete sense that you're feeling frustrated.";
          question = "What feels like the main source of that irritation right now?";
        } else if (lowered.includes('overwhelmed') || lowered.includes('pressure') || lowered.includes('stress') || lowered.includes('too much') || lowered.includes('juggling') || lowered.includes('weight')) {
          validation = "Carrying all that pressure gets exhausting quickly.";
          question = "Do you feel like you have any space to step back, even for a moment?";
        } else if (lowered.includes('numb') || lowered.includes('empty') || lowered.includes('nothing') || lowered.includes('hollow') || lowered.includes('blank')) {
          validation = "Feeling hollow or numb can be a really strange place to be.";
          question = "Does it feel like a relief to feel nothing, or is it more unsettling?";
        } else if (lowered.includes('work') || lowered.includes('job') || lowered.includes('task') || lowered.includes('office') || lowered.includes('career')) {
          validation = "Work demands can carry a heavy weight.";
          question = "Do you feel like you have any real space to breathe during the day?";
        }


        const msgVal: Message = {
          role: 'assistant',
          content: validation,
          created_at: new Date().toISOString()
        };
        const msgQ: Message = {
          role: 'assistant',
          content: question,
          created_at: new Date().toISOString()
        };

        const withVal = [...updatedWithUser, msgVal];
        setMessages(withVal);

        // Slow conversational pacing delay for the follow-up question
        await new Promise(resolve => setTimeout(resolve, 1200));

        const withBoth = [...withVal, msgQ];
        setMessages(withBoth);
        localStorage.setItem(`lifeorbit_reflection_history_demo_${user.id}`, JSON.stringify(withBoth));
        setIsSubmitting(false);
      }, 1000);
      return;
    }

    try {
      // If we are still in fallback mode, try to initialize a real session first
      let activeSessionId = sessionId;
      if (sessionId === 'fallback-session-id') {
        try {
          const initRes = await fetch(`/api/reflection/history?userId=${user.id}`);
          if (initRes.ok) {
            const sess = await initRes.json();
            if (sess && sess.id && sess.id !== 'fallback-session-id') {
              activeSessionId = sess.id;
              setSessionId(sess.id);
            }
          }
        } catch {
          // Stay on fallback — not a critical failure
        }
      }

      const response = await fetch('/api/reflection/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          message: userText,
          history: messages,
          sessionId: activeSessionId
        })
      });


      if (response.ok) {
        const data = await response.json();
        if (data && data.history) {
          const newMessages = data.history.slice(-2);
          if (newMessages.length === 2 && newMessages[0].role === 'assistant' && newMessages[1].role === 'assistant') {
            // Append validation message first to show gradual, human conversational pacing
            setMessages(prev => [...prev, newMessages[0]]);
            
            // Artificial delay simulating reading/reflecting before sending the question
            await new Promise(resolve => setTimeout(resolve, 1200));
          }
          
          setMessages(data.history);
          if (sessionId === 'fallback-session-id') {
            localStorage.setItem(`lifeorbit_reflection_history_${user.id}`, JSON.stringify(data.history));
          }
        }
      } else {
        const errData = await response.json().catch(() => ({}));
        setError(errData.error || 'Failed to generate response.');
        // Remove the user message if it failed to process to keep history valid
        setMessages((prev) => prev.slice(0, -1));
        if (sessionId === 'fallback-session-id') {
          localStorage.setItem(`lifeorbit_reflection_history_${user.id}`, JSON.stringify(messages));
        }
      }
    } catch (err: any) {
      console.error('[Reflection Chat] Submission error:', err);
      setError('Failed to reach AI reflection service.');
      setMessages((prev) => prev.slice(0, -1));
      if (sessionId === 'fallback-session-id') {
        localStorage.setItem(`lifeorbit_reflection_history_${user.id}`, JSON.stringify(messages));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset Reflection Conversation session
  const handleResetConversation = async () => {
    if (!user?.id || isSubmitting) return;

    if (isDemoMode) {
      setIsLoadingSession(true);
      const initialDemoHistory: Message[] = [
        {
          role: 'assistant',
          content: "Welcome back to Reflection Space. Let's take a quiet moment together to pause and check in.",
          created_at: new Date().toISOString()
        },
        {
          role: 'assistant',
          content: "What feels most present for you right now?",
          created_at: new Date().toISOString()
        }
      ];
      setMessages(initialDemoHistory);
      localStorage.setItem(`lifeorbit_reflection_history_demo_${user.id}`, JSON.stringify(initialDemoHistory));
      setIsLoadingSession(false);
      return;
    }

    setIsLoadingSession(true);
    setError(null);
    try {
      localStorage.removeItem(`lifeorbit_reflection_history_${user.id}`);
      
      // Clear reflection_sessions in database
      if (isSupabaseConfigured) {
        try {
          const { getSupabaseUserClient } = await import('@/lib/supabase-client');
          const token = document.cookie.split('; ').find(row => row.startsWith('sb-access-token='))?.split('=')[1] || '';
          const userClient = getSupabaseUserClient(token);
          
          await userClient
            .from('reflection_sessions')
            .delete()
            .eq('user_id', user.id);
        } catch (e) {
          console.warn('[Reflection Reset] Failed database reset, proceeding in fallback mode:', e);
        }
      }

      // Re-trigger load to initialize fresh context greeting
      const refreshResponse = await fetch(`/api/reflection/history?userId=${user.id}`);
      if (refreshResponse.ok) {
        const session = await refreshResponse.json();
        if (session) {
          setSessionId(session.id);
          setMessages(session.conversation_history || []);
        }
      }
    } catch (err) {
      console.error('[Reflection Reset] Failed to reset:', err);
      setError('Could not reset session.');
    } finally {
      setIsLoadingSession(false);
    }
  };

  // Helper to retrieve cookie tokens from client side
  const requestToken = () => {
    if (typeof window === 'undefined') return '';
    return document.cookie.split('; ').find(row => row.startsWith('sb-access-token='))?.split('=')[1] || '';
  };

  // Derive Right Panel contextual metrics
  const contextStats = useMemo(() => {
    if (memoryHistory.length === 0) {
      return { mood: 0, stress: 0, sleep: 0, work: 0, social: 0 };
    }
    const count = memoryHistory.length;
    const moodSum = memoryHistory.reduce((s, c) => s + c.mood, 0);
    const stressSum = memoryHistory.reduce((s, c) => s + (c.stress_level || 5), 0);
    const sleepSum = memoryHistory.reduce((s, c) => s + (c.sleep_hours || 7), 0);
    const workSum = memoryHistory.reduce((s, c) => s + (c.work_hours || 0), 0);
    const socialSum = memoryHistory.reduce((s, c) => s + (c.social_hours || 0), 0);

    return {
      mood: parseFloat((moodSum / count).toFixed(1)),
      stress: parseFloat((stressSum / count).toFixed(1)),
      sleep: parseFloat((sleepSum / count).toFixed(1)),
      work: parseFloat((workSum / count).toFixed(1)),
      social: parseFloat((socialSum / count).toFixed(1)),
    };
  }, [memoryHistory]);

  const emotionalWeather = useMemo(() => {
    if (contextStats.mood === 0) return 'Calibrating check-in history...';
    
    let moodDesc = contextStats.mood >= 7.5 ? 'Grounded and bright' : contextStats.mood >= 5.5 ? 'Slightly muted' : 'Heavy and overcast';
    let stressDesc = contextStats.stress >= 7 ? 'with a high amount of pressure' : contextStats.stress >= 4.5 ? 'with moderate demands' : 'with calm pacing';
    let recoveryDesc = contextStats.sleep < 6.2 ? 'and less room to rest' : 'and space for recovery';

    return `${moodDesc}, ${stressDesc} ${recoveryDesc}`;
  }, [contextStats]);

  const recentObservations = useMemo(() => {
    const list: string[] = [];
    if (contextStats.work > 8.0) {
      list.push('Your days seem mentally heavier lately with work demands.');
    }
    if (contextStats.sleep < 6.5 && contextStats.sleep > 0) {
      list.push('You’ve had less recovery time this week.');
    }
    if (contextStats.stress > 6.0) {
      list.push('There’s been a noticeable mental strain lately.');
    }
    if (contextStats.social < 1.8 && contextStats.social > 0) {
      list.push('You seem emotionally stretched thin recently.');
    }
    
    if (list.length === 0) {
      list.push('Your emotional balance has felt centered recently.');
      list.push('You have had supportive space to slow down and rest.');
    } else {
      list.push('Taking a few slow moments for yourself could help restore balance.');
    }
    return list.slice(0, 3);
  }, [contextStats]);

  // Loading screen for initialization
  if (isLoadingSession) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
        <div className="w-10 h-10 border-2 border-[#7C8CFF] border-t-transparent rounded-full animate-spin" />
        <span className="text-secondary text-sm font-medium">Finding your grounding...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--life-bg-primary)] px-4 py-8 md:px-8 max-w-7xl mx-auto space-y-8 animate-fade-in">
      
      {/* Demo notification banner */}
      {isDemoMode && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between"
        >
          <div className="flex gap-3 items-start sm:items-center">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600">
              <Info size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--life-text-primary)]">Preview Mode Active</p>
              <p className="text-xs text-[var(--life-text-secondary)]">
                Exploring Reflection Space with sample check-in snapshot parameters.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/check-in"
            className="text-xs font-semibold px-4 py-2 bg-[#7C8CFF] hover:bg-[#6B7BEE] text-white rounded-xl transition-all shadow-sm flex items-center gap-1 active:scale-95"
          >
            Log Today's Reflection <ChevronRight size={14} />
          </Link>
        </motion.div>
      )}

      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-[#7C8CFF]/15 text-[#7C8CFF]">
              <MessageSquare size={18} />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-[#7C8CFF]">Premium Feature</span>
          </div>
          <h1 className="text-4xl font-extrabold text-[var(--life-text-primary)] tracking-tight">Reflection Space</h1>
          <p className="text-[var(--life-text-secondary)] mt-1">Converse with a calm, context-aware reflection companion.</p>
        </div>

        <div className="flex gap-2">
          {memoryHistory.length < 1 && !isDemoMode && (
            <button
              onClick={handleEnablePreviewMode}
              className="p-3 border border-amber-500/20 bg-amber-500/5 text-amber-700 hover:bg-amber-500/10 rounded-2xl shadow-sm transition-all hover:border-amber-500/30 active:scale-95 flex items-center gap-1 text-xs font-bold"
            >
              <Sparkles size={16} className="text-[#C8B6FF]" /> Try Preview Mode
            </button>
          )}

          <button
            onClick={handleResetConversation}
            title="Reset conversation session history"
            className="p-3 border border-[var(--life-border)] bg-white text-[var(--life-text-secondary)] hover:text-red-500 rounded-2xl shadow-sm transition-all hover:bg-red-500/5 active:scale-95 flex items-center gap-1 text-xs font-bold"
          >
            <Trash2 size={16} /> Reset Chat
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Side: Conversational Chat Panel */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white rounded-3xl border border-[var(--life-border)] shadow-sm flex flex-col min-h-[550px] max-h-[650px] overflow-hidden">
            
            {/* Scrollable chat thread */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <AnimatePresence initial={false}>
                {messages.map((msg, index) => {
                  const isUser = msg.role === 'user';
                  return (
                    <motion.div
                      key={`msg-${index}-${msg.created_at}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] sm:max-w-[70%] p-4 rounded-2xl leading-relaxed text-sm ${
                          isUser
                            ? 'bg-[var(--life-bg-primary)] text-[var(--life-text-primary)] border border-[var(--life-border)] rounded-tr-none'
                            : 'bg-gradient-to-br from-[#7C8CFF]/8 to-[#C8B6FF]/8 text-[var(--life-text-primary)] border border-[#7C8CFF]/15 rounded-tl-none font-medium'
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                        <span className="text-[9px] text-[var(--life-text-secondary)] opacity-60 block text-right mt-1.5 font-normal select-none">
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </motion.div>
                  );
                })}

                {/* Loading typing state */}
                {isSubmitting && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex justify-start"
                  >
                    <div className="bg-gradient-to-br from-[#7C8CFF]/8 to-[#C8B6FF]/8 p-4 rounded-2xl rounded-tl-none border border-[#7C8CFF]/15 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-[#7C8CFF] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1.5 h-1.5 bg-[#7C8CFF] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 bg-[#7C8CFF] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <div ref={messagesEndRef} />
            </div>

            {/* Error notifications */}
            {error && (
              <div className="mx-6 mb-3 p-4 border border-red-500/15 bg-red-500/5 text-red-700 text-xs rounded-2xl flex items-center gap-2">
                <AlertCircle size={14} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Bottom chat input */}
            <form onSubmit={handleSendMessage} className="p-4 border-t border-[var(--life-border)] bg-gray-50/50 flex gap-2 items-center">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={isSubmitting}
                placeholder="Type your reflection space message..."
                className="flex-1 text-sm bg-white border border-[var(--life-border)] px-4 py-3 rounded-2xl focus:outline-none focus:ring-1 focus:ring-[#7C8CFF] transition-all disabled:opacity-50 text-[var(--life-text-primary)]"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isSubmitting}
                className="p-3 bg-[#7C8CFF] hover:bg-[#6B7BEE] disabled:opacity-40 text-white rounded-2xl transition-all shadow-sm flex items-center justify-center shrink-0 active:scale-95"
              >
                <Send size={16} />
              </button>
            </form>

          </div>
        </div>

        {/* Right Side: Sticky Context Awareness Panel */}
        <div className="lg:col-span-4 sticky top-24">
          <GlassPanel className="p-6 bg-white border border-[var(--life-border)] shadow-sm space-y-6">
            
            {/* Context Header */}
            <div>
              <h2 className="text-md font-bold text-[var(--life-text-primary)] flex items-center gap-1.5">
                <Sparkles size={16} className="text-[#C8B6FF]" /> Contextual Awareness
              </h2>
              <span className="text-[10px] text-muted font-bold uppercase tracking-wider">
                Syncing with Orbit Memory
              </span>
            </div>

            {/* Emotional Weather description card */}
            <div className="p-4 rounded-2xl bg-[var(--life-bg-primary)] border border-[var(--life-border)]">
              <span className="text-[9px] uppercase font-bold text-muted block mb-1">Emotional Weather</span>
              <p className="text-xs font-semibold text-[var(--life-text-primary)] leading-relaxed">
                "{emotionalWeather}"
              </p>
            </div>

            {/* Metrics Checklist */}
            <div className="space-y-4">
              <span className="text-[10px] uppercase font-bold text-muted block mb-2">Current Orbit Snapshots</span>
              
              {/* Mood stat */}
              <div className="flex justify-between items-center text-xs">
                <span className="text-[var(--life-text-secondary)] font-medium flex items-center gap-1.5">
                  <Smile size={14} className="text-[#FFD98E]" /> Average Mood
                </span>
                <span className="font-bold text-[var(--life-text-primary)]">{contextStats.mood}/10</span>
              </div>
              <div className="w-full h-1 bg-[var(--life-border)] rounded-full overflow-hidden">
                <div className="h-full bg-[#FFD98E]" style={{ width: `${contextStats.mood * 10}%` }} />
              </div>

              {/* Stress stat */}
              <div className="flex justify-between items-center text-xs">
                <span className="text-[var(--life-text-secondary)] font-medium flex items-center gap-1.5">
                  <TrendingUp size={14} className="text-[#FFC6B8]" /> Average Stress
                </span>
                <span className="font-bold text-[var(--life-text-primary)]">{contextStats.stress}/10</span>
              </div>
              <div className="w-full h-1 bg-[var(--life-border)] rounded-full overflow-hidden">
                <div className="h-full bg-[#FFC6B8]" style={{ width: `${contextStats.stress * 10}%` }} />
              </div>

              {/* Sleep stat */}
              <div className="flex justify-between items-center text-xs">
                <span className="text-[var(--life-text-secondary)] font-medium flex items-center gap-1.5">
                  <Moon size={14} className="text-[#C8B6FF]" /> Sleep & Recovery
                </span>
                <span className="font-bold text-[var(--life-text-primary)]">{contextStats.sleep} hrs</span>
              </div>
              <div className="w-full h-1 bg-[var(--life-border)] rounded-full overflow-hidden">
                <div className="h-full bg-[#C8B6FF]" style={{ width: `${Math.min((contextStats.sleep / 8) * 100, 100)}%` }} />
              </div>

              {/* Work load */}
              <div className="flex justify-between items-center text-xs">
                <span className="text-[var(--life-text-secondary)] font-medium flex items-center gap-1.5">
                  <Activity size={14} className="text-[#A7D8FF]" /> Work Allocation
                </span>
                <span className="font-bold text-[var(--life-text-primary)]">{contextStats.work} hrs</span>
              </div>
              <div className="w-full h-1 bg-[var(--life-border)] rounded-full overflow-hidden">
                <div className="h-full bg-[#A7D8FF]" style={{ width: `${Math.min((contextStats.work / 10) * 100, 100)}%` }} />
              </div>
            </div>

            {/* AI Pattern Observations summary */}
            <div className="pt-4 border-t border-[var(--life-border)] space-y-2">
              <span className="text-[10px] uppercase font-bold text-muted block">Cognitive Trends</span>
              <ul className="space-y-2 text-xs">
                {recentObservations.map((obs, idx) => (
                  <li key={`obs-${idx}`} className="text-[var(--life-text-secondary)] leading-relaxed flex gap-2 items-start">
                    <span className="text-[#7C8CFF] mt-0.5">•</span>
                    <span>{obs}</span>
                  </li>
                ))}
              </ul>
            </div>

          </GlassPanel>
        </div>

      </div>
    </div>
  );
}
