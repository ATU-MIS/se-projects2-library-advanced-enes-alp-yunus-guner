import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { useNavigation, CompositeNavigationProp } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../../core/store/useStore';
import { RootStackParamList, MainTabParamList } from '../../../core/types/navigation';
import { skillService } from '../../../services/skillService';
import { userService } from '../../../services/userService';
import { Skill, User } from '../../../core/types';
import { CATEGORIES } from '../../../constants/turkeyLocationData';
import { getProfileImage } from '../../../utils/userUtils';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColorScheme } from 'nativewind';

type HomeNavProp = CompositeNavigationProp<
    BottomTabNavigationProp<MainTabParamList, 'Home'>,
    NativeStackNavigationProp<RootStackParamList>
>;

interface SkillWithUser extends Skill {
    user?: User;
}

export const HomeScreen = () => {
    const navigation = useNavigation<HomeNavProp>();
    const currentUser = useStore((state) => state.user);
    const [recentSkills, setRecentSkills] = useState<SkillWithUser[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchRecentSkills();
    }, []);

    const fetchRecentSkills = async () => {
        try {
            const skills = await skillService.getSkills();
            // Filter by OFFERED, sort by newest first and take top 5
            const sortedSkills = skills
                .filter(s => s.type === 'OFFERED')
                .sort((a, b) => b.createdAt - a.createdAt)
                .slice(0, 5);

            // Enrich with user data
            const skillsWithUsers = await Promise.all(
                sortedSkills.map(async (skill) => {
                    const user = await userService.getUser(skill.userId);
                    return { ...skill, user: user || undefined };
                })
            );

            setRecentSkills(skillsWithUsers);
        } catch (error) {
            console.error('Error fetching home skills:', error);
        } finally {
            setLoading(false);
        }
    };

    const { top } = useSafeAreaInsets();

    const getCategoryStyles = (index: number) => {
        const colors = [
            { color: 'text-teal-600', bg: 'bg-teal-50', hex: '#0d9488' },
            { color: 'text-blue-600', bg: 'bg-blue-50', hex: '#2563eb' },
            { color: 'text-orange-600', bg: 'bg-orange-50', hex: '#ea580c' },
            { color: 'text-pink-600', bg: 'bg-pink-50', hex: '#db2777' },
            { color: 'text-green-600', bg: 'bg-green-50', hex: '#16a34a' },
            { color: 'text-purple-600', bg: 'bg-purple-50', hex: '#9333ea' },
            { color: 'text-indigo-600', bg: 'bg-indigo-50', hex: '#4f46e5' },
            { color: 'text-cyan-600', bg: 'bg-cyan-50', hex: '#0891b2' },
        ];
        return colors[index % colors.length];
    };

    const renderCategory = ({ item, index }: { item: typeof CATEGORIES[0], index: number }) => {
        const styles = getCategoryStyles(index);
        return (
            <TouchableOpacity
                className="items-center mr-6"
                onPress={() => navigation.navigate('Explore', { query: item.name })}
            >
                <View className={`w-16 h-16 rounded-full items-center justify-center mb-2 ${styles.bg}`}>
                    <Ionicons name={item.icon as any} size={28} color={styles.hex} />
                </View>
                <Text className="text-gray-600 dark:text-gray-300 text-xs font-medium">{item.name}</Text>
            </TouchableOpacity>
        );
    };

    return (
        <ScrollView className="flex-1 bg-white dark:bg-gray-900" contentContainerStyle={{ paddingTop: top }}>
            {/* Header */}
            <View className="px-6 pt-4 pb-4">
                <View className="flex-row justify-between items-center mb-2">
                    <View>
                        <Text className="text-2xl font-bold text-gray-900 dark:text-white">Hello, {currentUser?.fullName?.split(' ')[0] || 'Guest'}</Text>
                        <Text className="text-gray-500 dark:text-gray-400">What will you learn today?</Text>
                    </View>
                    <TouchableOpacity className="relative" onPress={() => useStore.getState().logout()}>
                        {/* Temporary Logout for convenience */}
                        <Ionicons name="log-out-outline" size={26} color={useColorScheme().colorScheme === 'dark' ? '#9ca3af' : '#374151'} />
                    </TouchableOpacity>
                </View>

                {/* Search Placeholder */}
                <TouchableOpacity
                    className="flex-row items-center bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl px-4 py-3.5 mt-4"
                    onPress={() => navigation.navigate('Explore', {})}
                >
                    <Ionicons name="search-outline" size={20} color="#9ca3af" />
                    <Text className="ml-3 text-gray-400 dark:text-gray-500">What do you want to learn today?</Text>
                </TouchableOpacity>
            </View>

            {/* Categories */}
            <View className="mt-2">
                <Text className="text-lg font-bold text-gray-900 dark:text-white mb-4 px-6">Browse by Category</Text>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 24 }}
                    className="flex-row"
                >
                    {CATEGORIES.map((cat, index) => (
                        <View key={cat.id}>
                            {renderCategory({ item: cat, index })}
                        </View>
                    ))}
                </ScrollView>
            </View>

            {/* Recent Skills (Replacing Smart Matches) */}
            <View className="px-6 mt-8">
                <View className="flex-row items-center justify-between mb-2">
                    <View>
                        <Text className="text-lg font-bold text-gray-900 dark:text-white">Recent Skills</Text>
                        <Text className="text-gray-500 dark:text-gray-400 text-sm">Freshly added by the community</Text>
                    </View>
                    <TouchableOpacity onPress={() => navigation.navigate('Explore', {})}>
                        <Text className="text-teal-600 font-bold">View All</Text>
                    </TouchableOpacity>
                </View>

                {loading ? (
                    <ActivityIndicator size="large" color="#0d9488" />
                ) : recentSkills.length === 0 ? (
                    <Text className="text-gray-400 italic">No skills posted yet. Be the first!</Text>
                ) : (
                    recentSkills.map((skill) => (
                        <TouchableOpacity
                            key={skill.id}
                            className="flex-row bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-4 shadow-sm mb-4 items-center"
                            onPress={() => navigation.navigate('SkillDetails', { skillId: skill.id })}
                        >
                            <Image
                                source={{ uri: getProfileImage(skill.user) }}
                                className="w-16 h-16 rounded-full bg-gray-200"
                            />
                            <View className="flex-1 ml-4 justify-center">
                                <View className="flex-row justify-between items-start">
                                    <View>
                                        <Text className="text-lg font-bold text-gray-900 dark:text-white">{skill.user?.fullName || 'Anonymous'}</Text>
                                        <View className="flex-row items-center mt-0.5">
                                            <Ionicons name="location-outline" size={14} color="#6b7280" />
                                            <Text className="text-gray-600 dark:text-gray-400 text-xs ml-1">{skill.location}</Text>
                                        </View>
                                    </View>
                                </View>

                                <View className="flex-row mt-2 space-x-2">
                                    <View className="bg-teal-50 px-2 py-1 rounded-md">
                                        <Text className="text-teal-700 text-[10px] font-bold" numberOfLines={1}>
                                            Offers: {skill.title}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        </TouchableOpacity>
                    ))
                )}
            </View>

        </ScrollView>
    );
};
