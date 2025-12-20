import { doc, updateDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../core/config/firebaseConfig';
import { AppState, AppStateStatus } from 'react-native';

export const presenceService = {
    // Update user status
    updateStatus: async (userId: string, isOnline: boolean) => {
        try {
            const userRef = doc(db, 'users', userId);
            await updateDoc(userRef, {
                isOnline,
                lastSeen: Date.now()
            });
        } catch (error) {
            console.error('Error updating presence:', error);
        }
    },

    // Subscribe to another user's status
    subscribeToUserStatus: (userId: string, callback: (status: { isOnline: boolean; lastSeen?: number }) => void) => {
        const userRef = doc(db, 'users', userId);
        return onSnapshot(userRef, (doc) => {
            if (doc.exists()) {
                const data = doc.data();
                callback({
                    isOnline: data.isOnline,
                    lastSeen: data.lastSeen
                });
            }
        });
    }
};
