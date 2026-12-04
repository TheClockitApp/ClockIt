// Wiederverwendbares Konto-System (Firebase Auth + Firestore). Unabhängig von der App.
// Nutzung: import * as acc from "./accounts.js"; acc.initAccounts(firebaseConfig, "clockit");
const V = "10.14.1", B = `https://www.gstatic.com/firebasejs/${V}/`;
const { initializeApp } = await import(B + "firebase-app.js");
const A = await import(B + "firebase-auth.js");
const F = await import(B + "firebase-firestore.js");

let auth, db, APP = "app";
const NAME_RE = /^[a-z0-9_]{3,20}$/;
const uid = () => auth.currentUser.uid;
const dataCol = () => F.collection(db, "users", uid(), "apps", APP, "data");

export function initAccounts(config, appName) {
  const app = initializeApp(config);
  auth = A.getAuth(app); auth.languageCode = "de";
  db = F.getFirestore(app); APP = appName;
}
export const onUser = cb => A.onAuthStateChanged(auth, cb);
export const currentUser = () => auth.currentUser;

export async function register(email, username, password) {
  const name = username.trim().toLowerCase();
  if (!NAME_RE.test(name)) throw new Error("Username: 3–20 Zeichen, nur a–z, 0–9 und _");
  if (password.length < 8) throw new Error("Passwort: mindestens 8 Zeichen");
  if ((await F.getDoc(F.doc(db, "usernames", name))).exists()) throw new Error("Username ist vergeben");
  const cred = await A.createUserWithEmailAndPassword(auth, email.trim(), password);
  try {
    const b = F.writeBatch(db), id = cred.user.uid;
    b.set(F.doc(db, "usernames", name), { uid: id });
    b.set(F.doc(db, "profiles", id), { email: cred.user.email, username: name, createdAt: F.serverTimestamp() });
    b.set(F.doc(db, "publicProfiles", id), { username: name, avatar: "", stats: {}, updatedAt: F.serverTimestamp() });
    await b.commit();
  } catch (e) {
    await A.deleteUser(cred.user).catch(() => {});
    throw new Error("Registrierung fehlgeschlagen (Username evtl. gerade vergeben)");
  }
  A.sendEmailVerification(cred.user).catch(() => {});
  return cred.user;
}
export const login = (email, pw) => A.signInWithEmailAndPassword(auth, email.trim(), pw).then(c => c.user);
export const logout = () => A.signOut(auth);
export const resetPassword = email => A.sendPasswordResetEmail(auth, email.trim());

// App-Daten (je App getrennt, je Schlüssel ein Dokument)
export const saveData = (key, value) =>
  F.setDoc(F.doc(dataCol(), key), { json: JSON.stringify(value), updatedAt: F.serverTimestamp() });
export async function loadData(key, fallback = null) {
  const s = await F.getDoc(F.doc(dataCol(), key));
  return s.exists() ? JSON.parse(s.data().json) : fallback;
}
export async function loadAllData() {
  const o = {}; (await F.getDocs(dataCol())).forEach(d => o[d.id] = JSON.parse(d.data().json)); return o;
}

// Profil und Rangliste
export async function getMyProfile() { return (await F.getDoc(F.doc(db, "profiles", uid()))).data(); }
export const setPublicStats = (stats, avatar) =>
  F.setDoc(F.doc(db, "publicProfiles", uid()), { stats, ...(avatar !== undefined && { avatar }), updatedAt: F.serverTimestamp() }, { merge: true });
export async function getLeaderboard() {
  return (await F.getDocs(F.collection(db, "publicProfiles"))).docs.map(d => ({ uid: d.id, ...d.data() }));
}

// Hochschul-Datenbank (Sammlung "universities", öffentlich lesbar)
export async function loadUniversities() {
  const q = F.query(F.collection(db, "universities"), F.limit(500));
  return (await F.getDocs(q)).docs.map(d => ({ id: d.id, ...d.data() }));
}

// Konto komplett löschen (DSGVO: Recht auf Löschung)
export async function deleteAccount() {
  const last = new Date(auth.currentUser.metadata.lastSignInTime).getTime();
  if (Date.now() - last > 4 * 60 * 1000) { const e = new Error("recent login required"); e.code = "auth/requires-recent-login"; throw e; }
  const id = uid(), p = await getMyProfile();
  for (const d of (await F.getDocs(F.collection(db, "users", id, "apps"))).docs) {
    for (const x of (await F.getDocs(F.collection(d.ref, "data"))).docs) await F.deleteDoc(x.ref);
    await F.deleteDoc(d.ref);
  }
  await F.deleteDoc(F.doc(db, "publicProfiles", id));
  await F.deleteDoc(F.doc(db, "usernames", p.username));
  await F.deleteDoc(F.doc(db, "profiles", id));
  await A.deleteUser(auth.currentUser);
}
