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

// ---- Sxiri creative family: solid shapes with one cut-out accent each ----
export const NibIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <>
    <Path fillRule="evenodd" d="M12 2.4c1.2 3.1 4.2 5.5 5.2 8.3.5 1.6.2 3.3-.7 5.2L12 21.6 7.5 15.9c-.9-1.9-1.2-3.6-.7-5.2C7.8 7.9 10.8 5.5 12 2.4zm0 6.9a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8z" />
    <Rect x={9.3} y={21} width={5.4} height={1.8} rx={0.9} />
  </>);
export const BulbIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <>
    <Path d="M12 2.5a6.8 6.8 0 0 0-3.9 12.4c.6.5 1 1.2 1 2V18h5.8v-1.1c0-.8.4-1.5 1-2A6.8 6.8 0 0 0 12 2.5z" />
    <Rect x={9.2} y={19.2} width={5.6} height={2.3} rx={1.15} />
  </>);
export const PeopleIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <>
    <Circle cx={9} cy={7.6} r={3.6} />
    <Path d="M2.6 19.6c0-3.4 2.9-5.6 6.4-5.6s6.4 2.2 6.4 5.6a1.2 1.2 0 0 1-1.2 1.2H3.8a1.2 1.2 0 0 1-1.2-1.2z" />
    <Circle cx={17} cy={8.6} r={2.9} opacity={0.75} />
    <Path d="M16.4 14.2c3 .1 5.1 1.9 5.1 4.8a1.1 1.1 0 0 1-1.1 1.1h-3.2c.2-.5.3-1 .3-1.5 0-1.7-.5-3.2-1.1-4.4z" opacity={0.75} />
  </>);
export const GlobeIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <>
    <Path fillRule="evenodd" d="M12 2.4a9.6 9.6 0 1 0 0 19.2 9.6 9.6 0 0 0 0-19.2zM4.9 12.2l3.3-1.5 1.3 2.7-2 3.1a7.6 7.6 0 0 1-2.6-4.3zm8.6-6.8 1.4 2.2-2.8 1.1-2.4-1.5.6-1.7a7.6 7.6 0 0 1 3.2-.1zm3.1 11-2.4-2.6 1.1-2.9 3.4.9a7.6 7.6 0 0 1-2.1 4.6z" />
  </>);
export const RouteIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <>
    <Circle cx={6} cy={18} r={3} />
    <Circle cx={18} cy={6} r={3} />
    <Path d="M6 15c0-3.5 2.6-3.7 5.4-3.9 2.2-.2 2.6-1.2 2.6-3.1h2.6c0 3.6-1.8 5.6-5 6-2.4.3-3.6.6-3.6 2.7z" />
  </>);
export const ChatSparkIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <>
    <Path d="M5.5 3h13A2.5 2.5 0 0 1 21 5.5v9a2.5 2.5 0 0 1-2.5 2.5H12l-4.6 3.8a.7.7 0 0 1-1.1-.5V17H5.5A2.5 2.5 0 0 1 3 14.5v-9A2.5 2.5 0 0 1 5.5 3z" />
    <Path d="M12 6.2l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" fill="#00000030" stroke="none" />
  </>);
export const BookOpenIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <>
    <Path d="M11 5.6C9.6 4.3 7.2 3.7 3.8 3.7a.9.9 0 0 0-.9.9v12.7a.9.9 0 0 0 .9.9c3.2 0 5.3.5 7.2 1.8z" />
    <Path d="M13 5.6c1.4-1.3 3.8-1.9 7.2-1.9a.9.9 0 0 1 .9.9v12.7a.9.9 0 0 1-.9.9c-3.2 0-5.3.5-7.2 1.8z" />
  </>);
export const NewsIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <>
    <Path fillRule="evenodd" d="M6 3.5h11A2 2 0 0 1 19 5.5v13a2 2 0 0 0 2-2V8.5a1 1 0 0 0-1-1V5.5A3.5 3.5 0 0 0 16.5 2H6A3 3 0 0 0 3 5v13a3 3 0 0 0 3 3h13.5A2.5 2.5 0 0 0 22 18.5v-9h-2v9a.5.5 0 0 1-.5.5H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1.5zM7 7h9v3H7zm0 5h9v1.8H7zm0 3h6v1.8H7z" />
  </>);
