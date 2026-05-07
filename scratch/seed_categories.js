
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, getDocs, query, where } from 'firebase/firestore';

const firebaseConfig = {
  projectId: "tayfeng-travel",
  appId: "1:71538903356:web:2e49e273bc06f62e997639",
  storageBucket: "tayfeng-travel.firebasestorage.app",
  apiKey: "AIzaSyAaFhTOOOl5O54cFsEHeJxunr73ftxZ-BU",
  authDomain: "tayfeng-travel.firebaseapp.com",
  messagingSenderId: "71538903356"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const originalCats = [
  {
    value: 'nea',
    label: '東北亞',
    subtitle: 'Northeast Asia Artisanship',
    description: '融合日本與韓國的精緻文化。我們講究季節性的極致美學——無論是京都隱密的頂級和室旅館，或是北海道專屬的粉雪渡假村，皆由 QA 團隊確保每一餐、每一宿都符合職人工藝標準。'
  },
  {
    value: 'sea',
    label: '東南亞',
    subtitle: 'Southeast Asia Tropical Luxury',
    description: '從峇里島的懸崖 Villa 到普吉島的私人遊艇。我們重新定義熱帶島嶼度假，屏除擁擠觀光客，為您包場專屬的私人沙灘與當地星級主廚私宴。'
  },
  {
    value: 'eu',
    label: '歐美',
    subtitle: 'Europe & Americas Grand Tour',
    description: '從瑞士的阿爾卑斯山景火車到義大利的托斯卡尼莊園。我們以歐洲貴族的壯遊（Grand Tour）為靈感，為您鋪陳一場深度沉浸的文化與藝術洗禮。'
  }
];

async function seed() {
  for (const cat of originalCats) {
    const q = query(collection(db, 'tour_categories'), where('value', '==', cat.value));
    const snap = await getDocs(q);
    if (snap.empty) {
      await addDoc(collection(db, 'tour_categories'), {
        ...cat,
        createdAt: Date.now()
      });
      console.log(`Seeded: ${cat.label}`);
    } else {
      console.log(`Skipped (exists): ${cat.label}`);
    }
  }
  process.exit(0);
}

seed();
