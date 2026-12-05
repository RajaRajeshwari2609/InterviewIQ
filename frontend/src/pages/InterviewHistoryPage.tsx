import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, History, Play } from 'lucide-react';
import { interviewService } from '../services/interviewService';
import { Interview } from '../types';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { EmptyState, SkeletonLine } from '../components/ui/EmptyState';

export const InterviewHistoryPage: React.FC = () => {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    interviewService
      .list(statusFilter ? { status: statusFilter } : undefined)
      .then((data) => setInterviews(data))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary">Interview History</h1>
          <p className="text-sm text-ink-secondary mt-1">
            Review past mock interviews, scores, and resume incomplete sessions.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-lg bg-surface border border-border-subtle text-xs font-medium text-ink-primary"
          >
            <option value="">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="in_progress">In Progress</option>
            <option value="configured">Configured</option>
          </select>
          <Button size="sm" icon={<Play className="h-3.5 w-3.5" />} onClick={() => navigate('/interviews/new')}>
            New Interview
          </Button>
        </div>
      </div>

      {loading ? (
        <Card className="space-y-3">
          {[1, 2, 3].map((i) => (
            <SkeletonLine key={i} className="h-14 w-full" />
          ))}
        </Card>
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={<History className="h-5 w-5" />}
          title="No interviews found"
          description="Once you start or complete mock interviews, your full session log will appear here."
          action={
            <Button onClick={() => navigate('/interviews/new')} icon={<ArrowRight className="h-4 w-4" />}>
              Start Mock Interview
            </Button>
          }
        />
      ) : (
        <Card padding="none" className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border-subtle text-xs text-ink-secondary bg-canvas/60">
                <th className="py-3 px-4 font-medium">Role &amp; Context</th>
                <th className="py-3 px-4 font-medium">Type</th>
                <th className="py-3 px-4 font-medium">Difficulty</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Score</th>
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle text-sm">
              {interviews.map((item) => (
                <tr key={item.id} className="hover:bg-canvas/40 transition-colors">
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-ink-primary">{item.job_role}</p>
                    {item.company && <p className="text-xs text-ink-secondary">{item.company}</p>}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-ink-secondary">{item.interview_type}</td>
                  <td className="py-3.5 px-4">
                    <Badge tone="neutral">{item.difficulty}</Badge>
                  </td>
                  <td className="py-3.5 px-4">
                    <Badge tone={item.status === 'completed' ? 'success' : 'warning'}>
                      {item.status.replace('_', ' ')}
                    </Badge>
                  </td>
                  <td className="py-3.5 px-4 font-semibold tabular-nums text-ink-primary">
                    {item.overall_score !== null && item.overall_score !== undefined
                      ? `${Math.round(item.overall_score)}%`
                      : '—'}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-ink-secondary whitespace-nowrap">
                    {new Date(item.created_at).toLocaleDateString()}
                  </td>
                  <td className="py-3.5 px-4 text-right">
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
                      {item.status === 'completed' ? 'Results' : 'Continue'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
};
