import { useState, useEffect, useMemo } from 'react';
import { X, Search, Clock, CheckCircle, AlertCircle, Loader2, Star, RotateCcw } from 'lucide-react';
import { useApp } from '@/store/AppContext';
import type { Grievance, AuditEntry } from '@/lib/types';
import BeforeAfterViewer from '@/components/BeforeAfterViewer';
import ResolutionCertificate from '@/components/ResolutionCertificate';

const TIMELINE_STEPS = [
  'Submitted',
  'Auto-Categorized & Routed',
  'Officer Assigned',
  'Field Inspection / In Progress',
  'Resolved',
];

function stepIndexForStatus(status: Grievance['status']): number {
  if (status === 'Resolved') return 4;
  if (status === 'Pending Verification') return 3;
  if (status === 'In Progress') return 3;
  if (status === 'Reopened') return 2;
  return 1;
}

function urgencyColor(u: string) {
  if (u === 'Critical') return '#F43F5E';
  if (u === 'High') return '#FB923C';
  if (u === 'Moderate') return '#FBBF24';
  return '#10B981';
}

function statusColor(s: string) {
  if (s === 'Resolved') return '#10B981';
  if (s === 'In Progress') return '#FBBF24';
  if (s === 'Pending Verification') return '#3B82F6';
  if (s === 'Reopened') return '#F43F5E';
  return '#6B7494';
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function daysSince(iso: string) {
  return Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24));
}

