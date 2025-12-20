export interface Badge {
    id: string; // 'badge_10', 'badge_50', etc.
    name: string;
    description: string;
    requiredCount: number;
    image: any; // React Native Image source (require result)
}

// Statically require images so they are bundled (Assets confirmed in assets/badges/)
export const BADGE_ASSETS = {
    badge_10: require('../../assets/badges/badge_10.png'),
    badge_50: require('../../assets/badges/badge_50.png'),
    badge_100: require('../../assets/badges/badge_100.png'),
    badge_200: require('../../assets/badges/badge_200.png'),
    badge_500: require('../../assets/badges/badge_500.png'),
};

export const BADGE_DEFINITIONS: Badge[] = [
    { id: 'badge_10', name: 'Bronze Trader', description: 'Completed 10 swaps', requiredCount: 10, image: BADGE_ASSETS.badge_10 },
    { id: 'badge_50', name: 'Silver Trader', description: 'Completed 50 swaps', requiredCount: 50, image: BADGE_ASSETS.badge_50 },
    { id: 'badge_100', name: 'Gold Trader', description: 'Completed 100 swaps', requiredCount: 100, image: BADGE_ASSETS.badge_100 },
    { id: 'badge_200', name: 'Platinum Trader', description: 'Completed 200 swaps', requiredCount: 200, image: BADGE_ASSETS.badge_200 },
    { id: 'badge_500', name: 'Diamond Master', description: 'Completed 500 swaps', requiredCount: 500, image: BADGE_ASSETS.badge_500 },
];

export const getBadgesForUser = (bartersCompleted: number = 0): Badge[] => {
    // User collects ALL badges they have surpassed
    return BADGE_DEFINITIONS.filter(badge => bartersCompleted >= badge.requiredCount);
};
