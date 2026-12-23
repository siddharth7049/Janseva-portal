import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import { supabase } from '@/lib/supabase';
import { seedIfEmpty } from '@/lib/seed';
import type { Grievance, AuditEntry, AppView, AdminRole, AuthState, Citizen } from '@/lib/types';

const AUTH_STORAGE_KEY = 'janseva.auth';
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface AppContextValue {
  view: AppView;
  setView: (v: AppView) => void;
  grievances: Grievance[];
  loading: boolean;
  activeTrackingId: string | null;
  setActiveTrackingId: (id: string | null) => void;
  auth: AuthState;
  registerCitizen: (input: { fullName: string; phone: string; email: string }) => Promise<Citizen | null>;
  loginCitizen: (identifier: string) => Promise<boolean>;
  loginAdmin: (email: string, role: AdminRole) => void;
  logout: () => void;
  refreshGrievances: () => Promise<void>;
  getAuditLog: (grievanceId: string) => Promise<AuditEntry[]>;
  addGrievance: (g: Omit<Grievance, 'id' | 'created_at' | 'updated_at'>) => Promise<Grievance | null>;
  updateGrievanceStatus: (
    id: string,
    status: Grievance['status'],
    officer?: string,
    remark?: string,
    proofUrl?: string
  ) => Promise<void>;
  upvoteGrievance: (id: string) => Promise<void>;
  toggleUpvoteGrievance: (id: string, shouldAdd: boolean) => Promise<void>;
  submitCsat: (id: string, rating: number, feedback: string) => Promise<void>;
  escalateGrievance: (id: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<AppView>('landing');
  const [grievances, setGrievances] = useState<Grievance[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTrackingId, setActiveTrackingId] = useState<string | null>(null);
  const [auth, setAuth] = useState<AuthState>(() => {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (raw) return JSON.parse(raw) as AuthState;
    } catch {
      // ignore malformed persisted state
    }
    return { isLoggedIn: false, userType: null, identifier: null, role: null, citizen: null };
  });

  useEffect(() => {
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
    } catch {
      // storage unavailable
    }
  }, [auth]);

  const refreshGrievances = useCallback(async () => {
    const { data, error } = await supabase
      .from('grievances')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) setGrievances(data as Grievance[]);
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await seedIfEmpty();
      await refreshGrievances();
      setLoading(false);
    })();
  }, [refreshGrievances]);

  const getAuditLog = useCallback(async (grievanceId: string): Promise<AuditEntry[]> => {
    const { data, error } = await supabase
      .from('audit_log')
      .select('*')
      .eq('grievance_id', grievanceId)
      .order('created_at', { ascending: true });
    if (error || !data) return [];
    return data as AuditEntry[];
  }, []);

  const addGrievance = useCallback(
    async (g: Omit<Grievance, 'id' | 'created_at' | 'updated_at' | 'citizen_id' | 'upvotes' | 'csat_rating' | 'csat_feedback' | 'escalated'>): Promise<Grievance | null> => {
      const citizenId = auth.userType === 'citizen' && auth.citizen ? auth.citizen.id : null;
      const { data, error } = await supabase
        .from('grievances')
        .insert({ ...g, citizen_id: citizenId, upvotes: 0, csat_rating: null, csat_feedback: null, escalated: false })
        .select()
        .maybeSingle();
      if (error || !data) return null;

      const gData = data as Grievance;

      await supabase.from('audit_log').insert([
        {
          grievance_id: gData.id,
          event: 'Submitted',
          actor: 'System',
          note: 'Complaint received and reference ID generated.',
          created_at: gData.created_at,
        },
        {
          grievance_id: gData.id,
          event: 'Auto-Categorized & Routed',
          actor: 'System',
          note: `Classified as "${g.category}". Routed to ${g.department}.`,
          created_at: new Date(new Date(gData.created_at).getTime() + 2 * 60 * 1000).toISOString(),
        },
      ]);

      await refreshGrievances();
      return gData;
    },
    [auth, refreshGrievances]
  );

  const updateGrievanceStatus = useCallback(
    async (
      id: string,
      status: Grievance['status'],
      officer?: string,
      remark?: string,
      proofUrl?: string
    ) => {
      const updates: Partial<Grievance> = { status, updated_at: new Date().toISOString() };
      if (officer) updates.assigned_officer = officer;
      if (remark) updates.resolution_remark = remark;
      if (proofUrl) updates.resolution_proof_url = proofUrl;

      await supabase.from('grievances').update(updates).eq('id', id);

      const eventMap: Record<Grievance['status'], string> = {
        Pending: 'Reverted to Pending',
        'In Progress': officer ? 'Officer Assigned' : 'Field Inspection / In Progress',
        'Pending Verification': 'Pending Verification — Proof Submitted',
        Resolved: 'Resolved',
        Reopened: 'Reopened — Citizen Requested Re-investigation',
      };

      await supabase.from('audit_log').insert({
        grievance_id: id,
        event: eventMap[status],
        actor: officer ?? 'Admin',
        note: remark ?? null,
        created_at: new Date().toISOString(),
      });

      if (status === 'Resolved') {
        const target = grievances.find((g) => g.id === id) as (Grievance & Record<string, unknown>) | undefined;
        let recipientEmail =
          (target?.citizen_email as string | undefined) ||
          (target?.email as string | undefined) ||
          null;
        let recipientName =
          (target?.citizen_name as string | undefined) ||
          (target?.name as string | undefined) ||
          'Citizen';

        if (!recipientEmail && target?.citizen_id) {
          const { data: citizenRow } = await supabase
            .from('citizens')
            .select('full_name, email')
            .eq('id', target.citizen_id)
            .maybeSingle();

          if (citizenRow?.email) {
            recipientEmail = citizenRow.email;
            recipientName = citizenRow.full_name || recipientName;
          }
        }

        if (recipientEmail) {
          fetch(`${API_BASE_URL}/api/grievances/notify-resolved`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: recipientEmail,
              citizenName: recipientName,
              trackingId: (target?.tracking_id as string | undefined) || id,
              category: target?.category,
              title: (target?.title as string | undefined) || target?.category,
              resolutionRemark: remark,
              resolvedBy: officer ?? auth.role ?? 'Municipal Officer',
            }),
          }).catch((err) => console.error('Failed to trigger resolution email:', err));
        }
      }

      await refreshGrievances();
    },
    [auth.role, grievances, refreshGrievances]
  );

  const upvoteGrievance = useCallback(
    async (id: string) => {
      const grievance = grievances.find((g) => g.id === id);
      if (!grievance) return;
      await supabase
        .from('grievances')
        .update({ upvotes: grievance.upvotes + 1, updated_at: new Date().toISOString() })
        .eq('id', id);
      await supabase.from('audit_log').insert({
        grievance_id: id,
        event: 'Upvoted by community member',
        actor: 'Citizen',
        note: 'Community member upvoted this complaint via duplicate intercept.',
        created_at: new Date().toISOString(),
      });
      await refreshGrievances();
    },
    [grievances, refreshGrievances]
  );

  const toggleUpvoteGrievance = useCallback(
    async (id: string, shouldAdd: boolean) => {
      const grievance = grievances.find((g) => g.id === id);
      if (!grievance) return;

      const nextCount = shouldAdd ? grievance.upvotes + 1 : Math.max(0, grievance.upvotes - 1);

      await supabase
        .from('grievances')
        .update({ upvotes: nextCount, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (shouldAdd) {
        await supabase.from('audit_log').insert({
          grievance_id: id,
          event: 'Upvoted by community member',
          actor: 'Citizen',
          note: 'Community member supported this complaint on the public feed.',
          created_at: new Date().toISOString(),
        });
      }

      await refreshGrievances();
    },
    [grievances, refreshGrievances]
  );

  const submitCsat = useCallback(
    async (id: string, rating: number, feedback: string) => {
      const updates: Partial<Grievance> = {
        csat_rating: rating,
        csat_feedback: feedback || null,
        updated_at: new Date().toISOString(),
      };

      if (rating <= 2) {
        updates.status = 'Reopened';
      }

      await supabase.from('grievances').update(updates).eq('id', id);

      await supabase.from('audit_log').insert({
        grievance_id: id,
        event: rating <= 2 ? 'Reopened — Citizen Requested Re-investigation' : 'CSAT Submitted',
        actor: 'Citizen',
        note: `Rating: ${rating}/5${feedback ? ` — "${feedback}"` : ''}`,
        created_at: new Date().toISOString(),
      });

      await refreshGrievances();
    },
    [refreshGrievances]
  );

  const escalateGrievance = useCallback(
    async (id: string) => {
      await supabase
        .from('grievances')
        .update({ escalated: true, updated_at: new Date().toISOString() })
        .eq('id', id);

      await supabase.from('audit_log').insert({
        grievance_id: id,
        event: 'Escalated to Zonal Officer due to SLA breach',
        actor: 'System',
        note: 'Auto-escalation triggered by SLA breach. Complaint forwarded to Zonal Head for priority action.',
        created_at: new Date().toISOString(),
      });

      await refreshGrievances();
    },
    [refreshGrievances]
  );

  const registerCitizen = useCallback(
    async (input: { fullName: string; phone: string; email: string }): Promise<Citizen | null> => {
      const { data, error } = await supabase
        .from('citizens')
        .insert({ full_name: input.fullName.trim(), phone: input.phone.trim(), email: input.email.trim() })
        .select()
        .maybeSingle();
      if (error || !data) return null;
      return data as Citizen;
    },
    []
  );

  const findCitizen = useCallback(
    async (identifier: string): Promise<Citizen | null> => {
      const trimmed = identifier.trim();
      const column = /^\d{10}$/.test(trimmed) ? 'phone' : 'email';
      const { data, error } = await supabase
        .from('citizens')
        .select('*')
        .eq(column, trimmed)
        .maybeSingle();
      if (error || !data) return null;
      return data as Citizen;
    },
    []
  );

  const loginCitizen = useCallback(
    async (identifier: string): Promise<boolean> => {
      const citizen = await findCitizen(identifier);
      if (!citizen) return false;
      setAuth({ isLoggedIn: true, userType: 'citizen', identifier: citizen.email, role: null, citizen });
      return true;
    },
    [findCitizen]
  );

  const loginAdmin = useCallback((email: string, role: AdminRole) => {
    setAuth({ isLoggedIn: true, userType: 'admin', identifier: email, role, citizen: null });
  }, []);

  const logout = useCallback(() => {
    setAuth({ isLoggedIn: false, userType: null, identifier: null, role: null, citizen: null });
  }, []);

  return (
    <AppContext.Provider
      value={{
        view,
        setView,
        grievances,
        loading,
        activeTrackingId,
        setActiveTrackingId,
        auth,
        registerCitizen,
        loginCitizen,
        loginAdmin,
        logout,
        refreshGrievances,
        getAuditLog,
        addGrievance,
        updateGrievanceStatus,
        upvoteGrievance,
        toggleUpvoteGrievance,
        submitCsat,
        escalateGrievance,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
