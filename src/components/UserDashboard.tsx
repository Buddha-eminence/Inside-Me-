import React, { useState, useEffect } from 'react';
import { collection, query, where, orderBy, limit, getDocs, Timestamp, addDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile, SleepLog, ScreenTimeLog, CommunicationSample, PsycheReport } from '../types';
import { analyzePsyche } from '../lib/gemini';
import { motion } from 'motion/react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Moon, Monitor, MessageSquare, AlertCircle, TrendingUp, Zap, Brain, Download, ShieldAlert } from 'lucide-react';
import { format } from 'date-fns';

interface UserDashboardProps {
  profile: UserProfile;
  isExpired: boolean;
}

export default function UserDashboard({ profile, isExpired }: UserDashboardProps) {
  const [reports, setReports] = useState<PsycheReport[]>([]);
  const [sleepData, setSleepData] = useState<SleepLog[]>([]);
  const [screenData, setScreenData] = useState<ScreenTimeLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    fetchData();
  }, [profile.uid]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const q = query(
        collection(db, 'psyche_reports'),
        where('userId', '==', profile.uid),
        orderBy('timestamp', 'desc'),
        limit(5)
      );
      const snapshot = await getDocs(q);
      setReports(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as PsycheReport)));

      const sleepQ = query(
        collection(db, 'sleep_logs'),
        where('userId', '==', profile.uid),
        orderBy('date', 'desc'),
        limit(7)
      );
      const sleepSnapshot = await getDocs(sleepQ);
      setSleepData(sleepSnapshot.docs.map(d => d.data() as SleepLog).reverse());

      const screenQ = query(
        collection(db, 'screen_time_logs'),
        where('userId', '==', profile.uid),
        orderBy('date', 'desc'),
        limit(7)
      );
      const screenSnapshot = await getDocs(screenQ);
      setScreenData(screenSnapshot.docs.map(d => d.data() as ScreenTimeLog).reverse());

    } catch (err) {
      handleFirestoreError(err, OperationType.GET, 'dashboard_data');
    }
    setLoading(false);
  };

  const handleRunAnalysis = async () => {
    setAnalyzing(true);
    try {
      const commQ = query(collection(db, 'communication_samples'), where('userId', '==', profile.uid), limit(5));
      const commSnap = await getDocs(commQ);
      const commSamples = commSnap.docs.map(d => d.data() as CommunicationSample);

      const result = await analyzePsyche(sleepData, screenData, commSamples);
      
      const newReport: PsycheReport = {
        userId: profile.uid,
        summary: result.summary || 'Analysis incomplete',
        sleepInsight: result.sleepInsight || '',
        screenTimeInsight: result.screenTimeInsight || '',
        commInsight: result.commInsight || '',
        advice: result.advice || '',
        moodScore: result.moodScore || 50,
        timestamp: Timestamp.now(),
      };

      const psycheReportsPath = 'psyche_reports';
      try {
        await addDoc(collection(db, psycheReportsPath), newReport);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, psycheReportsPath);
      }
      await fetchData();
    } catch (err) {
      console.error(err);
    }
    setAnalyzing(false);
  };

  const handleDownloadData = () => {
    const data = {
      profile: { email: profile.email, displayName: profile.displayName },
      sleep: sleepData,
      screen: screenData,
      reports: reports
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inside_me_export_${format(new Date(), 'yyyy-MM-dd')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div className="flex justify-center p-12"><Zap className="animate-spin text-natural-moss" /></div>;

  const latestReport = reports[0];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-natural-stone pb-8">
        <div>
          <h1 className="text-4xl font-serif italic text-natural-ink">Psyche <span className="font-bold underline decoration-natural-sand decoration-4 underline-offset-4">Insights</span></h1>
          <p className="text-natural-clay mt-1 uppercase text-[10px] tracking-widest font-mono font-bold">Node: {profile.displayName || 'Anonymous Subject'}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleDownloadData}
            className="px-4 py-2 bg-natural-stone text-natural-ink text-xs font-bold uppercase tracking-widest rounded-full hover:bg-natural-stone/80 transition-all flex items-center shadow-sm"
          >
            <Download className="w-3 h-3 mr-2" /> Export Data
          </button>
          {!isExpired && (
            <button
              onClick={handleRunAnalysis}
              disabled={analyzing}
              className="px-6 py-2 bg-natural-moss text-white text-xs font-bold uppercase tracking-widest rounded-full hover:bg-natural-ink transition-colors flex items-center justify-center disabled:opacity-50 shadow-md"
            >
              {analyzing ? <Zap className="w-3 h-3 mr-2 animate-spin" /> : <TrendingUp className="w-3 h-3 mr-2" />}
              Generate Profile
            </button>
          )}
        </div>
      </header>

      <div className="bg-natural-moss/5 border border-natural-stone/50 p-4 rounded-2xl flex items-start gap-4">
        <ShieldAlert className="w-5 h-5 text-natural-sand shrink-0 mt-0.5" />
        <div className="text-[10px] text-natural-clay uppercase tracking-wider leading-relaxed font-semibold">
          AI generated summary. Neural models can produce synthetic inaccuracies. 
          Please verify psychological insights with qualified biological professionals.
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Sleep Chart */}
          <div className="bg-white border border-natural-stone rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center text-natural-leaf">
                <Moon className="w-5 h-5 mr-2" />
                <span className="font-serif italic font-bold text-sm">Sleep Stability</span>
              </div>
            </div>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sleepData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                  <XAxis dataKey="date" stroke="#aaa" fontSize={10} tickFormatter={(v) => format(new Date(v), 'dd')} />
                  <YAxis stroke="#aaa" fontSize={10} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #ddd', borderRadius: '12px' }}
                    itemStyle={{ color: '#5A5A40' }}
                  />
                  <Line type="monotone" dataKey="durationHours" stroke="#5A5A40" strokeWidth={3} dot={{ r: 4, fill: '#5A5A40' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Screen Time Chart */}
          <div className="bg-white border border-natural-stone rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center text-natural-sand">
                <Monitor className="w-5 h-5 mr-2" />
                <span className="font-serif italic font-bold text-sm">Digital Fatigue</span>
              </div>
            </div>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={screenData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                  <XAxis dataKey="date" stroke="#aaa" fontSize={10} tickFormatter={(v) => format(new Date(v), 'dd')} />
                  <YAxis stroke="#aaa" fontSize={10} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #ddd', borderRadius: '12px' }}
                  />
                  <Bar dataKey="totalMinutes" fill="#D4A373" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Latest Report Sidebar */}
        <div className="bg-white border border-natural-stone rounded-3xl p-6 flex flex-col h-full shadow-sm">
          <div className="flex items-center text-natural-moss mb-6">
            <Brain className="w-5 h-5 mr-2" />
            <span className="font-serif italic font-bold text-sm">Neural Synthesis</span>
          </div>
          
          {latestReport ? (
            <div className="space-y-6 flex-grow">
              <div>
                <h3 className="text-[10px] font-bold text-natural-clay uppercase tracking-widest mb-2">Psychological Map</h3>
                <p className="text-sm leading-relaxed font-serif italic text-natural-ink">{latestReport.summary}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-natural-base p-3 rounded-2xl border border-natural-stone">
                  <span className="block text-[8px] uppercase font-bold text-natural-clay mb-1">Mood Index</span>
                  <span className="text-2xl font-serif text-natural-ink">{latestReport.moodScore}%</span>
                </div>
                <div className="bg-natural-base p-3 rounded-2xl border border-natural-stone">
                  <span className="block text-[8px] uppercase font-bold text-natural-clay mb-1">Measured</span>
                  <span className="text-xs font-mono font-bold text-natural-moss">{format(latestReport.timestamp.toDate(), 'MM/dd')}</span>
                </div>
              </div>

              <div>
                <div className="w-full py-3 bg-natural-moss text-white rounded-2xl text-center text-[10px] uppercase font-bold tracking-[0.2em] shadow-lg shadow-natural-moss/20 cursor-default">
                  Profile v1.0 Validated
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-grow flex flex-col items-center justify-center text-center space-y-4 opacity-30">
              <AlertCircle className="w-12 h-12" />
              <p className="text-xs font-bold uppercase tracking-widest">Awaiting Neural Data</p>
            </div>
          )}
        </div>
      </div>

      {latestReport && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-3xl border border-natural-stone shadow-sm">
              <h4 className="text-[10px] font-bold text-natural-moss uppercase tracking-widest mb-3 flex items-center">
                <Moon className="w-3 h-3 mr-2" /> Circadian Logic
              </h4>
              <p className="text-sm text-natural-ink/80 leading-relaxed font-sans">{latestReport.sleepInsight}</p>
            </div>
            <div className="bg-white p-6 rounded-3xl border border-natural-stone shadow-sm">
              <h4 className="text-[10px] font-bold text-natural-sand uppercase tracking-widest mb-3 flex items-center">
                <Monitor className="w-3 h-3 mr-2" /> Digital Load
              </h4>
              <p className="text-sm text-natural-ink/80 leading-relaxed font-sans">{latestReport.screenTimeInsight}</p>
            </div>
            <div className="bg-white p-6 rounded-3xl border border-natural-stone shadow-sm">
              <h4 className="text-[10px] font-bold text-natural-leaf uppercase tracking-widest mb-3 flex items-center">
                <MessageSquare className="w-3 h-3 mr-2" /> Linguistic Pattern
              </h4>
              <p className="text-sm text-natural-ink/80 leading-relaxed font-sans">{latestReport.commInsight}</p>
            </div>
        </div>
      )}
    </div>
  );
}
