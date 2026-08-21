import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import Webcam from '../components/Webcam';
import { useMediaRecorder } from '../hooks/useMediaRecorder';
import { useFaceTracker } from '../hooks/useFaceTracker';
import { useEmotionTracker } from '../hooks/useEmotionTracker';
import { useMovementDetector } from '../hooks/useMovementDetector';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, Video, VideoOff, MicOff, Send, Loader2, Clock, AlertTriangle, EyeOff, LayoutPanelLeft } from 'lucide-react';

export default function InterviewRoom() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [status, setStatus] = useState('Setting up your environment...');
  const [submitting, setSubmitting] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  
  // Is the candidate currently answering the question?
  const [isAnswering, setIsAnswering] = useState(false);
  
  const timerRef = useRef(null);
  const recordingStartRef = useRef(null);
  const videoRef = useRef(null);
  
  const { stream, recording, error, initStream, startRecording, stopRecording, cleanup } = useMediaRecorder();
  const { getMetricsAndReset: getFaceMetrics, warnings: faceWarnings } = useFaceTracker(videoRef);
  const { getMetricsAndReset: getEmotionMetrics } = useEmotionTracker(videoRef);
  const { getMetricsAndReset: getMovementMetrics, tabSwitches } = useMovementDetector();

  // Timer for current answer
  useEffect(() => {
    if (isAnswering) {
      recordingStartRef.current = Date.now();
      setElapsed(0);
      timerRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - recordingStartRef.current) / 1000));
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isAnswering]);

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    async function setup() {
      try {
        const s = await initStream();
        
        const { data: sessionData } = await api.get(`/interview/${sessionId}`, {
          headers: { 'x-session-id': localStorage.getItem('anonymousSessionId') }
        });
        
        const realQuestions = sessionData.questions || [];
        if (realQuestions.length === 0) {
          setStatus('No questions found for this session.');
          return;
        }

        setQuestions(realQuestions);
        await api.post(`/interview/${sessionId}/start`, {}, {
          headers: { 'x-session-id': localStorage.getItem('anonymousSessionId') }
        });
        
        setStatus('');
      } catch (err) {
        setStatus(err.response?.data?.message || err.message || 'Failed to initialize session');
      }
    }
    setup();
    return () => cleanup();
  }, [sessionId]);

  const handleStartAnswering = () => {
    setIsAnswering(true);
    startRecording(stream);
  };

  const handleNext = async () => {
    setSubmitting(true);
    setIsAnswering(false);
    
    try {
      const blob = await stopRecording();
      const currentQuestion = questions[currentIndex];
      
      const faceMetrics = getFaceMetrics(); // also gives faceOutOfFrame, excessiveMovement
      const emotionMetrics = getEmotionMetrics();
      const tabMetrics = getMovementMetrics();
      
      const visualMetrics = {
        eyeContactPct: faceMetrics.eyeContactPct,
        engagementScore: faceMetrics.engagementScore,
        emotionScores: emotionMetrics
      };
      
      const movementMetrics = {
        tabSwitches: tabMetrics.tabSwitches,
        faceOutOfFrame: faceMetrics.faceOutOfFrame,
        excessiveMovement: faceMetrics.excessiveMovement
      };

      const formData = new FormData();
      formData.append('questionId', currentQuestion._id);
      formData.append('visualMetrics', JSON.stringify(visualMetrics));
      formData.append('movementMetrics', JSON.stringify(movementMetrics));
      
      const durationSec = recordingStartRef.current 
        ? Math.floor((Date.now() - recordingStartRef.current) / 1000) 
        : 0;
      formData.append('duration', String(durationSec)); 
      
      if (blob) formData.append('media', blob, 'response.webm');

      await api.post(`/interview/${sessionId}/response`, formData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          'x-session-id': localStorage.getItem('anonymousSessionId')
        },
      });

      if (currentIndex < questions.length - 1) {
        setCurrentIndex((i) => i + 1);
        setElapsed(0);
      } else {
        setStatus('Scoring your interview with AI... This may take a minute.');
        await api.post(`/interview/${sessionId}/complete`, {}, {
          headers: { 'x-session-id': localStorage.getItem('anonymousSessionId') }
        });
        cleanup();
        navigate(`/report/${sessionId}`);
      }
    } catch (err) {
      setStatus(err.response?.data?.message || 'Failed to submit response');
    } finally {
      setSubmitting(false);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-rose-400 font-medium p-4 text-center">
        {error}
      </div>
    );
  }

  // Active Warnings
  const warnings = [];
  if (faceWarnings.faceOutOfFrame) warnings.push({ id: 'face', icon: <EyeOff size={16} />, text: 'Face not detected' });
  if (faceWarnings.excessiveMovement) warnings.push({ id: 'move', icon: <AlertTriangle size={16} />, text: 'Excessive movement' });
  if (tabSwitches > 0) warnings.push({ id: 'tab', icon: <LayoutPanelLeft size={16} />, text: 'Tab switch detected' });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8 font-sans flex flex-col bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-indigo-950/20">
      
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 pb-4 border-b border-slate-800 gap-4">
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-8 h-8 rounded-full bg-emerald-500/20">
            <div className="w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,1)]" />
            {isAnswering && <div className="absolute inset-0 rounded-full border border-emerald-500 animate-ping opacity-75" />}
          </div>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-100 to-slate-400 tracking-wide">
            Live Interview
          </h1>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {/* Warnings Display */}
          <AnimatePresence>
            {warnings.map(w => (
              <motion.div
                key={w.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-medium"
              >
                {w.icon} {w.text}
              </motion.div>
            ))}
          </AnimatePresence>

          {isAnswering && (
            <div className="flex items-center gap-2 text-rose-400 text-sm bg-rose-500/10 px-3 py-1.5 rounded-lg border border-rose-500/20">
              <Clock size={16} />
              <span className="font-mono font-medium">{formatTime(elapsed)}</span>
            </div>
          )}
          
          {questions.length > 0 && (
            <div className="px-4 py-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-300 text-sm font-medium">
              Q {currentIndex + 1} / {questions.length}
            </div>
          )}
        </div>
      </header>

      {status && (
        <div className="flex-1 flex flex-col items-center justify-center text-indigo-400 max-w-md mx-auto text-center">
          <Loader2 className="animate-spin mb-4" size={40} />
          <p className="text-xl font-semibold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-emerald-400">
            {status}
          </p>
        </div>
      )}

      <div className={`flex-1 flex flex-col lg:flex-row gap-8 ${status || questions.length === 0 ? 'hidden' : ''}`}>
        
        {/* Left Col: Question area */}
        <div className="flex-1 flex flex-col justify-center max-w-3xl">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 text-slate-400 text-xs font-semibold uppercase tracking-wider mb-6">
              Question {currentIndex + 1}
            </div>
            
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-slate-100 mb-8">
              {questions[currentIndex]?.text}
            </h2>
            
            <div className="p-4 rounded-xl bg-indigo-500/5 border border-indigo-500/20 text-indigo-200/70 text-sm leading-relaxed mb-8">
              <p className="font-medium text-indigo-300 mb-1">Tips for a great answer:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Maintain eye contact with the camera</li>
                <li>Speak clearly and pace yourself</li>
                <li>Stay on topic and be concise</li>
                <li>Do not switch browser tabs or look away</li>
              </ul>
            </div>
          </motion.div>

          <div className="mt-auto pt-8">
            {/* Progress bar */}
            <div className="w-full bg-slate-800/50 rounded-full h-1.5 overflow-hidden">
              <div 
                className="bg-gradient-to-r from-indigo-500 to-emerald-500 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Right Col: Video & Controls */}
        <div className="w-full lg:w-[480px] xl:w-[540px] flex flex-col gap-4">
          <div className="relative">
            <Webcam stream={stream} ref={videoRef} />
            
            {/* Overlay recording indicator */}
            <AnimatePresence>
              {isAnswering && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute top-4 right-4 flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-500/80 backdrop-blur text-white text-xs font-bold"
                >
                  <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  REC
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          {/* Controls */}
          <div className="p-5 rounded-2xl glass-card flex items-center justify-between">
            <div className="flex gap-3">
              <div className={`p-2.5 rounded-xl transition-colors ${stream ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                {stream ? <Video size={18} /> : <VideoOff size={18} />}
              </div>
              <div className={`p-2.5 rounded-xl transition-colors ${recording ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-500'}`}>
                {recording ? <Mic size={18} /> : <MicOff size={18} />}
              </div>
            </div>

            {!isAnswering ? (
              <button
                onClick={handleStartAnswering}
                disabled={submitting}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 flex items-center gap-2 font-semibold shadow-lg shadow-emerald-500/20 transition-all text-white"
              >
                Start Answering <Mic size={18} />
              </button>
            ) : (
              <button
                onClick={handleNext}
                disabled={submitting}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 flex items-center gap-2 font-semibold shadow-lg shadow-indigo-500/20 disabled:opacity-50 transition-all text-white"
              >
                {submitting ? (
                  <>Processing <Loader2 size={18} className="animate-spin" /></>
                ) : currentIndex < questions.length - 1 ? (
                  <>Submit Answer <Send size={18} /></>
                ) : (
                  <>Finish Interview <Send size={18} /></>
                )}
              </button>
            )}
          </div>
        </div>
        
      </div>
    </div>
  );
}
