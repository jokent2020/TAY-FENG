import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc, addDoc, collection } from 'firebase/firestore';
import { db } from '../firebase.js';
import { Layout, Save, Loader2, Type, AlignLeft, Info } from 'lucide-react';

export default function FooterSettingsTab({ user }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    title: '太豐 T/S',
    slogan: '技術賦能 ‧ 美學優先 ‧ 實踐導向',
    copyright: '© 2026 TAY-FENG TRAVEL & STRATEGY. ALL RIGHTS RESERVED.'
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const docSnap = await getDoc(doc(db, 'settings', 'footer'));
        if (docSnap.exists()) {
          setSettings(docSnap.data());
        }
      } catch (e) { console.error(e); }
      setLoading(false);
    };
    fetchSettings();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'footer'), settings);
      
      // Log activity
      await addDoc(collection(db, 'activity_logs'), {
        userEmail: user?.email || '未知使用者',
        userId: user?.uid || '',
        action: '更新底部資訊',
        details: `標題: ${settings.title}`,
        tab: '底部資訊',
        createdAt: Date.now()
      });

      alert('底部資訊已更新！');
    } catch (e) {
      console.error(e);
      alert('儲存失敗');
    }
    setSaving(false);
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-amber-400" /></div>;

  return (
    <div className="animate-in fade-in duration-500 max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-serif text-white mb-2 tracking-widest text-left">底部資訊管理</h2>
          <p className="text-neutral-500 text-xs tracking-widest text-left uppercase">配置網頁底部 (Footer) 的品牌名稱、標語與版權資訊</p>
        </div>
        <button 
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-6 py-3 bg-amber-500 text-black rounded-xl text-sm font-bold hover:bg-amber-400 transition shadow-lg shadow-amber-500/20"
        >
          {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
          儲存變更
        </button>
      </div>

      <div className="space-y-6">
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <Layout className="text-amber-500" size={20} />
            <h3 className="text-lg text-white font-serif tracking-widest">內容配置</h3>
          </div>
          
          <div className="space-y-6 text-left">
            <div>
              <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">品牌名稱 (Footer Title)</label>
              <div className="relative">
                <Type className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-600" size={16} />
                <input 
                  value={settings.title} 
                  onChange={e => setSettings({...settings, title: e.target.value})}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-4 pl-12 pr-4 text-sm text-white focus:border-amber-500 outline-none transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">品牌標語 (Slogan)</label>
              <div className="relative">
                <AlignLeft className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-600" size={16} />
                <input 
                  value={settings.slogan} 
                  onChange={e => setSettings({...settings, slogan: e.target.value})}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-4 pl-12 pr-4 text-sm text-white focus:border-amber-500 outline-none transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">版權聲明 (Copyright)</label>
              <div className="relative">
                <Info className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-600" size={16} />
                <input 
                  value={settings.copyright} 
                  onChange={e => setSettings({...settings, copyright: e.target.value})}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-4 pl-12 pr-4 text-sm text-white focus:border-amber-500 outline-none transition"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Preview */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8">
          <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-6 text-center italic">底部預覽 (Footer Preview)</label>
          <div className="bg-stone-900 text-stone-400 py-12 text-center text-xs tracking-widest rounded-xl border border-neutral-800">
            <div className="max-w-7xl mx-auto px-6 flex flex-col items-center">
              <div className="text-xl font-serif text-[#FDFBF7] mb-6">{settings.title}</div>
              <p className="mb-4">{settings.slogan}</p>
              <p className="text-stone-600">{settings.copyright}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
