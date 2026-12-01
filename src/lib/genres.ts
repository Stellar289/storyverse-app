import { ImageSourcePropType } from 'react-native';

export type Genre = { name: string; topic: string; color: string; image?: ImageSourcePropType };

export const GENRES: Genre[] = [
  { name: 'Fantasy', topic: 'fantasy', color: '#2E5AA8', image: require('../../assets/genres/fantasy.jpg') },
  { name: 'Romance', topic: 'romance', color: '#8A2F4B', image: require('../../assets/genres/romance.jpg') },
  { name: 'Sci-Fi', topic: 'science fiction', color: '#1F6F6B', image: require('../../assets/genres/scifi.jpg') },
  { name: 'Mystery', topic: 'mystery', color: '#6B3A82', image: require('../../assets/genres/mystery.jpg') },
  { name: 'Adventure', topic: 'adventure', color: '#B4452F', image: require('../../assets/genres/adventure.jpg') },
  { name: 'Humor', topic: 'humor', color: '#3A7D44', image: require('../../assets/genres/humor.jpg') },
  { name: 'Horror', topic: 'horror', color: '#4A3A6B' },
  { name: 'Historical', topic: 'historical fiction', color: '#A8742E' },
  { name: 'Drama', topic: 'drama', color: '#7A3B3B' },
  { name: 'Poetry', topic: 'poetry', color: '#3B6B7A' },
];

export const IMAGE_GENRES = GENRES.filter((g) => g.image);
export const PLAIN_GENRES = GENRES.filter((g) => !g.image);
