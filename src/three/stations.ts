import {
  Activity,
  Atom,
  AudioWaveform,
  BookOpen,
  ChartNoAxesColumn,
  Feather,
  House,
  Orbit,
  type LucideIcon,
} from 'lucide-react';
import { PROFILE, type CategoryId } from '../data/siteData';

export type StationId = 'hero' | 'lab' | 'links' | 'slip' | 'rhythm' | 'heatmap' | 'archive' | 'activity';
export type TravelPref = 'auto' | 'stairs' | 'swing' | 'portal';
export interface Trip {
  from: number;
  to: number;
  method: Exclude<TravelPref, 'auto'>;
  started: number;
  duration: number;
}

export interface Station {
  id: StationId;
  category: CategoryId;
  label: string;
  title: string;
  description: string;
  icon: LucideIcon;
  image: string;
  // Coordinates in each painting before the sky extension on the left.
  ratio: number;
  focus: [number, number];
  landing: [number, number];
  glints: [number, number][];
  tint: string;
}

export const STATIONS: Station[] = [
  {
    id: 'hero',
    label: '首頁',
    title: PROFILE.name,
    icon: House,
    category: 'all',
    description: PROFILE.bio,
    image: 'observatory',
    ratio: 1.485,
    tint: '#f9cc79',
    focus: [0.666, 0.354],
    landing: [0.667, 0.765],
    glints: [
      [0.683, 0.177],
      [0.705, 0.304],
      [0.804, 0.419],
      [0.388, 0.64],
      [0.473, 0.688],
      [0.884, 0.762],
      [0.534, 0.292],
    ],
  },
  {
    id: 'lab',
    label: '物理與 AI',
    title: '物理與 AI',
    icon: Atom,
    category: 'teaching',
    description: '從互動遊戲到實驗動畫，把物理現象做成可以親手探索的入口。',
    image: 'lab',
    ratio: 1.614,
    tint: '#64e6f7',
    focus: [0.703, 0.295],
    landing: [0.71, 0.735],
    glints: [
      [0.697, 0.29],
      [0.673, 0.153],
      [0.805, 0.217],
      [0.63, 0.41],
      [0.872, 0.73],
      [0.554, 0.732],
    ],
  },
  {
    id: 'links',
    label: '延伸入口',
    title: '延伸入口',
    icon: Orbit,
    category: 'teaching',
    description: '力學 · 波動 · 能量 · 互動答題',
    image: 'links',
    ratio: 1.644,
    tint: '#d5a0fe',
    focus: [0.681, 0.392],
    landing: [0.668, 0.745],
    glints: [
      [0.683, 0.4],
      [0.681, 0.15],
      [0.392, 0.583],
      [0.93, 0.706],
      [0.6, 0.218],
    ],
  },
  {
    id: 'slip',
    label: '今日物理箋',
    title: '今日物理箋',
    icon: Feather,
    category: 'notes',
    description: '一個公式，一個可以在課堂上看見的現象。',
    image: 'slip',
    ratio: 1.777,
    tint: '#89ebed',
    focus: [0.654, 0.344],
    landing: [0.638, 0.766],
    glints: [
      [0.681, 0.276],
      [0.5, 0.158],
      [0.682, 0.45],
      [0.322, 0.714],
      [0.911, 0.78],
    ],
  },
  {
    id: 'rhythm',
    label: '工作室節奏',
    title: '工作室節奏',
    icon: AudioWaveform,
    category: 'activity',
    description: '一週七拍，留一點空白',
    image: 'rhythm',
    ratio: 1.777,
    tint: '#ffb368',
    focus: [0.72, 0.318],
    landing: [0.722, 0.787],
    glints: [
      [0.721, 0.321],
      [0.714, 0.083],
      [0.528, 0.346],
      [0.23, 0.87],
      [0.88, 0.506],
    ],
  },
  {
    id: 'heatmap',
    label: '每日貢獻',
    title: '每日貢獻',
    icon: ChartNoAxesColumn,
    category: 'activity',
    description: '點選格子查看那天的工作與相關內容。',
    image: 'heatmap',
    ratio: 1.684,
    tint: '#73edc6',
    focus: [0.684, 0.346],
    landing: [0.743, 0.784],
    glints: [
      [0.686, 0.084],
      [0.634, 0.229],
      [0.766, 0.297],
      [0.753, 0.516],
      [0.485, 0.664],
    ],
  },
  {
    id: 'archive',
    label: '文章摘錄',
    title: '文章摘錄',
    icon: BookOpen,
    category: 'notes',
    description: '用關鍵字和標籤，找到想讀的那一篇。',
    image: 'archive',
    ratio: 1.777,
    tint: '#fff1ad',
    focus: [0.766, 0.287],
    landing: [0.745, 0.713],
    glints: [
      [0.762, 0.383],
      [0.918, 0.436],
      [0.538, 0.816],
      [0.667, 0.201],
      [0.985, 0.52],
    ],
  },
  {
    id: 'activity',
    label: '最近動態',
    title: '最近動態',
    icon: Activity,
    category: 'activity',
    description: '工作室留下的痕跡',
    image: 'activity',
    ratio: 1.777,
    tint: '#91b6ff',
    focus: [0.713, 0.278],
    landing: [0.746, 0.707],
    glints: [
      [0.807, 0.169],
      [0.679, 0.305],
      [0.832, 0.099],
      [0.652, 0.762],
      [0.846, 0.576],
    ],
  },
];

export const TRAVEL_LABELS: Record<TravelPref, string> = {
  auto: '自動',
  stairs: '走樓梯',
  swing: '盪鞦韆',
  portal: '傳送門',
};

export function makeTrip(from: number, to: number, travel: TravelPref): Trip {
  const distance = Math.abs(to - from);
  const method = travel === 'auto' ? (distance === 1 ? 'stairs' : distance < 5 ? 'swing' : 'portal') : travel;
  const duration =
    method === 'stairs' ? Math.min(6800, 1350 + 1280 * distance) : method === 'swing' ? 2300 : 1470;
  return { from, to, method, duration, started: performance.now() };
}

export const backdrop = (station: Station) => `/scenes/${station.image}.webp`;
