import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { authService } from '../../../services/authService';

export const ForgotPasswordScreen = () => {
    const navigation = useNavigation();
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);

    const handleReset = async () => {
        if (!email) {
            Alert.alert('Error', 'Please enter your email address.');
            return;
        }

        setLoading(true);
        try {
            await authService.sendPasswordResetEmail(email);
            Alert.alert('Success', 'Password reset email sent! Check your inbox.', [
                { text: 'Back to Login', onPress: () => navigation.goBack() }
            ]);
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to send reset email.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View className="flex-1 bg-white p-6 justify-center">
            <TouchableOpacity
                onPress={() => navigation.goBack()}
                className="absolute top-12 left-6 z-10 w-10 h-10 bg-gray-100 rounded-full items-center justify-center"
            >
                <Ionicons name="arrow-back" size={24} color="#374151" />
            </TouchableOpacity>

            <View className="items-center mb-8">
                <View className="w-20 h-20 bg-blue-50 rounded-full items-center justify-center mb-4">
                    <Ionicons name="lock-open-outline" size={40} color="#2563eb" />
                </View>
                <Text className="text-2xl font-bold text-gray-900">Forgot Password?</Text>
                <Text className="text-gray-500 text-center mt-2 px-4">
                    Enter your email address and we'll send you a link to reset your password.
                </Text>
            </View>

            <View className="mb-6">
                <Text className="text-gray-700 font-medium mb-2 ml-1">Email Address</Text>
                <TextInput
                    placeholder="Enter your email"
                    className="bg-gray-50 border border-gray-200 p-4 rounded-xl text-gray-900"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                />
            </View>

            <TouchableOpacity
                className={`bg-blue-600 rounded-xl py-4 items-center shadow-sm ${loading ? 'opacity-70' : ''}`}
                onPress={handleReset}
                disabled={loading}
            >
                {loading ? (
                    <ActivityIndicator color="#fff" />
                ) : (
                    <Text className="text-white font-bold text-lg">Send Reset Link</Text>
                )}
            </TouchableOpacity>
        </View>
    );
};
