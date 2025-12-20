import React, { useState } from 'react';
import { View, Text, Modal, TouchableOpacity, ScrollView, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface TimeSelectorModalProps {
    visible: boolean;
    day: string;
    initialStartTime?: string;
    initialEndTime?: string;
    onClose: () => void;
    onSave: (startTime: string, endTime: string) => void;
    onClear: () => void;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0') + ':00');

export const TimeSelectorModal: React.FC<TimeSelectorModalProps> = ({
    visible,
    day,
    initialStartTime = '09:00',
    initialEndTime = '17:00',
    onClose,
    onSave,
    onClear
}) => {
    const [startTime, setStartTime] = useState(initialStartTime);
    const [endTime, setEndTime] = useState(initialEndTime);

    // Simple validation
    const isValid = parseInt(startTime.split(':')[0]) < parseInt(endTime.split(':')[0]);

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View className="flex-1 bg-black/50 justify-end">
                <View className="bg-white rounded-t-3xl h-[60%] w-full flex-col">
                    {/* Header */}
                    <View className="flex-row items-center justify-between p-4 border-b border-gray-100">
                        <Text className="text-lg font-bold text-gray-900">{day} Availability</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={24} color="#6b7280" />
                        </TouchableOpacity>
                    </View>

                    {/* Selector Body */}
                    <View className="flex-1 flex-row">
                        {/* Start Time Column */}
                        <View className="flex-1 border-r border-gray-100">
                            <View className="p-3 bg-gray-50 border-b border-gray-100">
                                <Text className="text-center font-bold text-gray-700">Start Time</Text>
                            </View>
                            <ScrollView showsVerticalScrollIndicator={false}>
                                {HOURS.map((hour) => (
                                    <TouchableOpacity
                                        key={`start-${hour}`}
                                        onPress={() => setStartTime(hour)}
                                        className={`p-4 items-center border-b border-gray-50 ${startTime === hour ? 'bg-blue-50' : ''}`}
                                    >
                                        <Text className={`text-base ${startTime === hour ? 'text-blue-600 font-bold' : 'text-gray-600'}`}>
                                            {hour}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>

                        {/* End Time Column */}
                        <View className="flex-1">
                            <View className="p-3 bg-gray-50 border-b border-gray-100">
                                <Text className="text-center font-bold text-gray-700">End Time</Text>
                            </View>
                            <ScrollView showsVerticalScrollIndicator={false}>
                                {HOURS.map((hour) => (
                                    <TouchableOpacity
                                        key={`end-${hour}`}
                                        onPress={() => setEndTime(hour)}
                                        className={`p-4 items-center border-b border-gray-50 ${endTime === hour ? 'bg-blue-50' : ''}`}
                                    >
                                        <Text className={`text-base ${endTime === hour ? 'text-blue-600 font-bold' : 'text-gray-600'}`}>
                                            {hour}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>
                    </View>

                    {/* Warning if invalid */}
                    {!isValid && (
                        <View className="bg-red-50 p-2">
                            <Text className="text-red-600 text-center text-xs">End time must be after start time.</Text>
                        </View>
                    )}

                    {/* Actions */}
                    <View className="p-4 border-t border-gray-100 flex-row gap-3">
                        <TouchableOpacity
                            onPress={onClear}
                            className="flex-1 bg-red-50 py-4 rounded-xl items-center"
                        >
                            <Text className="text-red-600 font-bold">Unavailable</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => {
                                if (isValid) onSave(startTime, endTime);
                            }}
                            className={`flex-1 py-4 rounded-xl items-center ${isValid ? 'bg-blue-600' : 'bg-gray-300'}`}
                            disabled={!isValid}
                        >
                            <Text className="text-white font-bold">Set Time</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};
