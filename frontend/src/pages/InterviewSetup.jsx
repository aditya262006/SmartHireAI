import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import { FileText, Monitor, CheckCircle, Upload, ChevronRight, Briefcase, Code, Database, Cloud, Smartphone, Settings } from 'lucide-react';

const CATEGORIES = [
  {
    name: 'Web Development',
    icon: <Monitor size={20} />,
    color: 'from-blue-500 to-cyan-500',
    fields: ['React', 'Angular', 'Vue.js', 'Node.js', 'Full-Stack', 'HTML/CSS']
  },
  {
    name: 'Programming',
    icon: <Code size={20} />,
    color: 'from-emerald-500 to-teal-500',
    fields: ['Python', 'Java', 'C++', 'JavaScript', 'Go', 'Rust']
  },
  {
    name: 'Data & AI',
    icon: <Database size={20} />,
    color: 'from-violet-500 to-purple-500',
    fields: ['Data Science', 'Machine Learning', 'Data Engineering', 'NLP']
  },
  {
    name: 'DevOps & Cloud',
    icon: <Cloud size={20} />,
    color: 'from-amber-500 to-orange-500',
    fields: ['AWS', 'Azure', 'Docker', 'Kubernetes']
  },
  {
    name: 'Mobile',
    icon: <Smartphone size={20} />,
    color: 'from-rose-500 to-pink-500',
    fields: ['React Native', 'Flutter']
  },
  {
    name: 'Other',
    icon: <Settings size={20} />,
    color: 'from-slate-400 to-slate-500',
    fields: ['System Design', 'SQL/Databases', 'Cybersecurity', 'Blockchain']
  }
];

