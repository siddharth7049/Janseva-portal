import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Grievance } from '@/lib/types';

interface WardHeatmapProps {
  grievances: Grievance[];
}

const YELAHANKA_CENTER: L.LatLngExpression = [13.1007, 77.5963];
const ZONE_RADIUS_M = 5500;

const URGENCY_COLORS: Record<string, string> = {
  Critical: '#f87171',
  High: '#fb923c',
  Moderate: '#fbbf24',
  Low: '#4ade80',
};

export default function WardHeatmap({ grievances }: WardHeatmapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.CircleMarker[]>([]);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;
    const map = L.map(mapRef.current, { zoomControl: false }).setView(YELAHANKA_CENTER, 13);
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    L.circle(YELAHANKA_CENTER, { radius: ZONE_RADIUS_M, color: 'rgba(6,182,212,0.35)', weight: 1.5, opacity: 0.5, fillColor: '#06B6D4', fillOpacity: 0.04 }).addTo(map);
    L.marker(YELAHANKA_CENTER, {
      icon: L.divIcon({ className: 'ward-label', html: '<span>Yelahanka Zone</span>', iconSize: [140, 18] }),
      interactive: false,
    }).addTo(map);

    mapInstanceRef.current = map;
    return () => { map.remove(); mapInstanceRef.current = null; };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    grievances.forEach((g) => {
      if (g.latitude === null || g.longitude === null) return;
      const color = URGENCY_COLORS[g.urgency] ?? '#8E9196';
      const isActive = g.status === 'Pending' || g.status === 'In Progress' || g.status === 'Pending Verification';
      const radius = g.urgency === 'Critical' ? 10 : g.urgency === 'High' ? 8 : 6;
      const marker = L.circleMarker([g.latitude, g.longitude], {
        radius,
        color,
        weight: 2,
        fillColor: color,
        fillOpacity: isActive ? 0.55 : 0.15,
        opacity: isActive ? 0.9 : 0.3,
      }).addTo(map);

      marker.bindPopup(
        `<div style="font-family:Inter,sans-serif;min-width:180px">
          <div style="font-family:JetBrains Mono,monospace;font-size:10px;color:#8E9196;letter-spacing:0.08em;margin-bottom:4px">${g.tracking_id}</div>
          <div style="font-weight:600;color:#fff;font-size:13px;margin-bottom:4px">${g.category}</div>
          <div style="font-size:12px;color:#8E9196;margin-bottom:6px">${g.ward}</div>
          <div style="display:flex;gap:8px;align-items:center">
            <span style="background:${color}22;color:${color};padding:2px 6px;border-radius:3px;font-size:11px;font-weight:600">${g.urgency} · ${g.urgency_score}</span>
            <span style="font-size:11px;color:#8E9196">${g.status}</span>
          </div>
        </div>`
      );
      markersRef.current.push(marker);
    });
  }, [grievances]);

  const legendItems = [
    { color: '#f87171', label: 'Critical' },
    { color: '#fb923c', label: 'High' },
    { color: '#fbbf24', label: 'Moderate' },
    { color: '#4ade80', label: 'Low' },
  ];

  return (
    <div style={{ position: 'relative' }}>
      <div ref={mapRef} style={{ height: '500px', width: '100%', borderRadius: '6px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }} />
      <div style={{
        position: 'absolute', top: '14px', left: '14px', zIndex: 1000,
        background: 'rgba(13,14,16,0.9)', border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: '5px', padding: '12px 16px', backdropFilter: 'blur(8px)',
      }}>
        <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '9px', color: 'rgba(255,255,255,0.25)', letterSpacing: '0.16em', marginBottom: '8px' }}>URGENCY LEGEND</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {legendItems.map((l) => (
            <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: l.color, flexShrink: 0 }} />
              <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.6)' }}>{l.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
