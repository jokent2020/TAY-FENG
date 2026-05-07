import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, updateDoc, doc, deleteDoc, query, orderBy, addDoc, getDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase.js';
import { Loader2, Eye, Trash2, CheckCircle, Clock, Link2, QrCode, Upload, Save } from 'lucide-react';

export default function ConsultationsTab({ user }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  
  // LINE@ Settings State
  const [lineSettings, setLineSettings] = useState({
    link: 'https://lin.ee/XpaMnDS',
    qrCode: ''
  });
  const [savingLine, setSavingLine] = useState(false);
  const [uploadingQr, setUploadingQr] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'consultations'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, snap => {
      setData(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, () => setLoading(false));

    // Fetch LINE@ settings
    const fetchLineSettings = async () => {
      try {
        const docSnap = await getDoc(doc(db, 'settings', 'consultation'));
        if (docSnap.exists()) {
          setLineSettings(prev => ({ ...prev, ...docSnap.data() }));
        }
      } catch (e) {
        console.error("Error fetching LINE settings:", e);
      }
    };
    fetchLineSettings();

    return () => unsub();
  }, []);

  const logActivity = async (action, details = "") => {
    try {
      await addDoc(collection(db, 'activity_logs'), {
        userEmail: user?.email || 'unknown',
        action,
        details,
        tab: '諮詢管理',
        createdAt: Date.now()
      });
    } catch (e) {
      console.error("Error logging activity:", e);
    }
  };

  const handleSaveLineSettings = async () => {
    setSavingLine(true);
    try {
      await setDoc(doc(db, 'settings', 'consultation'), lineSettings, { merge: true });
      await logActivity('更新 LINE@ 設定', `連結: ${lineSettings.link}`);
      alert('LINE@ 設定已更新！');
    } catch (e) {
      console.error(e);
      alert('儲存失敗');
    }
    setSavingLine(false);
  };

  const handleQrUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setUploadingQr(true);
    try {
      const storageRef = ref(storage, `settings/line_qr_${Date.now()}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setLineSettings(prev => ({ ...prev, qrCode: url }));
      // Auto-save after upload
      await setDoc(doc(db, 'settings', 'consultation'), { qrCode: url }, { merge: true });
      await logActivity('上傳 LINE@ QR Code');
      alert('QR Code 上傳並套用成功！');
    } catch (err) {
      console.error(err);
      alert('上傳失敗');
    }
    setUploadingQr(false);
  };

  const toggleStatus = async (item) => {
    const newStatus = item.status === 'done' ? 'pending' : 'done';
    try {
      await updateDoc(doc(db, 'consultations', item.id), { status: newStatus });
      await logActivity('更新狀態', `客戶: ${item.name || '未填寫'}, 狀態 -> ${newStatus === 'done' ? '已處理' : '待處理'}`);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (item) => {
    if (confirm(`確認刪除客戶「${item.name || '未填寫'}」的諮詢？`)) {
      try {
        await deleteDoc(doc(db, 'consultations', item.id));
        await logActivity('刪除諮詢', `客戶: ${item.name || '未填寫'}`);
      } catch (e) {
        console.error(e);
      }
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-amber-400" /></div>;

  return (
    <div className="space-y-8 max-w-5xl">
      {/* LINE@ Settings Section */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-neutral-800 bg-neutral-900/50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <QrCode className="text-amber-500" size={20} />
            <h3 className="text-lg text-white font-serif tracking-widest">LINE@ 官方客服設定</h3>
          </div>
          <button 
            onClick={handleSaveLineSettings}
            disabled={savingLine}
            className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-black rounded-lg text-xs font-bold hover:bg-amber-400 transition disabled:opacity-50"
          >
            {savingLine ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            儲存連結變更
          </button>
        </div>
        
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8 items-start text-left">
          <div className="space-y-6">
            <div>
              <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">LINE@ 跳轉連結</label>
              <div className="relative">
                <Link2 className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-600" size={16} />
                <input 
                  value={lineSettings.link} 
                  onChange={e => setLineSettings({...lineSettings, link: e.target.value})}
                  placeholder="https://lin.ee/..."
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-3 pl-12 pr-4 text-sm text-white focus:border-amber-500 outline-none transition"
                />
              </div>
              <p className="text-[10px] text-neutral-600 mt-2">※ 客人點擊 QR Code 時會跳轉到此連結</p>
            </div>
          </div>

          <div className="flex items-center gap-8">
            <div className="w-32 h-32 rounded-xl border-2 border-dashed border-neutral-700 flex items-center justify-center overflow-hidden bg-neutral-800 shrink-0 relative group">
              {lineSettings.qrCode ? (
                <img src={lineSettings.qrCode} alt="LINE QR" className="w-full h-full object-contain p-2" />
              ) : (
                <QrCode size={32} className="text-neutral-700" />
              )}
              {uploadingQr && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <Loader2 size={24} className="animate-spin text-amber-500" />
                </div>
              )}
            </div>
            <div className="flex-1">
              <label className="block text-neutral-500 text-[10px] tracking-widest uppercase mb-3">QR Code 圖片上傳</label>
              <label className="inline-flex items-center gap-2 px-5 py-2.5 bg-neutral-800 border border-neutral-700 rounded-lg text-[10px] font-bold text-neutral-300 hover:border-amber-500 hover:text-amber-500 cursor-pointer transition-all">
                <Upload size={14} />
                更換圖片
                <input type="file" accept="image/*" onChange={handleQrUpload} className="hidden" disabled={uploadingQr} />
              </label>
              <p className="text-[10px] text-neutral-600 mt-3">建議使用正方形圖片，格式 PNG 或 JPG</p>
            </div>
          </div>
        </div>
      </div>

      <div className="h-px bg-neutral-800 my-8"></div>

      {/* Consultations List Section */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-serif text-white mb-1 tracking-widest text-left">諮詢留言列表</h2>
            <p className="text-neutral-500 text-xs tracking-wide text-left uppercase">共 {data.length} 筆客戶諮詢資料</p>
          </div>
        </div>

        {data.length === 0 ? (
          <div className="text-center py-16 text-neutral-600 text-sm border border-dashed border-neutral-800 rounded-2xl">尚無諮詢資料</div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {data.map(item => (
              <div key={item.id} className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 flex items-center gap-4 hover:border-neutral-700 transition group">
                <button onClick={() => toggleStatus(item)}
                  title={item.status === 'done' ? '標記為待處理' : '標記為已完成'}
                  className={`flex-shrink-0 transition-colors ${item.status === 'done' ? 'text-green-500' : 'text-neutral-600 hover:text-neutral-400'}`}>
                  {item.status === 'done' ? <CheckCircle size={22} /> : <Clock size={22} />}
                </button>
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="text-white font-medium text-sm">{item.name || '未填寫'}</span>
                    {item.enterprise && <span className="text-neutral-500 text-[10px] bg-neutral-800 px-2 py-0.5 rounded">@{item.enterprise}</span>}
                    <span className="text-[10px] text-neutral-600 ml-auto">
                      {item.createdAt ? new Date(item.createdAt).toLocaleDateString('zh-TW') : ''}
                    </span>
                  </div>
                  <div className="text-amber-500/80 text-[11px] tracking-widest uppercase">{item.domain || '未指定領域'}</div>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => setSelected(item)}
                    className="p-2 text-neutral-500 hover:text-white transition" title="查看詳情"><Eye size={18} /></button>
                  <button onClick={() => handleDelete(item)}
                    className="p-2 text-neutral-500 hover:text-red-400 transition" title="刪除"><Trash2 size={18} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setSelected(null)}>
          <div className="bg-neutral-900 border border-neutral-700 rounded-2xl max-w-xl w-full p-8 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-8">
              <div>
                <h3 className="text-xl text-white font-serif tracking-widest text-left">諮詢詳情</h3>
                <p className="text-[10px] text-neutral-500 mt-1 uppercase tracking-[0.2em]">Consultation Details</p>
              </div>
              <button onClick={() => setSelected(null)} className="text-neutral-500 hover:text-white transition">
                <Clock size={24} className="rotate-45" />
              </button>
            </div>
            
            <div className="space-y-6 text-sm text-left">
              {[
                ['您的稱呼', selected.name, 'NAME'],
                ['企業機構', selected.enterprise, 'ENTERPRISE'],
                ['感興趣領域', selected.domain, 'DOMAIN'],
                ['推薦來源', selected.referral, 'REFERRAL'],
                ['送出時間', selected.createdAt ? new Date(selected.createdAt).toLocaleString('zh-TW') : '-', 'TIMESTAMP'],
                ['處理狀態', selected.status === 'done' ? '已處理' : '待處理', 'STATUS']
              ].map(([k, v, en]) => (
                <div key={k} className="border-b border-neutral-800 pb-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-neutral-500 text-xs">{k}</span>
                    <span className="text-[9px] text-neutral-700 font-mono">{en}</span>
                  </div>
                  <div className={`text-sm ${k === '處理狀態' ? (selected.status === 'done' ? 'text-green-500 font-bold' : 'text-amber-500') : 'text-white'}`}>
                    {v || '—'}
                  </div>
                </div>
              ))}
            </div>
            
            <div className="mt-8 flex gap-3">
              <button onClick={() => { toggleStatus(selected); setSelected(null); }}
                className="flex-1 py-3 bg-amber-500 text-black font-bold rounded-xl text-xs hover:bg-amber-400 transition">
                {selected.status === 'done' ? '標記為待處理' : '標記為已完成'}
              </button>
              <button onClick={() => setSelected(null)} 
                className="flex-1 py-3 bg-neutral-800 text-neutral-400 rounded-xl text-xs hover:text-white transition">
                關閉
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