function CsatRating({ grievance }: { grievance: Grievance }) {
  const { submitCsat } = useApp();
  const [hoverRating, setHoverRating] = useState(0);
  const [selectedRating, setSelectedRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (grievance.csat_rating && grievance.csat_rating > 0) {
    return (
      <div style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: '12px', padding: '18px', marginBottom: '24px' }}>
        <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#10B981', letterSpacing: '0.12em', marginBottom: '10px', fontWeight: 600 }}>CSAT SUBMITTED</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Star key={n} size={18} fill={n <= grievance.csat_rating! ? '#FBBF24' : 'none'} color={n <= grievance.csat_rating! ? '#FBBF24' : '#D1D5E8'} />
          ))}
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: '12px', padding: '18px', marginBottom: '24px' }}>
        <p style={{ fontSize: '14px', color: '#2D3654' }}>Thank you for your feedback! Your response has been recorded.</p>
      </div>
    );
  }

  const handleSubmit = async () => {
    if (selectedRating === 0) return;
    setSubmitting(true);
    await submitCsat(grievance.id, selectedRating, feedback);
    setSubmitting(false);
    setSubmitted(true);
  };

  return (
    <div style={{ background: 'rgba(255,255,255,0.7)', border: '1px solid rgba(200,210,235,0.4)', borderRadius: '12px', padding: '20px', marginBottom: '24px' }}>
      <p style={{ fontSize: '14px', color: '#1A2238', fontWeight: 600, marginBottom: '14px' }}>How satisfied are you with the resolution?</p>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            onClick={() => setSelectedRating(n)}
            onMouseEnter={() => setHoverRating(n)}
            onMouseLeave={() => setHoverRating(0)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px' }}
          >
            <Star size={28} fill={(hoverRating >= n || selectedRating >= n) ? '#FBBF24' : 'none'} color={(hoverRating >= n || selectedRating >= n) ? '#FBBF24' : '#D1D5E8'} />
          </button>
        ))}
      </div>
      {selectedRating > 0 && (
        <>
          {selectedRating <= 2 && (
            <p style={{ fontSize: '12px', color: '#F43F5E', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <RotateCcw size={13} /> Submitting this rating will reopen the complaint for re-investigation.
            </p>
          )}
          <textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Optional feedback..."
            style={{ width: '100%', background: 'rgba(255,255,255,0.6)', border: '1px solid rgba(200,210,235,0.4)', borderRadius: '10px', padding: '10px', marginBottom: '12px' }}
          />
          <button onClick={handleSubmit} disabled={submitting} style={{ background: 'linear-gradient(135deg, #06B6D4, #0891B2)', color: '#fff', border: 'none', borderRadius: '10px', padding: '10px 24px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
            {submitting ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </>
      )}
    </div>
  );
}

export default function TrackerModal({ onClose }: { onClose: () => void }) {
  const { grievances, activeTrackingId, setActiveTrackingId, getAuditLog, auth } = useApp();

  const isCitizen = auth.isLoggedIn && auth.userType === 'citizen' && auth.citizen !== null;
  const myGrievances = useMemo(
    () => (isCitizen ? grievances.filter((g) => g.citizen_id === auth.citizen?.id) : grievances),
    [grievances, isCitizen, auth.citizen]
  );

  const [query, setQuery] = useState(activeTrackingId ?? '');
  const [found, setFound] = useState<Grievance | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [certGrievance, setCertGrievance] = useState<Grievance | null>(null);

  useEffect(() => {
    if (activeTrackingId) handleSearch(activeTrackingId);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = async (id?: string) => {
    const searchId = (id ?? query).trim().toUpperCase();
    if (!searchId) return;

    const match = myGrievances.find((g) => g.tracking_id.toUpperCase() === searchId);
    if (!match) {
      setFound(null);
      setNotFound(true);
      setAuditLog([]);
      return;
    }

    setFound(match);
    setNotFound(false);
    setActiveTrackingId(match.tracking_id);
    setLoadingAudit(true);
    const log = await getAuditLog(match.id);
    setAuditLog(log);
    setLoadingAudit(false);
  };

  const currentStep = found ? stepIndexForStatus(found.status) : -1;
  const slaTotal = found?.sla_days ?? 13;
  const elapsed = found ? daysSince(found.created_at) : 0;
  const remaining = Math.max(0, slaTotal - elapsed);

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 9000,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(26,34,56,0.15)', backdropFilter: 'blur(8px)',
        padding: '20px',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{ background: 'rgba(255,255,255,0.88)', backdropFilter: 'blur(24px)', borderRadius: '20px', width: '100%', maxWidth: '680px', maxHeight: '92vh', overflowY: 'auto' }}>
        <div style={{ padding: '24px 32px', borderBottom: '1px solid rgba(200,210,235,0.3)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#1A2238' }}>Track Your Grievance</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#A3AAC2' }}><X size={18} /></button>
        </div>

        <div style={{ padding: '24px 32px' }}>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '24px' }}>
            <input
              style={{ flex: 1, background: '#fff', border: '1px solid rgba(200,210,235,0.5)', borderRadius: '10px', padding: '11px 14px', fontFamily: 'JetBrains Mono, monospace' }}
              placeholder="Enter tracking ID — e.g. JSV-2026-0001"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setNotFound(false); }}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
            />
            <button onClick={() => handleSearch()} style={{ background: 'linear-gradient(135deg, #06B6D4, #0891B2)', border: 'none', borderRadius: '10px', padding: '11px 18px', color: '#fff', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Search size={15} /> Search
            </button>
          </div>

          {notFound && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '14px', background: 'rgba(244,63,94,0.08)', borderRadius: '10px', marginBottom: '20px', color: '#F43F5E', fontSize: '13px' }}>
              <AlertCircle size={16} /> No grievance found with that tracking ID.
            </div>
          )}

          {found && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '12px', marginBottom: '24px' }}>
                {[
                  { label: 'TRACKING ID', value: found.tracking_id },
                  { label: 'STATUS', value: found.status, color: statusColor(found.status) },
                  { label: 'URGENCY', value: found.urgency, color: urgencyColor(found.urgency) },
                  { label: 'SLA REMAINING', value: found.status === 'Resolved' ? 'Resolved' : `${remaining}d` },
                ].map((cell) => (
                  <div key={cell.label} className="glass-card" style={{ padding: '14px', borderRadius: '12px' }}>
                    <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '9px', color: '#A3AAC2', marginBottom: '4px' }}>{cell.label}</p>
                    <p style={{ fontSize: '13px', fontWeight: 700, color: cell.color ?? '#1A2238' }}>{cell.value}</p>
                  </div>
                ))}
              </div>

              {(found.status === 'Resolved' || found.status === 'Pending Verification') && (
                <BeforeAfterViewer grievance={found} onExportCertificate={setCertGrievance} />
              )}

              {(found.status === 'Resolved' || found.status === 'Reopened') && (
                <CsatRating grievance={found} />
              )}

              <div style={{ marginBottom: '24px' }}>
                <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#A3AAC2', marginBottom: '16px' }}>RESOLUTION TIMELINE</p>
                {TIMELINE_STEPS.map((stepLabel, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                    <CheckCircle size={15} color={i <= currentStep ? '#06B6D4' : '#D1D5E8'} />
                    <span style={{ fontSize: '13px', fontWeight: i === currentStep ? 700 : 500, color: i <= currentStep ? '#1A2238' : '#A3AAC2' }}>{stepLabel}</span>
                  </div>
                ))}
              </div>

              {loadingAudit ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                auditLog.map((entry) => (
                  <div key={entry.id} style={{ padding: '10px', background: '#fff', borderRadius: '8px', marginBottom: '8px', fontSize: '12px', display: 'flex', justifyContent: 'space-between' }}>
                    <span><Clock size={11} style={{ display: 'inline', marginRight: '6px' }} /><strong>{entry.event}</strong> — {entry.note}</span>
                    <span style={{ color: '#A3AAC2' }}>{formatDate(entry.created_at)}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
      {certGrievance && (
        <ResolutionCertificate grievance={certGrievance} auditLog={auditLog} onClose={() => setCertGrievance(null)} />
      )}
    </div>
  );
}
