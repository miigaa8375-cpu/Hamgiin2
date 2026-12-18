import { createHash, randomBytes } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { defineSecret } from 'firebase-functions/params';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

initializeApp();
const db = getFirestore();
const teacherSecret = defineSecret('TEACHER_SECRET');
const normalizeName = value => value.toLocaleLowerCase('mn').replace(/[\s-]/g, '').normalize('NFC');
const codeId = code => createHash('sha256').update(code).digest('hex');
const generateCode = () => randomBytes(5).toString('hex').toUpperCase();

export const issueStudentCodes = onCall({ secrets: [teacherSecret], maxInstances: 2 }, async request => {
  const { names, teacherSecret: provided } = request.data || {};
  if (!provided || provided !== teacherSecret.value()) throw new HttpsError('permission-denied', 'Багшийн нууц түлхүүр буруу байна.');
  if (!Array.isArray(names) || names.length < 1 || names.length > 40 || names.some(n => typeof n !== 'string' || !n.trim())) {
    throw new HttpsError('invalid-argument', 'Сурагчдын нэрийн жагсаалт буруу байна.');
  }
  const normalized = names.map(n => normalizeName(n.trim()));
  if (new Set(normalized).size !== normalized.length) throw new HttpsError('invalid-argument', 'Нэр давхардсан байна.');
  const codes = {};
  const batch = db.batch();
  for (let i = 0; i < names.length; i++) {
    const code = generateCode();
    codes[names[i].trim()] = code;
    batch.create(db.collection('registrationCodes').doc(codeId(code)), {
      nameKey: normalized[i], createdAt: Date.now(), consumedAt: null,
    });
  }
  try { await batch.commit(); } catch { throw new HttpsError('already-exists', 'Код үүсгэхэд давхцал гарлаа. Дахин оролдоно уу.'); }
  return { codes };
});

export const registerStudent = onCall({ maxInstances: 10 }, async request => {
  const { name, code, fact, selfie } = request.data || {};
  if (typeof name !== 'string' || typeof code !== 'string' || typeof fact !== 'string' || typeof selfie !== 'string') {
    throw new HttpsError('invalid-argument', 'Мэдээлэл дутуу байна.');
  }
  const nameKey = normalizeName(name.trim());
  if (!nameKey || !/^[A-F0-9]{10}$/.test(code.trim().toUpperCase()) || !fact.trim() || fact.length > 160 || !/^data:image\/jpeg;base64,/.test(selfie) || selfie.length > 290000) {
    throw new HttpsError('invalid-argument', 'Нэр, код, зураг эсвэл мэдээлэл буруу байна.');
  }
  const codeRef = db.collection('registrationCodes').doc(codeId(code.trim().toUpperCase()));
  const userRef = db.collection('users').doc(nameKey);
  await db.runTransaction(async tx => {
    const [codeSnap, userSnap] = await Promise.all([tx.get(codeRef), tx.get(userRef)]);
    if (!codeSnap.exists || codeSnap.data().consumedAt || codeSnap.data().nameKey !== nameKey) {
      throw new HttpsError('permission-denied', 'Код буруу, өөр сурагчид олгосон эсвэл ашиглагдсан байна.');
    }
    if (userSnap.exists) throw new HttpsError('already-exists', 'Энэ нэрээр бүртгэл үүссэн байна.');
    tx.update(codeRef, { consumedAt: Date.now() });
    tx.create(userRef, { name: name.trim(), selfie, fact: fact.trim(), createdAt: Date.now() });
  });
  return { name: name.trim() };
});
