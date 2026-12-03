import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

type P = { color: string; size?: number };
type PA = P & { active?: boolean };

// Solid, rounded glyphs on a 24 grid. A thin same-color stroke softens every corner.
const sol = (color: string, size: number, children: React.ReactNode) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color} stroke={color} strokeWidth={0.9} strokeLinejoin="round" strokeLinecap="round">
    {children}
  </Svg>
);
const bold = (color: string, size: number, children: React.ReactNode, w = 2.8) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </Svg>
);

export const HomeIcon = ({ color, size = 24 }: PA) =>
  sol(color, size, <Path d="M12 3.2l8.6 7.3a1 1 0 0 1 .4.8V19a2 2 0 0 1-2 2h-3.5v-5.5a1.5 1.5 0 0 0-1.5-1.5h-4a1.5 1.5 0 0 0-1.5 1.5V21H5a2 2 0 0 1-2-2v-7.7a1 1 0 0 1 .4-.8z" />);
export const ExploreIcon = ({ color, size = 24 }: PA) =>
  sol(color, size, <Path fillRule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19zm3.7 5.8-1.9 5.5-5.5 1.9 1.9-5.5z" />);
export const LibraryIcon = ({ color, size = 24 }: PA) =>
  sol(color, size, <>
    <Rect x={3} y={4} width={4.4} height={16.5} rx={1.4} />
    <Rect x={8.8} y={4} width={4.4} height={16.5} rx={1.4} />
    <Rect x={14.6} y={5} width={4.4} height={15.5} rx={1.4} transform="rotate(-14 16.8 12.7)" />
  </>);
export const CreateIcon = ({ color, size = 24 }: PA) =>
  sol(color, size, <>
    <Path d="M3.6 20.4l.9-4.2 11-11 3.3 3.3-11 11z" />
    <Path d="M17.2 4.2l1.1-1.1a1.7 1.7 0 0 1 2.4 0l.2.2a1.7 1.7 0 0 1 0 2.4l-1.1 1.1z" />
    <Rect x={12.5} y={19} width={8.5} height={2.4} rx={1.2} />
  </>);
export const ProfileIcon = ({ color, size = 24 }: PA) =>
  sol(color, size, <>
    <Circle cx={12} cy={7.6} r={4.3} />
    <Path d="M3.8 20.2c0-3.9 3.7-6.2 8.2-6.2s8.2 2.3 8.2 6.2a1.3 1.3 0 0 1-1.3 1.3H5.1a1.3 1.3 0 0 1-1.3-1.3z" />
  </>);
export const ComicsIcon = ({ color, size = 24 }: PA) =>
  sol(color, size, <Path fillRule="evenodd" d="M5.5 3.5h13A2.5 2.5 0 0 1 21 6v8.5a2.5 2.5 0 0 1-2.5 2.5H12l-4.6 3.7a.8.8 0 0 1-1.3-.6V17H5.5A2.5 2.5 0 0 1 3 14.5V6a2.5 2.5 0 0 1 2.5-2.5zM7.5 8h9v1.8h-9zm0 3.6h5.5v1.8H7.5z" />);
export const MarkerIcon = ({ color, size = 24 }: PA) =>
  sol(color, size, <Path d="M7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4.2L6 21V4.5A1.5 1.5 0 0 1 7.5 3z" />);
export const FilterIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <Path d="M3.5 4.5a1 1 0 0 1 1-1h15a1 1 0 0 1 .8 1.6L14 12.6V19a1 1 0 0 1-.55.9l-3 1.5A1 1 0 0 1 9 20.5v-7.9L3.7 5.1a1 1 0 0 1-.2-.6z" />);
export const SortIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <>
    <Path d="M8 3.5l4.2 5.2H9.5V20h-3V8.7H3.8z" />
    <Path d="M16 20.5l-4.2-5.2h2.7V4h3v11.3h2.7z" />
  </>);
export const CameraIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <Path fillRule="evenodd" d="M9 4h6l1.4 2H19a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 19 20H5a2.5 2.5 0 0 1-2.5-2.5v-9A2.5 2.5 0 0 1 5 6h2.6zm3 5.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6z" />);
export const PaletteIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <Path fillRule="evenodd" d="M12 2.8a9.2 9.2 0 1 0 0 18.4c1.3 0 2.1-1.1 1.8-2.2-.3-1.1.3-2.1 1.5-2.1h2.2a3.7 3.7 0 0 0 3.7-3.7C21.2 8 17 2.8 12 2.8zM7.6 10.1a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zm2.9-4.2a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zm4.8 1a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z" />);
export const HeadphonesIcon = ({ color, size = 24 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color} stroke={color} strokeWidth={0.9} strokeLinejoin="round">
    <Path d="M4 14.5v-2.5a8 8 0 0 1 16 0v2.5" fill="none" strokeWidth={2.4} strokeLinecap="round" />
    <Rect x={2.8} y={13} width={5} height={8} rx={2} />
    <Rect x={16.2} y={13} width={5} height={8} rx={2} />
  </Svg>
);
export const PlusIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <>
    <Rect x={10.4} y={4} width={3.2} height={16} rx={1.6} />
    <Rect x={4} y={10.4} width={16} height={3.2} rx={1.6} />
  </>);
