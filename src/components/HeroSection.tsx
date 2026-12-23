import ParticleCanvas from '@/components/ParticleCanvas';
import { useApp } from '@/store/AppContext';
import { Search, FileText, Activity, ArrowRight, LogIn, MessageSquare } from 'lucide-react';
import { useState } from 'react';

export default function HeroSection() {
  const { setView, grievances, setActiveTrackingId } = useApp();
  const [trackInput, setTrackInput] = useState('');

  const handleTrack = () => {
    const id = trackInput.trim();
    if (id) {
      setActiveTrackingId(id.toUpperCase().startsWith('JSV') ? id.toUpperCase() : `JSV-${id}`);
      setView('track');
    } else {
      setView('track');
    }
  };

  const scrollToChat = () => {
    const el = document.getElementById('citizen-chat');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const activeCount = grievances.filter((g) => g.status !== 'Resolved').length;
  const resolvedCount = grievances.filter((g) => g.status === 'Resolved').length;
  const criticalCount = grievances.filter((g) => g.urgency === 'Critical').length;

  const stats = [
    { label: 'Active Complaints', value: activeCount, color: '#FBBF24', bg: 'rgba(251,191,36,0.12)' },
    { label: 'Critical', value: criticalCount, color: '#F43F5E', bg: 'rgba(244,63,94,0.12)' },
    { label: 'Resolved', value: resolvedCount, color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
    { label: 'Total Filed', value: grievances.length, color: '#06B6D4', bg: 'rgba(6,182,212,0.12)' },
  ];

  return (
    <section
      className="relative min-h-screen flex flex-col"
      style={{ background: 'transparent' }}
    >
      <ParticleCanvas />

      <nav
        className="relative flex items-center justify-between px-6 md:px-10 pt-6 pb-0"
        style={{ zIndex: 10 }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-2.5 h-2.5 rounded-full"
            style={{ background: '#06B6D4', boxShadow: '0 0 12px rgba(6,182,212,0.5)' }}
          />
          <span
            className="font-mono text-xs tracking-widest uppercase"
            style={{ color: '#1A2238', letterSpacing: '0.22em', fontWeight: 600 }}
          >
            JanSeva — JSV/2026
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span
            className="text-sm cursor-pointer transition-colors duration-200 hidden sm:inline"
            style={{ color: '#6B7494', fontWeight: 500 }}
            onMouseEnter={(e) => ((e.target as HTMLElement).style.color = '#1A2238')}
            onMouseLeave={(e) => ((e.target as HTMLElement).style.color = '#6B7494')}
            onClick={() => setView('feed')}
          >
            Civic Feed
          </span>
          <span
            className="text-sm cursor-pointer transition-colors duration-200 hidden sm:inline-flex items-center gap-1.5"
            style={{ color: '#6B7494', fontWeight: 500 }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = '#1A2238')}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = '#6B7494')}
            onClick={scrollToChat}
          >
            <MessageSquare size={14} />
            Citizen Chat
          </span>
          <span
            className="text-sm cursor-pointer transition-all duration-200"
            style={{
              color: '#1A2238',
              fontWeight: 600,
              padding: '8px 16px',
              border: '1px solid rgba(255,255,255,0.9)',
              borderRadius: '10px',
              background: 'rgba(255,255,255,0.6)',
              backdropFilter: 'blur(12px)',
              boxShadow: '0 2px 12px rgba(26,34,56,0.06)',
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
            }}
            onClick={() => setView('login')}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.85)';
              (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 20px rgba(26,34,56,0.12)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.6)';
              (e.currentTarget as HTMLElement).style.boxShadow = '0 2px 12px rgba(26,34,56,0.06)';
            }}
          >
            <LogIn size={14} /> Sign In
          </span>
        </div>
      </nav>

      <div
        className="relative flex-1 flex flex-col justify-center px-6 md:px-16 lg:px-24"
        style={{ zIndex: 10, paddingTop: '50px', paddingBottom: '140px' }}
      >
        <div style={{ maxWidth: '920px' }}>
          <div className="animate-fade-slide-up mb-10" style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="glass-card"
                style={{ padding: '20px 28px', borderRadius: '14px', minWidth: '140px' }}
              >
                <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#6B7494', letterSpacing: '0.14em', marginBottom: '6px', fontWeight: 600 }}>
                  {stat.label.toUpperCase()}
                </p>
                <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '32px', fontWeight: 800, color: stat.color, letterSpacing: '-0.03em' }}>
                  {String(stat.value).padStart(2, '0')}
                </p>
              </div>
            ))}
          </div>

          <p className="section-label animate-fade-slide-up mb-5" style={{ color: '#06B6D4' }}>
            Smart Citizen Grievance Registration & Tracking System
          </p>

          <h1
            className="animate-fade-slide-up-delay-1"
            style={{
              fontSize: 'clamp(2rem, 5vw, 4.5rem)',
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
              color: '#1A2238',
              marginBottom: '20px',
            }}
          >
            JanSeva: The Digital
            <br />
            <span style={{ background: 'linear-gradient(135deg, #06B6D4, #3B82F6, #FB923C)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              Bridge for Civic Voice.
            </span>
          </h1>

          <p
            className="animate-fade-slide-up-delay-2"
            style={{
              fontSize: '16px',
              fontWeight: 400,
              lineHeight: 1.75,
              color: '#6B7494',
              maxWidth: '540px',
              marginBottom: '36px',
            }}
          >
            A multilingual web platform built to give human voices a transparent,
            automated route to civic resolution.
          </p>

          <div
            className="animate-fade-slide-up-delay-3"
            style={{
              display: 'flex',
              gap: '8px',
              marginBottom: '24px',
              maxWidth: '540px',
              background: 'rgba(255,255,255,0.6)',
              backdropFilter: 'blur(16px)',
              border: '1px solid rgba(255,255,255,0.9)',
              borderRadius: '12px',
              padding: '6px 6px 6px 16px',
              boxShadow: '0 4px 20px rgba(26,34,56,0.06)',
            }}
          >
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Search size={16} color="#A3AAC2" />
              <input
                type="text"
                placeholder="Enter tracking ID (e.g. JSV-2026-0001)..."
                value={trackInput}
                onChange={(e) => setTrackInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleTrack()}
                style={{
                  flex: 1, background: 'none', border: 'none', outline: 'none',
                  color: '#1A2238', fontSize: '14px', fontFamily: 'JetBrains Mono, monospace',
                  padding: '10px 0', letterSpacing: '0.02em',
                }}
              />
            </div>
            <button
              onClick={handleTrack}
              style={{
                background: 'linear-gradient(135deg, #06B6D4, #0891B2)',
                color: '#fff', border: 'none',
                borderRadius: '8px', padding: '0 22px', fontSize: '14px',
                fontWeight: 600, cursor: 'pointer', fontFamily: 'Inter, sans-serif',
                whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '6px',
                boxShadow: '0 2px 12px rgba(6,182,212,0.25)',
                transition: 'all 0.2s',
              }}
            >
              Track <ArrowRight size={15} />
            </button>
          </div>

          <div className="animate-fade-slide-up-delay-3 flex flex-col sm:flex-row gap-3">
            <button className="glass-btn glass-btn-primary group" onClick={() => setView('file')}>
              <FileText size={18} />
              <span>File a Grievance</span>
              <span style={{ fontSize: '18px', transition: 'transform 0.3s ease' }} className="group-hover:translate-x-1">
                →
              </span>
            </button>
            <button className="glass-btn group" onClick={() => setView('track')}>
              <Activity size={18} />
              <span>Live System Tracking</span>
              <span style={{ fontSize: '18px', transition: 'transform 0.3s ease' }} className="group-hover:translate-x-1">
                →
              </span>
            </button>
          </div>
        </div>
      </div>

      <div
        className="animate-fade-slide-up-delay-4 absolute bottom-0 left-0 right-0"
        style={{
          zIndex: 10,
          background: 'rgba(255,255,255,0.65)',
          backdropFilter: 'blur(16px)',
          borderTop: '1px solid rgba(255,255,255,0.9)',
          padding: '13px 0',
        }}
      >
        <div className="ticker-wrap">
          <div className="ticker-inner">
            {grievances.slice(0, 8).map((g) => (
              <span
                key={g.id}
                className="font-mono"
                style={{
                  fontSize: '11px',
                  color: '#6B7494',
                  marginRight: '60px',
                  whiteSpace: 'nowrap',
                }}
              >
                <span style={{ color: g.urgency === 'Critical' ? '#F43F5E' : g.urgency === 'High' ? '#FB923C' : '#A3AAC2', marginRight: '10px', fontWeight: 600 }}>
                  [{g.tracking_id}]
                </span>
                {g.category} — {g.ward}
                <span style={{ color: g.urgency === 'Critical' ? '#F43F5E' : g.urgency === 'High' ? '#FB923C' : g.urgency === 'Moderate' ? '#FBBF24' : '#10B981', marginLeft: '8px' }}>
                  ● {g.urgency}
                </span>
                <span style={{ color: '#D1D5E8', marginLeft: '60px' }}>•</span>
              </span>
            ))}
            {grievances.length === 0 && (
              <span className="font-mono" style={{ fontSize: '11px', color: '#A3AAC2', marginRight: '60px' }}>
                LOADING LIVE GRIEVANCE FEED...
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
