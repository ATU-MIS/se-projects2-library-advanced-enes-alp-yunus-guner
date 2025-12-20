import {
    collection,
    addDoc,
    query,
    where,
    orderBy,
    onSnapshot,
    updateDoc,
    doc,
    getDocs,
    deleteDoc,
    arrayUnion,
    getDoc,
    increment
} from 'firebase/firestore';
import { db } from '../core/config/firebaseConfig';
import { Message } from '../core/types';

export const chatService = {
    // Send a message (text or proposal)
    sendMessage: async (barterId: string, senderId: string, text: string, type: 'text' | 'barter_proposal' = 'text') => {
        try {
            const messagesRef = collection(db, 'messages');

            // If sending a new proposal, hide/deactivate old ones for this barter
            if (type === 'barter_proposal') {
                try {
                    const q = query(messagesRef, where('barterId', '==', barterId), where('type', '==', 'barter_proposal'));
                    const oldSnap = await getDocs(q);
                    const batch = oldSnap.docs.map(d => updateDoc(doc(db, 'messages', d.id), { type: 'text', text: 'Superseded proposal' })); // Change type or hide
                    // Better: actually hide them for all users
                    for (const d of oldSnap.docs) {
                        await updateDoc(doc(db, 'messages', d.id), { hiddenFor: ['SYSTEM_OLD_PROPOSAL'] });
                    }
                } catch (e) {
                    console.warn('Cleanup of old proposals failed', e);
                }
            }

            await addDoc(messagesRef, {
                barterId,
                senderId,
                text,
                type,
                createdAt: Date.now(),
                read: false
            });

            // Get barter to identify current receiver (to increment their badge)
            const barterRef = doc(db, 'barters', barterId);
            const barterSnap = await getDoc(barterRef);

            if (barterSnap.exists()) {
                const bData = barterSnap.data();
                const receiverId = bData.requesterId === senderId ? bData.receiverId : bData.requesterId;

                await updateDoc(barterRef, {
                    updatedAt: Date.now(),
                    hiddenFor: [], // Clear hidden list
                    lastMessage: {
                        text,
                        senderId,
                        createdAt: Date.now()
                    },
                    [`unreadCounts.${receiverId}`]: increment(1)
                });
            }
        } catch (error: any) {
            throw new Error(error.message);
        }
    },

    // Subscribe to messages for a specific barter/chat
    subscribeToMessages: (barterId: string | string[], callback: (messages: Message[]) => void) => {
        const messagesRef = collection(db, 'messages');

        // Handle array for persistent history
        let q;
        if (Array.isArray(barterId)) {
            if (barterId.length === 0) {
                callback([]);
                return () => { };
            }
            // Limit to 30 for Firestore 'in' query limit
            const limitedIds = barterId.slice(0, 30);
            q = query(
                messagesRef,
                where('barterId', 'in', limitedIds)
            );
        } else {
            q = query(
                messagesRef,
                where('barterId', '==', barterId)
            );
        }

        return onSnapshot(q, (snapshot) => {
            const messages = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as Message[];

            // Sort by createdAt ascending
            messages.sort((a, b) => a.createdAt - b.createdAt);

            callback(messages);
        }, (error) => {
            console.error('Error subscribing to messages:', error);
        });
    },

    // Delete a message (Hard Delete - Not used for soft delete requirement)
    deleteMessage: async (messageId: string) => {
        try {
            await deleteDoc(doc(db, 'messages', messageId));
        } catch (error: any) {
            throw new Error(error.message);
        }
    },

    // Link message for soft delete
    hideMessage: async (messageId: string, userId: string) => {
        try {
            await updateDoc(doc(db, 'messages', messageId), {
                hiddenFor: arrayUnion(userId)
            });
        } catch (error: any) {
            throw new Error(error.message);
        }
    },

    // Mark messages as read
    markAsRead: async (barterId: string, userId: string) => {
        // This is simple: find all unread messages in this barter NOT sent by user and update them
        // Real app might do batch updates
        const messagesRef = collection(db, 'messages');
        const q = query(
            messagesRef,
            where('barterId', '==', barterId),
            where('read', '==', false),
            where('senderId', '!=', userId) // Firestore requires composite index for this specific query sometimes
        );

        // Fallback if index missing: just fetch all unread for barter
        // For MVP, simplistic:
        try {
            const snapshot = await getDocs(query(messagesRef, where('barterId', '==', barterId), where('read', '==', false)));
            snapshot.forEach(async (d) => {
                if (d.data().senderId !== userId) {
                    await updateDoc(doc(db, 'messages', d.id), { read: true });
                }
            });

            // Reset unread count on barter
            const barterRef = doc(db, 'barters', barterId);
            await updateDoc(barterRef, {
                [`unreadCounts.${userId}`]: 0
            });
        } catch (e) {
            console.warn('Error marking read:', e);
        }
    },
    // Set typing status
    setTypingStatus: async (barterId: string, userId: string, isTyping: boolean) => {
        try {
            const barterRef = doc(db, 'barters', barterId);
            await updateDoc(barterRef, {
                [`typing.${userId}`]: isTyping
            });
        } catch (error) {
            // Ssh, silent fail for typing status to avoid alerting user
            console.warn('Typing update failed', error);
        }
    }
};
