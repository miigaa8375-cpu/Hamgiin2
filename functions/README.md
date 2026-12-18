# Student one-time codes

Deploy the callable functions and Firestore rules from the project root:

1. Install the Firebase CLI and sign in to the Firebase project.
2. Run `npm install` in `functions/`.
3. Set a strong teacher-only secret: `firebase functions:secrets:set TEACHER_SECRET`.
4. Run `firebase deploy --only functions,firestore:rules`.

In the app, the teacher opens **Админ**, then **Сурагчдын нэг удаагийн код үүсгэх**. Enter the `TEACHER_SECRET` value when prompted. Each code is linked to its student name and shown once; distribute each privately. Firestore stores only its SHA-256 digest. The callable registration verifies the name and code and marks the code consumed in the same transaction that creates the student record.

Student registration requires the Firebase web configuration and deployed functions. It fails closed when these are unavailable; browser storage is not used to accept registration codes.
