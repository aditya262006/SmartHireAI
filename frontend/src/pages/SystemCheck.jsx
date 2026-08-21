import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Camera, Mic, Wifi, ShieldCheck, Loader2, CheckCircle, XCircle, AlertCircle, Play, Square, ChevronRight, Monitor } from 'lucide-react';

export default function SystemCheck() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  
  const [checks, setChecks] = useState({
    camera: { status: 'pending', message: 'Checking camera access...' },
    mic: { status: 'pending', message: 'Checking microphone access...' },
    connection: { status: 'pending', message: 'Checking server connection...' },
    browser: { status: 'pending', message: 'Checking browser compatibility...' }
  });

  const [stream, setStream] = useState(null);
  const [audioLevel, setAudioLevel] = useState(0);

  useEffect(() => {
    runChecks();
    return () => stopMediaTracks();
  }, []);

  const stopMediaTracks = () => {
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }
  };

  const runChecks = async () => {
    // 1. Browser Check
    if (navigator.mediaDevices && window.MediaRecorder) {
      updateCheck('browser', 'success', 'Browser is fully compatible');
    } else {
      updateCheck('browser', 'error', 'Browser does not support required media features');
    }

    // 2. Connection Check
    try {
      const res = await fetch('/api/health');
      if (res.ok) updateCheck('connection', 'success', 'Connected to SmartHire AI servers');
      else updateCheck('connection', 'error', 'Server returned error status');
    } catch (e) {
      updateCheck('connection', 'error', 'Cannot reach servers. Check internet connection.');
    }

    // 3. Camera & Mic Check
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setStream(mediaStream);
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }

      updateCheck('camera', 'success', 'Camera is working properly');
      updateCheck('mic', 'success', 'Microphone is picking up audio');

      // Setup audio level meter
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyserRef.current = analyser;
      analyser.fftSize = 256;
      
      const source = audioCtx.createMediaStreamSource(mediaStream);
      source.connect(analyser);
      
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const updateAudioLevel = () => {
        if (!analyserRef.current) return;
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        setAudioLevel(sum / dataArray.length);
        requestAnimationFrame(updateAudioLevel);
      };
      updateAudioLevel();

    } catch (err) {
      if (err.name === 'NotAllowedError') {
        updateCheck('camera', 'error', 'Permission denied. Please allow camera and mic access.');
        updateCheck('mic', 'error', 'Permission denied.');
      } else {
        updateCheck('camera', 'error', 'Camera or microphone not found.');
        updateCheck('mic', 'error', 'Camera or microphone not found.');
      }
    }
  };

  const updateCheck = (key, status, message) => {
    setChecks(prev => ({ ...prev, [key]: { status, message } }));
  };

  const allPassed = Object.values(checks).every(c => c.status === 'success');

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success': return <CheckCircle className="text-emerald-500" size={24} />;
      case 'error': return <XCircle className="text-rose-500" size={24} />;
      case 'pending': return <Loader2 className="text-indigo-500 animate-spin" size={24} />;
      default: return <AlertCircle className="text-slate-500" size={24} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-12 font-sans flex items-center justify-center">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Left: Video Preview */}
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold mb-2">Pre-Interview Check</h1>
            <p className="text-slate-400">Let's make sure everything is working before we begin.</p>
          </div>

          <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 shadow-2xl">
            {stream ? (
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover transform -scale-x-100"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500">
                <Camera size={48} className="mb-4 opacity-50" />
                <p>Waiting for camera access...</p>
              </div>
            )}
            
            {/* Audio Meter Overlay */}
            <div className="absolute bottom-4 left-4 right-4 bg-slate-900/80 backdrop-blur rounded-xl p-3 flex items-center gap-4">
              <Mic size={20} className={audioLevel > 5 ? 'text-emerald-400' : 'text-slate-400'} />
              <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-emerald-500 transition-all duration-75"
                  style={{ width: `${Math.min(100, (audioLevel / 128) * 100)}%` }}
                />
              </div>
            </div>
          </div>
          
          <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex gap-4 text-indigo-300 text-sm">
            <ShieldCheck size={24} className="flex-shrink-0" />
            <p>Your privacy is protected. Video and audio are only processed during the interview and are not shared with third parties.</p>
          </div>
        </div>

        {/* Right: Checklist */}
        <div className="flex flex-col">
          <div className="glass-card p-6 flex-1 space-y-6">
            <h2 className="text-xl font-semibold mb-6">System Requirements</h2>
            
            <div className="space-y-4">
              <CheckListItem 
                icon={<Camera size={20} />} 
                title="Camera" 
                check={checks.camera} 
              />
              <CheckListItem 
                icon={<Mic size={20} />} 
                title="Microphone" 
                check={checks.mic} 
              />
              <CheckListItem 
                icon={<Wifi size={20} />} 
                title="Connection" 
                check={checks.connection} 
              />
              <CheckListItem 
                icon={<Monitor size={20} />} 
                title="Browser" 
                check={checks.browser} 
              />
            </div>
          </div>

          <div className="mt-8">
            <button
              onClick={() => {
                stopMediaTracks();
                navigate(`/interview/${sessionId}`);
              }}
              disabled={!allPassed}
              className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-xl ${
                allPassed
                  ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white shadow-emerald-500/25'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              }`}
            >
              Enter Interview Room <ChevronRight size={20} />
            </button>
            {!allPassed && (
              <p className="text-center text-sm text-slate-500 mt-3">
                All checks must pass before continuing
              </p>
            )}
          </div>
        </div>

      </div>
    </div>
  );

  function CheckListItem({ icon, title, check }) {
    return (
      <div className="flex items-start gap-4 p-4 rounded-xl border border-slate-800 bg-slate-900/50">
        <div className="mt-1 p-2 bg-slate-800 rounded-lg text-slate-400">
          {icon}
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-slate-200">{title}</h3>
          <p className="text-sm text-slate-400">{check.message}</p>
        </div>
        <div>
          {getStatusIcon(check.status)}
        </div>
      </div>
    );
  }
}
