import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, ScrollView, Image, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../../core/store/useStore';
import { userService } from '../../../services/userService';
import { LocationSelector } from '../../../components/LocationSelector';
import { getProfileImage } from '../../../utils/userUtils';

export const EditProfileScreen = () => {
    const navigation = useNavigation();
    const user = useStore((state) => state.user);
    const setUser = useStore((state) => state.setUser);

    // Initialize form with current user data
    const [fullName, setFullName] = useState(user?.fullName || '');
    const [bio, setBio] = useState(user?.bio || '');

    // Parse initial location "District, City"
    const initialLoc = user?.location || '';
    const [initDist, initCity] = initialLoc.includes(',') ? initialLoc.split(',').map(s => s.trim()) : [null, null];

    const [selectedCity, setSelectedCity] = useState<string | null>(initCity);
    const [selectedDistrict, setSelectedDistrict] = useState<string | null>(initDist);

    const [photoURL, setPhotoURL] = useState(user?.photoURL || '');
    const [loading, setLoading] = useState(false);



    const handleSave = async () => {
        if (!user) return;
        if (!fullName.trim()) {
            Alert.alert('Error', 'Full Name cannot be empty');
            return;
        }

        setLoading(true);
        try {
            const locationString = selectedCity && selectedDistrict ? `${selectedDistrict}, ${selectedCity}` : '';

            await userService.updateUser(user.id, {
                fullName,
                bio,
                location: locationString,
                photoURL
            });

            // Update local store
            setUser({
                ...user,
                fullName,
                bio,
                location: locationString,
                photoURL
            });

            Alert.alert('Success', 'Profile updated successfully!', [
                { text: 'OK', onPress: () => navigation.goBack() }
            ]);
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'Failed to update profile');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View className="flex-1 bg-white">
            {/* Header */}
            <View className="flex-row items-center justify-between px-4 pt-14 pb-4 border-b border-gray-100">
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Text className="text-gray-500 text-lg">Cancel</Text>
                </TouchableOpacity>
                <Text className="text-lg font-bold text-gray-900">Edit Profile</Text>
                <TouchableOpacity onPress={handleSave} disabled={loading}>
                    {loading ? (
                        <ActivityIndicator color="#2563eb" />
                    ) : (
                        <Text className="text-blue-600 text-lg font-bold">Done</Text>
                    )}
                </TouchableOpacity>
            </View>

            <React.Fragment>
                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                    className="flex-1"
                >
                    <ScrollView className="flex-1 p-6">
                        {/* Photo Section */}
                        <View className="items-center mb-8">
                            <Image
                                source={{ uri: getProfileImage({ photoURL }) }}
                                className="w-24 h-24 rounded-full bg-gray-200 mb-3"
                            />
                            <Text className="text-blue-600 font-medium mb-2">Change Profile Photo</Text>

                            {/* Simple URL Input for MVP */}
                            <TextInput
                                className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm text-center"
                                placeholder="Paste Image URL here"
                                value={photoURL}
                                onChangeText={setPhotoURL}
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                        </View>

                        {/* Form Fields */}
                        <View className="space-y-4">
                            <View>
                                <Text className="text-gray-500 font-medium mb-1 ml-1">Full Name</Text>
                                <TextInput
                                    className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-gray-900 font-medium"
                                    value={fullName}
                                    onChangeText={setFullName}
                                    placeholder="Your Name"
                                    maxLength={100}
                                />
                            </View>

                            <View>
                                <Text className="text-gray-500 font-medium mb-1 ml-1">Location</Text>
                                <LocationSelector
                                    selectedCity={selectedCity}
                                    selectedDistrict={selectedDistrict}
                                    onSelectCity={setSelectedCity}
                                    onSelectDistrict={setSelectedDistrict}
                                    layout="column"
                                />
                            </View>

                            <View>
                                <Text className="text-gray-500 font-medium mb-1 ml-1">Bio</Text>
                                <TextInput
                                    className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-gray-900 h-32"
                                    value={bio}
                                    onChangeText={setBio}
                                    placeholder="Tell us about yourself..."
                                    multiline
                                    maxLength={100}
                                    textAlignVertical="top"
                                />
                            </View>
                        </View>
                    </ScrollView>
                </KeyboardAvoidingView>
            </React.Fragment>
        </View>
    );
};
