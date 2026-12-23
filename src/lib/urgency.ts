import type { GrievanceUrgency } from '@/lib/types';

export interface UrgencyResult {
  urgency: GrievanceUrgency;
  score: number;
  sla_days: number;
}

export const URGENCY_COLORS: Record<GrievanceUrgency, string> = {
  Critical: '#F43F5E',
  High: '#FB923C',
  Moderate: '#FBBF24',
  Low: '#10B981',
};

const CRITICAL_KEYWORDS = [
  'live wire', 'electrocution', 'sparking', 'fire', 'collapse', 'collapsed',
  'open manhole', 'sinkhole', 'sewage overflow', 'contaminated water',
  'accident', 'fatal', 'hospital', 'school zone', 'gas leak', 'flooded house',
  'खतरा', 'करंट', 'आग', 'मैनहोल', 'दुर्घटना', 'गंदा पानी', 'बाढ़'
];

const HIGH_KEYWORDS = [
  'no water', 'water cut', 'burst pipe', 'deep pothole', 'blocked drain',
  'power outage', 'blackout', 'garbage pile', 'stray', 'mosquito', 'dengue',
  'traffic jam', 'fallen tree', 'broken', 'unsafe', 'dark street',
  'पानी नहीं', 'गड्ढा', 'बिजली नहीं', 'कचरा', 'नाली बंद', 'अंधेरा'
];

const LOW_KEYWORDS = [
  'paint', 'faded', 'trim', 'bench', 'signboard', 'cosmetic', 'minor',
  'garden', 'grass', 'pruning', 'पेंट', 'बेंच', 'घास'
];

export function scoreUrgency(description: string): UrgencyResult | null {
  const text = description.trim().toLowerCase();
  if (text.length < 10) return null;

  let score = 45;

  if (CRITICAL_KEYWORDS.some((kw) => text.includes(kw))) {
    score = 88;
  } else if (HIGH_KEYWORDS.some((kw) => text.includes(kw))) {
    score = 70;
  } else if (LOW_KEYWORDS.some((kw) => text.includes(kw))) {
    score = 25;
  }

  if (/(week|weeks|month|months|days|हफ्ते|महीने|दिनों)/i.test(text)) {
    score = Math.min(100, score + 8);
  }
  if (/(entire|whole|street|colony|apartment|school|hospital|पूरी|कॉलोनी|स्कूल)/i.test(text)) {
    score = Math.min(100, score + 7);
  }

  if (score >= 85) {
    return { urgency: 'Critical', score, sla_days: 2 };
  }
  if (score >= 65) {
    return { urgency: 'High', score, sla_days: 4 };
  }
  if (score >= 40) {
    return { urgency: 'Moderate', score, sla_days: 8 };
  }
  return { urgency: 'Low', score, sla_days: 14 };
}
