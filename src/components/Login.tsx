import React from 'react';
import { motion } from 'motion/react';
import { Sparkles, Brain, Lock } from 'lucide-react';

interface LoginProps {
  onLogin: () => void;
}

export default function Login({ onLogin }: LoginProps) {
  return (
    <div className="min-h-screen bg-natural-base flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Atmosphere */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[20%] -left-[10%] w-[60%] h-[60%] bg-natural-moss/5 rounded-full blur-[120px]" />
        <div className="absolute top-[40%] -right-[10%] w-[50%] h-[50%] bg-natural-sand/5 rounded-full blur-[100px]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center p-3 mb-6 rounded-full bg-white border border-natural-stone shadow-sm">
            <Brain className="w-10 h-10 text-natural-moss" />
          </div>
          <h1 className="text-4xl font-serif text-natural-ink italic font-bold tracking-tight mb-2">
            Inside<span className="text-natural-sand not-italic">Me</span>
          </h1>
          <p className="text-natural-clay text-sm leading-relaxed max-w-xs mx-auto">
            A quiet exploration of your digital and psychological landscape.
          </p>
        </div>

        <div className="bg-white border border-natural-stone rounded-3xl p-8 shadow-sm">
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center text-xs font-mono text-natural-moss uppercase tracking-widest mb-4 font-bold">
                <Sparkles className="w-3 h-3 mr-2" />
                Neural Evaluation
              </div>
              <p className="text-natural-ink/70 text-sm leading-relaxed">
                Connect your account to begin a 48-hour analytical window. High-fidelity psychometric extraction active.
              </p>
            </div>

            <button
              onClick={onLogin}
              className="w-full group relative overflow-hidden bg-natural-moss text-white py-4 rounded-2xl font-bold flex items-center justify-center transition-all hover:bg-natural-ink active:scale-[0.98] shadow-md"
            >
              <span className="relative z-10 flex items-center tracking-widest uppercase text-xs">
                Enter Neural Interface <Lock className="w-3 h-3 ml-2 opacity-50" />
              </span>
            </button>

            <p className="text-[10px] text-natural-clay text-center uppercase tracking-widest font-mono">
              Secure Stanbic Node Connected
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
