import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Brain,
  CheckCircle2,
  ChevronDown,
  Code2,
  Compass,
  FileSearch,
  Layers,
  Menu,
  Mic,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  UserCheck,
  X,
} from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ProgressRing } from '../components/ui/ProgressRing';
import { useAuth } from '../context/AuthContext';

const features = [
  {
    icon: FileSearch,
    title: 'AI Resume Analysis',
    description:
      'Extract skills, projects, internships, and education from PDF or DOCX resumes with structured quality scoring and gap detection.',
  },
  {
    icon: Target,
    title: 'Personalized Interviews',
    description:
      'Questions adapt to your actual resume, target job role, difficulty level, and optional company or job description context.',
  },
  {
    icon: Mic,
    title: 'Voice-Based Interviews',
    description:
      'Listen to spoken interviewer questions and answer via speech-to-text with editable transcripts and instant text fallback.',
  },
  {
    icon: Brain,
    title: 'Intelligent Answer Evaluation',
    description:
      'Every response is scored against a 7-dimension rubric with concrete strengths, missing concepts, and a model improved answer.',
  },
  {
    icon: BarChart3,
    title: 'Performance Analytics',
    description:
      'Track score progression, skill-wise accuracy, and frequently missed topics across all completed interview sessions.',
  },
  {
    icon: Sparkles,
    title: 'Resume Improvement',
    description:
      'Receive targeted bullet-point rewrite suggestions and role-specific skill gaps without inventing fake experience.',
  },
];

const steps = [
  {
    number: '01',
    title: 'Upload Resume',
    description: 'Drop your PDF or DOCX resume to extract verified projects, skills, and experience.',
  },
  {
    number: '02',
    title: 'Customize Interview',
    description: 'Pick your target role, interview type, difficulty, duration, and text or voice mode.',
  },
  {
    number: '03',
    title: 'Attend Interview',
    description: 'Answer contextual questions and dynamic follow-ups inside a focused interview room.',
  },
  {
    number: '04',
    title: 'Analyze Results',
    description: 'Review your 7-dimension rubric breakdown, question-by-question feedback, and sample answers.',
  },
  {
    number: '05',
    title: 'Improve and Repeat',
    description: 'Follow your personalized learning roadmap and measure real score gains over time.',
  },
];

const categories = [
  { icon: Code2, label: 'Technical & Coding', desc: 'Data structures, algorithms, debugging, and core CS concepts.' },
  { icon: Layers, label: 'Project Deep-Dive', desc: 'Architecture, trade-offs, and ownership questions from your resume.' },
  { icon: UserCheck, label: 'Behavioral & HR', desc: 'Structured STAR storytelling, teamwork, conflict, and leadership.' },
  { icon: Compass, label: 'Role & Company Prep', desc: 'Tailored simulations for SWE, Data, Cloud, AI/ML, and JD matching.' },
];

const faqs = [
  {
    q: 'How does InterviewIQ personalize mock interviews?',
    a: 'When you upload your resume and choose a target role, difficulty, and optional job description, the AI interviewer references your real projects and skills to generate relevant questions and follow-ups.',
  },
  {
    q: 'Do I need a microphone to practice?',
    a: 'No. Every interview supports comfortable text-based answers. Where your browser supports the Web Speech API, you can also enable voice mode with full transcript review and text fallback.',
  },
  {
    q: 'Are scores based on answer length or real rubric criteria?',
    a: 'Scores are computed across seven explicit rubric dimensions including correctness, conceptual understanding, problem-solving, clarity, relevance, and project depth—never word count alone.',
  },
  {
    q: 'Is my resume or interview data shared with anyone?',
    a: 'No. Your resumes, transcripts, and analytics are strictly scoped to your authenticated account and can be deleted anytime from Settings.',
  },
];

