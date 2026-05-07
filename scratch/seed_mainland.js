import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc } from 'firebase/firestore';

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

const regions = [
  {
    key: 'xinjiang',
    label: '新疆 (Xinjiang)',
    subtitle: 'Xinjiang Barefoot Luxury',
    title: '新疆大漠野奢',
    desc: '穿越古絲綢之路，在塔克拉瑪干沙漠邊緣體驗極致野奢。我們提供私人飛機接駁與帳篷酒店包場，讓您在荒蕪中享受國賓級禮遇。',
    specs: ['私人飛機內陸接駁', '安縵等級帳篷酒店', '在地考古專家陪同'],
    image: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=2070&auto=format&fit=crop',
    imgTitle: '北疆喀納斯極致野奢 8 日',
    count: '1 / 3',
    order: 0
  },
  {
    key: 'guizhou',
    label: '貴州 (Guizhou)',
    subtitle: 'Guizhou Ethnic Heritage',
    title: '貴州苗疆秘境',
    desc: '深入黔東南苗寨，探索消失的東方古文明。我們包場私人古宅，邀請非物質文化傳承人為您展示絕技，打造沉浸式的文化壯遊。',
    specs: ['私人古宅包場住宿', '非遺傳承人一對一教學', '高端越野車全程陪同'],
    image: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?q=80&w=2070&auto=format&fit=crop',
    imgTitle: '黔東南苗疆秘境探索 6 日',
    count: '1 / 2',
    order: 1
  },
  {
    key: 'yunnan',
    label: '雲南 (Yunnan)',
    subtitle: 'Yunnan Hidden Gems',
    title: '雲南隱世山居',
    desc: '在香格里拉的雪山下，體驗極致的靜謐。我們嚴選隱世山居，提供私人管家服務，讓您在茶馬古道的微風中，重新找回生命的節奏。',
    specs: ['雪山下隱世山居保證入住', '私人茶藝師全程服務', '松茸採集與名廚私宴'],
    image: 'https://images.unsplash.com/photo-1528164344705-47542687000d?q=80&w=2070&auto=format&fit=crop',
    imgTitle: '香格里拉雪山山居 7 日',
    count: '1 / 2',
    order: 2
  },
  {
    key: 'chongqing',
    label: '重慶 (Chongqing)',
    subtitle: 'Chongqing Cyberpunk Luxury',
    title: '重慶賽博奇觀',
    desc: '在魔幻山城體驗雲端之上的奢華。我們租用直升機帶您俯瞰兩江交匯，並在防空洞改造的私人酒窖舉行品酒會，展現多維度的奢華。',
    specs: ['直升機城市巡航特權', '防空洞私人酒窖包場', '雲端頂級五星總統套房'],
    image: 'https://images.unsplash.com/photo-1541893910385-e6c7ab316ba8?q=80&w=2070&auto=format&fit=crop',
    imgTitle: '重慶 8D 幻影與雲端奢華 4 日',
    count: '1 / 1',
    order: 3
  }
];

async function seed() {
  const colRef = collection(db, 'mainland_regions');
  for (const r of regions) {
    await addDoc(colRef, { ...r, createdAt: Date.now() });
    console.log(`Seeded ${r.label}`);
  }
  console.log('Done!');
}

seed();
