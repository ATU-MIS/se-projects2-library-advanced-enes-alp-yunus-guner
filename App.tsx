import React, { useEffect, useRef, useState } from 'react';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './src/core/types/navigation';
import { useStore } from './src/core/store/useStore';
import { useAuthListener } from './src/core/hooks/useAuthListener';
import { usePresence } from './src/core/hooks/usePresence';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import './global.css';
import { RootNavigator } from './src/app/RootNavigator';
import { notificationService } from './src/services/notificationService';
import { userService } from './src/services/userService';
import { useColorScheme } from 'nativewind';

// Configure global notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});



import { SafeAreaProvider } from 'react-native-safe-area-context';

const AppContent = () => {
  // Initialize Auth Listener & Presence inside navigation context
  useAuthListener();
  usePresence();

  const user = useStore((state) => state.user);
  const [notification, setNotification] = useState<Notifications.Notification | undefined>(undefined);
  const notificationListener = useRef<Notifications.Subscription>(null as any);
  const responseListener = useRef<Notifications.Subscription>(null as any);

  useEffect(() => {
    // 1. Register for push notifications if user is logged in
    if (user?.id) {
      notificationService.registerForPushNotificationsAsync().then(token => {
        if (token) {
          userService.updatePushToken(user.id, token);
        }
      });
    }

    // 2. Set up listeners
    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      setNotification(notification);
    });

    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      console.log(response);
    });

    return () => {
      notificationListener.current && notificationListener.current.remove();
      responseListener.current && responseListener.current.remove();
    };
  }, [user?.id]);

  // Sync Theme with NativeWind
  const theme = useStore((state) => state.theme);
  const { setColorScheme } = useColorScheme();

  useEffect(() => {
    console.log('[App] Theme changed to:', theme);
    setColorScheme(theme);
  }, [theme]);

  return <RootNavigator />;
};

export default function App() {
  const theme = useStore((state) => state.theme);

  // Derived Navigation Theme
  const MyDarkTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      background: '#111827', // gray-900 matching tailwind
    },
  };

  return (
    <SafeAreaProvider>
      <NavigationContainer theme={theme === 'dark' ? MyDarkTheme : DefaultTheme}>
        <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
        <AppContent />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
