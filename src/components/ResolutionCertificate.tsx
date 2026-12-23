import { X, Printer, ShieldCheck, Award } from 'lucide-react';
import type { Grievance, AuditEntry } from '@/lib/types';

interface ResolutionCertificateProps {
  grievance: Grievance;
  auditLog?: AuditEntry[];
  onClose: () => void;
}

export default function ResolutionCertificate({ grievance, onClose }: ResolutionCertificateProps) {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 10000,
      background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '20px', overflowY: 'auto',
    }}>
      <div style={{ maxWidth: '720px', width: '100%', background: '#fff', borderRadius: '12px', padding: '36px', color: '#1A2238' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShieldCheck size={24} color="#06B6D4" />
            <strong style={{ fontSize: '18px' }}>JANSEVA OFFICIAL RESOLUTION CERTIFICATE</strong>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={() => window.print()} style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Printer size={14} /> Print
            </button>
            <button onClick={onClose} style={{ padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', cursor: 'pointer' }}>
              <X size={16} />
            </button>
          </div>
        </div>
        <div style={{ textAlign: 'center', padding: '20px 0', borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0', marginBottom: '20px' }}>
          <Award size={32} color="#06B6D4" style={{ margin: '0 auto 8px' }} />
          <p style={{ fontSize: '15px', lineHeight: 1.7 }}>
            This certifies that Grievance <strong>{grievance.tracking_id}</strong> filed by <strong>{grievance.full_name}</strong> under <strong>{grievance.category}</strong> has been handled by <strong>{grievance.department}</strong>.
          </p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '13px' }}>
          <div><strong>Ward:</strong> {grievance.ward}</div>
          <div><strong>Status:</strong> {grievance.status}</div>
          <div><strong>Officer:</strong> {grievance.assigned_officer || 'Department Head'}</div>
          <div><strong>SLA Target:</strong> {grievance.sla_days} days</div>
        </div>
      </div>
    </div>
  );
}