export default function InterviewSetup() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('field'); // 'field' | 'resume'
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  
  // Field mode state
  const [selectedField, setSelectedField] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[0].name);
  
  // Resume mode state
  const [file, setFile] = useState(null);
  const [resumeId, setResumeId] = useState(null);
  const [skills, setSkills] = useState([]);
  
  // Shared state
  const [difficulty, setDifficulty] = useState('medium');
  const [type, setType] = useState('technical');
  const fileInputRef = useRef(null);

  const handleFileUpload = async (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;
    
    setFile(selectedFile);
    setLoading(true);
    setStatus('Parsing resume...');
    setError('');
    
    try {
      const formData = new FormData();
      formData.append('resume', selectedFile);
      const { data } = await api.post('/resume/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'x-session-id': localStorage.getItem('anonymousSessionId')
        }
      });
      
      setResumeId(data.resume._id);
      setSkills(data.resume.parsedData?.skills || []);
      setStatus('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to parse resume');
      setFile(null);
    } finally {
      setLoading(false);
    }
  };

  const handleStart = async () => {
    if (mode === 'field' && !selectedField) {
      setError('Please select a field first');
      return;
    }
    if (mode === 'resume' && !resumeId) {
      setError('Please upload a resume first');
      return;
    }

    setLoading(true);
    setStatus('Generating interview questions...');
    setError('');

    try {
      const payload = {
        mode,
        type,
        difficulty,
        field: mode === 'field' ? selectedField : undefined,
        resumeId: mode === 'resume' ? resumeId : undefined,
        domain: mode === 'field' ? selectedField : undefined
      };

      const { data } = await api.post('/interview/generate', payload, {
        headers: { 'x-session-id': localStorage.getItem('anonymousSessionId') }
      });
      
      navigate(`/system-check/${data.session._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate interview');
    } finally {
      setLoading(false);
      setStatus('');
    }
  };

  const isReady = (mode === 'field' && selectedField) || (mode === 'resume' && resumeId);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-12 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950">
      <div className="max-w-5xl mx-auto">
        <header className="mb-12 text-center md:text-left flex flex-col md:flex-row items-center justify-between">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-emerald-400 mb-2">
              SmartHire AI
            </h1>
            <p className="text-slate-400">Configure your mock interview session</p>
          </div>
        </header>

        {error && (
          <div className="mb-8 p-4 bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-xl">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {/* Mode Selection */}
            <div className="glass-card p-2 p-1 flex gap-2">
              <button
                onClick={() => setMode('field')}
                className={`flex-1 py-4 px-6 rounded-xl flex items-center justify-center gap-3 transition-all ${
                  mode === 'field' 
                    ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/50 shadow-lg shadow-indigo-500/10' 
                    : 'hover:bg-slate-800 text-slate-400 border border-transparent'
                }`}
              >
                <Briefcase size={20} />
                <span className="font-semibold">Field-Based</span>
              </button>
              <button
                onClick={() => setMode('resume')}
                className={`flex-1 py-4 px-6 rounded-xl flex items-center justify-center gap-3 transition-all ${
                  mode === 'resume' 
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow-lg shadow-emerald-500/10' 
                    : 'hover:bg-slate-800 text-slate-400 border border-transparent'
                }`}
              >
                <FileText size={20} />
                <span className="font-semibold">Resume-Based</span>
              </button>
            </div>

            <AnimatePresence mode="wait">
              {mode === 'field' ? (
                <motion.div
                  key="field"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="glass-card p-6"
                >
                  <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-sm">1</span>
                    Select your field
                  </h2>
                  
                  <div className="flex gap-4 overflow-x-auto pb-4 mb-4 scrollbar-hide">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.name}
                        onClick={() => setSelectedCategory(cat.name)}
                        className={`whitespace-nowrap px-4 py-2 rounded-full border text-sm font-medium transition-all ${
                          selectedCategory === cat.name
                            ? 'border-indigo-500 bg-indigo-500/10 text-indigo-300'
                            : 'border-slate-700 hover:border-slate-500 text-slate-400'
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {CATEGORIES.find(c => c.name === selectedCategory)?.fields.map(field => (
                      <button
                        key={field}
                        onClick={() => setSelectedField(field)}
                        className={`p-4 rounded-xl border text-left transition-all ${
                          selectedField === field
                            ? 'border-indigo-500 bg-indigo-500/20 text-indigo-100 shadow-md shadow-indigo-500/10'
                            : 'border-slate-700 bg-slate-800/50 text-slate-300 hover:border-slate-500 hover:bg-slate-800'
                        }`}
                      >
                        {field}
                      </button>
                    ))}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="resume"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="glass-card p-6"
                >
                  <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-sm">1</span>
                    Upload your resume
                  </h2>
                  
                  {!resumeId ? (
                    <div 
                      onClick={() => !loading && fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-2xl p-10 text-center transition-colors cursor-pointer ${
                        loading ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-slate-700 hover:border-emerald-500/50 hover:bg-slate-800/50'
                      }`}
                    >
                      <Upload size={32} className={`mx-auto mb-4 ${loading ? 'text-emerald-400 animate-bounce' : 'text-slate-400'}`} />
                      <p className="text-slate-200 font-medium mb-1">
                        {loading ? 'Processing...' : 'Click to upload PDF resume'}
                      </p>
                      <p className="text-slate-500 text-sm">Maximum file size: 5MB</p>
                      <input 
                        type="file" 
                        accept=".pdf" 
                        className="hidden" 
                        ref={fileInputRef}
                        onChange={handleFileUpload}
                        disabled={loading}
                      />
                    </div>
                  ) : (
                    <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-6">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                            <CheckCircle size={24} />
                          </div>
                          <div>
                            <p className="font-semibold text-emerald-100">Resume Uploaded Successfully</p>
                            <p className="text-sm text-emerald-400/80">{file?.name}</p>
                          </div>
                        </div>
                        <button 
                          onClick={() => { setResumeId(null); setFile(null); setSkills([]); }}
                          className="text-xs text-slate-400 hover:text-slate-200 underline"
                        >
                          Change
                        </button>
                      </div>
                      
                      {skills.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-emerald-500/20">
                          <p className="text-xs font-medium text-emerald-400/70 mb-2 uppercase tracking-wider">Detected Skills</p>
                          <div className="flex flex-wrap gap-2">
                            {skills.slice(0, 8).map(skill => (
                              <span key={skill} className="px-2 py-1 rounded-md bg-emerald-500/20 border border-emerald-500/30 text-xs text-emerald-200">
                                {skill}
                              </span>
                            ))}
                            {skills.length > 8 && (
                              <span className="px-2 py-1 rounded-md text-xs text-emerald-400/70">
                                +{skills.length - 8} more
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="space-y-6">
            <div className="glass-card p-6">
              <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-slate-800 text-slate-300 flex items-center justify-center text-sm">2</span>
                Settings
              </h2>
              
              <div className="space-y-5">
                <div>
                  <label className="text-xs font-medium text-slate-400 mb-2 block uppercase tracking-wider">Interview Type</label>
                  <select 
                    value={type} 
                    onChange={e => setType(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="technical">Technical</option>
                    <option value="hr">HR / Behavioral</option>
                  </select>
                </div>
                
                <div>
                  <label className="text-xs font-medium text-slate-400 mb-2 block uppercase tracking-wider">Difficulty</label>
                  <div className="flex flex-col gap-2">
                    {[
                      { id: 'easy', label: 'Easy', desc: '5 questions' },
                      { id: 'medium', label: 'Medium', desc: '7 questions' },
                      { id: 'hard', label: 'Hard', desc: '10 questions' }
                    ].map(diff => (
                      <button
                        key={diff.id}
                        onClick={() => setDifficulty(diff.id)}
                        className={`flex items-center justify-between px-4 py-3 rounded-xl border transition-all ${
                          difficulty === diff.id
                            ? 'border-indigo-500 bg-indigo-500/20 text-indigo-100'
                            : 'border-slate-700 bg-slate-800/50 text-slate-400 hover:border-slate-500'
                        }`}
                      >
                        <span className="font-medium capitalize">{diff.label}</span>
                        <span className="text-xs opacity-70">{diff.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={handleStart}
              disabled={!isReady || loading}
              className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-xl ${
                isReady && !loading
                  ? 'bg-gradient-to-r from-indigo-600 to-emerald-600 hover:from-indigo-500 hover:to-emerald-500 text-white shadow-indigo-500/25'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              }`}
            >
              {loading ? (
                <span className="animate-pulse">{status}</span>
              ) : (
                <>Generate Interview <ChevronRight size={20} /></>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
