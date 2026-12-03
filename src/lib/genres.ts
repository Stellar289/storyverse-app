import { ImageSourcePropType } from 'react-native';
import { ART } from './art.generated';

export type Genre = { name: string; topic: string; color: string; image?: ImageSourcePropType };

const slug = (n: string) => `genre-${n.toLowerCase().replace(/[^a-z]+/g, '-')}`;
const base: Genre[] = [
  { name: 'Fantasy', topic: 'fantasy', color: '#2E5AA8' },
  { name: 'Romance', topic: 'romance', color: '#8A2F4B' },
  { name: 'Sci-Fi', topic: 'science fiction', color: '#1F6F6B' },
  { name: 'Mystery', topic: 'mystery', color: '#6B3A82' },
  { name: 'Adventure', topic: 'adventure', color: '#B4452F' },
  { name: 'Humor', topic: 'humor', color: '#3A7D44' },
  { name: 'Horror', topic: 'horror', color: '#4A3A6B' },
  { name: 'Historical', topic: 'historical fiction', color: '#A8742E' },
  { name: 'Drama', topic: 'drama', color: '#7A3B3B' },
  { name: 'Poetry', topic: 'poetry', color: '#3B6B7A' },
];

// Banner pictures come from the "Generate artwork" workflow. Genres without a picture stay colored tiles.
export const GENRES: Genre[] = base.map((g) => ({ ...g, image: ART[slug(g.name)] }));
export const IMAGE_GENRES = GENRES;
export const PLAIN_GENRES: Genre[] = [];
