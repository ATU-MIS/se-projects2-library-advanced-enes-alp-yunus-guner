import React, { useState } from 'react';
import { View, Text, ScrollView, Image, TouchableOpacity, Dimensions, Alert } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../../core/types/navigation';
import { skillService } from '../../../services/skillService';
import { barterService } from '../../../services/barterService';
import { useStore } from '../../../core/store/useStore';
import { Skill, User } from '../../../core/types';
import { userService } from '../../../services/userService';
import { getSkillImage } from '../../../utils/categoryImages';
import { getProfileImage } from '../../../utils/userUtils';

type SkillDetailsRouteProp = RouteProp<RootStackParamList, 'SkillDetails'>;

export const SkillDetailsScreen = () => {
    const navigation = useNavigation();
    const route = useRoute<SkillDetailsRouteProp>();

    const { skillId } = route.params;
    const currentUser = useStore(state => state.user);

    const [activeTab, setActiveTab] = useState<'Description' | 'Reviews' | 'Location'>('Description');

    const [skill, setSkill] = useState<Skill | null>(null);
    const [author, setAuthor] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    const [reviews, setReviews] = useState<any[]>([]);

    React.useEffect(() => {
        const fetchDetails = async () => {
            try {
                const s = await skillService.getSkillById(skillId);
                if (s) {
                    setSkill(s);
                    const u = await userService.getUser(s.userId);
                    setAuthor(u);
                    const r = await barterService.getReviewsForSkill(skillId);
                    setReviews(r);
                }
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };
        fetchDetails();
    }, [skillId]);

    const handleDelete = () => {
        Alert.alert(
            'Delete Skill',
            'Are you sure you want to delete this skill? This action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            setLoading(true);
                            if (skill) {
                                await skillService.deleteSkill(skill.id);
                                Alert.alert('Success', 'Skill deleted', [
                                    { text: 'OK', onPress: () => navigation.goBack() }
                                ]);
                            }
                        } catch (error) {
                            Alert.alert('Error', 'Failed to delete skill');
                            setLoading(false);
                        }
                    }
                }
            ]
        );
    };

    const [requesting, setRequesting] = useState(false);
    const processingRef = React.useRef(false);

    const handleRequestBarter = async () => {
        if (!currentUser || !skill || !author || requesting || processingRef.current) return;

        processingRef.current = true;
        setRequesting(true);

        if (currentUser.id === skill.userId) {
            Alert.alert("Error", "You can't barter with yourself!");
            return;
        }

        if (!currentUser.skillsOffered || currentUser.skillsOffered.length === 0) {
            Alert.alert("No Skills to Offer", "Please post a skill first to offer in exchange.");
            return;
        }

        setRequesting(true);
        const myOfferedSkillId = null;

        try {
            // Check for existing barter to unify chat
            const existingBarter = await barterService.findExistingBarter(currentUser.id, skill.userId);

            let barterId = existingBarter?.id;

            if (barterId) {
                // If there's already a pending proposal by ME, don't send another one until resolved.
                if (existingBarter?.status === 'PENDING' && existingBarter?.requesterId === currentUser.id && existingBarter?.requestedSkillId === skill.id) {
                    Alert.alert('Request Pending', 'You already have a pending request for this skill. Please wait for a response.', [
                        { text: 'Go to Chat', onPress: () => (navigation as any).navigate('Chat', { barterId }) }
                    ]);
                    setRequesting(false);
                    return;
                }

                // Update existing barter with new proposal
                await barterService.updateBarter(barterId, {
                    offeredSkillId: myOfferedSkillId,
                    requestedSkillId: skill.id,
                    status: 'PENDING',
                    requesterId: currentUser.id, // Update requester to me
                    receiverId: skill.userId     // Update receiver to them
                });

                // Send proposal message
                await import('../../../services/chatService').then(m => m.chatService.sendMessage(
                    barterId!,
                    currentUser.id,
                    'Requested a swap',
                    'barter_proposal'
                ));

            } else {
                // Create new
                barterId = await barterService.createBarter(
                    currentUser.id,
                    skill.userId,
                    myOfferedSkillId || undefined,
                    skill.id
                );
            }

            // Notification Trigger
            try {
                await import('../../../services/notificationService').then(m => m.notificationService.createNotification({
                    userId: skill.userId, // Recipient: Skill Owner
                    type: 'BARTER_REQUEST',
                    title: 'New Barter Request',
                    message: `${currentUser.fullName} wants to swap skills with you for "${skill.title}"`,
                    relatedId: barterId,
                    read: false,
                    createdAt: Date.now()
                }));
            } catch (err) {
                console.warn('Failed to send notification', err);
            }

            Alert.alert('Success', 'Barter request sent!', [
                { text: 'Go to Chat', onPress: () => (navigation as any).navigate('Chat', { barterId }) }
            ]);
        } catch (e) {
            console.error(e);
            Alert.alert('Error', 'Failed to send request');
        } finally {
            processingRef.current = false;
            setRequesting(false);
        }
    };

    if (loading || !skill) {
        return <View className="flex-1 items-center justify-center"><Text>Loading...</Text></View>;
    }

    return (
        <View className="flex-1 bg-white dark:bg-gray-900">
            <ScrollView className="flex-1">
                {/* Hero Image */}
                <View className="relative h-64 w-full">


                    <Image
                        source={{ uri: getSkillImage(skill.imageUrl, skill.category) }}
                        className="w-full h-full"
                        resizeMode="cover"
                    />
                    {/* Header Actions */}
                    <View className="absolute top-14 left-4 z-10">
                        <TouchableOpacity
                            onPress={() => navigation.goBack()}
                            className="w-10 h-10 bg-white dark:bg-gray-800 rounded-full items-center justify-center shadow-sm"
                        >
                            <Ionicons name="arrow-back" size={24} color={useStore.getState().theme === 'dark' ? '#f3f4f6' : '#1f2937'} />
                        </TouchableOpacity>
                    </View>
                    <View className="absolute top-14 right-4 z-10 bg-teal-600 px-3 py-1 rounded-full">
                        <Text className="text-white font-bold text-xs">{skill.level}</Text>
                    </View>
                </View>

                {/* Content Container */}
                <View className="bg-white dark:bg-gray-900 rounded-t-3xl -mt-6 pt-8 px-6 pb-24">
                    {/* Title */}
                    <Text className="text-2xl font-bold text-gray-900 dark:text-white mb-4">{skill.title}</Text>

                    {/* Author Row */}
                    <TouchableOpacity
                        className="flex-row items-center mb-8"
                        onPress={() => (navigation as any).navigate('UserProfile', { userId: skill.userId })}
                    >
                        <Image
                            source={{ uri: getProfileImage(author) }}
                            className="w-12 h-12 rounded-full"
                        />
                        <View className="ml-3">
                            <View className="flex-row items-center">
                                <Text className="font-semibold text-gray-900 dark:text-white text-lg mr-1">{author?.fullName || 'User'}</Text>
                                <Ionicons name="checkmark-circle" size={16} color="#0d9488" />
                            </View>
                            <View className="flex-row items-center">
                                <Ionicons name="star" size={14} color="#f59e0b" />
                                <Text className="text-gray-500 text-sm ml-1 font-medium">{author?.rating || 'New'}</Text>
                            </View>
                        </View>
                    </TouchableOpacity>

                    {/* Tabs */}
                    <View className="flex-row border-b border-gray-100 dark:border-gray-800 mb-6">
                        {['Description', 'Reviews', 'Location'].map((tab) => (
                            <TouchableOpacity
                                key={tab}
                                onPress={() => setActiveTab(tab as any)}
                                className={`mr-8 pb-3 ${activeTab === tab ? 'border-b-2 border-teal-600' : ''}`}
                            >
                                <Text className={`font-semibold ${activeTab === tab ? 'text-teal-600' : 'text-gray-400 dark:text-gray-500'}`}>
                                    {tab}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* Tab Content */}
                    <View>
                        {activeTab === 'Description' && (
                            <View>
                                <Text className="text-gray-600 dark:text-gray-300 leading-6 text-base">{skill.description}</Text>

                                <View className="mt-6">
                                    <Text className="text-sm font-bold text-gray-900 dark:text-white mb-2">Category:</Text>
                                    <View className="bg-teal-50 dark:bg-teal-900/30 self-start px-3 py-1 rounded-full">
                                        <Text className="text-teal-700 dark:text-teal-400 text-xs font-bold">{skill.category}</Text>
                                    </View>
                                </View>

                                {/* Availability Section */}
                                <View className="mt-6 bg-gray-50 dark:bg-gray-800 rounded-2xl p-4">
                                    <View className="flex-row items-center mb-3">
                                        <Ionicons name="time-outline" size={20} color={useStore.getState().theme === 'dark' ? '#9ca3af' : '#374151'} />
                                        <Text className="text-gray-900 dark:text-white font-bold ml-2">Weekly Schedule</Text>
                                    </View>

                                    {skill.availability && typeof skill.availability === 'object' && !Array.isArray(skill.availability) ? (
                                        ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => {
                                            // @ts-ignore - we know availability is Record<string, string> now
                                            const time = skill.availability?.[day];
                                            if (!time) return null; // Don't show unavailable days in the list to save space, or show them? displaying only available is cleaner.

                                            return (
                                                <View key={day} className="flex-row justify-between py-2 border-b border-gray-200 dark:border-gray-700 last:border-0">
                                                    <Text className="text-gray-600 dark:text-gray-400 font-medium">{day}</Text>
                                                    <Text className="text-teal-700 dark:text-teal-400 font-bold">{time}</Text>
                                                </View>
                                            );
                                        })
                                    ) : (
                                        <Text className="text-gray-500 italic">No specific schedule set.</Text>
                                    )}
                                    {/* Fallback for empty schedule */}
                                    {skill.availability && Object.keys(skill.availability).length === 0 && (
                                        <Text className="text-gray-500 italic mt-1">Flexible / Contact for details</Text>
                                    )}
                                </View>

                                <View className="mt-4">
                                    <View className="flex-row items-center">
                                        <Ionicons name="location-outline" size={18} color="#6b7280" />
                                        <Text className="text-gray-500 dark:text-gray-400 ml-2">{skill.location}</Text>
                                    </View>
                                </View>
                            </View>
                        )}
                        {activeTab === 'Reviews' && (
                            <View>
                                {reviews.length === 0 ? (
                                    <Text className="text-gray-400 italic">No reviews yet.</Text>
                                ) : (
                                    reviews.map((review) => (
                                        <View key={review.id} className="bg-gray-50 dark:bg-gray-800 p-4 rounded-xl mb-3">
                                            <View className="flex-row items-center justify-between mb-2">
                                                <Text className="font-bold text-gray-900 dark:text-white">{review.reviewerName || 'Anonymous'}</Text>
                                                <View className="flex-col items-end mt-1">
                                                    <View className="flex-row items-center mb-1">
                                                        <Text className="text-gray-500 text-xs mr-1">Teaching:</Text>
                                                        <Ionicons name="star" size={10} color="#f59e0b" />
                                                        <Text className="text-gray-700 text-xs ml-0.5 font-bold">{review.teachingScore}</Text>
                                                    </View>
                                                    <View className="flex-row items-center mb-1">
                                                        <Text className="text-gray-500 text-xs mr-1">Understanding:</Text>
                                                        <Ionicons name="star" size={10} color="#f59e0b" />
                                                        <Text className="text-gray-700 text-xs ml-0.5 font-bold">{review.understandingScore}</Text>
                                                    </View>
                                                    <View className="flex-row items-center">
                                                        <Text className="text-gray-500 text-xs mr-1">Behavior:</Text>
                                                        <Ionicons name="star" size={10} color="#f59e0b" />
                                                        <Text className="text-gray-700 text-xs ml-0.5 font-bold">{review.behaviorScore}</Text>
                                                    </View>
                                                </View>
                                            </View>
                                            <Text className="text-gray-600 dark:text-gray-300 text-sm">{review.comment}</Text>
                                        </View>
                                    ))
                                )}
                            </View>
                        )}
                        {activeTab === 'Location' && (
                            <Text className="text-gray-600 dark:text-gray-300">{skill.location}</Text>
                        )}
                    </View>
                </View>
            </ScrollView>

            {/* Bottom Bar */}
            <View className="absolute bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 p-6 pb-10 shadow-[0_-5px_10px_rgba(0,0,0,0.05)]">
                {currentUser?.id === skill.userId ? (
                    <View className="flex-row space-x-3">
                        <TouchableOpacity
                            onPress={() => (navigation as any).navigate('EditSkill', { skillId: skill.id })}
                            className="flex-1 bg-gray-100 dark:bg-gray-800 py-4 rounded-full shadow-sm items-center"
                        >
                            <Text className="text-gray-900 dark:text-white font-bold text-base">Edit Skill</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={handleDelete}
                            className="flex-1 bg-red-100 dark:bg-red-900/30 py-4 rounded-full shadow-sm items-center"
                        >
                            <Text className="text-red-600 dark:text-red-400 font-bold text-base">Delete</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <TouchableOpacity
                        onPress={handleRequestBarter}
                        disabled={requesting}
                        className={`bg-teal-600 w-full py-4 rounded-full shadow-md items-center ${requesting ? 'opacity-50' : ''}`}
                    >
                        <Text className="text-white font-bold text-base">
                            Send Barter Request
                        </Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
};
