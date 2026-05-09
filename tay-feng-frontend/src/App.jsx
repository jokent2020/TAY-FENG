import React, { useState, useEffect, useMemo } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck, Compass, Lock, Menu, X, ArrowLeft, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, onSnapshot, addDoc, query, orderBy, doc } from 'firebase/firestore';

// --- Firebase Initialization ---
// 這裡處理所有的後端資料庫連線，符合技術賦能的 Serverless 架構
const fallbackConfig = {
  projectId: "tayfeng-travel",
  appId: "1:71538903356:web:2e49e273bc06f62e997639",
  storageBucket: "tayfeng-travel.firebasestorage.app",
  apiKey: "AIzaSyAaFhTOOOl5O54cFsEHeJxunr73ftxZ-BU",
  authDomain: "tayfeng-travel.firebaseapp.com",
  messagingSenderId: "71538903356"
};

let firebaseConfig = fallbackConfig;
try {
  if (typeof __firebase_config !== 'undefined' && __firebase_config !== '{}') {
    firebaseConfig = JSON.parse(__firebase_config);
  }
} catch (e) {
  console.warn("Using fallback Firebase config");
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

const AppContent = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  
  // Get current page from path for legacy compatibility if needed
  const currentPage = useMemo(() => {
    const path = location.pathname;
    if (path === '/about') return 'b2b';
    if (path === '/overseas') return 'tours';
    if (path === '/domestic') return 'mainland';
    if (path === '/news') return 'dprk';
    return 'home';
  }, [location.pathname]);
  const [toursData, setToursData] = useState([]);
  const [categories, setCategories] = useState([]);
  const [mainlandToursData, setMainlandToursData] = useState([]);
  const [mainlandCategories, setMainlandCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [siteReady, setSiteReady] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  const [homeSettings, setHomeSettings] = useState({
    heroTitle: '重塑旅遊的規格與美學',
    heroSubtitle: '專為高淨值客群與頂尖企業打造的跨界旅遊解決方案',
    sections: [
      { id: 'b2b', title: '集團介紹', subtitle: 'CORPORATE FLEET', link: 'b2b', image: '', modules: [] },
      { id: 'tours', title: '國外旅遊', subtitle: 'GLOBAL TOURS', link: 'tours', image: '', modules: [] },
      { id: 'mainland', title: '國內旅遊', subtitle: 'MAINLAND LUXURY', link: 'mainland', image: '', modules: [] },
      { id: 'dprk', title: '朝鮮情報', subtitle: 'DPRK INTEL', link: 'dprk', image: '', modules: [] }
    ],
    specTitle: '探索行程規格',
    specSubtitle: 'EXPLORE SPECIFICATIONS',
    specLink: 'tours',
    specButtonStyle: 'semi',
    brandLogo: ''
  });
  const [footerSettings, setFooterSettings] = useState({
    title: '太豐 T/S',
    slogan: '技術賦能 ‧ 美學優先 ‧ 實踐導向',
    copyright: '© 2026 TAY-FENG TRAVEL & STRATEGY. ALL RIGHTS RESERVED.'
  });
  const [consultationSettings, setConsultationSettings] = useState({
    link: 'https://lin.ee/XpaMnDS',
    qrCode: '/line-qr.png'
  });
  const [b2bSettings, setB2bSettings] = useState({
    title: '戰略級運力保障',
    subtitle: 'Corporate Fleet & Solutions',
    blocks: [{ id: 'main', title: '戰略級運力保障', description: '我們深知，科學園區與大型企業的每一次出行，都關乎企業形象與效率。太豐集團以自有頂級車隊為底盤，為科技廠區構築堅不可摧的運力保障。', image: '', layout: 'left' }],
    modules: ['常態性科技廠區交通車接駁', '千人級別企業員工旅遊吞吐能力', '高管商務視察與貴賓接待車隊']
  });
  
  const [siteImages, setSiteImages] = useState(() => {
    const cached = localStorage.getItem('site_images_cache');
    const defaults = {
      hero: "", fleet: "", tours_banner: "", mainland_banner: "", dprk_banner: "", 
      nea: "", sea: "", eu: "", 
      xinjiang: "", guizhou: "", yunnan: "", chongqing: "", 
      dprk: "", dprk_intel: "", dprk_golf: "", dprk_marathon: "", other: ""
    };
    return cached ? { ...defaults, ...JSON.parse(cached) } : defaults;
  });

  const images = siteImages; // Alias for backward compatibility throughout the code
  
  // --- Auth & Backend Connection ---
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          // signInAnonymously is currently restricted in Firebase Console
          console.log("Auth: Public Access Mode");
        }
      } catch (error) {
        console.warn("Auth Notice (Anonymous login disabled or restricted):", error.code);
        // This is non-fatal if Firestore rules allow public read
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // --- Fetch Tours Data (Public) ---
  useEffect(() => {
    // Fetch regular data
    const unsubCats = onSnapshot(query(collection(db, 'tour_categories'), orderBy('order', 'asc')), (snap) => {
      setCategories(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const safeSort = (a, b) => {
      if (!a || !b) return 0;
      const orderA = Number(a.order ?? 999);
      const orderB = Number(b.order ?? 999);
      if (orderA !== orderB) return orderA - orderB;
      
      const getTime = (val) => {
        if (!val) return 0;
        if (typeof val.toMillis === 'function') return val.toMillis();
        if (typeof val === 'number') return val;
        const d = new Date(val);
        return isNaN(d.getTime()) ? 0 : d.getTime();
      };
      return getTime(b.createdAt) - getTime(a.createdAt);
    };

    const unsubTours = onSnapshot(collection(db, 'tours'), (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setToursData(docs.sort(safeSort));
      setIsLoading(false);
    });

    // Fetch mainland data
    const unsubMainlandCats = onSnapshot(query(collection(db, 'mainland_categories'), orderBy('order', 'asc')), (snap) => {
      setMainlandCategories(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const unsubMainlandTours = onSnapshot(collection(db, 'mainland_tours'), (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMainlandToursData(docs.sort(safeSort));
    });

    const unsubImages = onSnapshot(doc(db, 'settings', 'frontend_images'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setSiteImages(prev => ({ ...prev, ...data }));
        localStorage.setItem('site_images_cache', JSON.stringify(data));
      }
    });

    const unsubHome = onSnapshot(doc(db, 'settings', 'homepage'), (docSnap) => {
      if (docSnap.exists()) {
        try {
          const data = docSnap.data();
          if (data) {
            setHomeSettings(prev => ({ 
              ...prev, 
              ...data,
              sections: Array.isArray(data.sections) ? data.sections : prev.sections
            }));
          }
        } catch (e) {
          console.error("Home Settings Parse Error:", e);
        }
      }
      setSiteReady(true);
    }, (err) => {
      console.error("Home Settings Snapshot Error:", err);
      setSiteReady(true); // Proceed anyway
    });

    // Fallback timer to prevent permanent loading screen
    const timer = setTimeout(() => {
      setSiteReady(true);
    }, 3000);

    const unsubB2B = onSnapshot(doc(db, 'settings', 'b2b'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data) setB2bSettings(prev => ({ ...prev, ...data }));
      }
    });
    
    const unsubFooter = onSnapshot(doc(db, 'settings', 'footer'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data) setFooterSettings(prev => ({ ...prev, ...data }));
      }
    });
    const unsubConsult = onSnapshot(doc(db, 'settings', 'consultation'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data) setConsultationSettings(prev => ({ ...prev, ...data }));
      }
    });

    return () => {
      clearTimeout(timer);
      unsubTours(); unsubImages(); unsubCats();
      unsubMainlandTours(); unsubMainlandCats(); unsubHome(); unsubB2B();
      unsubFooter(); unsubConsult();
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setIsMenuOpen(false);
  }, [location.pathname]);

  // (Removed static images object since it's now dynamically managed in state)

  const Navigation = () => {
    const [isVisible, setIsVisible] = useState(true);
    const [lastScrollY, setLastScrollY] = useState(0);

    useEffect(() => {
      const handleScroll = () => {
        const currentScrollY = window.scrollY;
        if (window.innerWidth < 768) {
          if (currentScrollY > lastScrollY && currentScrollY > 50) {
            setIsVisible(false);
          } else {
            setIsVisible(true);
          }
        } else {
          setIsVisible(true);
        }
        setLastScrollY(currentScrollY);
      };

      window.addEventListener('scroll', handleScroll, { passive: true });
      return () => window.removeEventListener('scroll', handleScroll);
    }, [lastScrollY]);

    return (
      <nav className={`fixed w-full z-50 transition-transform duration-300 bg-[#FDFBF7]/90 backdrop-blur-md border-b border-stone-200/50 ${isVisible ? 'translate-y-0' : '-translate-y-full'}`}>
        <div className="max-w-7xl mx-auto px-6 py-2 md:py-3 flex justify-between items-center">
          <div 
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => navigate('/')}
          >
            {homeSettings.brandLogo && (
              <img src={homeSettings.brandLogo} alt="Logo" className="w-7 h-7 rounded-sm object-cover" />
            )}
            <div className="text-base md:text-lg font-serif tracking-widest text-stone-900 flex items-baseline">
              太豐旅行社 <span className="text-stone-400 text-[10px] md:text-xs tracking-widest ml-2 md:ml-3 font-sans uppercase">TAY-FENG Travel Service</span>
            </div>
          </div>
          <div className="hidden md:flex items-center space-x-8 text-sm tracking-widest text-stone-500">
            <Link to="/about" className={`hover:text-stone-900 transition-colors ${currentPage === 'b2b' ? 'text-stone-900 font-medium' : ''}`}>集團介紹</Link>
            <Link to="/overseas" className={`hover:text-stone-900 transition-colors ${currentPage === 'tours' ? 'text-stone-900 font-medium' : ''}`}>國外旅遊</Link>
            <Link to="/domestic" className={`hover:text-stone-900 transition-colors ${currentPage === 'mainland' ? 'text-stone-900 font-medium' : ''}`}>國內旅遊</Link>
            <Link to="/news" className={`hover:text-stone-900 transition-colors ${currentPage === 'dprk' ? 'text-stone-900 font-medium' : ''}`}>朝鮮情報</Link>
          </div>
          <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="md:hidden text-stone-600">
            {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        
        {isMenuOpen && (
          <div className="md:hidden bg-[#FDFBF7] border-b border-stone-200 px-6 py-4 flex flex-col space-y-4 shadow-lg absolute w-full top-full left-0">
             <Link to="/about" onClick={() => setIsMenuOpen(false)} className="text-left text-stone-600 tracking-widest py-2 border-b border-stone-100">集團介紹</Link>
             <Link to="/overseas" onClick={() => setIsMenuOpen(false)} className="text-left text-stone-600 tracking-widest py-2 border-b border-stone-100">國外旅遊</Link>
             <Link to="/domestic" onClick={() => setIsMenuOpen(false)} className="text-left text-stone-600 tracking-widest py-2 border-b border-stone-100">國內旅遊</Link>
             <Link to="/news" onClick={() => setIsMenuOpen(false)} className="text-left text-stone-600 tracking-widest py-2 border-b border-stone-100">朝鮮情報</Link>
          </div>
        )}
      </nav>
    );
  };

  const PageBanner = ({ title, subtitle, image }) => (
    <div className="relative h-[60vh] min-h-[400px] w-full overflow-hidden flex items-center justify-center bg-stone-900">
      <div className="absolute inset-0 z-0">
        <DynamicImage src={image} alt={title} className="w-full h-full opacity-60" />
      </div>
      <div className="relative z-10 text-center px-6 animate-in fade-in slide-in-from-bottom-8 duration-1000">
        <h1 className="text-4xl md:text-6xl font-serif text-[#FDFBF7] mb-4 tracking-[0.2em] drop-shadow-2xl">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm md:text-lg text-stone-200 font-light tracking-[0.3em] uppercase">
            {subtitle}
          </p>
        )}
      </div>
      <div className="absolute bottom-0 left-0 w-full h-24 bg-gradient-to-t from-[#FDFBF7] to-transparent z-20"></div>
    </div>
  );

  const DynamicImage = ({ src, alt, className = "" }) => {
    const [index, setIndex] = useState(0);
    const isArray = Array.isArray(src) && src.length > 0;
    const images = isArray ? src : (src ? [src] : []);

    useEffect(() => {
      if (images.length <= 1) return;
      const timer = setInterval(() => {
        setIndex(prev => (prev + 1) % images.length);
      }, 3000);
      return () => clearInterval(timer);
    }, [images.length]);

    if (images.length === 0) return <div className={`bg-stone-50 animate-pulse ${className}`} />;

    return (
      <div className={`relative overflow-hidden group/slider ${className}`}>
        <div className="flex h-full transition-transform duration-700 ease-in-out" 
          style={{ transform: `translateX(-${index * 100}%)` }}>
          {images.map((img, i) => (
            <img key={i} src={img} alt={alt} className="w-full h-full object-cover shrink-0" />
          ))}
        </div>
        
        {images.length > 1 && (
          <>
            <button onClick={(e) => { e.stopPropagation(); setIndex(prev => (prev - 1 + images.length) % images.length); }}
              className="absolute left-10 top-1/2 -translate-y-1/2 bg-black/20 hover:bg-black/40 text-white p-2.5 rounded-full backdrop-blur-sm transition-opacity opacity-0 group-hover/slider:opacity-100 z-20">
              <ChevronLeft size={18} />
            </button>
            <button onClick={(e) => { e.stopPropagation(); setIndex(prev => (prev + 1) % images.length); }}
              className="absolute right-10 top-1/2 -translate-y-1/2 bg-black/20 hover:bg-black/40 text-white p-2.5 rounded-full backdrop-blur-sm transition-opacity opacity-0 group-hover/slider:opacity-100 z-20">
              <ChevronRight size={18} />
            </button>
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
              {images.map((_, i) => (
                <div key={i} onClick={(e) => { e.stopPropagation(); setIndex(i); }} 
                  className={`w-1.5 h-1.5 rounded-full transition-all cursor-pointer ${index === i ? 'bg-white w-4' : 'bg-white/40 shadow-sm'}`} />
              ))}
            </div>
          </>
        )}
      </div>
    );
  };

  // --- B2B 科技園區 (A  // --- B2B 科技園區 ---
  const B2BPage = () => (
    <div className="pb-24 min-h-screen">
      <PageBanner title="集團介紹" subtitle={b2bSettings.subtitle} image={images.fleet} />
      <div className="pt-20 px-6 max-w-7xl mx-auto">
        <div className="mb-12">
          <button onClick={() => navigate('/')} className="flex items-center text-stone-400 hover:text-stone-900 transition-colors text-sm tracking-widest">
            <ArrowLeft size={16} className="mr-2"/> 返回大廳
          </button>
        </div>

        <div className="space-y-24">
          {(b2bSettings.blocks || []).map((block, idx) => (
            <div 
              key={block.id} 
              className={`flex flex-col ${block.layout === 'right' ? 'md:flex-row-reverse' : 'md:flex-row'} gap-16 items-center animate-in fade-in slide-in-from-bottom-4 duration-1000`}
              style={{ animationDelay: `${idx * 200}ms` }}
            >
              <div className="w-full md:w-1/2 relative bg-stone-100 aspect-[4/3] overflow-hidden shadow-sm flex">
                <DynamicImage src={block.image || images.fleet} alt={block.title} className="w-full h-full" />
                <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-md px-3 py-1 text-[10px] tracking-widest text-stone-800 flex items-center uppercase">
                  SECTION {idx + 1}
                </div>
              </div>
              <div className="w-full md:w-1/2 md:px-8">
                <div className="w-10 h-10 border border-[#C5A880] rounded-full flex items-center justify-center mb-6 text-[#C5A880]">
                  <span className="text-xs font-serif">{idx + 1}</span>
                </div>
                <h1 className="text-3xl font-serif text-stone-900 mb-6 tracking-wider">{block.title || '新內容區塊'}</h1>
                <p className="text-stone-500 font-light leading-relaxed text-sm tracking-wide whitespace-pre-wrap mb-8">
                  {block.description || '請在後台輸入描述文字...'}
                </p>
                {block.modules && block.modules.length > 0 && (
                  <ul className="space-y-3">
                    {block.modules.map((mod, mIdx) => (
                      <li key={mIdx} className="flex items-center text-xs text-stone-500 font-light tracking-wide">
                        <div className="w-1 h-1 rounded-full bg-[#C5A880] mr-3 shrink-0"></div>
                        {mod}
                      </li>
                    ))}
                  </ul>
                )}
                {block.buttonEnabled && (
                  <div style={{ transform: `scale(${(block.buttonScale ?? 100) / 100})`, transformOrigin: 'left center' }} className="mt-8">
                    <button 
                      onClick={() => {
                        if (block.buttonLink && block.buttonLink.startsWith('http')) {
                          window.open(block.buttonLink, '_blank');
                        } else {
                          navigate(block.buttonLink === 'b2b' ? '/about' : 
                                  block.buttonLink === 'tours' ? '/overseas' : 
                                  block.buttonLink === 'mainland' ? '/domestic' : 
                                  block.buttonLink === 'dprk' ? '/news' : '/');
                        }
                      }} 
                      style={{
                        paddingLeft: `${block.buttonPadX ?? 32}px`,
                        paddingRight: `${block.buttonPadX ?? 32}px`,
                        paddingTop: `${block.buttonPadY ?? 16}px`,
                        paddingBottom: `${block.buttonPadY ?? 16}px`
                      }}
                      className="group transition-all duration-700 flex flex-col items-start border border-stone-200 hover:border-[#9A7B4F] shadow-sm hover:shadow-md rounded-xl bg-white hover:bg-stone-50"
                    >
                      <span className="text-lg font-serif tracking-[0.2em] mb-1 text-stone-800 group-hover:text-[#9A7B4F] transition-colors">{block.buttonTitle || '探索更多'}</span>
                      <span className="text-[10px] tracking-[0.3em] uppercase font-light text-stone-400">
                        {block.buttonSubtitle || 'EXPLORE MORE'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const MainlandPage = () => {
    const [activeTab, setActiveTab] = useState('');
    const [selectedTour, setSelectedTour] = useState(null);
    const [modalImgIdx, setModalImgIdx] = useState(0);

    useEffect(() => {
      if (mainlandCategories.length > 0 && !activeTab) {
        setActiveTab(mainlandCategories[0].value);
      }
    }, [mainlandCategories]);

    useEffect(() => {
      if (!selectedTour) {
        setModalImgIdx(0);
        return;
      }
      const imgs = selectedTour.images || [];
      if (imgs.length <= 1) return;

      const timer = setInterval(() => {
        setModalImgIdx(prev => (prev + 1) % imgs.length);
      }, 4000);
      return () => clearInterval(timer);
    }, [selectedTour]);
    
    const current = mainlandCategories.find(c => c.value === activeTab) || {};

    const openConsult = (tour) => {
      setSelectedTour(null);
      navigate('/'); // Go to home where the form is
      setTimeout(() => {
        const form = document.querySelector('#consultation-form');
        if (form) form.scrollIntoView({ behavior: 'smooth' });
      }, 500);
    };

    return (
      <div className="pb-24 min-h-screen">
        <PageBanner title="國內旅遊" subtitle="Exclusive Mainland Discovery" image={images.mainland_banner} />
        <div className="pt-20 px-6 max-w-7xl mx-auto">
          <div className="flex justify-start md:justify-center space-x-8 md:space-x-12 border-b border-stone-200 mb-16 overflow-x-auto scrollbar-hide px-2">
            {mainlandCategories.map(c => (
              <button key={c.id} onClick={() => setActiveTab(c.value)} className={`pb-4 text-sm tracking-widest whitespace-nowrap shrink-0 transition-colors ${activeTab === c.value ? 'text-[#9A7B4F] border-b-2 border-[#9A7B4F]' : 'text-stone-400 hover:text-stone-600'}`}>
                {c.label}
              </button>
            ))}
            {mainlandCategories.length === 0 && <div className="pb-4 text-stone-400 text-sm tracking-widest shrink-0">載入中...</div>}
          </div>

          <div className="flex flex-col md:flex-row gap-16 items-start mb-24 animate-in fade-in duration-700" key={activeTab}>
            <div className="w-full md:w-5/12 pt-4">
              <h3 className="text-[10px] tracking-widest text-stone-400 uppercase mb-4">{current.subtitle || 'Exclusive Discovery'}</h3>
              <h2 className="text-3xl font-serif text-stone-900 mb-6 tracking-wider">{current.label}</h2>
              <p className="text-stone-500 font-light leading-relaxed mb-10 text-sm tracking-wide">{current.description}</p>
              <div className="bg-white border border-stone-100 p-8 shadow-sm">
                <h4 className="text-stone-800 mb-6 font-medium tracking-wide text-sm">私域專屬服務</h4>
                <ul className="space-y-4 text-sm text-stone-500 font-light tracking-wide">
                  <li className="flex items-center"><ShieldCheck size={14} className="text-[#C5A880] mr-4"/> 專業團隊落地監製</li>
                  <li className="flex items-center"><ShieldCheck size={14} className="text-[#C5A880] mr-4"/> 全程隱私保護對接</li>
                </ul>
              </div>
            </div>
            <div className="w-full md:w-7/12 relative group shadow-sm flex overflow-hidden min-h-[300px]">
               <DynamicImage src={current.image || images.mainland_banner} alt={current.label} className="w-full aspect-[4/3]" />
               <div className="absolute bottom-0 left-0 w-full p-8 bg-gradient-to-t from-black/80 to-transparent flex justify-between items-end text-white z-10">
                  <span className="tracking-widest font-serif text-lg">{current.label} 精選</span>
                  <span className="text-xs tracking-widest opacity-80">{mainlandToursData.filter(t => t.category === activeTab).length} 行程</span>
               </div>
            </div>
          </div>

          <div className="border-t border-stone-200 pt-20">
            <div className="text-center mb-12">
              <h3 className="text-xl font-serif text-stone-900 mb-2 tracking-widest">精選行程列表</h3>
              <p className="text-stone-400 text-xs tracking-widest uppercase">Premium Mainland Tours</p>
            </div>

            {isLoading ? (
              <div className="flex justify-center py-10 text-stone-400"><Loader2 size={24} className="animate-spin"/></div>
            ) : mainlandToursData.filter(t => t.category === activeTab).length === 0 ? (
               <div className="text-center py-10 text-stone-400 font-light text-sm">此區域目前尚無動態行程。</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {mainlandToursData.filter(t => t.category === activeTab).map(tour => (
                  <div key={tour.id} className="group cursor-pointer" onClick={() => setSelectedTour(tour)}>
                    <div className="relative overflow-hidden aspect-[4/3] mb-4 bg-stone-100 shadow-sm">
                      <img src={tour.images?.[0]} alt={tour.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                      <div className="absolute inset-0 bg-stone-900/10 group-hover:bg-transparent transition-colors duration-500"></div>
                    </div>
                    <h3 className="text-lg font-serif text-stone-900 mb-2 group-hover:text-[#9A7B4F] transition-colors">{tour.title}</h3>
                    <p className="text-stone-500 text-xs font-light leading-relaxed line-clamp-2">{tour.description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedTour && (
            <div className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4 md:p-8 backdrop-blur-sm" onClick={() => setSelectedTour(null)}>
              <div className="bg-white max-w-5xl w-full max-h-[90vh] overflow-hidden shadow-2xl relative flex flex-col md:flex-row" onClick={e => e.stopPropagation()}>
                <button onClick={() => setSelectedTour(null)} className="absolute top-4 right-4 text-stone-400 hover:text-stone-900 z-50 bg-white/90 p-2 rounded-full shadow-sm"><X size={20} /></button>
                
                <div className="w-full md:w-1/2 bg-stone-100 flex flex-col relative group/modal-slider">
                  <div className="flex-1 relative overflow-hidden">
                    <div className="flex h-full transition-transform duration-700 ease-in-out" style={{ transform: `translateX(-${modalImgIdx * 100}%)` }}>
                      {(selectedTour.images || []).map((img, idx) => (
                        <img key={idx} src={img} className="w-full h-full shrink-0 object-cover" alt="" />
                      ))}
                    </div>
                    
                    {/* Navigation Arrows */}
                    {(selectedTour.images || []).length > 1 && (
                      <>
                        <button 
                          onClick={(e) => { e.stopPropagation(); setModalImgIdx(prev => (prev - 1 + selectedTour.images.length) % selectedTour.images.length); }}
                          className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/20 hover:bg-black/40 text-white p-2 rounded-full backdrop-blur-sm transition-opacity opacity-60 md:opacity-0 md:group-hover/modal-slider:opacity-100"
                        >
                          <ChevronLeft size={20} />
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); setModalImgIdx(prev => (prev + 1) % selectedTour.images.length); }}
                          className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/20 hover:bg-black/40 text-white p-2 rounded-full backdrop-blur-sm transition-opacity opacity-60 md:opacity-0 md:group-hover/modal-slider:opacity-100"
                        >
                          <ChevronRight size={20} />
                        </button>
                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
                          {selectedTour.images.map((_, i) => (
                            <div key={i} className={`w-1.5 h-1.5 rounded-full transition-all ${modalImgIdx === i ? 'bg-white w-4' : 'bg-white/40'}`} />
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="w-full md:w-1/2 p-8 md:p-12 overflow-y-auto bg-white">
                  <div className="mb-6">
                    <span className="text-[10px] tracking-[0.2em] text-stone-400 uppercase mb-2 block">{mainlandCategories.find(c => c.value === selectedTour.category)?.label || 'PREMIUM LUXURY'}</span>
                    <h2 className="text-2xl font-serif text-stone-900 mb-4 tracking-wider">{selectedTour.title}</h2>
                    <p className="text-stone-500 text-sm font-light leading-relaxed mb-6 whitespace-pre-wrap">{selectedTour.description}</p>
                  </div>
                  <div className="bg-stone-50 p-6 mb-8 rounded">
                    <h4 className="text-[10px] font-bold tracking-[0.2em] uppercase text-stone-400 mb-4 flex items-center"><ShieldCheck size={14} className="mr-2 text-[#C5A880]"/> SPECIFICATIONS</h4>
                    <ul className="space-y-3">{(selectedTour.specs || []).map((spec, idx) => (<li key={idx} className="flex items-start text-xs text-stone-600 font-light"><span className="w-1 h-1 rounded-full bg-[#C5A880] mt-1.5 mr-3 shrink-0"></span>{spec}</li>))}</ul>
                  </div>
                  <button onClick={() => openConsult(selectedTour)} className="w-full bg-stone-900 text-white py-4 tracking-[0.2em] text-[10px] font-bold hover:bg-stone-700 transition-all flex items-center justify-center group">立即預約諮詢 <ChevronRight size={14} className="ml-2 group-hover:translate-x-1 transition-transform" /></button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // --- 朝鮮情報局 ---
  const DPRKPage = () => {
    const [activeTab, setActiveTab] = useState('intel');
    const [newsData, setNewsData] = useState([]);
    const [isLoadingNews, setIsLoadingNews] = useState(true);

    useEffect(() => {
      const q = query(collection(db, 'dprk_news'), orderBy('createdAt', 'desc'));
      const unsub = onSnapshot(q, snap => {
        setNewsData(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })).slice(0, 5));
        setIsLoadingNews(false);
      });
      return () => unsub();
    }, []);
    
    const tabData = {
      intel: { label: '朝鮮情報 (Intelligence)', subtitle: 'DPRK Intelligence & Architecture', title: '朝鮮情報與考察', desc: '作為品牌的靈魂旗艦，我們掌握直達高層的特權資源。這不是一般觀光客的走馬看花，而是針對封閉體制進行的深度政經與結構主義建築美學考察。我們將帶領您透過工程師與藝術家的雙重視角，解構真實的平壤。', specs: ['高層級資源交換與渠道獨佔', '全程極致隱私保護與專屬對接'], image: images.dprk_intel, imgTitle: '平壤建築美學與政商脈絡 5 日', count: '1 / 2' },
      golf: { label: '高爾夫球 (VIP Golf)', subtitle: 'Pyongyang Exclusive Golf', title: '平壤頂級高爾夫', desc: '在世上最神秘的國度揮桿。透過何大哥與朝鮮體育省的深厚資源對接，我們能為您包場平壤高爾夫球場，並提供專屬球僮服務。結合元首級接待標準與商務社交，打造無可取代的極致揮桿體驗。', specs: ['平壤球場 VIP 全包場權限', '直達何大哥與朝鮮高層核心資源'], image: images.dprk_golf, imgTitle: '平壤揮桿與頂級政商 5 日', count: '1 / 2' },
      marathon: { label: '馬拉松 (Marathon)', subtitle: 'Pyongyang Marathon VIP', title: '平壤馬拉松特權', desc: '以金日成體育場十萬人的歡呼聲為起點。我們不僅為您確保稀缺的賽事名額，更提供賽前的專屬醫護諮詢與賽後的頂級溫泉恢復療程，將極限運動轉化為極致尊榮。', specs: ['保證獲取金標賽事 VIP 席次', '賽後專屬溫泉包場恢復療程'], image: images.dprk_marathon, imgTitle: '平壤馬拉松與極致恢復 6 日', count: '1 / 3' }
    };
    const current = tabData[activeTab];

    return (
      <div className="pb-24 min-h-screen">
        <PageBanner title="朝鮮情報局" subtitle="Direct High-Level Access" image={images.dprk_banner} />
        <div className="pt-20 px-6 max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-stone-500 text-xs tracking-wide max-w-xl mx-auto leading-relaxed">
              掌握直達高層的第一手特權資源。<br/>此專區服務僅開放予透過預約諮詢之白名單客戶。
            </p>
          </div>
          <div className="flex justify-start md:justify-center space-x-8 md:space-x-12 border-b border-stone-200 mb-16 overflow-x-auto scrollbar-hide px-2">
            {Object.keys(tabData).map(key => (
              <button key={key} onClick={() => setActiveTab(key)} className={`pb-4 text-sm tracking-widest whitespace-nowrap shrink-0 transition-colors ${activeTab === key ? 'text-[#9A7B4F] border-b-2 border-[#9A7B4F]' : 'text-stone-400 hover:text-stone-600'}`}>
                {tabData[key].label}
              </button>
            ))}
          </div>
          <div className="flex flex-col md:flex-row gap-16 items-start animate-in fade-in duration-700 mb-24" key={activeTab}>
            <div className="w-full md:w-5/12 pt-4">
              <h3 className="text-[10px] tracking-widest text-stone-400 uppercase mb-4">{current.subtitle}</h3>
              <h2 className="text-3xl font-serif text-stone-900 mb-6 tracking-wider">{current.title}</h2>
              <p className="text-stone-500 font-light leading-relaxed mb-10 text-sm tracking-wide">{current.desc}</p>
              <div className="bg-white border border-stone-100 p-8 shadow-sm">
                <h4 className="text-stone-800 mb-6 font-medium tracking-wide text-sm">專屬禮賓權限</h4>
                <ul className="space-y-4 text-sm text-stone-500 font-light tracking-wide">
                  <li className="flex items-center"><Lock size={14} className="text-[#C5A880] mr-4"/> {current.specs[0]}</li>
                  <li className="flex items-center"><ShieldCheck size={14} className="text-[#C5A880] mr-4"/> {current.specs[1]}</li>
                </ul>
              </div>
            </div>
            <div className="w-full md:w-7/12 relative group shadow-sm flex overflow-hidden">
               <DynamicImage src={images[activeTab] || current.image} alt={current.title} className="w-full aspect-[4/3]" />
               <div className="absolute bottom-0 left-0 w-full p-8 bg-gradient-to-t from-black/80 to-transparent flex justify-between items-end text-white z-10">
                  <span className="tracking-widest font-serif text-lg">{current.imgTitle}</span>
                  <span className="text-xs tracking-widest opacity-80">{current.count}</span>
               </div>
            </div>
          </div>

          {/* 動態情報消息區塊 */}
          <div className="border-t border-stone-200 pt-20">
            <div className="text-center mb-12">
              <h3 className="text-xl font-serif text-stone-900 mb-2 tracking-widest">最新情報消息</h3>
              <p className="text-stone-400 text-xs tracking-widest uppercase">Latest Intelligence</p>
            </div>

            {isLoadingNews ? (
              <div className="flex justify-center py-10 text-stone-400"><Loader2 size={24} className="animate-spin"/></div>
            ) : newsData.length === 0 ? (
               <div className="text-center py-10 text-stone-400 font-light text-sm">目前尚無公開情報消息。</div>
            ) : (
              <div className="max-w-4xl mx-auto space-y-6">
                {newsData.map(news => (
                  <div key={news.id} className="bg-white border border-stone-100 p-8 shadow-sm hover:shadow-md transition-shadow group">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-2 h-2 rounded-full bg-[#9A7B4F]"></div>
                      <span className="text-[10px] uppercase tracking-widest text-stone-400">
                        {news.category === 'intel' ? '情報考察' : news.category === 'golf' ? '高爾夫' : news.category === 'marathon' ? '馬拉松' : '一般消息'}
                      </span>
                      <span className="text-[10px] text-stone-300 ml-auto">
                        {news.createdAt ? new Date(news.createdAt).toLocaleDateString('zh-TW') : ''}
                      </span>
                    </div>
                    <h3 className="text-lg font-serif text-stone-900 mb-4 group-hover:text-[#9A7B4F] transition-colors">{news.title}</h3>
                    <p className="text-stone-500 text-sm font-light leading-relaxed whitespace-pre-wrap">{news.content}</p>
                    
                    {news.images && news.images.length > 0 && (
                      <div className="mt-6 flex overflow-x-auto snap-x snap-mandatory gap-4 pb-4 scrollbar-hide">
                        {news.images.map((img, idx) => (
                          <img key={idx} src={img} className="w-full shrink-0 snap-center rounded bg-stone-100 aspect-video object-cover shadow-sm" alt="News update" />
                        ))}
                      </div>
                    )}

                    {news.source && (
                      <div className="mt-6 pt-4 border-t border-stone-100 text-[10px] text-stone-400 tracking-wider">
                        來源：{news.source}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // --- 客戶端選擇行程頁面 ---
  const ToursPage = () => {
    const [activeTab, setActiveTab] = useState('');

    useEffect(() => {
      if (categories.length > 0 && !activeTab) {
        setActiveTab(categories[0].value);
      }
    }, [categories]);
    
    const current = categories.find(c => c.value === activeTab) || {};

    const [selectedTour, setSelectedTour] = useState(null);
    const [modalImgIdx, setModalImgIdx] = useState(0);

    useEffect(() => {
      if (!selectedTour) {
        setModalImgIdx(0);
        return;
      }
      const imgs = selectedTour.images || (selectedTour.imageUrl ? [selectedTour.imageUrl] : []);
      if (imgs.length <= 1) return;

      const timer = setInterval(() => {
        setModalImgIdx(prev => (prev + 1) % imgs.length);
      }, 4000);
      return () => clearInterval(timer);
    }, [selectedTour]);

    const openConsult = (tour) => {
      setSelectedTour(null);
      navigate('/'); // Go to home where the form is
      setTimeout(() => {
        const form = document.querySelector('#consultation-form');
        if (form) form.scrollIntoView({ behavior: 'smooth' });
      }, 500);
    };

    return (
      <div className="pb-24 min-h-screen">
        <PageBanner title="國外旅遊" subtitle="Modular Regular Group Tours" image={images.tours_banner} />
        <div className="pt-20 px-6 max-w-7xl mx-auto">
          {/* 互動式 Tab */}
        <div className="flex justify-start md:justify-center space-x-8 md:space-x-12 border-b border-stone-200 mb-16 overflow-x-auto scrollbar-hide px-2">
          {categories.map(c => (
            <button key={c.id} onClick={() => setActiveTab(c.value)} className={`pb-4 text-sm tracking-widest whitespace-nowrap shrink-0 transition-colors ${activeTab === c.value ? 'text-[#9A7B4F] border-b-2 border-[#9A7B4F]' : 'text-stone-400 hover:text-stone-600'}`}>
              {c.label}
            </button>
          ))}
          {categories.length === 0 && <div className="pb-4 text-stone-400 text-sm tracking-widest shrink-0">載入地區中...</div>}
        </div>

        <div className="flex flex-col md:flex-row gap-16 items-start mb-24 animate-in fade-in duration-700" key={activeTab}>
          <div className="w-full md:w-5/12 pt-4">
            <h3 className="text-[10px] tracking-widest text-stone-400 uppercase mb-4">{current.subtitle || 'Worldwide Discovery'}</h3>
            <h2 className="text-3xl font-serif text-stone-900 mb-6 tracking-wider">{current.label || '探索精彩世界'}</h2>
            <p className="text-stone-500 font-light leading-relaxed mb-10 text-sm tracking-wide">
              {current.description || '探索太豐為您精選的頂級行程，體驗無微不至的奢華服務。我們堅持高標準的品質控管，確保每一趟旅程都能成為您永恆的回憶。'}
            </p>
            <div className="bg-white border border-stone-100 p-8 shadow-sm">
              <h4 className="text-stone-800 mb-6 font-medium tracking-wide text-sm">硬性交付規格</h4>
              <ul className="space-y-4 text-sm text-stone-500 font-light tracking-wide">
                <li className="flex items-center"><ShieldCheck size={14} className="text-[#C5A880] mr-4"/> 專業 QA 團隊落地監製</li>
                <li className="flex items-center"><ShieldCheck size={14} className="text-[#C5A880] mr-4"/> 保證無購物、無自費行程</li>
              </ul>
            </div>
          </div>
          <div className="w-full md:w-7/12 relative group shadow-sm flex overflow-hidden min-h-[300px]">
             <DynamicImage src={current.image || images[activeTab] || images.tours} alt={current.label} className="w-full aspect-[4/3]" />
             <div className="absolute bottom-0 left-0 w-full p-8 bg-gradient-to-t from-black/80 to-transparent flex justify-between items-end text-white z-10">
                <span className="tracking-widest font-serif text-lg">{current.label} 精選</span>
                <span className="text-xs tracking-widest opacity-80">{toursData.filter(t => t.category === activeTab).length} 行程</span>
             </div>
          </div>
        </div>

        {/* OP 動態資料庫區塊 */}
        <div className="border-t border-stone-200 pt-20">
          <div className="text-center mb-12">
            <h3 className="text-xl font-serif text-stone-900 mb-2 tracking-widest">最新上架行程</h3>
            <p className="text-stone-400 text-xs tracking-widest uppercase">Latest Published Tours</p>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-10 text-stone-400"><Loader2 size={24} className="animate-spin"/></div>
          ) : toursData.filter(t => t.category === activeTab).length === 0 ? (
             <div className="text-center py-10 text-stone-400 font-light text-sm">此區域目前尚無動態行程，請由管理後台新增。</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {toursData.filter(t => t.category === activeTab).map(tour => (
                <div key={tour.id} className="group cursor-pointer" onClick={() => setSelectedTour(tour)}>
                  <div className="relative overflow-hidden aspect-[4/3] mb-4 bg-stone-100 shadow-sm">
                    {tour.images && tour.images.length > 0 ? (
                      <img src={tour.images[0]} alt={tour.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    ) : tour.imageUrl ? (
                      <img src={tour.imageUrl} alt={tour.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-stone-50"><Loader2 className="animate-spin text-stone-200" /></div>
                    )}
                    <div className="absolute inset-0 bg-stone-900/10 group-hover:bg-transparent transition-colors duration-500"></div>
                    <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-sm px-3 py-1 text-[10px] tracking-widest uppercase text-stone-800">
                      {categories.find(c => c.value === tour.category)?.label || '精選行程'}
                    </div>
                  </div>
                  <h3 className="text-lg font-serif text-stone-900 mb-2 group-hover:text-[#9A7B4F] transition-colors">{tour.title}</h3>
                  <p className="text-stone-500 text-xs font-light leading-relaxed line-clamp-2">{tour.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tour Detail Modal */}
        {selectedTour && (
          <div className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4 md:p-8 backdrop-blur-sm" onClick={() => setSelectedTour(null)}>
            <div className="bg-white max-w-5xl w-full max-h-[90vh] overflow-hidden shadow-2xl relative flex flex-col md:flex-row" onClick={e => e.stopPropagation()}>
              <button onClick={() => setSelectedTour(null)} className="absolute top-4 right-4 text-stone-400 hover:text-stone-900 z-50 bg-white/90 p-2 rounded-full shadow-sm">
                <X size={20} />
              </button>
              
              <div className="w-full md:w-1/2 bg-stone-100 flex flex-col relative group/modal-slider">
                <div className="flex-1 relative overflow-hidden">
                  <div className="flex h-full transition-transform duration-700 ease-in-out" style={{ transform: `translateX(-${modalImgIdx * 100}%)` }}>
                    {(selectedTour.images || (selectedTour.imageUrl ? [selectedTour.imageUrl] : [])).map((img, idx) => (
                      <img key={idx} src={img} className="w-full h-full shrink-0 object-cover" alt="" />
                    ))}
                  </div>
                  
                  {/* Navigation Arrows */}
                  {((selectedTour.images || (selectedTour.imageUrl ? [selectedTour.imageUrl] : [])).length > 1) && (
                    <>
                      <button 
                        onClick={(e) => { 
                          e.stopPropagation(); 
                          const imgs = selectedTour.images || (selectedTour.imageUrl ? [selectedTour.imageUrl] : []);
                          setModalImgIdx(prev => (prev - 1 + imgs.length) % imgs.length); 
                        }}
                        className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/20 hover:bg-black/40 text-white p-2 rounded-full backdrop-blur-sm transition-opacity opacity-60 md:opacity-0 md:group-hover/modal-slider:opacity-100"
                      >
                        <ChevronLeft size={20} />
                      </button>
                      <button 
                        onClick={(e) => { 
                          e.stopPropagation(); 
                          const imgs = selectedTour.images || (selectedTour.imageUrl ? [selectedTour.imageUrl] : []);
                          setModalImgIdx(prev => (prev + 1) % imgs.length); 
                        }}
                        className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/20 hover:bg-black/40 text-white p-2 rounded-full backdrop-blur-sm transition-opacity opacity-60 md:opacity-0 md:group-hover/modal-slider:opacity-100"
                      >
                        <ChevronRight size={20} />
                      </button>
                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
                        {(selectedTour.images || (selectedTour.imageUrl ? [selectedTour.imageUrl] : [])).map((_, i) => (
                          <div key={i} className={`w-1.5 h-1.5 rounded-full transition-all ${modalImgIdx === i ? 'bg-white w-4' : 'bg-white/40'}`} />
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="w-full md:w-1/2 p-8 md:p-12 overflow-y-auto bg-white">
                <div className="mb-6">
                  <span className="text-[10px] tracking-[0.2em] text-stone-400 uppercase mb-2 block">
                    {categories.find(c => c.value === selectedTour.category)?.label || 'PREMIUM TOUR'}
                  </span>
                  <h2 className="text-2xl font-serif text-stone-900 mb-4 tracking-wider">{selectedTour.title}</h2>
                  <p className="text-stone-500 text-sm font-light leading-relaxed mb-6 whitespace-pre-wrap">{selectedTour.description}</p>
                </div>

                <div className="bg-stone-50 p-6 mb-8 rounded">
                  <h4 className="text-[10px] font-bold tracking-[0.2em] uppercase text-stone-400 mb-4 flex items-center">
                    <ShieldCheck size={14} className="mr-2 text-[#C5A880]"/> SPECIFICATIONS
                  </h4>
                  <ul className="space-y-3">
                    {(selectedTour.specs || []).map((spec, idx) => (
                      <li key={idx} className="flex items-start text-xs text-stone-600 font-light">
                        <span className="w-1 h-1 rounded-full bg-[#C5A880] mt-1.5 mr-3 shrink-0"></span>
                        {spec}
                      </li>
                    ))}
                  </ul>
                </div>

                <button 
                  onClick={() => openConsult(selectedTour)}
                  className="w-full bg-stone-900 text-white py-4 tracking-[0.2em] text-[10px] font-bold hover:bg-stone-700 transition-all flex items-center justify-center group"
                >
                  立即預約諮詢 <ChevronRight size={14} className="ml-2 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
      </div>
    );
  };

  // --- AI 諮詢表單 ---
  const ApplicationForm = ({ defaultDomain = '奢華：新疆' }) => {
    const [selectedDomain, setSelectedDomain] = useState(defaultDomain);
    const [name, setName] = useState('');
    const [enterprise, setEnterprise] = useState('');
    const [referral, setReferral] = useState('');
    
    const [aiConcept, setAiConcept] = useState(null);
    const [submitted, setSubmitted] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [apiError, setApiError] = useState('');

    const domainOptions = [
      '科技園區專屬', 
      '朝鮮：情報考察', '朝鮮：高爾夫', '朝鮮：馬拉松',
      ...mainlandCategories.map(c => `奢華：${c.label}`),
      ...categories.map(c => `常規：${c.label}`)
    ];

    const generateBespokeConcept = async () => {
      if (!name || !selectedDomain) {
        setApiError('請填寫姓名並選擇感興趣的領域');
        return;
      }

      setIsGenerating(true);
      setApiError(null);
      setAiConcept(null);

      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`;
      
      const prompt = `客戶稱呼：${name}。所屬企業：${enterprise || '未提供'}。
      感興趣的探索領域：${selectedDomain}。
      
      任務：請為這位客戶撰寫一段大約 150 字的「專屬旅程初步概念草案 (Bespoke Preliminary Concept)」。
      語氣要求：極度尊榮、充滿藝廊般的詩意與畫面感、展現安縵(Aman)級別的精品服務態度。
      內容要求：
      1. 稱呼客戶時加上尊稱。
      2. 根據所選領域，描繪一兩個極致奢華或高度隱密的具體場景。
      3. 強調太豐 T/S 的硬性交付標準（無購物、專業 QA 團隊落地把關）。
      4. 結尾禮貌地表示，禮賓顧問會以此為基礎進一步聯繫。`;

      const payload = {
        contents: [{ parts: [{ text: prompt }] }],
        systemInstruction: { 
          parts: [{ text: "你是太豐 T/S 的首席旅程架構師與高階禮賓管家，專門服務金字塔頂端的高淨值客戶與科學園區高管。一律使用繁體中文。" }] 
        }
      };

      try {
        // 1. 寫入諮詢資料到 Firestore (這是核心任務)
        await addDoc(collection(db, 'consultations'), {
          name,
          enterprise,
          domain: selectedDomain,
          referral,
          status: 'pending',
          createdAt: Date.now()
        });

        setSubmitted(true);

        // 2. 嘗試生成 AI 草案 (作為加值體驗，失敗不報錯)
        if (import.meta.env.VITE_GEMINI_API_KEY) {
          try {
            const response = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            });
            const data = await response.json();
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) setAiConcept(text);
          } catch (e) { console.log('AI Concept skipped:', e); }
        }
      } catch (error) {
        console.error(error);
        setApiError('系統暫時無法處理您的請求，請稍後再試。');
      } finally {
        setIsGenerating(false);
      }
    };

    return (
      <section id="consultation-form" className="py-24 bg-[#F8F6F0] relative overflow-hidden">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-serif text-stone-900 mb-6 tracking-widest">開啟專屬旅程與企業諮詢</h2>
            <p className="text-[#8C8C8C] font-light tracking-wide text-sm leading-relaxed">
              為了提供您最細緻的服務與隱私保障，太豐全系列行程皆可以量身規劃。<br/>請留下您的需求，我們的服務專員將盡快與您聯繫。
            </p>
          </div>
          
          <div className="bg-white p-10 md:p-16 max-w-4xl mx-auto shadow-[0_4px_20px_rgba(0,0,0,0.02)] text-center">
            {submitted ? (
              <div className="py-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="flex flex-col md:flex-row items-center justify-center gap-12 text-left max-w-3xl mx-auto">
                  <div className="flex-1">
                    <div className="w-16 h-16 bg-[#339999]/10 text-[#339999] rounded-full flex items-center justify-center mb-6">
                      <ShieldCheck size={32} />
                    </div>
                    <h3 className="text-xl font-serif text-stone-900 mb-4 tracking-widest">諮詢資料已成功送出</h3>
                    <p className="text-stone-500 text-sm tracking-wide mb-2">感謝您的信任。</p>
                    <p className="text-stone-500 text-sm tracking-wide">禮賓專員將在 24 小時內優先處理您的委託。</p>
                  </div>
                  
                  <div className="flex flex-col items-center gap-4 bg-[#F8F6F0] p-6 rounded-2xl border border-stone-100 shadow-sm">
                    <a href={consultationSettings.link} target="_blank" rel="noopener noreferrer" className="transition-transform hover:scale-105 active:scale-95">
                      <img src={consultationSettings.qrCode} alt="LINE QR Code" className="w-32 h-32 md:w-40 md:h-40 object-contain shadow-lg rounded-lg bg-white p-2" />
                    </a>
                    <div className="text-center">
                      <p className="text-[10px] tracking-[0.2em] text-[#339999] font-bold mb-1">LINE@ 官方客服</p>
                      <p className="text-[9px] tracking-widest text-stone-400">點擊圖示或掃描加入</p>
                    </div>
                  </div>
                </div>
                
                {aiConcept && (
                  <div className="mt-12 p-8 bg-stone-50 border border-stone-100 text-left">
                    <h4 className="text-[10px] tracking-widest uppercase text-stone-400 mb-4 flex items-center"><ShieldCheck size={12} className="mr-2 text-[#C5A880]"/> 專屬旅程草案已生成</h4>
                    <p className="text-stone-700 text-sm leading-relaxed font-serif tracking-wide">{aiConcept}</p>
                  </div>
                )}

                <button onClick={() => { setSubmitted(false); setName(''); setEnterprise(''); setSelectedDomain(''); setReferral(''); setAiConcept(null); }}
                  className="mt-12 text-stone-400 hover:text-stone-900 text-xs tracking-widest underline underline-offset-4 transition-colors">
                  再次提交新諮詢
                </button>
              </div>
            ) : (
              <>
                {/* 第一列：姓名與企業 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-12">
              <div>
                <label className="block text-[#A3A3A3] text-xs tracking-widest uppercase mb-4">您的稱呼 NAME</label>
                <input 
                  type="text" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  className="w-full bg-transparent border-b border-[#E5E5E5] pb-3 text-stone-800 focus:outline-none focus:border-[#339999] transition-colors" 
                />
              </div>
              <div>
                <label className="block text-[#A3A3A3] text-xs tracking-widest uppercase mb-4">企業或機構 ENTERPRISE (選填)</label>
                <input 
                  type="text" 
                  value={enterprise} 
                  onChange={(e) => setEnterprise(e.target.value)} 
                  className="w-full bg-transparent border-b border-[#E5E5E5] pb-3 text-stone-800 focus:outline-none focus:border-[#339999] transition-colors" 
                />
              </div>
            </div>
            
            {/* 第二列：單選按鈕群組 */}
            <div className="mb-12">
              <label className="block text-[#A3A3A3] text-xs tracking-widest uppercase mb-6">感興趣的探索領域 DOMAIN OF INTEREST</label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-y-6 gap-x-4">
                {domainOptions.map((item) => (
                  <label key={item} onClick={() => setSelectedDomain(item)} className="flex items-center space-x-3 cursor-pointer group">
                    <div className={`w-[14px] h-[14px] rounded-full border flex flex-shrink-0 items-center justify-center transition-colors ${selectedDomain === item ? 'border-[#339999]' : 'border-[#C2C2C2] group-hover:border-stone-500'}`}>
                      {selectedDomain === item && <div className="w-[8px] h-[8px] rounded-full bg-[#339999]"></div>}
                    </div>
                    <span className={`text-[13px] tracking-widest whitespace-nowrap transition-colors ${selectedDomain === item ? 'text-stone-900' : 'text-[#666666]'}`}>{item}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 第三列：推薦管道 */}
            <div className="mb-16">
              <label className="block text-[#A3A3A3] text-xs tracking-widest uppercase mb-4">如何得知太豐 REFERRAL CHANNEL</label>
              <input 
                type="text" 
                placeholder="例：竹科福委會 / 親友推薦"
                value={referral}
                onChange={(e) => setReferral(e.target.value)} 
                className="w-full bg-transparent border-b border-[#E5E5E5] pb-3 text-stone-800 focus:outline-none focus:border-[#339999] transition-colors text-sm placeholder-[#D4D4D4]" 
              />
            </div>

            {/* 送出按鈕與隱私條款 */}
            <div className="text-center">
              <button 
                onClick={generateBespokeConcept} 
                disabled={isGenerating}
                className="bg-[#222222] text-white px-16 py-4 tracking-widest hover:bg-black transition-colors mb-6 disabled:opacity-70 text-sm"
              >
                {isGenerating ? <Loader2 size={18} className="animate-spin mx-auto" /> : '送出諮詢'}
              </button>
              <p className="text-[#A3A3A3] text-[11px] tracking-widest">送出即代表您同意本機構之隱私權政策，我們將嚴密保護您的個人資訊</p>
            {apiError && <p className="text-red-600 text-xs mt-6 text-center tracking-widest">{apiError}</p>}
            </div>

            </>
            )}
          </div>
        </div>
      </section>
    );
  };

  const HomePage = () => (
    <>
      <section className="relative h-screen flex items-center justify-center overflow-hidden bg-stone-900">
        <div className="absolute inset-0 z-0 flex">
          <DynamicImage src={images.hero} alt="Hero" className="w-full h-full opacity-60 scale-100" />
        </div>
        <div className="relative z-10 text-center px-6 max-w-4xl mx-auto">
          <h1 
            style={{ 
              fontSize: `${(homeSettings.heroTitleScale || 100) / 100 * (isMobile ? 3 : 4.5)}rem`,
              marginBottom: `${homeSettings.heroTitleMargin || 24}px`
            }}
            className="font-serif text-[#FDFBF7] tracking-wide drop-shadow-lg animate-in fade-in slide-in-from-bottom-8 duration-1000"
          >
            {homeSettings.heroTitle}
          </h1>
          <p 
            style={{ 
              fontSize: `${(homeSettings.heroSubtitleScale || 100) / 100 * (isMobile ? 1 : 1.125)}rem`,
              marginBottom: `${homeSettings.heroSubtitleMargin || 40}px`
            }}
            className="text-stone-200 font-light tracking-widest animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-200 whitespace-pre-wrap"
          >
            {homeSettings.heroSubtitle}
          </p>
          <div style={{ transform: `scale(${(homeSettings.specButtonScale ?? 100) / 100})`, transformOrigin: 'center' }}>
            <button 
              onClick={() => navigate(homeSettings.specLink === 'tours' ? '/overseas' : 
                                     homeSettings.specLink === 'b2b' ? '/about' : 
                                     homeSettings.specLink === 'mainland' ? '/domestic' : 
                                     homeSettings.specLink === 'dprk' ? '/news' : '/')} 
              style={{
                paddingLeft: `${homeSettings.specButtonPadX ?? 32}px`,
                paddingRight: `${homeSettings.specButtonPadX ?? 32}px`,
                paddingTop: `${homeSettings.specButtonPadY ?? 16}px`,
                paddingBottom: `${homeSettings.specButtonPadY ?? 16}px`
              }}
              className={`group transition-all duration-700 flex flex-col items-center mx-auto border animate-in fade-in slide-in-from-bottom-16 duration-1000 delay-500 shadow-2xl rounded-2xl
                ${homeSettings.specButtonStyle === 'solid' ? 'bg-[#FDFBF7] border-white text-stone-900 hover:bg-white' : 
                  homeSettings.specButtonStyle === 'clear' ? 'bg-white/10 backdrop-blur-sm border-white/10 text-white hover:bg-white/20' : 
                  'bg-white/30 backdrop-blur-md border-white/20 text-white hover:bg-white/40'}`}
            >
              <span className="text-xl md:text-2xl font-serif tracking-[0.3em] mb-2">{homeSettings.specTitle}</span>
              <span className={`text-[8px] tracking-[0.4em] uppercase font-light ${homeSettings.specButtonStyle === 'solid' ? 'text-stone-400' : 'text-white/60'}`}>
                {homeSettings.specSubtitle}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* 四大導航板塊 */}
      <section className="bg-[#FDFBF7] py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {homeSettings.sections.map((sec, idx) => (
              <div 
                key={sec.id} 
                onClick={() => navigate(sec.link === 'b2b' ? '/about' : 
                                       sec.link === 'tours' ? '/overseas' : 
                                       sec.link === 'mainland' ? '/domestic' : 
                                       sec.link === 'dprk' ? '/news' : '/')}
                className="group relative h-[400px] cursor-pointer overflow-hidden shadow-2xl bg-stone-100 flex items-center justify-center transition-all duration-700"
              >
                {/* 背景圖片：優先使用設定檔的圖，若無則按 ID 使用預設圖 */}
                <div className="absolute inset-0 z-0">
                  <DynamicImage 
                    src={sec.image || (sec.id === 'b2b' ? images.fleet : sec.id === 'tours' ? images.tours_banner : sec.id === 'mainland' ? images.mainland_banner : images.dprk_banner)} 
                    alt={sec.title} 
                    className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110 opacity-70 group-hover:opacity-100" 
                  />
                  <div className="absolute inset-0 bg-stone-900/40 group-hover:bg-stone-900/20 transition-colors duration-700"></div>
                </div>

                {/* 內容文字：在板塊中心，字在文字上方 */}
                <div className="relative z-10 text-center px-10 transition-transform duration-700 group-hover:-translate-y-2">
                  <div className="w-12 h-px bg-[#C5A880] mx-auto mb-6 transition-all duration-700 group-hover:w-20"></div>
                  <h2 className="text-3xl md:text-4xl font-serif text-white mb-3 tracking-[0.2em] drop-shadow-lg transition-colors duration-700 group-hover:text-amber-100">
                    {sec.title}
                  </h2>
                  <p className="text-[10px] text-stone-200 tracking-[0.4em] uppercase font-light opacity-80 group-hover:opacity-100 group-hover:tracking-[0.5em] transition-all duration-700">
                    {sec.subtitle}
                  </p>
                  {sec.modules && sec.modules.length > 0 && (
                    <div className="mt-4 opacity-0 group-hover:opacity-100 transition-all duration-700 translate-y-2 group-hover:translate-y-0">
                      {sec.modules.map((mod, mIdx) => (
                        <p key={mIdx} className="text-[9px] text-stone-300 tracking-widest font-light flex items-center justify-center gap-2 mb-1">
                          <span className="w-1 h-1 rounded-full bg-[#C5A880] shrink-0"></span>
                          {mod}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
                
                {/* 裝飾邊框 */}
                <div className="absolute inset-8 border border-white/10 group-hover:border-white/30 transition-colors duration-700"></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ApplicationForm />
    </>
  );

  const [errorBoundary, setErrorBoundary] = useState(null);

  if (errorBoundary) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-10">
        <div className="max-w-md w-full bg-red-50 border border-red-100 p-8 rounded-2xl">
          <h1 className="text-red-600 font-serif text-xl mb-4">系統啟動異常 (System Error)</h1>
          <p className="text-red-500 text-xs leading-relaxed mb-6">{errorBoundary}</p>
          <button onClick={() => window.location.reload()} className="w-full py-3 bg-red-600 text-white rounded-xl text-xs font-bold">重新載入頁面</button>
        </div>
      </div>
    );
  }

  try {
    if (!siteReady) {
      return (
        <div className="min-h-screen bg-[#FDFBF7] flex items-center justify-center">
          <div className="text-center animate-pulse">
            <div className="text-3xl font-serif text-stone-300 tracking-[0.3em] mb-4">太豐旅遊</div>
            <div className="text-[10px] text-stone-300 tracking-[0.5em] uppercase">Loading</div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#FDFBF7] font-sans text-stone-900 selection:bg-stone-200 selection:text-stone-900">
        <Navigation />
        <main>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<B2BPage />} />
            <Route path="/overseas" element={<ToursPage />} />
            <Route path="/domestic" element={<MainlandPage />} />
            <Route path="/news" element={<DPRKPage />} />
            {/* 捕獲所有其他路徑並導向首頁 */}
            <Route path="*" element={<HomePage />} />
          </Routes>
        </main>
        
        <footer className="bg-stone-900 text-stone-400 py-12 text-center text-xs tracking-widest">
          <div className="max-w-7xl mx-auto px-6 flex flex-col items-center">
            <div className="text-xl font-serif text-[#FDFBF7] mb-6">{footerSettings.title}</div>
            <p className="mb-4">{footerSettings.slogan}</p>
            <p className="text-stone-600">{footerSettings.copyright}</p>
          </div>
        </footer>
      </div>
    );
  } catch (err) {
    setErrorBoundary(err.message);
    return null;
  }
};

const App = () => (
  <BrowserRouter>
    <AppContent />
  </BrowserRouter>
);

export default App;