export const LandingPage: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div id="home" className="min-h-screen bg-canvas text-ink-primary">
      {/* Navbar */}
      <header className="sticky top-0 z-40 bg-surface/90 backdrop-blur border-b border-border-subtle">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/">
            <Logo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-secondary">
            <a href="#home" className="hover:text-ink-primary transition-colors">
              Home
            </a>
            <a href="#features" className="hover:text-ink-primary transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-ink-primary transition-colors">
              How It Works
            </a>
            <a href="#about" className="hover:text-ink-primary transition-colors">
              About
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <Button onClick={() => navigate('/dashboard')} icon={<ArrowRight className="h-4 w-4" />}>
                Go to Dashboard
              </Button>
            ) : (
              <>
                <Button variant="ghost" onClick={() => navigate('/login')}>
                  Login
                </Button>
                <Button onClick={() => navigate('/register')}>Get Started</Button>
              </>
            )}
          </div>

          <button
            type="button"
            className="md:hidden p-2 rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-canvas"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border-subtle bg-surface px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-sm font-medium text-ink-secondary">
              <a href="#home" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Home
              </a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Features
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                How It Works
              </a>
              <a href="#about" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                About
              </a>
            </div>
            <div className="pt-2 flex flex-col gap-2">
              {user ? (
                <Button onClick={() => navigate('/dashboard')}>Go to Dashboard</Button>
              ) : (
                <>
                  <Button variant="outline" onClick={() => navigate('/login')}>
                    Login
                  </Button>
                  <Button onClick={() => navigate('/register')}>Get Started</Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="pt-14 pb-20 sm:pt-20 sm:pb-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="lg:col-span-6 space-y-6"
            >
              <Badge tone="accent" className="px-3 py-1">
                <Sparkles className="h-3.5 w-3.5" />
                AI-Powered Interview Preparation
              </Badge>

              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-ink-primary leading-[1.12]">
                Your Next Interview Starts Here.
              </h1>

              <p className="text-base sm:text-lg text-ink-secondary leading-relaxed max-w-xl">
                Practice smarter with AI-powered mock interviews tailored to your resume, skills,
                and dream job. Discover your strengths, improve your weaknesses, and walk into
                every interview with confidence.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  size="lg"
                  onClick={() => navigate(user ? '/interviews/new' : '/register')}
                  icon={<ArrowRight className="h-4 w-4" />}
                >
                  Start Practicing
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => {
                    document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  Explore Features
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2 text-xs font-medium text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-status-success" />
                  Resume-grounded questions
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-status-success" />
                  7-dimension rubric feedback
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-status-success" />
                  Text &amp; Voice modes
                </span>
              </div>
            </motion.div>

            {/* Bento Product Preview (inspired by structured SaaS showcase) */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08 }}
              className="lg:col-span-6"
            >
              <div className="grid sm:grid-cols-12 gap-4">
                {/* Left Bento Column: Question Progression Card */}
                <Card padding="sm" className="sm:col-span-5 space-y-3 bg-surface">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink-primary">Adaptive Question Flow</span>
                    <Badge tone="accent">Live</Badge>
                  </div>
                  <div className="space-y-2.5 pt-1">
                    {[
                      { num: 1, text: 'Walk me through your distributed cache project.', active: false, done: true },
                      { num: 2, text: 'How did you handle cache invalidation under load?', active: true, done: false },
                      { num: 3, text: 'Design a rate limiter for API endpoints.', active: false, done: false },
                      { num: 4, text: 'Tell me about a time you resolved a production bug.', active: false, done: false },
                    ].map((q) => (
                      <div
                        key={q.num}
                        className={`flex items-start gap-2.5 p-2 rounded-lg border text-xs ${
                          q.active
                            ? 'bg-accent-soft/70 border-accent-primary/30 text-ink-primary'
                            : 'bg-canvas border-border-subtle text-ink-secondary'
                        }`}
                      >
                        <span
                          className={`h-5 w-5 rounded-full shrink-0 flex items-center justify-center text-[10px] font-semibold ${
                            q.active
                              ? 'bg-accent-primary text-white'
                              : q.done
                              ? 'bg-status-success text-white'
                              : 'bg-surface border border-border-subtle text-ink-secondary'
                          }`}
                        >
                          {q.num}
                        </span>
                        <span className="leading-snug">{q.text}</span>
                      </div>
                    ))}
                  </div>
                </Card>

                {/* Right Bento Column: Interview Room + Rubric Preview */}
                <div className="sm:col-span-7 space-y-4">
                  <Card padding="sm" className="space-y-3">
                    <div className="flex items-center justify-between border-b border-border-subtle pb-2.5">
                      <div>
                        <p className="text-xs font-semibold text-ink-primary">
                          Backend Developer · Medium
                        </p>
                        <p className="text-[11px] text-ink-secondary">
                          Follow-up generated from resume project
                        </p>
                      </div>
                      <span className="text-xs font-medium tabular-nums px-2 py-1 rounded-md bg-canvas border border-border-subtle">
                        14:22
                      </span>
                    </div>

                    <div className="p-3 rounded-lg bg-canvas border border-border-subtle space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-ink-secondary">
                        <span className="font-medium text-accent-primary">AI Interviewer</span>
                        <span>Question 2 of 6</span>
                      </div>
                      <p className="text-xs text-ink-primary leading-relaxed font-medium">
                        &ldquo;In your URL shortener project, why did you choose Redis alongside MySQL,
                        and how do you prevent key collisions?&rdquo;
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-ink-secondary inline-flex items-center gap-1.5">
                        <Mic className="h-3.5 w-3.5 text-accent-primary" />
                        Voice &amp; Text Ready
                      </span>
                      <span className="text-[11px] font-medium text-accent-primary">
                        Scores hidden until completion
                      </span>
                    </div>
                  </Card>

                  <Card padding="sm" className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <ProgressRing value={86} size={64} strokeWidth={6} />
                      <div>
                        <p className="text-xs font-semibold text-ink-primary">Sample Evaluation Rubric</p>
                        <p className="text-[11px] text-ink-secondary mt-0.5">
                          7 structured dimensions + model answer
                        </p>
                      </div>
                    </div>
                    <div className="hidden sm:flex flex-col gap-1 text-right text-[11px]">
                      <span className="text-status-success font-medium">Clarity 90%</span>
                      <span className="text-accent-primary font-medium">Depth 84%</span>
                    </div>
                  </Card>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Platform Pillars Bar */}
      <section className="border-y border-border-subtle bg-surface py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-6 text-center sm:text-left">
          {[
            { label: 'Built for Placement Prep', value: 'Students & Grads' },
            { label: 'Evaluation Framework', value: '7 Rubric Metrics' },
            { label: 'Input Flexibility', value: 'Voice + Text Mode' },
            { label: 'Data Integrity', value: 'Zero Fake Scores' },
          ].map((stat) => (
            <div key={stat.label} className="space-y-1">
              <p className="text-xs font-medium text-ink-secondary">{stat.label}</p>
              <p className="text-base font-semibold text-ink-primary">{stat.value}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl space-y-3 mb-12">
            <Badge tone="neutral">Platform Capabilities</Badge>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink-primary">
              Everything required to go from resume to offer-ready.
            </h2>
            <p className="text-ink-secondary text-sm sm:text-base">
              Every module in InterviewIQ works together—from parsing your resume to generating
              targeted follow-ups and tracking topic-level improvement.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, idx) => {
              const Icon = f.icon;
              return (
                <motion.div
                  key={f.title}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                >
                  <Card hover className="h-full flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="h-10 w-10 rounded-lg bg-accent-soft text-accent-primary flex items-center justify-center">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="text-base font-semibold text-ink-primary">{f.title}</h3>
                      <p className="text-sm text-ink-secondary leading-relaxed">{f.description}</p>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-surface border-y border-border-subtle px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl space-y-3 mb-12">
            <Badge tone="accent">Workflow</Badge>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink-primary">
              A structured 5-step preparation loop.
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {steps.map((step) => (
              <Card key={step.number} className="bg-canvas flex flex-col justify-between space-y-3">
                <span className="text-xs font-semibold text-accent-primary tabular-nums">
                  STEP {step.number}
                </span>
                <h3 className="text-sm font-semibold text-ink-primary">{step.title}</h3>
                <p className="text-xs text-ink-secondary leading-relaxed">{step.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Interview Categories */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2 max-w-xl">
              <Badge tone="neutral">Interview Tracks</Badge>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink-primary">
                Practice the exact format you will face.
              </h2>
            </div>
            <Button variant="outline" onClick={() => navigate(user ? '/interviews/new' : '/register')}>
              Configure an Interview
            </Button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {categories.map((cat) => {
              const Icon = cat.icon;
              return (
                <Card key={cat.label} hover className="space-y-3">
                  <div className="h-9 w-9 rounded-lg bg-canvas border border-border-subtle text-accent-primary flex items-center justify-center">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-ink-primary">{cat.label}</h3>
                  <p className="text-xs text-ink-secondary leading-relaxed">{cat.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* About / Benefits Section */}
      <section id="about" className="py-20 bg-surface border-y border-border-subtle px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <Badge tone="accent">Why InterviewIQ</Badge>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink-primary">
              Built for measurable growth, not generic chat.
            </h2>
            <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
              Most students fail interviews not because they lack effort, but because they never
              receive honest, structured feedback on how their answers sound under pressure.
              InterviewIQ separates live practice from rubric evaluation so you stay focused during
              the session and get actionable coaching afterward.
            </p>
          </div>

          <div className="lg:col-span-6 grid sm:grid-cols-2 gap-4">
            {[
              {
                icon: ShieldCheck,
                title: 'Prompt-Safe Resume Parsing',
                text: 'Resumes are parsed purely as candidate context and never fabricate experience.',
              },
              {
                icon: TrendingUp,
                title: 'Real Stored Analytics',
                text: 'Dashboards reflect only your actual completed interviews and topic trends.',
              },
              {
                icon: Brain,
                title: 'Adaptive Follow-Ups',
                text: 'Follow-up questions probe edge cases and reasoning based on your prior answer.',
              },
              {
                icon: Compass,
                title: 'Actionable Roadmap',
                text: 'Weak topics automatically generate a prioritized checklist of study activities.',
              },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <Card key={b.title} padding="sm" className="bg-canvas space-y-2">
                  <Icon className="h-4 w-4 text-accent-primary" />
                  <h3 className="text-sm font-semibold text-ink-primary">{b.title}</h3>
                  <p className="text-xs text-ink-secondary leading-relaxed">{b.text}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          <div className="text-center space-y-2 mb-10">
            <Badge tone="neutral">FAQ</Badge>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink-primary">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <Card key={item.q} padding="none" className="overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-canvas/60 transition-colors"
                  >
                    <span className="text-sm font-semibold text-ink-primary">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-ink-secondary shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-ink-secondary leading-relaxed border-t border-border-subtle pt-3">
                      {item.a}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          <Card padding="lg" className="bg-surface border-accent-primary/25 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <h2 className="text-2xl font-bold tracking-tight text-ink-primary">
                Ready for your next technical or HR round?
              </h2>
              <p className="text-sm text-ink-secondary">
                Upload your resume, launch a tailored mock interview, and get rubric-backed feedback in minutes.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Button size="lg" onClick={() => navigate(user ? '/dashboard' : '/register')}>
                Start Practicing Free
              </Button>
            </div>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border-subtle bg-surface py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <Logo size="sm" showTagline />
          <div className="flex items-center gap-6 text-xs text-ink-secondary">
            <a href="#features" className="hover:text-ink-primary">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-ink-primary">
              How It Works
            </a>
            <Link to="/login" className="hover:text-ink-primary">
              Login
            </Link>
            <Link to="/register" className="hover:text-ink-primary">
              Register
            </Link>
          </div>
          <p className="text-xs text-ink-secondary">
            &copy; {new Date().getFullYear()} InterviewIQ. AI estimates assist preparation.
          </p>
        </div>
      </footer>
    </div>
  );
};
