// Shown on a story that has no cover yet.
export const DEFAULT_STORY_ART = require('../../assets/brand/story-default.jpg');

import { Image } from 'react-native';
export const DEFAULT_STORY_URI: string = Image.resolveAssetSource(DEFAULT_STORY_ART).uri;
