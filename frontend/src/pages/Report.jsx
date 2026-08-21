import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, Tooltip } from 'recharts';
import api from '../services/api';
import { motion } from 'framer-motion';
import { ArrowLeft, Award, TrendingUp, AlertTriangle, Lightbulb, Loader2, Download, CheckCircle, XCircle, LayoutPanelLeft, ShieldAlert, FileText, Briefcase, Video, Mic } from 'lucide-react';

export default function Report() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [session, setSession] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/interview/${sessionId}/report`, {
        headers: { 'x-session-id': localStorage.getItem('anonymousSessionId') }
      })
      .then(({ data }) => {
        setReport(data.report);
        setSession(data.session);
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load report'));
  }, [sessionId]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-rose-400 font-medium p-6 text-center">
        {error}
      </div>
    );
  }

  if (!report || !session) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-indigo-400">
        <Loader2 className="animate-spin mb-4" size={40} />
        <p className="text-lg font-medium">Loading your comprehensive report...</p>
      </div>
    );
  }

  const chartData = [
    { subject: 'Communication', score: report.communicationScore, fullMark: 100 },
    { subject: 'Confidence', score: report.confidenceScore, fullMark: 100 },
    { subject: 'Technical', score: report.technicalScore, fullMark: 100 },
    { subject: 'Professionalism', score: report.professionalismScore, fullMark: 100 },
  ];

  const ratingColors = {
    Excellent: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.2)]',
    Good: 'bg-blue-500/20 text-blue-300 border-blue-500/30 shadow-[0_0_20px_rgba(59,130,246,0.2)]',
    Average: 'bg-amber-500/20 text-amber-300 border-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.2)]',
    'Needs Improvement': 'bg-orange-500/20 text-orange-300 border-orange-500/30 shadow-[0_0_20px_rgba(249,115,22,0.2)]',
    Poor: 'bg-rose-500/20 text-rose-300 border-rose-500/30 shadow-[0_0_20px_rgba(244,63,94,0.2)]',
  };

  const integrity = report.integrityMetrics || { tabSwitchCount: 0, faceOutOfFrameCount: 0, excessiveMovementCount: 0 };
  const totalViolations = integrity.tabSwitchCount + integrity.faceOutOfFrameCount + integrity.excessiveMovementCount;
  
  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 },
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-20">
      <div className="max-w-7xl mx-auto p-6 lg:p-10">
        
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-10 gap-4 no-print"
        >
          <div>
            <h1 className="text-3xl md:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-emerald-400 mb-2">
              Performance Report
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-sm font-medium">
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 text-slate-300">
                {session.mode === 'field' ? <Briefcase size={14} /> : <FileText size={14} />}
                {session.mode === 'field' ? session.field : 'Resume Based'}
              </span>
              <span className="capitalize px-3 py-1 rounded-full bg-slate-800 text-slate-300">
                {session.difficulty} Difficulty
              </span>
              <span className="text-slate-500">
                {new Date(report.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => window.print()}
              className="btn-secondary flex items-center gap-2"
            >
              <Download size={16} /> Save PDF
            </button>
            <button 
              onClick={() => navigate('/')} 
              className="btn-primary flex items-center gap-2"
            >
              <ArrowLeft size={16} /> New Session
            </button>
          </div>
        </motion.div>

        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="space-y-8"
        >
          {/* Top Row: Scores & Radar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Overall Score Card */}
            <motion.div variants={itemVariants} className="lg:col-span-4 glass-card p-8 flex flex-col items-center justify-center text-center relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-indigo-500 to-emerald-500" />
              <div className="w-20 h-20 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 mb-6 shadow-inner">
                <Award size={40} />
              </div>
              <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2">Overall Score</p>
              <div className="flex items-baseline gap-1 mb-4">
                <span className="text-7xl font-black text-slate-100">{Math.round(report.overallScore)}</span>
                <span className="text-2xl font-bold text-slate-500">/100</span>
              </div>
              <span className={`px-5 py-2 rounded-full font-bold tracking-wide border ${ratingColors[report.rating]}`}>
                {report.rating}
              </span>
            </motion.div>

            {/* Radar Chart */}
            <motion.div variants={itemVariants} className="lg:col-span-5 glass-card p-6 h-[380px] flex flex-col">
              <h3 className="text-lg font-semibold mb-2">Competency Profile</h3>
              <div className="flex-1 -mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={chartData} margin={{ top: 20, right: 30, bottom: 20, left: 30 }}>
                    <PolarGrid stroke="#334155" />
                    <PolarAngleAxis dataKey="subject" stroke="#94a3b8" tick={{ fill: '#cbd5e1', fontSize: 12, fontWeight: 600 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#475569" tick={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#f1f5f9' }}
                      itemStyle={{ color: '#34d399', fontWeight: 'bold' }}
                    />
                    <Radar name="Score" dataKey="score" stroke="#3b82f6" strokeWidth={3} fill="#3b82f6" fillOpacity={0.4} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Integrity / Movement Metrics */}
            <motion.div variants={itemVariants} className="lg:col-span-3 glass-card p-6 flex flex-col">
              <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <ShieldAlert size={20} className="text-amber-500" />
                Integrity Report
              </h3>
              
              <div className="space-y-4 flex-1">
                <IntegrityItem 
                  icon={<LayoutPanelLeft size={16} />} 
                  label="Tab Switches" 
                  count={integrity.tabSwitchCount} 
                />
                <IntegrityItem 
                  icon={<AlertTriangle size={16} />} 
                  label="Face Missing" 
                  count={integrity.faceOutOfFrameCount} 
                />
                <IntegrityItem 
                  icon={<Video size={16} />} 
                  label="Excessive Mvmt" 
                  count={integrity.excessiveMovementCount} 
                />
              </div>

              <div className={`mt-6 p-4 rounded-xl border ${
                totalViolations === 0 
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                  : totalViolations < 3 
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
              }`}>
                <div className="flex items-center gap-2 font-semibold text-sm mb-1">
                  {totalViolations === 0 ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
                  Status: {totalViolations === 0 ? 'Clear' : 'Violations Detected'}
                </div>
                {totalViolations > 0 && (
                  <p className="text-xs opacity-80 mt-1">This negatively impacted your Confidence score.</p>
                )}
              </div>
            </motion.div>
          </div>

          {/* AI Feedback */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FeedbackBlock 
              title="Strengths" 
              icon={<TrendingUp size={20} />} 
              items={report.strengths} 
              color="emerald" 
            />
            <FeedbackBlock 
              title="Weaknesses" 
              icon={<AlertTriangle size={20} />} 
              items={report.weaknesses} 
              color="rose" 
            />
            <FeedbackBlock 
              title="Actionable Suggestions" 
              icon={<Lightbulb size={20} />} 
              items={report.suggestions} 
              color="indigo" 
            />
          </div>

          {/* Per-Question Breakdown */}
          {report.perQuestionScores && report.perQuestionScores.length > 0 && (
            <motion.div variants={itemVariants} className="mt-12">
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                Detailed Q&A Breakdown
              </h2>
              
              <div className="space-y-6">
                {session.questionIds.map((q, idx) => {
                  const pScore = report.perQuestionScores.find(p => p.questionNumber === idx + 1);
                  const response = session.responseIds.find(r => String(r.questionId) === String(q._id));
                  
                  return (
                    <div key={q._id} className="glass-card overflow-hidden">
                      {/* Question Header */}
                      <div className="bg-slate-800/50 p-6 border-b border-slate-700">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-2 block">Question {idx + 1}</span>
                            <h4 className="text-lg font-semibold text-slate-100">{q.text}</h4>
                          </div>
                          {pScore && (
                            <div className="flex gap-3 flex-shrink-0 text-center">
                              <div className="bg-slate-900 rounded-lg p-2 border border-slate-700 min-w-[60px]">
                                <div className="text-xs text-slate-400 font-medium mb-1">Tech</div>
                                <div className={`text-lg font-bold ${pScore.technicalScore >= 80 ? 'text-emerald-400' : pScore.technicalScore >= 50 ? 'text-amber-400' : 'text-rose-400'}`}>
                                  {pScore.technicalScore}
                                </div>
                              </div>
                              <div className="bg-slate-900 rounded-lg p-2 border border-slate-700 min-w-[60px]">
                                <div className="text-xs text-slate-400 font-medium mb-1">Prof</div>
                                <div className={`text-lg font-bold ${pScore.professionalismScore >= 80 ? 'text-emerald-400' : pScore.professionalismScore >= 50 ? 'text-amber-400' : 'text-rose-400'}`}>
                                  {pScore.professionalismScore}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* What candidate said */}
                        <div>
                          <h5 className="text-sm font-semibold text-slate-400 mb-3 flex items-center gap-2">
                            <Mic size={16} /> Your Answer Transcript
                          </h5>
                          <div className="bg-slate-900/50 rounded-xl p-4 text-sm text-slate-300 leading-relaxed border border-slate-800">
                            {response?.transcript || <span className="italic text-slate-500">No audio detected or answer was silent.</span>}
                          </div>
                        </div>

                        {/* Model Answer & Feedback */}
                        <div className="space-y-6">
                          <div>
                            <h5 className="text-sm font-semibold text-slate-400 mb-3 flex items-center gap-2">
                              <CheckCircle size={16} className="text-emerald-500" /> Ideal Answer
                            </h5>
                            <div className="bg-emerald-900/10 rounded-xl p-4 text-sm text-emerald-200/80 leading-relaxed border border-emerald-500/20">
                              {q.modelAnswer || 'Model answer unavailable.'}
                            </div>
                          </div>

                          {pScore?.feedback && (
                            <div>
                              <h5 className="text-sm font-semibold text-slate-400 mb-3 flex items-center gap-2">
                                <Award size={16} className="text-indigo-400" /> Grading Feedback
                              </h5>
                              <div className="bg-indigo-900/10 rounded-xl p-4 text-sm text-indigo-200/80 leading-relaxed border border-indigo-500/20">
                                {pScore.feedback}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

        </motion.div>
      </div>
    </div>
  );
}

function IntegrityItem({ icon, label, count }) {
  const isZero = count === 0;
  return (
    <div className="flex items-center justify-between p-3 rounded-lg bg-slate-900/50 border border-slate-800">
      <div className="flex items-center gap-3 text-slate-300 text-sm font-medium">
        <span className={isZero ? 'text-slate-500' : 'text-amber-400'}>{icon}</span>
        {label}
      </div>
      <span className={`font-bold ${isZero ? 'text-slate-500' : 'text-rose-400'}`}>
        {count}
      </span>
    </div>
  );
}

function FeedbackBlock({ title, icon, items, color }) {
  if (!items || items.length === 0) return null;

  const colorConfig = {
    emerald: {
      icon: 'text-emerald-400',
      iconBg: 'bg-emerald-400/10',
      border: 'border-emerald-500/20',
      marker: 'marker:text-emerald-500',
    },
    rose: {
      icon: 'text-rose-400',
      iconBg: 'bg-rose-400/10',
      border: 'border-rose-500/20',
      marker: 'marker:text-rose-500',
    },
    indigo: {
      icon: 'text-indigo-400',
      iconBg: 'bg-indigo-400/10',
      border: 'border-indigo-500/20',
      marker: 'marker:text-indigo-500',
    },
  };

  const c = colorConfig[color];

  return (
    <div className={`glass-card p-6 ${c.border} h-full`}>
      <div className={`flex items-center gap-3 mb-5 pb-3 border-b border-slate-700/50 ${c.icon}`}>
        <div className={`p-2 rounded-lg ${c.iconBg}`}>{icon}</div>
        <h3 className="font-semibold text-lg">{title}</h3>
      </div>
      <ul className={`list-disc list-outside ml-5 space-y-3 text-slate-300 text-sm leading-relaxed ${c.marker}`}>
        {items.map((item, i) => (
          <li key={i} className="pl-1">{item}</li>
        ))}
      </ul>
    </div>
  );
}
