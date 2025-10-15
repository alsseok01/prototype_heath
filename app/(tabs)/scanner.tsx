// app/(tabs)/scanner.tsx

import { scanOCR } from '@milvoj/vision-camera-ocr';
import React, { useEffect, useState } from 'react';
import { Alert, AppState, Button, ScrollView, StyleSheet, Text, View } from 'react-native';
import { runOnJS } from 'react-native-reanimated';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  useFrameProcessor,
} from 'react-native-vision-camera';

export default function ScannerScreen() {
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('back');

  const [isAppActive, setIsAppActive] = useState(AppState.currentState === 'active');
  const [ocrResult, setOcrResult] = useState('');
  const [isScanning, setIsScanning] = useState(false);

  // 앱의 활성 상태를 감지하여 카메라를 켜고 끄는 로직
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      setIsAppActive(nextAppState === 'active');
    });
    return () => {
      subscription.remove();
    };
  }, []);

  // 실시간 카메라 프레임을 분석하는 부분
  const frameProcessor = useFrameProcessor((frame) => {
    'worklet';
    if (!isScanning) {
      return;
    }
    const data = scanOCR(frame);
    
    // ❗ [오류 수정] data.text -> data.result.text 로 올바르게 수정
    if (data && data.result) {
      runOnJS(setOcrResult)(data.result.text);
    }
    
    runOnJS(setIsScanning)(false); // 한 번 스캔 후 자동 중지
  }, [isScanning]);


  // '스캔 시작' 버튼을 눌렀을 때 실행되는 함수
  const handlePressScan = async () => {
    if (!hasPermission) {
      const isPermissionGranted = await requestPermission();
      if (!isPermissionGranted) {
        Alert.alert("카메라 권한이 필요합니다.");
        return;
      }
    }
    setOcrResult('');
    setIsScanning(true);
  };

  if (device == null) {
    return (
      <View style={styles.container}>
        <Text>후면 카메라를 찾을 수 없습니다.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={isAppActive}
        frameProcessor={frameProcessor}
        // ❗ [오류 수정] 존재하지 않는 frameProcessorFps 속성 제거
      />
      
      <View style={styles.buttonContainer}>
        <Button
          title={isScanning ? '글자 찾는 중...' : '화면의 글자 인식하기'}
          onPress={handlePressScan}
          disabled={isScanning}
        />
      </View>

      {ocrResult ? (
        <ScrollView style={styles.resultContainer}>
          <Text style={styles.resultTitle}>✅ 인식 결과:</Text>
          <Text style={styles.resultText}>{ocrResult}</Text>
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'black',
    },
    buttonContainer: {
        position: 'absolute',
        bottom: 50,
        padding: 20,
        backgroundColor: 'rgba(0,0,0,0.6)',
        borderRadius: 10,
    },
    resultContainer: {
        position: 'absolute',
        top: 80, // 버튼과 겹치지 않게 위치 조정
        left: 20,
        right: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        padding: 15,
        borderRadius: 10,
        maxHeight: '60%', // 결과 창 크기 조정
    },
    resultTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: 'black',
    },
    resultText: {
        marginTop: 5,
        color: 'black',
    },
});