import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, Image, TouchableOpacity, Alert, TextInput, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { useIsFocused, useNavigation } from '@react-navigation/native';

type PhotoNote = { path: string; caption: string };
const STORAGE_KEY = 'PHOTO_NOTES';

export default function HomeScreen() {
  const [notes, setNotes] = useState<PhotoNote[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingCaption, setEditingCaption] = useState('');
  const isFocused = useIsFocused();
  const navigation = useNavigation();

  useEffect(() => { loadNotes(); }, [isFocused]);

  const loadNotes = async () => {
    const data = await AsyncStorage.getItem(STORAGE_KEY);
    if (data) setNotes(JSON.parse(data));
  };

  const deleteNote = async (index: number) => {
    Alert.alert('Xác nhận', 'Bạn có chắc muốn xoá?', [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: async () => {
          const newNotes = notes.filter((_, i) => i !== index);
          setNotes(newNotes);
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newNotes));
        },
      },
    ]);
  };

  const startEdit = (index: number) => {
    setEditingIndex(index);
    setEditingCaption(notes[index].caption);
  };

  const saveEdit = async () => {
    if (editingIndex === null) return;
    const newNotes = [...notes];
    newNotes[editingIndex].caption = editingCaption;
    setNotes(newNotes);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newNotes));
    setEditingIndex(null);
    setEditingCaption('');
  };

  const saveToMediaLibrary = async (path: string) => {
    try {
      await MediaLibrary.requestPermissionsAsync();
      await MediaLibrary.saveToLibraryAsync(path);
      Alert.alert('Đã lưu vào thư viện!');
    } catch {
      Alert.alert('Lỗi khi lưu ảnh!');
    }
  };

  const sharePhoto = async (path: string) => {
    if (!(await Sharing.isAvailableAsync())) {
      Alert.alert('Thiết bị không hỗ trợ chia sẻ');
      return;
    }
    await Sharing.shareAsync(path);
  };

  return (
    <View style={{ flex: 1, padding: 10 }}>
      <TouchableOpacity
        style={styles.captureBtn}
        onPress={() => navigation.navigate('Camera' as never)}
      >
        <Text style={{ color: '#fff', fontWeight: 'bold' }}>Chụp ảnh mới</Text>
      </TouchableOpacity>
      <FlatList
        data={notes}
        keyExtractor={(_, i) => i.toString()}
        renderItem={({ item, index }) => (
          <View style={styles.item}>
            <Image source={{ uri: item.path }} style={styles.img} />
            {editingIndex === index ? (
              <View style={{ flex: 1 }}>
                <TextInput
                  value={editingCaption}
                  onChangeText={setEditingCaption}
                  style={styles.input}
                />
                <TouchableOpacity onPress={saveEdit} style={styles.saveBtn}>
                  <Text>Lưu</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ flex: 1 }}>
                <Text style={styles.caption}>{item.caption}</Text>
                <View style={styles.row}>
                  <TouchableOpacity onPress={() => startEdit(index)}>
                    <Text style={styles.action}>Sửa</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => deleteNote(index)}>
                    <Text style={styles.action}>Xoá</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => saveToMediaLibrary(item.path)}>
                    <Text style={styles.action}>Lưu</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => sharePhoto(item.path)}>
                    <Text style={styles.action}>Chia sẻ</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        )}
        ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 40 }}>Chưa có ảnh nào</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  captureBtn: { backgroundColor: '#2196f3', padding: 12, borderRadius: 8, marginBottom: 10, alignItems: 'center' },
  item: { flexDirection: 'row', marginBottom: 16, backgroundColor: '#f7f7f7', borderRadius: 8, padding: 8, alignItems: 'center' },
  img: { width: 80, height: 80, borderRadius: 8, marginRight: 10 },
  caption: { fontSize: 16, marginBottom: 4 },
  row: { flexDirection: 'row', gap: 12 },
  action: { color: '#2196f3', marginRight: 8 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 6, padding: 4, marginBottom: 4 },
  saveBtn: { backgroundColor: '#eee', padding: 4, borderRadius: 6, alignItems: 'center', marginBottom: 4 },
});