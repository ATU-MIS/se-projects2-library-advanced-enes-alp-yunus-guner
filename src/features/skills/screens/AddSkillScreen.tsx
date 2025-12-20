import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, Platform, ActivityIndicator, Modal, FlatList } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../../core/store/useStore';
import { skillService } from '../../../services/skillService';
import { userService } from '../../../services/userService';
import { locationService } from '../../../services/locationService';


import { LocationSelector } from '../../../components/LocationSelector';
import { TimeSelectorModal } from '../../../components/TimeSelectorModal';
import { CATEGORIES } from '../../../constants/turkeyLocationData';

import { RootStackParamList } from '../../../core/types/navigation';

type AddSkillRouteProp = RouteProp<RootStackParamList, 'AddSkill'>;

export const AddSkillScreen = () => {
    const navigation = useNavigation();
    const route = useRoute<AddSkillRouteProp>();
    const { type = 'OFFERED' } = route.params || {};

    const isWanted = type === 'WANTED';
    const user = useStore((state) => state.user);

    // Form State
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState('');
    const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Expert'>('Beginner');


    // Location State
    const [selectedCity, setSelectedCity] = useState<string | null>(null);
    const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);

    // Availability State
    const [availability, setAvailability] = useState<Record<string, string>>({});
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    // Time Modal State
    const [timeModalVisible, setTimeModalVisible] = useState(false);
    const [selectingDay, setSelectingDay] = useState<string>('');

    const handleDayPress = (day: string) => {
        setSelectingDay(day);
        setTimeModalVisible(true);
    };

    const handleSaveTime = (start: string, end: string) => {
        setAvailability(prev => ({
            ...prev,
            [selectingDay]: `${start} - ${end}`
        }));
        setTimeModalVisible(false);
    };

    const handleClearTime = () => {
        const newAvail = { ...availability };
        delete newAvail[selectingDay];
        setAvailability(newAvail);
        setTimeModalVisible(false);
    };

    // Category Modal State
    const [categoryModalVisible, setCategoryModalVisible] = useState(false);



    // Removed handleGetLocation as we are using strict selector now


    const [loading, setLoading] = useState(false);

    const handlePostSkill = async () => {
        if (!user) return;

        if (!title || !category || !selectedCity || !selectedDistrict) {
            Alert.alert('Missing Fields', 'Please fill in all required fields.');
            return;
        }

        setLoading(true);
        try {
            const downloadUrl = 'https://via.placeholder.com/300';

            // 1. Create Skill in Firestore
            // 1. Create Skill in Firestore
            const newSkill = await skillService.createSkill({
                userId: user.id,
                title,
                description,
                category,
                type: isWanted ? 'WANTED' : 'OFFERED',
                level,
                location: `${selectedDistrict}, ${selectedCity}`,
                imageUrl: downloadUrl,
                availability: availability,
                createdAt: Date.now()
            });

            // 2. Update User's skillsOffered or skillsWanted
            const fieldToUpdate = isWanted ? 'skillsWanted' : 'skillsOffered';
            const currentSkills = isWanted ? (user.skillsWanted || []) : (user.skillsOffered || []);
            const updatedSkills = [...currentSkills, newSkill.id];

            await userService.updateUser(user.id, {
                [fieldToUpdate]: updatedSkills
            });

            // 3. Update Local Store (Optimistic / Immediate)
            useStore.getState().setUser({
                ...user,
                [fieldToUpdate]: updatedSkills
            });

            Alert.alert('Success', 'Skill posted successfully!', [
                { text: 'OK', onPress: () => navigation.goBack() }
            ]);
        } catch (error: any) {
            console.error(error);
            Alert.alert('Error', 'Failed to post skill: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const categories = CATEGORIES.map(c => c.name);

    return (
        <ScrollView className="flex-1 bg-white dark:bg-gray-900">
            <View className="p-4">
                {/* Header */}
                <View className="flex-row items-center mb-6">
                    <TouchableOpacity onPress={() => navigation.goBack()} className="mr-4">
                        <Ionicons name="arrow-back" size={24} color={useStore.getState().theme === 'dark' ? '#f3f4f6' : '#1f2937'} />
                    </TouchableOpacity>

                    <Text className="text-xl font-bold text-gray-900 dark:text-white">{isWanted ? 'Add Wanted Skill' : 'Add Skill'}</Text>
                </View>

                {/* Title */}
                <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Skill Title</Text>
                <TextInput
                    className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 rounded-xl mb-6 text-gray-900 dark:text-white"
                    placeholder={isWanted ? "e.g., Looking for Guitar Lessons" : "e.g., Guitar Lessons for Beginners"}
                    value={title}
                    onChangeText={setTitle}
                    maxLength={100}
                />

                {/* Categories */}
                <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Category</Text>

                <TouchableOpacity
                    className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 flex-row justify-between items-center mb-6"
                    onPress={() => setCategoryModalVisible(true)}
                >
                    <Text className={category ? "text-gray-900 dark:text-white font-medium" : "text-gray-400 dark:text-gray-500"}>
                        {category || "Select Category"}
                    </Text>
                    <Ionicons name="chevron-down" size={20} color="#9ca3af" />
                </TouchableOpacity>

                {/* Category Modal */}
                <Modal
                    visible={categoryModalVisible}
                    animationType="slide"
                    transparent={true}
                    onRequestClose={() => setCategoryModalVisible(false)}
                >
                    <View className="flex-1 bg-black/50 justify-end">
                        <View className="bg-white dark:bg-gray-900 rounded-t-3xl h-3/4 w-full">
                            <View className="flex-row items-center justify-between p-4 border-b border-gray-100 dark:border-gray-800">
                                <Text className="text-lg font-bold text-gray-900 dark:text-white">Select Category</Text>
                                <TouchableOpacity onPress={() => setCategoryModalVisible(false)}>
                                    <Ionicons name="close" size={24} color="#6b7280" />
                                </TouchableOpacity>
                            </View>
                            <FlatList
                                data={categories}
                                keyExtractor={item => item}
                                contentContainerStyle={{ padding: 16 }}
                                renderItem={({ item }) => (
                                    <TouchableOpacity
                                        className={`p-4 border-b border-gray-100 dark:border-gray-800 flex-row justify-between items-center ${category === item ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}
                                        onPress={() => {
                                            setCategory(item);
                                            setCategoryModalVisible(false);
                                        }}
                                    >
                                        <Text className={`text-base ${category === item ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-gray-700 dark:text-gray-300'}`}>
                                            {item}
                                        </Text>
                                        {category === item && <Ionicons name="checkmark" size={20} color="#2563eb" />}
                                    </TouchableOpacity>
                                )}
                            />
                        </View>
                    </View>
                </Modal>

                {/* Level */}
                <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Skill Level</Text>
                <View className="flex-row mb-6 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
                    {['Beginner', 'Intermediate', 'Expert'].map((lvl) => (
                        <TouchableOpacity
                            key={lvl}
                            onPress={() => setLevel(lvl as any)}
                            className={`flex-1 py-2 rounded-lg items-center ${level === lvl ? 'bg-white dark:bg-gray-700 shadow-sm' : ''}`}
                        >
                            <Text className={`font-medium ${level === lvl ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>{lvl}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Description */}
                <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Description</Text>
                <TextInput
                    className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 rounded-xl h-32 mb-6 text-gray-900 dark:text-white"
                    placeholder="Describe what you'll teach and what you're looking for in exchange..."
                    multiline
                    textAlignVertical="top"
                    value={description}
                    onChangeText={setDescription}
                    maxLength={100}
                />

                {/* Location */}
                <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Location</Text>
                <View className="mb-6">
                    <LocationSelector
                        selectedCity={selectedCity}
                        selectedDistrict={selectedDistrict}
                        onSelectCity={setSelectedCity}
                        onSelectDistrict={setSelectedDistrict}
                        layout="row"
                    />
                </View>

                {/* Availability */}
                {/* Availability */}
                <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Weekly Availability</Text>
                <Text className="text-gray-500 dark:text-gray-400 text-xs mb-4">Tap a day to set your hours</Text>

                <View className="mb-8">
                    {days.map((day) => {
                        const isSet = !!availability[day];
                        return (
                            <TouchableOpacity
                                key={day}
                                onPress={() => handleDayPress(day)}
                                className={`flex-row items-center justify-between p-4 border mb-2 rounded-xl ${isSet ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800' : 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700'}`}
                            >
                                <View className="flex-row items-center">
                                    <View className={`w-2 h-2 rounded-full mr-3 ${isSet ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'}`} />
                                    <Text className={`font-medium ${isSet ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>{day}</Text>
                                </View>

                                <View className="flex-row items-center">
                                    <Text className={`mr-2 ${isSet ? 'text-blue-700 font-bold' : 'text-gray-400 text-xs'}`}>
                                        {isSet ? availability[day] : 'Set Time'}
                                    </Text>
                                    <Ionicons name="chevron-forward" size={16} color={isSet ? '#1d4ed8' : '#9ca3af'} />
                                </View>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                <TimeSelectorModal
                    visible={timeModalVisible}
                    day={selectingDay}
                    initialStartTime={availability[selectingDay]?.split(' - ')[0] || '09:00'}
                    initialEndTime={availability[selectingDay]?.split(' - ')[1] || '17:00'}
                    onClose={() => setTimeModalVisible(false)}
                    onSave={handleSaveTime}
                    onClear={handleClearTime}
                />

                {/* Submit Button */}
                <TouchableOpacity
                    className="bg-teal-600 py-4 rounded-xl items-center mb-8"
                    onPress={handlePostSkill}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text className="text-white font-bold text-lg">{isWanted ? 'Publish Request' : 'Publish Skill'}</Text>
                    )}
                </TouchableOpacity>
            </View>
        </ScrollView >
    );
};
