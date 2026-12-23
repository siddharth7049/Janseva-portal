import { useEffect, useState, useRef, useCallback } from 'react';
import {
  MapPin,
  Send,
  ImagePlus,
  X,
  ShieldCheck,
  Loader2,
  MessageSquare,
  Lock,
  RefreshCw,
  LogOut,
  ZoomIn,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface ChatMessage {
  id: string;
  masked_name: string;
  pincode: string;
  locality: string | null;
  message: string;
  image_url: string | null;
  created_at: string;
}

interface VerifiedSession {
  maskedName: string;
  pincode: string;
  locality: string;
}

interface LockedDeviceIdentity {
  maskedName: string;
  deviceTag: string;
}

const IDENTITY_STORAGE_KEY = 'janseva_chat_identity_v1';

function maskCitizenName(raw: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return 'An******';
  if (cleaned.length <= 2) return `${cleaned[0]}*****`;
  const visible = cleaned.slice(0, 2);
  const stars = '*'.repeat(Math.min(Math.max(cleaned.length - 2, 4), 8));
  return `${visible}${stars}`;
}

function getSavedDeviceIdentity(): LockedDeviceIdentity | null {
  try {
    const saved = localStorage.getItem(IDENTITY_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as LockedDeviceIdentity;
      if (parsed?.maskedName && parsed?.deviceTag) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function getOrCreateDeviceIdentity(rawName?: string): LockedDeviceIdentity | null {
  const existing = getSavedDeviceIdentity();
  if (existing) return existing;

  if (!rawName || rawName.trim().length < 2) return null;
  const deviceTag = Math.random().toString(36).substring(2, 5).toUpperCase();
  const identity: LockedDeviceIdentity = {
    maskedName: `${maskCitizenName(rawName)} #${deviceTag}`,
    deviceTag,
  };
  try {
    localStorage.setItem(IDENTITY_STORAGE_KEY, JSON.stringify(identity));
  } catch {
    // ignore storage errors
  }
  return identity;
}

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 840;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = ev.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });
}

async function detectGpsPincode(): Promise<{ pincode: string; locality: string }> {
  if (!navigator.geolocation) {
    throw new Error('Geolocation is not supported by your browser.');
  }

  const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 0,
    });
  });

  const { latitude, longitude } = pos.coords;
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=16`,
    { headers: { Accept: 'application/json' } }
  );
  if (!res.ok) {
    throw new Error('Could not resolve postal PIN from coordinates.');
  }
  const data = await res.json();
  const addr = data?.address || {};
  const rawPin = String(addr.postcode || '').replace(/\D/g, '').slice(0, 6);
  if (rawPin.length !== 6) {
    throw new Error('Unable to detect a valid 6-digit Indian PIN code at your location.');
  }
  const locality =
    addr.suburb ||
    addr.neighbourhood ||
    addr.city_district ||
    addr.town ||
    addr.village ||
    addr.city ||
    'Verified Zone';

  return { pincode: rawPin, locality };
}
export default function OverviewSection() {
  const [lockedIdentity, setLockedIdentity] = useState<LockedDeviceIdentity | null>(() =>
    getSavedDeviceIdentity()
  );
  const [session, setSession] = useState<VerifiedSession | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [verifyingGps, setVerifyingGps] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchPinMessages = useCallback(async (pin: string) => {
    setLoadingMessages(true);
    const { data, error } = await supabase
      .from('civic_chat')
      .select('*')
      .eq('pincode', pin)
      .order('created_at', { ascending: true })
      .limit(100);

    if (!error && data) {
      setMessages(data as ChatMessage[]);
    }
    setLoadingMessages(false);
  }, []);

  useEffect(() => {
    if (!session) return;
    fetchPinMessages(session.pincode);

    const channel = supabase
      .channel(`civic_chat_${session.pincode}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'civic_chat',
          filter: `pincode=eq.${session.pincode}`,
        },
        (payload) => {
          const incoming = payload.new as ChatMessage;
          setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
        }
      )
      .subscribe();

    const pollInterval = setInterval(() => fetchPinMessages(session.pincode), 8000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(pollInterval);
    };
  }, [session, fetchPinMessages]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleJoinWithGps = async (e: React.FormEvent) => {
    e.preventDefault();
    const identity = lockedIdentity || getOrCreateDeviceIdentity(nameInput);
    if (!identity) {
      setGateError('Please enter at least 2 characters for your name.');
      return;
    }

    setVerifyingGps(true);
    setGateError(null);
    try {
      const { pincode, locality } = await detectGpsPincode();
      setLockedIdentity(identity);
      setSession({
        maskedName: identity.maskedName,
        pincode,
        locality,
      });
    } catch (err) {
      const code = (err as GeolocationPositionError)?.code;
      if (code === 1) {
        setGateError('Location permission denied. Allow GPS access in your browser to enter your local PIN room.');
      } else {
        setGateError(err instanceof Error ? err.message : 'Could not verify your live GPS location.');
      }
    } finally {
      setVerifyingGps(false);
    }
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSendError(null);
    try {
      const compressed = await compressImageToDataUrl(file);
      setPhotoPreview(compressed);
    } catch {
      setSendError('Could not process image. Try a JPG or PNG photo.');
    }
    e.target.value = '';
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    const trimmed = messageText.trim();
    if (!trimmed && !photoPreview) return;

    setSending(true);
    setSendError(null);

    const payload = {
      masked_name: session.maskedName,
      pincode: session.pincode,
      locality: session.locality,
      message: trimmed || 'Shared a street photo',
      image_url: photoPreview,
    };

    const { data, error } = await supabase
      .from('civic_chat')
      .insert(payload)
      .select()
      .single();

    setSending(false);

    if (error) {
      setSendError('Failed to send message. Check Supabase table permissions.');
      return;
    }

    if (data) {
      setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data as ChatMessage]));
    }
    setMessageText('');
    setPhotoPreview(null);
  };
  return (
    <section
      id="citizen-chat"
      style={{ background: 'transparent', padding: '72px 0 96px' }}
    >
      <div style={{ maxWidth: '1040px', margin: '0 auto', padding: '0 24px' }}>
        <div className="mb-8">
          <p className="section-label mb-3" style={{ color: '#06B6D4' }}>
            GPS-GEOFENCED NEIGHBORHOOD FORUM
          </p>
          <h2
            style={{
              fontSize: 'clamp(1.6rem, 2.8vw, 2.4rem)',
              fontWeight: 800,
              lineHeight: 1.18,
              letterSpacing: '-0.03em',
              color: '#1A2238',
              marginBottom: '10px',
            }}
          >
            Anonymous Citizen Chat.{' '}
            <span style={{ color: '#6B7494' }}>Locked to your live PIN code.</span>
          </h2>
          <p style={{ fontSize: '14px', color: '#6B7494', maxWidth: '640px', lineHeight: 1.65 }}>
            Verify your live GPS location to enter your postal PIN room. Your identity stays masked and device-locked (e.g.{' '}
            <span className="font-mono" style={{ color: '#1A2238', fontWeight: 600 }}>Si******* #4A9</span>), and only residents physically located in your PIN code can read or post here.
          </p>
        </div>

        {!session ? (
          <div
            className="glass-card"
            style={{
              padding: '36px 32px',
              borderRadius: '20px',
              maxWidth: '540px',
              background: 'rgba(255,255,255,0.78)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.95)',
              boxShadow: '0 12px 40px rgba(26,34,56,0.08)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  background: 'rgba(6,182,212,0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Lock size={19} color="#06B6D4" />
              </div>
              <div>
                <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#1A2238' }}>
                  Enter Your Local PIN Room
                </h3>
                <p style={{ fontSize: '12px', color: '#6B7494' }}>
                  GPS auto-detects your PIN and locks 1 masked identity per device
                </p>
              </div>
            </div>

            <form onSubmit={handleJoinWithGps} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label
                  style={{
                    display: 'block',
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: '10px',
                    letterSpacing: '0.14em',
                    color: '#6B7494',
                    marginBottom: '6px',
                    fontWeight: 600,
                  }}
                >
                  {lockedIdentity ? 'DEVICE-LOCKED CITIZEN ID' : 'YOUR NAME (LOCKED ONCE SET)'}
                </label>

                {lockedIdentity ? (
                  <div
                    style={{
                      padding: '12px 14px',
                      borderRadius: '10px',
                      border: '1px solid rgba(6,182,212,0.35)',
                      background: 'rgba(6,182,212,0.07)',
                      color: '#0891B2',
                      fontFamily: 'JetBrains Mono, monospace',
                      fontSize: '13.5px',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>{lockedIdentity.maskedName}</span>
                    <span style={{ fontSize: '11px', color: '#6B7494', fontWeight: 500 }}>
                      1 ID per browser
                    </span>
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      placeholder="Enter your name (e.g. Siddharth)"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '12px 14px',
                        borderRadius: '10px',
                        border: '1px solid rgba(200,210,235,0.7)',
                        background: 'rgba(255,255,255,0.85)',
                        color: '#1A2238',
                        fontSize: '14px',
                        outline: 'none',
                      }}
                    />
                    {nameInput.trim().length > 0 && (
                      <p style={{ fontSize: '11px', color: '#6B7494', marginTop: '6px', fontFamily: 'JetBrains Mono, monospace' }}>
                        Public preview: <strong style={{ color: '#0891B2' }}>{maskCitizenName(nameInput)} #XXX</strong> (cannot be changed later)
                      </p>
                    )}
                  </>
                )}
              </div>

              {gateError && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    background: 'rgba(244,63,94,0.08)',
                    border: '1px solid rgba(244,63,94,0.25)',
                    color: '#E11D48',
                    fontSize: '12.5px',
                  }}
                >
                  {gateError}
                </div>
              )}

              <button
                type="submit"
                disabled={verifyingGps}
                style={{
                  background: 'linear-gradient(135deg, #06B6D4, #0891B2)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '13px 20px',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: verifyingGps ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 16px rgba(6,182,212,0.28)',
                }}
              >
                {verifyingGps ? <Loader2 size={16} className="animate-spin" /> : <MapPin size={16} />}
                {verifyingGps ? 'Detecting Live GPS & PIN Code...' : 'Allow Live Location & Join PIN Chat'}
              </button>
            </form>
          </div>
        ) : (
          <div
            className="glass-card"
            style={{
              borderRadius: '20px',
              overflow: 'hidden',
              background: 'rgba(255,255,255,0.82)',
              backdropFilter: 'blur(24px)',
              border: '1px solid rgba(255,255,255,0.95)',
              boxShadow: '0 14px 44px rgba(26,34,56,0.09)',
            }}
          >
            {/* Chat Room Header */}
            <div
              style={{
                padding: '18px 24px',
                borderBottom: '1px solid rgba(200,210,235,0.4)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                background: 'rgba(255,255,255,0.7)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    padding: '6px 12px',
                    borderRadius: '999px',
                    background: 'rgba(16,185,129,0.12)',
                    border: '1px solid rgba(16,185,129,0.3)',
                    color: '#059669',
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: '12px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <ShieldCheck size={14} />
                  PIN {session.pincode} · {session.locality}
                </div>
                <span style={{ fontSize: '12px', color: '#6B7494', fontFamily: 'JetBrains Mono, monospace' }}>
                  You: <strong style={{ color: '#1A2238' }}>{session.maskedName}</strong>
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => fetchPinMessages(session.pincode)}
                  title="Refresh messages"
                  style={{
                    background: 'rgba(255,255,255,0.8)',
                    border: '1px solid rgba(200,210,235,0.5)',
                    borderRadius: '8px',
                    padding: '6px 10px',
                    color: '#2D3654',
                    fontSize: '12px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  <RefreshCw size={13} /> Refresh
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSession(null);
                    setMessages([]);
                  }}
                  style={{
                    background: 'rgba(244,63,94,0.08)',
                    border: '1px solid rgba(244,63,94,0.2)',
                    borderRadius: '8px',
                    padding: '6px 10px',
                    color: '#E11D48',
                    fontSize: '12px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  <LogOut size={13} /> Leave Room
                </button>
              </div>
            </div>

            {/* Message Feed */}
            <div
              style={{
                height: '380px',
                overflowY: 'auto',
                padding: '20px 24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              {loadingMessages && messages.length === 0 ? (
                <div style={{ margin: 'auto', textAlign: 'center', color: '#6B7494', fontSize: '13px' }}>
                  <Loader2 size={20} className="animate-spin mx-auto mb-2" color="#06B6D4" />
                  Loading PIN {session.pincode} community feed...
                </div>
              ) : messages.length === 0 ? (
                <div style={{ margin: 'auto', textAlign: 'center', maxWidth: '360px' }}>
                  <MessageSquare size={26} color="#06B6D4" className="mx-auto mb-2" />
                  <p style={{ fontSize: '14px', fontWeight: 600, color: '#1A2238', marginBottom: '4px' }}>
                    No messages in PIN {session.pincode} yet
                  </p>
                  <p style={{ fontSize: '12.5px', color: '#6B7494' }}>
                    Start the local discussion or share a photo of a road/civic issue in {session.locality}.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isOwn = msg.masked_name === session.maskedName;
                  const timeStr = new Date(msg.created_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  return (
                    <div
                      key={msg.id}
                      style={{
                        alignSelf: isOwn ? 'flex-end' : 'flex-start',
                        maxWidth: '78%',
                        background: isOwn ? 'rgba(6,182,212,0.1)' : 'rgba(255,255,255,0.9)',
                        border: `1px solid ${isOwn ? 'rgba(6,182,212,0.3)' : 'rgba(200,210,235,0.55)'}`,
                        borderRadius: '14px',
                        padding: '12px 15px',
                        boxShadow: '0 2px 10px rgba(26,34,56,0.04)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          marginBottom: '6px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span
                          className="font-mono"
                          style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            color: '#0891B2',
                            background: 'rgba(6,182,212,0.12)',
                            padding: '2px 7px',
                            borderRadius: '5px',
                          }}
                        >
                          PIN {msg.pincode}
                        </span>
                        <span
                          className="font-mono"
                          style={{ fontSize: '12px', fontWeight: 700, color: '#1A2238' }}
                        >
                          {msg.masked_name}
                        </span>
                        <span style={{ fontSize: '10.5px', color: '#A3AAC2', marginLeft: 'auto' }}>
                          {timeStr}
                        </span>
                      </div>

                      <p style={{ fontSize: '13.5px', color: '#2D3654', lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>
                        {msg.message}
                      </p>

                      {msg.image_url && (
                        <div style={{ marginTop: '10px', position: 'relative', display: 'inline-block' }}>
                          <img
                            src={msg.image_url}
                            alt="Neighborhood civic upload"
                            onClick={() => setLightboxUrl(msg.image_url)}
                            style={{
                              maxHeight: '190px',
                              maxWidth: '100%',
                              borderRadius: '10px',
                              border: '1px solid rgba(200,210,235,0.6)',
                              cursor: 'zoom-in',
                              display: 'block',
                            }}
                          />
                          <span
                            style={{
                              position: 'absolute',
                              bottom: '6px',
                              right: '6px',
                              background: 'rgba(26,34,56,0.75)',
                              color: '#fff',
                              borderRadius: '6px',
                              padding: '3px 6px',
                              fontSize: '10px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                            }}
                          >
                            <ZoomIn size={11} /> Zoom
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSendMessage}
              style={{
                padding: '14px 20px',
                borderTop: '1px solid rgba(200,210,235,0.4)',
                background: 'rgba(255,255,255,0.75)',
              }}
            >
              {photoPreview && (
                <div style={{ marginBottom: '10px', position: 'relative', width: 'fit-content' }}>
                  <img
                    src={photoPreview}
                    alt="Attachment preview"
                    style={{
                      height: '76px',
                      borderRadius: '8px',
                      border: '1px solid rgba(6,182,212,0.4)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setPhotoPreview(null)}
                    style={{
                      position: 'absolute',
                      top: '-7px',
                      right: '-7px',
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      background: '#1A2238',
                      color: '#fff',
                      border: 'none',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <X size={11} />
                  </button>
                </div>
              )}

              {sendError && (
                <p style={{ fontSize: '12px', color: '#E11D48', marginBottom: '8px' }}>{sendError}</p>
              )}

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handlePhotoSelect}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Attach road / street photo"
                  style={{
                    background: 'rgba(255,255,255,0.9)',
                    border: '1px solid rgba(200,210,235,0.7)',
                    borderRadius: '10px',
                    padding: '11px 12px',
                    color: '#2D3654',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ImagePlus size={17} color="#0891B2" />
                </button>

                <input
                  type="text"
                  placeholder={`Message neighbors in PIN ${session.pincode} (${session.locality})...`}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  style={{
                    flex: 1,
                    padding: '11px 14px',
                    borderRadius: '10px',
                    border: '1px solid rgba(200,210,235,0.7)',
                    background: 'rgba(255,255,255,0.92)',
                    color: '#1A2238',
                    fontSize: '14px',
                    outline: 'none',
                  }}
                />

                <button
                  type="submit"
                  disabled={sending || (!messageText.trim() && !photoPreview)}
                  style={{
                    background:
                      sending || (!messageText.trim() && !photoPreview)
                        ? 'rgba(200,210,235,0.45)'
                        : 'linear-gradient(135deg, #06B6D4, #0891B2)',
                    color: sending || (!messageText.trim() && !photoPreview) ? '#A3AAC2' : '#fff',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '11px 18px',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    cursor: sending || (!messageText.trim() && !photoPreview) ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  {sending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                  Send
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Full-Size Photo Lightbox */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(26,34,56,0.78)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
          }}
        >
          <img
            src={lightboxUrl}
            alt="Full street view"
            style={{
              maxWidth: '90vw',
              maxHeight: '85vh',
              borderRadius: '14px',
              boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
            }}
          />
        </div>
      )}
    </section>
  );
}
