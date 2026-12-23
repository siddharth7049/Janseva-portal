import { useState, useMemo, useRef } from 'react';
import {
  X, Filter, Map, Table, Shield, AlertTriangle, TrendingUp,
  Eye, ChevronDown, Zap, Check, Upload, Trash2,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
import type { Grievance, GrievanceStatus, AdminRole } from '@/lib/types';
import { CATEGORIES } from '@/lib/routing';
import WardHeatmap from '@/components/WardHeatmap';
import GrievanceDetailModal from '@/components/GrievanceDetailModal';

const ADMIN_ROLES: AdminRole[] = ['Super Admin', 'Department Head', 'Field Officer'];

const OFFICERS = [
  'Unassigned',
  'Sanitation Supervisor Ravi B.',
  'BBMP Roads Engineer Priya M.',
  'BWSSB Water Inspector Kiran S.',
  'BESCOM Field Lead Suresh K.',
  'Urban Planning Officer Ananya R.',
  'Zonal Nodal Officer Rajesh N.',
];

const SLA_DAYS_BY_URGENCY: Record<string, number> = {
  Critical: 3,
  High: 5,
  Moderate: 9,
  Low: 14,
};

function getSlaInfo(g: Grievance) {
  const totalDays = SLA_DAYS_BY_URGENCY[g.urgency] ?? 9;
  const elapsedDays = Math.max(
    1,
    Math.floor((Date.now() - new Date(g.created_at).getTime()) / (1000 * 60 * 60 * 24))
  );
  const breached = g.status !== 'Resolved' && elapsedDays > totalDays;
  const atRisk = g.status !== 'Resolved' && !breached && elapsedDays >= Math.ceil(totalDays * 0.7);
  return { elapsedDays, totalDays, breached, atRisk };
}

const STATUS_BADGE: Record<GrievanceStatus, { bg: string; color: string }> = {
  Pending: { bg: '#F1F5F9', color: '#475569' },
  'In Progress': { bg: '#FEF3C7', color: '#92400E' },
  'Pending Verification': { bg: '#DBEAFE', color: '#1E40AF' },
  Resolved: { bg: '#DCFCE7', color: '#166534' },
  Reopened: { bg: '#FEE2E2', color: '#991B1B' },
};

const URGENCY_DOT: Record<string, string> = {
  Critical: '#EF4444',
  High: '#F97316',
  Moderate: '#EAB308',
  Low: '#10B981',
};

export default function AdminConsole({ onClose }: { onClose: () => void }) {
  const { grievances, auth, updateGrievanceStatus, escalateGrievance } = useApp();

  const [selectedRole, setSelectedRole] = useState<AdminRole>(auth.role ?? 'Super Admin');
  const [activeTab, setActiveTab] = useState<'table' | 'heatmap'>('table');
  const [filterStatus, setFilterStatus] = useState<'All' | GrievanceStatus>('All');
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [filterUrgency, setFilterUrgency] = useState<string>('All');
  const [atRiskOnly, setAtRiskOnly] = useState<boolean>(false);
  const [search, setSearch] = useState<string>('');

  const [detailGrievance, setDetailGrievance] = useState<Grievance | null>(null);
  const [openActionId, setOpenActionId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<GrievanceStatus>('Pending');
  const [draftOfficer, setDraftOfficer] = useState<string>('Unassigned');
  const [draftRemark, setDraftRemark] = useState<string>('');
  const [draftProofUrl, setDraftProofUrl] = useState<string>('');
  const [savingAction, setSavingAction] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const openActionsPopover = (g: Grievance) => {
    if (openActionId === g.id) {
      setOpenActionId(null);
      return;
    }
    setOpenActionId(g.id);
    setDraftStatus(g.status);
    setDraftOfficer(g.assigned_officer || 'Unassigned');
    setDraftRemark(g.resolution_remark || '');
    setDraftProofUrl(g.resolution_proof_url || '');
  };

  const handleProofFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraftProofUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAction = async (id: string) => {
    setSavingAction(true);
    try {
      await updateGrievanceStatus(
        id,
        draftStatus,
        draftOfficer === 'Unassigned' ? undefined : draftOfficer,
        draftRemark.trim() || undefined,
        draftProofUrl.trim() || undefined
      );
      setOpenActionId(null);
    } finally {
      setSavingAction(false);
    }
  };

  const filtered = useMemo(() => {
    return grievances.filter((g) => {
      if (filterStatus !== 'All' && g.status !== filterStatus) return false;
      if (filterCategory !== 'All' && g.category !== filterCategory) return false;
      if (filterUrgency !== 'All' && g.urgency !== filterUrgency) return false;
      if (atRiskOnly) {
        const { breached, atRisk } = getSlaInfo(g);
        if (!breached && !atRisk) return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchId = g.tracking_id.toLowerCase().includes(q);
        const matchName = g.full_name.toLowerCase().includes(q);
        const matchDesc = (g.description || '').toLowerCase().includes(q);
        if (!matchId && !matchName && !matchDesc) return false;
      }
      return true;
    });
  }, [grievances, filterStatus, filterCategory, filterUrgency, atRiskOnly, search]);

  const deptBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    grievances.forEach((g) => {
      const key = g.category || 'General';
      counts[key] = (counts[key] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [grievances]);

  const quickStats = useMemo(() => {
    const resolved = grievances.filter((g) => g.status === 'Resolved');
    const avgResolution =
      resolved.length > 0
        ? (
            resolved.reduce((acc, g) => {
              const diff =
                (new Date(g.updated_at).getTime() - new Date(g.created_at).getTime()) /
                (1000 * 60 * 60 * 24);
              return acc + Math.max(0.5, diff);
            }, 0) / resolved.length
          ).toFixed(1)
        : '0.0';

    const withinSla = grievances.filter((g) => !getSlaInfo(g).breached).length;
    const slaCompliance =
      grievances.length > 0 ? Math.round((withinSla / grievances.length) * 100) : 100;
    const unassigned = grievances.filter((g) => !g.assigned_officer).length;
    const escalated = grievances.filter((g) => g.escalated).length;

    return { avgResolution, slaCompliance, unassigned, escalated };
  }, [grievances]);

  const maxDeptCount = deptBreakdown[0]?.[1] || 1;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9000,
        background: 'linear-gradient(135deg, #FBF8F3 0%, #F4F9FB 50%, #FBF6F0 100%)',
        overflowY: 'auto',
        fontFamily: 'Inter, sans-serif',
        color: '#1E293B',
      }}
    >
      {/* Top Operations Header */}
      <div
        style={{
          padding: '16px 24px',
          borderBottom: '1px solid rgba(226, 232, 240, 0.9)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          background: 'rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(16px)',
          position: 'sticky',
          top: 0,
          zIndex: 30,
        }}
      >
        <div>
          <p
            style={{
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: '10px',
              color: '#0891B2',
              fontWeight: 700,
              letterSpacing: '0.16em',
              marginBottom: '3px',
            }}
          >
            JANSEVA // ADMIN OPERATIONS ROOM
          </p>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#0F172A', margin: 0 }}>
            Grievance Command Center
          </h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* Role Switcher Pill */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: '10px',
              padding: '3px',
              gap: '3px',
            }}
          >
            {ADMIN_ROLES.map((r) => {
              const active = selectedRole === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setSelectedRole(r)}
                  style={{
                    padding: '6px 10px',
                    borderRadius: '7px',
                    border: 'none',
                    background: active ? '#E0F2FE' : 'transparent',
                    color: active ? '#0284C7' : '#64748B',
                    fontSize: '11.5px',
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  {r === 'Super Admin' && <Shield size={12} />}
                  {r}
                </button>
              );
            })}
          </div>

          {/* View Switcher (Table / Ward Heatmap) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: '10px',
              padding: '3px',
              gap: '3px',
            }}
          >
            <button
              type="button"
              onClick={() => setActiveTab('table')}
              style={{
                padding: '6px 10px',
                borderRadius: '7px',
                border: 'none',
                background: activeTab === 'table' ? '#E0F2FE' : 'transparent',
                color: activeTab === 'table' ? '#0284C7' : '#64748B',
                fontSize: '11.5px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <Table size={13} /> Table
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('heatmap')}
              style={{
                padding: '6px 10px',
                borderRadius: '7px',
                border: 'none',
                background: activeTab === 'heatmap' ? '#E0F2FE' : 'transparent',
                color: activeTab === 'heatmap' ? '#0284C7' : '#64748B',
                fontSize: '11.5px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
               Ward Heatmap
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '7px 12px',
              borderRadius: '10px',
              border: '1px solid #E2E8F0',
              background: '#FFFFFF',
              color: '#334155',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '12px',
              fontWeight: 600,
            }}
          >
            <X size={14} /> Exit
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '20px 24px 120px' }}>
        {activeTab === 'heatmap' ? (
          <WardHeatmap grievances={grievances} />
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr) 245px',
              gap: '16px',
              alignItems: 'start',
            }}
          >
            {/* Left Column: Filter Bar + Data Table */}
            <div style={{ minWidth: 0 }}>
              {/* Filter Bar */}
              <div
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '12px',
                  padding: '12px 14px',
                  marginBottom: '14px',
                  display: 'flex',
                  gap: '8px',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)',
                }}
              >
                <Filter size={14} color="#94A3B8" />
                <input
                  placeholder="Search ID, name, or keyword..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{
                    flex: 1,
                    minWidth: '160px',
                    padding: '7px 10px',
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12.5px',
                    outline: 'none',
                  }}
                />
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as 'All' | GrievanceStatus)}
                  style={{
                    padding: '7px 10px',
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                    background: '#FFFFFF',
                    color: '#1E293B',
                  }}
                >
                  <option value="All">All Status</option>
                  {(['Pending', 'In Progress', 'Pending Verification', 'Resolved', 'Reopened'] as const).map(
                    (s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    )
                  )}
                </select>
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  style={{
                    padding: '7px 10px',
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                    background: '#FFFFFF',
                    color: '#1E293B',
                  }}
                >
                  <option value="All">All Categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={filterUrgency}
                  onChange={(e) => setFilterUrgency(e.target.value)}
                  style={{
                    padding: '7px 10px',
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                    background: '#FFFFFF',
                    color: '#1E293B',
                  }}
                >
                  <option value="All">All Urgency</option>
                  {['Critical', 'High', 'Moderate', 'Low'].map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setAtRiskOnly(!atRiskOnly)}
                  style={{
                    padding: '7px 10px',
                    borderRadius: '8px',
                    border: `1px solid ${atRiskOnly ? '#F59E0B' : '#E2E8F0'}`,
                    background: atRiskOnly ? '#FEF3C7' : '#FFFFFF',
                    color: atRiskOnly ? '#92400E' : '#334155',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  <AlertTriangle size={12} color={atRiskOnly ? '#D97706' : '#64748B'} />
                  At-Risk Only
                </button>
              </div>

              {/* Command Table */}
              <div
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '12px',
                  overflowX: 'auto',
                  paddingBottom: openActionId ? '340px' : '0px',
                  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)',
                }}
              >
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr
                      style={{
                        borderBottom: '1px solid #F1F5F9',
                        textAlign: 'left',
                        fontFamily: 'JetBrains Mono, monospace',
                        fontSize: '10px',
                        letterSpacing: '0.07em',
                        color: '#94A3B8',
                      }}
                    >
                      <th style={{ padding: '12px 10px' }}>TRACKING ID</th>
                      <th style={{ padding: '12px 10px' }}>CITIZEN</th>
                      <th style={{ padding: '12px 10px' }}>CATEGORY</th>
                      <th style={{ padding: '12px 10px' }}>STATUS</th>
                      <th style={{ padding: '12px 10px' }}>URGENCY</th>
                      <th style={{ padding: '12px 10px' }}>SLA</th>
                      <th style={{ padding: '12px 10px' }}>WARD</th>
                      <th style={{ padding: '12px 10px', textAlign: 'right' }}>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((g) => {
                      const statusStyle = STATUS_BADGE[g.status] ?? STATUS_BADGE.Pending;
                      const sla = getSlaInfo(g);
                      const isActionOpen = openActionId === g.id;
                      const showProofUpload =
                        draftStatus === 'Resolved' || draftStatus === 'Pending Verification';

                      return (
                        <tr
                          key={g.id}
                          style={{
                            borderBottom: '1px solid #F1F5F9',
                            fontSize: '12.5px',
                          }}
                        >
                          <td
                            style={{
                              padding: '12px 10px',
                              fontFamily: 'JetBrains Mono, monospace',
                              fontWeight: 700,
                              fontSize: '11.5px',
                              color: '#1E293B',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {g.tracking_id}
                          </td>

                          <td style={{ padding: '12px 10px', maxWidth: '175px' }}>
                            <div
                              style={{
                                fontWeight: 600,
                                color: '#0F172A',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {g.full_name}
                            </div>
                            <div
                              style={{
                                fontSize: '10.5px',
                                color: '#94A3B8',
                                marginTop: '2px',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {g.email || g.contact}
                            </div>
                          </td>

                          <td style={{ padding: '12px 10px', color: '#334155', fontWeight: 500 }}>
                            {g.category}
                          </td>

                          <td style={{ padding: '12px 10px', whiteSpace: 'nowrap' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '3px 8px',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontWeight: 600,
                                background: statusStyle.bg,
                                color: statusStyle.color,
                              }}
                            >
                              {g.status}
                            </span>
                          </td>

                          <td style={{ padding: '12px 10px', whiteSpace: 'nowrap' }}>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                fontWeight: 600,
                                color: '#1E293B',
                              }}
                            >
                              <span
                                style={{
                                  width: '6px',
                                  height: '6px',
                                  borderRadius: '50%',
                                  background: URGENCY_DOT[g.urgency] || '#10B981',
                                }}
                              />
                              {g.urgency}
                              <span
                                style={{
                                  fontFamily: 'JetBrains Mono, monospace',
                                  fontSize: '10.5px',
                                  color: '#94A3B8',
                                  fontWeight: 500,
                                }}
                              >
                                {g.urgency_score}
                              </span>
                            </span>
                          </td>

                          <td style={{ padding: '12px 10px', whiteSpace: 'nowrap' }}>
                            {sla.breached ? (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '3px 7px',
                                  borderRadius: '6px',
                                  background: '#FEE2E2',
                                  color: '#DC2626',
                                  fontFamily: 'JetBrains Mono, monospace',
                                  fontSize: '10px',
                                  fontWeight: 700,
                                }}
                              >
                                <Zap size={10} /> BREACHED
                              </span>
                            ) : sla.atRisk ? (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '3px 7px',
                                  borderRadius: '6px',
                                  background: '#FEF3C7',
                                  border: '1px solid #FDE68A',
                                  color: '#B45309',
                                  fontFamily: 'JetBrains Mono, monospace',
                                  fontSize: '10.5px',
                                  fontWeight: 600,
                                }}
                              >
                                <AlertTriangle size={10} /> {sla.elapsedDays}d / {sla.totalDays}d
                              </span>
                            ) : (
                              <span
                                style={{
                                  fontFamily: 'JetBrains Mono, monospace',
                                  fontSize: '11px',
                                  color: '#64748B',
                                }}
                              >
                                {sla.elapsedDays}d / {sla.totalDays}d
                              </span>
                            )}
                          </td>

                          <td
                            style={{
                              padding: '12px 10px',
                              color: '#64748B',
                              fontSize: '11.5px',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {g.ward || 'Yelahanka Zone'}
                          </td>

                          <td
                            style={{
                              padding: '12px 10px',
                              position: 'relative',
                              whiteSpace: 'nowrap',
                              textAlign: 'right',
                            }}
                          >
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                              {g.status === 'Resolved' && (
                                <button
                                  type="button"
                                  onClick={() => setDetailGrievance(g)}
                                  style={{
                                    padding: '4px 8px',
                                    borderRadius: '6px',
                                    border: '1px solid #E2E8F0',
                                    background: '#F8FAFC',
                                    color: '#334155',
                                    fontSize: '11.5px',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                  }}
                                >
                                  <Eye size={11} /> View
                                </button>
                              )}

                              {g.escalated ? (
                                <span
                                  style={{
                                    padding: '4px 8px',
                                    borderRadius: '6px',
                                    background: '#FEE2E2',
                                    color: '#DC2626',
                                    fontFamily: 'JetBrains Mono, monospace',
                                    fontSize: '9.5px',
                                    fontWeight: 700,
                                  }}
                                >
                                  ESCALATED
                                </span>
                              ) : (
                                (sla.breached || sla.atRisk) && (
                                  <button
                                    type="button"
                                    onClick={() => escalateGrievance(g.id)}
                                    style={{
                                      padding: '4px 8px',
                                      borderRadius: '6px',
                                      border: `1px solid ${sla.breached ? '#FECACA' : '#FDE68A'}`,
                                      background: sla.breached ? '#FEF2F2' : '#FFFBEB',
                                      color: sla.breached ? '#DC2626' : '#B45309',
                                      fontSize: '11.5px',
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                    }}
                                  >
                                    <TrendingUp size={11} /> Escalate
                                  </button>
                                )
                              )}

                              <button
                                type="button"
                                onClick={() => openActionsPopover(g)}
                                style={{
                                  padding: '4px 9px',
                                  borderRadius: '6px',
                                  border: '1px solid #E2E8F0',
                                  background: isActionOpen ? '#F1F5F9' : '#FFFFFF',
                                  color: '#1E293B',
                                  fontSize: '11.5px',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                }}
                              >
                                Actions <ChevronDown size={11} />
                              </button>
                            </div>

                            {/* Actions Popover Card */}
                            {isActionOpen && (
                              <div
                                style={{
                                  position: 'absolute',
                                  right: '10px',
                                  top: '42px',
                                  width: '280px',
                                  background: '#FFFFFF',
                                  border: '1px solid #E2E8F0',
                                  borderRadius: '14px',
                                  padding: '16px',
                                  boxShadow: '0 14px 34px rgba(15, 23, 42, 0.16)',
                                  zIndex: 50,
                                  whiteSpace: 'normal',
                                  textAlign: 'left',
                                }}
                              >
                                <p
                                  style={{
                                    fontFamily: 'JetBrains Mono, monospace',
                                    fontSize: '10.5px',
                                    fontWeight: 700,
                                    letterSpacing: '0.1em',
                                    color: '#0891B2',
                                    marginBottom: '12px',
                                  }}
                                >
                                  UPDATE — {g.tracking_id}
                                </p>

                                <div style={{ marginBottom: '10px' }}>
                                  <label
                                    style={{
                                      display: 'block',
                                      fontSize: '11px',
                                      fontWeight: 600,
                                      color: '#64748B',
                                      marginBottom: '4px',
                                    }}
                                  >
                                    Status
                                  </label>
                                  <select
                                    value={draftStatus}
                                    onChange={(e) =>
                                      setDraftStatus(e.target.value as GrievanceStatus)
                                    }
                                    style={{
                                      width: '100%',
                                      padding: '8px 10px',
                                      borderRadius: '8px',
                                      border: '1px solid #CBD5E1',
                                      fontSize: '12.5px',
                                      color: '#0F172A',
                                      background: '#FFFFFF',
                                    }}
                                  >
                                    {(
                                      [
                                        'Pending',
                                        'In Progress',
                                        'Pending Verification',
                                        'Resolved',
                                        'Reopened',
                                      ] as GrievanceStatus[]
                                    ).map((st) => (
                                      <option key={st} value={st}>
                                        {st}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div style={{ marginBottom: '10px' }}>
                                  <label
                                    style={{
                                      display: 'block',
                                      fontSize: '11px',
                                      fontWeight: 600,
                                      color: '#64748B',
                                      marginBottom: '4px',
                                    }}
                                  >
                                    Assign Officer
                                  </label>
                                  <select
                                    value={draftOfficer}
                                    onChange={(e) => setDraftOfficer(e.target.value)}
                                    style={{
                                      width: '100%',
                                      padding: '8px 10px',
                                      borderRadius: '8px',
                                      border: '1px solid #CBD5E1',
                                      fontSize: '12.5px',
                                      color: '#0F172A',
                                      background: '#FFFFFF',
                                    }}
                                  >
                                    {OFFICERS.map((off) => (
                                      <option key={off} value={off}>
                                        {off}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div style={{ marginBottom: '12px' }}>
                                  <label
                                    style={{
                                      display: 'block',
                                      fontSize: '11px',
                                      fontWeight: 600,
                                      color: '#64748B',
                                      marginBottom: '4px',
                                    }}
                                  >
                                    Resolution Remark (optional)
                                  </label>
                                  <textarea
                                    rows={2}
                                    placeholder="Add a note or resolution summary..."
                                    value={draftRemark}
                                    onChange={(e) => setDraftRemark(e.target.value)}
                                    style={{
                                      width: '100%',
                                      padding: '8px 10px',
                                      borderRadius: '8px',
                                      border: '1px solid #CBD5E1',
                                      fontSize: '12px',
                                      fontFamily: 'Inter, sans-serif',
                                      resize: 'vertical',
                                      outline: 'none',
                                    }}
                                  />
                                </div>

                                {showProofUpload && (
                                  <div style={{ marginBottom: '14px' }}>
                                    <label
                                      style={{
                                        display: 'block',
                                        fontSize: '11px',
                                        fontWeight: 600,
                                        color: '#64748B',
                                        marginBottom: '5px',
                                      }}
                                    >
                                      Resolution Proof Photo
                                    </label>
                                    <input
                                      ref={fileInputRef}
                                      type="file"
                                      accept="image/*"
                                      onChange={handleProofFileChange}
                                      style={{ display: 'none' }}
                                    />
                                    {draftProofUrl ? (
                                      <div
                                        style={{
                                          position: 'relative',
                                          borderRadius: '8px',
                                          overflow: 'hidden',
                                          border: '1px solid #CBD5E1',
                                        }}
                                      >
                                        <img
                                          src={draftProofUrl}
                                          alt="Resolution proof"
                                          style={{
                                            width: '100%',
                                            height: '92px',
                                            objectFit: 'cover',
                                            display: 'block',
                                          }}
                                        />
                                        <div
                                          style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            padding: '6px 8px',
                                            background: '#F8FAFC',
                                            borderTop: '1px solid #E2E8F0',
                                          }}
                                        >
                                          <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            style={{
                                              border: 'none',
                                              background: 'transparent',
                                              color: '#0891B2',
                                              fontSize: '11px',
                                              fontWeight: 600,
                                              cursor: 'pointer',
                                            }}
                                          >
                                            Change photo
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setDraftProofUrl('')}
                                            style={{
                                              border: 'none',
                                              background: 'transparent',
                                              color: '#DC2626',
                                              fontSize: '11px',
                                              fontWeight: 600,
                                              cursor: 'pointer',
                                              display: 'inline-flex',
                                              alignItems: 'center',
                                              gap: '3px',
                                            }}
                                          >
                                            <Trash2 size={11} /> Remove
                                          </button>
                                        </div>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        style={{
                                          width: '100%',
                                          padding: '10px 12px',
                                          borderRadius: '8px',
                                          border: '1px dashed #CBD5E1',
                                          background: '#F8FAFC',
                                          color: '#475569',
                                          fontSize: '12px',
                                          fontWeight: 500,
                                          cursor: 'pointer',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          gap: '6px',
                                        }}
                                      >
                                        <Upload size={13} color="#64748B" />
                                        Click to upload proof photo
                                      </button>
                                    )}
                                  </div>
                                )}

                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <button
                                    type="button"
                                    onClick={() => handleSaveAction(g.id)}
                                    disabled={savingAction}
                                    style={{
                                      flex: 1,
                                      padding: '9px 12px',
                                      borderRadius: '8px',
                                      border: 'none',
                                      background: '#0891B2',
                                      color: '#FFFFFF',
                                      fontSize: '13px',
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      gap: '5px',
                                    }}
                                  >
                                    <Check size={13} />
                                    {savingAction ? 'Saving...' : 'Save'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setOpenActionId(null)}
                                    style={{
                                      padding: '9px 12px',
                                      borderRadius: '8px',
                                      border: '1px solid #E2E8F0',
                                      background: '#FFFFFF',
                                      color: '#475569',
                                      fontSize: '12px',
                                      fontWeight: 500,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    Cancel
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenActionId(null);
                                    setDetailGrievance(g);
                                  }}
                                  style={{
                                    width: '100%',
                                    marginTop: '6px',
                                    padding: '5px',
                                    border: 'none',
                                    background: 'transparent',
                                    color: '#0891B2',
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                  }}
                                >
                                  Open Full Audit & Proof Details
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right Sidebar: Dept Breakdown & Quick Stats */}
            <aside
              style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: '12px',
                padding: '18px',
                boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)',
              }}
            >
              <p
                style={{
                  fontFamily: 'JetBrains Mono, monospace',
                  fontSize: '10px',
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  color: '#0891B2',
                  marginBottom: '14px',
                }}
              >
                DEPT BREAKDOWN
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
                {deptBreakdown.map(([dept, count]) => (
                  <div key={dept}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '12px',
                        fontWeight: 500,
                        color: '#334155',
                        marginBottom: '5px',
                        gap: '8px',
                      }}
                    >
                      <span>{dept}</span>
                      <span
                        style={{
                          fontFamily: 'JetBrains Mono, monospace',
                          fontSize: '11px',
                          color: '#94A3B8',
                        }}
                      >
                        {count}
                      </span>
                    </div>
                    <div
                      style={{
                        height: '4px',
                        borderRadius: '999px',
                        background: '#F1F5F9',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${Math.round((count / maxDeptCount) * 100)}%`,
                          background: '#0891B2',
                          borderRadius: '999px',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: '16px' }}>
                <p
                  style={{
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: '10px',
                    fontWeight: 700,
                    letterSpacing: '0.12em',
                    color: '#0891B2',
                    marginBottom: '12px',
                  }}
                >
                  QUICK STATS
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748B' }}>Avg. Resolution</span>
                    <span style={{ fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, color: '#0F172A' }}>
                      {quickStats.avgResolution} days
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748B' }}>SLA Compliance</span>
                    <span style={{ fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, color: '#0F172A' }}>
                      {quickStats.slaCompliance}%
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748B' }}>Unassigned</span>
                    <span style={{ fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, color: '#0F172A' }}>
                      {quickStats.unassigned}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748B' }}>Escalated</span>
                    <span style={{ fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, color: '#0F172A' }}>
                      {quickStats.escalated}
                    </span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>

      {detailGrievance && (
        <GrievanceDetailModal
          grievance={detailGrievance}
          onClose={() => setDetailGrievance(null)}
        />
      )}
    </div>
  );
}
