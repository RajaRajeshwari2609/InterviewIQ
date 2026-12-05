import React, { useEffect, useState } from 'react';
import { BarChart3, Filter } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsService } from '../services/analyticsService';
import { PerformanceAnalytics } from '../types';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState, SkeletonLine } from '../components/ui/EmptyState';
import { useNavigate } from 'react-router-dom';

export const PerformanceAnalyticsPage: React.FC = () => {
  const [data, setData] = useState<PerformanceAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [jobRole, setJobRole] = useState('');
  const [interviewType, setInterviewType] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const navigate = useNavigate();

  const fetchAnalytics = () => {
    setLoading(true);
    analyticsService
      .performance({
        job_role: jobRole || undefined,
        interview_type: interviewType || undefined,
        difficulty: difficulty || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      })
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchAnalytics();
  }, [jobRole, interviewType, difficulty, dateFrom, dateTo]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink-primary">Performance Analytics</h1>
        <p className="text-sm text-ink-secondary mt-1">
          Analyze real stored interview trends, skill strengths, and recurring topic gaps.
        </p>
      </div>

      {/* Filter Bar */}
      <Card padding="sm">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary">
            <Filter className="h-3.5 w-3.5" /> Filters:
          </span>
          <input
            type="text"
            value={jobRole}
            onChange={(e) => setJobRole(e.target.value)}
            placeholder="Filter by role..."
            className="h-9 px-3 rounded-lg bg-canvas border border-border-subtle text-xs text-ink-primary"
          />
          <select
            value={interviewType}
            onChange={(e) => setInterviewType(e.target.value)}
            className="h-9 px-3 rounded-lg bg-canvas border border-border-subtle text-xs text-ink-primary"
          >
            <option value="">All Types</option>
            <option value="Technical interview">Technical interview</option>
            <option value="General interview">General interview</option>
            <option value="HR interview">HR interview</option>
            <option value="Coding interview">Coding interview</option>
            <option value="Project-based interview">Project-based interview</option>
            <option value="Behavioral interview">Behavioral interview</option>
            <option value="Company-oriented interview">Company-oriented interview</option>
          </select>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="h-9 px-3 rounded-lg bg-canvas border border-border-subtle text-xs text-ink-primary"
          >
            <option value="">All Difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="h-9 px-2.5 rounded-lg bg-canvas border border-border-subtle text-xs text-ink-primary"
            aria-label="From date"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="h-9 px-2.5 rounded-lg bg-canvas border border-border-subtle text-xs text-ink-primary"
            aria-label="To date"
          />
          {(jobRole || interviewType || difficulty || dateFrom || dateTo) && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setJobRole('');
                setInterviewType('');
                setDifficulty('');
                setDateFrom('');
                setDateTo('');
              }}
            >
              Reset
            </Button>
          )}
        </div>
      </Card>

      {loading ? (
        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="h-72"><SkeletonLine className="h-full w-full" /></Card>
          <Card className="h-72"><SkeletonLine className="h-full w-full" /></Card>
        </div>
      ) : !data || data.score_trend.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="No completed interview analytics match these filters"
          description="Complete a mock interview or clear your filters to view performance trends and topic breakdowns."
          action={<Button onClick={() => navigate('/interviews/new')}>Start Interview</Button>}
        />
      ) : (
        <>
          <div className="grid lg:grid-cols-2 gap-6">
            <Card className="space-y-3">
              <h2 className="text-base font-semibold text-ink-primary">Overall Score Trend</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.score_trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8EAF0" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#635BDB"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#635BDB' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="space-y-3">
              <h2 className="text-base font-semibold text-ink-primary">Skill-Wise Performance</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.skill_performance}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8EAF0" vertical={false} />
                    <XAxis dataKey="skill" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar dataKey="average_score" fill="#8B7CF6" radius={[6, 6, 0, 0]} barSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <div className="grid sm:grid-cols-3 gap-6">
            <Card className="space-y-3">
              <h3 className="text-sm font-semibold text-ink-primary">Strongest Skills</h3>
              {data.strongest_skills.length > 0 ? (
                <div className="space-y-2">
                  {data.strongest_skills.map((s) => (
                    <div key={s.skill} className="flex items-center justify-between text-xs">
                      <span className="text-ink-primary font-medium">{s.skill}</span>
                      <Badge tone="success">{Math.round(s.average_score)}%</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-ink-secondary">No data yet.</p>
              )}
            </Card>

            <Card className="space-y-3">
              <h3 className="text-sm font-semibold text-ink-primary">Weakest Skills</h3>
              {data.weakest_skills.length > 0 ? (
                <div className="space-y-2">
                  {data.weakest_skills.map((s) => (
                    <div key={s.skill} className="flex items-center justify-between text-xs">
                      <span className="text-ink-primary font-medium">{s.skill}</span>
                      <Badge tone="warning">{Math.round(s.average_score)}%</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-ink-secondary">No data yet.</p>
              )}
            </Card>

            <Card className="space-y-3">
              <h3 className="text-sm font-semibold text-ink-primary">Frequently Missed Topics</h3>
              {data.frequently_missed_topics.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {data.frequently_missed_topics.map((t) => (
                    <Badge key={t.topic} tone="error">
                      {t.topic} ({t.count})
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-ink-secondary">No missed topics recorded yet.</p>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
};
