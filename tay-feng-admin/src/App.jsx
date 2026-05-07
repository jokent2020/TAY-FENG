import React, { useState, useEffect } from 'react';
import { signInWithPopup, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { auth, googleProvider } from './firebase.js';
import AdminDashboard from './AdminDashboard.jsx';
import { LogIn, ShieldX, Loader2 } from 'lucide-react';

const ADMIN_EMAILS = ['jokent2020@gmail.com', 'joe88412@gmail.com'];

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleLogin = async () => {
    setError('');
    try { await signInWithPopup(auth, googleProvider); }
    catch (e) { 
      console.error('Login failed:', e); 
      setError('Google 登入遭拒，請確認網域授權或改用 Email 登入。');
    }
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      console.error(err);
      setError('登入失敗：帳號或密碼錯誤，請確認您已在 Firebase 建立帳號。');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  if (loading) return (
    <div className="min-h-screen bg-[#111] flex items-center justify-center">
      <Loader2 size={32} className="animate-spin text-amber-400" />
    </div>
  );

  if (!user) return (
    <div className="min-h-screen bg-[#111] flex items-center justify-center">
      <div className="w-full max-w-sm px-6">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-serif text-white mb-2 tracking-widest">太豐 T/S</h1>
          <p className="text-neutral-500 text-xs tracking-widest">ADMIN CONSOLE</p>
        </div>

        <form onSubmit={handleEmailLogin} className="space-y-4 mb-6">
          <div>
            <input type="email" placeholder="管理員 Email" value={email} onChange={e => setEmail(e.target.value)} required
              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500/50" />
          </div>
          <div>
            <input type="password" placeholder="登入密碼" value={password} onChange={e => setPassword(e.target.value)} required
              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500/50" />
          </div>
          {error && <p className="text-red-400 text-[11px] text-center">{error}</p>}
          <button type="submit" className="w-full px-8 py-3 bg-amber-500 text-black font-medium rounded-lg hover:bg-amber-400 transition text-sm tracking-wide">
            使用 Email 登入
          </button>
        </form>

        <div className="flex items-center gap-4 mb-6">
          <div className="flex-1 h-px bg-neutral-800"></div>
          <span className="text-[10px] text-neutral-600 uppercase tracking-widest">OR</span>
          <div className="flex-1 h-px bg-neutral-800"></div>
        </div>

        <button onClick={handleLogin} type="button"
          className="flex items-center justify-center w-full px-8 py-3 bg-neutral-800 text-white rounded-lg hover:bg-neutral-700 transition text-sm tracking-wide border border-neutral-700">
          <LogIn size={16} className="mr-2" /> 嘗試 Google 帳號登入
        </button>
      </div>
    </div>
  );

  const isAdmin = ADMIN_EMAILS.includes(user.email);
  if (!isAdmin) return (
    <div className="min-h-screen bg-[#111] flex items-center justify-center">
      <div className="text-center">
        <ShieldX size={48} className="mx-auto text-red-500 mb-4" />
        <h2 className="text-xl text-white mb-2">無管理員權限</h2>
        <p className="text-neutral-500 text-sm mb-6">{user.email} 不在管理員白名單內</p>
        <button onClick={handleLogout}
          className="px-6 py-2 border border-neutral-700 text-neutral-400 rounded hover:text-white transition text-sm">
          登出
        </button>
      </div>
    </div>
  );

  return <AdminDashboard user={user} onLogout={handleLogout} />;
}
