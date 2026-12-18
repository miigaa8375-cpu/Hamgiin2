# Hamgiin Hamgiin

Ангийн “Хамгийн Хамгийн” веб апп.

## GitHub Pages

- GitHub Pages-ийг `main` салбарын `/docs` хавтсаас нийтэлнэ.
- Firebase веб тохиргоо `src/config.js` дотор байна.

## Firebase тохируулах

1. Firestore Database үүсгэ.
2. Project ID-гаа `firebase use --add` командаар сонго.
3. Firestore хамгаалалтын дүрмийг deploy хий:
   `firebase deploy --project hamgiin-770e8 --only firestore:rules`

Нэг удаагийн кодыг анх оруулахад Firestore transaction кодыг нэг удаа зарцуулж, нэртэй нь холбодог. Cloud Functions, Blaze billing, Firebase Authentication шаардахгүй. Кодын хэшүүд `student-code-seed.json`-оор Firestore-д импортлогдсон байна. Тэр файлыг GitHub-д бүү оруул. Нэвтэрсний дараа төхөөрөмж дээр хэрэглэгч хадгалагдана; нэг удаагийн кодыг өөр төхөөрөмжид дахин ашиглах боломжгүй.
