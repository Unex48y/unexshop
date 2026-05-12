import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthProvider';
import { HIDDEN_ADMIN_PATH, ADMIN_ACCESS_CODE } from '../constants';
import { Lock, LogIn, ShieldAlert } from 'lucide-react';
import { motion } from 'motion/react';

export function AdminLogin() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isVerified, setIsVerified] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const { user, login, isAdmin, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const hasCode = localStorage.getItem('admin_access');
    if (hasCode === ADMIN_ACCESS_CODE) {
      setIsVerified(true);
    }
  }, []);

  useEffect(() => {
    if (loading) return;
    
    // If they have the access code in session and are an admin, auto-redirect to dashboard
    if (isVerified && isAdmin) {
      navigate(`${HIDDEN_ADMIN_PATH}/dashboard`);
    }
  }, [isAdmin, navigate, loading, isVerified]);

  const handleCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    if (cleanCode === ADMIN_ACCESS_CODE.toUpperCase()) {
      localStorage.setItem('admin_access', ADMIN_ACCESS_CODE);
      setIsVerified(true);
      setError('');
    } else {
      setError('Incorrect access code. Please check your credentials.');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-40">
        <div className="bg-black text-white p-8 animate-pulse font-black uppercase tracking-[0.5em] text-xs">
          Verifying Identity...
        </div>
      </div>
    );
  }
  return (
    <div className="max-w-md mx-auto py-24 space-y-12">
      <div className="text-center space-y-4">
        <div className="bg-black w-20 h-20 flex items-center justify-center mx-auto border-2 border-black">
          <Lock className="text-white w-10 h-10" />
        </div>
        <h1 className="text-5xl font-black tracking-tighter uppercase">ADMIN GATEWAY</h1>
        <p className="text-neutral-500 font-medium uppercase text-xs tracking-widest leading-loose">Personnel Autorisé Uniquement</p>
      </div>

      <div className="bg-white p-12 border-2 border-black shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] space-y-10">
        {!isVerified ? (
          <form onSubmit={handleCodeSubmit} className="space-y-8">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Access Code</label>
              <div className="relative">
                <input 
                  required
                  type={showCode ? "text" : "password"} 
                  placeholder="••••••••" 
                  className="w-full bg-neutral-50 border-b-2 border-black p-4 font-black tracking-[0.5em] placeholder:text-neutral-200 outline-none focus:bg-white transition-all"
                  value={code}
                  onChange={e => setCode(e.target.value)}
                />
                <button 
                  type="button"
                  onClick={() => setShowCode(!showCode)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-2 hover:bg-neutral-100 transition-colors"
                >
                  <Lock className={`w-4 h-4 ${showCode ? 'text-black' : 'text-neutral-300'}`} />
                </button>
              </div>
              {error && <p className="text-red-600 text-xs font-black uppercase tracking-widest mt-4 ml-1">{error}</p>}
            </div>
            <button 
              type="submit" 
              className="btn-brutal w-full text-xl"
            >
              Verify Code
            </button>
          </form>
        ) : (
          <div className="space-y-8">
            <div className="bg-neutral-100 p-6 border border-black flex items-center gap-4">
              <ShieldAlert className="w-6 h-6 shrink-0" />
              <p className="text-xs font-black uppercase tracking-widest leading-relaxed">Code verified. Please continue with Google sign-in.</p>
            </div>
            
            <button 
              onClick={login}
              className="w-full bg-white border-2 border-black py-5 font-black uppercase tracking-tighter flex items-center justify-center gap-3 hover:bg-neutral-50 transition-all hover:translate-x-1 hover:translate-y-1 hover:shadow-none shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
            >
              <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
              Sign in with Google
            </button>
            
            {user && !isAdmin && (
              <div className="bg-red-50 text-red-700 p-6 border border-red-200 text-center text-xs font-black uppercase tracking-widest leading-relaxed">
                Access Denied for <span className="underline">{user.email}</span>. Not an admin account.
              </div>
            )}
          </div>
        )}
      </div>

      <p className="text-center text-neutral-400 text-[10px] px-10 leading-loose uppercase tracking-[0.3em] font-black italic">
        Caution: Unauthorized access attempts are monitored and logged directly to the secure mainframe.
      </p>
    </div>
  );
}
