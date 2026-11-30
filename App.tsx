import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Discover from './src/screens/Discover';
import { useTheme } from './src/theme';

const Tab = createBottomTabNavigator();

// Placeholder for screens that are not built yet.
const Soon = ({ name }: { name: string }) => {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: t.text, fontSize: 20 }}>{name}</Text>
    </View>
  );
};

export default function App() {
  const t = useTheme();
  return (
    <NavigationContainer>
      <StatusBar style={t.mode === 'dark' ? 'light' : 'dark'} />
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: { backgroundColor: t.mode === 'dark' ? '#0E2340' : '#FFFFFF', borderTopColor: t.border },
          tabBarActiveTintColor: t.mode === 'dark' ? t.accent : '#1F6FEB',
          tabBarInactiveTintColor: t.muted,
        }}
      >
        <Tab.Screen name="Home">{() => <Soon name="Home" />}</Tab.Screen>
        <Tab.Screen name="Explore" component={Discover} />
        <Tab.Screen name="Library">{() => <Soon name="Library" />}</Tab.Screen>
        <Tab.Screen name="Create">{() => <Soon name="Studio" />}</Tab.Screen>
        <Tab.Screen name="Profile">{() => <Soon name="Profile" />}</Tab.Screen>
      </Tab.Navigator>
    </NavigationContainer>
  );
}
