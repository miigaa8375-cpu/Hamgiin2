import { CANDIDATES } from './config.js';
import { db, useFirebase, getDoc, doc } from './votes.js';
import { runTransaction } from 'firebase/firestore';

export const normalizeName = value => value.toLocaleLowerCase('mn').replace(/[\s-]/g, '').normalize('NFC');
export const matchName = value => CANDIDATES.find(name => normalizeName(name) === normalizeName(value));

export async function findRegistered(value) {
  const name = matchName(value);
  if (!name) return false;
  const key = normalizeName(name);
  if (useFirebase) return (await getDoc(doc(db, 'users', key))).exists();
  return Boolean(JSON.parse(localStorage.getItem('ca-users') || '{}')[key]);
}

async function hashCode(code) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function registerUser(rawCode) {
  const code = String(rawCode || '').trim().replace(/\s/g, '').toUpperCase();
  if (!/^[A-F0-9]{10}$/.test(code)) throw Error('10 оронтой кодоо зөв оруулна уу.');
  if (!useFirebase) throw Error('Firebase тохиргоо олдсонгүй.');

  const codeHash = await hashCode(code);
  let registeredName = '';
  try {
    await runTransaction(db, async transaction => {
      const codeRef = doc(db, 'registrationCodes', codeHash);
      const codeSnapshot = await transaction.get(codeRef);
      if (!codeSnapshot.exists()) throw Error('Код буруу байна.');

      const nameKey = codeSnapshot.data().nameKey;
      const name = CANDIDATES.find(candidate => normalizeName(candidate) === nameKey);
      if (!name) throw Error('Энэ кодод тохирох сурагч олдсонгүй.');

      const userRef = doc(db, 'users', nameKey);
      const authRef = doc(db, 'studentAuth', nameKey);
      const userSnapshot = await transaction.get(userRef);
      if (codeSnapshot.data().consumedAt != null) {
        if (!userSnapshot.exists()) {
          // Restore the registration records if they were manually removed.
          const createdAt = Date.now();
          transaction.set(authRef, { nameKey, codeHash, createdAt });
          transaction.set(userRef, { name, createdAt });
        }
        registeredName = name;
        return;
      }
      if (userSnapshot.exists()) throw Error('Энэ сурагчийн бүртгэл үүссэн байна.');

      const createdAt = Date.now();
      transaction.update(codeRef, { consumedAt: createdAt });
      transaction.set(authRef, { nameKey, codeHash, createdAt });
      transaction.set(userRef, { name, createdAt });
      registeredName = name;
    });
  } catch (error) {
    if (error?.code === 'permission-denied') throw Error('Код буруу эсвэл өмнө ашиглагдсан байна.');
    throw error;
  }

  localStorage.setItem('ca-user', JSON.stringify({ name: registeredName }));
  return registeredName;
}

export function currentUser() {
  if (import.meta.env.DEV && new URLSearchParams(location.search).get('preview') === 'login') return { name: 'Урьдчилсан харагдац' };
  try { return JSON.parse(localStorage.getItem('ca-user') || 'null'); } catch { return null; }
}

export function logout() { localStorage.removeItem('ca-user'); }

