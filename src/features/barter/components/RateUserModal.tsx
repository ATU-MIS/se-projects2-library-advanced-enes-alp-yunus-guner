import React, { useState } from 'react';
import { View, Text, Modal, TouchableOpacity, TextInput, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface RateUserModalProps {
    visible: boolean;
    onClose: () => void;
    onSubmit: (ratings: { teaching: number; understanding: number; behavior: number; comment: string }) => Promise<void>;
    userName: string;
}

export const RateUserModal: React.FC<RateUserModalProps> = ({ visible, onClose, onSubmit, userName }) => {
    const [teaching, setTeaching] = useState(5);
    const [understanding, setUnderstanding] = useState(5);
    const [behavior, setBehavior] = useState(5);
    const [comment, setComment] = useState('');
    const [submitting, setSubmitting] = useState(false);

    React.useEffect(() => {
        if (visible) {
            setTeaching(5);
            setUnderstanding(5);
            setBehavior(5);
            setComment('');
        }
    }, [visible]);

    const handleSubmit = async () => {
        setSubmitting(true);
        try {
            await onSubmit({
                teaching,
                understanding,
                behavior,
                comment
            });
            onClose();
        } catch (error) {
            Alert.alert('Error', 'Failed to submit rating');
        } finally {
            setSubmitting(false);
        }
    };

    const renderStars = (score: number, setScore: (val: number) => void) => (
        <View className="flex-row gap-2 mt-1">
            {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity key={star} onPress={() => setScore(star)}>
                    <Ionicons
                        name={star <= score ? "star" : "star-outline"}
                        size={28}
                        color="#f59e0b"
                    />
                </TouchableOpacity>
            ))}
        </View>
    );

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="slide"
            onRequestClose={onClose}
        >
            <View className="flex-1 bg-black/50 justify-center items-center p-4">
                <View className="bg-white w-full rounded-2xl p-6">
                    <View className="flex-row justify-between items-center mb-4">
                        <Text className="text-xl font-bold text-gray-900">Rate {userName}</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={24} color="#6b7280" />
                        </TouchableOpacity>
                    </View>

                    <Text className="text-gray-600 mb-6">
                        Complete this barter by rating your experience.
                    </Text>

                    {/* Teaching */}
                    <View className="mb-4">
                        <Text className="font-semibold text-gray-800">Teaching Quality (Anlatımı)</Text>
                        {renderStars(teaching, setTeaching)}
                    </View>

                    {/* Understanding */}
                    <View className="mb-4">
                        <Text className="font-semibold text-gray-800">Understanding (Anlaması)</Text>
                        {renderStars(understanding, setUnderstanding)}
                    </View>

                    {/* Behavior */}
                    <View className="mb-6">
                        <Text className="font-semibold text-gray-800">Behavior (Davranışları)</Text>
                        {renderStars(behavior, setBehavior)}
                    </View>

                    {/* Comment */}
                    <View className="mb-6">
                        <Text className="font-semibold text-gray-800 mb-2">Comment (Optional)</Text>
                        <TextInput
                            className="border border-gray-200 rounded-xl p-3 h-24 text-gray-700 bg-gray-50"
                            multiline
                            placeholder="Share your experience..."
                            value={comment}
                            onChangeText={setComment}
                            textAlignVertical="top"
                            maxLength={100}
                        />
                    </View>

                    <TouchableOpacity
                        className="bg-blue-600 py-3 rounded-xl items-center flex-row justify-center"
                        onPress={handleSubmit}
                        disabled={submitting}
                    >
                        {submitting && <ActivityIndicator size="small" color="white" className="mr-2" />}
                        <Text className="text-white font-bold text-lg">
                            Submit & Complete
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};