export const BellIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <>
    <Path d="M12 2.8a6 6 0 0 0-6 6v3.6c0 .9-.3 1.7-.9 2.4l-.9 1.1a1 1 0 0 0 .8 1.6h14a1 1 0 0 0 .8-1.6l-.9-1.1a3.7 3.7 0 0 1-.9-2.4V8.8a6 6 0 0 0-6-6z" />
    <Path d="M9.6 19.4h4.8a2.4 2.4 0 0 1-4.8 0z" />
  </>);
export const ImageIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <>
    <Path fillRule="evenodd" d="M5.5 3.5h13A2.5 2.5 0 0 1 21 6v12a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18V6a2.5 2.5 0 0 1 2.5-2.5zM8.6 6.6a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zM5 17.5l4.2-4.7 2.8 3 3-3.8 4 5.5z" />
  </>);
export const RotateIcon = ({ color, size = 24 }: P) =>
  bold(color, size, <>
    <Path d="M20 11a8 8 0 1 0-2.3 5.7" />
    <Path d="M20.5 4.5V11H14" />
  </>, 2.4);
export const StarIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <Path d="M12 2.8l2.7 5.8 6.3.8-4.6 4.3 1.2 6.3L12 17l-5.6 3 1.2-6.3L3 9.4l6.3-.8z" />);
export const TrashIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <>
    <Path d="M4.5 6.5h15v1.6H4.5z" />
    <Path d="M9 3.5h6l.8 2H8.2z" />
    <Path d="M6.2 9.4h11.6l-.8 9.8a2 2 0 0 1-2 1.8H9a2 2 0 0 1-2-1.8z" />
  </>);
export const ListIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <>
    <Rect x={3.5} y={4.5} width={17} height={3} rx={1.5} />
    <Rect x={3.5} y={10.5} width={17} height={3} rx={1.5} />
    <Rect x={3.5} y={16.5} width={11} height={3} rx={1.5} />
  </>);
export const ClockIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <Path fillRule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19zm-1 4.3h2v5l3.3 2-1 1.7-4.3-2.6z" />);
export const UndoIcon = ({ color, size = 24 }: P) =>
  bold(color, size, <><Path d="M9 7 4.5 11.5 9 16" /><Path d="M5 11.5h8.5a5 5 0 0 1 0 10H11" transform="translate(0 -3.5)" /></>, 2.4);
export const RedoIcon = ({ color, size = 24 }: P) =>
  bold(color, size, <><Path d="M15 7l4.5 4.5L15 16" /><Path d="M19 11.5h-8.5a5 5 0 0 0 0 10H13" transform="translate(0 -3.5)" /></>, 2.4);
export const SceneIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <>
    <Circle cx={5.5} cy={12} r={2.1} />
    <Circle cx={12} cy={12} r={2.1} />
    <Circle cx={18.5} cy={12} r={2.1} />
  </>);
export const SpeakerIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <>
    <Path d="M3.5 9.6a1 1 0 0 1 1-1h3L12.4 4.7a.9.9 0 0 1 1.5.7v13.2a.9.9 0 0 1-1.5.7L7.5 15.4h-3a1 1 0 0 1-1-1z" />
    <Path d="M16.6 8.6a5 5 0 0 1 0 6.8M18.8 6a8.6 8.6 0 0 1 0 12" fill="none" strokeWidth={1.9} />
  </>);
export const HeartIcon = ({ color, size = 24 }: P) =>
  sol(color, size, <Path d="M12 20.8C6.2 16.7 3 13.4 3 9.6 3 6.9 5 5 7.5 5c1.7 0 3.3.9 4.5 2.6C13.2 5.9 14.8 5 16.5 5 19 5 21 6.9 21 9.6c0 3.8-3.2 7.1-9 11.2z" />);

type IconC = (p: { color: string; size?: number }) => React.ReactElement;
// Named icons, so screens can pick a glyph by key instead of using emoji or text symbols.
export const ICON_BY_KEY: Record<string, IconC> = {
  overview: ListIcon, characters: PeopleIcon, world: GlobeIcon, plot: RouteIcon, timeline: ClockIcon,
  research: SearchIcon, notes: CreateIcon, saved: HeartIcon, assistant: ChatSparkIcon, search: SearchIcon,
  undo: UndoIcon, redo: RedoIcon, scene: SceneIcon, book: BookOpenIcon, quote: QuoteIcon, pen: NibIcon,
  flame: FlameIcon, image: ImageIcon, idea: BulbIcon, speaker: SpeakerIcon, heart: HeartIcon,
};
export const Glyph = ({ name, color, size = 22 }: { name: string; color: string; size?: number }) => {
  const C = ICON_BY_KEY[name] ?? SparkleIcon;
  return <C color={color} size={size} />;
};
