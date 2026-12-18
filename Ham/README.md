# Hamgiin Hamgiin

Ангийн “Хамгийн Хамгийн” веб аппын GitHub-д байрлуулах эх код.

## GitHub Pages

- Repo root-д энэ хавтас доторх файлуудыг оруулна.
- Build: `npm ci` дараа `npm run build`.
- GitHub Pages-ийг Actions-аар `dist/` хавтсаас deploy хийнэ.
- Firebase веб тохиргоог build environment-д `VITE_FIREBASE_*` нэрээр тохируулна.
- Firebase Functions-ийг тусад нь Firebase CLI-аар deploy хийнэ. `functions/README.md`-ийг үзнэ үү.

## Анхаарах зүйл

- `student-codes.csv`, `student-code-seed.json`, `.env` файл GitHub руу оруулахгүй. Эдгээр нь нууц мэдээлэл агуулж болно.
- Сурагчдын зураг болон бүртгэлийн мэдээлэл Firebase Functions-аар Firestore-д хадгалагдана.
- Ангиллын оноолт одоогоор browser-ийн `localStorage`-д хадгалагддаг. Олон төхөөрөмжөөс нэг дор цуглуулахын тулд Firestore-д холбох өөрчлөлт шаардлагатай.
- Нийтэд байрлуулахаас өмнө Firestore Security Rules болон удирдлагын тохиргоог шалгаж, хамгаална уу.
