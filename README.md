# Hamgiin Hamgiin

Ангийн “Хамгийн Хамгийн” веб апп.

## GitHub Pages

- GitHub Pages-ийг `main` салбарын `/docs` хавтсаас нийтэлнэ.
- Firebase веб тохиргоо `src/config.js` дотор байна.

## Firebase тохируулах

1. Firebase Authentication → **Sign-in method** хэсэгт **Anonymous** нэвтрэлтийг идэвхжүүл.
2. Firestore Database үүсгэ.
3. Project ID-гаа `firebase use --add` командаар сонго.
4. Firestore хамгаалалтын дүрмийг deploy хий:
   `firebase deploy --project hamgiin-770e8 --only firestore:rules`

Сурагч кодоо анх оруулахад код Firestore-д нэг удаа зарцуулагдаж, нэртэй нь холбогдоно. Нэвтрэлтэд Cloud Functions болон Blaze billing хэрэглэхгүй. Кодын хэшүүд `student-code-seed.json`-оор Firestore-д импортлогдсон байна. Тэр файлыг GitHub-д бүү оруул.

Код нь тухайн төхөөрөмж дээр нэг удаа бүртгэгдээд, дараа нь апп нээгдэхэд хадгалагдсан хэрэглэгчээр орно. Бүртгэгдсэн кодыг өөр төхөөрөмжид дахин ашиглах боломжгүй.
