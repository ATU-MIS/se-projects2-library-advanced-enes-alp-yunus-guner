import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../core/types/navigation';
import { useNavigation } from '@react-navigation/native';
import { authService } from '../../../services/authService';

type LoginScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Auth'>;

export const LoginScreen = () => {
  const navigation = useNavigation<LoginScreenNavigationProp>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      await authService.signIn(email, password);
      // navigation state is handled by RootNavigator reacting to store change via useAuthListener
    } catch (error: any) {
      Alert.alert('Login Failed', error.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 items-center justify-center bg-white p-4">
      <Text className="text-2xl font-bold mb-8 text-blue-600">Login to SkillSwap</Text>

      <View className="w-full mb-4">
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
        className="w-full items-end mb-6"
        onPress={() => navigation.navigate('ForgotPassword')}
      >
        <Text className="text-blue-600 font-medium">Forgot Password?</Text>
      </TouchableOpacity>

      <TouchableOpacity
        className={`bg-blue-600 px-6 py-3 rounded-lg mb-4 w-full items-center ${loading ? 'opacity-70' : ''}`}
        onPress={handleLogin}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text className="text-white font-semibold text-lg">Sign In</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        className="mt-4"
        onPress={() => navigation.navigate('Register')}
      >
        <Text className="text-gray-500">Don't have an account? Sign Up</Text>
      </TouchableOpacity>
    </View>
  );
};
