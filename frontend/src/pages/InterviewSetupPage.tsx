import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Clock,
  FileText,
  Keyboard,
  Mic,
  Sparkles,
} from 'lucide-react';
import { resumeService } from '../services/resumeService';
import { interviewService } from '../services/interviewService';
import { AnswerMode, InterviewDifficulty, Resume } from '../types';
import { ApiError } from '../services/apiClient';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

const ROLES = [
  'Software Developer',
  'Python Developer',
  'Data Analyst',
  'Data Engineer',
  'Frontend Developer',
  'Backend Developer',
  'Java Developer',
  'AI/ML Engineer',
  'Cloud Engineer',
  'Custom Role',
];

const INTERVIEW_TYPES = [
  { id: 'General interview', desc: 'Balanced mix of fundamentals, projects, and communication.' },
  { id: 'Technical interview', desc: 'Core concepts, architecture, and problem-solving depth.' },
  { id: 'HR interview', desc: 'Career goals, motivation, teamwork, and situational fit.' },
  { id: 'Coding interview', desc: 'Algorithmic reasoning, complexity analysis, and edge cases.' },
  { id: 'Project-based interview', desc: 'Deep dive into projects and internships on your resume.' },
  { id: 'Behavioral interview', desc: 'STAR-format leadership, ownership, and conflict scenarios.' },
  { id: 'Company-oriented interview', desc: 'Tailored to your target company and role expectations.' },
];

const DIFFICULTIES: { id: InterviewDifficulty; title: string; desc: string }[] = [
  {
    id: 'easy',
    title: 'Easy',
    desc: 'Foundational concepts, straightforward project walkthroughs, and supportive pacing.',
  },
  {
    id: 'medium',
    title: 'Medium',
    desc: 'Standard placement & industry bar with trade-offs, edge cases, and follow-up probes.',
  },
  {
    id: 'hard',
    title: 'Hard',
    desc: 'Deep systems reasoning, optimization constraints, and rigorous follow-up questioning.',
  },
];

const STEP_LABELS = [
  'Job Role',
  'Interview Type',
  'Difficulty',
  'Answer Mode',
  'Duration',
  'Context & Resume',
  'Confirm & Start',
];

