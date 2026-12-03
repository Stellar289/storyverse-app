import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

type P = { color: string; size?: number };

type PA = P & { active?: boolean };

const w24 = (color: string, size: number, children: React.ReactNode, sw = 1.7) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
    strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </Svg>
);

// Rounded icons: outline when idle, solid when active.
export const HomeIcon = ({ color, size = 24, active }: PA) =>
  w24(color, size, <>
    <Path d="M4 10.8L12 4l8 6.8V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.2a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5.2H5.5A1.5 1.5 0 0 1 4 19z" fill={active ? color : 'none'} />
  </>);
export const ExploreIcon = ({ color, size = 24, active }: PA) =>
  w24(color, size, <>
    <Circle cx={12} cy={12} r={8.5} fill={active ? color : 'none'} />
    <Path d="M15.4 8.6l-1.7 4.7-4.7 1.7 1.7-4.7z" stroke={active ? '#000' : color} strokeOpacity={active ? 0.55 : 1} fill={active ? '#000' : 'none'} fillOpacity={active ? 0.25 : 0} />
  </>);
export const LibraryIcon = ({ color, size = 24, active }: PA) =>
  w24(color, size, <>
    <Path d="M5 4.5h4.2a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1z" fill={active ? color : 'none'} />
    <Path d="M13 6.2l3.9-1.6a1 1 0 0 1 1.3.6l2.6 12.3a1 1 0 0 1-.7 1.2l-3.3.9a1 1 0 0 1-1.2-.7L13 6.2z" fill={active ? color : 'none'} />
  </>);
export const CreateIcon = ({ color, size = 24, active }: PA) =>
  w24(color, size, <>
    <Path d="M5 19l.9-3.6L16.4 4.9a1.8 1.8 0 0 1 2.6 0l.1.1a1.8 1.8 0 0 1 0 2.6L8.6 18.1z" fill={active ? color : 'none'} />
    <Path d="M14.6 6.7l2.7 2.7" />
    <Path d="M12.5 20H20" />
  </>);
export const ProfileIcon = ({ color, size = 24, active }: PA) =>
  w24(color, size, <>
    <Circle cx={12} cy={8} r={3.8} fill={active ? color : 'none'} />
    <Path d="M4.5 19.5c.6-3.4 3.6-5.2 7.5-5.2s6.9 1.8 7.5 5.2a.9.9 0 0 1-.9 1H5.4a.9.9 0 0 1-.9-1z" fill={active ? color : 'none'} />
  </>);
export const ComicsIcon = ({ color, size = 24, active }: PA) =>
  w24(color, size, <>
    <Path d="M4.5 5.5a1.5 1.5 0 0 1 1.5-1.5h12a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H11l-4 4v-4H6a1.5 1.5 0 0 1-1.5-1.5z" fill={active ? color : 'none'} />
    <Path d="M8.5 8.5h7M8.5 11.5h4" stroke={active ? '#000' : color} strokeOpacity={active ? 0.5 : 1} />
  </>);
export const MarkerIcon = ({ color, size = 24, active }: PA) =>
  w24(color, size, <Path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z" fill={active ? color : 'none'} />);
export const FilterIcon = ({ color, size = 24 }: P) => w24(color, size, <Path d="M4 6h16M7 12h10M10 18h4" />);
export const SortIcon = ({ color, size = 24 }: P) => w24(color, size, <Path d="M8 5v14M8 19l-3-3M8 19l3-3M16 19V5M16 5l-3 3M16 5l3 3" />);
export const CameraIcon = ({ color, size = 24 }: P) =>
  w24(color, size, <><Path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.3-2h5.4L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" /><Circle cx={12} cy={13} r={3.3} /></>);
export const PaletteIcon = ({ color, size = 24 }: P) =>
  w24(color, size, <><Path d="M12 4a8 8 0 1 0 0 16c1.1 0 1.8-.8 1.5-1.8-.3-1 .3-2 1.4-2H17a3 3 0 0 0 3-3c0-4-3.6-9.2-8-9.2z" /><Circle cx={8.5} cy={11} r={1} fill={color} /><Circle cx={12} cy={8} r={1} fill={color} /><Circle cx={15.5} cy={10} r={1} fill={color} /></>);
export const HeadphonesIcon = ({ color, size = 24 }: P) =>
  w24(color, size, <><Path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2" /><Path d="M4.5 14h2.2a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H6a1.5 1.5 0 0 1-1.5-1.5zM19.5 14h-2.2a1 1 0 0 0-1 1v3a1 1 0 0 0 1 1H18a1.5 1.5 0 0 0 1.5-1.5z" /></>);
export const PlusIcon = ({ color, size = 24 }: P) => w24(color, size, <Path d="M12 5v14M5 12h14" />, 2);
export const FlameIcon = ({ color, size = 24 }: P) =>
  w24(color, size, <Path d="M12 3c.5 3-1.5 4.5-3 6.2C7.6 10.8 7 12 7 13.5a5 5 0 0 0 10 0c0-2-1-3.3-2-4.4-.3 1 0 2-1 2.4C14.5 8 13 5 12 3z" />);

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

export const SparkleIcon = ({ color, size = 24 }: P) =>
  w24(color, size, <><Path d="M11 4l1.7 4.6L17.3 10l-4.6 1.7L11 16.3 9.3 11.7 4.7 10l4.6-1.4z" /><Path d="M18 15l.7 1.8 1.8.7-1.8.7L18 20l-.7-1.8-1.8-.7 1.8-.7z" /></>);
export const DictIcon = ({ color, size = 24 }: P) =>
  w24(color, size, <><Path d="M6 4.5h10.5A1.5 1.5 0 0 1 18 6v13.5H7.5A1.5 1.5 0 0 1 6 18z" /><Path d="M6 18a1.5 1.5 0 0 0 1.5 1.5M9.5 9l1.8 5M13.1 9l-1.8 5M10 12.2h2.6" /></>);
export const CopyIcon = ({ color, size = 24 }: P) =>
  w24(color, size, <><Path d="M9 9h8.5a1.5 1.5 0 0 1 1.5 1.5V19a1.5 1.5 0 0 1-1.5 1.5H9A1.5 1.5 0 0 1 7.5 19v-8.5A1.5 1.5 0 0 1 9 9z" /><Path d="M15 6.5V5.5A1.5 1.5 0 0 0 13.5 4H6A1.5 1.5 0 0 0 4.5 5.5V13A1.5 1.5 0 0 0 6 14.5h1.5" /></>);
export const QuoteIcon = ({ color, size = 24 }: P) =>
  w24(color, size, <><Path d="M5 17.5c0-4 1.2-7 4.5-9M5 17.5h4v-4H5zM14 17.5c0-4 1.2-7 4.5-9M14 17.5h4v-4h-4z" /></>);
export const CloseIcon = ({ color, size = 24 }: P) => w24(color, size, <Path d="M6 6l12 12M18 6L6 18" />, 2);
