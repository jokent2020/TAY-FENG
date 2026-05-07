import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase.js';
import { Layout, Save, Loader2, Link2, Type, AlignLeft, Upload, Image, ShieldCheck, Plus, Trash2 } from 'lucide-react';

export default function HomeSettingsTab() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [settings, setSettings] = useState({
    heroTitle: '太豐集團',
    heroSubtitle: '卓越旅程的終極定義',
    brandLogo: '',
    sections: [
      { id: 'b2b', title: '集團介紹', subtitle: 'Corporate Fleet', link: 'b2b', modules: [] },
      { id: 'tours', title: '國外旅遊', subtitle: 'Global Tours', link: 'tours', modules: [] },
      { id: 'mainland', title: '國內旅遊', subtitle: 'Mainland Luxury', link: 'mainland', modules: [] },
      { id: 'dprk', title: '朝鮮情報', subtitle: 'DPRK Intelligence', link: 'dprk', modules: [] }
    ],
    specTitle: '探索行程規格',
    specSubtitle: 'EXPLORE SPECIFICATIONS',
    specLink: 'tours',
    specButtonStyle: 'semi',
    specButtonScale: 100,
    specButtonPadX: 32,
    specButtonPadY: 16,
    heroTitleScale: 100,
    heroTitleMargin: 24,
    heroSubtitleScale: 100,
    heroSubtitleMargin: 40
  });

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.type !== 'image/png') {
      alert('僅接受 PNG 格式的圖片');
      return;
    }
    const img = new window.Image();
    img.onload = async () => {
      if (Math.abs(img.width - img.height) > 2) {
        alert('Logo 圖片比例須為 1:1 (正方形)');
        return;
      }
      setUploading(true);
      try {
        const storageRef = ref(storage, `brand/logo_${Date.now()}.png`);
        await uploadBytes(storageRef, file);
        const url = await getDownloadURL(storageRef);
        setSettings(prev => ({ ...prev, brandLogo: url }));
      } catch (err) {
        console.error(err);
        alert('上傳失敗');
      }
      setUploading(false);
    };
    img.src = URL.createObjectURL(file);
  };

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const docSnap = await getDoc(doc(db, 'settings', 'homepage'));
        if (docSnap.exists()) {
          const data = docSnap.data();
          setSettings(prev => ({ 
            ...prev, 
            ...data,
            specButtonStyle: data.specButtonStyle || 'semi',
            specButtonScale: data.specButtonScale ?? 100,
            specButtonPadX: data.specButtonPadX ?? 32,
            specButtonPadY: data.specButtonPadY ?? 16,
            heroTitleScale: data.heroTitleScale ?? 100,
            heroTitleMargin: data.heroTitleMargin ?? 24,
            heroSubtitleScale: data.heroSubtitleScale ?? 100,
            heroSubtitleMargin: data.heroSubtitleMargin ?? 40
          }));
        }
      } catch (e) { console.error(e); }
      setLoading(false);
    };
    fetchSettings();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'homepage'), settings);
      alert('首頁設定已更新！');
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
          <h2 className="text-2xl font-serif text-white mb-2 tracking-widest text-left">首頁管理</h2>
          <p className="text-neutral-500 text-xs tracking-widest text-left uppercase">配置門戶首頁的核心視覺與導航模組</p>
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
        {/* Hero Section */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <Layout className="text-amber-500" size={20} />
            <h3 className="text-lg text-white font-serif tracking-widest">主視覺區塊 (Hero Section)</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
            <div>
              <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">大標題</label>
              <div className="relative">
                <Type className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-600" size={16} />
                <input 
                  value={settings.heroTitle} 
                  onChange={e => setSettings({...settings, heroTitle: e.target.value})}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-4 pl-12 pr-4 text-sm text-white focus:border-amber-500 outline-none transition"
                />
              </div>
            </div>
            <div>
              <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">副標題</label>
              <div className="relative">
                <AlignLeft className="absolute left-4 top-4 text-neutral-600" size={16} />
                <textarea 
                  value={settings.heroSubtitle} 
                  onChange={e => setSettings({...settings, heroSubtitle: e.target.value})}
                  rows={2}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-3 pl-12 pr-4 text-sm text-white focus:border-amber-500 outline-none transition resize-none whitespace-pre-wrap"
                />
              </div>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t border-neutral-800 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
              <div className="space-y-6">
                <h4 className="text-xs text-amber-500 font-bold tracking-[0.2em] uppercase">大標題樣式控制</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">字體大小 ({settings.heroTitleScale || 100}%)</label>
                    <input type="range" min="50" max="200" step="5" value={settings.heroTitleScale || 100} onChange={e => setSettings({...settings, heroTitleScale: parseInt(e.target.value)})} className="w-full accent-amber-500" />
                  </div>
                  <div>
                    <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">下方間距 ({settings.heroTitleMargin || 24}px)</label>
                    <input type="range" min="0" max="100" step="2" value={settings.heroTitleMargin || 24} onChange={e => setSettings({...settings, heroTitleMargin: parseInt(e.target.value)})} className="w-full accent-amber-500" />
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <h4 className="text-xs text-amber-500 font-bold tracking-[0.2em] uppercase">副標題樣式控制</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">字體大小 ({settings.heroSubtitleScale || 100}%)</label>
                    <input type="range" min="50" max="200" step="5" value={settings.heroSubtitleScale || 100} onChange={e => setSettings({...settings, heroSubtitleScale: parseInt(e.target.value)})} className="w-full accent-amber-500" />
                  </div>
                  <div>
                    <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">下方間距 ({settings.heroSubtitleMargin || 40}px)</label>
                    <input type="range" min="0" max="150" step="2" value={settings.heroSubtitleMargin || 40} onChange={e => setSettings({...settings, heroSubtitleMargin: parseInt(e.target.value)})} className="w-full accent-amber-500" />
                  </div>
                </div>
              </div>
            </div>

            {/* Global Hero Preview */}
            <div className="mt-8 pt-8 border-t border-neutral-800">
              <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-6 text-center italic">首頁主視覺區塊完整預覽 (Full Hero Preview)</label>
              <div className="relative h-[400px] w-full rounded-2xl overflow-hidden bg-stone-900 border border-neutral-700 flex items-center justify-center">
                <div className="absolute inset-0 opacity-40">
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/80"></div>
                  <div 
                    style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80")' }}
                    className="w-full h-full bg-cover bg-center"
                  ></div>
                </div>
                
                <div className="relative z-10 text-center px-6 max-w-2xl">
                  <h1 
                    style={{ 
                      fontSize: `${(settings.heroTitleScale || 100) / 100 * 4}rem`,
                      marginBottom: `${settings.heroTitleMargin || 24}px`
                    }}
                    className="font-serif text-[#FDFBF7] tracking-wide leading-tight drop-shadow-lg"
                  >
                    {settings.heroTitle}
                  </h1>
                  <p 
                    style={{ 
                      fontSize: `${(settings.heroSubtitleScale || 100) / 100 * 1.125}rem`,
                      marginBottom: `${settings.heroSubtitleMargin || 40}px`
                    }}
                    className="text-stone-200 font-light tracking-widest whitespace-pre-wrap leading-relaxed"
                  >
                    {settings.heroSubtitle}
                  </p>
                  
                  <div style={{ transform: `scale(${(settings.specButtonScale ?? 100) / 100})`, transformOrigin: 'center' }}>
                    <button 
                      disabled
                      style={{
                        paddingLeft: `${settings.specButtonPadX ?? 32}px`,
                        paddingRight: `${settings.specButtonPadX ?? 32}px`,
                        paddingTop: `${settings.specButtonPadY ?? 16}px`,
                        paddingBottom: `${settings.specButtonPadY ?? 16}px`
                      }}
                      className={`flex flex-col items-center mx-auto border rounded-2xl transition-all duration-300
                        ${settings.specButtonStyle === 'solid' ? 'bg-[#FDFBF7] border-white text-stone-900' : 
                          settings.specButtonStyle === 'clear' ? 'bg-white/10 backdrop-blur-sm border-white/10 text-white' : 
                          'bg-white/30 backdrop-blur-md border-white/20 text-white'}`}
                    >
                      <span className="text-xl font-serif tracking-[0.3em] mb-1">{settings.specTitle}</span>
                      <span className={`text-[8px] tracking-[0.4em] uppercase font-light ${settings.specButtonStyle === 'solid' ? 'text-stone-400' : 'text-white/60'}`}>
                        {settings.specSubtitle}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Brand Logo Upload */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <Image className="text-amber-500" size={20} />
            <h3 className="text-lg text-white font-serif tracking-widest text-left">品牌 Logo (Brand Logo)</h3>
          </div>
          <div className="flex items-center gap-8 text-left">
            <div className="w-24 h-24 rounded-xl border-2 border-dashed border-neutral-700 flex items-center justify-center overflow-hidden bg-neutral-800 shrink-0">
              {settings.brandLogo ? (
                <img src={settings.brandLogo} alt="Logo" className="w-full h-full object-cover" />
              ) : (
                <Upload size={24} className="text-neutral-600" />
              )}
            </div>
            <div className="flex-1">
              <p className="text-neutral-500 text-xs mb-3 tracking-wide">上傳品牌 Logo，格式限制為 <span className="text-amber-500 font-bold">PNG</span>，比例限制為 <span className="text-amber-500 font-bold">1:1 (正方形)</span></p>
              <label className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-[10px] font-bold tracking-widest cursor-pointer transition-all ${uploading ? 'bg-neutral-700 text-neutral-400' : 'bg-neutral-800 border border-neutral-700 text-neutral-300 hover:border-amber-500 hover:text-amber-500'}`}>
                {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                {uploading ? '上傳中...' : '選擇 PNG 檔案'}
                <input type="file" accept=".png,image/png" onChange={handleLogoUpload} className="hidden" disabled={uploading} />
              </label>
              {settings.brandLogo && (
                <button onClick={() => setSettings(prev => ({...prev, brandLogo: ''}))} className="ml-4 text-[10px] text-red-400 hover:text-red-300 tracking-widest">
                  移除 Logo
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Hero Button Section */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <Link2 className="text-amber-500" size={20} />
            <h3 className="text-lg text-white font-serif tracking-widest text-left">主視覺核心按鈕 (Hero Button)</h3>
          </div>
          <div className="space-y-6 text-left">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">按鈕主標題 (如：探索行程規格)</label>
                <input 
                  value={settings.specTitle} 
                  onChange={e => setSettings({...settings, specTitle: e.target.value})}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl p-4 text-sm text-white focus:border-amber-500 outline-none transition"
                />
              </div>
              <div>
                <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">按鈕副標題 (如：EXPLORE SPECIFICATIONS)</label>
                <input 
                  value={settings.specSubtitle} 
                  onChange={e => setSettings({...settings, specSubtitle: e.target.value})}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl p-4 text-sm text-white focus:border-amber-500 outline-none transition"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">點擊跳轉目的分頁</label>
                <select 
                  value={settings.specLink}
                  onChange={e => setSettings({...settings, specLink: e.target.value})}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl p-4 text-sm text-amber-500 outline-none transition"
                >
                  <option value="home">跳轉至：首頁大廳 (頂部)</option>
                  <option value="b2b">跳轉至：科技園區</option>
                  <option value="tours">跳轉至：選擇行程</option>
                  <option value="mainland">跳轉至：奢華小團</option>
                  <option value="dprk">跳轉至：朝鮮情報</option>
                </select>
              </div>
              <div>
                <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">按鈕背景風格 (Background Style)</label>
                <div className="flex bg-neutral-800 p-1 rounded-xl border border-neutral-700">
                  {[
                    { id: 'solid', label: '優雅白底' },
                    { id: 'semi', label: '質感半透明' },
                    { id: 'clear', label: '極致透亮' }
                  ].map(style => (
                    <button
                      key={style.id}
                      onClick={() => setSettings({...settings, specButtonStyle: style.id})}
                      className={`flex-1 py-3 text-[10px] font-bold rounded-lg transition-all ${
                        settings.specButtonStyle === style.id 
                        ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20' 
                        : 'text-neutral-500 hover:text-neutral-300'
                      }`}
                    >
                      {style.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">
                  按鈕顯示大小 (目前：{settings.specButtonScale || 100}%)
                </label>
                <input 
                  type="range"
                  min="50" max="200" step="5"
                  value={settings.specButtonScale || 100} 
                  onChange={e => setSettings({...settings, specButtonScale: parseInt(e.target.value)})}
                  className="w-full accent-amber-500"
                />
              </div>
              <div>
                <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">
                  左右寬度 Padding X (目前：{settings.specButtonPadX ?? 32}px)
                </label>
                <input 
                  type="range"
                  min="16" max="120" step="4"
                  value={settings.specButtonPadX ?? 32} 
                  onChange={e => setSettings({...settings, specButtonPadX: parseInt(e.target.value)})}
                  className="w-full accent-amber-500"
                />
              </div>
              <div>
                <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">
                  上下高度 Padding Y (目前：{settings.specButtonPadY ?? 16}px)
                </label>
                <input 
                  type="range"
                  min="8" max="64" step="4"
                  value={settings.specButtonPadY ?? 16} 
                  onChange={e => setSettings({...settings, specButtonPadY: parseInt(e.target.value)})}
                  className="w-full accent-amber-500"
                />
              </div>
            </div>

            {/* Live Preview */}
            <div className="mt-8 pt-6 border-t border-neutral-800">
              <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-6 text-center">按鈕即時預覽 (Live Preview)</label>
              <div className="flex justify-center items-center py-16 px-4 bg-neutral-950 rounded-xl border border-neutral-800 relative overflow-hidden">
                <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(#444 1px, transparent 1px)', backgroundSize: '16px 16px' }}></div>
                
                <div style={{ transform: `scale(${(settings.specButtonScale ?? 100) / 100})`, transformOrigin: 'center' }} className="relative z-10 w-full flex justify-center">
                  <button 
                    disabled
                    style={{
                      paddingLeft: `${settings.specButtonPadX ?? 32}px`,
                      paddingRight: `${settings.specButtonPadX ?? 32}px`,
                      paddingTop: `${settings.specButtonPadY ?? 16}px`,
                      paddingBottom: `${settings.specButtonPadY ?? 16}px`
                    }}
                    className={`flex flex-col items-center mx-auto border rounded-2xl transition-all duration-300
                      ${settings.specButtonStyle === 'solid' ? 'bg-[#FDFBF7] border-white text-stone-900' : 
                        settings.specButtonStyle === 'clear' ? 'bg-white/10 backdrop-blur-sm border-white/10 text-white' : 
                        'bg-white/30 backdrop-blur-md border-white/20 text-white'}`}
                  >
                    <span className="text-xl md:text-2xl font-serif tracking-[0.3em] mb-2">{settings.specTitle}</span>
                    <span className={`text-[8px] tracking-[0.4em] uppercase font-light whitespace-pre-wrap text-center ${settings.specButtonStyle === 'solid' ? 'text-stone-400' : 'text-white/60'}`}>
                      {settings.specSubtitle}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Four Blocks */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-2 h-2 rounded-full bg-amber-500"></div>
            <h3 className="text-lg text-white font-serif tracking-widest text-left">首頁四大板塊</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
            {settings.sections.map((sec, idx) => (
              <div key={sec.id} className="p-6 bg-neutral-800 border border-neutral-700 rounded-xl space-y-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] text-amber-500 font-bold tracking-widest uppercase">板塊 {idx + 1}</span>
                  <span className="text-[10px] text-neutral-600 uppercase">ID: {sec.id}</span>
                </div>
                <div className="space-y-3">
                  <input 
                    placeholder="板塊標題"
                    value={sec.title}
                    onChange={e => {
                      const newSecs = [...settings.sections];
                      newSecs[idx].title = e.target.value;
                      setSettings({...settings, sections: newSecs});
                    }}
                    className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-4 py-2.5 text-sm text-white outline-none"
                  />
                  <input 
                    placeholder="板塊副標題"
                    value={sec.subtitle}
                    onChange={e => {
                      const newSecs = [...settings.sections];
                      newSecs[idx].subtitle = e.target.value;
                      setSettings({...settings, sections: newSecs});
                    }}
                    className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-4 py-2.5 text-sm text-neutral-400 outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <Link2 size={14} className="text-neutral-600" />
                    <select 
                      value={sec.link}
                      onChange={e => {
                        const newSecs = [...settings.sections];
                        newSecs[idx].link = e.target.value;
                        setSettings({...settings, sections: newSecs});
                      }}
                      className="bg-transparent text-[11px] text-amber-500 outline-none border-none"
                    >
                      <option value="b2b">跳轉至：集團介紹</option>
                      <option value="tours">跳轉至：國外旅遊</option>
                      <option value="mainland">跳轉至：國內旅遊</option>
                      <option value="dprk">跳轉至：朝鮮情報</option>
                    </select>
                  </div>
                </div>

                <div className="pt-4 border-t border-neutral-700">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-[10px] text-neutral-400 tracking-widest uppercase flex items-center gap-2">
                      <ShieldCheck size={12} className="text-amber-500" />
                      核心服務模組
                    </h4>
                    <button 
                      onClick={() => {
                        const newSecs = [...settings.sections];
                        newSecs[idx].modules = [...(newSecs[idx].modules || []), ''];
                        setSettings({...settings, sections: newSecs});
                      }}
                      className="text-[10px] font-bold text-amber-500 hover:text-amber-400 transition flex items-center gap-1"
                    >
                      <Plus size={10} /> 新增
                    </button>
                  </div>
                  <div className="space-y-2">
                    {(sec.modules || []).map((mod, modIdx) => (
                      <div key={modIdx} className="flex gap-2 group/mod">
                        <input 
                          value={mod}
                          onChange={e => {
                            const newSecs = [...settings.sections];
                            newSecs[idx].modules[modIdx] = e.target.value;
                            setSettings({...settings, sections: newSecs});
                          }}
                          placeholder="輸入服務項目..."
                          className="flex-1 bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-1.5 text-[11px] text-white focus:border-amber-500 outline-none transition"
                        />
                        <button 
                          onClick={() => {
                            const newSecs = [...settings.sections];
                            newSecs[idx].modules = newSecs[idx].modules.filter((_, i) => i !== modIdx);
                            setSettings({...settings, sections: newSecs});
                          }}
                          className="text-neutral-600 hover:text-red-500 transition opacity-0 group-hover/mod:opacity-100"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                    {(!sec.modules || sec.modules.length === 0) && (
                      <p className="text-neutral-600 text-[10px] tracking-widest py-2 text-center border border-dashed border-neutral-700 rounded-lg">尚無服務項目</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
