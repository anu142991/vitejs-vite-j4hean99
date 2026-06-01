import { getAuth } from 'firebase/auth';
import { initializeApp } from 'firebase/app';
const firebaseConfig = {
  apiKey: 'AIzaSyC-zHBKX5EJ-u6DTspDuhgfSOCJD6lfHpE',
  authDomain: 'buildquant-ai.firebaseapp.com',
  projectId: 'buildquant-ai',
  storageBucket: 'buildquant-ai.firebasestorage.app',
  messagingSenderId: '986660820457',
  appId: '1:986660820457:web:ad0771ae3dd6c62b3e6778',
};
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export default app;
