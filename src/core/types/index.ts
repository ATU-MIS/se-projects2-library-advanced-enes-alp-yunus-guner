export interface User {
    id: string;
    email: string;
    fullName: string;
    photoURL?: string;
    bio?: string;
    location?: string; // e.g. "Paris, France"
    skillsOffered: string[]; // Skill IDs
    skillsWanted: string[]; // Skill IDs
    rating?: number;
    reputation?: number;
    badges?: string[]; // e.g., 'Top Teacher', 'Verified', 'Quick Responder'
    bartersCompleted?: number;
    pushToken?: string; // Expo Push Token
    isOnline?: boolean;
    lastSeen?: number;
    createdAt: number;
}

export interface Skill {
    id: string;
    userId: string;
    title: string;
    description: string;
    category: string;
    type: 'OFFERED' | 'WANTED';
    level: 'Beginner' | 'Intermediate' | 'Expert';
    imageUrl?: string;
    location?: string;
    availability?: Record<string, string>; // Key: "Monday", "Tuesday", etc. Value: "09:00 - 17:00"
    rating?: number;
    reviewCount?: number;
    createdAt: number;
}

export interface Review {
    id: string;
    barterId: string;
    reviewerId: string;
    revieweeId: string;
    skillId: string;
    teachingScore: number;
    understandingScore: number;
    behaviorScore: number;
    comment?: string;
    reviewerName?: string;
    createdAt: number;
}

export interface Barter {
    id: string;
    requesterId: string;
    receiverId: string;
    offeredSkillId?: string | null; // Skill offered by requester
    requestedSkillId?: string | null; // Skill owned by receiver
    status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED';
    requesterCompleted?: boolean;
    receiverCompleted?: boolean;
    chatId?: string;
    hiddenFor?: string[]; // IDs of users who hid this chat
    deletedAt?: Record<string, number>; // Map userId -> timestamp when they cleared history
    typing?: Record<string, boolean>; // userId -> isTyping
    lastMessage?: {
        text: string;
        senderId: string;
        createdAt: number;
    };
    unreadCounts?: Record<string, number>; // userId -> number of unread messages
    createdAt: number;
    updatedAt?: number;
}

export interface Message {
    id: string;
    barterId: string; // Links message to a specific barter context
    senderId: string;
    text: string;
    type: 'text' | 'barter_proposal';
    proposalStatus?: 'PENDING' | 'ACCEPTED' | 'REJECTED'; // If type is proposal
    hiddenFor?: string[]; // IDs of users who hid this message
    createdAt: number;
    read: boolean;
}
