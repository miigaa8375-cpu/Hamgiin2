import { CANDIDATES } from './config.js';
import { db, useFirebase, getDoc, doc } from './votes.js';
import { getFunctions, httpsCallable } from 'firebase/functions';

export const normalizeName = value => value.toLocaleLowerCase('mn').replace(/[\s-]/g, '').normalize('NFC');
export const matchName = value => CANDIDATES.find(name => normalizeName(name) === normalizeName(value));

export async function findRegistered(value) {
  const name = matchName(value);
  if (!name) return false;
  const key = normalizeName(name);
  if (useFirebase) return (await getDoc(doc(db, 'users', key))).exists();
  return Boolean(JSON.parse(localStorage.getItem('ca-users') || '{}')[key]);
}

export async function registerUser(rawName, profile) {
  const name = matchName(rawName);
  if (!name) throw Error('Таны нэр жагсаалтад олдсонгүй.');
  if (await findRegistered(name)) throw Error('Энэ нэрээр бүртгүүлсэн байна.');
  const fact = String(profile?.fact || '').trim();
  const selfie = String(profile?.selfie || '');
  if (!/^data:image\/jpeg;base64,/.test(selfie) || selfie.length > 290000) throw Error('Зургаа сонгоод дахин оролдоно уу.');
  if (!fact || fact.length > 160) throw Error('Өөрийн тухай нэг факт бичнэ үү (160 тэмдэгт хүртэл).');
  const code = String(profile?.code || '').trim().toUpperCase();
  if (!useFirebase) throw Error('Нэг удаагийн кодыг шалгах сервер тохируулаагүй байна.');
  const register = httpsCallable(getFunctions(), 'registerStudent');
  await register({ name, code, fact, selfie });
  localStorage.setItem('ca-user', JSON.stringify({ name }));
  return name;
}

export async function issueStudentCodes(names, teacherSecret) {
  if (!useFirebase) throw Error('Firebase сервер тохируулаагүй байна.');
  const issue = httpsCallable(getFunctions(), 'issueStudentCodes');
  const result = await issue({ names, teacherSecret });
  return result.data.codes;
}

export function currentUser() {
  if (import.meta.env.DEV && new URLSearchParams(location.search).get('preview') === 'login') return { name: 'Урьдчилсан харагдац' };
  try { return JSON.parse(localStorage.getItem('ca-user') || 'null'); } catch { return null; }
}

export function logout() { localStorage.removeItem('ca-user'); }
