import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Circle, Compass } from 'lucide-react';
import { analyticsService } from '../services/analyticsService';
import { ImprovementRoadmapItem } from '../types';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState, SkeletonLine } from '../components/ui/EmptyState';

export const ImprovementRoadmapPage: React.FC = () => {
  const [items, setItems] = useState<ImprovementRoadmapItem[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    analyticsService
      .roadmap()
      .then((res) => setItems(res))
      .finally(() => setLoading(false));
  }, []);

  const handleToggle = async (item: ImprovementRoadmapItem) => {
    const nextStatus = !item.completion_status;
    setItems((prev) =>
      prev.map((it) => (it.id === item.id ? { ...it, completion_status: nextStatus } : it))
    );
    try {
      const updated = await analyticsService.toggleRoadmapItem(item.id, nextStatus);
      setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
    } catch {
      // Revert on failure
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, completion_status: item.completion_status } : it))
      );
    }
  };

  const completedCount = items.filter((i) => i.completion_status).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary">Improvement Roadmap</h1>
          <p className="text-sm text-ink-secondary mt-1">
            Personalized study topics generated from your actual interview evaluation gaps.
          </p>
        </div>
        {items.length > 0 && (
          <Badge tone="accent">
            {completedCount} / {items.length} Completed
          </Badge>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}><SkeletonLine className="h-20 w-full" /></Card>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Compass className="h-5 w-5" />}
          title="No roadmap items generated yet"
          description="Complete a mock interview so InterviewIQ can pinpoint weak concepts and build your study checklist."
          action={<Button onClick={() => navigate('/interviews/new')}>Start Mock Interview</Button>}
        />
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <Card
              key={item.id}
              className={`transition-opacity ${item.completion_status ? 'opacity-75' : ''}`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => handleToggle(item)}
                    className="mt-0.5 text-accent-primary hover:scale-105 transition-transform"
                    aria-label={item.completion_status ? 'Mark as incomplete' : 'Mark as completed'}
                  >
                    {item.completion_status ? (
                      <CheckCircle2 className="h-5 w-5 text-status-success" />
                    ) : (
                      <Circle className="h-5 w-5 text-ink-secondary" />
                    )}
                  </button>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3
                        className={`text-base font-semibold ${
                          item.completion_status
                            ? 'line-through text-ink-secondary'
                            : 'text-ink-primary'
                        }`}
                      >
                        {item.topic}
                      </h3>
                      <Badge
                        tone={
                          item.priority === 'high'
                            ? 'error'
                            : item.priority === 'medium'
                            ? 'warning'
                            : 'neutral'
                        }
                      >
                        {item.priority} priority
                      </Badge>
                      <Badge tone="neutral">
                        Proficiency: {Math.round(item.current_proficiency)}%
                      </Badge>
                    </div>
                    <p className="text-xs text-ink-secondary leading-relaxed">
                      <span className="font-medium text-ink-primary">Why:</span> {item.reason}
                    </p>
                    <p className="text-xs text-ink-primary leading-relaxed bg-canvas p-2.5 rounded-lg border border-border-subtle">
                      <span className="font-semibold text-accent-primary">Suggested activity:</span>{' '}
                      {item.suggested_activity}
                    </p>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant={item.completion_status ? 'outline' : 'secondary'}
                  onClick={() => handleToggle(item)}
                  className="shrink-0"
                >
                  {item.completion_status ? 'Completed' : 'Mark Complete'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
