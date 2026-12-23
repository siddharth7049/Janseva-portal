import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Mic, MicOff, Upload, X, Check, ChevronRight, ChevronLeft, Globe, Bell, AlertTriangle, ThumbsUp, Loader2, ShieldCheck, KeyRound } from 'lucide-react';
import { useApp } from '@/store/AppContext';
import { CATEGORIES, DEPARTMENTS } from '@/lib/routing';
import { scoreUrgency, URGENCY_COLORS } from '@/lib/urgency';
import type { GrievanceCategory, GrievanceLanguage, Grievance } from '@/lib/types';
import WardMapPicker from '@/components/WardMapPicker';

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

const PROXIMITY_RADIUS_M = 150;

interface NearbyDuplicate {
  grievance: Grievance;
  distanceM: number;
}

const LABELS = {
  en: {
    title: 'File a Grievance',
    step1: 'Your Details',
    step2: 'Complaint Details',
    step3: 'Review & Submit',
    fullName: 'Full Name',
    email: 'Email Address',
    sendOtp: 'Send OTP',
    verify: 'Verify',
    otpPlaceholder: 'Enter 6-digit OTP',
    verified: 'Verified',
    otpSent: 'OTP sent! Check your email inbox.',
    invalidOtp: 'Invalid or expired OTP. Please try again.',
    emailPlaceholder: 'your@email.com',
    category: 'Category',
    location: 'Location / Area',
    description: 'Grievance Description',
    descPlaceholder: 'Describe your complaint in detail — what, where, since when...',
    attachment: 'Attach Photo / Document (optional)',
    next: 'Continue',
    back: 'Back',
    submit: 'Submit Grievance',
    detectedDept: 'Auto-detected Department',
    urgency: 'Predicted Urgency',
    selectCategory: 'Select a category',
    namePlaceholder: 'Enter your full name',
    voiceTip: 'Click mic to speak your complaint',
    reviewTitle: 'Review your complaint before submitting',
    confirmTitle: 'Grievance Filed Successfully',
    confirmSubtitle: 'Your complaint has been registered and auto-routed to the relevant department.',
    trackId: 'Your Tracking ID',
    trackNow: 'Track This Complaint →',
    closeBtn: 'Close',
    notification: 'Send instant email update notification',
    notificationPreview: 'Notification dispatched to',
    sla: 'Estimated SLA',
  },
  hi: {
    title: 'शिकायत दर्ज करें',
    step1: 'आपकी जानकारी',
    step2: 'शिकायत विवरण',
    step3: 'समीक्षा और सबमिट करें',
    fullName: 'पूरा नाम',
    email: 'ईमेल पता',
    sendOtp: 'OTP भेजें',
    verify: 'सत्यापित करें',
    otpPlaceholder: '6-अंकीय OTP दर्ज करें',
    verified: 'सत्यापित',
    otpSent: 'OTP भेजा गया! कृपया अपना ईमेल इनबॉक्स जांचें।',
    invalidOtp: 'गलत या समाप्त OTP। कृपया पुनः प्रयास करें।',
    emailPlaceholder: 'your@email.com',
    category: 'श्रेणी',
    location: 'स्थान / क्षेत्र',
    description: 'शिकायत विवरण',
    descPlaceholder: 'अपनी शिकायत विस्तार से बताएं — क्या, कहाँ, कब से...',
    attachment: 'फोटो / दस्तावेज़ संलग्न करें (वैकल्पिक)',
    next: 'आगे बढ़ें',
    back: 'वापस जाएं',
    submit: 'शिकायत दर्ज करें',
    detectedDept: 'स्वतः पहचाना गया विभाग',
    urgency: 'अनुमानित तात्कालिकता',
    selectCategory: 'श्रेणी चुनें',
    namePlaceholder: 'अपना पूरा नाम दर्ज करें',
    voiceTip: 'बोलकर शिकायत दर्ज करने के लिए माइक दबाएं',
    reviewTitle: 'सबमिट करने से पहले अपनी शिकायत की समीक्षा करें',
    confirmTitle: 'शिकायत सफलतापूर्वक दर्ज हुई',
    confirmSubtitle: 'आपकी शिकायत दर्ज कर ली गई है और संबंधित विभाग को भेज दी गई है।',
    trackId: 'आपका ट्रैकिंग ID',
    trackNow: 'इस शिकायत को ट्रैक करें →',
    closeBtn: 'बंद करें',
    notification: 'तुरंत ईमेल अपडेट सूचना भेजें',
    notificationPreview: 'सूचना भेजी गई',
    sla: 'अनुमानित SLA',
  },
};

