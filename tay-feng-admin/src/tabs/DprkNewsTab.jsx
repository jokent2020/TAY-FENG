import React, { useState, useEffect, useRef } from 'react';
import { collection, onSnapshot, addDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase.js';
import { Loader2, Plus, Trash2, X, Newspaper, Upload, Image as ImageIcon } from 'lucide-react';

const CATEGORIES = [
  { value: 'intel', label: '情報考察' },
  { value: 'golf', label: '高爾夫' },
  { value: 'marathon', label: '馬拉松' },
  { value: 'general', label: '一般消息' },
];

export default function DprkNewsTab({ user }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', category: 'general', source: '' });
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    const q = query(collection(db, 'dprk_news'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, snap => {
      setData(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, () => setLoading(false));
    return () => unsub();
  }, []);

  const logActivity = async (action, details = "") => {
    try {
      await addDoc(collection(db, 'activity_logs'), {
        userEmail: user?.email || 'unknown',
        action,
        details,
        tab: '朝鮮情報',
        createdAt: Date.now()
      });
    } catch (e) {
      console.error("Error logging activity:", e);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      // 1. Upload images first
      const imageUrls = [];
      for (const file of selectedFiles) {
        const storageRef = ref(storage, `dprk-news/${Date.now()}_${file.name}`);
        await uploadBytes(storageRef, file);
        const url = await getDownloadURL(storageRef);
        imageUrls.push(url);
      }

      // 2. Save document
      await addDoc(collection(db, 'dprk_news'), { 
        ...form, 
        images: imageUrls,
        createdAt: Date.now() 
      });
      
      await logActivity('發佈消息', `標題: ${form.title}, 分類: ${CATEGORIES.find(c => c.value === form.category)?.label}`);

      setForm({ title: '', content: '', category: 'general', source: '' });
      setSelectedFiles([]);
      setShowForm(false);
    } catch (err) { console.error(err); }
    setSubmitting(false);
  };

  const handleDelete = async (news) => {
    if (confirm(`確認刪除此消息「${news.title}」？`)) {
      try {
        await deleteDoc(doc(db, 'dprk_news', news.id));
        await logActivity('刪除消息', `標題: ${news.title}`);
      } catch (err) {
        console.error(err);
      }
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-amber-400" /></div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-xl font-serif text-white mb-1 tracking-widest">朝鮮情報局 — 最新消息</h2>
          <p className="text-neutral-500 text-xs">條列式堆疊新聞資訊，前端顯示最新 5 筆</p>
        </div>
        <button onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-black rounded-lg text-sm hover:bg-amber-400 transition">
          <Plus size={16} /> 新增消息
        </button>
      </div>

      <div className="space-y-3">
        {data.map((item, i) => (
          <div key={item.id} className={`bg-neutral-900 border rounded-lg p-4 flex items-start gap-4
            ${i < 5 ? 'border-amber-500/30' : 'border-neutral-800'}`}>
            <div className="flex-shrink-0 mt-1">
              <Newspaper size={16} className={i < 5 ? 'text-amber-500' : 'text-neutral-600'} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] uppercase tracking-widest text-amber-500/60">
                  {CATEGORIES.find(c => c.value === item.category)?.label || item.category}
                </span>
                {i < 5 && <span className="text-[9px] bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full">前端顯示</span>}
                <span className="text-[10px] text-neutral-600 ml-auto">
                  {item.createdAt ? new Date(item.createdAt).toLocaleDateString('zh-TW') : ''}
                </span>
              </div>
              <h3 className="text-white text-sm font-medium">{item.title}</h3>
              <p className="text-neutral-500 text-xs mt-1 line-clamp-2">{item.content}</p>
              
              {/* Display thumbnails if images exist */}
              {item.images && item.images.length > 0 && (
                <div className="flex gap-2 mt-3 overflow-x-auto pb-2 scrollbar-hide">
                  {item.images.map((img, imgIdx) => (
                    <img key={imgIdx} src={img} className="w-16 h-12 object-cover rounded bg-neutral-800 shrink-0 border border-neutral-700" alt="News thumbnail" />
                  ))}
                </div>
              )}

              {item.source && <p className="text-neutral-600 text-[10px] mt-2">來源：{item.source}</p>}
            </div>
            <button onClick={() => handleDelete(item)} className="p-2 text-neutral-500 hover:text-red-400 transition flex-shrink-0">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        {data.length === 0 && <div className="text-center py-12 text-neutral-600 text-sm">尚無消息，請新增。</div>}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-neutral-900 border border-neutral-700 rounded-xl max-w-lg w-full p-8">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg text-white font-serif tracking-widest">新增消息</h3>
              <button onClick={() => {setShowForm(false); setSelectedFiles([]);}} className="text-neutral-500 hover:text-white"><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-neutral-500 text-xs tracking-widest uppercase mb-2">分類</label>
                <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-lg p-3 text-sm text-white">
                  {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-neutral-500 text-xs tracking-widest uppercase mb-2">消息標題</label>
                <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-lg p-3 text-sm text-white" />
              </div>
              <div>
                <label className="block text-neutral-500 text-xs tracking-widest uppercase mb-2">內容詳情</label>
                <textarea required value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} rows={4}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-lg p-3 text-sm text-white" />
              </div>
              <div>
                <label className="block text-neutral-500 text-xs tracking-widest uppercase mb-2">來源（選填）</label>
                <input value={form.source} onChange={e => setForm({ ...form, source: e.target.value })}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-lg p-3 text-sm text-white" placeholder="朝中社 / 路透社 / 內部情報" />
              </div>
              
              {/* Image Upload Area */}
              <div>
                <label className="block text-neutral-500 text-xs tracking-widest uppercase mb-2">上傳圖片（可多選）</label>
                <div 
                  onClick={() => fileRef.current?.click()}
                  className="w-full bg-neutral-800 border border-dashed border-neutral-700 hover:border-neutral-500 transition rounded-lg p-4 text-center cursor-pointer flex flex-col items-center justify-center gap-2">
                  <Upload size={20} className="text-neutral-500" />
                  <span className="text-neutral-400 text-xs">點擊選擇圖片檔案</span>
                </div>
                <input 
                  type="file" 
                  ref={fileRef} 
                  multiple 
                  accept="image/*" 
                  className="hidden"
                  onChange={e => {
                    const files = Array.from(e.target.files);
                    setSelectedFiles(prev => [...prev, ...files]);
                  }}
                />
                
                {selectedFiles.length > 0 && (
                  <div className="flex gap-2 mt-3 overflow-x-auto pb-2 scrollbar-hide">
                    {selectedFiles.map((file, idx) => (
                      <div key={idx} className="relative w-16 h-12 shrink-0 group">
                        <img src={URL.createObjectURL(file)} className="w-full h-full object-cover rounded" alt="Preview" />
                        <button 
                          type="button"
                          onClick={() => setSelectedFiles(files => files.filter((_, i) => i !== idx))}
                          className="absolute -top-1 -right-1 bg-black/80 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition">
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button disabled={submitting} type="submit"
                className="w-full py-3 bg-amber-500 text-black rounded-lg text-sm font-medium hover:bg-amber-400 transition disabled:opacity-50">
                {submitting ? '發佈中...' : '發佈消息'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
