import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    User as FirebaseUser
} from 'firebase/auth';
import { auth } from '../core/config/firebaseConfig';

export const authService = {
    // Sign up new user
    signUp: async (email: string, password: string) => {
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            return userCredential.user;
        } catch (error: any) {
            throw new Error(error.message);
        }
    },

    // Sign in existing user
    signIn: async (email: string, password: string) => {
        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            return userCredential.user;
        } catch (error: any) {
            throw new Error(error.message);
        }
    },

    // Sign out
    logout: async () => {
        try {
            await signOut(auth);
        } catch (error: any) {
            throw new Error(error.message);
        }
    },

    // Get current user
    getCurrentUser: () => {
        return auth.currentUser;
    },

    // Password Reset
    sendPasswordResetEmail: async (email: string) => {
        try {
            await import('firebase/auth').then(m => m.sendPasswordResetEmail(auth, email));
        } catch (error: any) {
            throw new Error(error.message);
        }
    }
};
