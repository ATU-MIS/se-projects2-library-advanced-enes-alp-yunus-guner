import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useStore } from '../store/useStore';
import { presenceService } from '../../services/presenceService';

export const usePresence = () => {
    const user = useStore(state => state.user);
    const appState = useRef(AppState.currentState);

    useEffect(() => {
        if (!user) return;

        // Set online initially
        presenceService.updateStatus(user.id, true);

        const subscription = AppState.addEventListener('change', (nextAppState) => {
            if (
                appState.current.match(/active/) &&
                nextAppState.match(/inactive|background/)
            ) {
                // Going background -> offline
                presenceService.updateStatus(user.id, false);
            } else if (
                appState.current.match(/inactive|background/) &&
                nextAppState === 'active'
            ) {
                // Coming foreground -> online
                presenceService.updateStatus(user.id, true);
            }

            appState.current = nextAppState;
        });

        return () => {
            // Cleanup: set offline if unmounting (e.g. logout)
            // Note: This might not fire reliably on hard kill, but works for nav/logout
            presenceService.updateStatus(user.id, false);
            subscription.remove();
        };
    }, [user?.id]);
};
