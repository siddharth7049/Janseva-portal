import { useState, useMemo, useEffect } from 'react';
import { X, ThumbsUp, MapPin, Clock } from 'lucide-react';
import { useApp } from '@/store/AppContext';
import { CATEGORIES, BENGALURU_WARDS } from '@/lib/routing';
import type { Grievance } from '@/lib/types';

const UPVOTE_STORAGE_KEY = 'janseva_upvoted_grievances';

function maskName(name: string): string {
  const parts = name.trim().split(' ');
  if (parts.length === 1) return `${parts[0][0]}${'*'.repeat(3)}`;
  const first = parts[0];
  const lastInitial = parts[parts.length - 1][0];
  return `${first} ${lastInitial}${'*'.repeat(3)}`;
}

function truncateId(id: string): string {
  return id.length > 12 ? `${id.slice(0, 12)}...` : id;
}

function daysAgo(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24));
  if (days <= 0) return 'Today';
  if (days === 1) return '1 day ago';
  if (days < 30) return `${days} days ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

const STATUS_BADGES: Record<string, { bg: string; border: string; color: string; label: string }> = {
  Pending: { bg: '#F5F5F4', border: '#D6D3D1', color: '#44403C', label: 'Reported' },
  'In Progress': { bg: '#FFFBEB', border: '#FDE68A', color: '#92400E', label: 'In Progress' },
  'Pending Verification': { bg: '#EFF6FF', border: '#BFDBFE', color: '#1E40AF', label: 'Under Investigation' },
  Resolved: { bg: '#ECFDF5', border: '#A7F3D0', color: '#065F46', label: 'Resolved' },
  Reopened: { bg: '#FEF2F2', border: '#FECACA', color: '#991B1B', label: 'Reopened' },
};

function FeedCard({
  g,
  isUpvoted,
  isBusy,
  onToggleUpvote,
}: {
  g: Grievance;
  isUpvoted: boolean;
  isBusy: boolean;
  onToggleUpvote: (id: string) => void;
}) {
  const badge = STATUS_BADGES[g.status] ?? STATUS_BADGES.Pending;

  return (
    <div
      style={{
        background: '#FFFFFF',
        border: '1px solid #E5E0D8',
        borderRadius: '12px',
        padding: '20px',
        boxShadow: '0 1px 3px rgba(28, 25, 23, 0.04)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = '#D6D3D1';
        e.currentTarget.style.boxShadow = '0 4px 12px rgba(28, 25, 23, 0.06)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = '#E5E0D8';
        e.currentTarget.style.boxShadow = '0 1px 3px rgba(28, 25, 23, 0.04)';
      }}
    >
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px', gap: '8px' }}>
          <div>
            <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '11px', color: '#78716C', fontWeight: 600, letterSpacing: '0.06em', marginBottom: '3px' }}>
              {truncateId(g.tracking_id)}
            </p>
            <p style={{ fontSize: '14px', fontWeight: 700, color: '#1C1917' }}>{maskName(g.full_name)}</p>
          </div>
          <span style={{
            background: badge.bg,
            border: `1px solid ${badge.border}`,
            color: badge.color,
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: '10px',
            fontWeight: 600,
            padding: '4px 9px',
            borderRadius: '6px',
            letterSpacing: '0.05em',
            whiteSpace: 'nowrap',
          }}>
            {badge.label}
          </span>
        </div>

        {g.image_url && (
          <div style={{ marginBottom: '12px', borderRadius: '8px', overflow: 'hidden', border: '1px solid #E5E0D8' }}>
            <img src={g.image_url} alt="complaint" style={{ width: '100%', maxHeight: '180px', objectFit: 'cover', display: 'block' }} />
          </div>
        )}

        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
          <span style={{
            fontSize: '11px',
            fontFamily: 'JetBrains Mono, monospace',
            color: '#44403C',
            padding: '3px 9px',
            fontWeight: 500,
            background: '#F5F2EB',
            border: '1px solid #E7E2D8',
            borderRadius: '6px',
            letterSpacing: '0.02em',
          }}>
            {g.category}
          </span>
          <span style={{
            fontSize: '11px',
            fontFamily: 'JetBrains Mono, monospace',
            color: '#57534E',
            padding: '3px 9px',
            background: '#FAF9F6',
            border: '1px solid #E7E5E4',
            borderRadius: '6px',
            letterSpacing: '0.02em',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
          }}>
            <MapPin size={10} color="#78716C" /> {g.ward || 'Unknown'}
          </span>
        </div>

        <p style={{ fontSize: '13.5px', color: '#292524', lineHeight: 1.6, marginBottom: '16px' }}>
          {g.description}
        </p>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px', borderTop: '1px solid #F0EDE6' }}>
        <span style={{ fontSize: '11.5px', color: '#78716C', display: 'flex', alignItems: 'center', gap: '5px' }}>
          <Clock size={12} /> {daysAgo(g.created_at)}
        </span>
        <button
          onClick={() => onToggleUpvote(g.id)}
          disabled={isBusy}
          title={isUpvoted ? 'Click to remove your Me Too vote' : 'Support this complaint'}
          style={{
            background: isUpvoted ? '#FFF7ED' : '#FFFFFF',
            border: `1px solid ${isUpvoted ? '#C2410C' : '#D6D3D1'}`,
            borderRadius: '8px',
            padding: '6px 12px',
            cursor: isBusy ? 'wait' : 'pointer',
            opacity: isBusy ? 0.7 : 1,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            color: isUpvoted ? '#C2410C' : '#44403C',
            fontSize: '12px',
            fontFamily: 'Inter, sans-serif',
            fontWeight: 600,
            transition: 'all 0.15s ease',
          }}
        >
          <ThumbsUp size={13} fill={isUpvoted ? '#C2410C' : 'none'} /> Me Too · {g.upvotes || 0}
        </button>
      </div>
    </div>
  );
}

export default function CivicFeed({ onClose }: { onClose: () => void }) {
  const { grievances, toggleUpvoteGrievance } = useApp();
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [filterWard, setFilterWard] = useState<string>('Yelahanka Zone');
  const [busyIds, setBusyIds] = useState<Record<string, boolean>>({});

  const [upvotedIds, setUpvotedIds] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(UPVOTE_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(UPVOTE_STORAGE_KEY, JSON.stringify(upvotedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [upvotedIds]);

  const handleToggleUpvote = async (id: string) => {
    if (busyIds[id]) return;

    const alreadyUpvoted = !!upvotedIds[id];
    const shouldAdd = !alreadyUpvoted;

    setBusyIds((prev) => ({ ...prev, [id]: true }));
    setUpvotedIds((prev) => {
      const next = { ...prev };
      if (shouldAdd) next[id] = true;
      else delete next[id];
      return next;
    });

    try {
      await toggleUpvoteGrievance(id, shouldAdd);
    } finally {
      setBusyIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  const filtered = useMemo(() => {
    return grievances
      .filter((g) => g.ward === 'Yelahanka Zone')
      .filter((g) => {
        if (filterCategory !== 'All' && g.category !== filterCategory) return false;
        if (filterWard !== 'All' && g.ward !== filterWard) return false;
        return true;
      });
  }, [grievances, filterCategory, filterWard]);

  const pillStyle = (active: boolean): React.CSSProperties => ({
    background: active ? '#C2410C' : '#FAF9F6',
    border: `1px solid ${active ? '#C2410C' : '#E7E5E4'}`,
    borderRadius: '8px',
    padding: '6px 13px',
    cursor: 'pointer',
    color: active ? '#FFFFFF' : '#44403C',
    fontSize: '12px',
    fontFamily: 'Inter, sans-serif',
    fontWeight: active ? 600 : 500,
    whiteSpace: 'nowrap',
    transition: 'all 0.15s ease',
  });

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 9000,
      background: '#F7F5F0',
      color: '#1C1917',
      overflowY: 'auto',
      display: 'flex',
      flexDirection: 'column',
    }}>
      <div style={{
        padding: '20px 32px',
        borderBottom: '1px solid #E5E0D8',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        background: '#FFFFFF',
        zIndex: 10,
      }}>
        <div>
          <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#C2410C', fontWeight: 700, letterSpacing: '0.18em', marginBottom: '4px' }}>
            JANSEVA // COMMUNITY CIVIC FEED
          </p>
          <h2 style={{ fontSize: '22px', fontWeight: 800, color: '#1C1917', letterSpacing: '-0.02em' }}>
            Public Complaint Wall
          </h2>
        </div>
        <button
          onClick={onClose}
          style={{
            background: '#FFFFFF',
            border: '1px solid #D6D3D1',
            borderRadius: '8px',
            padding: '8px 16px',
            cursor: 'pointer',
            color: '#44403C',
            fontSize: '13px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontFamily: 'Inter, sans-serif',
          }}
        >
          <X size={14} /> Close
        </button>
      </div>

      <div style={{ maxWidth: '1100px', width: '100%', margin: '0 auto', padding: '28px 32px', flex: 1 }}>
        <div style={{
          background: '#FFFFFF',
          border: '1px solid #E5E0D8',
          borderRadius: '12px',
          padding: '18px 20px',
          marginBottom: '26px',
        }}>
          <div style={{ marginBottom: '16px' }}>
            <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#78716C', fontWeight: 700, letterSpacing: '0.16em', marginBottom: '8px' }}>
              FILTER BY CATEGORY
            </p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button onClick={() => setFilterCategory('All')} style={pillStyle(filterCategory === 'All')}>All</button>
              {CATEGORIES.map((c) => (
                <button key={c} onClick={() => setFilterCategory(c)} style={pillStyle(filterCategory === c)}>{c}</button>
              ))}
            </div>
          </div>

          <div style={{ borderTop: '1px solid #F0EDE6', paddingTop: '14px' }}>
            <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#78716C', fontWeight: 700, letterSpacing: '0.16em', marginBottom: '8px' }}>
              FILTER BY WARD
            </p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button onClick={() => setFilterWard('All')} style={pillStyle(filterWard === 'All')}>All</button>
              {BENGALURU_WARDS.map((w) => (
                <button key={w} onClick={() => setFilterWard(w)} style={pillStyle(filterWard === w)}>{w}</button>
              ))}
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '60px 20px',
            background: '#FFFFFF',
            border: '1px solid #E5E0D8',
            borderRadius: '12px',
          }}>
            <p style={{ fontSize: '14px', color: '#78716C' }}>No complaints match the current filters.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
            {filtered.map((g) => (
              <FeedCard
                key={g.id}
                g={g}
                isUpvoted={!!upvotedIds[g.id]}
                isBusy={!!busyIds[g.id]}
                onToggleUpvote={handleToggleUpvote}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
