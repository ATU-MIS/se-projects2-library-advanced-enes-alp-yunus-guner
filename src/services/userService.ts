import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../core/config/firebaseConfig';
import { User } from '../core/types';

export const userService = {
    // Create user profile in Firestore after Auth registration
    createUser: async (uid: string, data: Partial<User>) => {
        try {
            const userRef = doc(db, 'users', uid);
            const userData: User = {
                id: uid,
                email: data.email || '',
                fullName: data.fullName || 'New User',
                skillsOffered: [],
                skillsWanted: [],
                createdAt: Date.now(),
                ...data
            };
            await setDoc(userRef, userData);
            return userData;
        } catch (error: any) {
            console.error('Error in createUser:', error);
            throw new Error(`Failed to create user profile: ${error.message}`);
        }
    },

    // Fetch user profile by ID
    getUser: async (uid: string): Promise<User | null> => {
        try {
            const userRef = doc(db, 'users', uid);
            const userSnap = await getDoc(userRef);

            if (userSnap.exists()) {
                return userSnap.data() as User;
            } else {
                return null;
            }
        } catch (error: any) {
            if (error.code === 'permission-denied') {
                console.error(`Permission denied fetching user ${uid}. Check Firestore Security Rules.`);
            }
            console.error('Error in getUser:', error);
            throw new Error(`Failed to fetch user profile: ${error.message}`);
        }
    },

    // Update user profile
    updateUser: async (uid: string, data: Partial<User>) => {
        try {
            const userRef = doc(db, 'users', uid);
            await updateDoc(userRef, data);
        } catch (error: any) {
            console.error('Error in updateUser:', error);
            throw new Error(`Failed to update user profile: ${error.message}`);
        }
    },

    updatePushToken: async (userId: string, token: string) => {
        try {
            const userRef = doc(db, 'users', userId);
            await updateDoc(userRef, { pushToken: token });
        } catch (error: any) {
            console.error('Error updating push token:', error);
        }
    }
};
