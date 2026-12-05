import { GBook } from './lib/gutenberg';

export type RootParams = {
  Tabs: undefined;
  Reader: { id: string };
  BookInfo: { id: string };
  Details: { book: GBook };
  Search: { topic?: string; title?: string; query?: string } | undefined;
  Project: { pid: string; analyze?: boolean };
  Editor: { pid: string; cid: string };
  Characters: { pid: string };
  World: { pid: string };
  ProjNotes: { pid: string };
  Settings: undefined;
  ConnectionTest: undefined;
  Plan: { pid: string; kind: 'overview' | 'plot' | 'timeline' | 'research' | 'saved' };
  IdeaToStory: undefined;
  Assistant: { pid: string };
  ProjSearch: { pid: string };
  Comic: { id: string };
  Comics: undefined;
  Saved: { tab?: 'Words' | 'Quotes' | 'Notes' | 'Favorites' } | undefined;
  AiSetup: undefined;
  About: undefined;
  Reminders: undefined;
  News: undefined;
};
