import { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { X, Phone, Mail, User, MapPin, ImageOff, ZoomIn, FileText } from 'lucide-react';
import type { Grievance } from '@/lib/types';

const INK = '#1A2238';
const INK_SOFT = '#2D3654';
const INK_MUTED = '#6B7494';
const INK_FAINT = '#A3AAC2';
const GLASS_BORDER = 'rgba(200,210,235,0.4)';

function MiniMap({ latitude, longitude, trackingId }: { latitude: number; longitude: number; trackingId: string }) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;
    const map = L.map(mapRef.current, { zoomControl: false }).setView([latitude, longitude], 16);
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    L.circleMarker([latitude, longitude], {
      radius: 9,
      color: '#06B6D4',
      weight: 3,
      fillColor: '#06B6D4',
      fillOpacity: 0.85,
    })
      .bindPopup(`<div style="font-family:Inter,sans-serif;font-size:12px;font-weight:600">${trackingId}</div>`)
      .addTo(map);
    mapInstanceRef.current = map;
    const invalidate = () => map.invalidateSize();
    const t1 = setTimeout(invalidate, 150);
    const t2 = setTimeout(invalidate, 450);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [latitude, longitude, trackingId]);

  return (
    <div
      ref={mapRef}
      style={{
        height: '240px',
        width: '100%',
        borderRadius: '12px',
        overflow: 'hidden',
        border: `1px solid ${GLASS_BORDER}`,
      }}
    />
  );
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', gap: '14px', paddingBottom: '10px', borderBottom: '1px solid rgba(200,210,235,0.25)' }}>
      <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: INK_FAINT, letterSpacing: '0.12em', minWidth: '110px', paddingTop: '2px', textTransform: 'uppercase', fontWeight: 600 }}>
        {label}
      </span>
      <span style={{ fontSize: '13px', color: INK, fontWeight: 500, flex: 1 }}>{value}</span>
    </div>
  );
}

