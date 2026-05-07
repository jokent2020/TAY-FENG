import React, { useState, useEffect, useRef } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase.js';
import { ShieldCheck, Save, Loader2, Upload, Plus, Trash2, Type, AlignLeft } from 'lucide-react';

export default function B2BSettingsTab() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const [settings, setSettings] = useState({
    subtitle: 'Corporate Fleet & Solutions',
    blocks: [
      {
        id: 'main',
        title: '戰略級運力保障',
        description: '我們深知，科學園區與大型企業的每一次出行，都關乎企業形象與效率。太豐集團以自有頂級車隊為底盤，為科技廠區構築堅不可摧的運力保障。',
        image: '',
        layout: 'left',
        modules: ['常態性科技廠區交通車接駁', '千人級別企業員工旅遊吞吐能力', '高管商務視察與貴賓接待車隊']
      }
    ]
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const docSnap = await getDoc(doc(db, 'settings', 'b2b'));
        if (docSnap.exists()) {
          const data = docSnap.data();
          let needsWrite = false;
          // Migration: if global modules exist but blocks don't have them
          if (data.blocks) {
            data.blocks = data.blocks.map(b => ({
              ...b,
              modules: b.modules || []
            }));
            // If there's old global modules data, attach to first block if it's empty
            if (data.modules && data.modules.length > 0 && data.blocks[0].modules.length === 0) {
              data.blocks[0].modules = data.modules;
              needsWrite = true;
            }
          }
          setSettings(prev => ({ ...prev, ...data }));
          // Auto-persist migration so frontend also gets it
          if (needsWrite) {
            await setDoc(doc(db, 'settings', 'b2b'), data);
          }
        }
      } catch (e) { console.error(e); }
      setLoading(false);
    };
    fetchSettings();
  }, []);

  const handleBlockUpload = async (idx, file) => {
    if (!file) return;
    setUploading(true);
    try {
      const storageRef = ref(storage, `settings/b2b_block_${Date.now()}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      const newBlocks = [...settings.blocks];
      newBlocks[idx].image = url;
      setSettings(prev => ({ ...prev, blocks: newBlocks }));
    } catch (e) {
      alert('上傳失敗');
    }
    setUploading(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'b2b'), settings);
      alert('科技園區設定已更新！');
    } catch (e) {
      alert('儲存失敗');
    }
    setSaving(false);
  };

  const addBlock = () => {
    setSettings({
      ...settings, 
      blocks: [...settings.blocks, { id: Date.now().toString(), title: '', description: '', image: '', layout: 'right', modules: [] }]
    });
  };

  const removeBlock = (idx) => {
    setSettings({...settings, blocks: settings.blocks.filter((_, i) => i !== idx)});
  };

  const updateBlock = (idx, field, val) => {
    const newBlocks = [...settings.blocks];
    newBlocks[idx][field] = val;
    setSettings({...settings, blocks: newBlocks});
  };

  const addModule = (blockIdx) => {
    const newBlocks = [...settings.blocks];
    newBlocks[blockIdx].modules = [...newBlocks[blockIdx].modules, ''];
    setSettings({...settings, blocks: newBlocks});
  };

  const updateModule = (blockIdx, modIdx, val) => {
    const newBlocks = [...settings.blocks];
    newBlocks[blockIdx].modules[modIdx] = val;
    setSettings({...settings, blocks: newBlocks});
  };

  const removeModule = (blockIdx, modIdx) => {
    const newBlocks = [...settings.blocks];
    newBlocks[blockIdx].modules = newBlocks[blockIdx].modules.filter((_, i) => i !== modIdx);
    setSettings({...settings, blocks: newBlocks});
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-amber-400" /></div>;

  return (
    <div className="animate-in fade-in duration-500 max-w-4xl text-left">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-serif text-white mb-2 tracking-widest">內容管理</h2>
          <p className="text-neutral-500 text-xs tracking-widest uppercase">Corporate Fleet Block-Based Management</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={addBlock}
            className="flex items-center gap-2 px-6 py-3 bg-neutral-800 text-white rounded-xl text-sm font-bold hover:bg-neutral-700 transition"
          >
            <Plus size={18} />
            新增區塊
          </button>
          <button 
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-500 transition shadow-lg shadow-blue-600/20"
          >
            {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
            儲存所有設定
          </button>
        </div>
      </div>

      <div className="space-y-12">
        {/* Global Settings */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8">
           <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">分頁副標題 (Banner Subtitle)</label>
           <input 
             value={settings.subtitle} 
             onChange={e => setSettings({...settings, subtitle: e.target.value})}
             className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-4 px-6 text-sm text-neutral-400 focus:border-blue-500 outline-none transition"
           />
        </div>

        {/* Dynamic Blocks */}
        {settings.blocks.map((block, idx) => (
          <div key={block.id} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 relative group">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-600/20 text-blue-500 rounded-lg flex items-center justify-center font-bold text-xs">{idx + 1}</div>
                <h3 className="text-lg text-white font-serif tracking-widest">內容區塊設定</h3>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex bg-neutral-800 p-1 rounded-lg">
                  <button 
                    onClick={() => updateBlock(idx, 'layout', 'left')}
                    className={`px-3 py-1.5 text-[10px] font-bold rounded-md transition ${block.layout === 'left' ? 'bg-blue-600 text-white shadow-lg' : 'text-neutral-500 hover:text-neutral-300'}`}
                  >
                    圖左文右
                  </button>
                  <button 
                    onClick={() => updateBlock(idx, 'layout', 'right')}
                    className={`px-3 py-1.5 text-[10px] font-bold rounded-md transition ${block.layout === 'right' ? 'bg-blue-600 text-white shadow-lg' : 'text-neutral-500 hover:text-neutral-300'}`}
                  >
                    圖右文左
                  </button>
                </div>
                <button onClick={() => removeBlock(idx)} className="text-neutral-600 hover:text-red-500 transition p-2"><Trash2 size={18} /></button>
              </div>
            </div>

            <div className={`grid grid-cols-1 md:grid-cols-2 gap-10 mb-8 ${block.layout === 'right' ? 'md:flex-row-reverse' : ''}`}>
              {/* Image Upload */}
              <div className={`space-y-4 ${block.layout === 'right' ? 'md:order-2' : ''}`}>
                <div 
                  onClick={() => document.getElementById(`file-${block.id}`).click()}
                  className="aspect-[4/3] bg-neutral-800 border-2 border-dashed border-neutral-700 rounded-2xl overflow-hidden cursor-pointer group/img relative flex items-center justify-center"
                >
                  {block.image ? (
                    <>
                      <img src={block.image} className="w-full h-full object-cover transition duration-500 group-hover/img:opacity-40" alt="Block" />
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition">
                        <Upload className="text-white" size={32} />
                      </div>
                    </>
                  ) : (
                    <div className="text-center">
                      <Upload className="text-neutral-600 mx-auto mb-2" size={32} />
                      <p className="text-neutral-500 text-xs">上傳區塊圖片</p>
                    </div>
                  )}
                  <input 
                    type="file" 
                    id={`file-${block.id}`}
                    onChange={e => handleBlockUpload(idx, e.target.files[0])} 
                    className="hidden" 
                    accept="image/*" 
                  />
                </div>
              </div>

              {/* Text Content */}
              <div className="space-y-6">
                <div>
                  <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">區塊標題</label>
                  <input 
                    value={block.title} 
                    onChange={e => updateBlock(idx, 'title', e.target.value)}
                    className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-4 px-6 text-sm text-white focus:border-blue-500 outline-none transition"
                  />
                </div>
                <div>
                  <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">描述文字</label>
                  <textarea 
                    rows={5}
                    value={block.description} 
                    onChange={e => updateBlock(idx, 'description', e.target.value)}
                    className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-4 px-6 text-sm text-white focus:border-blue-500 outline-none transition resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Block Modules Section */}
            <div className="pt-8 border-t border-neutral-800">
               <div className="flex items-center justify-between mb-4">
                 <h4 className="text-xs text-neutral-400 tracking-widest uppercase flex items-center gap-2">
                   <ShieldCheck size={14} className="text-blue-500" />
                   區塊專屬服務項目
                 </h4>
                 <button 
                   onClick={() => addModule(idx)}
                   className="text-[10px] font-bold text-blue-500 hover:text-blue-400 transition flex items-center gap-1"
                 >
                   <Plus size={12} /> 新增項目
                 </button>
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                 {(block.modules || []).map((mod, modIdx) => (
                   <div key={modIdx} className="flex gap-2 group/mod">
                     <input 
                       value={mod}
                       onChange={e => updateModule(idx, modIdx, e.target.value)}
                       placeholder="輸入服務項目..."
                       className="flex-1 bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2 text-xs text-white focus:border-blue-500 outline-none transition"
                     />
                     <button 
                       onClick={() => removeModule(idx, modIdx)}
                       className="text-neutral-600 hover:text-red-500 transition opacity-0 group-hover/mod:opacity-100"
                     >
                       <Trash2 size={14} />
                     </button>
                   </div>
                 ))}
                 {(block.modules || []).length === 0 && (
                   <div className="col-span-2 py-4 text-center border border-dashed border-neutral-800 rounded-xl">
                     <p className="text-neutral-600 text-[10px] tracking-widest">尚無專屬服務項目</p>
                   </div>
                 )}
               </div>
            </div>
            
            {/* Block Button Section */}
            <div className="pt-8 border-t border-neutral-800 mt-6">
               <div className="flex items-center justify-between mb-4">
                 <h4 className="text-xs text-neutral-400 tracking-widest uppercase flex items-center gap-2">
                   <ShieldCheck size={14} className="text-blue-500" />
                   區塊專屬按鈕設定
                 </h4>
                 <label className="flex items-center cursor-pointer">
                   <div className="relative">
                     <input type="checkbox" className="sr-only" checked={block.buttonEnabled || false} onChange={e => updateBlock(idx, 'buttonEnabled', e.target.checked)} />
                     <div className={`block w-10 h-6 rounded-full transition ${block.buttonEnabled ? 'bg-blue-500' : 'bg-neutral-700'}`}></div>
                     <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition transform ${block.buttonEnabled ? 'translate-x-4' : ''}`}></div>
                   </div>
                   <span className="ml-3 text-xs text-neutral-400 tracking-widest uppercase">{block.buttonEnabled ? '啟用' : '停用'}</span>
                 </label>
               </div>
               
               {block.buttonEnabled && (
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                   <div>
                     <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">按鈕主標題</label>
                     <input 
                       value={block.buttonTitle || ''} 
                       onChange={e => updateBlock(idx, 'buttonTitle', e.target.value)}
                       className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-3 px-4 text-sm text-white focus:border-blue-500 outline-none transition"
                       placeholder="如：探索更多"
                     />
                   </div>
                   <div>
                     <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">按鈕副標題</label>
                     <input 
                       value={block.buttonSubtitle || ''} 
                       onChange={e => updateBlock(idx, 'buttonSubtitle', e.target.value)}
                       className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-3 px-4 text-sm text-white focus:border-blue-500 outline-none transition"
                       placeholder="如：EXPLORE MORE"
                     />
                   </div>
                   <div className="md:col-span-2">
                     <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">跳轉分頁或輸入URL</label>
                     <input 
                       value={block.buttonLink || ''} 
                       onChange={e => updateBlock(idx, 'buttonLink', e.target.value)}
                       className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-3 px-4 text-sm text-white focus:border-blue-500 outline-none transition"
                       placeholder="輸入 'tours', 'mainland', 'dprk' 或 完整網址 (https://...)"
                     />
                   </div>

                   <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-neutral-800">
                     <div>
                       <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">
                         按鈕顯示大小 ({block.buttonScale || 100}%)
                       </label>
                       <input 
                         type="range"
                         min="50" max="200" step="5"
                         value={block.buttonScale || 100} 
                         onChange={e => updateBlock(idx, 'buttonScale', parseInt(e.target.value))}
                         className="w-full accent-blue-500"
                       />
                     </div>
                     <div>
                       <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">
                         左右寬度 Pad X ({block.buttonPadX ?? 32}px)
                       </label>
                       <input 
                         type="range"
                         min="16" max="120" step="4"
                         value={block.buttonPadX ?? 32} 
                         onChange={e => updateBlock(idx, 'buttonPadX', parseInt(e.target.value))}
                         className="w-full accent-blue-500"
                       />
                     </div>
                     <div>
                       <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">
                         上下高度 Pad Y ({block.buttonPadY ?? 16}px)
                       </label>
                       <input 
                         type="range"
                         min="8" max="64" step="4"
                         value={block.buttonPadY ?? 16} 
                         onChange={e => updateBlock(idx, 'buttonPadY', parseInt(e.target.value))}
                         className="w-full accent-blue-500"
                       />
                     </div>
                   </div>

                   {/* Live Preview */}
                   <div className="md:col-span-2 mt-4 pt-6 border-t border-neutral-800">
                     <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-6 text-center">按鈕即時預覽 (Live Preview)</label>
                     <div className="flex justify-center items-center py-12 px-4 bg-neutral-950 rounded-xl border border-neutral-800 relative overflow-hidden">
                       <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(#444 1px, transparent 1px)', backgroundSize: '16px 16px' }}></div>
                       <div style={{ transform: `scale(${(block.buttonScale ?? 100) / 100})`, transformOrigin: 'center' }} className="relative z-10 w-full flex justify-center">
                         <button 
                           disabled
                           style={{
                             paddingLeft: `${block.buttonPadX ?? 32}px`,
                             paddingRight: `${block.buttonPadX ?? 32}px`,
                             paddingTop: `${block.buttonPadY ?? 16}px`,
                             paddingBottom: `${block.buttonPadY ?? 16}px`
                           }}
                           className="flex flex-col items-center mx-auto border border-stone-200 rounded-xl bg-white text-stone-800 transition-all duration-300 shadow-sm"
                         >
                           <span className="text-lg font-serif tracking-[0.2em] mb-1">{block.buttonTitle || '探索更多'}</span>
                           <span className="text-[10px] tracking-[0.3em] uppercase font-light text-stone-400">
                             {block.buttonSubtitle || 'EXPLORE MORE'}
                           </span>
                         </button>
                       </div>
                     </div>
                   </div>
                 </div>
               )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
