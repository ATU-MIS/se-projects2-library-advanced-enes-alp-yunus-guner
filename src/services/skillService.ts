import { collection, addDoc, getDocs, doc, getDoc, query, where, orderBy, limit, onSnapshot, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '../core/config/firebaseConfig';
import { Skill } from '../core/types';

export const skillService = {
    // Create a new skill
    createSkill: async (skillData: Omit<Skill, 'id'>) => {
        try {
            const docRef = await addDoc(collection(db, 'skills'), {
                ...skillData,
                createdAt: Date.now(),
                reviews: []
            });
            return { id: docRef.id, ...skillData };
        } catch (error: any) {
            throw new Error(error.message);
        }
    },

    // Delete a skill
    deleteSkill: async (skillId: string) => {
        try {
            await deleteDoc(doc(db, 'skills', skillId));
        } catch (error: any) {
            throw new Error(error.message);
        }
    },

    // Update a skill
    updateSkill: async (skillId: string, updates: Partial<Skill>) => {
        try {
            const docRef = doc(db, 'skills', skillId);
            await updateDoc(docRef, { ...updates, updatedAt: Date.now() });
        } catch (error: any) {
            throw new Error(error.message);
        }
    },

    // Get all skills (for Explore/Home)
    getSkills: async () => {
        try {
            const q = query(collection(db, 'skills'), orderBy('createdAt', 'desc'));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Skill));
        } catch (error: any) {
            console.warn('Error fetching skills:', error);
            return [];
        }
    },

    // Get skills by Category
    getSkillsByCategory: async (category: string) => {
        try {
            const q = query(
                collection(db, 'skills'),
                where('category', '==', category),
                orderBy('createdAt', 'desc')
            );
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Skill));
        } catch (error: any) {
            console.warn('Error fetching skills by category:', error);
            return [];
        }
    },

    // Get a specific skill
    getSkillById: async (skillId: string) => {
        try {
            const docRef = doc(db, 'skills', skillId);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                return { id: docSnap.id, ...docSnap.data() } as Skill;
            }
            return null;
        } catch (error: any) {
            throw new Error(error.message);
        }
    },

    // Get skills for a specific user
    getUserSkills: async (userId: string) => {
        try {
            const q = query(collection(db, 'skills'), where('userId', '==', userId));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Skill));
        } catch (error: any) {
            console.warn('Error fetching user skills:', error);
            return [];
        }
    },

    // Subscribe to user skills (Real-time)
    subscribeToUserSkills: (userId: string, onUpdate: (skills: Skill[]) => void) => {
        const q = query(collection(db, 'skills'), where('userId', '==', userId));
        return onSnapshot(q, (snapshot) => {
            const skills = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Skill));
            onUpdate(skills);
        });
    }
};
