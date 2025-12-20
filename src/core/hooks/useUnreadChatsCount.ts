import { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import { barterService } from '../../services/barterService';

export const useUnreadChatsCount = () => {
    const user = useStore((state) => state.user);
    const [unreadChatCount, setUnreadChatCount] = useState(0);

    useEffect(() => {
        if (!user) {
            setUnreadChatCount(0);
            return;
        }

        const unsubscribe = barterService.subscribeToUserBarters(user.id, (barters) => {
            // Count how many barters have > 0 unread messages for this user
            // AND are not hidden for this user
            const count = barters.filter(b =>
                (b.unreadCounts?.[user.id] || 0) > 0 &&
                !b.hiddenFor?.includes(user.id)
            ).length;
            setUnreadChatCount(count);
        });

        return () => unsubscribe();
    }, [user?.id]);

    return unreadChatCount;
};
