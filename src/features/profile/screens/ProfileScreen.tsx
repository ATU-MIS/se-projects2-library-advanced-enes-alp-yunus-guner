import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useStore } from '../../../core/store/useStore';
import { useNavigation } from '@react-navigation/native';
import { RootStackParamList, MainTabParamList } from '../../../core/types/navigation';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { authService } from '../../../services/authService';
import { skillService } from '../../../services/skillService';
import { Skill } from '../../../core/types';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import { ReviewsListModal } from '../../../components/ReviewsListModal';
import { getProfileImage } from '../../../utils/userUtils';
import { getBadgesForUser } from '../../../utils/badgeUtils';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColorScheme } from 'nativewind';

type ProfileNavProp = NativeStackNavigationProp<RootStackParamList & MainTabParamList, 'Profile'>;

export const ProfileScreen = () => {
    const user = useStore((state) => state.user);
    const logout = useStore((state) => state.logout);
    const theme = useStore((state) => state.theme);
    const toggleTheme = useStore((state) => state.toggleTheme);
    const navigation = useNavigation<ProfileNavProp>();

    const { colorScheme } = useColorScheme();

    // UI State
    const [activeTab, setActiveTab] = useState<'offered' | 'wanted'>('offered');
    const [offeredSkillsList, setOfferedSkillsList] = useState<Skill[]>([]);
    const [wantedSkillsList, setWantedSkillsList] = useState<Skill[]>([]);
    const [loadingSkills, setLoadingSkills] = useState(false);



    const [reviews, setReviews] = useState<import('../../../core/types').Review[]>([]);
    const [loadingReviews, setLoadingReviews] = useState(false);
    const [reviewsModalVisible, setReviewsModalVisible] = useState(false);

    React.useEffect(() => {
        if (!user?.id) return;

        setLoadingSkills(true);
        const unsubscribe = skillService.subscribeToUserSkills(user.id, (skills) => {
            setOfferedSkillsList(skills.filter(s => !s.type || s.type === 'OFFERED'));
            setWantedSkillsList(skills.filter(s => s.type === 'WANTED'));
            setLoadingSkills(false);
        });

        // Fetch Reviews
        setLoadingReviews(true);
        import('../../../services/barterService').then(m => m.barterService.getReviewsForUser(user.id))
            .then(res => setReviews(res))
            .catch(err => console.error(err))
            .finally(() => setLoadingReviews(false));

        return () => unsubscribe();
    }, [user?.id]);



    const { top } = useSafeAreaInsets();

    const handleEditProfile = () => {
        (navigation as any).navigate('EditProfile');
    };

    const handleLogout = async () => {
        try {
            await authService.logout();
            // logout() function from store might be redundant if useAuthListener handles strict state changes,
            // but calling it explicitly ensures UI clears immediately.
            logout();
        } catch (error) {
            console.error('Logout failed', error);
            Alert.alert('Error', 'Failed to log out.');
        }
    };

    if (!user) return <ActivityIndicator className="flex-1 self-center" />;

    return (
        <View className="flex-1 bg-white dark:bg-gray-900" style={{ paddingTop: top }}>
            <ScrollView contentContainerStyle={{ paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
                {/* Header / Config */}
                <View className="flex-row justify-between items-center p-4">
                    <Text className="text-2xl font-bold text-gray-900 dark:text-white">Profile</Text>
                    <View className="flex-row items-center space-x-4">
                        <TouchableOpacity onPress={toggleTheme} className="p-2">
                            <Ionicons
                                name={theme === 'dark' ? 'moon' : 'sunny'}
                                size={24}
                                color={theme === 'dark' ? '#fbbf24' : '#4b5563'}
                            />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={handleLogout}>
                            <Ionicons name="log-out-outline" size={24} color="#ef4444" />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Profile Info */}
                <View className="items-center px-4 mb-6">
                    <View className="relative">
                        <Image
                            source={{ uri: getProfileImage(user) }}
                            className="w-24 h-24 rounded-full bg-gray-200"
                        />
                    </View>

                    <Text className="text-xl font-bold mt-3 text-gray-900 dark:text-white">{user.fullName}</Text>
                    <Text className="text-center text-gray-500 dark:text-gray-400 mt-1 px-8 leading-5">
                        {user.bio || 'No bio yet.'}
                    </Text>

                    <TouchableOpacity
                        onPress={handleEditProfile}
                        className="mt-3 px-4 py-1.5 bg-gray-100 dark:bg-gray-800 rounded-full border border-gray-200 dark:border-gray-700"
                    >
                        <Text className="text-gray-700 dark:text-gray-300 font-medium text-xs">Edit Profile</Text>
                    </TouchableOpacity>

                    {/* Stats Row */}
                    <View className="flex-row mt-6 border-t border-b border-gray-100 w-full py-4 justify-center space-x-12">
                        <View className="items-center px-6">
                            <View className="flex-row items-center">
                                <Ionicons name="star" size={16} color="#ef4444" />
                                <Text className="text-lg font-bold ml-1 text-gray-900 dark:text-white">{user.rating || '-'}</Text>
                            </View>
                            <Text className="text-xs text-gray-400 dark:text-gray-500 mt-1">Reputation</Text>
                        </View>
                        <View className="w-[1px] h-full bg-gray-200 dark:bg-gray-700" />
                        <View className="items-center px-6">
                            <Text className="text-lg font-bold text-gray-900 dark:text-white">{user.bartersCompleted || 0}</Text>
                            <Text className="text-xs text-gray-400 dark:text-gray-500 mt-1">Barters Completed</Text>
                        </View>
                    </View>

                    {/* Badges Spotlight Area */}
                    <View className="items-center mt-8 mb-2">
                        <View className="bg-orange-50/60 p-6 rounded-[40px] shadow-sm border border-orange-100/50 items-center justify-center min-w-[200px]">
                            <View className="absolute -top-3 bg-white px-3 py-1 rounded-full border border-orange-100 shadow-sm">
                                <Text className="text-[10px] font-bold text-orange-800 tracking-wider">MILESTONES</Text>
                            </View>
                            <View className="flex-row flex-wrap justify-center gap-3 pt-2">
                                {(() => {
                                    const earnedBadges = getBadgesForUser(user.bartersCompleted || 0);
                                    if (earnedBadges.length === 0) {
                                        return <Text className="text-xs text-gray-400 italic py-2">No badges yet. Keep swapping!</Text>;
                                    }
                                    return earnedBadges.map((badge) => (
                                        <View key={badge.id} className="items-center mx-1">
                                            <Image
                                                source={badge.image}
                                                className="w-14 h-14 shadow-md rounded-full"
                                                resizeMode="contain"
                                            />
                                            <Text className="text-[9px] text-gray-600 font-bold mt-1.5 max-w-[60px] text-center" numberOfLines={1}>
                                                {badge.requiredCount} Swap
                                            </Text>
                                        </View>
                                    ));
                                })()}
                            </View>
                        </View>
                    </View>
                </View>

                {/* Skills Content Box */}
                <View className="bg-gray-50 dark:bg-gray-800 rounded-t-[30px] p-6 min-h-[400px]">
                    <View className="flex-row justify-center space-x-8 mb-6">
                        <TouchableOpacity
                            onPress={() => setActiveTab('offered')}
                            className={`items-center px-4 py-2 ${activeTab === 'offered' ? 'border-b-2 border-green-500' : ''}`}
                        >
                            <View className="flex-row items-center mb-1">
                                {activeTab === 'offered' && <View className="w-2 h-2 rounded-full bg-green-500 mr-2" />}
                                <Text className={`font-semibold ${activeTab === 'offered' ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>Skills Offered</Text>
                            </View>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => setActiveTab('wanted')}
                            className={`items-center px-4 py-2 ${activeTab === 'wanted' ? 'border-b-2 border-orange-500' : ''}`}
                        >
                            <View className="flex-row items-center mb-1">
                                {activeTab === 'wanted' && <View className="w-2 h-2 rounded-full bg-orange-500 mr-2" />}
                                <Text className={`font-semibold ${activeTab === 'wanted' ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>Skills Wanted</Text>
                            </View>
                        </TouchableOpacity>
                    </View>

                    {/* List Container */}
                    <View className="space-y-3">
                        {loadingSkills ? (
                            <ActivityIndicator color="#0d9488" />
                        ) : (
                            <>
                                {activeTab === 'offered' ? (
                                    offeredSkillsList.length > 0 ? (
                                        offeredSkillsList.map((skill) => (
                                            <TouchableOpacity
                                                key={skill.id}
                                                onPress={() => (navigation as any).navigate('SkillDetails', { skillId: skill.id })}
                                                className="bg-white dark:bg-gray-900 p-4 rounded-xl shadow-sm mb-3 flex-row justify-between items-center"
                                            >
                                                <View>
                                                    <Text className="text-gray-900 dark:text-white font-medium text-base">{skill.title}</Text>
                                                    <Text className="text-gray-500 dark:text-gray-400 text-xs">{skill.category} • {skill.level}</Text>
                                                </View>
                                                <Ionicons name="chevron-forward" size={20} color="#d1d5db" />
                                            </TouchableOpacity>
                                        ))
                                    ) : (
                                        <Text className="text-center text-gray-400 py-8">You haven't posted any skills yet.</Text>
                                    )
                                ) : (
                                    wantedSkillsList.length > 0 ? (
                                        wantedSkillsList.map((skill) => (
                                            <TouchableOpacity
                                                key={skill.id}
                                                onPress={() => (navigation as any).navigate('SkillDetails', { skillId: skill.id })}
                                                className="bg-white dark:bg-gray-900 p-4 rounded-xl shadow-sm mb-3 flex-row justify-between items-center"
                                            >
                                                <View>
                                                    <Text className="text-gray-900 dark:text-white font-medium text-base">{skill.title}</Text>
                                                    <Text className="text-gray-500 dark:text-gray-400 text-xs">{skill.category} • {skill.level}</Text>
                                                </View>
                                                <Ionicons name="chevron-forward" size={20} color="#d1d5db" />
                                            </TouchableOpacity>
                                        ))
                                    ) : (
                                        <Text className="text-center text-gray-400 py-8">No specific wants listed.</Text>
                                    )
                                )}
                            </>
                        )}

                        {/* Button */}
                        <TouchableOpacity
                            className={`mt-4 py-3 rounded-full border border-dashed items-center ${activeTab === 'offered' ? 'border-green-500 bg-green-50' : 'border-orange-500 bg-orange-50'}`}
                            onPress={() => navigation.navigate('AddSkill', { type: activeTab === 'offered' ? 'OFFERED' : 'WANTED' })}
                        >
                            <Text className={`font-semibold ${activeTab === 'offered' ? 'text-green-700' : 'text-orange-700'}`}>
                                + Add {activeTab === 'offered' ? 'Skill' : 'Want'}
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* Reviews Section */}
                    <View className="mt-8 bg-white dark:bg-gray-900 p-5 rounded-2xl shadow-sm mb-10">
                        <Text className="text-lg font-bold text-gray-900 dark:text-white mb-4">Reviews & Ratings</Text>
                        {loadingReviews ? (
                            <ActivityIndicator color="#0d9488" />
                        ) : (
                            reviews.length > 0 ? (
                                <>
                                    {reviews.slice(0, 4).map((review) => (
                                        <View key={review.id} className="mb-4 border-b border-gray-50 pb-3 last:border-0">
                                            <View className="flex-row items-center mb-1">
                                                <Text className="text-sm font-bold text-gray-800 dark:text-gray-200 mr-2">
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
                                            className="mt-2 py-3 bg-gray-50 dark:bg-gray-800 rounded-xl items-center border border-gray-100 dark:border-gray-700"
                                            onPress={() => setReviewsModalVisible(true)}
                                        >
                                            <Text className="text-gray-600 dark:text-gray-300 font-semibold text-sm">View All {reviews.length} Reviews</Text>
                                        </TouchableOpacity>
                                    )}
                                </>
                            ) : (
                                <Text className="text-gray-400 italic text-center">No reviews yet.</Text>
                            )
                        )}
                    </View>
                </View>
                <ReviewsListModal
                    visible={reviewsModalVisible}
                    onClose={() => setReviewsModalVisible(false)}
                    reviews={reviews}
                />
            </ScrollView>
        </View>
    );
};