export default function GrievanceDetailModal({ grievance, onClose }: { grievance: Grievance; onClose: () => void }) {
  const [lightbox, setLightbox] = useState(false);
  const hasCoords = grievance.latitude !== null && grievance.longitude !== null;

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 10000,
        background: 'rgba(26,34,56,0.15)', backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px',
        overflowY: 'auto',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        style={{
          background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(24px)',
          border: '1px solid rgba(255,255,255,0.95)',
          borderRadius: '20px', width: '100%', maxWidth: '720px',
          maxHeight: '92vh', overflowY: 'auto', position: 'relative',
          boxShadow: '0 16px 48px rgba(26,34,56,0.15)',
        }}
      >
        <div
          style={{
            padding: '22px 28px', borderBottom: `1px solid ${GLASS_BORDER}`,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            position: 'sticky', top: 0,
            background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(24px)',
            zIndex: 10, borderRadius: '20px 20px 0 0',
          }}
        >
          <div>
            <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#06B6D4', letterSpacing: '0.18em', marginBottom: '4px', fontWeight: 600 }}>
              JANSEVA // COMPLAINT DETAIL
            </p>
            <h2 style={{ fontSize: '18px', fontWeight: 800, color: INK, letterSpacing: '-0.01em' }}>
              {grievance.tracking_id} — {grievance.category}
            </h2>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'rgba(255,255,255,0.6)', border: `1px solid ${GLASS_BORDER}`, borderRadius: '8px', padding: '6px', cursor: 'pointer', color: INK_MUTED, display: 'flex' }}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: '24px 28px 32px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
          <section>
            <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#06B6D4', letterSpacing: '0.16em', marginBottom: '10px', fontWeight: 700 }}>
              CITIZEN CONTACT
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', color: INK, fontWeight: 600 }}>
                <User size={15} color="#06B6D4" /> {grievance.full_name}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                {grievance.email && (
                  <a
                    href={`mailto:${grievance.email}`}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: '7px',
                      background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.25)',
                      borderRadius: '8px', padding: '8px 14px', cursor: 'pointer',
                      color: '#0891B2', fontSize: '13px', fontWeight: 600,
                      fontFamily: 'JetBrains Mono, monospace', textDecoration: 'none',
                    }}
                  >
                    <Mail size={13} /> {grievance.email}
                  </a>
                )}
              </div>
            </div>
          </section>

          <section>
            <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#06B6D4', letterSpacing: '0.16em', marginBottom: '10px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FileText size={12} /> FULL COMPLAINT DESCRIPTION
            </p>
            <div style={{ background: 'rgba(255,255,255,0.7)', border: `1px solid ${GLASS_BORDER}`, borderRadius: '12px', padding: '16px' }}>
              <p style={{ fontSize: '13.5px', color: INK_SOFT, lineHeight: 1.7, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {grievance.description}
              </p>
            </div>
          </section>

          <section>
            <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#06B6D4', letterSpacing: '0.16em', marginBottom: '10px', fontWeight: 700 }}>
              PROBLEM LOCATION
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <DetailRow label="Address / Landmark" value={grievance.location_text || '—'} />
              <DetailRow label="Zone" value={grievance.ward || '—'} />
              <DetailRow
                label="Coordinates"
                value={hasCoords ? (
                  <span style={{ fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.03em' }}>
                    {grievance.latitude!.toFixed(5)}, {grievance.longitude!.toFixed(5)}
                  </span>
                ) : 'Not pinned'}
              />
              {hasCoords ? (
                <MiniMap latitude={grievance.latitude!} longitude={grievance.longitude!} trackingId={grievance.tracking_id} />
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '14px 16px', background: 'rgba(255,255,255,0.5)', border: `1px dashed ${GLASS_BORDER}`, borderRadius: '10px', color: INK_FAINT, fontSize: '12px' }}>
                  <MapPin size={14} /> No map pin was dropped for this complaint.
                </div>
              )}
            </div>
          </section>

          <section>
            <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#06B6D4', letterSpacing: '0.16em', marginBottom: '10px', fontWeight: 700 }}>
              CITIZEN-UPLOADED EVIDENCE
            </p>
            {grievance.image_url ? (
              <div style={{ position: 'relative' }}>
                <img
                  src={grievance.image_url}
                  alt={`Evidence for ${grievance.tracking_id}`}
                  onClick={() => setLightbox(true)}
                  style={{
                    width: '100%', maxHeight: '300px', objectFit: 'cover',
                    borderRadius: '12px', border: `1px solid ${GLASS_BORDER}`,
                    cursor: 'zoom-in',
                  }}
                />
                <span
                  style={{
                    position: 'absolute', bottom: '10px', right: '10px',
                    display: 'inline-flex', alignItems: 'center', gap: '5px',
                    background: 'rgba(26,34,56,0.75)', color: '#fff',
                    borderRadius: '6px', padding: '5px 10px',
                    fontSize: '11px', fontFamily: 'Inter, sans-serif', fontWeight: 500,
                    pointerEvents: 'none',
                  }}
                >
                  <ZoomIn size={12} /> Click to enlarge
                </span>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '14px 16px', background: 'rgba(255,255,255,0.5)', border: `1px dashed ${GLASS_BORDER}`, borderRadius: '10px', color: INK_FAINT, fontSize: '12px' }}>
                <ImageOff size={14} /> No photo attached to this complaint.
              </div>
            )}
          </section>

          <section>
            <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#06B6D4', letterSpacing: '0.16em', marginBottom: '10px', fontWeight: 700 }}>
              ROUTING
            </p>
            <DetailRow label="Department" value={grievance.department} />
            <div style={{ paddingBottom: '10px' }} />
            <DetailRow label="Urgency" value={`${grievance.urgency} · ${grievance.urgency_score}/100 · SLA ${grievance.sla_days} days`} />
          </section>
        </div>
      </div>

      {lightbox && grievance.image_url && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 11000,
            background: 'rgba(13,14,16,0.9)', backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px',
            cursor: 'zoom-out',
          }}
          onClick={() => setLightbox(false)}
        >
          <img
            src={grievance.image_url}
            alt={`Evidence for ${grievance.tracking_id} — enlarged`}
            style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: '12px' }}
          />
        </div>
      )}
    </div>
  );
}
