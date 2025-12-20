import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, KeyboardAvoidingView, Platform, ActivityIndicator, Alert, Pressable, Image, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../../core/store/useStore';
import { chatService } from '../../../services/chatService';
import { barterService } from '../../../services/barterService';
import { userService } from '../../../services/userService';
import { skillService } from '../../../services/skillService';
import { Message, Barter, User, Skill } from '../../../core/types';
import { getSkillImage } from '../../../utils/categoryImages';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../core/types/navigation';

type ChatScreenRouteProp = RouteProp<RootStackParamList, 'Chat'>;
type ChatScreenNavProp = NativeStackNavigationProp<RootStackParamList, 'Chat'>;

export const ChatScreen = () => {
    const route = useRoute<ChatScreenRouteProp>();
    const navigation = useNavigation<ChatScreenNavProp>();
    const user = useStore(state => state.user);
    const { top, bottom } = useSafeAreaInsets();

    // Params might be undefined if accessed from Tab directly, so we need to handle that.
    // Ideally, the Tab should be a ChatList, and this screen is ChatDetail.
    // For this demo, we'll assume we might have a barterId or we show a placeholder.
    const { barterId } = route.params || {};

    const [messages, setMessages] = useState<Message[]>([]);
    const [inputText, setInputText] = useState('');
    const [barter, setBarter] = useState<Barter | null>(null);
    const [otherUser, setOtherUser] = useState<User | null>(null);
    const [offeredSkill, setOfferedSkill] = useState<Skill | null>(null);
    const [requestedSkill, setRequestedSkill] = useState<Skill | null>(null);
    const [loading, setLoading] = useState(true);

    // State for extensions
    const [otherUserStatus, setOtherUserStatus] = useState<{ isOnline: boolean; lastSeen?: number } | null>(null);
    const isOtherUserTyping = otherUser && barter?.typing?.[otherUser.id];
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Fetch Barter & User Details
    useEffect(() => {
        const fetchDetails = async () => {
            try {
                // If we have a barterId (and it's not 'new'), fetch the barter details
                if (barterId && barterId !== 'new') {
                    const b = await barterService.getBarter(barterId);
                    setBarter(b);

                    if (b) {
                        // Identify other user from barter
                        const otherId = b.requesterId === user?.id ? b.receiverId : b.requesterId;
                        if (otherId) {
                            const oUser = await userService.getUser(otherId);
                            setOtherUser(oUser);
                        }

                        // Fetch Skills
                        if (b.offeredSkillId) {
                            const offer = await skillService.getSkillById(b.offeredSkillId);
                            setOfferedSkill(offer);
                        }
                        if (b.requestedSkillId) {
                            const request = await skillService.getSkillById(b.requestedSkillId);
                            setRequestedSkill(request);
                        }
                    }
                } else if (route.params?.otherUserId) {
                    // Start of a new chat, fetched other user directly
                    const oUser = await userService.getUser(route.params.otherUserId);
                    setOtherUser(oUser);
                    setBarter(null); // No barter yet
                }
            } catch (e) {
                console.error('Failed to fetch details', e);
            } finally {
                setLoading(false);
            }
        };

        fetchDetails();

        // Subscribe to messages
        let unsubscribeMessages = () => { };

        if ((barterId && barterId !== 'new') || otherUser) {
            const setupSubscription = async () => {
                let idsToSubscribe: string[] = [];

                if (barterId && barterId !== 'new') {
                    idsToSubscribe.push(barterId);
                }

                // If we know the other user, fetch ALL completion history to show past messages
                if (user?.id && otherUser?.id) {
                    try {
                        const pastIds = await barterService.getPastBarterIds(user.id, otherUser.id);
                        // Add past IDs if not already there
                        pastIds.forEach(id => {
                            if (!idsToSubscribe.includes(id)) idsToSubscribe.push(id);
                        });
                    } catch (e) {
                        console.warn('Failed to fetch past history', e);
                    }
                }

                if (idsToSubscribe.length > 0) {
                    unsubscribeMessages = chatService.subscribeToMessages(idsToSubscribe, (incoming) => {
                        // Identify the latest proposal among all visible ones
                        const proposalMessages = incoming.filter(m => m.type === 'barter_proposal').sort((a, b) => b.createdAt - a.createdAt);
                        const latestProposalId = proposalMessages.length > 0 ? proposalMessages[0].id : null;

                        // Filter out messages hidden by current user OR cleared from history
                        const visible = incoming.filter(m => {
                            // 1. Check individual soft delete
                            if (user && m.hiddenFor?.includes(user.id)) return false;

                            // 2. SYSTEM cleanup for old proposals
                            if (m.hiddenFor?.includes('SYSTEM_OLD_PROPOSAL')) return false;

                            // 3. Only show the LATEST proposal, and only if status is PENDING
                            if (m.type === 'barter_proposal') {
                                if (m.id !== latestProposalId) return false;
                                // If barter is already ACCEPTED or REJECTED, don't show the proposal box anymore
                                if (barter && barter.status !== 'PENDING') return false;
                            }

                            return true;
                        });
                        // Reverse to have Newest First for Inverted FlatList
                        setMessages(visible.reverse());

                        // Mark unread messages as read (if any exist that are not mine)
                        if (user) {
                            // Mark read for unique barter IDs found in unread messages
                            const uniqueBarters = new Set(incoming.filter(m => !m.read && m.senderId !== user.id).map(m => m.barterId));
                            uniqueBarters.forEach(bid => chatService.markAsRead(bid, user.id));
                        }
                    });
                }
            };
            setupSubscription();
        }

        return () => {
            unsubscribeMessages();
        };
    }, [barterId, route.params?.otherUserId, user?.id, barter?.id, otherUser?.id]);

    // Subscribe to presence
    useEffect(() => {
        if (!otherUser?.id) return;

        // Dynamic import to avoid cycles or ensure service is ready
        const { presenceService } = require('../../../services/presenceService');
        const unsub = presenceService.subscribeToUserStatus(otherUser.id, (status: any) => {
            setOtherUserStatus(status);
        });
        return () => unsub();
    }, [otherUser?.id]);

    // Handle typing
    const handleInputChange = (text: string) => {
        setInputText(text);

        if (!barterId || barterId === 'new' || !user) return;

        // Set typing true immediately if not already
        // We assume we are typing if text length changed and is not empty
        // But for simplicity, just set true on every change, debounce the false
        chatService.setTypingStatus(barterId, user.id, true);

        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

        typingTimeoutRef.current = setTimeout(() => {
            chatService.setTypingStatus(barterId, user.id, false);
        }, 2000);
    };

    const handleSend = async () => {
        if (!inputText.trim() || !user) return;

        let targetBarterId = barterId;

        // Create new conversation if needed
        if ((!targetBarterId || targetBarterId === 'new') && otherUser) {
            try {
                // Double check existence (optional, but good for safety)
                const existing = await barterService.findExistingBarter(user.id, otherUser.id);
                if (existing) {
                    targetBarterId = existing.id;
                    setBarter(existing);
                    navigation.setParams({ barterId: existing.id } as any); // Update params
                } else {
                    // Create basic chat without skills
                    targetBarterId = await barterService.createBarter(user.id, otherUser.id);
                    // Reload barter
                    const newBarter = await barterService.getBarter(targetBarterId);
                    setBarter(newBarter);
                    navigation.setParams({ barterId: targetBarterId } as any); // Update params
                }
            } catch (e) {
                console.error("Failed to init chat", e);
                return;
            }
        }

        if (!targetBarterId || targetBarterId === 'new') return;

        try {
            setInputText(''); // Clear input immediately for better UX
            await chatService.sendMessage(targetBarterId, user.id, inputText);
        } catch (error) {
            console.error('Send failed', error);
            // Optional: Restore text if failed, but for now focus on speed
            // setInputText(inputText); 
        }
    };

    const handleAcceptProposal = async () => {
        if (!barterId || !otherUser) return;
        await barterService.updateStatus(barterId, 'ACCEPTED');

        // Notification Trigger
        try {
            await import('../../../services/notificationService').then(m => m.notificationService.createNotification({
                userId: otherUser.id,
                type: 'BARTER_ACCEPTED',
                title: 'Request Accepted',
                message: `${user?.fullName} accepted your swap request!`,
                relatedId: barterId,
                read: false,
                createdAt: Date.now()
            }));
        } catch (err) {
            console.warn('Failed to send notification', err);
        }

        // Refresh local barter state
        const b = await barterService.getBarter(barterId);
        setBarter(b);
    };

    const handleDeclineProposal = async () => {
        if (!barterId) return;
        await barterService.updateStatus(barterId, 'REJECTED');
        const b = await barterService.getBarter(barterId);
        setBarter(b);
    };

    const handleLongPress = (message: Message) => {
        if (message.senderId !== user?.id) {
            Alert.alert('Cannot Delete', 'You can only delete your own messages.');
            return;
        }

        Alert.alert(
            'Delete Message',
            'Are you sure you want to delete this message?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            if (user?.id) {
                                await chatService.hideMessage(message.id, user.id);
                            }
                        } catch (error) {
                            Alert.alert('Error', 'Failed to delete message');
                        }
                    }
                }
            ]
        );
    };

    const [selectionModalVisible, setSelectionModalVisible] = useState(false);
    const [availableSkills, setAvailableSkills] = useState<Skill[]>([]);

    const handleOpenSelection = async () => {
        if (!otherUser?.skillsOffered || otherUser.skillsOffered.length === 0) {
            Alert.alert('No Skills', 'This user has no skills to offer.');
            return;
        }

        setLoading(true);
        try {
            // Fetch all skills offered by the other user (who is the requester)
            const skills = await Promise.all(otherUser.skillsOffered.map(id => skillService.getSkillById(id)));
            setAvailableSkills(skills.filter(s => s !== null) as Skill[]);
            setSelectionModalVisible(true);
        } catch (e) {
            console.error(e);
            Alert.alert('Error', 'Failed to fetch skills');
        } finally {
            setLoading(false);
        }
    };

    const handleSelectSkill = async (skill: Skill) => {
        if (!barterId) return;
        try {
            await barterService.updateBarter(barterId, {
                offeredSkillId: skill.id // Set the skill I want from them (they are the offerer in this context)
            });
            // Refresh
            const b = await barterService.getBarter(barterId);
            setBarter(b);
            const s = await skillService.getSkillById(skill.id);
            setOfferedSkill(s);
            setSelectionModalVisible(false);
        } catch (e) {
            console.error(e);
            Alert.alert('Error', 'Failed to select skill');
        }
    };

    // ... existing renderMessage ... (Updated below)

    const renderMessage = ({ item }: { item: Message }) => {
        const isMe = item.senderId === user?.id;

        if (item.type === 'barter_proposal') {
            const isRequester = barter?.requesterId === user?.id; // Am I the one who started the request?

            // If I am the receiver (not requester), and no Offered Skill is selected yet
            const waitingForSelection = !barter?.offeredSkillId;

            return (
                <View className="mb-4 mx-4 bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-700 self-center w-[85%]">
                    <Text className="text-center text-gray-800 dark:text-gray-200 font-semibold mb-3">
                        {isMe ? 'You sent a request' : `${otherUser?.fullName || 'User'} requested a swap`}
                    </Text>

                    <View className="border-t border-b border-gray-100 dark:border-gray-700 py-3 mb-4">
                        <Text className="text-gray-500 dark:text-gray-400 text-xs mb-1">Exchange:</Text>

                        {waitingForSelection ? (
                            <View className="bg-yellow-50 dark:bg-yellow-900/30 p-2 rounded mb-2">
                                <Text className="text-yellow-700 dark:text-yellow-400 text-xs italic text-center">
                                    {isRequester
                                        ? "Waiting for them to choose a skill from you..."
                                        : "Select which skill you want in return."}
                                </Text>
                            </View>
                        ) : (
                            <Text className="font-bold text-gray-900 dark:text-white mb-2">{offeredSkill?.title || 'Unknown Skill'}</Text>
                        )}


                        <Text className="text-gray-500 dark:text-gray-400 text-xs mb-1">For Your:</Text>
                        <Text className="font-bold text-gray-900 dark:text-white">{requestedSkill?.title || 'Unknown Skill'}</Text>
                    </View>

                    {waitingForSelection ? (
                        !isRequester ? (
                            <TouchableOpacity
                                onPress={handleOpenSelection}
                                className="bg-teal-600 py-2 rounded-lg items-center"
                            >
                                <Text className="text-white font-semibold">Select Return Skill</Text>
                            </TouchableOpacity>
                        ) : null
                    ) : (
                        barter?.status === 'PENDING' && !isMe ? ( // Show Accept/Decline only if selection is made AND I am not the sender
                            <View className="flex-row space-x-3">
                                <TouchableOpacity
                                    onPress={handleAcceptProposal}
                                    className="flex-1 bg-teal-600 py-2 rounded-lg items-center"
                                >
                                    <Text className="text-white font-semibold">Accept</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={handleDeclineProposal}
                                    className="flex-1 bg-white border border-red-400 py-2 rounded-lg items-center"
                                >
                                    <Text className="text-red-500 font-semibold">Decline</Text>
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <View className="items-center">
                                {barter?.status === 'PENDING' ? (
                                    <Text className="font-bold text-gray-500">Waiting for response...</Text>
                                ) : null}
                            </View>
                        )
                    )}
                </View>
            );
        }

        return (
            <TouchableOpacity
                onLongPress={() => handleLongPress(item)}
                delayLongPress={500}
                activeOpacity={0.7}
                style={{
                    marginBottom: 12,
                    marginHorizontal: 16,
                    maxWidth: '80%',
                    alignSelf: isMe ? 'flex-end' : 'flex-start',
                    backgroundColor: isMe ? '#0d9488' : (useStore.getState().theme === 'dark' ? '#1f2937' : '#f3f4f6'), // teal-600 : gray-800/100
                    borderRadius: 16,
                    borderBottomRightRadius: isMe ? 0 : 16,
                    borderBottomLeftRadius: isMe ? 16 : 0,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                }}
            >
                <Text style={{ color: isMe ? 'white' : (useStore.getState().theme === 'dark' ? '#e5e7eb' : '#1f2937') }}>
                    {item.text}
                </Text>
                <View className="flex-row items-center justify-end mt-1 space-x-1">
                    <Text style={{ fontSize: 10, color: '#9ca3af' }}>
                        {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                    {isMe && (
                        <Ionicons
                            name={item.read ? "checkmark-done" : "checkmark"} // Single check if sent/unread, Double if read
                            size={16}
                            color={item.read ? "#60a5fa" : "#9ca3af"} // Blue if read, Gray if sent
                        />
                    )}
                </View>
            </TouchableOpacity>
        );
    };

    // Modal Render
    const renderSkillSelectionModal = () => (
        <Modal
            animationType="slide"
            transparent={true}
            visible={selectionModalVisible}
            onRequestClose={() => setSelectionModalVisible(false)}
        >
            <View className="flex-1 bg-black/50 justify-end">
                <View className="bg-white rounded-t-3xl p-6 h-[70%]">
                    <View className="flex-row justify-between items-center mb-6">
                        <Text className="text-xl font-bold text-gray-900">Select a Skill from {otherUser?.fullName}</Text>
                        <TouchableOpacity onPress={() => setSelectionModalVisible(false)}>
                            <Ionicons name="close" size={24} color="#9ca3af" />
                        </TouchableOpacity>
                    </View>

                    <FlatList
                        data={availableSkills}
                        keyExtractor={item => item.id}
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                className="flex-row items-center p-4 border border-gray-100 rounded-xl mb-3 bg-gray-50"
                                onPress={() => handleSelectSkill(item)}
                            >
                                <Image
                                    source={{ uri: getSkillImage(item.imageUrl, item.category) }}
                                    className="w-12 h-12 rounded-lg bg-gray-200 mr-4"
                                />
                                <View className="flex-1">
                                    <Text className="font-bold text-gray-900">{item.title}</Text>
                                    <Text className="text-xs text-gray-500">{item.category} • {item.level}</Text>
                                </View>
                                <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
                            </TouchableOpacity>
                        )}
                    />
                </View>
            </View>
        </Modal>
    );

    return (
        <View className="flex-1 bg-white dark:bg-gray-900" style={{ paddingTop: top, paddingBottom: bottom }}>
            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
            >
                {/* Header */}
                <View className="flex-row items-center p-4 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
                    <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3">
                        <Ionicons name="arrow-back" size={24} color="#6b7280" />
                    </TouchableOpacity>

                    <TouchableOpacity
                        className="flex-1 flex-row items-center"
                        onPress={() => otherUser && navigation.navigate('UserProfile', { userId: otherUser.id })}
                    >
                        <View className="w-10 h-10 rounded-full bg-gray-200 mr-3 overflow-hidden items-center justify-center relative">
                            {otherUser?.photoURL ? (
                                <Image source={{ uri: otherUser.photoURL }} className="w-full h-full" />
                            ) : (
                                <Text className="text-gray-500 font-bold">{otherUser?.fullName?.charAt(0) || '?'}</Text>
                            )}
                            {/* Online Dot */}
                            {otherUserStatus?.isOnline && (
                                <View className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
                            )}
                        </View>
                        <View>
                            <Text className="font-bold text-gray-900 dark:text-white text-lg">{otherUser?.fullName || 'Chat'}</Text>
                            {isOtherUserTyping ? (
                                <Text className="text-teal-600 text-xs font-bold italic">Typing...</Text>
                            ) : (
                                <Text className="text-gray-500 text-xs text-left">
                                    {otherUserStatus?.isOnline
                                        ? 'Online'
                                        : otherUserStatus?.lastSeen
                                            ? `Last seen ${new Date(otherUserStatus.lastSeen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                                            : (barter?.status || 'Offline')}
                                </Text>
                            )}
                        </View>
                    </TouchableOpacity>
                </View>

                {loading ? (
                    <ActivityIndicator className="flex-1" />
                ) : (
                    <FlatList
                        data={messages}
                        renderItem={renderMessage}
                        keyExtractor={item => item.id}
                        contentContainerStyle={{ paddingVertical: 20, paddingTop: 20 }}
                        keyboardShouldPersistTaps="handled"
                        inverted
                        extraData={{ barter, otherUser, offeredSkill, requestedSkill }}
                    />
                )}

                {/* Input Area */}
                <View className="p-4 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 flex-row items-center pb-4">

                    <TextInput
                        className="flex-1 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-4 py-3 mr-3 max-h-24 text-gray-900 dark:text-white"
                        placeholder="Type a message..."
                        placeholderTextColor="#9ca3af"
                        value={inputText}
                        onChangeText={handleInputChange}
                        multiline
                    />
                    <TouchableOpacity
                        onPress={handleSend}
                        className={`w-12 h-12 rounded-full items-center justify-center ${inputText.trim() ? 'bg-teal-600' : 'bg-gray-200'}`}
                        disabled={!inputText.trim()}
                    >
                        <Ionicons name="send" size={20} color="white" />
                    </TouchableOpacity>
                </View>

                {renderSkillSelectionModal()}
            </KeyboardAvoidingView>
        </View>
    );
};
