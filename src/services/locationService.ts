import * as Location from 'expo-location';

export const locationService = {
    // Request permission and get current location as a formatted string
    getCurrentAddress: async (): Promise<string | null> => {
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                // If it's a permanent denial or just denied
                const { canAskAgain } = await Location.getForegroundPermissionsAsync();
                if (!canAskAgain) {
                    throw new Error('Permission denied. Please enable location in your device settings.');
                }
                throw new Error('Location permission is required to fetch your address.');
            }

            const location = await Location.getCurrentPositionAsync({});
            const { latitude, longitude } = location.coords;

            const reverseGeocode = await Location.reverseGeocodeAsync({
                latitude,
                longitude
            });

            if (reverseGeocode.length > 0) {
                const address = reverseGeocode[0];
                // Construct a readable address, e.g., "Kadikoy, Istanbul"
                const parts = [
                    address.district || address.subregion || address.city,
                    address.city || address.region
                ].filter(Boolean); // Remove null/undefined

                // Remove duplicates (e.g. if city and region are same)
                const uniqueParts = [...new Set(parts)];

                return uniqueParts.join(', ') || 'Unknown Location';
            }
            return null;
        } catch (error) {
            console.error('Error getting location:', error);
            throw error;
        }
    }
};
