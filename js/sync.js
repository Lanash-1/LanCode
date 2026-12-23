// Optional cloud sync through Firebase: Google sign-in plus one Firestore
// document per user. The browser copy stays the source of truth for the
// screens; this module only reconciles it with the cloud copy.
//
// Nothing is downloaded and nothing runs unless js/config.js has a config.

import { firebaseConfig } from './config.js';
import { newerThan, sanitize } from './state.js';
import { store } from './store.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1';
const QUIET_ERRORS = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];

const listeners = new Set();
let fb = null;          // loaded SDK modules and instances
let docRef = null;      // users/{uid} once signed in
let stopListening = null;
let lastRemote = null;  // the cloud copy as last seen

export const sync = {
  available: Boolean(firebaseConfig),
  // 'off' | 'loading' | 'signed-out' | 'syncing' | 'synced' | 'error'
  status: firebaseConfig ? 'loading' : 'off',
  user: null,
  error: '',

  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  async start() {
    if (!sync.available || fb) return;
    try {
      const [app, auth, firestore] = await Promise.all([
        import(`${SDK}/firebase-app.js`),
        import(`${SDK}/firebase-auth.js`),
        import(`${SDK}/firebase-firestore.js`),
      ]);
      const instance = app.initializeApp(firebaseConfig);
      fb = { auth, firestore, session: auth.getAuth(instance), db: firestore.getFirestore(instance) };
      auth.onAuthStateChanged(fb.session, onUser, fail);
    } catch (error) {
      fail(error);
    }
  },

  async signIn() {
    if (!fb) return;
    try {
      await fb.auth.signInWithPopup(fb.session, new fb.auth.GoogleAuthProvider());
    } catch (error) {
      if (!QUIET_ERRORS.includes(error?.code)) fail(error);
    }
  },

  async signOut() {
    if (fb) await fb.auth.signOut(fb.session);
  },
};

function set(status, error = '') {
  sync.status = status;
  sync.error = error;
  for (const listener of listeners) listener();
}

function fail(error) {
  console.error('LanCode sync:', error);
  set('error', error?.code || error?.message || 'Something went wrong');
}

function onUser(user) {
  stopListening?.();
  stopListening = null;
  docRef = null;
  lastRemote = null;
  sync.user = user ? { name: user.displayName || '', email: user.email || '' } : null;
  if (!user) return set('signed-out');

  set('syncing');
  docRef = fb.firestore.doc(fb.db, 'users', user.uid);
  stopListening = fb.firestore.onSnapshot(docRef, onRemote, fail);
}

// Runs on sign-in and whenever the cloud copy changes, including changes made
// on another device while this page is open.
function onRemote(snapshot) {
  lastRemote = sanitize(snapshot.data());
  store.absorb(lastRemote, 'remote');
  const pending = newerThan(store.state, lastRemote);
  if (pending) push(pending);
  else if (!snapshot.metadata.hasPendingWrites) set('synced');
}

// Sends only the changed records. { merge: true } leaves every other record in
// the cloud document untouched, so two devices cannot overwrite each other.
async function push(changes) {
  if (!docRef) return;
  set('syncing');
  try {
    await fb.firestore.setDoc(docRef, changes, { merge: true });
    if (sync.status === 'syncing') set('synced');
  } catch (error) {
    fail(error);
  }
}

store.subscribe((origin) => {
  if (origin === 'remote' || !docRef || !lastRemote) return;
  const pending = newerThan(store.state, lastRemote);
  if (pending) push(pending);
});
