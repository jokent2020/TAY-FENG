import React, { useState, useEffect, useRef } from 'react';
import { collection, onSnapshot, addDoc, deleteDoc, doc, query, orderBy, setDoc } from 'firebase/firestore';
import { db, storage } from '../firebase.js';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Loader2, Plus, Trash2, X, Upload, ChevronRight, Edit2 } from 'lucide-react';

export default function MainlandTab({ user }) {
  const [data, setData] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  
  // States for Tour Form
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: '', category: '', description: '', specs: '', order: 0 });
  const [images, setImages] = useState([]); 
  const [submitting, setSubmitting] = useState(false);

  // States for Category Form
  const [catForm, setCatForm] = useState({ value: '', label: '', subtitle: '', description: '', image: '', order: 0 });
  const [catFile, setCatFile] = useState(null);
  const [uploadingCat, setUploadingCat] = useState(false);

  const [filter, setFilter] = useState('all');
  const fileRef = useRef(null);
  const catFileRef = useRef(null);

  useEffect(() => {
    // Listen to mainland categories
    const qCat = query(collection(db, 'mainland_categories'), orderBy('order', 'asc'));
    const unsubCat = onSnapshot(qCat, snap => {
      const cats = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setCategories(cats);
    });

    // Listen to mainland tours
    const qTours = collection(db, 'mainland_tours');
    const unsub = onSnapshot(qTours, snap => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      // Sort by order (asc) then createdAt (desc)
      docs.sort((a, b) => {
        const orderA = a.order ?? 999;
        const orderB = b.order ?? 999;
        if (orderA !== orderB) return orderA - orderB;
        
        const getTime = (v) => v?.toMillis ? v.toMillis() : (v || 0);
        return getTime(b.createdAt) - getTime(a.createdAt);
      });
      setData(docs);
      setLoading(false);
    }, () => setLoading(false));

    return () => { unsubCat(); unsub(); };
  }, []);

  // --- Automatic Data Migration from old structure ---
  useEffect(() => {
    if (!loading && categories.length === 0) {
      const unsubOld = onSnapshot(collection(db, 'mainland_regions'), async (snap) => {
        if (!snap.empty && categories.length === 0) {
          console.log("Detecting old mainland data, migrating...");
          for (const oldDoc of snap.docs) {
            const oldData = oldDoc.data();
            // Map old structure to new structure
            const newCat = {
              value: oldData.key || oldDoc.id,
              label: oldData.label || '',
              subtitle: oldData.subtitle || '',
              description: oldData.desc || '',
              image: oldData.image || '',
              order: oldData.order || 0,
              createdAt: Date.now()
            };
            await addDoc(collection(db, 'mainland_categories'), newCat);
          }
          console.log("Migration complete.");
        }
      });
      return () => unsubOld();
    }
  }, [loading, categories.length]);

  const logActivity = async (action, details = "") => {
    try {
      await addDoc(collection(db, 'activity_logs'), {
        userEmail: user?.email || 'unknown',
        action,
        details,
        tab: '奢華小團',
        createdAt: Date.now()
      });
    } catch (e) { console.error("Error logging activity:", e); }
  };

  // --- Category Handlers ---
  const handleEditCategory = (cat) => {
    setCatForm({ ...cat, id: cat.id });
    setCatFile(null);
    setShowCategoryForm(true);
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!catForm.value || !catForm.label) return alert('請填寫完整地區資訊');
    setUploadingCat(true);
    try {
      let imageUrl = catForm.image;
      if (catFile) {
        const storageRef = ref(storage, `mainland_categories/${Date.now()}_${catFile.name}`);
        await uploadBytes(storageRef, catFile);
        imageUrl = await getDownloadURL(storageRef);
      }

      const payload = { ...catForm, image: imageUrl, updatedAt: Date.now() };
      if (catForm.id) {
        await setDoc(doc(db, 'mainland_categories', catForm.id), payload, { merge: true });
        await logActivity('更新地區', `地區名稱: ${catForm.label}`);
      } else {
        await addDoc(collection(db, 'mainland_categories'), { ...payload, createdAt: Date.now() });
        await logActivity('新增地區', `地區名稱: ${catForm.label}`);
      }

      setCatForm({ value: '', label: '', subtitle: '', description: '', image: '', order: 0 });
      setCatFile(null);
      setShowCategoryForm(false);
    } catch (err) { console.error(err); alert('操作失敗'); }
    setUploadingCat(false);
  };

  const handleDeleteCategory = async (cat) => {
    if (data.some(t => t.category === cat.value)) return alert('此地區下尚有行程，請先刪除行程');
    if (!confirm(`確認刪除地區「${cat.label}」？`)) return;
    try {
      await deleteDoc(doc(db, 'mainland_categories', cat.id));
      await logActivity('刪除地區', `地區名稱: ${cat.label}`);
      setShowCategoryForm(false);
    } catch (err) { alert('刪除失敗'); }
  };

  const handleRestoreDefaults = async () => {
    if (!confirm('確定要恢復奢華小團的預設地區嗎？')) return;
    setLoading(true);
    try {
      const defaults = [
        { value: 'xinjiang', label: '新疆 (Xinjiang)', subtitle: 'Xinjiang Barefoot Luxury', description: '大漠野奢體驗，嚴選安縵等級隱世秘境...', order: 1, image: 'https://images.unsplash.com/photo-1527689368864-3a821dbccc34?auto=format&fit=crop&q=80' },
        { value: 'guizhou', label: '貴州 (Guizhou)', subtitle: 'Guizhou Ethnic Heritage', description: '苗寨風情與極致自然，私家小團深度探索...', order: 2, image: 'https://images.unsplash.com/photo-1523733593134-a1450b11964f?auto=format&fit=crop&q=80' },
        { value: 'yunnan', label: '雲南 (Yunnan)', subtitle: 'Yunnan Highland Serenity', description: '茶馬古道上的奢華時光...', order: 3, image: 'https://images.unsplash.com/photo-1588167056850-937089868774?auto=format&fit=crop&q=80' }
      ];
      for (const cat of defaults) {
        if (!categories.find(c => c.value === cat.value)) {
          await addDoc(collection(db, 'mainland_categories'), { ...cat, createdAt: Date.now() });
        }
      }
      alert('預設地區已恢復！');
    } catch (err) {
      console.error(err);
      alert('恢復失敗，請檢查網路連線或權限。');
    }
    setLoading(false);
  };

  // --- Tour Handlers ---
  const handleAddTourOpen = () => {
    setEditing(null);
    setForm({ title: '', category: filter !== 'all' ? filter : (categories[0]?.value || ''), description: '', specs: '', order: 0 });
    setImages([]);
    setShowForm(true);
  };

  const handleEditTour = (tour) => {
    setEditing(tour.id);
    setForm({
      title: tour.title,
      category: tour.category,
      description: tour.description,
      specs: (tour.specs || []).join('\n'),
      order: tour.order ?? 0
    });
    setImages(tour.images || []);
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (images.length === 0) return alert('請至少上傳一張圖片');
    setSubmitting(true);
    try {
      const imageUrls = [];
      for (const item of images) {
        if (typeof item === 'string') {
          imageUrls.push(item);
        } else {
          const storageRef = ref(storage, `mainland_tours/${Date.now()}_${item.name}`);
          await uploadBytes(storageRef, item);
          imageUrls.push(await getDownloadURL(storageRef));
        }
      }

      const payload = {
        ...form,
        images: imageUrls,
        specs: form.specs.split('\n').filter(Boolean),
        updatedAt: Date.now()
      };

      if (editing) {
        await setDoc(doc(db, 'mainland_tours', editing), payload, { merge: true });
        await logActivity('編輯行程', `標題: ${form.title}`);
      } else {
        await addDoc(collection(db, 'mainland_tours'), { ...payload, createdAt: Date.now() });
        await logActivity('新增行程', `標題: ${form.title}`);
      }

      setShowForm(false);
    } catch (err) { alert('同步失敗'); }
    setSubmitting(false);
  };

  const handleDeleteTour = async (tour) => {
    if (!confirm(`確認刪除「${tour.title}」？`)) return;
    try {
      await deleteDoc(doc(db, 'mainland_tours', tour.id));
      await logActivity('刪除行程', `標題: ${tour.title}`);
    } catch (err) { alert('刪除失敗'); }
  };

  const filtered = filter === 'all' ? data : data.filter(t => t.category === filter);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-amber-400" /></div>;

  return (
    <div className="animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl font-serif text-white mb-2 tracking-widest">地區管理</h2>
          <p className="text-neutral-500 text-xs tracking-widest">管理大陸各地奢華小團地區分類</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={handleRestoreDefaults} className="px-6 py-3 bg-neutral-900 text-neutral-400 border border-neutral-800 rounded-xl text-sm font-medium hover:text-white transition">恢復預設</button>
          <button onClick={() => { setCatForm({ value: '', label: '', subtitle: '', description: '', image: '', order: 0 }); setCatFile(null); setShowCategoryForm(true); }} className="px-6 py-3 bg-neutral-800 text-neutral-300 border border-neutral-700 rounded-xl text-sm font-medium hover:bg-neutral-700 transition">新增地區</button>
          {filter !== 'all' && (
            <button onClick={() => { const c = categories.find(cat => cat.value === filter); if(c) handleEditCategory(c); }} className="px-6 py-3 bg-neutral-800 text-neutral-300 border border-neutral-700 rounded-xl text-sm font-medium hover:bg-neutral-700 transition"><Edit2 size={18} className="inline mr-2" />編輯地區設定</button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-10">
        {categories.map(cat => (
          <div key={cat.id} className="relative group/cat">
            <button onClick={() => setFilter(cat.value)} className={`px-6 py-2 rounded-xl text-sm font-medium transition-all ${filter === cat.value ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20' : 'bg-neutral-800 text-neutral-400 border border-neutral-700'}`}>{cat.label}</button>
            <div className="absolute -top-2 -right-2 flex gap-1 opacity-0 group-hover/cat:opacity-100 transition-opacity">
              <button onClick={(e) => { e.stopPropagation(); handleEditCategory(cat); }} className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center shadow-lg"><Edit2 size={10} /></button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mt-12 mb-8 border-t border-neutral-800 pt-8">
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-serif text-white mb-1 tracking-widest text-left">行程管理</h2>
          <p className="text-neutral-500 text-xs tracking-widest text-left">管理所屬地區的奢華小團行程內容</p>
          <div className="mt-2">
            <button onClick={() => setFilter('all')} className={`px-6 py-1.5 rounded-lg text-[10px] tracking-widest uppercase transition-all border ${filter === 'all' ? 'bg-white border-white text-black font-bold' : 'bg-neutral-900 border-neutral-800 text-neutral-500 hover:text-neutral-300'}`}>全部行程總覽 (All Tours)</button>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={handleAddTourOpen} className="px-6 py-3 bg-amber-500 text-black rounded-xl text-sm font-bold hover:bg-amber-400 transition shadow-lg shadow-amber-500/20"><Plus size={18} className="inline mr-2" />新增行程</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filtered.map(t => (
          <div key={t.id} className="group bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden hover:border-amber-500/50 transition-all flex flex-col shadow-xl">
            <div className="relative h-56 overflow-hidden">
              <img src={t.images?.[0]} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt="" />
              <div className="absolute top-4 left-4"><span className="px-3 py-1 bg-black/60 backdrop-blur-md rounded-full text-[10px] text-amber-400 font-bold tracking-widest uppercase">{categories.find(c => c.value === t.category)?.label || t.category}</span></div>
            </div>
            <div className="p-6 flex-1 flex flex-col">
              <h3 className="text-lg font-serif text-white mb-3 tracking-wide group-hover:text-amber-400 transition-colors">{t.title}</h3>
              <p className="text-neutral-500 text-xs leading-relaxed line-clamp-2 mb-6 flex-1">{t.description}</p>
              <div className="flex items-center justify-between pt-4 border-t border-neutral-800">
                <div className="flex flex-col">
                  <span className="text-neutral-600 text-[10px]">發佈於 {new Date(t.createdAt).toLocaleDateString()}</span>
                  <span className="text-amber-500/60 text-[10px] font-bold">排序權重: {t.order || 0}</span>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleEditTour(t)} className="p-2 text-neutral-500 hover:text-amber-400 transition"><Edit2 size={16} /></button>
                  <button onClick={() => handleDeleteTour(t)} className="p-2 text-neutral-500 hover:text-red-400 transition"><Trash2 size={16} /></button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="bg-neutral-900 border border-neutral-700 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl animate-in zoom-in duration-300">
            <div className="p-6 border-b border-neutral-800 flex justify-between items-center"><h3 className="text-xl text-white font-serif tracking-widest">{editing ? '編輯行程' : '新增行程'}</h3><button onClick={() => setShowForm(false)}><X size={24} className="text-neutral-500 hover:text-white" /></button></div>
            <form onSubmit={handleSubmit} className="p-8 space-y-6 max-h-[80vh] overflow-y-auto">
              <div><label className="block text-neutral-500 text-xs tracking-widest uppercase mb-3">所屬地區</label><select required value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full bg-neutral-800 border border-neutral-700 rounded-xl p-4 text-sm text-white focus:border-amber-500 outline-none transition">{categories.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}</select></div>
              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <label className="block text-neutral-500 text-xs tracking-widest uppercase mb-3">行程標題</label>
                  <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="w-full bg-neutral-800 border border-neutral-700 rounded-xl p-4 text-sm text-white focus:border-amber-500 outline-none transition" />
                </div>
                <div>
                  <label className="block text-neutral-500 text-xs tracking-widest uppercase mb-3">排序 (越小越前)</label>
                  <input type="number" required value={form.order} onChange={e => setForm({ ...form, order: parseInt(e.target.value) || 0 })} className="w-full bg-neutral-800 border border-neutral-700 rounded-xl p-4 text-sm text-white focus:border-amber-500 outline-none transition" />
                </div>
              </div>
              <div><label className="block text-neutral-500 text-xs tracking-widest uppercase mb-3">圖片管理 (多選排序)</label>
                <div className="flex flex-wrap gap-3">
                  {images.map((img, idx) => (
                    <div key={idx} className="relative w-20 h-20 rounded-lg overflow-hidden border border-neutral-700 group"><img src={typeof img === 'string' ? img : URL.createObjectURL(img)} className="w-full h-full object-cover" alt="" /><button type="button" onClick={() => setImages(images.filter((_, i) => i !== idx))} className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"><Trash2 size={14} className="text-white" /></button></div>
                  ))}
                  <button type="button" onClick={() => fileRef.current.click()} className="w-20 h-20 rounded-lg border-2 border-dashed border-neutral-800 flex items-center justify-center text-neutral-600 hover:text-amber-500 transition"><Plus size={20} /></button>
                  <input type="file" ref={fileRef} multiple accept="image/*" className="hidden" onChange={e => setImages([...images, ...Array.from(e.target.files)])} />
                </div>
              </div>
              <div><label className="block text-neutral-500 text-xs tracking-widest uppercase mb-3">行程描述</label><textarea required value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={4} className="w-full bg-neutral-800 border border-neutral-700 rounded-xl p-4 text-sm text-white focus:border-amber-500 outline-none transition resize-none" /></div>
              <div><label className="block text-neutral-500 text-xs tracking-widest uppercase mb-3">特色規格 (每行一項)</label><textarea value={form.specs} onChange={e => setForm({ ...form, specs: e.target.value })} rows={3} className="w-full bg-neutral-800 border border-neutral-700 rounded-xl p-4 text-sm text-white focus:border-amber-500 outline-none transition resize-none" /></div>
              <button disabled={submitting} type="submit" className="w-full py-4 bg-amber-500 text-black rounded-xl text-sm font-bold hover:bg-amber-400 transition disabled:opacity-50 shadow-xl shadow-amber-500/20">{submitting ? '同步中...' : editing ? '確認更新' : '確認發佈'}</button>
            </form>
          </div>
        </div>
      )}

      {showCategoryForm && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[70] p-4">
          <div className="bg-neutral-900 border border-neutral-700 rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl animate-in zoom-in duration-300">
            <div className="p-6 border-b border-neutral-800 flex justify-between items-center"><h3 className="text-xl text-white font-serif tracking-widest">{catForm.id ? '編輯地區內容' : '新增地區'}</h3><button onClick={() => setShowCategoryForm(false)}><X size={24} className="text-neutral-500 hover:text-white" /></button></div>
            <form onSubmit={handleAddCategory} className="p-8 space-y-6 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-neutral-500 text-xs tracking-widest uppercase mb-3">標籤 ID</label><input required value={catForm.value} onChange={e => setCatForm({ ...catForm, value: e.target.value.toLowerCase().replace(/\s+/g, '_') })} className="w-full bg-neutral-800 border border-neutral-700 rounded-xl p-4 text-sm text-white outline-none" /></div>
                <div><label className="block text-neutral-500 text-xs tracking-widest uppercase mb-3">地區名稱</label><input required value={catForm.label} onChange={e => setCatForm({ ...catForm, label: e.target.value })} className="w-full bg-neutral-800 border border-neutral-700 rounded-xl p-4 text-sm text-white outline-none" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-neutral-500 text-xs tracking-widest uppercase mb-3">副標題</label><input value={catForm.subtitle} onChange={e => setCatForm({ ...catForm, subtitle: e.target.value })} className="w-full bg-neutral-800 border border-neutral-700 rounded-xl p-4 text-sm text-white outline-none" /></div>
                <div><label className="block text-neutral-500 text-xs tracking-widest uppercase mb-3">排序 (越小越前)</label><input type="number" value={catForm.order} onChange={e => setCatForm({ ...catForm, order: parseInt(e.target.value) || 0 })} className="w-full bg-neutral-800 border border-neutral-700 rounded-xl p-4 text-sm text-white outline-none" /></div>
              </div>
              <div><label className="block text-neutral-500 text-xs tracking-widest uppercase mb-3">封面圖片</label>
                <div className="flex items-center gap-4">
                  <div className="w-24 h-24 bg-neutral-800 rounded-xl border border-neutral-700 overflow-hidden flex items-center justify-center">{catFile ? <img src={URL.createObjectURL(catFile)} className="w-full h-full object-cover" /> : (catForm.image ? <img src={catForm.image} className="w-full h-full object-cover" /> : <Plus className="text-neutral-600" />)}</div>
                  <button type="button" onClick={() => catFileRef.current.click()} className="px-4 py-2 bg-neutral-800 border border-neutral-700 text-neutral-300 rounded-lg text-xs">選擇圖片</button>
                  <input type="file" ref={catFileRef} accept="image/*" className="hidden" onChange={e => setCatFile(e.target.files[0])} />
                </div>
              </div>
              <div><label className="block text-neutral-500 text-xs tracking-widest uppercase mb-3">地區詳細描述</label><textarea value={catForm.description} onChange={e => setCatForm({ ...catForm, description: e.target.value })} rows={4} className="w-full bg-neutral-800 border border-neutral-700 rounded-xl p-4 text-sm text-white outline-none resize-none" /></div>
              <div className="flex gap-3 pt-4">
                {catForm.id && <button type="button" onClick={() => handleDeleteCategory(catForm)} className="flex-1 py-4 bg-red-500/10 text-red-500 border border-red-500/20 rounded-xl font-bold hover:bg-red-500 hover:text-white transition">刪除此地區</button>}
                <button type="submit" disabled={uploadingCat} className="flex-[2] py-4 bg-white text-black rounded-xl font-bold hover:bg-neutral-200 transition disabled:opacity-50">{uploadingCat ? '同步中...' : catForm.id ? '更新地區內容' : '確認建立'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
