export type GrievanceLanguage = 'en' | 'hi';

export type GrievanceStatus =
  | 'Pending'
  | 'In Progress'
  | 'Pending Verification'
  | 'Resolved'
  | 'Reopened';

export type GrievanceUrgency = 'Critical' | 'High' | 'Moderate' | 'Low';

export type GrievanceCategory =
  | 'Roads & Potholes'
  | 'Water Supply'
  | 'Sanitation & Waste'
  | 'Electricity & Streetlights'
  | 'Drainage & Flooding'
  | 'Public Transport'
  | 'Parks & Civic Spaces';

export type AdminRole = 'Super Admin' | 'Department Head' | 'Field Officer';

export type AppView = 'landing' | 'file' | 'track' | 'admin' | 'feed' | 'login';

export interface Citizen {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  created_at: string;
}

export interface AuthState {
  isLoggedIn: boolean;
  userType: 'citizen' | 'admin' | null;
  identifier: string | null;
  role: AdminRole | null;
  citizen: Citizen | null;
}

export interface Grievance {
  id: string;
  tracking_id: string;
  full_name: string;
  contact: string;
  phone: string | null;
  email: string | null;
  category: GrievanceCategory;
  department: string;
  location_text: string;
  pincode: string;
  latitude: number | null;
  longitude: number | null;
  description: string;
  language: GrievanceLanguage;
  status: GrievanceStatus;
  urgency: GrievanceUrgency;
  urgency_score: number;
  sla_days: number;
  ward: string;
  assigned_officer: string | null;
  resolution_remark: string | null;
  image_url: string | null;
  resolution_proof_url: string | null;
  notification_simulated: boolean;
  citizen_id: string | null;
  upvotes: number;
  csat_rating: number | null;
  csat_feedback: string | null;
  escalated: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuditEntry {
  id: string;
  grievance_id: string;
  event: string;
  actor: string;
  note: string | null;
  created_at: string;
}
