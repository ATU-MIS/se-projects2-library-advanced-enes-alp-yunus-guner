import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from '../core/types/navigation';
import { MainTabNavigator } from './MainTabNavigator';
import { LoginScreen } from '../features/auth/screens/LoginScreen';
import { SkillDetailsScreen } from '../features/skills/screens/SkillDetailsScreen';
import { ChatScreen } from '../features/chat/screens/ChatScreen';
import { useStore } from '../core/store/useStore';

import { RegisterScreen } from '../features/auth/screens/RegisterScreen';
import { ForgotPasswordScreen } from '../features/auth/screens/ForgotPasswordScreen';
import { AddSkillScreen } from '../features/skills/screens/AddSkillScreen';
import { EditSkillScreen } from '../features/skills/screens/EditSkillScreen';
import { EditProfileScreen } from '../features/profile/screens/EditProfileScreen';
import UserProfileScreen from '../features/profile/screens/UserProfileScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator = () => {
    const isAuthenticated = useStore((state) => state.isAuthenticated);

    return (
        <Stack.Navigator>
            {!isAuthenticated ? (
                // Auth Stack
                <>
                    <Stack.Screen
                        name="Auth"
                        component={LoginScreen}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="Register"
                        component={RegisterScreen}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="ForgotPassword"
                        component={ForgotPasswordScreen}
                        options={{ headerShown: false }}
                    />
                </>
            ) : (
                // Main App Stack
                <>
                    <Stack.Screen
                        name="Main"
                        component={MainTabNavigator}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="SkillDetails"
                        component={SkillDetailsScreen}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="Chat"
                        component={ChatScreen}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="AddSkill"
                        component={AddSkillScreen}
                        options={{ presentation: 'modal', headerShown: false }}
                    />
                    <Stack.Screen
                        name="EditSkill"
                        component={EditSkillScreen}
                        options={{ presentation: 'modal', headerShown: false }}
                    />
                    <Stack.Screen
                        name="EditProfile"
                        component={EditProfileScreen}
                        options={{ title: 'Edit Profile', presentation: 'modal', headerShown: false }}
                    />
                    <Stack.Screen
                        name="UserProfile"
                        component={UserProfileScreen}
                        options={{ headerShown: false }}
                    />
                </>
            )}
        </Stack.Navigator>
    );
};
