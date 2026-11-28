import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from './src/hooks/useAuth';
import LoginScreen from './src/screens/LoginScreen';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  const { user, carregando } = useAuth();
  return (
    <>
      <StatusBar style="dark" />
      {carregando ? (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <ActivityIndicator />
        </View>
      ) : user ? (
        <AppNavigator />
      ) : (
        <LoginScreen />
      )}
    </>
  );
}
