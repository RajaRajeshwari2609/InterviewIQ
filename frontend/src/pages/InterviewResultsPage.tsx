import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Info,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { interviewService } from '../services/interviewService';
import { InterviewResults } from '../types';
import { ApiError } from '../services/apiClient';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ProgressRing } from '../components/ui/ProgressRing';
import { SkeletonLine } from '../components/ui/EmptyState';

export const InterviewResultsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [results, setResults] = useState<InterviewResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedQuestion, setExpandedQuestion] = useState<number | null>(0);

  useEffect(() => {
    if (!id) return;
    interviewService
      .results(Number(id))
      .then((data) => setResults(data))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Unable to load interview results.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonLine className="h-10 w-64" />
        <Card className="h-52"><SkeletonLine className="h-full w-full" /></Card>
        <Card className="h-72"><SkeletonLine className="h-full w-full" /></Card>
      </div>
    );
  }

  if (error || !results) {
    return (
      <Card className="space-y-4">
        <div className="flex items-center gap-2 text-status-error text-sm">
          <AlertCircle className="h-4 w-4" />
          <span>{error || 'Results not found.'}</span>
        </div>
        <Button variant="outline" onClick={() => navigate('/history')}>
          Back to Interview History
        </Button>
      </Card>
    );
  }

  const d = results.dimension_averages;
  const dimensionData = [
    { name: 'Technical', score: Math.round(d.technical_knowledge) },
    { name: 'Correctness', score: Math.round(d.answer_correctness) },
    { name: 'Concepts', score: Math.round(d.conceptual_understanding) },
    { name: 'Problem Solving', score: Math.round(d.problem_solving_ability) },
    { name: 'Clarity', score: Math.round(d.communication_clarity) },
    { name: 'Relevance', score: Math.round(d.relevance_to_question) },
    { name: 'Project Depth', score: Math.round(d.resume_project_knowledge) },
  ];

  const durationMins = Math.max(1, Math.round(results.actual_duration_seconds / 60));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => navigate('/history')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Interview History
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary">
            {results.interview.job_role} — Evaluation Report
          </h1>
          <p className="text-xs text-ink-secondary">
            {results.interview.interview_type} · {results.interview.difficulty} ·{' '}
            {results.interview.answer_mode} mode
            {results.interview.company ? ` · ${results.interview.company}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" icon={<Compass className="h-4 w-4" />} onClick={() => navigate('/roadmap')}>
            View Improvement Roadmap
          </Button>
          <Button onClick={() => navigate('/interviews/new')}>Practice Again</Button>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-accent-soft/60 border border-accent-primary/20 text-xs text-ink-primary">
        <Info className="h-4 w-4 text-accent-primary shrink-0 mt-0.5" />
        <span>{results.disclaimer}</span>
      </div>

      {/* Top Summary Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-4 flex flex-col items-center justify-center text-center space-y-4">
          <ProgressRing value={results.overall_score} size={120} strokeWidth={10} label="Overall" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-ink-primary">Overall Performance Score</h2>
            <div className="flex items-center justify-center gap-4 text-xs text-ink-secondary pt-1">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> {durationMins} min
              </span>
              <span>
                {results.questions_answered} / {results.questions_count} answered
              </span>
            </div>
          </div>
          <p className="text-xs text-ink-secondary leading-relaxed">{results.performance_summary}</p>
        </Card>

        <Card className="lg:col-span-8 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-ink-primary">7-Dimension Rubric Breakdown</h2>
            <p className="text-xs text-ink-secondary">
              Scored from answer-specific technical and communication evidence
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dimensionData} margin={{ left: 0, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EAF0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="score" fill="#635BDB" radius={[6, 6, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Strengths, Weaknesses, Topics & Plan */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="space-y-3">
          <h3 className="text-sm font-semibold text-ink-primary flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-status-success" />
            Key Strengths
          </h3>
          <ul className="space-y-2 text-xs text-ink-secondary">
            {results.strengths.map((s, i) => (
              <li key={i} className="leading-relaxed">• {s}</li>
            ))}
          </ul>
        </Card>

        <Card className="space-y-3">
          <h3 className="text-sm font-semibold text-ink-primary flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-status-warning" />
            Areas for Improvement
          </h3>
          <ul className="space-y-2 text-xs text-ink-secondary">
            {results.weaknesses.map((w, i) => (
              <li key={i} className="leading-relaxed">• {w}</li>
            ))}
          </ul>
          {results.recommended_topics.length > 0 && (
            <div className="pt-2 flex flex-wrap gap-1.5">
              {results.recommended_topics.map((t) => (
                <Badge key={t} tone="accent">{t}</Badge>
              ))}
            </div>
          )}
        </Card>
      </div>

      {results.personalized_improvement_plan.length > 0 && (
        <Card className="space-y-3">
          <h3 className="text-sm font-semibold text-ink-primary flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-accent-primary" />
            Personalized Improvement Plan
          </h3>
          <ul className="space-y-2 text-xs text-ink-secondary">
            {results.personalized_improvement_plan.map((step, i) => (
              <li key={i} className="leading-relaxed">
                {i + 1}. {step}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Question-by-Question Breakdown */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-ink-primary">Question-by-Question Breakdown</h2>
        {results.question_evaluations.map((qe, idx) => {
          const isOpen = expandedQuestion === idx;
          return (
            <Card key={qe.question_id} padding="none" className="overflow-hidden">
              <button
                type="button"
                onClick={() => setExpandedQuestion(isOpen ? null : idx)}
                className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 hover:bg-canvas/60 transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-accent-primary">
                      Q{qe.question_order}
                    </span>
                    {qe.topic && <Badge tone="neutral">{qe.topic}</Badge>}
                    <Badge tone={qe.score >= 75 ? 'success' : qe.score >= 50 ? 'warning' : 'error'}>
                      {Math.round(qe.score)}%
                    </Badge>
                  </div>
                  <p className="text-sm font-medium text-ink-primary">{qe.question_text}</p>
                </div>
                <ChevronDown
                  className={`h-4 w-4 text-ink-secondary shrink-0 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="p-4 sm:p-5 border-t border-border-subtle space-y-4 bg-canvas/40">
                  <div>
                    <p className="text-xs font-semibold text-ink-primary mb-1">Your Answer</p>
                    <p className="text-xs text-ink-secondary whitespace-pre-wrap leading-relaxed bg-surface p-3 rounded-lg border border-border-subtle">
                      {qe.answer_text}
                    </p>
                  </div>

                  <p className="text-xs text-ink-primary leading-relaxed">{qe.evaluation_summary}</p>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="p-3 rounded-lg bg-surface border border-border-subtle space-y-1.5">
                      <p className="text-xs font-semibold text-status-success">What Was Done Well</p>
                      <ul className="space-y-1 text-xs text-ink-secondary">
                        {qe.what_done_well.map((w, i) => (
                          <li key={i}>• {w}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="p-3 rounded-lg bg-surface border border-border-subtle space-y-1.5">
                      <p className="text-xs font-semibold text-status-warning">What Was Missing</p>
                      <ul className="space-y-1 text-xs text-ink-secondary">
                        {qe.what_was_missing.map((m, i) => (
                          <li key={i}>• {m}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-lg bg-accent-soft/50 border border-accent-primary/20 space-y-1">
                    <p className="text-xs font-semibold text-accent-primary">Suggested Improved Answer</p>
                    <p className="text-xs text-ink-primary leading-relaxed whitespace-pre-wrap">
                      {qe.suggested_improved_answer}
                    </p>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
};