const STEPS = 3;

function generateTrackingId(count: number): string {
  return `JSV-2026-${String(count).padStart(4, '0')}`;
}

export default function GrievanceModal({ onClose }: { onClose: () => void }) {
  const { addGrievance, grievances, upvoteGrievance, setActiveTrackingId, setView } = useApp();
  const [lang, setLang] = useState<GrievanceLanguage>('en');
  const L = LABELS[lang];

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [emailVerified, setEmailVerified] = useState(false);
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtp, setEmailOtp] = useState('');
  const [emailOtpError, setEmailOtpError] = useState<string | null>(null);
  const [sendingEmailOtp, setSendingEmailOtp] = useState(false);
  const [verifyingEmailOtp, setVerifyingEmailOtp] = useState(false);
  const [toast, setToast] = useState<{ title: string; subtitle: string } | null>(null);

  const showToast = useCallback((title: string, subtitle: string) => {
    setToast({ title, subtitle });
    setTimeout(() => setToast(null), 6000);
  }, []);

  const handleSendEmailOtp = useCallback(async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
    setSendingEmailOtp(true);
    setEmailOtpError(null);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/auth/send-email-otp`, {

        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to send OTP');
      }
      setEmailOtpSent(true);
      setEmailVerified(false);
      setEmailOtp('');
      showToast(L.otpSent, email);
    } catch (err) {
      setEmailOtpError(err instanceof Error ? err.message : 'Failed to send OTP.');
    } finally {
      setSendingEmailOtp(false);
    }
  }, [email, showToast, L]);

  const handleVerifyEmailOtp = useCallback(async () => {
    if (emailOtp.length !== 6) return;
    setVerifyingEmailOtp(true);
    setEmailOtpError(null);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/auth/verify-email-otp`, {

        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: emailOtp }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || L.invalidOtp);
      }
      setEmailVerified(true);
      setEmailOtpError(null);
    } catch (err) {
      setEmailOtpError(err instanceof Error ? err.message : L.invalidOtp);
    } finally {
      setVerifyingEmailOtp(false);
    }
  }, [email, emailOtp, L]);

  const [category, setCategory] = useState<GrievanceCategory | ''>('');
  const [locationText, setLocationText] = useState('');
  const [pincode, setPincode] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [ward, setWard] = useState('');
  const [description, setDescription] = useState('');
  const [simulateNotification, setSimulateNotification] = useState(true);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [upvotedDupeId, setUpvotedDupeId] = useState<string | null>(null);
  const [upvoting, setUpvoting] = useState(false);

  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  const finalCategory = (category || 'Roads & Potholes') as GrievanceCategory;
  const finalDept = DEPARTMENTS[finalCategory];
  const urgencyResult = useMemo(() => scoreUrgency(description), [description]);
  const finalUrgency = urgencyResult?.urgency ?? 'Moderate';
  const finalScore = urgencyResult?.score ?? 0;
  const finalSlaDays = urgencyResult?.sla_days ?? 0;

  const handleMapChange = useCallback(
    (lat: number, lng: number, selectedWard: string, detectedPincode?: string) => {
      setLatitude(lat);
      setLongitude(lng);
      setWard(selectedWard);
      setLocationText(selectedWard);
      if (detectedPincode !== undefined) {
        setPincode(detectedPincode);
      } else {
        const pinMatch = selectedWard.match(/\((\d{6})\)/);
        if (pinMatch) setPincode(pinMatch[1]);
      }
    },
    []
  );
  const toggleVoice = useCallback(() => {
    const SpeechRec =
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognition })
        .webkitSpeechRecognition ||
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognition })
        .SpeechRecognition;
    if (!SpeechRec) return;

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';

    rec.onresult = (e: SpeechRecognitionEvent) => {
      let transcript = '';
      for (let i = 0; i < e.results.length; i++) {
        transcript += e.results[i][0].transcript;
      }
      setDescription(transcript);
    };

    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);

    recognitionRef.current = rec;
    rec.start();
    setListening(true);
  }, [listening, lang]);

  useEffect(() => {
    return () => recognitionRef.current?.stop();
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    const trackingId = generateTrackingId(grievances.length + 1);
    const newGrievance = await addGrievance({
      tracking_id: trackingId,
      full_name: fullName,
      contact: email,
      phone: '',
      email,
      category: finalCategory,
      department: finalDept,
      location_text: locationText,
      pincode,
      latitude,
      longitude,
      description,
      language: lang,
      status: 'Pending',
      urgency: finalUrgency,
      urgency_score: finalScore,
      sla_days: finalSlaDays,
      ward: ward || 'Bengaluru Urban',
      assigned_officer: null,
      resolution_remark: null,
      image_url: imageFile ? imagePreview : null,
      resolution_proof_url: null,
      notification_simulated: simulateNotification,
    } as Parameters<typeof addGrievance>[0]);
    setSubmitting(false);
    if (newGrievance) setSubmitted(newGrievance.tracking_id);
  };

  const nearbyDuplicate = useMemo<NearbyDuplicate | null>(() => {
    if (latitude === null || longitude === null || !category) return null;
    const selectedCat = category;
    if (!selectedCat) return null;
    const activeStatuses: Grievance['status'][] = ['Pending', 'In Progress', 'Pending Verification', 'Reopened'];
    let closest: NearbyDuplicate | null = null;
    for (const g of grievances) {
      if (!activeStatuses.includes(g.status)) continue;
      if (g.category !== selectedCat) continue;
      if (g.latitude === null || g.longitude === null) continue;
      const dist = haversineMeters(latitude, longitude, g.latitude, g.longitude);
      if (dist <= PROXIMITY_RADIUS_M && (!closest || dist < closest.distanceM)) {
        closest = { grievance: g, distanceM: dist };
      }
    }
    return closest;
  }, [latitude, longitude, category, grievances]);

  const handleUpvoteDupe = async () => {
    if (!nearbyDuplicate) return;
    setUpvoting(true);
    await upvoteGrievance(nearbyDuplicate.grievance.id);
    setUpvoting(false);
    setUpvotedDupeId(nearbyDuplicate.grievance.id);
  };

  const canProceedStep1 = Boolean(fullName.trim() && emailVerified);
  const canProceedStep2 = description.trim().length > 15;

  const inputStyle: React.CSSProperties = {
    width: '100%',
    background: 'rgba(255,255,255,0.7)',
    border: '1px solid rgba(200,210,235,0.5)',
    borderRadius: '10px',
    padding: '12px 14px',
    color: '#1A2238',
    fontSize: '14px',
    outline: 'none',
    transition: 'border-color 0.2s ease',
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

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(26,34,56,0.15)',
        backdropFilter: 'blur(8px)',
        padding: '20px',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        style={{
          background: 'rgba(255,255,255,0.85)',
          backdropFilter: 'blur(24px)',
          border: '1px solid rgba(255,255,255,0.9)',
          borderRadius: '20px',
          width: '100%',
          maxWidth: '620px',
          maxHeight: '92vh',
          overflowY: 'auto',
          position: 'relative',
          boxShadow: '0 12px 48px rgba(26,34,56,0.12)',
        }}
      >
        {toast && (
          <div style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            zIndex: 100,
            background: 'linear-gradient(135deg, #1A2238, #2D3654)',
            color: '#fff',
            borderRadius: '10px',
            padding: '12px 18px',
            fontSize: '13px',
            fontFamily: 'Inter, sans-serif',
            fontWeight: 500,
            boxShadow: '0 8px 24px rgba(26,34,56,0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            animation: 'fadeSlideUp 0.3s ease',
            border: '1px solid rgba(6,182,212,0.4)',
          }}>
            <KeyRound size={16} color="#06B6D4" />
            <div>
              <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.6)', marginBottom: '2px' }}>{toast.title}</p>
              <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '13px', fontWeight: 700 }}>{toast.subtitle}</p>
            </div>
          </div>
        )}

        <div
          style={{
            padding: '28px 32px 20px',
            borderBottom: '1px solid rgba(200,210,235,0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'sticky',
            top: 0,
            background: 'rgba(255,255,255,0.85)',
            backdropFilter: 'blur(24px)',
            zIndex: 10,
            borderRadius: '20px 20px 0 0',
          }}
        >
          <div>
            <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#06B6D4', letterSpacing: '0.18em', marginBottom: '4px', fontWeight: 600 }}>
              JANSEVA // CIVIC REGISTRATION
            </p>
            <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#1A2238', letterSpacing: '-0.02em' }}>{L.title}</h2>
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <button
              onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
              style={{
                background: 'rgba(255,255,255,0.6)',
                border: '1px solid rgba(200,210,235,0.4)',
                borderRadius: '8px',
                padding: '6px 12px',
                color: '#2D3654',
                fontSize: '12px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontFamily: 'Inter, sans-serif',
                fontWeight: 500,
              }}
            >
              <Globe size={13} />
              {lang === 'en' ? 'हिंदी' : 'English'}
            </button>
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#A3AAC2', padding: '4px' }}>
              <X size={18} />
            </button>
          </div>
        </div>
        {submitted ? (
          <div style={{ padding: '40px 32px', textAlign: 'center' }}>
            <div style={{
              width: '56px', height: '56px', borderRadius: '50%',
              background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 24px',
            }}>
              <Check size={24} color="#10B981" />
            </div>
            <h3 style={{ fontSize: '22px', fontWeight: 800, color: '#1A2238', marginBottom: '10px' }}>{L.confirmTitle}</h3>
            <p style={{ color: '#6B7494', fontSize: '14px', lineHeight: 1.65, marginBottom: '16px' }}>{L.confirmSubtitle}</p>
            {simulateNotification && (
              <div style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.22)', borderRadius: '10px', padding: '12px 14px', marginBottom: '22px', textAlign: 'left' }}>
                <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#10B981', letterSpacing: '0.12em', marginBottom: '5px', fontWeight: 600 }}>NOTIFICATION DISPATCHED · EMAIL</p>
                <p style={{ fontSize: '12px', color: '#2D3654' }}>{L.notificationPreview} {email}: Your JanSeva grievance is registered and routed. Tracking ID will be used for updates.</p>
              </div>
            )}
            <div style={{
              background: 'rgba(255,255,255,0.7)',
              border: '1px solid rgba(200,210,235,0.4)',
              borderRadius: '12px',
              padding: '20px',
              marginBottom: '28px',
            }}>
              <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '11px', color: '#A3AAC2', letterSpacing: '0.15em', marginBottom: '8px', fontWeight: 600 }}>{L.trackId}</p>
              <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '26px', fontWeight: 700, color: '#1A2238', letterSpacing: '0.05em' }}>{submitted}</p>
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                onClick={() => { setActiveTrackingId(submitted); setView('track'); onClose(); }}
                style={{
                  background: 'linear-gradient(135deg, #06B6D4, #0891B2)', color: '#fff',
                  border: 'none', borderRadius: '10px',
                  padding: '12px 24px', fontSize: '14px', fontWeight: 600,
                  cursor: 'pointer', fontFamily: 'Inter, sans-serif',
                  boxShadow: '0 4px 16px rgba(6,182,212,0.25)',
                }}
              >
                {L.trackNow}
              </button>
              <button
                onClick={onClose}
                style={{
                  background: 'rgba(255,255,255,0.6)', color: '#2D3654',
                  border: '1px solid rgba(200,210,235,0.4)', borderRadius: '10px',
                  padding: '12px 24px', fontSize: '14px', cursor: 'pointer',
                  fontFamily: 'Inter, sans-serif', fontWeight: 500,
                }}
              >
                {L.closeBtn}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div style={{ padding: '20px 32px 0', display: 'flex', gap: '8px' }}>
              {Array.from({ length: STEPS }).map((_, i) => (
                <div
                  key={i}
                  style={{
                    flex: 1, height: '3px', borderRadius: '3px',
                    background: i + 1 <= step ? 'linear-gradient(90deg, #06B6D4, #3B82F6)' : 'rgba(200,210,235,0.3)',
                    transition: 'background 0.3s ease',
                  }}
                />
              ))}
            </div>
            <div style={{ padding: '8px 32px 0' }}>
              <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#A3AAC2', letterSpacing: '0.14em', fontWeight: 600 }}>
                STEP {step}/{STEPS} — {step === 1 ? L.step1 : step === 2 ? L.step2 : L.step3}
              </p>
            </div>

            <div style={{ padding: '24px 32px 32px' }}>
              {step === 1 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <div>
                    <label style={labelStyle}>{L.fullName}</label>
                    <input
                      style={inputStyle}
                      placeholder={L.namePlaceholder}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      onFocus={(e) => (e.target.style.borderColor = '#06B6D4')}
                      onBlur={(e) => (e.target.style.borderColor = 'rgba(200,210,235,0.5)')}
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>{L.email}</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="email"
                        style={{ ...inputStyle, flex: 1 }}
                        placeholder={L.emailPlaceholder}
                        value={email}
                        disabled={emailVerified || sendingEmailOtp}
                        onChange={(e) => { setEmail(e.target.value); setEmailVerified(false); setEmailOtpSent(false); setEmailOtpError(null); }}
                        onFocus={(e) => (e.target.style.borderColor = '#06B6D4')}
                        onBlur={(e) => (e.target.style.borderColor = 'rgba(200,210,235,0.5)')}
                      />
                      {!emailVerified && (
                        <button
                          onClick={handleSendEmailOtp}
                          disabled={!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || sendingEmailOtp}
                          style={{
                            background: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !sendingEmailOtp ? 'linear-gradient(135deg, #06B6D4, #0891B2)' : 'rgba(200,210,235,0.3)',
                            color: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !sendingEmailOtp ? '#fff' : '#A3AAC2',
                            border: 'none', borderRadius: '10px', padding: '0 16px',
                            fontSize: '13px', fontWeight: 600, cursor: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !sendingEmailOtp ? 'pointer' : 'not-allowed',
                            fontFamily: 'Inter, sans-serif', whiteSpace: 'nowrap',
                            display: 'flex', alignItems: 'center', gap: '6px',
                            boxShadow: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !sendingEmailOtp ? '0 2px 8px rgba(6,182,212,0.2)' : 'none',
                            transition: 'all 0.2s',
                          }}
                        >
                          {sendingEmailOtp ? <Loader2 size={13} className="animate-spin" /> : <KeyRound size={13} />}
                          {sendingEmailOtp ? 'Sending...' : L.sendOtp}
                        </button>
                      )}
                      {emailVerified && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '0 14px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '10px' }}>
                          <ShieldCheck size={15} color="#10B981" />
                          <span style={{ fontSize: '12px', color: '#10B981', fontFamily: 'Inter, sans-serif', fontWeight: 600 }}>{L.verified}</span>
                        </div>
                      )}
                    </div>
                    {emailOtpSent && !emailVerified && (
                      <div style={{ marginTop: '10px', display: 'flex', gap: '8px' }}>
                        <input
                          style={{ ...inputStyle, flex: 1, letterSpacing: '0.3em', fontFamily: 'JetBrains Mono, monospace', textAlign: 'center' }}
                          placeholder={L.otpPlaceholder}
                          value={emailOtp}
                          maxLength={6}
                          disabled={verifyingEmailOtp}
                          onChange={(e) => { setEmailOtp(e.target.value.replace(/\D/g, '')); setEmailOtpError(null); }}
                          onFocus={(e) => (e.target.style.borderColor = '#06B6D4')}
                          onBlur={(e) => (e.target.style.borderColor = 'rgba(200,210,235,0.5)')}
                        />
                        <button
                          onClick={handleVerifyEmailOtp}
                          disabled={emailOtp.length !== 6 || verifyingEmailOtp}
                          style={{
                            background: emailOtp.length === 6 && !verifyingEmailOtp ? 'linear-gradient(135deg, #10B981, #059669)' : 'rgba(200,210,235,0.3)',
                            color: emailOtp.length === 6 && !verifyingEmailOtp ? '#fff' : '#A3AAC2',
                            border: 'none', borderRadius: '10px', padding: '0 18px',
                            fontSize: '13px', fontWeight: 600, cursor: emailOtp.length === 6 && !verifyingEmailOtp ? 'pointer' : 'not-allowed',
                            fontFamily: 'Inter, sans-serif', whiteSpace: 'nowrap',
                            display: 'flex', alignItems: 'center', gap: '6px',
                            transition: 'all 0.2s',
                          }}
                        >
                          {verifyingEmailOtp && <Loader2 size={13} className="animate-spin" />}
                          {verifyingEmailOtp ? 'Verifying...' : L.verify}
                        </button>
                      </div>
                    )}
                    {emailOtpError && (
                      <p style={{ fontSize: '11px', color: '#F43F5E', marginTop: '6px', fontFamily: 'Inter, sans-serif' }}>{emailOtpError}</p>
                    )}
                  </div>

                  <div>
                    <label style={labelStyle}>{L.category}</label>
                    <select
                      style={{ ...inputStyle, cursor: 'pointer' }}
                      value={category}
                      onChange={(e) => setCategory(e.target.value as GrievanceCategory)}
                    >
                      <option value="" style={{ background: '#fff' }}>{L.selectCategory}</option>
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c} style={{ background: '#fff' }}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={labelStyle}>{L.location} · Pin on Map, GPS, or PIN Code</label>
                    <WardMapPicker latitude={latitude} longitude={longitude} ward={ward} onChange={handleMapChange} />
                  </div>

                  {nearbyDuplicate && (
                    <div style={{
                      background: 'rgba(251,191,36,0.08)',
                      border: '1px solid rgba(251,191,36,0.25)',
                      borderRadius: '10px',
                      padding: '14px 16px',
                      animation: 'fadeSlideUp 0.3s ease',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '12px' }}>
                        <AlertTriangle size={16} color="#FB923C" style={{ flexShrink: 0, marginTop: '1px' }} />
                        <div style={{ flex: 1 }}>
                          <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#FB923C', letterSpacing: '0.12em', marginBottom: '5px', fontWeight: 600 }}>
                            DUPLICATE DETECTED · NEARBY ACTIVE TICKET
                          </p>
                          <p style={{ fontSize: '13px', color: '#2D3654', lineHeight: 1.55 }}>
                            An active <strong style={{ color: '#1A2238' }}>{nearbyDuplicate.grievance.category}</strong> issue was already reported nearby
                            {' '}(~{nearbyDuplicate.distanceM}m away). Consider upvoting it instead of filing a duplicate.
                          </p>
                          <p style={{ fontSize: '11px', color: '#A3AAC2', marginTop: '6px', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.04em' }}>
                            Ref: {nearbyDuplicate.grievance.tracking_id} · Status: {nearbyDuplicate.grievance.status} · Upvotes: {nearbyDuplicate.grievance.upvotes}
                          </p>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {upvotedDupeId === nearbyDuplicate.grievance.id ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 14px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: '8px' }}>
                            <Check size={14} color="#10B981" />
                            <span style={{ fontSize: '13px', color: '#10B981', fontFamily: 'Inter, sans-serif', fontWeight: 500 }}>Upvoted! +1 added</span>
                            <button
                              onClick={onClose}
                              style={{
                                background: 'none', border: 'none', cursor: 'pointer',
                                color: '#10B981', fontSize: '13px', fontFamily: 'Inter, sans-serif',
                                fontWeight: 600, padding: 0, marginLeft: '4px', textDecoration: 'underline',
                              }}
                            >
                              Exit filing →
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={handleUpvoteDupe}
                            disabled={upvoting}
                            style={{
                              background: upvoting ? 'rgba(251,191,36,0.08)' : 'rgba(251,191,36,0.12)',
                              border: '1px solid rgba(251,191,36,0.25)',
                              borderRadius: '8px', padding: '8px 16px', cursor: upvoting ? 'not-allowed' : 'pointer',
                              color: '#FB923C', fontSize: '13px', fontWeight: 600,
                              fontFamily: 'Inter, sans-serif',
                              display: 'flex', alignItems: 'center', gap: '6px',
                              transition: 'all 0.2s',
                            }}
                          >
                            {upvoting ? <Loader2 size={14} className="animate-spin" /> : <ThumbsUp size={14} />}
                            Upvote Existing Ticket (+1)
                          </button>
                        )}
                        {upvotedDupeId !== nearbyDuplicate.grievance.id && (
                          <span style={{ fontSize: '12px', color: '#A3AAC2', display: 'flex', alignItems: 'center', fontFamily: 'Inter, sans-serif' }}>
                            or proceed anyway below →
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {step === 2 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <label style={labelStyle}>{L.description}</label>
                      <button
                        onClick={toggleVoice}
                        title={L.voiceTip}
                        style={{
                          background: listening ? 'rgba(244,63,94,0.1)' : 'rgba(255,255,255,0.6)',
                          border: `1px solid ${listening ? 'rgba(244,63,94,0.3)' : 'rgba(200,210,235,0.4)'}`,
                          borderRadius: '8px',
                          padding: '6px 10px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          color: listening ? '#F43F5E' : '#6B7494',
                          fontSize: '12px',
                          fontFamily: 'Inter, sans-serif',
                          fontWeight: 500,
                          transition: 'all 0.2s',
                        }}
                      >
                        {listening ? <MicOff size={13} /> : <Mic size={13} />}
                        {listening ? 'Stop' : 'Voice'}
                      </button>
                    </div>
                    {listening && (
                      <div style={{
                        fontSize: '11px', color: '#F43F5E',
                        fontFamily: 'JetBrains Mono, monospace',
                        letterSpacing: '0.1em', marginBottom: '8px',
                        display: 'flex', alignItems: 'center', gap: '6px',
                        fontWeight: 600,
                      }}>
                        <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: '#F43F5E', animation: 'pulseGlow 1s infinite' }} />
                        RECORDING...
                      </div>
                    )}
                    <textarea
                      style={{ ...inputStyle, minHeight: '120px', resize: 'vertical' }}
                      placeholder={L.descPlaceholder}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      onFocus={(e) => (e.target.style.borderColor = '#06B6D4')}
                      onBlur={(e) => (e.target.style.borderColor = 'rgba(200,210,235,0.5)')}
                    />
                  </div>

                  <div style={{
                    background: 'rgba(255,255,255,0.6)',
                    border: '1px solid rgba(200,210,235,0.4)',
                    borderRadius: '10px',
                    padding: '16px',
                  }}>
                    <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#06B6D4', letterSpacing: '0.14em', marginBottom: '10px', fontWeight: 600 }}>
                      ROUTING PREVIEW
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px' }}>
                      <div>
                        <p style={{ fontSize: '11px', color: '#A3AAC2', marginBottom: '4px' }}>{category ? L.detectedDept : 'Selected Department'}</p>
                        <p style={{ fontSize: '13px', color: '#1A2238', fontWeight: 600 }}>{category ?? 'Select a category above'}</p>
                        <p style={{ fontSize: '11px', color: '#6B7494' }}>{category ? DEPARTMENTS[category] : 'Your complaint will be routed to this department.'}</p>
                      </div>
                      <div>
                        <p style={{ fontSize: '11px', color: '#A3AAC2', marginBottom: '4px' }}>{L.urgency}</p>
                        {urgencyResult ? (
                          <>
                            <span style={{
                              fontSize: '12px', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace',
                              color: URGENCY_COLORS[urgencyResult.urgency],
                              background: `${URGENCY_COLORS[urgencyResult.urgency]}1A`,
                              padding: '3px 8px', borderRadius: '6px',
                              transition: 'all 0.2s',
                            }}>
                              {urgencyResult.urgency} · {urgencyResult.score}/100
                            </span>
                            <p style={{ fontSize: '11px', color: '#6B7494', marginTop: '5px' }}>{L.sla}: {urgencyResult.sla_days} days</p>
                          </>
                        ) : (
                          <>
                            <span style={{
                              fontSize: '12px', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace',
                              color: '#A3AAC2',
                              background: 'rgba(163,170,194,0.12)',
                              padding: '3px 8px', borderRadius: '6px',
                            }}>
                              Enter description to calculate urgency
                            </span>
                            <p style={{ fontSize: '11px', color: '#6B7494', marginTop: '5px' }}>{L.sla}: —</p>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label style={labelStyle}>{L.attachment}</label>
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '12px 16px',
                        background: 'rgba(255,255,255,0.5)',
                        border: '1px dashed rgba(200,210,235,0.5)',
                        borderRadius: '10px',
                        cursor: 'pointer',
                        color: '#6B7494',
                        fontSize: '13px',
                        transition: 'all 0.2s',
                      }}
                    >
                      <Upload size={14} />
                      {imageFile ? imageFile.name : 'Click to upload image or document'}
                      <input type="file" accept="image/*,.pdf" style={{ display: 'none' }} onChange={handleImageUpload} />
                    </label>
                    {imagePreview && imageFile?.type.startsWith('image/') && (
                      <div style={{ marginTop: '10px', position: 'relative', width: 'fit-content' }}>
                        <img src={imagePreview} alt="preview" style={{ maxHeight: '120px', borderRadius: '8px', border: '1px solid rgba(200,210,235,0.4)' }} />
                        <button
                          onClick={() => { setImagePreview(null); setImageFile(null); }}
                          style={{
                            position: 'absolute', top: '-8px', right: '-8px',
                            background: '#fff', border: '1px solid rgba(200,210,235,0.4)',
                            borderRadius: '50%', width: '20px', height: '20px',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            cursor: 'pointer', color: '#6B7494',
                          }}
                        >
                          <X size={11} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <p style={{ fontSize: '13px', color: '#6B7494', marginBottom: '4px' }}>{L.reviewTitle}</p>
                  {[
                    { label: 'Name', value: fullName },
                    { label: 'Email', value: email || '—' },
                    { label: 'Category', value: finalCategory },
                    { label: 'Department', value: finalDept },
                    { label: 'Location', value: locationText || '—' },
                    { label: 'Pincode', value: pincode || '—' },
                    { label: 'Urgency', value: urgencyResult ? `${urgencyResult.urgency} · ${urgencyResult.score}/100` : '—' },
                    { label: 'SLA', value: urgencyResult ? `${urgencyResult.sla_days} days` : '—' },
                    { label: 'Ward', value: ward || '—' },
                  ].map((row) => (
                    <div key={row.label} style={{ display: 'flex', gap: '16px', paddingBottom: '12px', borderBottom: '1px solid rgba(200,210,235,0.25)' }}>
                      <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#A3AAC2', letterSpacing: '0.12em', minWidth: '90px', paddingTop: '1px', textTransform: 'uppercase', fontWeight: 600 }}>{row.label}</span>
                      <span style={{ fontSize: '13px', color: '#1A2238', fontWeight: 500, flex: 1 }}>{row.value}</span>
                    </div>
                  ))}
                  <div style={{ paddingBottom: '12px', borderBottom: '1px solid rgba(200,210,235,0.25)' }}>
                    <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '10px', color: '#A3AAC2', letterSpacing: '0.12em', display: 'block', marginBottom: '6px', textTransform: 'uppercase', fontWeight: 600 }}>Description</span>
                    <p style={{ fontSize: '13px', color: '#2D3654', lineHeight: 1.65 }}>{description}</p>
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '9px', color: '#2D3654', fontSize: '13px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={simulateNotification} onChange={(e) => setSimulateNotification(e.target.checked)} />
                    <Bell size={14} /> {L.notification}
                  </label>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '28px' }}>
                {step > 1 ? (
                  <button
                    onClick={() => setStep(step - 1)}
                    style={{
                      background: 'rgba(255,255,255,0.6)',
                      border: '1px solid rgba(200,210,235,0.4)',
                      borderRadius: '10px', padding: '12px 20px',
                      color: '#2D3654', fontSize: '14px', fontWeight: 500,
                      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
                      fontFamily: 'Inter, sans-serif',
                    }}
                  >
                    <ChevronLeft size={15} /> {L.back}
                  </button>
                ) : <div />}

                {step < STEPS ? (
                  <button
                    disabled={step === 1 ? !canProceedStep1 : !canProceedStep2}
                    onClick={() => setStep(step + 1)}
                    style={{
                      background: (step === 1 ? !canProceedStep1 : !canProceedStep2) ? 'rgba(200,210,235,0.3)' : 'linear-gradient(135deg, #06B6D4, #0891B2)',
                      color: (step === 1 ? !canProceedStep1 : !canProceedStep2) ? '#A3AAC2' : '#fff',
                      border: 'none', borderRadius: '10px', padding: '12px 24px',
                      fontSize: '14px', fontWeight: 600, cursor: (step === 1 ? !canProceedStep1 : !canProceedStep2) ? 'not-allowed' : 'pointer',
                      display: 'flex', alignItems: 'center', gap: '6px',
                      fontFamily: 'Inter, sans-serif', transition: 'all 0.2s',
                      boxShadow: (step === 1 ? !canProceedStep1 : !canProceedStep2) ? 'none' : '0 4px 16px rgba(6,182,212,0.25)',
                    }}
                  >
                    {L.next} <ChevronRight size={15} />
                  </button>
                ) : (
                  <button
                    onClick={handleSubmit}
                    disabled={submitting}
                    style={{
                      background: submitting ? 'rgba(200,210,235,0.3)' : 'linear-gradient(135deg, #10B981, #059669)',
                      color: submitting ? '#A3AAC2' : '#fff',
                      border: 'none', borderRadius: '10px', padding: '12px 24px',
                      fontSize: '14px', fontWeight: 600,
                      cursor: submitting ? 'not-allowed' : 'pointer',
                      fontFamily: 'Inter, sans-serif',
                      boxShadow: submitting ? 'none' : '0 4px 16px rgba(16,185,129,0.25)',
                    }}
                  >
                    {submitting ? 'Submitting...' : L.submit}
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
