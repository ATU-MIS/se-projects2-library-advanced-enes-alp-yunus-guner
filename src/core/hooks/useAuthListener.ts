import { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../../core/config/firebaseConfig';
import { useStore } from '../../core/store/useStore';
import { userService } from '../../services/userService';

export const useAuthListener = () => {
    const setUser = useStore((state) => state.setUser);
    const logout = useStore((state) => state.logout);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                // User is signed in, fetch profile
                try {
                    let userProfile = null;
                    let attempts = 0;
                    while (!userProfile && attempts < 3) {
                        userProfile = await userService.getUser(firebaseUser.uid);
                        if (userProfile) break;
                        attempts++;
                        if (attempts < 3) {
                            console.log(`Profile not found, retrying... (${attempts}/3)`);
                            await new Promise(resolve => setTimeout(resolve, 1000));
                        }
                    }

                    if (userProfile) {
                        setUser(userProfile);
                    } else {
                        // Handle case where user exists in Auth but not Firestore (should be rare)
                        console.warn('User authenticated but no profile found after retries');
                        logout();
                    }
                } catch (error) {
                    console.error('Error fetching user profile:', error);
                    logout();
                }
            } else {
                // User is signed out
                logout();
            }
        });

        return () => unsubscribe();
    }, [setUser, logout]);
};
