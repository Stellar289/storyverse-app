import { GBook } from './lib/gutenberg';

export type RootParams = {
  Tabs: undefined;
  Reader: { id: string };
  Details: { book: GBook };
  Search: { topic?: string; title?: string } | undefined;
};
