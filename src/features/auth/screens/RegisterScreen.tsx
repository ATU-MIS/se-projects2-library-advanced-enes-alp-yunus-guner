import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../core/types/navigation';
import { authService } from '../../../services/authService';
import { userService } from '../../../services/userService';
import { useStore } from '../../../core/store/useStore';

type RegisterNavProp = NativeStackNavigationProp<RootStackParamList, 'Register'>;

export const RegisterScreen = () => {
    const navigation = useNavigation<RegisterNavProp>();
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [bio, setBio] = useState(''); // Added Bio state
    const [loading, setLoading] = useState(false);
    const setUser = useStore((state) => state.setUser);

    const handleRegister = async () => {
        if (!fullName || !email || !password) {
            Alert.alert('Error', 'Please fill in all fields.');
            return;
        }

        setLoading(true);
        try {
            // 1. Create Auth User
            const user = await authService.signUp(email, password);

            // 2. Create Firestore Profile
            const userData = { fullName, email, bio, id: user.uid };
            await userService.createUser(user.uid, userData);

            // 3. Update local store immediately to trigger navigation
            setUser(userData as any); // Cast significantly partial user if needed, but here it has essential fields

            Alert.alert('Success', 'Account created! You are now logged in.');
            // navigation is handled by auth state listener or store update keying RootNavigator
        } catch (error: any) {
            Alert.alert('Registration Failed', error.message || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View className="flex-1 items-center justify-center bg-white p-4">
            <Text className="text-2xl font-bold mb-8 text-blue-600">Create Account</Text>

            <View className="w-full mb-4">
                <TextInput
                    placeholder="Full Name"
                    className="bg-gray-100 p-4 rounded-lg mb-3"
                    value={fullName}
                    onChangeText={setFullName}
                    maxLength={100}
                />
                <TextInput
                    placeholder="Short Bio (Optional)"
                    className="bg-gray-100 p-4 rounded-lg mb-3"
                    value={bio}
                    onChangeText={setBio}
                    maxLength={100}
                />
                <TextInput
                    placeholder="Email"
                    className="bg-gray-100 p-4 rounded-lg mb-3"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                />
                <TextInput
                    placeholder="Password"
                    className="bg-gray-100 p-4 rounded-lg mb-3"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                />
            </View>

            <TouchableOpacity
                className={`bg-blue-600 px-6 py-3 rounded-lg w-full items-center ${loading ? 'opacity-70' : ''}`}
                onPress={handleRegister}
                disabled={loading}
            >
                {loading ? (
                    <ActivityIndicator color="#fff" />
                ) : (
                    <Text className="text-white font-semibold text-lg">Sign Up</Text>
                )}
            </TouchableOpacity>

            <TouchableOpacity
                className="mt-4"
                onPress={() => navigation.goBack()}
            >
                <Text className="text-blue-600">Already have an account? Login</Text>
            </TouchableOpacity>
        </View>
    );
};
