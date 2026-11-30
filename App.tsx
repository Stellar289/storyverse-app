import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts, Rubik_400Regular, Rubik_500Medium, Rubik_600SemiBold } from '@expo-google-fonts/rubik';
import { Literata_400Regular, Literata_500Medium } from '@expo-google-fonts/literata';
import Discover from './src/screens/Discover';
import Library from './src/screens/Library';
import Reader from './src/screens/Reader';
import Details from './src/screens/Details';
import Search from './src/screens/Search';
import { RootParams } from './src/navTypes';
import { CreateIcon, ExploreIcon, HomeIcon, LibraryIcon, ProfileIcon } from './src/components/Icons';
import { F, useTheme } from './src/theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator<RootParams>();

// Placeholder for screens that are not built yet.
const Soon = ({ name }: { name: string }) => {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: t.text, fontSize: 20, fontFamily: F.med }}>{name}</Text>
      <Text style={{ color: t.muted, marginTop: 6, fontFamily: F.reg }}>Coming soon</Text>
    </View>
  );
};

function Tabs() {
  const t = useTheme();
  const dark = t.mode === 'dark';
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: dark ? '#0E2340' : '#FFFFFF', borderTopColor: t.border, height: 68, paddingTop: 8, paddingBottom: 8 },
        tabBarActiveTintColor: dark ? t.accent : '#1F6FEB',
        tabBarInactiveTintColor: t.muted,
        tabBarLabelStyle: { fontSize: 11, fontFamily: F.reg },
      }}
    >
      <Tab.Screen name="Home" options={{ tabBarIcon: ({ color }) => <HomeIcon color={color} /> }}>
        {() => <Soon name="Home" />}
      </Tab.Screen>
      <Tab.Screen name="Explore" component={Discover} options={{ tabBarIcon: ({ color }) => <ExploreIcon color={color} /> }} />
      <Tab.Screen name="Library" component={Library} options={{ tabBarIcon: ({ color }) => <LibraryIcon color={color} /> }} />
      <Tab.Screen name="Create" options={{ tabBarIcon: ({ color }) => <CreateIcon color={color} /> }}>
        {() => <Soon name="Studio" />}
      </Tab.Screen>
      <Tab.Screen name="Profile" options={{ tabBarIcon: ({ color }) => <ProfileIcon color={color} /> }}>
        {() => <Soon name="Profile" />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export default function App() {
  const t = useTheme();
  const [loaded] = useFonts({
    Rubik_400Regular, Rubik_500Medium, Rubik_600SemiBold, Literata_400Regular, Literata_500Medium,
  });
  if (!loaded) return <View style={{ flex: 1, backgroundColor: t.bg }} />;
  return (
    <NavigationContainer>
      <StatusBar style={t.mode === 'dark' ? 'light' : 'dark'} />
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Tabs" component={Tabs} />
        <Stack.Screen name="Reader" component={Reader} />
        <Stack.Screen name="Details" component={Details} />
        <Stack.Screen name="Search" component={Search} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
