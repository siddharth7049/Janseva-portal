export default function Footer() {
  return (
    <footer
      style={{
        background: 'rgba(255,255,255,0.5)',
        backdropFilter: 'blur(16px)',
        borderTop: '1px solid rgba(255,255,255,0.9)',
        padding: '40px 40px',
      }}
    >
      <div
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '20px',
        }}
      >
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-4">
            <span
              className="font-mono"
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: '#1A2238',
                letterSpacing: '0.12em',
              }}
            >
              JANSEVA © 2026—2027
            </span>
            <span
              style={{
                width: '1px',
                height: '12px',
                background: '#D1D5E8',
                display: 'inline-block',
              }}
            />
            <span
              className="font-mono"
              style={{
                fontSize: '11px',
                color: '#A3AAC2',
                letterSpacing: '0.1em',
              }}
            >
              Academic Engineering Project Platform
            </span>
          </div>
          <p
            className="font-mono"
            style={{
              fontSize: '10px',
              color: '#A3AAC2',
              letterSpacing: '0.08em',
            }}
          >
            Smart Citizen Grievance Registration & Tracking System — JSV/2026
          </p>
        </div>

        <div>
          <p
            className="font-mono"
            style={{
              fontSize: '10px',
              color: '#A3AAC2',
              letterSpacing: '0.15em',
              marginBottom: '6px',
              textAlign: 'right',
              fontWeight: 600,
            }}
          >
            ENG MEMBERS
          </p>
          <p
            className="font-mono"
            style={{
              fontSize: '11.5px',
              color: '#2D3654',
              letterSpacing: '0.04em',
              textAlign: 'right',
              fontWeight: 500,
            }}
          >
            Siddharth Jha (Lead) · Vedant Kashikar · Himesh Chaurasia · Musaib Ashraf · Aishwarya Kumari Rauniyar
          </p>
        </div>
      </div>
    </footer>
  );
}
