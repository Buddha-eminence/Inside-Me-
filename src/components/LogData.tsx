import React, { useState } from 'react';
import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile } from '../types';
import { motion } from 'motion/react';
import { Moon, Monitor, MessageSquare, Check, AlertTriangle } from 'lucide-react';

interface LogDataProps {
  profile: UserProfile;
  isExpired: boolean;
}

export default function LogData({ profile, isExpired }: LogDataProps) {
  const [success, setSuccess] = useState<string | null>(null);

  const [sleep, setSleep] = useState({ date: new Date().toISOString().split('T')[0], hours: 8, quality: 7 });
  const [screen, setScreen] = useState({ date: new Date().toISOString().split('T')[0], minutes: 120, apps: '' });
  const [comm, setComm] = useState({ text: '', context: 'messaging' });

  const handleLogSleep = async (e: React.FormEvent) => {
    e.preventDefault();
    const path = 'sleep_logs';
    try {
      await addDoc(collection(db, path), {
        userId: profile.uid,
        date: sleep.date,
        durationHours: Number(sleep.hours),
        quality: Number(sleep.quality),
        timestamp: Timestamp.now()
      });
      showSuccess('Circadian patterns synchronized.');
    } catch (err) { handleFirestoreError(err, OperationType.CREATE, path); }
  };

  const handleLogScreen = async (e: React.FormEvent) => {
    e.preventDefault();
    const path = 'screen_time_logs';
    try {
      await addDoc(collection(db, path), {
        userId: profile.uid,
        date: screen.date,
        totalMinutes: Number(screen.minutes),
        topApps: screen.apps.split(',').map(a => a.trim()),
        timestamp: Timestamp.now()
      });
      showSuccess('Exposure metrics committed.');
    } catch (err) { handleFirestoreError(err, OperationType.CREATE, path); }
  };

  const handleLogComm = async (e: React.FormEvent) => {
    e.preventDefault();
    const path = 'communication_samples';
    try {
      await addDoc(collection(db, path), {
        userId: profile.uid,
        text: comm.text,
        context: comm.context,
        timestamp: Timestamp.now()
      });
      showSuccess('Linguistic sample indexed.');
      setComm({ ...comm, text: '' });
    } catch (err) { handleFirestoreError(err, OperationType.CREATE, path); }
  };

  const showSuccess = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in duration-500">
      <header>
        <h2 className="text-3xl font-serif italic text-natural-ink">Sync <span className="font-bold underline decoration-natural-sand/50">Patterns</span></h2>
        <p className="text-natural-clay text-[10px] mt-2 uppercase tracking-[0.2em] font-mono font-bold">Neural Interface / Manual Capture</p>
      </header>

      {success && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-natural-leaf/10 border border-natural-leaf/20 p-4 rounded-2xl flex items-center text-natural-leaf text-xs font-bold uppercase tracking-widest"
        >
          <Check className="w-4 h-4 mr-2" />
          {success}
        </motion.div>
      )}

      {isExpired && (
        <div className="bg-red-50 p-4 rounded-2xl border border-red-100 flex items-center text-red-700 text-xs font-bold uppercase tracking-widest italic">
          <AlertTriangle className="w-4 h-4 mr-2" />
          Trial duration exceeded. Registry write disabled.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Sleep Form */}
        <section className={`bg-white border border-natural-stone rounded-3xl p-6 space-y-6 shadow-sm ${isExpired ? 'opacity-30 pointer-events-none' : ''}`}>
          <div className="flex items-center text-natural-leaf mb-2">
            <Moon className="w-5 h-5 mr-2" />
            <h3 className="font-serif italic font-bold text-sm text-natural-ink">Circadian Log</h3>
          </div>
          <form onSubmit={handleLogSleep} className="space-y-4">
            <div>
              <label className="block text-[10px] text-natural-clay uppercase tracking-widest mb-1 font-mono font-bold">Target Date</label>
              <input 
                type="date" 
                value={sleep.date} 
                onChange={e => setSleep({...sleep, date: e.target.value})}
                className="w-full bg-natural-base border border-natural-stone rounded-xl p-3 text-sm focus:border-natural-moss outline-none transition-colors" 
              />
            </div>
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="block text-[10px] text-natural-clay uppercase tracking-widest mb-1 font-mono font-bold">Hours</label>
                <input 
                  type="number" 
                  step="0.5"
                  value={sleep.hours} 
                  onChange={e => setSleep({...sleep, hours: Number(e.target.value)})}
                  className="w-full bg-natural-base border border-natural-stone rounded-xl p-3 text-sm focus:border-natural-moss outline-none" 
                />
              </div>
              <div className="flex-1">
                <label className="block text-[10px] text-natural-clay uppercase tracking-widest mb-1 font-mono font-bold">Resonance (1-10)</label>
                <input 
                  type="number" 
                  min="1" max="10"
                  value={sleep.quality} 
                  onChange={e => setSleep({...sleep, quality: Number(e.target.value)})}
                  className="w-full bg-natural-base border border-natural-stone rounded-xl p-3 text-sm focus:border-natural-moss outline-none" 
                />
              </div>
            </div>
            <button className="w-full py-3 bg-natural-moss text-white rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-natural-ink transition-all shadow-md">
              Update Circadian Registry
            </button>
          </form>
        </section>

        {/* Screen Time Form */}
        <section className={`bg-white border border-natural-stone rounded-3xl p-6 space-y-6 shadow-sm ${isExpired ? 'opacity-30 pointer-events-none' : ''}`}>
          <div className="flex items-center text-natural-sand mb-2">
            <Monitor className="w-5 h-5 mr-2" />
            <h3 className="font-serif italic font-bold text-sm text-natural-ink">Exposure Log</h3>
          </div>
          <form onSubmit={handleLogScreen} className="space-y-4">
            <div>
              <label className="block text-[10px] text-natural-clay uppercase tracking-widest mb-1 font-mono font-bold">Target Date</label>
              <input 
                type="date" 
                value={screen.date} 
                onChange={e => setScreen({...screen, date: e.target.value})}
                className="w-full bg-natural-base border border-natural-stone rounded-xl p-3 text-sm focus:border-natural-moss outline-none" 
              />
            </div>
            <div>
              <label className="block text-[10px] text-natural-clay uppercase tracking-widest mb-1 font-mono font-bold">Digital Exposure (Minutes)</label>
              <input 
                type="number" 
                value={screen.minutes} 
                onChange={e => setScreen({...screen, minutes: Number(e.target.value)})}
                className="w-full bg-natural-base border border-natural-stone rounded-xl p-3 text-sm focus:border-natural-moss outline-none" 
              />
            </div>
            <div>
              <label className="block text-[10px] text-natural-clay uppercase tracking-widest mb-1 font-mono font-bold">High-Traffic Nodes</label>
              <input 
                type="text" 
                placeholder="Instagram, Twitter, Slack..."
                value={screen.apps} 
                onChange={e => setScreen({...screen, apps: e.target.value})}
                className="w-full bg-natural-base border border-natural-stone rounded-xl p-3 text-sm focus:border-natural-moss outline-none" 
              />
            </div>
            <button className="w-full py-3 bg-natural-sand text-white rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-natural-ink transition-all shadow-md">
              Commit Exposure Metrics
            </button>
          </form>
        </section>

        {/* Comm Sample Form */}
        <section className={`bg-white border border-natural-stone rounded-3xl p-6 space-y-6 md:col-span-2 shadow-sm ${isExpired ? 'opacity-30 pointer-events-none' : ''}`}>
          <div className="flex items-center text-natural-moss mb-2">
            <MessageSquare className="w-5 h-5 mr-2" />
            <h3 className="font-serif italic font-bold text-sm text-natural-ink">Linguistic Registry</h3>
          </div>
          <form onSubmit={handleLogComm} className="space-y-4">
            <div>
              <label className="block text-[10px] text-natural-clay uppercase tracking-widest mb-1 font-mono font-bold">Neural Content for Extraction</label>
              <textarea 
                rows={4}
                value={comm.text} 
                onChange={e => setComm({...comm, text: e.target.value})}
                placeholder="Paste or journal neural output here..."
                className="w-full bg-natural-base border border-natural-stone rounded-2xl p-4 text-sm focus:border-natural-moss outline-none resize-none transition-all" 
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                {['messaging', 'social', 'professional', 'personal'].map(ctx => (
                  <button 
                    key={ctx}
                    type="button"
                    onClick={() => setComm({...comm, context: ctx})}
                    className={`px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-widest border transition-all ${comm.context === ctx ? 'bg-natural-moss text-white border-natural-moss' : 'bg-transparent border-natural-stone text-natural-clay hover:border-natural-moss'}`}
                  >
                    {ctx}
                  </button>
                ))}
              </div>
              <button className="px-8 py-3 bg-natural-moss text-white rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-natural-ink transition-all shadow-md">
                Index Neural Sample
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
