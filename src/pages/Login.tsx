import React from 'react';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { motion } from 'motion/react';
import { LogIn, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Login = () => {
  const navigate = useNavigate();

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Check if user exists, if not create profile
      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        await setDoc(userRef, {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          createdAt: Date.now()
        });
      }
      navigate('/');
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Decorative Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[var(--accent)]/10 rounded-full blur-[120px] animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[var(--accent)]/5 rounded-full blur-[120px] animate-pulse delay-700" />

      <motion.div 
        initial={{ opacity: 0, y: 40, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="max-w-md w-full bg-[var(--card)] p-10 rounded-[3rem] border border-[var(--border)] shadow-2xl relative z-10 text-center space-y-8"
      >
        <div className="space-y-4">
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: "spring", damping: 12 }}
            className="w-20 h-20 bg-[var(--accent)] mx-auto rounded-[2rem] flex items-center justify-center text-[var(--accent-fg)] shadow-[0_0_40px_rgba(139,92,246,0.3)]"
          >
            <Sparkles size={40} />
          </motion.div>
          <div className="space-y-2">
            <h1 className="text-4xl font-black tracking-tighter">Aura Productivity</h1>
            <p className="text-[var(--muted-fg)] font-medium">Design your legacy, one intent at a time.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 py-4">
          <Feature icon={<Zap size={18} />} text="Architect your daily flow" />
          <Feature icon={<ShieldCheck size={18} />} text="Secure thought encryption" />
        </div>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleLogin}
          className="w-full bg-[var(--fg)] text-[var(--bg)] py-4 rounded-2xl font-bold text-lg flex items-center justify-center gap-3 shadow-xl hover:opacity-90 transition-opacity"
        >
          <LogIn size={24} />
          Sign in with Google
        </motion.button>

        <p className="text-xs text-[var(--muted-fg)] pt-4 uppercase tracking-[0.2em] font-bold opacity-60">
          No credit card required • Free forever
        </p>
      </motion.div>
    </div>
  );
};

const Feature = ({ icon, text }: { icon: React.ReactNode; text: string }) => (
  <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[var(--muted)]/50 border border-[var(--border)] text-sm font-semibold">
    <div className="text-[var(--accent)]">{icon}</div>
    <span>{text}</span>
  </div>
);

export default Login;
