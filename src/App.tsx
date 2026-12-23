import { AppProvider, useApp } from '@/store/AppContext';
import HeroSection from '@/components/HeroSection';
import OverviewSection from '@/components/OverviewSection';
import Footer from '@/components/Footer';
import GrievanceModal from '@/components/GrievanceModal';
import TrackerModal from '@/components/TrackerModal';
import AdminConsole from '@/components/AdminConsole';
import CivicFeed from '@/components/CivicFeed';
import LoginPage from '@/components/LoginPage';

function AppShell() {
  const { view, setView, loading } = useApp();

  if (loading) {
    return (
      <div
        style={{
          background: 'linear-gradient(135deg, #FDFCF8 0%, #FBF8F1 40%, #F0F7FA 70%, #FEF6EE 100%)',
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div className="glass-blobs">
          <div className="glass-blob glass-blob-1" />
          <div className="glass-blob glass-blob-2" />
          <div className="glass-blob glass-blob-3" />
        </div>
        <div
          style={{
            width: '2px',
            height: '40px',
            background: 'linear-gradient(to bottom, transparent, rgba(26,34,56,0.4), transparent)',
            animation: 'fadeSlideUp 1s ease infinite alternate',
          }}
        />
        <p
          style={{
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: '11px',
            letterSpacing: '0.2em',
            color: 'rgba(26,34,56,0.3)',
            position: 'relative',
            zIndex: 1,
          }}
        >
          INITIALISING JANSEVA...
        </p>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', position: 'relative' }}>
      <div className="glass-blobs">
        <div className="glass-blob glass-blob-1" />
        <div className="glass-blob glass-blob-2" />
        <div className="glass-blob glass-blob-3" />
      </div>

      <div style={{ position: 'relative', zIndex: 1 }}>
        {view === 'login' && <LoginPage onClose={() => setView('landing')} />}

        {view !== 'login' && (
          <>
            <HeroSection />
            <OverviewSection />
            <Footer />

            {view === 'file' && <GrievanceModal onClose={() => setView('landing')} />}
            {view === 'track' && <TrackerModal onClose={() => setView('landing')} />}
            {view === 'admin' && <AdminConsole onClose={() => setView('landing')} />}
            {view === 'feed' && <CivicFeed onClose={() => setView('landing')} />}
          </>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
