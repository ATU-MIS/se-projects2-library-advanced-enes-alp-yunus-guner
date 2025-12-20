export const getProfileImage = (user?: { photoURL?: string | null, fullName?: string, email?: string } | null, size: number = 150): string => {
    if (user?.photoURL && !user.photoURL.includes('placeholder.com')) {
        return user.photoURL;
    }

    // Use UI Avatars for a safe, copyright-free, fast, and nice looking default
    // It generates an avatar based on the user's name (initials)
    const name = user?.fullName || user?.email || 'User';
    const formattedName = encodeURIComponent(name);

    // background=random gives a random color, which is nice for variety
    // bold=true makes the font nicer
    return `https://ui-avatars.com/api/?name=${formattedName}&background=random&color=fff&size=${size}&bold=true`;
};
