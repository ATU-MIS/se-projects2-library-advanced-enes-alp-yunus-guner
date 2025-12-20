import { NavigatorScreenParams } from '@react-navigation/native';

export type RootStackParamList = {
    Auth: undefined;
    Register: undefined;
    ForgotPassword: undefined;
    Main: NavigatorScreenParams<MainTabParamList>;
    Chat: { barterId: string; otherUserId: string };
    SkillDetails: { skillId: string };
    AddSkill: { type?: 'OFFERED' | 'WANTED' };
    EditSkill: { skillId: string };
    EditProfile: undefined;
    UserProfile: { userId: string };
};

export type MainTabParamList = {
    Home: undefined;
    Explore: { query?: string };
    Barters: undefined;
    Notifications: undefined;
    Profile: undefined;
};

declare global {
    namespace ReactNavigation {
        interface RootParamList extends RootStackParamList { }
    }
}
