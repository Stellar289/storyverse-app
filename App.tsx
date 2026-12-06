import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { AppState, Pressable, Text, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import Logo from './src/components/Logo';
import { DarkTheme, DefaultTheme, NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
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
import Reminders from './src/screens/Reminders';
import News from './src/screens/News';
import BookInfo from './src/screens/BookInfo';
import QuickBubble from './src/components/QuickBubble';
import Account from './src/screens/Account';
import StoryDetails from './src/screens/StoryDetails';
import Stories from './src/screens/Stories';
import PublishedStory from './src/screens/PublishedStory';
import Communities from './src/screens/Communities';
import CommunityScreen from './src/screens/Community';
import Plan from './src/screens/Plan';
import IdeaToStory from './src/screens/IdeaToStory';
import Assistant from './src/screens/Assistant';
import ProjSearch from './src/screens/ProjSearch';
import Comic from './src/screens/Comic';
import Comics from './src/screens/Comics';
import Onboarding from './src/screens/Onboarding';
import { loadApp, saveApp } from './src/lib/settings';
import Studio from './src/screens/Studio';
import ProjectScreen from './src/screens/Project';
import Editor from './src/screens/Editor';
import Characters from './src/screens/Characters';
import World from './src/screens/World';
import ProjNotes from './src/screens/ProjNotes';
import { RootParams } from './src/navTypes';
import TabBar from './src/components/TabBar';
import { F, useTheme } from './src/theme';

const navRef = createNavigationContainerRef<any>();
// Screens with a picture that runs under the status bar. Everywhere else gets a solid strip so text never collides with the clock and icons.
const FULL_BLEED = new Set(['Profile', 'Reader', 'Comic']);

function StatusScrim({ route }: { route: string }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  if (FULL_BLEED.has(route) || insets.top <= 0) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, zIndex: 50 }}>
      <View style={{ height: insets.top, backgroundColor: t.bg }} />
      <LinearGradient colors={[t.bg, t.bg + '00']} style={{ height: 14 }} />
    </View>
  );
}

// Glass style: soft colored light drifting behind the frosted cards.
function AppLock() {
  const t = useTheme();
  const [locked, setLocked] = useState(false);
  const [on, setOn] = useState(false);
  const away = useRef(0);
  const trying = useRef(false);

  const unlock = useCallback(async () => {
    if (trying.current) return;
    trying.current = true;
    try {
      const r = await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock Sxiri', fallbackLabel: 'Use passcode' });
      if (r.success) setLocked(false);
    } catch { /* stay locked */ }
    trying.current = false;
  }, []);

  useEffect(() => {
    loadApp().then((a) => { setOn(a.lock); if (a.lock) { setLocked(true); unlock(); } });
    const sub = AppState.addEventListener('change', async (st) => {
      if (st === 'background' || st === 'inactive') { if (!away.current) away.current = Date.now(); return; }
      const a = await loadApp(); setOn(a.lock);
      if (a.lock && away.current && Date.now() - away.current > 15000) { setLocked(true); unlock(); }
      away.current = 0;
    });
    return () => sub.remove();
  }, [unlock]);

  if (!on || !locked) return null;
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 200, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', gap: 22 }}>
      <Logo size={96} />
      <Text style={{ color: t.text, fontSize: 18, fontFamily: F.semi }}>Sxiri is locked</Text>
      <Pressable onPress={unlock} style={{ height: 52, paddingHorizontal: 34, borderRadius: 26, backgroundColor: t.accent, justifyContent: 'center' }}>
        <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>Unlock</Text>
      </Pressable>
    </View>
  );
}

function Aurora({ route }: { route: string }) {
  const t = useTheme();
  if (t.style !== 'glass' || FULL_BLEED.has(route)) return null;
  const dk = t.mode === 'dark';
  const a = dk ? 0.34 : 0.3;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 40 }}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="g1" cx="12%" cy="8%" rx="70%" ry="45%" fx="12%" fy="8%">
            <Stop offset="0" stopColor={dk ? '#2F6BFF' : '#6EA2FF'} stopOpacity={a} />
            <Stop offset="1" stopColor={dk ? '#2F6BFF' : '#6EA2FF'} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="g2" cx="95%" cy="70%" rx="75%" ry="45%" fx="95%" fy="70%">
            <Stop offset="0" stopColor={dk ? '#16C8E8' : '#7FD8F5'} stopOpacity={a * 0.9} />
            <Stop offset="1" stopColor={dk ? '#16C8E8' : '#7FD8F5'} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#g1)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#g2)" />
      </Svg>
    </View>
  );
}

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator<RootParams>();

function Tabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={(p) => <TabBar {...p} />}>
      <Tab.Screen name="Home" component={Home} />
      <Tab.Screen name="Explore" component={Discover} />
      <Tab.Screen name="Library" component={Library} />
      <Tab.Screen name="Create" component={Studio} />
      <Tab.Screen name="Profile" component={Profile} />
    </Tab.Navigator>
  );
}

export default function App() {
  const t = useTheme();
  const [loaded] = useFonts({
    Rubik_400Regular, Rubik_500Medium, Rubik_600SemiBold, Literata_400Regular, Literata_500Medium,
  });
  const [onboarded, setOnboarded] = useState<boolean | null>(null);
  const [route, setRoute] = useState('Home');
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
    <SafeAreaProvider>
    <NavigationContainer ref={navRef} onStateChange={() => setRoute(navRef.getCurrentRoute()?.name ?? 'Home')} theme={{ ...(t.mode === 'dark' ? DarkTheme : DefaultTheme), colors: { ...(t.mode === 'dark' ? DarkTheme : DefaultTheme).colors, background: t.bg, card: t.bg, border: t.bg, primary: t.accent, text: t.text } }}>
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
        <Stack.Screen name="Reminders" component={Reminders} />
        <Stack.Screen name="News" component={News} />
        <Stack.Screen name="BookInfo" component={BookInfo} />
        <Stack.Screen name="Account" component={Account} />
        <Stack.Screen name="StoryDetails" component={StoryDetails} />
        <Stack.Screen name="Stories" component={Stories} />
        <Stack.Screen name="PublishedStory" component={PublishedStory} />
        <Stack.Screen name="Communities" component={Communities} />
        <Stack.Screen name="Community" component={CommunityScreen} />
        <Stack.Screen name="Comic" component={Comic} />
        <Stack.Screen name="Comics" component={Comics} />
        <Stack.Screen name="Plan" component={Plan} />
        <Stack.Screen name="IdeaToStory" component={IdeaToStory} />
        <Stack.Screen name="Assistant" component={Assistant} />
        <Stack.Screen name="ProjSearch" component={ProjSearch} />
      </Stack.Navigator>
      <Aurora route={route} />
      <AppLock />
      {['Home', 'Explore', 'Library', 'Create', 'Profile'].includes(route) ? <QuickBubble /> : null}
      <StatusScrim route={route} />
    </NavigationContainer>
    </SafeAreaProvider>
  );
}
