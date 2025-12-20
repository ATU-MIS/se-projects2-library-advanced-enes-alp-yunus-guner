import React from 'react';
import { View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../core/types/navigation';
import { HomeScreen } from '../features/skills/screens/HomeScreen';
import { SearchScreen } from '../features/skills/screens/SearchScreen';
import { BartersScreen } from '../features/barter/screens/BartersScreen';
import { ProfileScreen } from '../features/profile/screens/ProfileScreen';
import { NotificationsScreen } from '../features/notifications/screens/NotificationsScreen';
import { Ionicons } from '@expo/vector-icons';

const Tab = createBottomTabNavigator<MainTabParamList>();

import { useUnreadNotifications } from '../core/hooks/useUnreadNotifications';
import { useUnreadChatsCount } from '../core/hooks/useUnreadChatsCount';
import { useColorScheme } from 'nativewind';

export const MainTabNavigator = () => {
    const { colorScheme } = useColorScheme();
    const unreadCount = useUnreadNotifications();
    const unreadChatCount = useUnreadChatsCount();

    return (
        <Tab.Navigator
            screenOptions={{
                headerShown: false,
                tabBarShowLabel: true,
                tabBarActiveTintColor: '#0d9488',
                tabBarInactiveTintColor: colorScheme === 'dark' ? '#9ca3af' : '#9ca3af',
                tabBarStyle: {
                    height: 80,
                    paddingTop: 10,
                    paddingBottom: 20,
                    backgroundColor: colorScheme === 'dark' ? '#111827' : 'white',
                    borderTopWidth: 1,
                    borderTopColor: colorScheme === 'dark' ? '#1f2937' : '#f3f4f6',
                    elevation: 0,
                    shadowOpacity: 0.05,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: -2 },
                    shadowRadius: 10,
                },
                tabBarLabelStyle: {
                    fontSize: 12,
                    fontWeight: '600',
                    marginTop: -5,
                }
            }}
        >
            <Tab.Screen
                name="Home"
                component={HomeScreen}
                options={{
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons name={focused ? "home" : "home-outline"} size={24} color={color} />
                    )
                }}
            />
            <Tab.Screen
                name="Explore"
                component={SearchScreen}
                options={{
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons name={focused ? "compass" : "compass-outline"} size={24} color={color} />
                    )
                }}
            />
            <Tab.Screen
                name="Barters"
                component={BartersScreen}
                options={{
                    tabBarBadge: unreadChatCount > 0 ? unreadChatCount : undefined,
                    tabBarBadgeStyle: {
                        backgroundColor: '#ef4444',
                        color: 'white',
                        fontSize: 10,
                    },
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons name={focused ? "swap-horizontal" : "swap-horizontal-outline"} size={24} color={color} />
                    )
                }}
            />
            <Tab.Screen
                name="Notifications"
                component={NotificationsScreen}
                options={{
                    tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
                    tabBarBadgeStyle: {
                        backgroundColor: '#ef4444',
                        color: 'white',
                        fontSize: 10,
                    },
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons name={focused ? "notifications" : "notifications-outline"} size={24} color={color} />
                    )
                }}
            />
            <Tab.Screen
                name="Profile"
                component={ProfileScreen}
                options={{
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons name={focused ? "person" : "person-outline"} size={24} color={color} />
                    )
                }}
            />
        </Tab.Navigator>
    );
};
