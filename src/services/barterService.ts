import {
    collection,
    addDoc,
    doc,
    updateDoc,
    getDoc,
    query,
    where,
    getDocs,
    deleteDoc,
    onSnapshot,
    arrayUnion
} from 'firebase/firestore';
import { db } from '../core/config/firebaseConfig';
import { Barter } from '../core/types';
import { chatService } from './chatService';

export const barterService = {
    // Create a new barter request or conversation
    createBarter: async (requesterId: string, receiverId: string, offeredSkillId?: string, requestedSkillId?: string) => {
        try {
            const barterRef = collection(db, 'barters');
            const barterData: Partial<Barter> = {
                requesterId,
                receiverId,
                status: 'PENDING',
                createdAt: Date.now(),
                updatedAt: Date.now()
            };

            if (offeredSkillId) barterData.offeredSkillId = offeredSkillId;
            if (requestedSkillId) barterData.requestedSkillId = requestedSkillId;

            const docRef = await addDoc(barterRef, barterData);

            // Auto-send initial proposal message if a skill is requested
            if (requestedSkillId) {
                await chatService.sendMessage(
                    docRef.id,
                    requesterId,
                    'Proposed a swap',
                    'barter_proposal'
                );
            }

            return docRef.id;
        } catch (error: any) {
            throw new Error(error.message);
        }
    },

    // Find existing barter between two users
    findExistingBarter: async (user1Id: string, user2Id: string): Promise<Barter | null> => {
        try {
            // Check both directions: user1 -> user2 AND user2 -> user1
            // We fetch all barters for user1 and filter in memory since "OR" queries are limited here
            const allUserBarters = await barterService.getUserBarters(user1Id);

            // Find the most recent barter with user2 that is NOT terminal (Pending or Accepted)
            const existing = allUserBarters.find(b =>
                ((b.requesterId === user1Id && b.receiverId === user2Id) ||
                    (b.requesterId === user2Id && b.receiverId === user1Id)) &&
                (b.status === 'PENDING' || b.status === 'ACCEPTED')
            );

            return existing || null;
        } catch (error) {
            console.error('Error finding existing barter:', error);
            return null;
        }
    },

    // Get barter by ID
    getBarter: async (barterId: string): Promise<Barter | null> => {
        const docSnap = await getDoc(doc(db, 'barters', barterId));
        return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } as Barter : null;
    },

    // Get barters for a user (either requester or receiver)


    // Subscribe to barters for a user (Real-time)
    subscribeToUserBarters: (userId: string, callback: (barters: Barter[]) => void) => {
        try {
            const bartersRef = collection(db, 'barters');
            const q1 = query(bartersRef, where('requesterId', '==', userId));
            const q2 = query(bartersRef, where('receiverId', '==', userId));

            let barters1: Barter[] = [];
            let barters2: Barter[] = [];

            const mergeAndCallback = () => {
                const allBarters = [...barters1, ...barters2];
                // Deduplicate just in case (though IDs shouldn't overlap logic-wise)
                const unique = Array.from(new Map(allBarters.map(b => [b.id, b])).values());
                // Sort by updated descending
                unique.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
                callback(unique);
            };

            const unsub1 = onSnapshot(q1, (snapshot) => {
                barters1 = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Barter));
                mergeAndCallback();
            });

            const unsub2 = onSnapshot(q2, (snapshot) => {
                barters2 = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Barter));
                mergeAndCallback();
            });

            return () => {
                unsub1();
                unsub2();
            };
        } catch (error) {
            console.error('Error in subscribeToUserBarters:', error);
            return () => { };
        }
    },

    getUserBarters: async (userId: string): Promise<Barter[]> => {
        // ... (keep existing implementation)

        try {
            const bartersRef = collection(db, 'barters');
            // Firestore OR queries are separate, so we do two and merge, or simpler:
            // Just fetching where requester == userId
            const q1 = query(bartersRef, where('requesterId', '==', userId));
            const q2 = query(bartersRef, where('receiverId', '==', userId));

            const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);

            const barters: Barter[] = [];
            snap1.forEach(d => barters.push({ id: d.id, ...d.data() } as Barter));
            snap2.forEach(d => barters.push({ id: d.id, ...d.data() } as Barter));

            // Sort by updated descending
            return barters.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        } catch (error: any) {
            console.error(error);
            return [];
        }
    },

    // Update barter status
    updateStatus: async (barterId: string, status: Barter['status']) => {
        try {
            const barterRef = doc(db, 'barters', barterId);
            await updateDoc(barterRef, {
                status,
                updatedAt: Date.now()
            });
        } catch (error: any) {
            throw new Error(error.message);
        }
    },

    // Update barter details (e.g. for new proposal in existing chat)
    updateBarter: async (barterId: string, updates: Partial<Barter>) => {
        try {
            const barterRef = doc(db, 'barters', barterId);
            await updateDoc(barterRef, {
                ...updates,
                updatedAt: Date.now()
            });
        } catch (error: any) {
            throw new Error(error.message);
        }
    },
    // Please ensure deleteDoc is imported from 'firebase/firestore' at the top

    // Delete a barter (conversation)
    deleteBarter: async (barterId: string) => {
        try {
            await deleteDoc(doc(db, 'barters', barterId));
        } catch (error: any) {
            throw new Error(error.message);
        }
    },

    // Hide barter for a specific user (Soft Delete & Clear History)
    hideBarter: async (barterId: string, userId: string) => {
        try {
            const barterRef = doc(db, 'barters', barterId);
            await updateDoc(barterRef, {
                hiddenFor: arrayUnion(userId),
                [`deletedAt.${userId}`]: Date.now() // Record when they cleared the history
            });
        } catch (error: any) {
            throw new Error(error.message);
        }
    },

    // Mark barter as completed by one party
    completeBarter: async (barterId: string, userId: string, isRequester: boolean) => {
        try {
            const barterRef = doc(db, 'barters', barterId);
            const updateField = isRequester ? 'requesterCompleted' : 'receiverCompleted';

            // We first act optimistically or read-then-write. 
            // Ideally, transaction, but simple update for now.
            // Check if OTHER party also completed - if so, status = COMPLETED

            // We can't easily check the other field atomically without transaction, 
            // so we will just set the field. 
            // In a real app, use a Cloud Function or transaction to auto-set status to COMPLETED.
            // Here, we can do a quick check:
            const snap = await getDoc(barterRef);
            if (!snap.exists()) throw new Error('Barter not found');

            const data = snap.data() as Barter;
            const otherCompleted = isRequester ? data.receiverCompleted : data.requesterCompleted;

            const updates: any = {
                [updateField]: true,
                updatedAt: Date.now()
            };

            if (otherCompleted) {
                updates.status = 'COMPLETED';
            }

            await updateDoc(barterRef, updates);
        } catch (error: any) {
            throw new Error(error.message);
        }
    },

    // Submit a review
    submitReview: async (reviewData: Omit<import('../core/types').Review, 'id' | 'createdAt'>) => {
        try {
            // Add review
            const reviewsRef = collection(db, 'reviews');
            await addDoc(reviewsRef, {
                ...reviewData,
                createdAt: Date.now()
            });

            // Update user reputation/rating
            // This is heavy to do client-side, but adhering to the "client-heavy" nature here:
            // Fetch all reviews for this user to calc new average
            // In production, use Cloud Functions!
            const q = query(reviewsRef, where('revieweeId', '==', reviewData.revieweeId));
            const snapshot = await getDocs(q);

            let total = 0;
            let count = 0;
            snapshot.forEach(doc => {
                const data = doc.data();
                // Average of the 3 scores for this review
                const avgReview = (data.teachingScore + data.understandingScore + data.behaviorScore) / 3;
                total += avgReview;
                count++;
            });

            // Calculate new average if this review wasn't in snapshot yet (it might strict-consistency wise)
            // But let's trust the fetch includes it or add current one manually if we want to be safe, 
            // but standard firestore eventual consistency applies.
            // For simplicity, we just Recalculate based on what we fetched + current ONE if not found? 
            // Or just await the addDoc first (above), then query.

            if (count > 0) {
                const newRating = total / count;
                // Update User
                const userRef = doc(db, 'users', reviewData.revieweeId);
                await updateDoc(userRef, {
                    rating: parseFloat(newRating.toFixed(1)),
                    bartersCompleted: snapshot.size // approximate
                });

                // Update Skill Rating
                if (reviewData.skillId) {
                    const skillReviewsQuery = query(reviewsRef, where('skillId', '==', reviewData.skillId));
                    const skillSnapshot = await getDocs(skillReviewsQuery);

                    let sTotal = 0;
                    skillSnapshot.forEach(d => {
                        const rd = d.data();
                        sTotal += (rd.teachingScore + rd.understandingScore + rd.behaviorScore) / 3;
                    });

                    const newSkillRating = sTotal / skillSnapshot.size;
                    const skillRef = doc(db, 'skills', reviewData.skillId);
                    await updateDoc(skillRef, {
                        rating: parseFloat(newSkillRating.toFixed(1)),
                        reviewCount: skillSnapshot.size
                    });
                }
            }

        } catch (error: any) {
            throw new Error(error.message);
        }
    },

    // Get reviews for a user
    getReviewsForUser: async (userId: string): Promise<import('../core/types').Review[]> => {
        try {
            const reviewsRef = collection(db, 'reviews');
            const q = query(reviewsRef, where('revieweeId', '==', userId));
            const snapshot = await getDocs(q);

            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as import('../core/types').Review));
        } catch (error: any) {
            console.error('Error fetching reviews:', error);
            return [];
        }
    },

    // Get reviews for a specific skill
    getReviewsForSkill: async (skillId: string): Promise<import('../core/types').Review[]> => {
        try {
            const reviewsRef = collection(db, 'reviews');
            const q = query(reviewsRef, where('skillId', '==', skillId));
            const snapshot = await getDocs(q);

            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as import('../core/types').Review));
        } catch (error: any) {
            console.error('Error fetching reviews for skill:', error);
            return [];
        }
    },

    // Get all barter IDs between two users (for persistent chat history)
    getPastBarterIds: async (user1Id: string, user2Id: string): Promise<string[]> => {
        try {
            const all = await barterService.getUserBarters(user1Id);
            const common = all.filter(b =>
                (b.requesterId === user1Id && b.receiverId === user2Id) ||
                (b.requesterId === user2Id && b.receiverId === user1Id)
            );
            return common.map(b => b.id);
        } catch (e) {
            console.error(e);
            return [];
        }
    }
};
