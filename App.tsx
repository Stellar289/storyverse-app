import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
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
import Home from './src/screens/Home';
import Profile from './src/screens/Profile';
import Settings from './src/screens/Settings';
import ConnectionTest from './src/screens/ConnectionTest';
import Saved from './src/screens/Saved';
import AiSetup from './src/screens/AiSetup';
import About from './src/screens/About';
import Plan from './src/screens/Plan';
import IdeaToStory from './src/screens/IdeaToStory';
import Assistant from './src/screens/Assistant';
import ProjSearch from './src/screens/ProjSearch';
import Comic from './src/screens/Comic';
import Onboarding from './src/screens/Onboarding';
import { loadApp, saveApp } from './src/lib/settings';
import Studio from './src/screens/Studio';
import ProjectScreen from './src/screens/Project';
import Editor from './src/screens/Editor';
import Characters from './src/screens/Characters';
import World from './src/screens/World';
import ProjNotes from './src/screens/ProjNotes';
import { RootParams } from './src/navTypes';
import { CreateIcon, ExploreIcon, HomeIcon, LibraryIcon, ProfileIcon } from './src/components/Icons';
import { F, useTheme } from './src/theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator<RootParams>();

function Tabs() {
  const t = useTheme();
  const dark = t.mode === 'dark';
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: dark ? '#101015' : '#FFFFFF', borderTopColor: t.border, height: 68, paddingTop: 8, paddingBottom: 8 },
        tabBarActiveTintColor: dark ? t.accent : '#1F6FEB',
        tabBarInactiveTintColor: t.muted,
        tabBarLabelStyle: { fontSize: 11, fontFamily: F.reg },
      }}
    >
      <Tab.Screen name="Home" component={Home} options={{ tabBarIcon: ({ color }) => <HomeIcon color={color} /> }} />
      <Tab.Screen name="Explore" component={Discover} options={{ tabBarIcon: ({ color }) => <ExploreIcon color={color} /> }} />
      <Tab.Screen name="Library" component={Library} options={{ tabBarIcon: ({ color }) => <LibraryIcon color={color} /> }} />
      <Tab.Screen name="Create" component={Studio} options={{ tabBarIcon: ({ color }) => <CreateIcon color={color} /> }} />
      <Tab.Screen name="Profile" component={Profile} options={{ tabBarIcon: ({ color }) => <ProfileIcon color={color} /> }} />
    </Tab.Navigator>
  );
}

export default function App() {
  const t = useTheme();
  const [loaded] = useFonts({
    Rubik_400Regular, Rubik_500Medium, Rubik_600SemiBold, Literata_400Regular, Literata_500Medium,
  });
  const [onboarded, setOnboarded] = useState<boolean | null>(null);
  useEffect(() => { loadApp().then((a) => setOnboarded(a.onboarded)); }, []);
  if (!loaded || onboarded === null) return <View style={{ flex: 1, backgroundColor: t.bg }} />;
  if (!onboarded) {
    return (
      <>
        <StatusBar style={t.mode === 'dark' ? 'light' : 'dark'} />
        <Onboarding onDone={async (genres) => { await saveApp({ onboarded: true, genres }); setOnboarded(true); }} />
      </>
    );
  }
  return (
    <NavigationContainer>
      <StatusBar style={t.mode === 'dark' ? 'light' : 'dark'} />
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Tabs" component={Tabs} />
        <Stack.Screen name="Reader" component={Reader} />
        <Stack.Screen name="Details" component={Details} />
        <Stack.Screen name="Search" component={Search} />
        <Stack.Screen name="Project" component={ProjectScreen} />
        <Stack.Screen name="Editor" component={Editor} />
        <Stack.Screen name="Characters" component={Characters} />
        <Stack.Screen name="World" component={World} />
        <Stack.Screen name="ProjNotes" component={ProjNotes} />
        <Stack.Screen name="Settings" component={Settings} />
        <Stack.Screen name="ConnectionTest" component={ConnectionTest} />
        <Stack.Screen name="Saved" component={Saved as any} />
        <Stack.Screen name="AiSetup" component={AiSetup} />
        <Stack.Screen name="About" component={About} />
        <Stack.Screen name="Comic" component={Comic} />
        <Stack.Screen name="Plan" component={Plan} />
        <Stack.Screen name="IdeaToStory" component={IdeaToStory} />
        <Stack.Screen name="Assistant" component={Assistant} />
        <Stack.Screen name="ProjSearch" component={ProjSearch} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
