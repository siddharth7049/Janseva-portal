import { useRef, useState, useCallback } from 'react';
import { ImageIcon, AlertCircle, Clock, CheckCircle, FileText } from 'lucide-react';
import type { Grievance } from '@/lib/types';

interface BeforeAfterViewerProps {
  grievance: Grievance;
  onExportCertificate?: (g: Grievance) => void;
}

function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export default function BeforeAfterViewer({ grievance, onExportCertificate }: BeforeAfterViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [sliderPct, setSliderPct] = useState(50);
  const [dragging, setDragging] = useState(false);

  const hasBefore = !!grievance.image_url;
  const hasAfter = !!grievance.resolution_proof_url;
  const showSlider = hasBefore && hasAfter;

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSliderPct(Math.max(0, Math.min(100, pct)));
  }, []);

  if (!hasBefore && !hasAfter) {
    return (
      <div style={{ marginBottom: '28px' }}>
        <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#A3AAC2', letterSpacing: '0.16em', marginBottom: '14px' }}>
          RESOLUTION VISUALIZER
        </p>
        <div style={{
          background: 'rgba(255,255,255,0.6)',
          border: '1px solid rgba(200,210,235,0.4)',
          borderRadius: '10px',
          padding: '24px 20px',
          textAlign: 'center',
        }}>
          <AlertCircle size={22} color="#A3AAC2" style={{ margin: '0 auto 10px' }} />
          <p style={{ fontSize: '13px', color: '#6B7494' }}>
            No photo evidence available for this grievance.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ marginBottom: '28px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
        <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#A3AAC2', letterSpacing: '0.16em' }}>
          RESOLUTION VISUALIZER
        </p>
        {onExportCertificate && (grievance.status === 'Resolved' || grievance.status === 'Pending Verification') && (
          <button
            onClick={() => onExportCertificate(grievance)}
            style={{
              background: 'rgba(6,182,212,0.1)',
              border: '1px solid rgba(6,182,212,0.3)',
              borderRadius: '8px',
              padding: '6px 12px',
              cursor: 'pointer',
              color: '#0891B2',
              fontSize: '11px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontFamily: 'Inter, sans-serif',
              fontWeight: 600,
            }}
          >
            <FileText size={12} /> Resolution Certificate
          </button>
        )}
      </div>

      {showSlider ? (
        <div
          ref={containerRef}
          onPointerDown={(e) => { setDragging(true); updateFromClientX(e.clientX); }}
          onPointerMove={(e) => { if (dragging) updateFromClientX(e.clientX); }}
          onPointerUp={() => setDragging(false)}
          onPointerLeave={() => setDragging(false)}
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '16 / 10',
            borderRadius: '10px',
            overflow: 'hidden',
            cursor: dragging ? 'grabbing' : 'ew-resize',
            userSelect: 'none',
          }}
        >
          <img src={grievance.resolution_proof_url!} alt="After" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
          <div style={{ position: 'absolute', inset: 0, width: `${sliderPct}%`, overflow: 'hidden' }}>
            <img src={grievance.image_url!} alt="Before" style={{ position: 'absolute', inset: 0, width: containerRef.current?.clientWidth ?? '100%', height: '100%', objectFit: 'cover', maxWidth: 'none' }} />
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
          <div style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid rgba(200,210,235,0.4)', background: '#fff' }}>
            {hasBefore ? (
              <img src={grievance.image_url!} alt="Before" style={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'cover' }} />
            ) : (
              <div style={{ aspectRatio: '16 / 10', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ImageIcon size={20} color="#A3AAC2" /></div>
            )}
            <div style={{ padding: '10px 12px', fontSize: '11px', color: '#6B7494' }}>
              <Clock size={10} style={{ display: 'inline', marginRight: '4px' }} /> {formatTimestamp(grievance.created_at)}
            </div>
          </div>
          <div style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid rgba(200,210,235,0.4)', background: '#fff' }}>
            {hasAfter ? (
              <img src={grievance.resolution_proof_url!} alt="After" style={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'cover' }} />
            ) : (
              <div style={{ aspectRatio: '16 / 10', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ImageIcon size={20} color="#A3AAC2" /></div>
            )}
            <div style={{ padding: '10px 12px', fontSize: '11px', color: '#6B7494' }}>
              <CheckCircle size={10} style={{ display: 'inline', marginRight: '4px' }} /> {grievance.status}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