export const InterviewSetupPage: React.FC = () => {
  const [step, setStep] = useState(1);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<number | null>(null);

  const [jobRole, setJobRole] = useState('Software Developer');
  const [customRole, setCustomRole] = useState('');
  const [interviewType, setInterviewType] = useState('Technical interview');
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>('medium');
  const [answerMode, setAnswerMode] = useState<AnswerMode>('text');
  const [durationMinutes, setDurationMinutes] = useState<10 | 20 | 30>(20);
  const [contextType, setContextType] = useState<'general' | 'company' | 'job_description'>('general');
  const [company, setCompany] = useState('');
  const [jobDescription, setJobDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    resumeService
      .list()
      .then((list) => {
        setResumes(list);
        if (list.length > 0) setSelectedResumeId(list[0].id);
      })
      .catch(() => {
        // Optional resume selection; user can still configure without one
      });
  }, []);

  const finalRole = jobRole === 'Custom Role' ? customRole.trim() : jobRole;

  const canProceed = () => {
    if (step === 1 && jobRole === 'Custom Role' && customRole.trim().length < 2) {
      setError('Please enter your custom target role.');
      return false;
    }
    if (step === 6 && contextType === 'company' && !company.trim()) {
      setError('Please enter the target company name.');
      return false;
    }
    if (step === 6 && contextType === 'job_description' && jobDescription.trim().length < 20) {
      setError('Please paste a brief job description (at least 20 characters).');
      return false;
    }
    setError(null);
    return true;
  };

  const handleStart = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const created = await interviewService.create({
        resume_id: selectedResumeId,
        job_role: finalRole || 'Software Developer',
        interview_type: interviewType,
        difficulty,
        answer_mode: answerMode,
        duration_minutes: durationMinutes,
        context_type: contextType,
        company: company.trim() || null,
        job_description: jobDescription.trim() || null,
      });
      navigate(`/interviews/${created.id}/room`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to create interview session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink-primary">Configure Mock Interview</h1>
        <p className="text-sm text-ink-secondary mt-1">
          Customize your session in 7 quick steps before entering the AI Interview Room.
        </p>
      </div>

      {/* Stepper */}
      <Card padding="sm">
        <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
          {STEP_LABELS.map((label, idx) => {
            const num = idx + 1;
            const active = step === num;
            const done = step > num;
            return (
              <button
                key={label}
                type="button"
                onClick={() => {
                  if (num < step) setStep(num);
                }}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-accent-soft text-accent-primary'
                    : done
                    ? 'text-ink-primary hover:bg-canvas'
                    : 'text-ink-secondary opacity-70 cursor-default'
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full flex items-center justify-center text-[11px] font-semibold ${
                    done
                      ? 'bg-status-success text-white'
                      : active
                      ? 'bg-accent-primary text-white'
                      : 'bg-canvas border border-border-subtle'
                  }`}
                >
                  {done ? <Check className="h-3 w-3" /> : num}
                </span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {error && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-sm text-status-error">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <Card padding="lg" className="space-y-6">
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-ink-primary">Step 1: Select Job Role</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ROLES.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setJobRole(role)}
                  className={`p-3.5 rounded-xl border text-left text-sm font-medium transition-all ${
                    jobRole === role
                      ? 'border-accent-primary bg-accent-soft/60 text-accent-primary'
                      : 'border-border-subtle bg-canvas text-ink-primary hover:border-accent-primary/40'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
            {jobRole === 'Custom Role' && (
              <input
                type="text"
                value={customRole}
                onChange={(e) => setCustomRole(e.target.value)}
                placeholder="Enter custom role title (e.g. Site Reliability Engineer)"
                className="w-full h-11 px-3.5 rounded-xl bg-canvas border border-border-subtle text-sm text-ink-primary focus:outline-none focus:ring-2 focus:ring-accent-primary/30"
              />
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-ink-primary">Step 2: Select Interview Type</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {INTERVIEW_TYPES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setInterviewType(item.id)}
                  className={`p-4 rounded-xl border text-left space-y-1 transition-all ${
                    interviewType === item.id
                      ? 'border-accent-primary bg-accent-soft/60'
                      : 'border-border-subtle bg-canvas hover:border-accent-primary/40'
                  }`}
                >
                  <p className="text-sm font-semibold text-ink-primary">{item.id}</p>
                  <p className="text-xs text-ink-secondary leading-relaxed">{item.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-ink-primary">Step 3: Select Difficulty</h2>
            <div className="grid sm:grid-cols-3 gap-4">
              {DIFFICULTIES.map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setDifficulty(lvl.id)}
                  className={`p-4 rounded-xl border text-left space-y-2 transition-all ${
                    difficulty === lvl.id
                      ? 'border-accent-primary bg-accent-soft/60'
                      : 'border-border-subtle bg-canvas hover:border-accent-primary/40'
                  }`}
                >
                  <Badge tone={lvl.id === 'easy' ? 'success' : lvl.id === 'medium' ? 'warning' : 'error'}>
                    {lvl.title}
                  </Badge>
                  <p className="text-xs text-ink-secondary leading-relaxed">{lvl.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-ink-primary">Step 4: Select Answer Mode</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setAnswerMode('text')}
                className={`p-5 rounded-xl border text-left space-y-2 transition-all ${
                  answerMode === 'text'
                    ? 'border-accent-primary bg-accent-soft/60'
                    : 'border-border-subtle bg-canvas hover:border-accent-primary/40'
                }`}
              >
                <Keyboard className="h-5 w-5 text-accent-primary" />
                <p className="text-sm font-semibold text-ink-primary">Text-Based</p>
                <p className="text-xs text-ink-secondary">
                  Type structured answers in a distraction-free editor with character counter.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setAnswerMode('voice')}
                className={`p-5 rounded-xl border text-left space-y-2 transition-all ${
                  answerMode === 'voice'
                    ? 'border-accent-primary bg-accent-soft/60'
                    : 'border-border-subtle bg-canvas hover:border-accent-primary/40'
                }`}
              >
                <Mic className="h-5 w-5 text-accent-primary" />
                <p className="text-sm font-semibold text-ink-primary">Voice-Based</p>
                <p className="text-xs text-ink-secondary">
                  Listen to spoken questions and answer via microphone with transcript editing &amp; text fallback.
                </p>
              </button>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-ink-primary">Step 5: Select Interview Duration</h2>
            <div className="grid sm:grid-cols-3 gap-4">
              {([10, 20, 30] as const).map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDurationMinutes(mins)}
                  className={`p-5 rounded-xl border text-left space-y-2 transition-all ${
                    durationMinutes === mins
                      ? 'border-accent-primary bg-accent-soft/60'
                      : 'border-border-subtle bg-canvas hover:border-accent-primary/40'
                  }`}
                >
                  <Clock className="h-5 w-5 text-accent-primary" />
                  <p className="text-base font-bold text-ink-primary tabular-nums">{mins} minutes</p>
                  <p className="text-xs text-ink-secondary">
                    {mins === 10
                      ? 'Quick sprint (~4 questions)'
                      : mins === 20
                      ? 'Standard round (~6 questions)'
                      : 'Comprehensive round (~8 questions)'}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-ink-primary">Step 6: Interview Context &amp; Resume</h2>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-ink-primary">
                Attach Resume (Recommended for personalized questions)
              </label>
              {resumes.length > 0 ? (
                <select
                  value={selectedResumeId ?? ''}
                  onChange={(e) => setSelectedResumeId(e.target.value ? Number(e.target.value) : null)}
                  className="w-full h-10 px-3 rounded-lg bg-canvas border border-border-subtle text-sm text-ink-primary"
                >
                  <option value="">No resume (role-based questions only)</option>
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.file_name} {r.quality_score ? `(Score: ${r.quality_score}/100)` : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="p-3 rounded-lg bg-canvas border border-border-subtle flex items-center justify-between gap-3">
                  <span className="text-xs text-ink-secondary flex items-center gap-2">
                    <FileText className="h-4 w-4" /> No resume uploaded yet. You can still run role-based interviews.
                  </span>
                  <Button size="sm" variant="outline" onClick={() => navigate('/resume')}>
                    Upload Resume
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-ink-primary">Preparation Context</label>
              <div className="grid sm:grid-cols-3 gap-3">
                {[
                  { id: 'general' as const, label: 'General job preparation' },
                  { id: 'company' as const, label: 'Company-oriented preparation' },
                  { id: 'job_description' as const, label: 'Job description-based' },
                ].map((ctx) => (
                  <button
                    key={ctx.id}
                    type="button"
                    onClick={() => setContextType(ctx.id)}
                    className={`p-3 rounded-xl border text-left text-xs font-medium transition-all ${
                      contextType === ctx.id
                        ? 'border-accent-primary bg-accent-soft/60 text-accent-primary'
                        : 'border-border-subtle bg-canvas text-ink-primary'
                    }`}
                  >
                    {ctx.label}
                  </button>
                ))}
              </div>
            </div>

            {(contextType === 'company' || contextType === 'job_description') && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-ink-primary">
                    Company Name {contextType === 'company' ? '*' : '(Optional)'}
                  </label>
                  <div className="relative">
                    <Building2 className="h-4 w-4 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="e.g. Stripe, Atlassian, Infosys"
                      className="w-full h-10 pl-9 pr-3 rounded-lg bg-canvas border border-border-subtle text-sm text-ink-primary"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-ink-primary">
                    Job Description {contextType === 'job_description' ? '*' : '(Optional)'}
                  </label>
                  <textarea
                    rows={4}
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste key responsibilities and required skills from the job posting..."
                    className="w-full p-3 rounded-xl bg-canvas border border-border-subtle text-sm text-ink-primary"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {step === 7 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-ink-primary">Step 7: Confirm &amp; Start Interview</h2>
            <p className="text-xs text-ink-secondary">
              Review your setup. Scores will remain hidden during the interview so you can focus naturally.
            </p>
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              {[
                { label: 'Target Role', value: finalRole || 'Software Developer' },
                { label: 'Interview Type', value: interviewType },
                { label: 'Difficulty', value: difficulty.toUpperCase() },
                { label: 'Answer Mode', value: answerMode === 'voice' ? 'Voice (with Text Fallback)' : 'Text' },
                { label: 'Duration', value: `${durationMinutes} minutes` },
                {
                  label: 'Context',
                  value:
                    contextType === 'general'
                      ? 'General Preparation'
                      : company
                      ? `${contextType.replace('_', ' ')} (${company})`
                      : contextType.replace('_', ' '),
                },
              ].map((row) => (
                <div key={row.label} className="p-3.5 rounded-xl bg-canvas border border-border-subtle">
                  <p className="text-xs text-ink-secondary">{row.label}</p>
                  <p className="font-semibold text-ink-primary mt-0.5">{row.value}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="pt-4 border-t border-border-subtle flex items-center justify-between gap-3">
          <Button
            variant="outline"
            disabled={step === 1}
            icon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
          >
            Back
          </Button>

          {step < 7 ? (
            <Button
              icon={<ArrowRight className="h-4 w-4" />}
              onClick={() => {
                if (canProceed()) setStep((s) => s + 1);
              }}
            >
              Continue
            </Button>
          ) : (
            <Button
              loading={submitting}
              icon={<Sparkles className="h-4 w-4" />}
              onClick={handleStart}
            >
              Start Interview Room
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
};
