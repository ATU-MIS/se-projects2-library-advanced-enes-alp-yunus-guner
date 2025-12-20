import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Image, ActivityIndicator, Modal, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp, CompositeNavigationProp } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, MainTabParamList } from '../../../core/types/navigation';
import { skillService } from '../../../services/skillService';
import { userService } from '../../../services/userService';
import { Skill, User } from '../../../core/types';
import { CATEGORIES } from '../../../constants/turkeyLocationData';
import { LocationSelector } from '../../../components/LocationSelector';
import { getSkillImage } from '../../../utils/categoryImages';
import { getProfileImage } from '../../../utils/userUtils';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type SearchNavProp = CompositeNavigationProp<
    BottomTabNavigationProp<MainTabParamList, 'Explore'>,
    NativeStackNavigationProp<RootStackParamList>
>;
type SearchRouteProp = RouteProp<MainTabParamList, 'Explore'>;

interface SkillWithUser extends Skill {
    user?: User;
}

export const SearchScreen = () => {
    const navigation = useNavigation<SearchNavProp>();
    const route = useRoute<SearchRouteProp>();
    const [searchText, setSearchText] = useState('');
    const [skills, setSkills] = useState<SkillWithUser[]>([]);
    const [filteredSkills, setFilteredSkills] = useState<SkillWithUser[]>([]);
    const [loading, setLoading] = useState(true);

    // Filter State
    const [showFilterModal, setShowFilterModal] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [selectedCity, setSelectedCity] = useState<string | null>(null);
    const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);

    // Category Picker Modal (nested or separate)
    const [categoryPickerVisible, setCategoryPickerVisible] = useState(false);

    // Initial load
    useEffect(() => {
        fetchSkills();
    }, []);

    // specific effect for route params
    useEffect(() => {
        if (route.params?.query) {
            const query = route.params.query;
            const isCategory = CATEGORIES.some(c => c.name === query);

            if (isCategory) {
                setSelectedCategory(query);
                setSearchText(''); // Clear text if it's a category match
            } else {
                setSearchText(query);
            }
        }
    }, [route.params?.query]);

    // Filter logic
    useEffect(() => {
        if (!skills.length) {
            setFilteredSkills([]); // Ensure filteredSkills is empty if skills is empty
            return;
        }

        const lowerQuery = searchText.toLowerCase();
        const filtered = skills.filter(skill => {
            // Text Match
            const matchTitle = skill.title.toLowerCase().includes(lowerQuery);
            const matchDesc = skill.description.toLowerCase().includes(lowerQuery);
            const matchCategoryText = skill.category.toLowerCase().includes(lowerQuery); // For text search on category
            const matchesText = matchTitle || matchDesc || matchCategoryText;

            // Category Match (from filter)
            const matchesCategoryFilter = selectedCategory
                ? skill.category === selectedCategory
                : true;

            // Location Match (from filter)
            const skillLocation = skill.location || '';
            const matchesCity = selectedCity
                ? skillLocation.includes(selectedCity)
                : true;
            const matchesDistrict = selectedDistrict
                ? skillLocation.includes(selectedDistrict)
                : true;

            return matchesText && matchesCategoryFilter && matchesCity && matchesDistrict;
        });
        setFilteredSkills(filtered);
    }, [searchText, skills, selectedCategory, selectedCity, selectedDistrict]);

    const fetchSkills = async () => {
        setLoading(true);
        try {
            // Fetch all skills for client-side search (beta scale)
            const allSkills = await skillService.getSkills();
            const offeredSkills = allSkills.filter(s => s.type === 'OFFERED');

            // Enrich with authors
            const enriched = await Promise.all(
                offeredSkills.map(async (skill) => {
                    const user = await userService.getUser(skill.userId);
                    return { ...skill, user: user || undefined };
                })
            );

            setSkills(enriched);
            setFilteredSkills(enriched);
        } catch (error) {
            console.error('Error fetching skills:', error);
        } finally {
            setLoading(false);
        }
    };

    const getBadgeColor = (level: string) => {
        switch (level) {
            case 'Expert': return 'bg-teal-600';
            case 'Intermediate': return 'bg-orange-500';
            case 'Beginner': return 'bg-blue-500';
            default: return 'bg-gray-500';
        }
    };

    const clearFilters = () => {
        setSelectedCategory(null);
        setSelectedCity(null);
        setSelectedDistrict(null);
        setSearchText('');
        setShowFilterModal(false);
        navigation.setParams({ query: undefined }); // Clear route params
    };

    const renderHeader = () => (
        <View className="px-4 py-4 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
            <View className="flex-row items-center gap-2">
                <View className="flex-1 flex-row items-center bg-gray-50 dark:bg-gray-800 rounded-xl px-4 py-3">
                    <Ionicons name="search" size={20} color="#9ca3af" />
                    <TextInput
                        className="flex-1 ml-3 text-gray-900 dark:text-white"
                        placeholder="Search skills..."
                        value={searchText}
                        onChangeText={setSearchText}
                        autoCapitalize="none"
                    />
                    {searchText.length > 0 && (
                        <TouchableOpacity onPress={() => setSearchText('')}>
                            <Ionicons name="close-circle" size={18} color="#9ca3af" />
                        </TouchableOpacity>
                    )}
                </View>

                {/* Filter Button */}
                <TouchableOpacity
                    className={`p-3 rounded-xl border ${selectedCategory || selectedCity ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700'}`}
                    onPress={() => setShowFilterModal(true)}
                >
                    <Ionicons
                        name="options-outline"
                        size={20}
                        color={selectedCategory || selectedCity ? '#2563eb' : '#374151'}
                    />
                </TouchableOpacity>
            </View>

            {/* Active Filters Display */}
            {(selectedCategory || selectedCity) && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-3 flex-row gap-2">
                    {selectedCategory && (
                        <TouchableOpacity
                            onPress={() => setSelectedCategory(null)}
                            className="bg-blue-100 px-3 py-1 rounded-full flex-row items-center"
                        >
                            <Text className="text-blue-700 text-xs font-medium mr-1">{selectedCategory}</Text>
                            <Ionicons name="close" size={12} color="#1d4ed8" />
                        </TouchableOpacity>
                    )}
                    {selectedCity && (
                        <TouchableOpacity
                            onPress={() => { setSelectedCity(null); setSelectedDistrict(null); }}
                            className="bg-green-100 px-3 py-1 rounded-full flex-row items-center"
                        >
                            <Text className="text-green-700 text-xs font-medium mr-1">{selectedCity}</Text>
                            <Ionicons name="close" size={12} color="#15803d" />
                        </TouchableOpacity>
                    )}
                    {selectedDistrict && (
                        <TouchableOpacity
                            onPress={() => setSelectedDistrict(null)}
                            className="bg-green-100 px-3 py-1 rounded-full flex-row items-center"
                        >
                            <Text className="text-green-700 text-xs font-medium mr-1">{selectedDistrict}</Text>
                            <Ionicons name="close" size={12} color="#15803d" />
                        </TouchableOpacity>
                    )}
                </ScrollView>
            )}
        </View>
    );

    const renderFilterModal = () => (
        <Modal
            visible={showFilterModal}
            animationType="slide"
            transparent={true}
            onRequestClose={() => setShowFilterModal(false)}
        >
            <View className="flex-1 bg-black/50 justify-end">
                <View className="bg-white dark:bg-gray-900 rounded-t-3xl h-3/4 w-full">
                    {/* Modal Header */}
                    <View className="flex-row items-center justify-between p-4 border-b border-gray-100">
                        <Text className="text-lg font-bold text-gray-900">Filters</Text>
                        <TouchableOpacity onPress={clearFilters}>
                            <Text className="text-blue-600 font-medium">Reset</Text>
                        </TouchableOpacity>
                    </View>

                    <ScrollView className="flex-1 p-4">
                        {/* Category Section */}
                        <Text className="text-base font-bold text-gray-900 dark:text-white mb-3">Category</Text>
                        <TouchableOpacity
                            className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 flex-row justify-between items-center mb-6"
                            onPress={() => setCategoryPickerVisible(true)}
                        >
                            <Text className={selectedCategory ? "text-gray-900 dark:text-white font-medium" : "text-gray-400"}>
                                {selectedCategory || "Select Category"}
                            </Text>
                            <Ionicons name="chevron-down" size={20} color="#9ca3af" />
                        </TouchableOpacity>

                        {/* Category Picker Modal */}
                        <Modal
                            visible={categoryPickerVisible}
                            animationType="slide"
                            transparent={true}
                            onRequestClose={() => setCategoryPickerVisible(false)}
                        >
                            <View className="flex-1 bg-black/50 justify-end">
                                <View className="bg-white dark:bg-gray-900 rounded-t-3xl h-3/4 w-full">
                                    <View className="flex-row items-center justify-between p-4 border-b border-gray-100 dark:border-gray-800">
                                        <Text className="text-lg font-bold text-gray-900 dark:text-white">Select Category</Text>
                                        <TouchableOpacity onPress={() => setCategoryPickerVisible(false)}>
                                            <Ionicons name="close" size={24} color="#6b7280" />
                                        </TouchableOpacity>
                                    </View>
                                    <FlatList
                                        data={CATEGORIES}
                                        keyExtractor={item => item.id}
                                        contentContainerStyle={{ padding: 16 }}
                                        renderItem={({ item }) => (
                                            <TouchableOpacity
                                                className={`p-4 border-b border-gray-100 dark:border-gray-800 flex-row justify-between items-center ${selectedCategory === item.name ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}
                                                onPress={() => {
                                                    setSelectedCategory(item.name);
                                                    setCategoryPickerVisible(false);
                                                }}
                                            >
                                                <Text className={`text-base ${selectedCategory === item.name ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-gray-700 dark:text-gray-300'}`}>
                                                    {item.name}
                                                </Text>
                                                {selectedCategory === item.name && <Ionicons name="checkmark" size={20} color="#2563eb" />}
                                            </TouchableOpacity>
                                        )}
                                    />
                                </View>
                            </View>
                        </Modal>

                        {/* Location Section */}
                        <Text className="text-base font-bold text-gray-900 dark:text-white mb-3">Location</Text>

                        <LocationSelector
                            selectedCity={selectedCity}
                            selectedDistrict={selectedDistrict}
                            onSelectCity={setSelectedCity}
                            onSelectDistrict={setSelectedDistrict}
                            layout="column"
                        />
                    </ScrollView>

                    {/* Apply Button */}
                    <View className="p-4 border-t border-gray-100 dark:border-gray-800">
                        <TouchableOpacity
                            onPress={() => setShowFilterModal(false)}
                            className="bg-blue-600 py-4 rounded-xl items-center"
                        >
                            <Text className="text-white font-bold text-lg">Apply Filters</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );

    const renderSkillItem = ({ item }: { item: SkillWithUser }) => (
        <TouchableOpacity
            key={item.id}
            className="w-[48%] bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 mb-4 overflow-hidden"
            onPress={() => navigation.navigate('SkillDetails', { skillId: item.id })}
        >
            {/* Image Background */}
            <View className="h-32 w-full bg-gray-200 relative">
                <Image
                    source={{ uri: getSkillImage(item.imageUrl, item.category) }}
                    className="w-full h-full"
                    resizeMode="cover"
                />
                <View className={`absolute top-2 right-2 ${getBadgeColor(item.level)} px-2 py-1 rounded-md`}>
                    <Text className="text-white text-[10px] font-bold">{item.level}</Text>
                </View>
            </View>

            {/* Content */}
            <View className="p-3">
                <Text className="font-bold text-gray-900 dark:text-white text-[15px] mb-3" numberOfLines={1}>{item.title}</Text>


                <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center flex-1">
                        <Image
                            source={{ uri: getProfileImage(item.user) }}
                            className="w-5 h-5 rounded-full mr-2"
                        />
                        <Text className="text-gray-500 dark:text-gray-400 text-xs" numberOfLines={1}>{item.user?.fullName || 'User'}</Text>
                    </View>
                    <View className="flex-row items-center ml-1">
                        <Ionicons name="star" size={10} color="#f59e0b" />
                        <Text className="text-gray-600 dark:text-gray-400 text-[10px] ml-0.5 font-bold">
                            {item.rating || 'New'}
                        </Text>
                        {item.reviewCount ? (
                            <Text className="text-gray-400 text-[8px] ml-0.5">({item.reviewCount})</Text>
                        ) : null}
                    </View>
                </View>
            </View>
        </TouchableOpacity>
    );

    const { top } = useSafeAreaInsets();

    return (
        <View className="flex-1 bg-white dark:bg-gray-900" style={{ paddingTop: top }}>
            {renderHeader()}

            {loading ? (
                <View className="flex-1 justify-center items-center">
                    <ActivityIndicator size="large" color="#0d9488" />
                </View>
            ) : (
                <FlatList
                    data={filteredSkills}
                    renderItem={renderSkillItem}
                    keyExtractor={item => item.id}
                    numColumns={2}
                    columnWrapperStyle={{ justifyContent: 'space-between' }}
                    contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
                    ListEmptyComponent={
                        <View className="items-center mt-10">
                            <Text className="text-gray-500">No skills found matching "{searchText}"</Text>
                        </View>
                    }
                />
            )}

            {renderFilterModal()}
        </View>
    );
};
