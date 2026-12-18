import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const here = dirname(fileURLToPath(import.meta.url));
const entries = JSON.parse(await readFile(resolve(here, '../student-code-seed.json'), 'utf8'));
initializeApp();
const db = getFirestore();
const batch = db.batch();
for (const { hash, nameKey } of entries) {
  batch.create(db.collection('registrationCodes').doc(hash), { nameKey, createdAt: Date.now(), consumedAt: null });
}
await batch.commit();
console.log(`Imported ${entries.length} one-time registration codes.`);
