import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../components/Icons';
import { Grad } from '../components/Grad';
import {
  Profile, Server, getServer, getSession, initBackend, isConfigured, myProfile, onAuthChange, passwordProblem, resetPassword, saveServer,
  signIn, signOut, signUp, updateProfile, validEmail, validUsername,
} from '../lib/backend';
import { backupAll, restoreAll } from '../lib/publish';
import { loadApp, saveApp } from '../lib/settings';
import { RootParams } from '../navTypes';
import { F, useTheme } from '../theme';

type Props = NativeStackScreenProps<RootParams, 'Account'>;

export default function Account({ navigation }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [, bump] = useState(0);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [user, setUser] = useState('');
  const [busy, setBusy] = useState('');
  const [prof, setProf] = useState<Profile | null>(null);
  const [bio, setBio] = useState('');
  const [name, setName] = useState('');
  const [srv, setSrv] = useState<Server>({ url: '', anonKey: '' });
  const [lock, setLock] = useState(false);
  const [msg, setMsg] = useState('');

  const refresh = useCallback(async () => {
    try { const p = await myProfile(); setProf(p); setBio(p?.bio ?? ''); setName(p?.username ?? ''); } catch { /* offline */ }
  }, []);

  useEffect(() => {
    (async () => {
      await initBackend();
      setSrv(getServer() ?? { url: '', anonKey: '' });
      setLock((await loadApp()).lock);
      setReady(true);
      if (getSession()) refresh();
    })();
    return onAuthChange(() => { bump((n) => n + 1); if (getSession()) refresh(); else setProf(null); });
  }, [refresh]);

  const run = async (label: string, fn: () => Promise<void>) => {
    setBusy(label); setMsg('');
    try { await fn(); } catch (e: any) { Alert.alert('Something went wrong', e?.message ?? 'Try again.'); }
    setBusy('');
  };

  const submit = () => run('auth', async () => {
    if (!validEmail(email)) throw new Error('Enter a valid email address.');
    if (mode === 'up') {
      if (!validUsername(user)) throw new Error('Pick a username of 3 to 24 letters, numbers or underscores.');
      const bad = passwordProblem(pw); if (bad) throw new Error(bad);
      const r = await signUp(email, pw, user);
      if (r === 'confirm') { setMsg('Almost there. Check your email and tap the confirmation link, then sign in.'); setMode('in'); }
    } else {
      await signIn(email, pw);
    }
    setPw('');
  });

  const toggleLock = async (on: boolean) => {
    if (on) {
      const has = await LocalAuthentication.hasHardwareAsync(); const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!has || !enrolled) { Alert.alert('Set up a screen lock first', 'Add a fingerprint, face unlock or a passcode in your phone settings, then turn this on.'); return; }
      const r = await LocalAuthentication.authenticateAsync({ promptMessage: 'Confirm to turn on app lock' });
      if (!r.success) return;
    }
    setLock(on); await saveApp({ lock: on });
  };

  const input = (v: string, set: (x: string) => void, ph: string, extra: object = {}) => (
    <TextInput value={v} onChangeText={set} placeholder={ph} placeholderTextColor={t.muted} autoCapitalize="none" autoCorrect={false}
      style={{ height: 52, borderRadius: 18, backgroundColor: t.card2, color: t.text, paddingHorizontal: 18, fontFamily: F.reg, fontSize: 15, marginTop: 10 }} {...extra} />
  );
  const card = { marginHorizontal: 20, marginTop: 16, padding: 18, borderRadius: 26, backgroundColor: t.card, borderWidth: 1, borderColor: t.border } as const;
  const big = (label: string, go: () => void, on = true, primary = true) => (
    <Pressable onPress={go} disabled={!on || !!busy} style={{ height: 52, borderRadius: 26, marginTop: 14, overflow: 'hidden', opacity: on ? 1 : 0.5, backgroundColor: primary ? undefined : t.card2 }}>
      {primary ? (
        <Grad diagonal={false} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          {busy === 'auth' ? <ActivityIndicator color={t.accentText} /> : <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>{label}</Text>}
        </Grad>
      ) : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: t.text, fontSize: 14, fontFamily: F.med }}>{label}</Text></View>}
    </Pressable>
  );

  const s = getSession();

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: 60 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 }}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
          <Text style={{ color: t.text, fontSize: 26, fontFamily: F.semi }}>Account</Text>
        </View>

        {!ready ? <ActivityIndicator color={t.accent} style={{ marginTop: 40 }} /> : null}

        {ready && !isConfigured() && (
          <View style={card}>
            <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi }}>Connect the Sxiri server</Text>
            <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19, fontFamily: F.reg, marginTop: 6 }}>
              Accounts, sync, publishing and communities run on a free Supabase project. Create one, run the file supabase/schema.sql in its SQL editor, then paste the project URL and the anon public key from Project Settings, API.
            </Text>
            {input(srv.url, (x) => setSrv({ ...srv, url: x }), 'https://yourproject.supabase.co', { keyboardType: 'url' })}
            {input(srv.anonKey, (x) => setSrv({ ...srv, anonKey: x }), 'anon public key')}
            {big('Save and connect', () => run('srv', async () => { await saveServer(srv); }), srv.url.length > 10 && srv.anonKey.length > 20)}
          </View>
        )}

        {ready && isConfigured() && !s && (
          <View style={card}>
            <View style={{ flexDirection: 'row', backgroundColor: t.card2, borderRadius: 22, padding: 4 }}>
              {(['in', 'up'] as const).map((m) => (
                <Pressable key={m} onPress={() => { setMode(m); setMsg(''); }} style={{ flex: 1, height: 40, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: mode === m ? t.accent : 'transparent' }}>
                  <Text style={{ color: mode === m ? t.accentText : t.muted, fontSize: 14, fontFamily: F.semi }}>{m === 'in' ? 'Sign in' : 'Create account'}</Text>
                </Pressable>
              ))}
            </View>
            {mode === 'up' && input(user, setUser, 'Username (shown on your stories)')}
            {input(email, setEmail, 'Email', { keyboardType: 'email-address', autoComplete: 'email' })}
            {input(pw, setPw, mode === 'up' ? 'Password (8+ characters, letters and numbers)' : 'Password', { secureTextEntry: true, autoComplete: mode === 'up' ? 'new-password' : 'password' })}
            {msg ? <Text style={{ color: t.link, fontSize: 13, fontFamily: F.reg, marginTop: 12 }}>{msg}</Text> : null}
            {big(mode === 'in' ? 'Sign in' : 'Create my account', submit)}
            {mode === 'in' && (
              <Pressable onPress={() => run('reset', async () => { if (!validEmail(email)) throw new Error('Type your email above first.'); await resetPassword(email); setMsg('If that email has an account, a reset link is on its way.'); })}>
                <Text style={{ color: t.link, fontSize: 13, fontFamily: F.med, textAlign: 'center', marginTop: 14 }}>Forgot your password?</Text>
              </Pressable>
            )}
            <Text style={{ color: t.muted, fontSize: 11.5, lineHeight: 17, fontFamily: F.reg, marginTop: 14 }}>
              Your password is sent over an encrypted connection and never stored on this phone. Your sign-in is kept in the phone's secure storage.
            </Text>
          </View>
        )}

        {ready && s && (
          <>
            <View style={card}>
              <Text style={{ color: t.muted, fontSize: 11, letterSpacing: 1.2, fontFamily: F.semi }}>SIGNED IN</Text>
              <Text style={{ color: t.text, fontSize: 20, fontFamily: F.semi, marginTop: 6 }}>@{prof?.username ?? '...'}</Text>
              <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg }}>{s.email}</Text>
              {input(name, setName, 'Username')}
              {input(bio, setBio, 'A short bio (optional)', { multiline: true, autoCapitalize: 'sentences', maxLength: 300 })}
              {big('Save profile', () => run('prof', async () => { await updateProfile({ username: name.trim(), bio: bio.trim() }); await refresh(); setMsg('Saved.'); }), true, false)}
              {msg ? <Text style={{ color: t.link, fontSize: 13, fontFamily: F.reg, marginTop: 10, textAlign: 'center' }}>{msg}</Text> : null}
            </View>

            <View style={card}>
              <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi }}>Sync your stories</Text>
              <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19, fontFamily: F.reg, marginTop: 6 }}>Back up every Studio story to your private space, or bring them to a new phone. Only you can read your backups.</Text>
              {big(busy === 'up' ? 'Backing up...' : 'Back up my stories now', () => run('up', async () => { const n = await backupAll(); Alert.alert('Backed up', `${n} stor${n === 1 ? 'y' : 'ies'} saved to your account.`); }), true, false)}
              {big(busy === 'down' ? 'Restoring...' : 'Restore stories from my account', () => run('down', async () => { const n = await restoreAll(); Alert.alert('Restored', n ? `${n} stor${n === 1 ? 'y' : 'ies'} brought to this phone.` : 'This phone already has everything.'); }), true, false)}
            </View>

            <View style={card}>
              <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi }}>Your published stories</Text>
              <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, marginTop: 6 }}>Publish from any story in the Studio: open it, then choose Story details.</Text>
              {big('See community stories', () => navigation.navigate('Stories'), true, false)}
            </View>
          </>
        )}

        <View style={card}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi }}>App lock</Text>
              <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19, fontFamily: F.reg, marginTop: 4 }}>Ask for your fingerprint, face or phone passcode when Sxiri opens, so your stories stay private.</Text>
            </View>
            <Switch value={lock} onValueChange={toggleLock} trackColor={{ true: t.accent, false: t.border }} />
          </View>
        </View>

        {s && (
          <Pressable onPress={() => Alert.alert('Sign out?', 'Your stories stay on this phone.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Sign out', style: 'destructive', onPress: () => run('out', signOut) }])}
            style={{ marginHorizontal: 20, marginTop: 16, height: 52, borderRadius: 26, borderWidth: 1.5, borderColor: t.border, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: t.text, fontSize: 14, fontFamily: F.med }}>Sign out</Text>
          </Pressable>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
