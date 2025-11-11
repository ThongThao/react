import React, { useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
} from "react-native";
import { Camera } from "expo-camera";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation } from "@react-navigation/native";
import * as FileSystem from "expo-file-system";

const STORAGE_KEY = "PHOTO_NOTES";

export default function CameraScreen() {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const cameraRef = useRef<any>(null);
  const navigation = useNavigation();

  React.useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === "granted");
    })();
  }, []);

  const takePhoto = async () => {
    if (cameraRef.current) {
      const photo = await cameraRef.current.takePictureAsync();
      setPhotoUri(photo.uri);
    }
  };

  const saveNote = async () => {
    if (!photoUri) {
      Alert.alert("Lỗi", "Không tìm thấy ảnh để lưu.");
      return;
    }
    const filename = photoUri.split("/").pop();
    if (!filename) {
      Alert.alert("Lỗi", "Không lấy được tên file.");
      return;
    }
    try {
      const newPath = FileSystem.cacheDirectory + "note_" + Date.now() + ".jpg";

      console.log("photoUri:", photoUri);
      // Kiểm tra file nguồn có tồn tại không
      const fileInfo = await FileSystem.getInfoAsync(photoUri);
      if (!fileInfo.exists) {
        Alert.alert("Lỗi", "File nguồn không tồn tại: " + photoUri);
        return;
      }
      // Dùng copyAsync thay vì moveAsync
      await FileSystem.copyAsync({ from: photoUri, to: newPath });
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      const notes = data ? JSON.parse(data) : [];
      notes.push({ path: newPath, caption });
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
      Alert.alert("Đã lưu!");
      navigation.goBack();
    } catch (error: any) {
      console.log("Lỗi copyAsync:", error, photoUri);
      Alert.alert("Lỗi khi lưu ảnh", error.message || String(error));
    }
  };

  if (hasPermission === null) return <View />;
  if (hasPermission === false)
    return <Text>Không có quyền truy cập camera</Text>;

  return (
    <View style={{ flex: 1 }}>
      {!photoUri ? (
        <Camera
          style={{ flex: 1 }}
          ref={cameraRef}
          type={Camera.Constants.Type.back}
        >
          <View style={styles.cameraBtnContainer}>
            <TouchableOpacity style={styles.cameraBtn} onPress={takePhoto}>
              <Text style={{ color: "#fff" }}>Chụp</Text>
            </TouchableOpacity>
          </View>
        </Camera>
      ) : (
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            padding: 16,
          }}
        >
          <Text>Nhập caption cho ảnh:</Text>
          <TextInput
            style={styles.input}
            value={caption}
            onChangeText={setCaption}
            placeholder="Caption..."
          />
          <View style={{ flexDirection: "row", gap: 12, marginTop: 12 }}>
            <TouchableOpacity style={styles.saveBtn} onPress={saveNote}>
              <Text>Lưu</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setPhotoUri(null)}
            >
              <Text>Chụp lại</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cameraBtnContainer: {
    flex: 1,
    justifyContent: "flex-end",
    alignItems: "center",
    marginBottom: 36,
  },
  cameraBtn: { backgroundColor: "#2196f3", padding: 16, borderRadius: 32 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 6,
    padding: 8,
    width: 220,
    marginTop: 12,
  },
  saveBtn: {
    backgroundColor: "#2196f3",
    padding: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  cancelBtn: {
    backgroundColor: "#eee",
    padding: 10,
    borderRadius: 8,
    alignItems: "center",
  },
});
