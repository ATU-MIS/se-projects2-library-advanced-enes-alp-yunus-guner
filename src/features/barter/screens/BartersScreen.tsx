import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../core/types/navigation';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../../core/store/useStore';
import { barterService } from '../../../services/barterService';
import { userService } from '../../../services/userService';
import { Barter, User } from '../../../core/types';
import { useFocusEffect } from '@react-navigation/native';
import { RateUserModal } from '../components/RateUserModal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type BartersNavProp = NativeStackNavigationProp<RootStackParamList, 'Main'>;

export const BartersScreen = () => {
    const navigation = useNavigation<BartersNavProp>();

    const user = useStore(state => state.user);
    const [barters, setBarters] = useState<(Barter & { otherUser?: User; offeredSkill?: any; requestedSkill?: any })[]>([]);
    const [loading, setLoading] = useState(true);

    const [rateModalVisible, setRateModalVisible] = useState(false);
    const [selectedBarterForRating, setSelectedBarterForRating] = useState<(Barter & { otherUser?: User }) | null>(null);

    React.useEffect(() => {
        if (!user) return;
        setLoading(true);

        const handleBartersUpdate = async (updatedBarters: Barter[]) => {
            try {
                // Self-healing: Check for barters that are fully completed but status is stuck
                updatedBarters.forEach(async (b) => {
                    if (b.status === 'ACCEPTED' && b.requesterCompleted && b.receiverCompleted) {
                        console.log('Fixing stuck barter:', b.id);
                        await barterService.updateStatus(b.id, 'COMPLETED');
                    }
                });

                // Enrich with other user details and skills
                const enrichedResults = await Promise.all(updatedBarters.map(async (b) => {
                    try {
                        const otherId = b.requesterId === user.id ? b.receiverId : b.requesterId;
                        let otherUser: User | null = null;
                        try {
                            otherUser = await userService.getUser(otherId);
                        } catch (err) {
                            console.warn('Failed to fetch user', otherId, err);
                        }

                        let offeredSkill, requestedSkill;
                        try {
                            if (b.offeredSkillId) {
                                offeredSkill = await import('../../../services/skillService').then(m => m.skillService.getSkillById(b.offeredSkillId!)).catch(() => null);
                            }
                        } catch (e) { console.warn('Failed to fetch offered skill', e); }

                        try {
                            if (b.requestedSkillId) {
                                requestedSkill = await import('../../../services/skillService').then(m => m.skillService.getSkillById(b.requestedSkillId!)).catch(() => null);
                            }
                        } catch (e) { console.warn('Failed to fetch requested skill', e); }

                        // Fallback for missing user
                        const safeOtherUser = otherUser || {
                            id: otherId,
                            fullName: 'Unknown User',
                            createdAt: 0,
                            email: '',
                            skillsOffered: [],
                            skillsWanted: []
                        } as User;

                        return { ...b, otherUser: safeOtherUser, offeredSkill, requestedSkill };
                    } catch (e) {
                        console.error('Error processing barter', b.id, e);
                        return null;
                    }
                }));

                const enriched = enrichedResults.filter(item => item !== null) as (Barter & { otherUser: User })[];

                setBarters(enriched.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)));
            } catch (error) {
                console.error('Error enriching barters:', error);
            } finally {
                setLoading(false);
            }
        };

        const unsubscribe = barterService.subscribeToUserBarters(user.id, handleBartersUpdate);

        return () => {
            unsubscribe();
        };
    }, [user?.id]); // Only re-subscribe if user ID changes

    const [selectedTab, setSelectedTab] = useState<'chats' | 'active' | 'history'>('chats');

    // Filter Logic
    const displayBarters = React.useMemo(() => {
        if (!user) return [];
        if (selectedTab === 'chats') {
            // Show all chats NOT hidden by me, but only ONE per user (most recent)
            // User requested: If accepted, remove from chats (only show in active)
            const visibleChats = barters.filter(b =>
                !b.hiddenFor?.includes(user!.id) &&
                b.status !== 'ACCEPTED' &&
                b.status !== 'COMPLETED'
            );

            const uniqueUserChats = new Map<string, typeof barters[0]>();
            visibleChats.forEach(b => {
                const existing = uniqueUserChats.get(b.otherUser?.id || 'unknown');
                if (!existing || (b.updatedAt || 0) > (existing.updatedAt || 0)) {
                    uniqueUserChats.set(b.otherUser?.id || 'unknown', b);
                }
            });

            return Array.from(uniqueUserChats.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        }
        if (selectedTab === 'active') return barters.filter(b => b.status === 'ACCEPTED');
        if (selectedTab === 'history') return barters.filter(b => b.status === 'COMPLETED');
        return [];
    }, [selectedTab, barters, user]);

    const renderBarter = ({ item }: { item: Barter & { otherUser?: User; offeredSkill?: any; requestedSkill?: any } }) => (
        <TouchableOpacity
            className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm mb-3 flex-row items-center"
            onPress={() => (navigation as any).navigate('Chat', { barterId: item.id })}
            onLongPress={() => {
                Alert.alert(
                    'Remove from Chats',
                    'Remove this conversation from your chat list? The deal details will remain in Active/History tabs.',
                    [
                        { text: 'Cancel', style: 'cancel' },
                        {
                            text: 'Remove',
                            style: 'destructive',
                            onPress: async () => {
                                if (!user) return;
                                try {
                                    await barterService.hideBarter(item.id, user.id);
                                    // Subscription will auto-update or we can optimistically update?
                                    // Subscription updates trigger re-render, but local state update is instant feedback
                                    setBarters(prev => prev.map(b =>
                                        b.id === item.id
                                            ? { ...b, hiddenFor: [...(b.hiddenFor || []), user.id] }
                                            : b
                                    ));
                                } catch (error) {
                                    Alert.alert('Error', 'Failed to remove conversation');
                                }
                            }
                        }
                    ]
                );
            }}
        >
            <View className="w-14 h-14 rounded-full bg-gray-200 overflow-hidden items-center justify-center">
                {item.otherUser?.photoURL ? (
                    <Image
                        source={{ uri: item.otherUser.photoURL }}
                        className="w-full h-full"
                    />
                ) : (
                    <Text className="font-bold text-gray-500 text-xl">{item.otherUser?.fullName?.charAt(0) || '?'}</Text>
                )}
            </View>

            <View className="flex-1 ml-4">
                <View className="flex-row justify-between mb-1">
                    <Text className="font-bold text-gray-900 dark:text-white text-base">{item.otherUser?.fullName || 'Unknown User'}</Text>
                    <Text className="text-xs text-gray-400 dark:text-gray-500">{new Date(item.updatedAt || item.createdAt).toLocaleDateString()}</Text>
                </View>

                <View className="flex-row justify-between pr-2">
                    <Text className="text-gray-500 dark:text-gray-400 text-sm mb-2 flex-1 mr-2" numberOfLines={1}>
                        {item.lastMessage?.text
                            ? (item.lastMessage.senderId === user?.id ? 'You: ' : '') + item.lastMessage.text
                            : (item.status === 'PENDING' ? 'New Request' : 'Chat active')}
                    </Text>
                    {/* Unread Badge */}
                    {user && (item.unreadCounts?.[user.id] || 0) > 0 && (
                        <View className="bg-green-500 rounded-full h-5 min-w-[20px] items-center justify-center px-1">
                            <Text className="text-white text-xs font-bold">{item.unreadCounts![user.id]}</Text>
                        </View>
                    )}
                </View>

                <View className="flex-row items-center justify-between mt-1">
                    <View className="flex-row space-x-2">
                        <View className="bg-teal-50 px-2 py-0.5 rounded">
                            <Text className="text-teal-700 text-[10px] font-bold">Swap Request</Text>
                        </View>
                    </View>
                    <View className={`px-2 py-0.5 rounded ${item.status === 'ACCEPTED' ? 'bg-green-100' : 'bg-orange-100'}`}>
                        <Text className={`text-[10px] font-bold ${item.status === 'ACCEPTED' ? 'text-green-700' : 'text-orange-700'}`}>{item.status}</Text>
                    </View>
                </View>
            </View>
        </TouchableOpacity>
    );

    const handleCompleteBarter = (barter: Barter & { otherUser?: User }) => {
        setSelectedBarterForRating(barter);
        setRateModalVisible(true);
    };

    const handleSubmitRating = async (ratings: { teaching: number; understanding: number; behavior: number; comment: string }) => {
        if (!selectedBarterForRating || !user) return;

        try {
            const isRequester = selectedBarterForRating.requesterId === user.id;

            // 1. Mark barter as completed for this user
            await barterService.completeBarter(selectedBarterForRating.id, user.id, isRequester);

            // 2. Submit Review
            await barterService.submitReview({
                barterId: selectedBarterForRating.id,
                reviewerId: user.id,
                reviewerName: user.fullName || 'Anonymous',
                revieweeId: selectedBarterForRating.otherUser?.id || '',
                skillId: isRequester
                    ? selectedBarterForRating.requestedSkillId || ''
                    : selectedBarterForRating.offeredSkillId || '',
                teachingScore: ratings.teaching,
                understandingScore: ratings.understanding,
                behaviorScore: ratings.behavior,
                comment: ratings.comment,
            });

            // Notification Trigger
            try {
                await import('../../../services/notificationService').then(m => m.notificationService.createNotification({
                    userId: selectedBarterForRating.otherUser?.id || '',
                    type: 'REVIEW_RECEIVED',
                    title: 'New Review',
                    message: `${user.fullName} rated you ${((ratings.teaching + ratings.understanding + ratings.behavior) / 3).toFixed(1)} stars!`,
                    relatedId: selectedBarterForRating.id,
                    read: false,
                    createdAt: Date.now()
                }));
            } catch (err) {
                console.warn('Failed to send notification', err);
            }

            Alert.alert('Success', 'Thank you for your feedback! Barter marked as completed.');

            // Refresh list
            // Just locally updating to avoid full refetch for smoothness, or just trigger refetch
            setBarters(prev => prev.map(b => {
                if (b.id === selectedBarterForRating.id) {
                    // Optimistic update: if I completed, and maybe now it's fully completed?
                    // Ideally we'd re-fetch status, but for now just let it sit or move to history if we had one.
                    // Since we filter mostly by status, if status changed to COMPLETED it might disappear from "Active" if we filter active differently.
                    // But here displayBarters is just ACCEPTED. COMPLETED is a different status.
                    // If logic says completed updates status to COMPLETED, it will disappear from "Active Swaps" (filtered by ACCEPTED).
                    // That is desired behavior.
                    return { ...b };
                }
                return b;
            }));
            // Force re-fetch to get correct status update if it changed to COMPLETED
            // fetchBarters() re-called via effect dependency if we updated a dep, but we didn't. 
            // We can just rely on the user refreshing or navigating back/forth. 

        } catch (error) {
            Alert.alert('Error', 'Failed to complete barter. Please try again.');
            console.error(error);
        }
    };



    const renderActiveSwap = ({ item }: { item: Barter & { otherUser?: User; offeredSkill?: any; requestedSkill?: any } }) => (
        <View className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm mb-3">
            <View className="flex-row items-center border-b border-gray-100 dark:border-gray-700 pb-3 mb-3">
                <View className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden items-center justify-center mr-3">
                    {item.otherUser?.photoURL ? (
                        <Image source={{ uri: item.otherUser.photoURL }} className="w-full h-full" />
                    ) : (
                        <Text className="font-bold text-gray-500">{item.otherUser?.fullName?.charAt(0) || '?'}</Text>
                    )}
                </View>
                <View>
                    <Text className="font-bold text-gray-900 dark:text-white">{item.otherUser?.fullName || 'Unknown User'}</Text>
                    <Text className="text-xs text-green-600 font-bold">Active Deal</Text>
                </View>
            </View>

            <View className="flex-row justify-between items-center mb-4">
                <View className="flex-1">
                    <Text className="text-xs text-gray-500 dark:text-gray-400 mb-1">You Offer</Text>
                    <Text className="font-bold text-gray-800 dark:text-gray-200" numberOfLines={1}>{item.offeredSkill?.title || 'Unknown Skill'}</Text>
                </View>
                <Ionicons name="swap-horizontal" size={20} color="#0d9488" style={{ marginHorizontal: 10 }} />
                <View className="flex-1 items-end">
                    <Text className="text-xs text-gray-500 dark:text-gray-400 mb-1">You Receive</Text>
                    <Text className="font-bold text-gray-800 dark:text-gray-200 text-right" numberOfLines={1}>{item.requestedSkill?.title || 'Unknown Skill'}</Text>
                </View>
            </View>

            <View className="flex-row gap-2">
                <TouchableOpacity
                    className="flex-1 bg-teal-50 py-3 rounded-lg items-center user-select-none"
                    onPress={() => (navigation as any).navigate('Chat', { barterId: item.id })}
                >
                    <Text className="text-teal-700 font-bold">Chat</Text>
                </TouchableOpacity>
                {
                    // Check completion status based on role
                    ((item.requesterId === user?.id && item.requesterCompleted) ||
                        (item.receiverId === user?.id && item.receiverCompleted)) ? (
                        <View className="flex-1 bg-gray-100 py-3 rounded-lg items-center shadow-sm opacity-80">
                            <Text className="text-gray-500 font-bold text-xs text-center">Waiting for Confirmation</Text>
                        </View>
                    ) : (
                        <TouchableOpacity
                            className="flex-1 bg-blue-600 py-3 rounded-lg items-center user-select-none shadow-sm"
                            onPress={() => handleCompleteBarter(item)}
                        >
                            <Text className="text-white font-bold">Complete & Rate</Text>
                        </TouchableOpacity>
                    )
                }
            </View>
        </View>
    );

    const renderCompletedBarter = ({ item }: { item: Barter & { otherUser?: User; offeredSkill?: any; requestedSkill?: any } }) => (
        <View className="bg-gray-50 dark:bg-gray-800/80 p-4 rounded-xl border border-gray-200 dark:border-gray-700 mb-3 opacity-90">
            <View className="flex-row items-center border-b border-gray-200 dark:border-gray-700 pb-3 mb-3">
                <View className="w-10 h-10 rounded-full bg-gray-300 overflow-hidden items-center justify-center mr-3 grayscale">
                    {item.otherUser?.photoURL ? (
                        <Image source={{ uri: item.otherUser.photoURL }} className="w-full h-full" />
                    ) : (
                        <Text className="font-bold text-gray-500">{item.otherUser?.fullName?.charAt(0) || '?'}</Text>
                    )}
                </View>
                <View>
                    <Text className="font-bold text-gray-600 dark:text-gray-300">{item.otherUser?.fullName || 'Unknown User'}</Text>
                    <Text className="text-xs text-gray-500 dark:text-gray-500 font-bold">Completed on {new Date(item.updatedAt || Date.now()).toLocaleDateString()}</Text>
                </View>
                <View className="ml-auto bg-green-100 px-2 py-1 rounded">
                    <Text className="text-green-700 text-xs font-bold">Done</Text>
                </View>
            </View>

            <View className="flex-row justify-between items-center">
                <View className="flex-1">
                    <Text className="text-xs text-gray-400 dark:text-gray-500 mb-1">You Offered</Text>
                    <Text className="font-bold text-gray-600 dark:text-gray-400 line-through" numberOfLines={1}>{item.offeredSkill?.title || 'Unknown Skill'}</Text>
                </View>
                <Ionicons name="checkmark-circle" size={20} color="#9ca3af" style={{ marginHorizontal: 10 }} />
                <View className="flex-1 items-end">
                    <Text className="text-xs text-gray-400 dark:text-gray-500 mb-1">Received</Text>
                    <Text className="font-bold text-gray-600 dark:text-gray-400 line-through text-right" numberOfLines={1}>{item.requestedSkill?.title || 'Unknown Skill'}</Text>
                </View>
            </View>
        </View>
    );

    const { top } = useSafeAreaInsets();

    // Add extra padding (e.g. 10px) as requested by user
    return (
        <View className="flex-1 bg-white dark:bg-gray-900 p-4" style={{ paddingTop: top + 10 }}>
            <Text className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">My Barters</Text>

            {/* Tabs */}
            <View className="flex-row bg-gray-100 dark:bg-gray-800 p-1 rounded-xl mb-6">
                <TouchableOpacity
                    className={`flex-1 py-2 rounded-lg items-center ${selectedTab === 'chats' ? 'bg-white dark:bg-gray-700 shadow-sm' : ''}`}
                    onPress={() => setSelectedTab('chats')}
                >
                    <Text className={`font-bold ${selectedTab === 'chats' ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>Chats</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    className={`flex-1 py-2 rounded-lg items-center ${selectedTab === 'active' ? 'bg-white dark:bg-gray-700 shadow-sm' : ''}`}
                    onPress={() => setSelectedTab('active')}
                >
                    <Text className={`font-bold ${selectedTab === 'active' ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>Active</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    className={`flex-1 py-2 rounded-lg items-center ${selectedTab === 'history' ? 'bg-white dark:bg-gray-700 shadow-sm' : ''}`}
                    onPress={() => setSelectedTab('history')}
                >
                    <Text className={`font-bold ${selectedTab === 'history' ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>History</Text>
                </TouchableOpacity>
            </View>

            <FlatList
                data={displayBarters}
                renderItem={selectedTab === 'chats' ? renderBarter : (selectedTab === 'active' ? renderActiveSwap : renderCompletedBarter)}
                keyExtractor={item => item.id}
                contentContainerStyle={{ paddingBottom: 20 }}
                ListEmptyComponent={
                    <View className="items-center justify-center mt-20">
                        <Ionicons name={selectedTab === 'chats' ? "chatbubbles-outline" : "swap-horizontal-outline"} size={48} color="#e5e7eb" />
                        <Text className="text-gray-400 mt-4 text-center">
                            {selectedTab === 'chats' ? 'No active conversations.' : (selectedTab === 'active' ? 'No active swaps.' : 'No filtered history.')}
                        </Text>
                    </View>
                }
            />
            <RateUserModal
                visible={rateModalVisible}
                onClose={() => setRateModalVisible(false)}
                onSubmit={handleSubmitRating}
                userName={selectedBarterForRating?.otherUser?.fullName || 'User'}
            />
        </View>
    );
};
