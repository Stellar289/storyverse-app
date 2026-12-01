import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

type P = { color: string; size?: number };

const wrap = (color: string, size: number, children: React.ReactNode) => (
  <Svg width={size} height={size} viewBox="0 0 22 22" fill="none" stroke={color}
    strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </Svg>
);

export const HomeIcon = ({ color, size = 24 }: P) => wrap(color, size, <Path d="M2 11l9-8 9 8v9H2z" />);
export const ExploreIcon = ({ color, size = 24 }: P) =>
  wrap(color, size, <><Circle cx={11} cy={11} r={9} /><Path d="M14.5 7.5l-2 5-5 2 2-5z" /></>);
export const LibraryIcon = ({ color, size = 24 }: P) => wrap(color, size, <Path d="M3 3h6v16H3zM12 3h6v16h-6z" />);
export const CreateIcon = ({ color, size = 24 }: P) => wrap(color, size, <Path d="M4 19l1-4L15 5l3 3L8 18zM13 7l3 3" />);
export const ProfileIcon = ({ color, size = 24 }: P) =>
  wrap(color, size, <><Circle cx={11} cy={7} r={4} /><Path d="M3 20c0-6 16-6 16 0" /></>);

export const BackIcon = ({ color, size = 24 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
    strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M15 5l-7 7 7 7" />
  </Svg>
);

export const BookmarkIcon = ({ color, size = 22, filled }: P & { filled?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? color : 'none'} stroke={color}
    strokeWidth={1.8} strokeLinejoin="round">
    <Path d="M6 3h12v18l-6-5-6 5z" />
  </Svg>
);

export const SearchIcon = ({ color, size = 22 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
    strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx={11} cy={11} r={7} />
    <Path d="M20 20l-4-4" />
  </Svg>
);

export const DownloadIcon = ({ color, size = 22 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
    strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
  </Svg>
);

export const CheckIcon = ({ color, size = 22 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
    strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M5 12l5 5 9-10" />
  </Svg>
);

export const SlidersIcon = ({ color, size = 22 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
    strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <Circle cx={15} cy={7} r={2} />
    <Circle cx={9} cy={17} r={2} />
  </Svg>
);

export const InfoIcon = ({ color, size = 22 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
    strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx={12} cy={12} r={9} />
    <Path d="M12 11v5M12 8h.01" />
  </Svg>
);
