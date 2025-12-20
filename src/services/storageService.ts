import { storage } from '../core/config/firebaseConfig';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

export const storageService = {
    /**
     * Uploads an image from a local URI to Firebase Storage.
     * @param uri Local file URI (e.g., from ImagePicker)
     * @param path Storage path (e.g., 'skills/userId/imageId')
     * @returns Promise<string> The download URL of the uploaded image
     */
    uploadImage: async (uri: string, path: string): Promise<string> => {
        try {
            // 1. Fetch the file content
            const response = await fetch(uri);
            const blob = await response.blob();

            // 2. Create a reference
            const storageRef = ref(storage, path);

            // 3. Upload the blob
            await uploadBytes(storageRef, blob);

            // 4. Get download URL
            const downloadUrl = await getDownloadURL(storageRef);

            return downloadUrl;
        } catch (error) {
            console.error('Error uploading image:', error);
            throw error;
        }
    }
};