export const FlameIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <Path d="M12.5 2.5c.4 3.2-1.4 4.8-3.2 6.7C7.6 11 6.5 12.6 6.5 14.7a5.5 5.5 0 0 0 11 0c0-2.1-1-3.6-2-4.7-.4 1.1-.9 1.8-1.8 2.2.6-3.5-.2-6.8-1.2-9.7z" />);

export const BackIcon = ({ color, size = 24 }: P) => bold(color, size, <Path d="M14.5 5l-7 7 7 7" />);
export const BookmarkIcon = ({ color, size = 22, filled }: P & { filled?: boolean }) =>
  filled ? MarkerIcon({ color, size }) : (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinejoin="round">
      <Path d="M7.5 3.8h9a1 1 0 0 1 1 1V19l-5.5-3.9L6.5 19V4.8a1 1 0 0 1 1-1z" />
    </Svg>
  );
export const SearchIcon = ({ color, size = 22 }: P) =>
  bold(color, size, <><Circle cx={10.5} cy={10.5} r={6.2} /><Path d="M15.4 15.4L20 20" /></>);
export const DownloadIcon = ({ color, size = 22 }: P) =>
  sol(color, size, <>
    <Path d="M10.5 3h3v8l2.4-2.4 2.1 2.1-6 6.2-6-6.2 2.1-2.1 2.4 2.4z" />
    <Rect x={4} y={18.2} width={16} height={2.8} rx={1.4} />
  </>);
export const CheckIcon = ({ color, size = 22 }: P) =>
  sol(color, size, <Path fillRule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19zm4.6 7.2-5.2 5.6a1 1 0 0 1-1.4.1l-2.6-2.3 1.3-1.5 1.8 1.6L15 8.3z" />);
export const SlidersIcon = ({ color, size = 22 }: P) =>
  sol(color, size, <>
    <Rect x={3} y={5.2} width={5} height={2.6} rx={1.3} /><Circle cx={11.5} cy={6.5} r={3.1} /><Rect x={15} y={5.2} width={6} height={2.6} rx={1.3} />
    <Rect x={3} y={10.7} width={9} height={2.6} rx={1.3} /><Circle cx={15.5} cy={12} r={3.1} /><Rect x={19} y={10.7} width={2} height={2.6} rx={1.3} />
    <Rect x={3} y={16.2} width={3} height={2.6} rx={1.3} /><Circle cx={9.5} cy={17.5} r={3.1} /><Rect x={13} y={16.2} width={8} height={2.6} rx={1.3} />
  </>);
export const InfoIcon = ({ color, size = 22 }: P) =>
  sol(color, size, <Path fillRule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19zM12 6.8a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8zm-1.2 4.4h2.4v6.2h-2.4z" />);

export const SparkleIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <>
    <Path d="M10.5 3l2 5.3 5.3 2-5.3 2-2 5.3-2-5.3-5.3-2 5.3-2z" />
    <Path d="M18.5 14l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z" />
  </>);
export const DictIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <Path fillRule="evenodd" d="M6.5 3h11A2 2 0 0 1 19.5 5v14a2 2 0 0 1-2 2h-11A2.5 2.5 0 0 1 4 18.5v-13A2.5 2.5 0 0 1 6.5 3zM9 7.5h6v2H9zm0 3.8h6v2H9zm0 3.8h3.5v2H9z" />);
export const CopyIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <>
    <Rect x={9} y={9} width={12} height={12} rx={2.8} />
    <Path d="M5.8 3h7.4A2.8 2.8 0 0 1 16 5.8V6.5H9A4 4 0 0 0 5 10.5V16h-.2A2.8 2.8 0 0 1 2 13.2V6.8A3.8 3.8 0 0 1 5.8 3z" />
  </>);
export const QuoteIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <>
    <Path d="M3.5 11.5c0-3.7 2-6 5.2-6.8l.8 1.9C8.1 7 7.3 8 7.1 9.2H9.5V16h-6z" />
    <Path d="M13.5 11.5c0-3.7 2-6 5.2-6.8l.8 1.9c-1.4.4-2.2 1.4-2.4 2.6h2.4V16h-6z" />
  </>);
export const CloseIcon = ({ color, size = 24 }: P) => bold(color, size, <Path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />, 3);
