import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  Compass,
  FileText,
  Mic,
  Play,
  TrendingUp,
  Upload,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { analyticsService } from '../services/analyticsService';
import { AnalyticsOverview } from '../types';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { EmptyState, SkeletonLine } from '../components/ui/EmptyState';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    analyticsService
      .overview()
      .then((data) => {
        if (active) setOverview(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load dashboard overview.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonLine className="h-9 w-64" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="space-y-3">
              <SkeletonLine className="h-4 w-28" />
              <SkeletonLine className="h-8 w-20" />
            </Card>
          ))}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="h-72"><SkeletonLine className="h-full w-full" /></Card>
          <Card className="h-72"><SkeletonLine className="h-full w-full" /></Card>
        </div>
      </div>
    );
  }

  const stats = [
    {
      label: 'Interviews Completed',
      value: overview ? String(overview.total_interviews_completed) : '0',
      icon: CheckCircle2,
      hint: overview?.total_interviews_completed ? 'Completed sessions' : 'No completed sessions yet',
    },
    {
      label: 'Average Score',
      value: overview?.average_score !== null && overview?.average_score !== undefined
        ? `${Math.round(overview.average_score)}%`
        : '—',
      icon: BarChart3,
      hint: 'Across completed rounds',
    },
    {
      label: 'Best Score',
      value: overview?.best_score !== null && overview?.best_score !== undefined
        ? `${Math.round(overview.best_score)}%`
        : '—',
      icon: Award,
      hint: 'Personal highest rating',
    },
    {
      label: 'Improvement',
      value:
        overview?.improvement_percentage !== null && overview?.improvement_percentage !== undefined
          ? `${overview.improvement_percentage >= 0 ? '+' : ''}${overview.improvement_percentage.toFixed(1)}%`
          : '—',
      icon: TrendingUp,
      hint: 'First vs latest interview',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary">
            Welcome back, {user?.name?.split(' ')[0] || 'Candidate'}!
          </h1>
          <p className="text-sm text-ink-secondary mt-1">
            Track your mock interview readiness and focus on your highest-impact improvements.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" icon={<Upload className="h-4 w-4" />} onClick={() => navigate('/resume')}>
            Upload Resume
          </Button>
          <Button icon={<Play className="h-4 w-4" />} onClick={() => navigate('/interviews/new')}>
            Quick Start Interview
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-red-200 bg-red-50/70 dark:bg-red-950/30 text-sm text-status-error">
          {error}
        </Card>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.04 }}
            >
              <Card className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-ink-secondary">{stat.label}</span>
                  <div className="h-8 w-8 rounded-lg bg-accent-soft text-accent-primary flex items-center justify-center">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <div>
                  <p className="text-2xl font-bold text-ink-primary tabular-nums">{stat.value}</p>
                  <p className="text-xs text-ink-secondary mt-1">{stat.hint}</p>
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink-primary">Performance Trend</h2>
              <p className="text-xs text-ink-secondary">Score progression across completed interviews</p>
            </div>
            <Link to="/analytics" className="text-xs font-medium text-accent-primary hover:underline">
              Full analytics
            </Link>
          </div>

          {overview && overview.score_trend.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={overview.score_trend}>
                  <defs>
                    <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#635BDB" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#635BDB" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8EAF0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 10,
                      border: '1px solid #E8EAF0',
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#635BDB"
                    strokeWidth={2}
                    fill="url(#scoreFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center text-center bg-canvas rounded-xl border border-dashed border-border-subtle px-6">
              <BarChart3 className="h-8 w-8 text-ink-secondary/60 mb-2" />
              <p className="text-sm font-medium text-ink-primary">No performance trend yet</p>
              <p className="text-xs text-ink-secondary mt-1 max-w-xs">
                Complete your first mock interview to chart your score progression over time.
              </p>
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-ink-primary">Skill Proficiency</h2>
            <p className="text-xs text-ink-secondary">Average rubric score by evaluated topic</p>
          </div>

          {overview && overview.skill_proficiency.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overview.skill_proficiency} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8EAF0" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis
                    type="category"
                    dataKey="skill"
                    width={100}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                  />
                  <Tooltip />
                  <Bar dataKey="score" fill="#635BDB" radius={[0, 6, 6, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center text-center bg-canvas rounded-xl border border-dashed border-border-subtle px-6">
              <Compass className="h-8 w-8 text-ink-secondary/60 mb-2" />
              <p className="text-sm font-medium text-ink-primary">No skill data recorded</p>
              <p className="text-xs text-ink-secondary mt-1 max-w-xs">
                Evaluated answers will populate your topic-by-topic strengths and gaps here.
              </p>
            </div>
          )}
        </Card>
      </div>

      {/* Bottom Grid: Recent Activity + Resume Status & Recommended Topics */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink-primary">Recent Interview Activity</h2>
            <Link to="/history" className="text-xs font-medium text-accent-primary hover:underline">
              View all
            </Link>
          </div>

          {overview && overview.recent_interviews.length > 0 ? (
            <Card padding="none" className="divide-y divide-border-subtle">
              {overview.recent_interviews.map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-canvas/60 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-ink-primary">{item.job_role}</span>
                      <Badge tone={item.status === 'completed' ? 'success' : 'warning'}>
                        {item.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    <p className="text-xs text-ink-secondary">
                      {item.interview_type} · {item.difficulty} · {item.duration_minutes} min
                      {item.company ? ` · ${item.company}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {item.overall_score !== null && item.overall_score !== undefined && (
                      <span className="text-sm font-bold text-ink-primary tabular-nums">
                        {Math.round(item.overall_score)}%
                      </span>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        navigate(
                          item.status === 'completed'
                            ? `/interviews/${item.id}/results`
                            : `/interviews/${item.id}/room`
                        )
                      }
                    >
                      {item.status === 'completed' ? 'View Results' : 'Resume'}
                    </Button>
                  </div>
                </div>
              ))}
            </Card>
          ) : (
            <EmptyState
              icon={<Mic className="h-5 w-5" />}
              title="No mock interviews yet"
              description="Configure your first tailored session using your resume and target role."
              action={
                <Button onClick={() => navigate('/interviews/new')} icon={<ArrowRight className="h-4 w-4" />}>
                  Start First Interview
                </Button>
              }
            />
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Resume Status */}
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-accent-primary" />
                <h2 className="text-base font-semibold text-ink-primary">Resume Status</h2>
              </div>
              <Badge tone={overview?.has_resume ? 'success' : 'warning'}>
                {overview?.has_resume ? 'Uploaded' : 'Missing'}
              </Badge>
            </div>
            {overview?.has_resume ? (
              <div className="space-y-3">
                <p className="text-sm text-ink-secondary">
                  {overview.latest_resume_score !== null && overview.latest_resume_score !== undefined
                    ? `Latest AI resume quality score: ${overview.latest_resume_score}/100.`
                    : 'Your resume is uploaded. Run AI analysis to extract skills and get improvement tips.'}
                </p>
                <Button variant="outline" size="sm" onClick={() => navigate('/resume')}>
                  Manage &amp; Analyze Resume
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-ink-secondary">
                  Upload your PDF or DOCX resume so InterviewIQ can tailor technical and project questions to your background.
                </p>
                <Button size="sm" onClick={() => navigate('/resume')}>
                  Upload Resume
                </Button>
              </div>
            )}
          </Card>

          {/* Recommended Practice Topics */}
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-ink-primary">Recommended Practice Topics</h2>
              <Link to="/roadmap" className="text-xs font-medium text-accent-primary hover:underline">
                Roadmap
              </Link>
            </div>
            {overview && overview.recommended_topics.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {overview.recommended_topics.map((topic) => (
                  <Badge key={topic} tone="accent">
                    {topic}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-xs text-ink-secondary">
                Recommended study topics will appear automatically after your first evaluated interview.
              </p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
