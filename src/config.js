export const CANDIDATES = ['Амарбаясгалан','Бат-Амгалан','Батзориг','Гончигсумлаа','Даваажав','Дашдондов','Доржнямбуу','Заяан','Золбаяр','Мөнх-Эрдэнэ','Мөнхсэлэнгэ','Мягмаржав','Марлаа','Номинсондор','Номындалай','Нямхүү','Оргилболд','Отгонжаргал','Саядулам','Сумьяабазар','Танхил','Төгөлдөр','Түвшинтөр','Уламбадрах','Шинэбаяр','Эгшиглэн'];
export const CATEGORIES = [
  'Хамгийн сурлагатай',
  'Хамгийн хөгжилтэй',
  'Хамгийн спортлог',
  'Хамгийн загварлаг',
  'Хамгийн авьяаслаг',
  'Хамгийн идэвхтэй',
  'Хамгийн хөдөлмөрч',
  'Хамгийн цаг баримталдаг',
  'Хамгийн бүтээлч',
  'Хамгийн манлайлагч',
  'Хамгийн нийтэч',
  'Хамгийн хариуцлагатай',
  'Хамгийн тусч',
  'Хамгийн эелдэг',
  'Хамгийн тайван',
  'Хамгийн цовоо сэргэлэн',
  'Хамгийн санаачилгатай',
  'Хамгийн нямбай',
  'Хамгийн эрч хүчтэй',
  'Хамгийн өөдрөг',
  'Хамгийн өөртөө итгэлтэй',
  'Хамгийн зорилготой',
  'Хамгийн илтгэх чадвартай',
  'Хамгийн технологийн мэдрэмжтэй',
  'Хамгийн зохион байгуулалттай',
  'Хамгийн багаар ажиллах чадвартай',
  'Хамгийн сонин содон санаатай',
  'Хамгийн сайхан хошин мэдрэмжтэй',
  'Хамгийн их ахиц дэвшил гаргасан',
  'Хамгийн үлгэр дуурайлал болсон',
].map((name,i)=>({id:`category-v2-${i+1}`,name}));
export const VOTE_MODE = 'perCategory';
export const ALLOW_SELF_VOTE = false;
export const ADMIN_CODE = 'CHANGE-ME-2026';
// Firebase Web config is public client config; fall back for branch-based Pages builds.
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAR50NDnLIvIgan6-oigPLqQHkgYkFMR08',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'hamgiin-770e8.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'hamgiin-770e8',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:480705733877:web:f3643c302fcb460f7ed1bc',
};
