import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, limit, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile } from '../types';
import { motion } from 'motion/react';
import { Users, CreditCard, RefreshCw, TrendingUp, Download, ShieldCheck, Activity, Search, Zap } from 'lucide-react';
import { format } from 'date-fns';

export default function AdminDashboard() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [reportsCount, setReportsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    setLoading(true);
    const usersPath = 'users';
    try {
      const usersQ = query(collection(db, usersPath), orderBy('createdAt', 'desc'), limit(50));
      const usersSnap = await getDocs(usersQ);
      setUsers(usersSnap.docs.map(d => ({ uid: d.id, ...d.data() } as UserProfile)));

      const reportsSnap = await getDocs(collection(db, 'psyche_reports'));
      setReportsCount(reportsSnap.size);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, usersPath);
    }
    setLoading(false);
  };

  const toggleSubscription = async (userId: string, current: boolean) => {
    const path = `users/${userId}`;
    try {
      await updateDoc(doc(db, 'users', userId), {
        isSubscribed: !current
      });
      fetchAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleExportAdminData = () => {
    const data = {
      timestamp: new Date().toISOString(),
      userCount: users.length,
      reportsGenerated: reportsCount,
      users: users
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inside_me_admin_export_${format(new Date(), 'yyyy-MM-dd')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredUsers = users.filter(u => 
    u.email?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.displayName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="flex justify-center p-12"><RefreshCw className="animate-spin text-natural-moss" /></div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-natural-stone pb-8">
        <div>
          <h1 className="text-4xl font-serif italic text-natural-ink">Admin <span className="font-bold underline decoration-natural-moss decoration-4 underline-offset-4">Registry</span></h1>
          <p className="text-natural-clay mt-1 uppercase text-[10px] tracking-widest font-mono font-bold italic">Centralized Neural Management</p>
        </div>
        <div className="flex gap-2">
            <button 
                onClick={handleExportAdminData}
                className="px-4 py-2 bg-natural-stone text-natural-ink text-xs font-bold uppercase tracking-widest rounded-full hover:bg-natural-stone/80 flex items-center shadow-sm"
            >
                <Download className="w-3 h-3 mr-2" /> Global Export
            </button>
            <button 
                onClick={fetchAdminData}
                className="px-4 py-2 bg-natural-moss text-white text-xs font-bold uppercase tracking-widest rounded-full hover:bg-natural-ink flex items-center shadow-md"
            >
                <RefreshCw className="w-3 h-3 mr-2" /> Sync Nodes
            </button>
        </div>
      </header>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Nodes', value: users.length, icon: Users, color: 'text-natural-moss' },
          { label: 'Revenue (Estim.)', value: `$${users.filter(u => u.isSubscribed).length * 5}`, icon: CreditCard, color: 'text-natural-leaf' },
          { label: 'Reports Output', value: reportsCount, icon: Activity, color: 'text-natural-sand' },
          { label: 'System Health', value: 'Nominal', icon: ShieldCheck, color: 'text-natural-clay' }
        ].map((stat, i) => (
          <div key={i} className="bg-white border border-natural-stone rounded-3xl p-6 shadow-sm">
            <stat.icon className={`w-5 h-5 mb-4 ${stat.color}`} />
            <p className="text-[10px] text-natural-clay uppercase font-bold tracking-widest mb-1">{stat.label}</p>
            <p className="text-2xl font-serif italic font-bold text-natural-ink">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* User Management */}
      <div className="bg-white border border-natural-stone rounded-3xl overflow-hidden shadow-sm">
        <div className="p-6 border-b border-natural-stone flex items-center justify-between bg-natural-base/50">
          <h3 className="font-serif italic font-bold text-natural-ink">Active Subjects</h3>
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-natural-clay" />
            <input 
              type="text"
              placeholder="Search Subject ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-natural-stone rounded-full py-2 pl-10 pr-4 text-xs focus:border-natural-moss outline-none shadow-inner"
            />
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-natural-base border-b border-natural-stone text-[10px] uppercase font-bold tracking-widest text-natural-clay font-mono italic">
              <tr>
                <th className="px-6 py-4">Node Identity</th>
                <th className="px-6 py-4">Registry Date</th>
                <th className="px-6 py-4">Stanbic Status</th>
                <th className="px-6 py-4 text-right">Administrative Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-natural-stone">
              {filteredUsers.map((user) => {
                const trialEndDate = user.trialStartDate.toMillis() + (2 * 24 * 60 * 60 * 1000);
                const isExpired = Date.now() > trialEndDate;
                return (
                  <tr key={user.uid} className="hover:bg-natural-base/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="w-8 h-8 rounded-full bg-natural-stone flex items-center justify-center mr-3 text-[10px] font-bold text-natural-ink border border-natural-stone">
                          {user.displayName?.[0] || 'U'}
                        </div>
                        <div>
                          <div className="font-bold text-natural-ink">{user.displayName || 'Unknown Subject'}</div>
                          <div className="text-[10px] text-natural-clay font-mono">{user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-[10px] text-natural-clay uppercase font-bold mb-1">
                        {user.createdAt ? format(user.createdAt.toDate(), 'yyyy.MM.dd') : 'Legacy Node'}
                      </div>
                      <div className={`text-[8px] font-bold uppercase ${isExpired ? 'text-red-500' : 'text-natural-leaf'}`}>
                        {isExpired ? 'Trial Expired' : 'Active Trial'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-[8px] uppercase font-bold tracking-widest ${user.isSubscribed ? 'bg-natural-leaf/10 text-natural-leaf border border-natural-leaf/20' : 'bg-natural-sand/10 text-natural-sand border border-natural-sand/20'}`}>
                        {user.isSubscribed ? 'Authenticated' : 'Pending Contrib.'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => toggleSubscription(user.uid, user.isSubscribed)}
                        className={`px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all ${user.isSubscribed ? 'bg-red-50 text-red-600 border border-red-100 hover:bg-red-100' : 'bg-natural-moss text-white hover:bg-natural-ink'}`}
                      >
                        {user.isSubscribed ? 'Revoke Protocol' : 'Authorize Node'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredUsers.length === 0 && (
            <div className="p-12 text-center text-natural-clay">
              <Zap className="w-8 h-8 mx-auto mb-4 opacity-20" />
              <p className="text-[10px] uppercase font-bold tracking-widest">No active nodes detected</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
