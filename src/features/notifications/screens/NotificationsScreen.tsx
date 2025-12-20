import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../../core/store/useStore';
import { notificationService } from '../../../services/notificationService';
import { Notification } from '../../../core/types/notification';

export const NotificationsScreen = () => {
    const user = useStore(state => state.user);
    const navigation = useNavigation();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;

        const unsubscribe = notificationService.subscribeToNotifications(user.id, (data) => {
            setNotifications(data);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user]);

    const { top } = useSafeAreaInsets();

    const handlePress = async (notification: Notification) => {
        if (!notification.read) {
            await notificationService.markAsRead(notification.id);
        }

        // Navigate based on type
        switch (notification.type) {
            case 'BARTER_REQUEST':
            case 'BARTER_ACCEPTED':
            case 'BARTER_REJECTED':
                // Navigate to Chat with barterId if available
                if (notification.relatedId) {
                    (navigation as any).navigate('Chat', { barterId: notification.relatedId });
                }
                break;
            case 'REVIEW_RECEIVED':
                // Maybe navigate to own profile?
                (navigation as any).navigate('Profile');
                break;
            default:
                break;
        }
    };

    const handleMarkAllRead = async () => {
        if (!user) return;
        await notificationService.markAllAsRead(user.id);
    };

    const handleClearAll = () => {
        if (!user || notifications.length === 0) return;

        Alert.alert(
            'Clear Notifications',
            'Are you sure you want to delete all notifications?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Clear All',
                    style: 'destructive',
                    onPress: async () => {
                        await notificationService.deleteAllNotifications(user.id);
                    }
                }
            ]
        );
    };

    const renderItem = ({ item }: { item: Notification }) => {
        let iconName: any = 'notifications';
        let iconColor = '#6b7280';
        let bgColor = item.read ? 'bg-white dark:bg-gray-900' : 'bg-blue-50 dark:bg-gray-800';

        if (item.type === 'BARTER_REQUEST') {
            iconName = 'swap-horizontal';
            iconColor = '#2563eb';
        } else if (item.type === 'BARTER_ACCEPTED') {
            iconName = 'checkmark-circle';
            iconColor = '#059669';
        } else if (item.type === 'REVIEW_RECEIVED') {
            iconName = 'star';
            iconColor = '#f59e0b';
        }

        return (
            <TouchableOpacity
                className={`flex-row p-4 border-b border-gray-100 dark:border-gray-800 items-start ${bgColor}`}
                onPress={() => handlePress(item)}
            >
                <View className={`w-10 h-10 rounded-full items-center justify-center mr-3 bg-gray-100 dark:bg-gray-700`}>
                    <Ionicons name={iconName} size={20} color={iconColor} />
                </View>
                <View className="flex-1">
                    <Text className={`text-gray-900 dark:text-white mb-1 ${item.read ? 'font-normal' : 'font-bold'}`}>
                        {item.title}
                    </Text>
                    <Text className="text-gray-600 dark:text-gray-300 text-sm leading-5">
                        {item.message}
                    </Text>
                    <Text className="text-gray-400 dark:text-gray-500 text-xs mt-2">
                        {new Date(item.createdAt).toLocaleDateString()}
                    </Text>
                </View>
                {!item.read && (
                    <View className="w-2 h-2 rounded-full bg-blue-600 mt-2" />
                )}
            </TouchableOpacity>
        );
    };

    if (!user) {
        return (
            <View className="flex-1 items-center justify-center bg-white dark:bg-gray-900">
                <Text className="text-gray-500 dark:text-gray-400">Please login to see notifications.</Text>
            </View>
        );
    }

    return (
        <View className="flex-1 bg-white dark:bg-gray-900" style={{ paddingTop: top }}>
            <View className="flex-row items-center justify-between p-4 border-b border-gray-100 dark:border-gray-800">
                <Text className="text-2xl font-bold text-gray-900 dark:text-white">Notifications</Text>
                <View className="flex-row items-center gap-6">
                    <TouchableOpacity onPress={handleMarkAllRead}>
                        <Text className="text-blue-600 font-medium">Mark read</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleClearAll}>
                        <Text className="text-red-500 font-medium">Clear all</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <FlatList
                data={notifications}
                renderItem={renderItem}
                keyExtractor={item => item.id}
                contentContainerStyle={{ paddingBottom: 20 }}
                ListEmptyComponent={
                    <View className="items-center justify-center py-20">
                        <Ionicons name="notifications-off-outline" size={48} color="#d1d5db" />
                        <Text className="text-gray-500 dark:text-gray-400 mt-4">No notifications yet</Text>
                    </View>
                }
            />
        </View>
    );
};
