import React from 'react';
import { View, Text, Modal, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Review } from '../core/types';

interface ReviewsListModalProps {
    visible: boolean;
    onClose: () => void;
    reviews: Review[];
}

export const ReviewsListModal: React.FC<ReviewsListModalProps> = ({ visible, onClose, reviews }) => {
    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <View className="flex-1 bg-black/50 justify-end">
                <View className="bg-white rounded-t-3xl h-[80%] w-full overflow-hidden">
                    {/* Header */}
                    <View className="flex-row justify-between items-center p-5 border-b border-gray-100 bg-white">
                        <Text className="text-xl font-bold text-gray-900">All Reviews ({reviews.length})</Text>
                        <TouchableOpacity onPress={onClose} className="p-2 bg-gray-100 rounded-full">
                            <Ionicons name="close" size={24} color="#374151" />
                        </TouchableOpacity>
                    </View>

                    {/* Content */}
                    <ScrollView className="flex-1 p-5" contentContainerStyle={{ paddingBottom: 40 }}>
                        {reviews.map((review) => (
                            <View key={review.id} className="mb-6 border-b border-gray-50 pb-4 last:border-0">
                                <View className="flex-row items-center mb-2">
                                    <View className="w-8 h-8 bg-teal-100 rounded-full items-center justify-center mr-3">
                                        <Text className="text-teal-700 font-bold text-xs">
                                            {review.reviewerName?.charAt(0).toUpperCase() || 'A'}
                                        </Text>
                                    </View>
                                    <View className="flex-1">
                                        <Text className="text-sm font-bold text-gray-900">
                                            {review.reviewerName || 'Anonymous'}
                                        </Text>
                                        <Text className="text-xs text-gray-400">
                                            {new Date(review.createdAt).toLocaleDateString()}
                                        </Text>
                                    </View>
                                    <View className="flex-row">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <Ionicons
                                                key={star}
                                                name={star <= Math.round((review.teachingScore + review.understandingScore + review.behaviorScore) / 3) ? "star" : "star-outline"}
                                                size={14}
                                                color="#f59e0b"
                                            />
                                        ))}
                                    </View>
                                </View>
                                {review.comment ? (
                                    <View className="bg-gray-50 p-3 rounded-lg ml-11">
                                        <Text className="text-gray-700 text-sm leading-5">"{review.comment}"</Text>
                                    </View>
                                ) : null}
                            </View>
                        ))}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};
