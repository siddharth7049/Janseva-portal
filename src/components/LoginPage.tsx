import { useState, useCallback } from 'react';
import {
  ArrowLeft, KeyRound, ShieldCheck, Eye, EyeOff, Loader2,
  Shield, ChevronDown, Mail, AlertCircle,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
import type { AdminRole } from '@/lib/types';

const ROLES: AdminRole[] = ['Super Admin', 'Department Head', 'Field Officer'];

const DEMO_ADMIN: Record<AdminRole, { email: string; password: string }> = {
  'Super Admin': { email: 'admin@janseva.gov.in', password: 'admin123' },
  'Department Head': { email: 'dept.head@janseva.gov.in', password: 'dept123' },
  'Field Officer': { email: 'field.officer@janseva.gov.in', password: 'field123' },
};

export default function LoginPage({ onClose }: { onClose: () => void }) {
  const { setView, loginAdmin } = useApp();

  // Admin state
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<AdminRole>('Super Admin');
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);

  const handleAdminLogin = useCallback(() => {
    setAdminError('');
    if (!adminEmail.trim() || !adminPassword.trim()) {
      setAdminError('Please enter your Admin ID and password.');
      return;
    }
    setAdminLoading(true);
    setTimeout(() => {
      setAdminLoading(false);
      const demo = DEMO_ADMIN[role];
      if (
        adminEmail.trim().toLowerCase() === demo.email &&
        adminPassword === demo.password
      ) {
        loginAdmin(adminEmail.trim(), role);
        setView('admin');
      } else {
        setAdminError('Invalid credentials. Use the demo admin button for quick access.');
      }
    }, 800);
  }, [adminEmail, adminPassword, role, loginAdmin, setView]);

  const handleDemoAdmin = useCallback(() => {
    const demo = DEMO_ADMIN[role];
    setAdminEmail(demo.email);
    setAdminPassword(demo.password);
    setAdminError('');
    setAdminLoading(true);
    setTimeout(() => {
      setAdminLoading(false);
      loginAdmin(demo.email, role);
      setView('admin');
    }, 600);
  }, [role, loginAdmin, setView]);

  const inputBase: React.CSSProperties = {
    width: '100%',
    background: 'rgba(255,255,255,0.7)',
    border: '1px solid rgba(200,210,235,0.5)',
    borderRadius: '10px',
    padding: '13px 14px',
    color: '#1A2238',
    fontSize: '14px',
    outline: 'none',
    transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
    fontFamily: 'Inter, sans-serif',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '11px',
    fontFamily: 'JetBrains Mono, monospace',
    letterSpacing: '0.14em',
    color: '#6B7494',
    marginBottom: '8px',
    textTransform: 'uppercase',
    fontWeight: 600,
  };

  const primaryBtn = (disabled: boolean): React.CSSProperties => ({
    background: disabled ? 'rgba(200,210,235,0.3)' : 'linear-gradient(135deg, #06B6D4, #0891B2)',
    color: disabled ? '#A3AAC2' : '#fff',
    border: 'none',
    borderRadius: '10px',
    padding: '13px 24px',
    fontSize: '14px',
    fontWeight: 600,
    cursor: disabled ? 'not-allowed' : 'pointer',
    fontFamily: 'Inter, sans-serif',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    width: '100%',
    boxShadow: disabled ? 'none' : '0 4px 16px rgba(6,182,212,0.25)',
    transition: 'all 0.2s',
  });

  const secondaryBtn: React.CSSProperties = {
    background: 'rgba(255,255,255,0.6)',
    border: '1px solid rgba(200,210,235,0.4)',
    borderRadius: '10px',
    padding: '11px 16px',
    color: '#2D3654',
    fontSize: '13px',
    cursor: 'pointer',
    fontFamily: 'Inter, sans-serif',
    fontWeight: 500,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '7px',
    width: '100%',
    transition: 'all 0.2s',
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 20px',
      }}
    >
      <div className="glass-blobs">
        <div className="glass-blob glass-blob-1" />
        <div className="glass-blob glass-blob-2" />
        <div className="glass-blob glass-blob-3" />
      </div>

      <div
        className="glass-card animate-fade-slide-up"
        style={{
          width: '100%',
          maxWidth: '460px',
          padding: '36px 36px 32px',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <button
          onClick={onClose}
          style={{
            background: 'rgba(255,255,255,0.5)',
            border: '1px solid rgba(200,210,235,0.4)',
            borderRadius: '8px',
            padding: '6px 12px',
            color: '#6B7494',
            fontSize: '12px',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontFamily: 'Inter, sans-serif',
            fontWeight: 500,
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = '#1A2238'; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = '#6B7494'; }}
        >
          <ArrowLeft size={13} /> Back to Home
        </button>

        <div style={{ marginTop: '20px', marginBottom: '24px', textAlign: 'center' }}>
          <div
            style={{
              width: '52px', height: '52px', borderRadius: '14px',
              background: 'linear-gradient(135deg, #06B6D4, #3B82F6)',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              marginBottom: '14px',
              boxShadow: '0 6px 20px rgba(6,182,212,0.3)',
            }}
          >
            <ShieldCheck size={26} color="#fff" />
          </div>
          <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#06B6D4', letterSpacing: '0.18em', marginBottom: '6px', fontWeight: 600 }}>
            JANSEVA // ADMIN CONSOLE
          </p>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#1A2238', letterSpacing: '-0.02em', marginBottom: '6px' }}>
            Admin Console Sign In
          </h1>
          <p style={{ fontSize: '13px', color: '#6B7494', lineHeight: 1.6 }}>
            Authorized personnel only — citizens can file and track grievances directly from the home page.
          </p>
        </div>

        {/* ============ ADMIN FLOW ============ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Role Selector */}
          <div style={{ position: 'relative' }}>
            <label style={labelStyle}>Administrative Role</label>
            <button
              type="button"
              onClick={() => setRoleMenuOpen(!roleMenuOpen)}
              style={{
                ...inputBase,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                textAlign: 'left',
                fontWeight: 500,
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Shield size={15} color="#06B6D4" />
                {role}
              </span>
              <ChevronDown size={15} color="#6B7494" />
            </button>
            {roleMenuOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  marginTop: '6px',
                  background: '#fff',
                  border: '1px solid rgba(200,210,235,0.6)',
                  borderRadius: '10px',
                  boxShadow: '0 10px 25px rgba(26,34,56,0.12)',
                  zIndex: 20,
                  overflow: 'hidden',
                }}
              >
                {ROLES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setRole(r);
                      setRoleMenuOpen(false);
                      setAdminError('');
                    }}
                    style={{
                      width: '100%',
                      padding: '11px 14px',
                      border: 'none',
                      background: role === r ? 'rgba(6,182,212,0.08)' : 'transparent',
                      color: role === r ? '#0891B2' : '#1A2238',
                      fontSize: '13px',
                      fontWeight: role === r ? 600 : 500,
                      textAlign: 'left',
                      cursor: 'pointer',
                      fontFamily: 'Inter, sans-serif',
                    }}
                  >
                    {r}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label style={labelStyle}>Admin ID / Email</label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} color="#A3AAC2" style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="email"
                style={{ ...inputBase, paddingLeft: '38px' }}
                placeholder={DEMO_ADMIN[role].email}
                value={adminEmail}
                onChange={(e) => { setAdminEmail(e.target.value); setAdminError(''); }}
                onFocus={(e) => { e.target.style.borderColor = '#06B6D4'; }}
                onBlur={(e) => { e.target.style.borderColor = 'rgba(200,210,235,0.5)'; }}
              />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Password</label>
            <div style={{ position: 'relative' }}>
              <KeyRound size={16} color="#A3AAC2" style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                style={{ ...inputBase, paddingLeft: '38px', paddingRight: '42px' }}
                placeholder="Enter your password"
                value={adminPassword}
                onChange={(e) => { setAdminPassword(e.target.value); setAdminError(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter') handleAdminLogin(); }}
                onFocus={(e) => { e.target.style.borderColor = '#06B6D4'; }}
                onBlur={(e) => { e.target.style.borderColor = 'rgba(200,210,235,0.5)'; }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#A3AAC2',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {adminError && (
            <div style={{
              background: 'rgba(244,63,94,0.08)',
              border: '1px solid rgba(244,63,94,0.22)',
              borderRadius: '10px',
              padding: '10px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}>
              <AlertCircle size={15} color="#F43F5E" />
              <p style={{ fontSize: '12px', color: '#F43F5E', fontFamily: 'Inter, sans-serif', fontWeight: 500 }}>
                {adminError}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleAdminLogin}
            disabled={adminLoading}
            style={primaryBtn(adminLoading)}
          >
            {adminLoading ? <Loader2 size={16} className="animate-spin" /> : <Shield size={16} />}
            {adminLoading ? 'Signing In...' : 'Sign In to Admin Console'}
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '2px 0' }}>
            <div style={{ flex: 1, height: '1px', background: 'rgba(200,210,235,0.4)' }} />
            <span style={{ fontSize: '11px', color: '#A3AAC2', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.1em' }}>OR</span>
            <div style={{ flex: 1, height: '1px', background: 'rgba(200,210,235,0.4)' }} />
          </div>

          <button
            type="button"
            onClick={handleDemoAdmin}
            disabled={adminLoading}
            style={secondaryBtn}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.85)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.6)'; }}
          >
            <ShieldCheck size={14} color="#06B6D4" /> Quick Demo ({role})
          </button>
        </div>
      </div>
    </div>
  );
}
