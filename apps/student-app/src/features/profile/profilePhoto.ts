import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { SecureStorage } from '@school-erp/mobile-core';

/**
 * The student's profile photo. It stays on this phone only: the picked image is copied into the
 * app's own document folder and its path is remembered in secure storage. It is never uploaded to
 * the server or any storage, so it is not on another device and is gone if the app is removed.
 * On web (developer preview) the photo is kept in memory only.
 */
const KEY = 'student_app_profile_photo_uri';
const FILE_NAME = 'profile-photo';

export type PhotoSource = 'gallery' | 'camera';
export type PhotoResult = 'saved' | 'cancelled' | 'denied' | 'failed';

interface PhotoState {
  /** Local file path of the photo, or null when none was set. */
  uri: string | null;
  loaded: boolean;
  load: () => Promise<void>;
  pick: (source: PhotoSource) => Promise<PhotoResult>;
  remove: () => Promise<void>;
}

/** A new name each time, so the picture refreshes on screen (the same path would stay cached). */
function newFile(): File {
  return new File(Paths.document, `${FILE_NAME}-${Date.now()}.jpg`);
}

function deleteFile(uri: string | null) {
  if (!uri || Platform.OS === 'web') return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // An old photo that cannot be deleted is harmless.
  }
}

export const useProfilePhoto = create<PhotoState>((set, get) => ({
  uri: null,
  loaded: false,
  load: async () => {
    if (get().loaded) return;
    const saved = await SecureStorage.getItem(KEY).catch(() => null);
    let uri = saved ?? null;
    if (uri && Platform.OS !== 'web') {
      try {
        if (!new File(uri).exists) uri = null;
      } catch {
        uri = null;
      }
    }
    set({ uri, loaded: true });
  },
  pick: async (source) => {
    try {
      // Android's system photo picker needs no storage permission, and the app declares none
      // (Google Play photo and video permissions policy; app.json blockedPermissions).
      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : Platform.OS === 'android'
            ? { granted: true }
            : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) return 'denied';
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      };
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(options)
          : await ImagePicker.launchImageLibraryAsync(options);
      const picked = result.assets?.[0];
      if (result.canceled || !picked) return 'cancelled';

      const previous = get().uri;
      let uri = picked.uri;
      if (Platform.OS !== 'web') {
        const target = newFile();
        new File(picked.uri).copy(target);
        uri = target.uri;
      }
      await SecureStorage.setItem(KEY, uri);
      set({ uri, loaded: true });
      if (previous !== uri) deleteFile(previous);
      return 'saved';
    } catch {
      return 'failed';
    }
  },
  remove: async () => {
    const previous = get().uri;
    await SecureStorage.removeItem(KEY).catch(() => undefined);
    set({ uri: null });
    deleteFile(previous);
  },
}));
