import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Clock,
  Loader2,
  Mic,
  MicOff,
  Send,
  StopCircle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { interviewService } from '../services/interviewService';
import { Interview, QuestionItem } from '../types';
import { ApiError } from '../services/apiClient';
import { useVoiceInterview } from '../hooks/useVoiceInterview';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';

export const InterviewRoomPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const interviewId = Number(id);
  const navigate = useNavigate();

  const [interview, setInterview] = useState<Interview | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<QuestionItem | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [loadingRoom, setLoadingRoom] = useState(true);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [endModalOpen, setEndModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  const timerInitializedRef = useRef(false);
  const initStartedRef = useRef(false);
  const {
    recognitionSupported,
    synthesisSupported,
    isRecording,
    isSpeaking,
    interimTranscript,
    voiceError,
    speak,
    stopSpeaking,
    startRecording,
    stopRecording,
    clearVoiceError,
  } = useVoiceInterview();

  const draftKey = `interviewiq_draft_${interviewId}`;

  // Restore unsaved draft if network interrupted
  useEffect(() => {
    const saved = sessionStorage.getItem(draftKey);
    if (saved) setAnswerText(saved);
  }, [draftKey]);

  useEffect(() => {
    if (answerText) {
      sessionStorage.setItem(draftKey, answerText);
    } else {
      sessionStorage.removeItem(draftKey);
    }
  }, [answerText, draftKey]);

  const initInterview = useCallback(async () => {
  if (!interviewId || initStartedRef.current) return;

  initStartedRef.current = true;
    setLoadingRoom(true);
    setError(null);
    try {
      const existing = await interviewService.get(interviewId);
      if (existing.status === 'completed') {
        navigate(`/interviews/${interviewId}/results`, { replace: true });
        return;
      }

      if (existing.status === 'configured' || !existing.current_question) {
        const started = await interviewService.start(interviewId);
        setInterview(started.interview);
        setCurrentQuestion(started.question);
      } else {
        setInterview(existing);
        setCurrentQuestion(existing.current_question || null);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to start interview session.');
    } finally {
      setLoadingRoom(false);
    }
  }, [interviewId, navigate]);

  useEffect(() => {
    initInterview();
  }, [initInterview]);

  // Countdown timer synced from started_at + duration_minutes
  useEffect(() => {
    if (!interview || interview.status !== 'in_progress') return;
    if (!timerInitializedRef.current) {
      const totalSeconds = interview.duration_minutes * 60;
      if (interview.started_at) {
        const elapsed = Math.floor((Date.now() - new Date(interview.started_at).getTime()) / 1000);
        setSecondsLeft(Math.max(0, totalSeconds - Math.max(0, elapsed)));
      } else {
        setSecondsLeft(totalSeconds);
      }
      timerInitializedRef.current = true;
    }

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [interview]);

  // Speak question automatically in voice mode
  useEffect(() => {
    if (
      interview?.answer_mode === 'voice' &&
      autoSpeak &&
      synthesisSupported &&
      currentQuestion?.question_text
    ) {
      speak(currentQuestion.question_text);
    }
  }, [currentQuestion?.id, interview?.answer_mode, autoSpeak, synthesisSupported, speak]);

  const finalizeInterview = useCallback(async () => {
    stopRecording();
    stopSpeaking();
    setCompleting(true);
    setError(null);
    try {
      await interviewService.complete(interviewId);
      sessionStorage.removeItem(draftKey);
      navigate(`/interviews/${interviewId}/results`, { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to finalize evaluation. Your submitted answers are safely saved—please retry.'
      );
    } finally {
      setCompleting(false);
      setEndModalOpen(false);
    }
  }, [draftKey, interviewId, navigate, stopRecording, stopSpeaking]);

  const handleSubmitAnswer = async () => {
    if (!currentQuestion || !interview) return;
    const trimmed = answerText.trim();
    if (trimmed.length < 5) {
      setError('Please provide a more complete answer before submitting.');
      return;
    }

    if (isRecording) stopRecording();
    stopSpeaking();
    setError(null);
    setSubmittingAnswer(true);

    try {
      const submitRes = await interviewService.submitAnswer(interviewId, {
        question_id: currentQuestion.id,
        answer_text: trimmed,
        input_mode: interview.answer_mode,
      });

      sessionStorage.removeItem(draftKey);
      setAnswerText('');

      if (submitRes.should_complete || secondsLeft === 0) {
        await finalizeInterview();
        return;
      }

      const next = await interviewService.nextQuestion(interviewId);
      setInterview(next.interview);
      if (next.completed || !next.question) {
        await finalizeInterview();
      } else {
        setCurrentQuestion(next.question);
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Network issue occurred. Your draft answer is preserved—please try submitting again.'
      );
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  if (loadingRoom) {
    return (
      <div className="max-w-4xl mx-auto py-16 flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 text-accent-primary animate-spin" />
        <p className="text-sm font-medium text-ink-primary">Preparing your AI Interview Room...</p>
        <p className="text-xs text-ink-secondary">Generating your opening question from resume &amp; role context.</p>
      </div>
    );
  }

  const maxQuestions = interview?.max_questions || 6;
  const currentNum = currentQuestion?.question_order || 1;
  const progressPct = Math.min(100, Math.round((currentNum / maxQuestions) * 100));

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Top Session Bar */}
      <Card padding="sm" className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-accent-soft text-accent-primary flex items-center justify-center">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-sm font-semibold text-ink-primary">
                {interview?.job_role} · {interview?.interview_type}
              </h1>
              <Badge tone="accent">{interview?.difficulty}</Badge>
              {interview?.company && <Badge tone="neutral">{interview.company}</Badge>}
            </div>
            <p className="text-xs text-ink-secondary">
              Question {currentNum} of {maxQuestions}
              {currentQuestion?.is_follow_up ? ' · Dynamic Follow-up' : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold tabular-nums ${
              secondsLeft <= 60
                ? 'bg-red-50 border-red-200 text-status-error'
                : 'bg-canvas border-border-subtle text-ink-primary'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            {formatTimer(secondsLeft)}
          </div>
          <Button
            variant="outline"
            size="sm"
            icon={<StopCircle className="h-4 w-4 text-status-error" />}
            onClick={() => setEndModalOpen(true)}
          >
            End Interview
          </Button>
        </div>
      </Card>

      {/* Progress Bar */}
      <div className="w-full h-1.5 bg-border-subtle rounded-full overflow-hidden">
        <div
          className="h-full bg-accent-primary transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {error && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-sm text-status-error">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p>{error}</p>
          </div>
          <Button size="sm" variant="outline" onClick={initInterview}>
            Retry
          </Button>
        </div>
      )}

      {/* Interviewer Question Card */}
      {currentQuestion && (
        <Card padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge tone="accent">Interviewer</Badge>
              {currentQuestion.topic && <Badge tone="neutral">{currentQuestion.topic}</Badge>}
            </div>

            {synthesisSupported && (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  icon={isSpeaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  onClick={() =>
                    isSpeaking ? stopSpeaking() : speak(currentQuestion.question_text)
                  }
                >
                  {isSpeaking ? 'Stop Audio' : 'Listen'}
                </Button>
                {interview?.answer_mode === 'voice' && (
                  <button
                    type="button"
                    onClick={() => setAutoSpeak((v) => !v)}
                    className="text-xs text-ink-secondary hover:text-ink-primary underline"
                  >
                    Auto-read: {autoSpeak ? 'On' : 'Off'}
                  </button>
                )}
              </div>
            )}
          </div>

          <p className="text-base sm:text-lg font-medium text-ink-primary leading-relaxed">
            {currentQuestion.question_text}
          </p>
        </Card>
      )}

      {/* Voice Controls (when in voice mode or user wants voice input) */}
      {interview?.answer_mode === 'voice' && (
        <Card padding="sm" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {recognitionSupported ? (
                <Button
                  type="button"
                  variant={isRecording ? 'danger' : 'secondary'}
                  icon={isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  onClick={() => {
                    clearVoiceError();
                    if (isRecording) {
                      stopRecording();
                    } else {
                      startRecording((chunk) => {
                        setAnswerText((prev) => (prev ? `${prev} ${chunk}` : chunk));
                      });
                    }
                  }}
                >
                  {isRecording ? 'Stop Recording' : 'Start Recording'}
                </Button>
              ) : (
                <Badge tone="warning">Speech-to-text unavailable in this browser — using text fallback</Badge>
              )}

              {isRecording && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-status-error">
                  <span className="h-2 w-2 rounded-full bg-status-error animate-pulse" />
                  Listening...
                </span>
              )}
            </div>

            <span className="text-xs text-ink-secondary">
              Review or edit transcript before submitting
            </span>
          </div>

          {interimTranscript && (
            <p className="text-xs text-ink-secondary italic bg-canvas px-3 py-2 rounded-lg border border-border-subtle">
              Live transcript: {interimTranscript}
            </p>
          )}

          {voiceError && (
            <p className="text-xs text-status-warning">{voiceError}</p>
          )}
        </Card>
      )}

      {/* Answer Editor */}
      <Card padding="md" className="space-y-3">
        <div className="flex items-center justify-between">
          <label htmlFor="answer-textarea" className="text-xs font-semibold text-ink-primary">
            Your Answer {interview?.answer_mode === 'voice' ? '(Editable Transcript / Text Fallback)' : ''}
          </label>
          <span className="text-xs text-ink-secondary tabular-nums">
            {answerText.length} characters
          </span>
        </div>

        <textarea
          id="answer-textarea"
          rows={7}
          value={answerText}
          onChange={(e) => setAnswerText(e.target.value)}
          disabled={submittingAnswer || completing}
          placeholder="Structure your explanation clearly with context, technical details, trade-offs, or examples..."
          className="w-full p-4 rounded-xl bg-canvas border border-border-subtle text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:outline-none focus:ring-2 focus:ring-accent-primary/30 focus:border-accent-primary leading-relaxed"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-ink-secondary flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-status-success" />
            Evaluation scores remain hidden until the interview finishes.
          </p>

          <Button
            size="lg"
            loading={submittingAnswer || completing}
            disabled={!currentQuestion}
            icon={<Send className="h-4 w-4" />}
            onClick={handleSubmitAnswer}
          >
            {completing
              ? 'Generating Results...'
              : submittingAnswer
              ? 'Processing Response...'
              : 'Submit Answer'}
          </Button>
        </div>
      </Card>

      {/* End Interview Confirmation Modal */}
      <Modal
        open={endModalOpen}
        onClose={() => setEndModalOpen(false)}
        title="End interview now?"
        description="Your answered questions will be evaluated and your full results report will be generated immediately."
      >
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="outline" onClick={() => setEndModalOpen(false)}>
            Continue Interview
          </Button>
          <Button variant="danger" loading={completing} onClick={finalizeInterview}>
            End &amp; Generate Results
          </Button>
        </div>
      </Modal>
    </div>
  );
};
