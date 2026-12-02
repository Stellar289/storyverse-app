import { GBook } from './lib/gutenberg';

export type RootParams = {
  Tabs: undefined;
  Reader: { id: string };
  Details: { book: GBook };
  Search: { topic?: string; title?: string; query?: string } | undefined;
  Project: { pid: string };
  Editor: { pid: string; cid: string };
  Characters: { pid: string };
  World: { pid: string };
  ProjNotes: { pid: string };
  Settings: undefined;
  ConnectionTest: undefined;
  Saved: { tab?: 'Words' | 'Quotes' | 'Notes' | 'Favorites' } | undefined;
  AiSetup: undefined;
  About: undefined;
};
