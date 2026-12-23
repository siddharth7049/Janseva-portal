import type { GrievanceCategory } from '@/lib/types';

export const CATEGORIES: GrievanceCategory[] = [
  'Roads & Potholes',
  'Water Supply',
  'Sanitation & Waste',
  'Electricity & Streetlights',
  'Drainage & Flooding',
  'Public Transport',
  'Parks & Civic Spaces',
];

export const DEPARTMENTS: Record<GrievanceCategory, string> = {
  'Roads & Potholes': 'BBMP Road Infrastructure & Major Roads Wing',
  'Water Supply': 'BWSSB Water Supply & Distribution Division',
  'Sanitation & Waste': 'BBMP Solid Waste Management Cell',
  'Electricity & Streetlights': 'BESCOM Urban Lighting & Power Grid',
  'Drainage & Flooding': 'BBMP Storm Water Drain (SWD) Division',
  'Public Transport': 'BMTC Civic Transit & Bus Shelter Authority',
  'Parks & Civic Spaces': 'BBMP Horticulture & Urban Forestry Wing',
};

export const BENGALURU_WARDS: string[] = ['Yelahanka Zone'];
