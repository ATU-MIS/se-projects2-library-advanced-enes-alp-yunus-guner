import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, Platform, ActivityIndicator } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../../core/types/navigation';
import { userService } from '../../../services/userService';
import { skillService } from '../../../services/skillService';
import { User, Skill } from '../../../core/types';
import { useStore } from '../../../core/store/useStore';
import { ReviewsListModal } from '../../../components/ReviewsListModal';
import { getProfileImage } from '../../../utils/userUtils';
import { getBadgesForUser } from '../../../utils/badgeUtils';

type UserProfileRouteProp = RouteProp<RootStackParamList, 'UserProfile'>;

export default function UserProfileScreen() {
    const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
    const route = useRoute<UserProfileRouteProp>();
    const { userId } = route.params;
    const { user: currentUser } = useStore();

    const [user, setUser] = useState<User | null>(null);
    const [skillsOffered, setSkillsOffered] = useState<Skill[]>([]);
    const [skillsWanted, setSkillsWanted] = useState<Skill[]>([]);
    const [loading, setLoading] = useState(true);
    const [skillsLoading, setSkillsLoading] = useState(true);
    const [reviews, setReviews] = useState<import('../../../core/types').Review[]>([]);
    const [loadingReviews, setLoadingReviews] = useState(false);
    const [reviewsModalVisible, setReviewsModalVisible] = useState(false);

    useEffect(() => {
        loadUser();
    }, [userId]);

    const loadUser = async () => {
        try {
            const userData = await userService.getUser(userId);
            setUser(userData);

            if (userData) {
                // Fetch Offered Skills
                if (userData.skillsOffered && userData.skillsOffered.length > 0) {
                    const offered = await Promise.all(
                        userData.skillsOffered.map(id => skillService.getSkillById(id))
                    );
                    setSkillsOffered(offered.filter(s => s !== null) as Skill[]);
                } else {
                    setSkillsOffered([]);
                }

                // Fetch Wanted Skills
                if (userData.skillsWanted && userData.skillsWanted.length > 0) {
                    const wanted = await Promise.all(
                        userData.skillsWanted.map(id => skillService.getSkillById(id))
                    );
                    setSkillsWanted(wanted.filter(s => s !== null) as Skill[]);
                } else {
                    setSkillsWanted([]);
                }

                // Fetch Reviews
                setLoadingReviews(true);
                import('../../../services/barterService').then(m => m.barterService.getReviewsForUser(userData.id))
                    .then(res => setReviews(res))
                    .catch(err => console.error(err))
                    .finally(() => setLoadingReviews(false));
            }
        } catch (error) {
            console.error('Error loading user:', error);
        } finally {
            setLoading(false);
            setSkillsLoading(false);
        }
    };

    const handleMessage = async () => {
        if (!user || user.id === currentUser?.id) return;

        // Check if there is already a chat with this user
        // If so, reuse it.
        if (currentUser) {
            try {
                // We use finding mechanism to unify chats
                const existingBarter = await import('../../../services/barterService').then(m => m.barterService.findExistingBarter(currentUser.id, user.id));

                if (existingBarter) {
                    navigation.navigate('Chat', {
                        barterId: existingBarter.id,
                        otherUserId: user.id
                    });
                    return;
                }
            } catch (error) {
                console.error('Error finding existing barter:', error);
            }
        }

        navigation.navigate('Chat', {
            barterId: 'new',
            otherUserId: user.id
        });
    };

    if (loading) {
        return (
            <View className="flex-1 justify-center items-center bg-gray-50">
                <ActivityIndicator size="large" color="#0d9488" />
            </View>
        );
    }

    if (!user) {
        return (
            <View className="flex-1 justify-center items-center bg-gray-50">
                <Text className="text-gray-500">User not found</Text>
            </View>
        );
    }

    return (
        <SafeAreaView className="flex-1 bg-gray-50" edges={['top']}>
            {/* Header */}
            <View className="px-4 py-3 bg-white border-b border-gray-100 flex-row items-center">
                <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    className="mr-3"
                >
                    <Ionicons name="arrow-back" size={24} color="#1f2937" />
                </TouchableOpacity>
                <Text className="text-lg font-semibold text-gray-900">Profile</Text>
            </View>

            <ScrollView className="flex-1">
                {/* Profile Info */}
                <View className="bg-white p-6 items-center border-b border-gray-100">
                    <View className="w-24 h-24 rounded-full bg-gray-200 overflow-hidden mb-4">
                        <View className="w-24 h-24 rounded-full bg-gray-200 overflow-hidden mb-4">
                            <Image
                                source={{ uri: getProfileImage(user) }}
                                className="w-full h-full"
                                resizeMode="cover"
                            />
                        </View>
                    </View>

                    <Text className="text-xl font-bold text-gray-900 text-center mb-1">
                        {user.fullName}
                    </Text>

                    {user.location && (
                        <View className="flex-row items-center mb-4">
                            <Ionicons name="location-outline" size={16} color="#6b7280" />
                            <Text className="text-gray-500 ml-1">{user.location}</Text>
                        </View>
                    )}

                    {user.bio && (
                        <Text className="text-gray-600 text-center leading-relaxed px-4">
                            {user.bio}
                        </Text>
                    )}
                </View>

                {/* Badges */}
                <View className="bg-white pb-6 pt-2 border-b border-gray-100 items-center">
                    <View className="bg-orange-50/60 p-6 rounded-[40px] shadow-sm border border-orange-100/50 items-center justify-center min-w-[200px]">
                        <View className="absolute -top-3 bg-white px-3 py-1 rounded-full border border-orange-100 shadow-sm">
                            <Text className="text-[10px] font-bold text-orange-800 tracking-wider">BADGES</Text>
                        </View>
                        <View className="flex-row flex-wrap justify-center gap-3 pt-2">
                            {(() => {
                                const earnedBadges = getBadgesForUser(user.bartersCompleted || 0);
                                if (earnedBadges.length === 0) {
                                    return <Text className="text-xs text-gray-400 italic py-2">No badges earned yet.</Text>;
                                }
                                return earnedBadges.map((badge) => (
                                    <View key={badge.id} className="items-center mx-1">
                                        <Image
                                            source={badge.image}
                                            className="w-14 h-14 shadow-md rounded-full"
                                            resizeMode="contain"
                                        />
                                        <Text className="text-[9px] text-gray-600 font-bold mt-1.5 text-center" numberOfLines={1}>
                                            {badge.requiredCount} Swap
                                        </Text>
                                    </View>
                                ));
                            })()}
                        </View>
                    </View>
                </View>

                {/* Reviews Section */}
                <View className="mt-4 bg-white p-5 border-t border-b border-gray-100">
                    <Text className="text-lg font-bold text-gray-900 mb-4">Reviews & Ratings</Text>
                    {loadingReviews ? (
                        <ActivityIndicator color="#0d9488" />
                    ) : (
                        reviews.length > 0 ? (
                            <>
                                {reviews.slice(0, 4).map((review) => (
                                    <View key={review.id} className="mb-4 border-b border-gray-50 pb-3 last:border-0">
                                        <View className="flex-row items-center mb-1">
                                            <Text className="text-sm font-bold text-gray-800 mr-2">
                                                {review.reviewerName || 'Anonymous'}
                                            </Text>
                                            <View className="flex-row">
                                                {[1, 2, 3, 4, 5].map((star) => (
                                                    <Ionicons
                                                        key={star}
                                                        name={star <= Math.round((review.teachingScore + review.understandingScore + review.behaviorScore) / 3) ? "star" : "star-outline"}
                                                        size={12}
                                                        color="#f59e0b"
                                                    />
                                                ))}
                                            </View>
                                            <Text className="text-xs text-gray-400 ml-auto">
                                                {new Date(review.createdAt).toLocaleDateString()}
                                            </Text>
                                        </View>
                                        {review.comment ? (
                                            <Text className="text-gray-600 text-sm italic">"{review.comment}"</Text>
                                        ) : null}
                                    </View>
                                ))}

                                {reviews.length > 4 && (
                                    <TouchableOpacity
                                        className="mt-2 py-3 bg-gray-50 rounded-xl items-center border border-gray-100"
                                        onPress={() => setReviewsModalVisible(true)}
                                    >
                                        <Text className="text-gray-600 font-semibold text-sm">View All {reviews.length} Reviews</Text>
                                    </TouchableOpacity>
                                )}
                            </>
                        ) : (
                            <Text className="text-gray-400 italic text-center">No reviews yet.</Text>
                        )
                    )}
                </View>

                {/* Skills Offered */}
                <View className="mt-4 bg-white p-4 border-t border-b border-gray-100">
                    <Text className="text-lg font-bold text-gray-900 mb-3">Skills Offered</Text>
                    {skillsLoading ? (
                        <ActivityIndicator size="small" color="#0d9488" />
                    ) : (
                        <View className="flex-row flex-wrap gap-2">
                            {skillsOffered.length > 0 ? (
                                skillsOffered.map((skill, index) => (
                                    <TouchableOpacity
                                        key={skill.id || index}
                                        className="bg-teal-50 px-3 py-1.5 rounded-full border border-teal-100"
                                        onPress={() => navigation.push('SkillDetails', { skillId: skill.id })}
                                    >
                                        <Text className="text-teal-700">{skill.title}</Text>
                                    </TouchableOpacity>
                                ))
                            ) : (
                                <Text className="text-gray-500 italic">No skills listed yet.</Text>
                            )}
                        </View>
                    )}
                </View>

                {/* Skills Wanted */}
                <View className="mt-4 bg-white p-4 border-t border-b border-gray-100 mb-20">
                    <Text className="text-lg font-bold text-gray-900 mb-3">Skills Wanted</Text>
                    {skillsLoading ? (
                        <ActivityIndicator size="small" color="#0d9488" />
                    ) : (
                        <View className="flex-row flex-wrap gap-2">
                            {skillsWanted.length > 0 ? (
                                skillsWanted.map((skill, index) => (
                                    <View key={skill.id || index} className="bg-orange-50 px-3 py-1.5 rounded-full border border-orange-100">
                                        <Text className="text-orange-700">{skill.title}</Text>
                                    </View>
                                ))
                            ) : (
                                <Text className="text-gray-500 italic">No skills listed yet.</Text>
                            )}
                        </View>
                    )}
                </View>
            </ScrollView>

            {/* Bottom Action */}
            {currentUser?.id !== user.id && (
                <View className="absolute bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-100 shadow-lg"
                    style={{ paddingBottom: Platform.OS === 'ios' ? 30 : 16 }}
                >
                    <TouchableOpacity
                        className="bg-teal-600 p-4 rounded-xl flex-row items-center justify-center"
                        onPress={handleMessage}
                    >
                        <Ionicons name="chatbubble-outline" size={20} color="white" style={{ marginRight: 8 }} />
                        <Text className="text-white font-bold text-lg">Message</Text>
                    </TouchableOpacity>
                </View>
            )}


            {/* Modal */}
            <ReviewsListModal
                visible={reviewsModalVisible}
                onClose={() => setReviewsModalVisible(false)}
                reviews={reviews}
            />
        </SafeAreaView>
    );
}
