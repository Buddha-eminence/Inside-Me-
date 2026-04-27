import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, Timestamp } from 'firebase/firestore';
import { auth, db, signIn, logOut, handleFirestoreError, OperationType } from './lib/firebase';
import { UserProfile } from './types';
import Navigation from './components/Navigation';
import UserDashboard from './components/UserDashboard';
import AdminDashboard from './components/AdminDashboard';
import Login from './components/Login';
import EmotionalAid from './components/EmotionalAid';
import LogData from './components/LogData';
import { Loader2 } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'logs' | 'support' | 'admin'>('dashboard');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      if (firebaseUser) {
        setUser(firebaseUser);
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userDoc.exists()) {
            setProfile(userDoc.data() as UserProfile);
          }
        } catch (error) {
          try {
            handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
          } catch (e) {
            console.error("Firestore error handled:", e);
          }
        } finally {
          setLoading(false);
        }
      } else {
        setUser(null);
        setProfile(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      const userProfile = await signIn();
      setProfile(userProfile);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const handleLogout = async () => {
    await logOut();
    setActiveTab('dashboard');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-natural-base text-natural-ink">
        <Loader2 className="w-8 h-8 animate-spin text-natural-moss" />
      </div>
    );
  }

  if (!user || !profile) {
    return <Login onLogin={handleLogin} />;
  }

  // Check trial status
  const trialDurationMs = 2 * 24 * 60 * 60 * 1000;
  const trialEndDate = profile.trialStartDate.toMillis() + trialDurationMs;
  const isExpired = Date.now() > trialEndDate && !profile.isSubscribed;

  return (
    <div className="min-h-screen bg-natural-base text-natural-ink selection:bg-natural-sand/30">
      <Navigation 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        isAdmin={profile.role === 'admin'} 
        onLogout={handleLogout}
        isExpired={isExpired}
      />
      
      <main className="container mx-auto px-4 py-8 pb-32">
        {activeTab === 'dashboard' && <UserDashboard profile={profile} isExpired={isExpired} />}
        {activeTab === 'logs' && <LogData profile={profile} isExpired={isExpired} />}
        {activeTab === 'support' && <EmotionalAid profile={profile} isExpired={isExpired} />}
        {activeTab === 'admin' && profile.role === 'admin' && <AdminDashboard />}
      </main>

      {isExpired && profile.role !== 'admin' && (
        <div className="fixed bottom-0 left-0 right-0 bg-natural-ink text-white p-6 text-center border-t border-natural-sand/20 z-50">
          <div className="max-w-2xl mx-auto space-y-2">
            <p className="text-sm font-serif italic tracking-wide">
              Neural Registry Locked: Your 48-hour analytical window at <span className="font-bold underline text-natural-sand">Inside Me</span> has closed.
            </p>
            <p className="text-[10px] uppercase tracking-[0.2em] opacity-60">
              Contribute $5 to Stanbic Account Node to re-authorize extraction.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
