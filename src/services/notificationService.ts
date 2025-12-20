import { collection, addDoc, query, where, orderBy, onSnapshot, updateDoc, doc, getDocs, writeBatch } from 'firebase/firestore';
import { db } from '../core/config/firebaseConfig';
import { Notification } from '../core/types/notification';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { userService } from './userService';

import Constants, { ExecutionEnvironment } from 'expo-constants';

class NotificationService {
    private collectionRef = collection(db, 'notifications');

    async registerForPushNotificationsAsync() {
        let token;

        // SKIP FOR EXPO GO ON ANDROID
        const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
        if (isExpoGo && Platform.OS === 'android') {
            console.log('Skipping Push Notification registration on Expo Go (Android). Use a Development Build to test.');
            return;
        }

        if (Platform.OS === 'android') {
            await Notifications.setNotificationChannelAsync('default', {
                name: 'default',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#FF231F7C',
            });
        }

        if (Device.isDevice) {
            const { status: existingStatus } = await Notifications.getPermissionsAsync();
            let finalStatus = existingStatus;
            if (existingStatus !== 'granted') {
                const { status } = await Notifications.requestPermissionsAsync();
                finalStatus = status;
            }
            if (finalStatus !== 'granted') {
                console.log('Failed to get push token for push notification!');
                return;
            }

            // Get the token
            try {
                // Constants.expoConfig?.extra?.eas?.projectId is the standard way if using EAS
                // process.env.EXPO_PUBLIC_PROJECT_ID is manual

                // Fallback or check
                const projectId = process.env.EXPO_PUBLIC_PROJECT_ID;

                if (!projectId) {
                    console.warn('Project ID not found. Push notifications will not work. Run "eas build:configure" or set EXPO_PUBLIC_PROJECT_ID.');
                    return; // Exit early to avoid crash
                }

                token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
                console.log('Expo Push Token:', token);
            } catch (e: any) {
                // Handle specific Android Expo Go error
                if (e.message && e.message.includes('removed from Expo Go')) {
                    console.warn('Push notifications are not supported in Expo Go on Android SDK 53+. You must use a Development Build.');
                } else {
                    console.error('Error getting push token:', e);
                }
            }
        } else {
            console.log('Must use physical device for Push Notifications');
        }

        return token;
    }

    async sendPushNotification(expoPushToken: string, title: string, body: string, data?: any) {
        const message = {
            to: expoPushToken,
            sound: 'default',
            title: title,
            body: body,
            data: data,
            priority: 'high',
            android: {
                channelId: 'default',
                priority: 'high',
                vibrate: [0, 250, 250, 250],
            },
        };

        try {
            await fetch('https://exp.host/--/api/v2/push/send', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'Accept-encoding': 'gzip, deflate',
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(message),
            });
        } catch (error) {
            console.error('Error sending push notification:', error);
        }
    }

    async createNotification(notification: Omit<Notification, 'id'>) {
        try {
            // 1. Create in Firestore (existing logic)
            await addDoc(this.collectionRef, notification);

            // 2. Send Push Notification if user has token
            const recipient = await userService.getUser(notification.userId);
            if (recipient?.pushToken) {
                await this.sendPushNotification(
                    recipient.pushToken,
                    notification.title,
                    notification.message,
                    { relatedId: notification.relatedId, type: notification.type }
                );
            }
        } catch (error) {
            console.error('Error creating notification:', error);
        }
    }

    // Real-time listener for user's notifications
    subscribeToNotifications(userId: string, callback: (notifications: Notification[]) => void) {
        const q = query(
            this.collectionRef,
            where('userId', '==', userId),
            orderBy('createdAt', 'desc')
        );

        return onSnapshot(q, (snapshot) => {
            const notifications = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as Notification));
            callback(notifications);
        });
    }

    async markAsRead(notificationId: string) {
        try {
            const docRef = doc(this.collectionRef, notificationId);
            await updateDoc(docRef, { read: true });
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    }

    async markAllAsRead(userId: string) {
        try {
            const q = query(
                this.collectionRef,
                where('userId', '==', userId),
                where('read', '==', false)
            );
            const snapshot = await getDocs(q);
            const batch = writeBatch(db);

            snapshot.docs.forEach((d) => {
                batch.update(d.ref, { read: true });
            });

            await batch.commit();
        } catch (error) {
            console.error('Error marking all notifications as read:', error);
        }
    }

    async deleteAllNotifications(userId: string) {
        try {
            const q = query(
                this.collectionRef,
                where('userId', '==', userId)
            );
            const snapshot = await getDocs(q);
            const batch = writeBatch(db);

            snapshot.docs.forEach((d) => {
                batch.delete(d.ref);
            });

            await batch.commit();
        } catch (error) {
            console.error('Error deleting all notifications:', error);
        }
    }
}

export const notificationService = new NotificationService();
