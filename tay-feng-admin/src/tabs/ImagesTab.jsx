import React, { useState, useEffect, useRef, useCallback } from 'react';
import { collection, onSnapshot, addDoc, deleteDoc, doc, query, orderBy, setDoc, getDoc } from 'firebase/firestore';
import { db, storage } from '../firebase.js';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Loader2, Upload, Trash2, ImageIcon, Info, X, Eye, Check, Scissors, Rocket } from 'lucide-react';
import Cropper from 'react-easy-crop';
import getCroppedImg from '../utils/cropImage.js';

const SECTIONS = [
  { value: 'hero', label: '首頁Hero' },
  { value: 'fleet', label: '科技園區車隊' },
  { value: 'tours_banner', label: '選擇行程Banner' },
  { value: 'mainland_banner', label: '奢華小團Banner' },
  { value: 'dprk_banner', label: '朝鮮情報' },
  { value: 'dprk_intel', label: '情報考察' },
  { value: 'dprk_golf', label: '高爾夫' },
  { value: 'dprk_marathon', label: '馬拉松' },
  { value: 'other', label: '其他' },
];

export default function ImagesTab({ user }) {
  const [data, setData] = useState([]);
  const [frontendImages, setFrontendImages] = useState({});
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [section, setSection] = useState('hero');
  const [dragOver, setDragOver] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [deploying, setDeploying] = useState(false);
  const [previewInfo, setPreviewInfo] = useState(null);
  const fileRef = useRef(null);

  // Cropper State
  const [imageToCrop, setImageToCrop] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [croppingFileName, setCroppingFileName] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'site_images'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, snap => {
      setData(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, () => setLoading(false));

    const unsubFrontend = onSnapshot(doc(db, 'settings', 'frontend_images'), docSnap => {
      if (docSnap.exists()) {
        setFrontendImages(docSnap.data());
      }
    });

    return () => { unsub(); unsubFrontend(); };
  }, []);

  const logActivity = async (action, details = "") => {
    try {
      await addDoc(collection(db, 'activity_logs'), {
        userEmail: user?.email || '未知使用者',
        userId: user?.uid || '',
        action,
        details,
        tab: '圖片管理',
        createdAt: Date.now()
      });
    } catch (err) { console.error('Logging failed:', err); }
  };

  const onCropComplete = useCallback((_croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const processFiles = async (files) => {
    if (!files || files.length === 0) return;
    
    if (files.length === 1) {
      // Single file: show cropper
      const file = files[0];
      setCroppingFileName(file.name);
      const reader = new FileReader();
      reader.addEventListener('load', () => setImageToCrop(reader.result));
      reader.readAsDataURL(file);
    } else {
      // Multiple files: bulk upload without cropping
      setUploading(true);
      try {
        for (const file of Array.from(files)) {
          if (!file.type.startsWith('image/')) continue;
          
          const storageRef = ref(storage, `site_images/${Date.now()}_${file.name}`);
          await uploadBytes(storageRef, file);
          const imageUrl = await getDownloadURL(storageRef);

          // Get image dimensions for record
          const img = new Image();
          img.src = URL.createObjectURL(file);
          await new Promise(r => img.onload = r);

          await addDoc(collection(db, 'site_images'), {
            section, imageUrl, fileName: file.name,
            width: img.width, height: img.height,
            size: file.size, createdAt: Date.now(),
          });
        }
        await logActivity('批量上傳', `在「${SECTIONS.find(s => s.value === section)?.label}」分類上傳了 ${files.length} 張圖片`);
        alert(`成功批量上傳 ${files.length} 張圖片！`);
      } catch (err) {
        console.error('Bulk upload error:', err);
        alert('部分圖片上傳失敗');
      }
      setUploading(false);
    }
  };

  const uploadCroppedImage = async () => {
    if (!imageToCrop || !croppedAreaPixels) return;
    setUploading(true);
    try {
      const croppedFile = await getCroppedImg(imageToCrop, croppedAreaPixels, croppingFileName);
      
      const storageRef = ref(storage, `site-images/${Date.now()}_${croppingFileName}`);
      await uploadBytes(storageRef, croppedFile);
      const imageUrl = await getDownloadURL(storageRef);

      await addDoc(collection(db, 'site_images'), {
        section, imageUrl, fileName: croppingFileName,
        width: croppedAreaPixels.width, height: croppedAreaPixels.height,
        size: croppedFile.size, createdAt: Date.now(),
      });
      await logActivity('上傳圖片', `在「${SECTIONS.find(s => s.value === section)?.label}」分類上傳了 ${croppingFileName}`);
      setImageToCrop(null);
    } catch (err) {
      console.error('Upload error:', err);
      alert('上傳失敗：' + err.message);
    }
    setUploading(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    processFile(file);
  };

  const handleDelete = async (item) => {
    if (confirm('確認刪除此圖片？')) {
      await deleteDoc(doc(db, 'site_images', item.id));
      await logActivity('刪除圖片', `刪除了「${SECTIONS.find(s => s.value === item.section)?.label}」分類中的 ${item.fileName}`);
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleDeploySelected = async () => {
    if (selectedIds.length === 0) return alert('請先點擊圖片選取要部署的順序');
    setDeploying(true);
    try {
      const selectedImages = selectedIds.map(id => data.find(item => item.id === id).imageUrl);
      await setDoc(doc(db, 'settings', 'frontend_images'), {
        [section]: selectedImages.length === 1 ? selectedImages[0] : selectedImages
      }, { merge: true });
      const sectionLabel = SECTIONS.find(s => s.value === section).label;
      await logActivity('部署前端', `將 ${selectedIds.length} 張圖片部署至 ${sectionLabel}`);
      alert(`已成功將 ${selectedIds.length} 張圖片按順序部署至 ${sectionLabel}！`);
      setSelectedIds([]);
    } catch (err) { console.error(err); alert('部署失敗'); }
    setDeploying(false);
  };

  const formatSize = (bytes) => bytes > 1024 * 1024 ? (bytes / 1024 / 1024).toFixed(1) + ' MB' : (bytes / 1024).toFixed(0) + ' KB';

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-amber-400" /></div>;

  return (
    <div>
      <h2 className="text-xl font-serif text-white mb-1 tracking-widest">圖片管理</h2>
      <p className="text-neutral-500 text-xs mb-8">上傳或拖拉圖片，會自動偵測並顯示像素大小</p>

      {/* Section selector & Deploy Action */}
      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <div className="flex gap-2 flex-wrap">
          {SECTIONS.map(s => (
            <button key={s.value} onClick={() => { setSection(s.value); setSelectedIds([]); }}
              className={`px-4 py-1.5 rounded-full text-xs transition ${section === s.value ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'text-neutral-500 border border-neutral-800 hover:text-neutral-300'}`}>
              {s.label}
            </button>
          ))}
        </div>
        
        {selectedIds.length > 0 && (
          <button onClick={handleDeploySelected} disabled={deploying}
            className="flex items-center gap-2 px-6 py-2 bg-amber-500 text-black rounded-full text-sm font-bold hover:bg-amber-400 transition animate-bounce-subtle">
            {deploying ? <Loader2 size={16} className="animate-spin" /> : <Rocket size={16} />}
            按選定順序部署至前端 ({selectedIds.length})
          </button>
        )}
      </div>

      {/* Drop Zone */}
      <div className={`border-2 border-dashed rounded-xl p-12 text-center mb-8 transition cursor-pointer
        ${dragOver ? 'border-amber-500 bg-amber-500/5' : 'border-neutral-700 hover:border-neutral-500'}`}
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}>
        <input ref={fileRef} type="file" accept="image/*" multiple className="hidden"
          onChange={e => processFiles(e.target.files)} />
        {uploading ? (
          <Loader2 size={32} className="mx-auto animate-spin text-amber-400 mb-3" />
        ) : (
          <Upload size={32} className="mx-auto text-neutral-600 mb-3" />
        )}
        <p className="text-neutral-400 text-sm">{uploading ? '上傳中...' : '拖拉圖片至此處，或點擊選擇檔案'}</p>
        <p className="text-neutral-600 text-xs mt-2">上傳後分類至「{SECTIONS.find(s => s.value === section)?.label}」</p>
      </div>

      {/* Recommended Sizes */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-4 mb-8 flex items-start gap-3">
        <Info size={16} className="text-amber-500 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-neutral-500 leading-relaxed">
          <strong className="text-neutral-300">建議圖片尺寸：</strong><br />
          Hero 主視覺：1920×1080px 以上 ｜ 行程卡片：800×600px ｜ Banner：1600×900px
        </div>
      </div>

      {/* Image Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.filter(item => item.section === section).map(item => {
          const isDeployed = Array.isArray(frontendImages[item.section]) 
            ? frontendImages[item.section].includes(item.imageUrl)
            : frontendImages[item.section] === item.imageUrl;
          const selectIndex = selectedIds.indexOf(item.id);
          
          return (
            <div key={item.id} onClick={() => toggleSelect(item.id)}
              className={`bg-neutral-900 border rounded-lg overflow-hidden group transition-all cursor-pointer relative
                ${selectIndex !== -1 ? 'border-amber-500 ring-2 ring-amber-500/30 scale-[0.98]' : isDeployed ? 'border-amber-500/50' : 'border-neutral-800 hover:border-neutral-700'}`}>
              
              <div className="relative aspect-video bg-neutral-800">
                <img src={item.imageUrl} alt="" className="w-full h-full object-cover" />
                
                {/* Selection Order Badge */}
                {selectIndex !== -1 && (
                  <div className="absolute top-2 left-2 w-6 h-6 bg-amber-500 text-black rounded-full flex items-center justify-center font-bold text-xs shadow-xl z-20">
                    {selectIndex + 1}
                  </div>
                )}

                {isDeployed && (
                  <div className="absolute top-2 right-2 bg-green-500 text-white px-2 py-0.5 rounded text-[10px] font-bold shadow-lg flex items-center gap-1 z-10">
                    <Check size={10} /> 網頁已發佈
                  </div>
                )}
                <div className="absolute top-2 left-2 bg-black/70 px-2 py-1 rounded text-[10px] text-amber-400 backdrop-blur-sm">
                  {item.width}×{item.height}px
                </div>
                <div className="absolute top-2 right-2 flex gap-1">
                  <button onClick={() => setPreviewInfo(item.imageUrl)}
                    className="p-1.5 bg-black/70 rounded text-neutral-400 hover:text-white transition backdrop-blur-sm" title="預覽效果">
                    <Eye size={14} />
                  </button>
                  <button onClick={() => handleDelete(item)}
                    className="p-1.5 bg-black/70 rounded text-neutral-400 hover:text-red-400 transition backdrop-blur-sm" title="刪除圖片">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <div className="p-3">
                <div className="flex justify-between items-start mb-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-neutral-400 text-xs truncate font-medium">{item.fileName}</p>
                    <p className="text-[10px] text-neutral-600 mt-0.5">{SECTIONS.find(s => s.value === item.section)?.label || item.section}</p>
                  </div>
                  <span className="text-[10px] text-neutral-700 bg-neutral-800 px-1.5 py-0.5 rounded ml-2 shrink-0">{formatSize(item.size || 0)}</span>
                </div>
                <button 
                  onClick={() => handleDeploy(item)}
                  disabled={isDeployed}
                  className={`w-full py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition
                    ${isDeployed 
                      ? 'bg-neutral-800 text-neutral-600 cursor-not-allowed' 
                      : 'bg-amber-500/10 text-amber-500 hover:bg-amber-500 hover:text-black'}`}>
                  <Rocket size={14} /> {isDeployed ? '已套用至網頁' : '部署至前端網頁'}
                </button>
              </div>
            </div>
          );
        })}
        {data.length === 0 && (
          <div className="col-span-3 text-center py-12 text-neutral-600 text-sm flex flex-col items-center gap-3">
            <ImageIcon size={32} className="text-neutral-700" />
            尚無圖片，請拖拉或上傳。
          </div>
        )}
      </div>

      {/* Cropper Modal */}
      {imageToCrop && (
        <div className="fixed inset-0 bg-black/95 flex items-center justify-center z-[60] p-4">
          <div className="bg-neutral-900 border border-neutral-700 rounded-xl max-w-4xl w-full flex flex-col h-[85vh]">
            <div className="p-4 border-b border-neutral-800 flex justify-between items-center">
              <div>
                <h3 className="text-white font-medium">調整圖片範圍</h3>
                <p className="text-neutral-500 text-[10px]">拖曳圖片位置、滾動滑鼠縮放</p>
              </div>
              <button onClick={() => setImageToCrop(null)} className="text-neutral-500 hover:text-white"><X size={20} /></button>
            </div>
            <div className="flex-1 relative bg-[#0a0a0a]">
              <Cropper
                image={imageToCrop}
                crop={crop}
                zoom={zoom}
                aspect={16 / 9}
                onCropChange={setCrop}
                onCropComplete={onCropComplete}
                onZoomChange={setZoom}
              />
            </div>
            <div className="p-6 bg-neutral-900 border-t border-neutral-800">
              <div className="flex items-center gap-6 mb-6">
                <div className="flex-1">
                  <label className="block text-[10px] text-neutral-500 uppercase tracking-widest mb-2">縮放比例</label>
                  <input
                    type="range"
                    value={zoom}
                    min={1}
                    max={3}
                    step={0.1}
                    aria-labelledby="Zoom"
                    onChange={(e) => setZoom(e.target.value)}
                    className="w-full accent-amber-500"
                  />
                </div>
                <div className="px-4 py-2 bg-neutral-800 rounded border border-neutral-700 text-amber-500 text-xs font-mono">
                  {Math.round(zoom * 100)}%
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setImageToCrop(null)} className="flex-1 py-3 border border-neutral-700 text-neutral-400 rounded-lg hover:text-white transition text-sm">取消</button>
                <button 
                  onClick={uploadCroppedImage}
                  disabled={uploading}
                  className="flex-1 py-3 bg-amber-500 text-black font-bold rounded-lg hover:bg-amber-400 transition text-sm flex items-center justify-center gap-2">
                  {uploading ? <Loader2 className="animate-spin" size={18} /> : <Scissors size={18} />}
                  確認裁切並上傳
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewInfo && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-8" onClick={() => setPreviewInfo(null)}>
          <div className="relative w-full max-w-5xl aspect-[21/9] rounded-xl overflow-hidden border border-neutral-700 shadow-2xl" onClick={e => e.stopPropagation()}>
            <img src={previewInfo} className="absolute inset-0 w-full h-full object-cover" alt="Preview" />
            <div className="absolute inset-0 bg-black/40"></div>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <h1 className="text-4xl md:text-5xl lg:text-6xl text-white font-serif tracking-widest drop-shadow-lg mb-6">太豐前端版面預覽</h1>
              <p className="text-white/80 tracking-[0.2em] max-w-2xl text-sm drop-shadow">這是圖片套用至前端網頁後的實際排版效果展示</p>
            </div>
            <button onClick={() => setPreviewInfo(null)} className="absolute top-4 right-4 text-white/50 hover:text-white transition bg-black/50 p-2 rounded-full backdrop-blur-sm">
              <X size={20} />
            </button>
          </div>
          <div className="absolute bottom-8 text-neutral-500 text-sm tracking-widest">點擊空白處關閉</div>
        </div>
      )}
    </div>
  );
}
