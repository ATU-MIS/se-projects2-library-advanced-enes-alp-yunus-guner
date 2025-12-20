export interface Notification {
    id: string;
    userId: string; // The recipient
    type: 'BARTER_REQUEST' | 'BARTER_ACCEPTED' | 'BARTER_REJECTED' | 'REVIEW_RECEIVED' | 'SYSTEM';
    title: string;
    message: string;
    relatedId?: string; // ID of the barter, skill, or user related to the event
    read: boolean;
    createdAt: number;
}
