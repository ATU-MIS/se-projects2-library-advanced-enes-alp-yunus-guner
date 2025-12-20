import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Modal, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TURKEY_CITIES } from '../constants/turkeyLocationData';

interface LocationSelectorProps {
    selectedCity: string | null;
    selectedDistrict: string | null;
    onSelectCity: (city: string) => void;
    onSelectDistrict: (district: string) => void;
    layout?: 'row' | 'column';
}

export const LocationSelector: React.FC<LocationSelectorProps> = ({
    selectedCity,
    selectedDistrict,
    onSelectCity,
    onSelectDistrict,
    layout = 'column'
}) => {
    const [cityModalVisible, setCityModalVisible] = useState(false);
    const [districtModalVisible, setDistrictModalVisible] = useState(false);

    // Filtered city search (if we want to add search inside modal later, simple list for now)
    const cities = Object.keys(TURKEY_CITIES).sort();
    const districts = selectedCity ? (TURKEY_CITIES[selectedCity] || []).sort() : [];

    const renderModal = (
        visible: boolean,
        onClose: () => void,
        title: string,
        data: string[],
        onSelect: (item: string) => void,
        isSelected: (item: string) => boolean
    ) => (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View className="flex-1 bg-black/50 justify-end">
                <View className="bg-white rounded-t-3xl h-3/4 w-full">
                    {/* Header */}
                    <View className="flex-row items-center justify-between p-4 border-b border-gray-100">
                        <Text className="text-lg font-bold text-gray-900">{title}</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={24} color="#6b7280" />
                        </TouchableOpacity>
                    </View>

                    {/* List */}
                    <FlatList
                        data={data}
                        keyExtractor={item => item}
                        contentContainerStyle={{ padding: 16 }}
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                className={`p-4 border-b border-gray-100 flex-row justify-between items-center ${isSelected(item) ? 'bg-blue-50' : ''}`}
                                onPress={() => {
                                    onSelect(item);
                                    onClose();
                                }}
                            >
                                <Text className={`text-base ${isSelected(item) ? 'text-blue-600 font-bold' : 'text-gray-700'}`}>
                                    {item}
                                </Text>
                                {isSelected(item) && <Ionicons name="checkmark" size={20} color="#2563eb" />}
                            </TouchableOpacity>
                        )}
                    />
                </View>
            </View>
        </Modal>
    );

    return (
        <View className={layout === 'row' ? "flex-row gap-2" : "space-y-4"}>
            {/* City Selector */}
            <View className={layout === 'row' ? "flex-1" : ""}>
                <Text className="text-gray-500 font-medium mb-1 ml-1">City</Text>
                <TouchableOpacity
                    className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex-row justify-between items-center"
                    onPress={() => setCityModalVisible(true)}
                >
                    <Text className={selectedCity ? "text-gray-900 font-medium" : "text-gray-400"}>
                        {selectedCity || "Select City"}
                    </Text>
                    <Ionicons name="chevron-down" size={20} color="#9ca3af" />
                </TouchableOpacity>
            </View>

            {/* District Selector */}
            <View className={layout === 'row' ? "flex-1" : ""}>
                <Text className="text-gray-500 font-medium mb-1 ml-1">District</Text>
                <TouchableOpacity
                    className={`bg-gray-50 border border-gray-200 rounded-xl p-4 flex-row justify-between items-center ${!selectedCity ? 'opacity-50' : ''}`}
                    onPress={() => selectedCity && setDistrictModalVisible(true)}
                    disabled={!selectedCity}
                >
                    <Text className={selectedDistrict ? "text-gray-900 font-medium" : "text-gray-400"}>
                        {selectedDistrict || "Select District"}
                    </Text>
                    <Ionicons name="chevron-down" size={20} color="#9ca3af" />
                </TouchableOpacity>
            </View>

            {/* Modals */}
            {renderModal(
                cityModalVisible,
                () => setCityModalVisible(false),
                "Select City",
                cities,
                (city) => {
                    onSelectCity(city);
                    // Reset district when city changes
                    if (city !== selectedCity) {
                        onSelectDistrict(''); // Assuming empty string as "no selection" for internal reset logic if needed, but parent handles state
                    }
                },
                (item) => item === selectedCity
            )}

            {renderModal(
                districtModalVisible,
                () => setDistrictModalVisible(false),
                `Select District in ${selectedCity}`,
                districts,
                onSelectDistrict,
                (item) => item === selectedDistrict
            )}
        </View>
    );
};
