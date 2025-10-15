import 'react-native-reanimated';
import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import notifee, { TimestampTrigger, TriggerType, RepeatFrequency } from '@notifee/react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';

// 약 1개의 정보를 담는 타입(설계도)을 정의합니다.
interface Medication {
  id: string;
  name: string;
  time: Date;
}

export default function TabOneScreen() {
  // --- 상태 관리 ---
  const [medications, setMedications] = useState<Medication[]>([]);
  const [medName, setMedName] = useState('');
  const [date, setDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);

  // --- 앱 시작 시 실행되는 로직 ---
  useEffect(() => {
    loadMedications();
    requestNotificationPermission();
  }, []);

  const requestNotificationPermission = async () => {
    await notifee.requestPermission();
  };

  const loadMedications = async () => {
    try {
      const storedMeds = await AsyncStorage.getItem('medications');
      if (storedMeds !== null) {
        const parsedMeds = JSON.parse(storedMeds).map((med: any) => ({
          ...med,
          time: new Date(med.time),
        }));
        setMedications(parsedMeds);
      }
    } catch (e) {
      console.error('Failed to load medications.', e);
    }
  };

  const scheduleNotification = async (med: Medication) => {
    const channelId = await notifee.createChannel({
      id: 'default',
      name: 'Default Channel',
    });

    const trigger: TimestampTrigger = {
      type: TriggerType.TIMESTAMP,
      timestamp: med.time.getTime(),
      repeatFrequency: RepeatFrequency.DAILY,
    };

    await notifee.createTriggerNotification(
      {
        id: med.id,
        title: '복약 알림 💊',
        body: `${med.name} 드실 시간입니다!`,
        android: {
          channelId,
        },
      },
      trigger,
    );

    Alert.alert('알림 설정 완료', `${med.name} 알림이 매일 ${med.time.toLocaleTimeString('ko-KR')}에 설정되었습니다.`);
  };

  const addMedication = async () => {
    if (!medName) {
      Alert.alert('오류', '약 이름을 입력해주세요.');
      return;
    }

    const newMed: Medication = {
      id: Date.now().toString(),
      name: medName,
      time: date,
    };

    const updatedMeds = [...medications, newMed];
    setMedications(updatedMeds);
    await AsyncStorage.setItem('medications', JSON.stringify(updatedMeds));
    await scheduleNotification(newMed);

    setMedName('');
  };

  const deleteMedication = async (id: string) => {
    await notifee.cancelNotification(id);

    const updatedMeds = medications.filter((med) => med.id !== id);
    setMedications(updatedMeds);
    await AsyncStorage.setItem('medications', JSON.stringify(updatedMeds));

    Alert.alert('삭제 완료', '알림이 삭제되었습니다.');
  };

  const onTimeChange = (event: any, selectedDate?: Date) => {
    setShowPicker(false);
    if (selectedDate) {
      setDate(selectedDate);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>💊 복약 알림</Text>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="약 이름 (예: 비타민C)"
          value={medName}
          onChangeText={setMedName}
        />
        <TouchableOpacity onPress={() => setShowPicker(true)} style={styles.timeButton}>
          <Text style={styles.timeButtonText}>시간 선택: {date.toLocaleTimeString('ko-KR')}</Text>
        </TouchableOpacity>
        {showPicker && (
          <DateTimePicker
            value={date}
            mode="time"
            is24Hour={true}
            display="default"
            onChange={onTimeChange}
          />
        )}
        <Button title="알림 추가하기" onPress={addMedication} />
      </View>

      <Text style={styles.listTitle}>등록된 약 목록</Text>
      <FlatList
        data={medications}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.medItem}>
            <View>
              <Text style={styles.medName}>{item.name}</Text>
              <Text style={styles.medTime}>{item.time.toLocaleTimeString('ko-KR')}</Text>
            </View>
            <TouchableOpacity onPress={() => deleteMedication(item.id)} style={styles.deleteButton}>
              <Text style={styles.deleteText}>삭제</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>등록된 약이 없습니다.</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f5f5f5' },
  title: { fontSize: 32, fontWeight: 'bold', marginBottom: 20, textAlign: 'center', color: '#333' },
  inputContainer: { marginBottom: 20, backgroundColor: 'white', padding: 20, borderRadius: 10 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    fontSize: 16,
  },
  timeButton: {
    padding: 15,
    backgroundColor: '#F0F0F0',
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  timeButtonText: { fontSize: 16, fontWeight: '500' },
  listTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 10, color: '#444' },
  medItem: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#eee',
  },
  medName: { fontSize: 18, fontWeight: '500' },
  medTime: { fontSize: 14, color: 'gray', marginTop: 4 },
  deleteButton: { padding: 8 },
  deleteText: { color: 'red', fontWeight: 'bold' },
  emptyText: { textAlign: 'center', marginTop: 20, color: 'gray' },
});