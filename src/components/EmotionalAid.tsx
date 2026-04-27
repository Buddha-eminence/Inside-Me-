import React, { useState, useEffect, useRef } from 'react';
import { collection, query, where, orderBy, limit, getDocs, addDoc, updateDoc, doc, Timestamp, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile, EmotionalAidSession, ChatMessage } from '../types';
import { getEmotionalSupport } from '../lib/gemini';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Heart, User, Sparkles, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

interface EmotionalAidProps {
  profile: UserProfile;
  isExpired: boolean;
}

export default function EmotionalAid({ profile, isExpired }: EmotionalAidProps) {
  const [session, setSession] = useState<EmotionalAidSession | null>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query(
      collection(db, 'emotional_aid_sessions'),
      where('userId', '==', profile.uid),
      orderBy('lastUpdated', 'desc'),
      limit(1)
    );
    
    const aidPath = 'emotional_aid_sessions';
    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const docData = snapshot.docs[0];
        setSession({ id: docData.id, ...docData.data() } as EmotionalAidSession);
      }
      setInitializing(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, aidPath);
    });

    return () => unsubscribe();
  }, [profile.uid]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [session?.messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading || isExpired) return;

    const userMessage: ChatMessage = {
      role: 'user',
      content: input,
      timestamp: Timestamp.now()
    };

    setLoading(true);
    setInput('');

    const aidPath = 'emotional_aid_sessions';
    try {
      let currentSession = session;
      if (!currentSession) {
        const newSessionDoc = await addDoc(collection(db, aidPath), {
          userId: profile.uid,
          messages: [userMessage],
          lastUpdated: Timestamp.now()
        });
        currentSession = { id: newSessionDoc.id, userId: profile.uid, messages: [userMessage], lastUpdated: Timestamp.now() };
      } else {
        const updatedMessages = [...currentSession.messages, userMessage];
        await updateDoc(doc(db, aidPath, currentSession.id!), {
          messages: updatedMessages,
          lastUpdated: Timestamp.now()
        });
        currentSession = { ...currentSession, messages: updatedMessages };
      }

      const aiResponseContent = await getEmotionalSupport(input, currentSession.messages.map(m => ({ role: m.role, content: m.content })));
      
      const aiMessage: ChatMessage = {
        role: 'assistant',
        content: aiResponseContent,
        timestamp: Timestamp.now()
      };

      await updateDoc(doc(db, aidPath, currentSession.id!), {
        messages: [...currentSession.messages, aiMessage],
        lastUpdated: Timestamp.now()
      });

    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, aidPath);
    }
    setLoading(false);
  };

  if (initializing) return <div className="flex justify-center p-12"><Heart className="animate-pulse text-natural-sand" /></div>;

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-12rem)] flex flex-col bg-white border border-natural-stone rounded-3xl overflow-hidden shadow-2xl relative animate-in fade-in duration-700">
      <header className="p-6 border-b border-natural-stone bg-white/50 backdrop-blur-md relative z-10 flex items-center justify-between">
        <div className="flex items-center">
          <div className="w-10 h-10 rounded-full bg-natural-moss flex items-center justify-center mr-4 shadow-md">
            <Heart className="w-5 h-5 text-white fill-white/20" />
          </div>
          <div>
            <h3 className="font-serif italic font-bold text-natural-ink">Emotional <span className="text-natural-sand">Resonance</span></h3>
            <p className="text-[10px] uppercase tracking-widest text-natural-clay font-mono font-bold">Empathy Node Active</p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-[10px] font-mono text-natural-moss uppercase font-bold tracking-tighter">Synchronized</span>
          </div>
          <div className="text-[8px] text-natural-clay uppercase font-bold italic">AI can make mistakes</div>
        </div>
      </header>

      <div 
        ref={scrollRef}
        className="flex-grow overflow-y-auto p-6 space-y-6 relative z-0 scroll-smooth bg-natural-base/30"
      >
        <AnimatePresence initial={false}>
          {session?.messages.map((msg, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[80%] flex ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'} items-end gap-3`}>
                <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-xs ${msg.role === 'user' ? 'bg-natural-stone' : 'bg-natural-moss text-white'}`}>
                  {msg.role === 'user' ? <User className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                </div>
                <div className={`p-4 rounded-2xl text-sm leading-relaxed shadow-sm ${
                  msg.role === 'user' 
                    ? 'bg-natural-moss text-white rounded-br-none' 
                    : 'bg-white text-natural-ink border border-natural-stone rounded-bl-none'
                }`}>
                  {msg.content}
                  <div className={`text-[8px] uppercase mt-2 font-mono font-bold opacity-40 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                    {format(msg.timestamp.toDate(), 'HH:mm')}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white p-4 rounded-2xl rounded-bl-none border border-natural-stone flex items-center space-x-3 text-natural-clay">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-[10px] font-mono uppercase font-bold tracking-widest">Generating Aid...</span>
            </div>
          </div>
        )}
      </div>

      <footer className="p-6 bg-white border-t border-natural-stone relative z-10">
        <form onSubmit={handleSend} className="relative">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isExpired || loading}
            placeholder={isExpired ? "Neural window closed (Trial Expired)" : "Describe your current internal resonance..."}
            className="w-full bg-natural-base border border-natural-stone rounded-2xl py-4 pl-6 pr-14 text-sm focus:border-natural-moss outline-none transition-all placeholder:text-natural-clay italic"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading || isExpired}
            className="absolute right-2 top-2 p-3 bg-natural-moss text-white rounded-xl hover:bg-natural-ink transition-colors disabled:opacity-30 flex items-center justify-center"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
        <p className="text-[8px] text-center mt-4 uppercase tracking-[0.3em] text-natural-clay font-bold italic">Advice provided for auxiliary support only. Consult organic professionals for clinical needs.</p>
      </footer>
    </div>
  );
}
