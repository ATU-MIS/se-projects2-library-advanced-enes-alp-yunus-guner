import { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import { notificationService } from '../../services/notificationService';
import { Notification } from '../types/notification';

export const useUnreadNotifications = () => {
    const user = useStore((state) => state.user);
    const [unreadCount, setUnreadCount] = useState(0);

    useEffect(() => {
        if (!user) {
            setUnreadCount(0);
            return;
        }

        const unsubscribe = notificationService.subscribeToNotifications(user.id, (notifications) => {
            const count = notifications.filter(n => !n.read).length;
            setUnreadCount(count);
        });

        return () => unsubscribe();
    }, [user?.id]);

    return unreadCount;
};
