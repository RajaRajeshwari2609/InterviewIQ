import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  Briefcase,
  CheckCircle2,
  FileText,
  FolderGit2,
  GraduationCap,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { resumeService } from '../services/resumeService';
import { Resume } from '../types';
import { ApiError } from '../services/apiClient';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ProgressRing } from '../components/ui/ProgressRing';
import { EmptyState } from '../components/ui/EmptyState';

const ROLE_OPTIONS = [
  'Software Developer',
  'Python Developer',
  'Data Analyst',
  'Data Engineer',
  'Frontend Developer',
  'Backend Developer',
  'Java Developer',
  'AI/ML Engineer',
  'Cloud Engineer',
];

export const ResumeAnalysisPage: React.FC = () => {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResume, setSelectedResume] = useState<Resume | null>(null);
  const [targetRole, setTargetRole] = useState('Software Developer');
  const [customRole, setCustomRole] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showRawText, setShowRawText] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadResumes = async (selectId?: number) => {
    try {
      const items = await resumeService.list();
      setResumes(items);
      if (selectId) {
        const match = items.find((r) => r.id === selectId);
        if (match) setSelectedResume(match);
      } else if (items.length > 0 && !selectedResume) {
        setSelectedResume(items[0]);
      } else if (items.length === 0) {
        setSelectedResume(null);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load resumes.');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadResumes();
  }, []);

  const resolvedRole = targetRole === 'Custom' ? customRole.trim() || 'Software Developer' : targetRole;

  const validateAndUpload = async (file: File) => {
    setError(null);
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.pdf') && !lower.endsWith('.docx')) {
      setError('Invalid file format. Please upload a PDF or DOCX resume.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('File size exceeds the 5 MB limit.');
      return;
    }

    setUploading(true);
    try {
      const uploaded = await resumeService.upload(file, resolvedRole);
      await loadResumes(uploaded.id);
      setSelectedResume(uploaded);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to upload resume.');
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedResume) return;
    setError(null);
    setAnalyzing(true);
    try {
      const updated = await resumeService.analyze(selectedResume.id, resolvedRole);
      setSelectedResume(updated);
      setResumes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'AI analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDelete = async (id: number) => {
    setError(null);
    try {
      await resumeService.remove(id);
      const next = resumes.filter((r) => r.id !== id);
      setResumes(next);
      if (selectedResume?.id === id) {
        setSelectedResume(next[0] || null);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to delete resume.');
    }
  };

  const analysis = selectedResume?.analysis_result;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary">Resume Analysis</h1>
          <p className="text-sm text-ink-secondary mt-1">
            Upload your PDF or DOCX resume to extract structured skills, audit quality, and uncover role-specific gaps.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-sm text-status-error">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Upload + Target Role Bar */}
      <div className="grid lg:grid-cols-12 gap-6">
        <Card
          className={`lg:col-span-7 border-2 border-dashed transition-colors ${
            dragActive ? 'border-accent-primary bg-accent-soft/40' : 'border-border-subtle'
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const file = e.dataTransfer.files?.[0];
            if (file) validateAndUpload(file);
          }}
        >
          <div className="flex flex-col items-center text-center py-4 space-y-3">
            <div className="h-11 w-11 rounded-xl bg-accent-soft text-accent-primary flex items-center justify-center">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink-primary">
                Drag and drop your resume here
              </p>
              <p className="text-xs text-ink-secondary mt-1">
                Supports PDF and DOCX up to 5 MB. Extracted text stays private to your account.
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) validateAndUpload(file);
                e.target.value = '';
              }}
            />
            <Button
              variant="outline"
              loading={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? 'Uploading & Extracting...' : 'Choose File'}
            </Button>
          </div>
        </Card>

        <Card className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <label htmlFor="target-role-select" className="block text-sm font-semibold text-ink-primary">
              Target Job Role for Analysis
            </label>
            <select
              id="target-role-select"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-canvas border border-border-subtle text-sm text-ink-primary focus:outline-none focus:ring-2 focus:ring-accent-primary/30"
            >
              {ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
              <option value="Custom">Custom Role</option>
            </select>
            {targetRole === 'Custom' && (
              <input
                type="text"
                value={customRole}
                onChange={(e) => setCustomRole(e.target.value)}
                placeholder="Enter target role (e.g. DevOps Engineer)"
                className="w-full h-10 px-3 rounded-lg bg-canvas border border-border-subtle text-sm text-ink-primary focus:outline-none focus:ring-2 focus:ring-accent-primary/30"
              />
            )}
          </div>

          <Button
            size="lg"
            className="w-full"
            disabled={!selectedResume}
            loading={analyzing}
            icon={<Sparkles className="h-4 w-4" />}
            onClick={handleAnalyze}
          >
            {analyzing ? 'Analyzing Resume with AI...' : 'Analyze Selected Resume'}
          </Button>
        </Card>
      </div>

      {/* Uploaded Resume Selector */}
      {!loadingList && resumes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {resumes.map((r) => {
            const active = selectedResume?.id === r.id;
            return (
              <div
                key={r.id}
                className={`inline-flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                  active
                    ? 'bg-accent-soft border-accent-primary/40 text-accent-primary'
                    : 'bg-surface border-border-subtle text-ink-secondary hover:text-ink-primary'
                }`}
                onClick={() => setSelectedResume(r)}
              >
                <FileText className="h-3.5 w-3.5" />
                <span className="truncate max-w-[180px]">{r.file_name}</span>
                {r.quality_score !== null && r.quality_score !== undefined && (
                  <Badge tone="neutral">{r.quality_score}/100</Badge>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(r.id);
                  }}
                  className="p-1 rounded hover:bg-red-100 hover:text-status-error transition-colors"
                  aria-label={`Delete ${r.file_name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Selected Resume Body */}
      {!loadingList && !selectedResume && (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title="No resumes uploaded yet"
          description="Upload your PDF or DOCX resume above to extract text and run an AI skill & quality audit."
        />
      )}

      {selectedResume && (
        <div className="space-y-6">
          {/* Preview Toggle Card */}
          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-ink-primary">{selectedResume.file_name}</h2>
                <p className="text-xs text-ink-secondary">
                  {(selectedResume.file_size / 1024).toFixed(1)} KB · Uploaded{' '}
                  {new Date(selectedResume.uploaded_at).toLocaleDateString()}
                  {selectedResume.target_role ? ` · Target: ${selectedResume.target_role}` : ''}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setShowRawText((v) => !v)}>
                {showRawText ? 'Hide Extracted Text' : 'Preview Extracted Text'}
              </Button>
            </div>
            {showRawText && (
              <pre className="p-4 rounded-xl bg-canvas border border-border-subtle text-xs text-ink-secondary whitespace-pre-wrap max-h-72 overflow-y-auto font-sans leading-relaxed">
                {selectedResume.extracted_text}
              </pre>
            )}
          </Card>

          {/* AI Analysis Output */}
          {analysis ? (
            <div className="space-y-6">
              {/* Score + Strengths / Gaps Overview */}
              <div className="grid lg:grid-cols-12 gap-6">
                <Card className="lg:col-span-4 flex flex-col items-center justify-center text-center space-y-3">
                  <ProgressRing value={analysis.quality_score} size={112} strokeWidth={9} label="Score" />
                  <div>
                    <h3 className="text-base font-semibold text-ink-primary">Resume Quality Score</h3>
                    <p className="text-xs text-ink-secondary mt-1">
                      Evaluated for {selectedResume.target_role || resolvedRole}
                    </p>
                  </div>
                </Card>

                <Card className="lg:col-span-8 grid sm:grid-cols-2 gap-6">
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-ink-primary flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-status-success" />
                      Strengths
                    </h3>
                    <ul className="space-y-1.5 text-xs text-ink-secondary">
                      {analysis.strengths.map((s, i) => (
                        <li key={i} className="leading-relaxed">• {s}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-ink-primary flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-status-warning" />
                      Job-Specific Skill Gaps
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {analysis.job_specific_skill_gaps.map((gap, i) => (
                        <Badge key={i} tone="warning">
                          {gap}
                        </Badge>
                      ))}
                    </div>
                    {analysis.missing_information.length > 0 && (
                      <div className="pt-2">
                        <p className="text-xs font-medium text-ink-primary mb-1">Missing Information:</p>
                        <ul className="space-y-1 text-xs text-ink-secondary">
                          {analysis.missing_information.map((m, i) => (
                            <li key={i}>• {m}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </Card>
              </div>

              {/* Extracted Skills + Education + Certifications */}
              <div className="grid lg:grid-cols-12 gap-6">
                <Card className="lg:col-span-6 space-y-3">
                  <h3 className="text-sm font-semibold text-ink-primary">Extracted Technical Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {analysis.technical_skills.length > 0 ? (
                      analysis.technical_skills.map((skill) => (
                        <Badge key={skill} tone="accent">
                          {skill}
                        </Badge>
                      ))
                    ) : (
                      <p className="text-xs text-ink-secondary">No technical skills extracted.</p>
                    )}
                  </div>
                </Card>

                <Card className="lg:col-span-6 space-y-3">
                  <h3 className="text-sm font-semibold text-ink-primary flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-accent-primary" />
                    Education &amp; Certifications
                  </h3>
                  <div className="space-y-2 text-xs">
                    {analysis.education.map((ed, i) => (
                      <div key={i} className="p-2.5 rounded-lg bg-canvas border border-border-subtle">
                        <p className="font-semibold text-ink-primary">{ed.degree}</p>
                        <p className="text-ink-secondary">
                          {ed.institution} {ed.year ? `· ${ed.year}` : ''}
                        </p>
                      </div>
                    ))}
                    {analysis.certifications.length > 0 && (
                      <div className="pt-1 flex flex-wrap gap-1.5">
                        {analysis.certifications.map((cert, i) => (
                          <Badge key={i} tone="success">
                            <Award className="h-3 w-3" />
                            {cert}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </Card>
              </div>

              {/* Projects & Experience */}
              <div className="grid lg:grid-cols-2 gap-6">
                <Card className="space-y-3">
                  <h3 className="text-sm font-semibold text-ink-primary flex items-center gap-2">
                    <FolderGit2 className="h-4 w-4 text-accent-primary" />
                    Extracted Projects
                  </h3>
                  {analysis.projects.length > 0 ? (
                    <div className="space-y-3">
                      {analysis.projects.map((p, i) => (
                        <div key={i} className="p-3 rounded-lg bg-canvas border border-border-subtle space-y-1.5">
                          <p className="text-xs font-semibold text-ink-primary">{p.title}</p>
                          <p className="text-xs text-ink-secondary leading-relaxed">{p.description}</p>
                          {p.technologies.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              {p.technologies.map((t) => (
                                <Badge key={t} tone="neutral">{t}</Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-ink-secondary">No projects detected on this resume.</p>
                  )}
                </Card>

                <Card className="space-y-3">
                  <h3 className="text-sm font-semibold text-ink-primary flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-accent-primary" />
                    Work Experience &amp; Internships
                  </h3>
                  {[...analysis.work_experience, ...analysis.internships].length > 0 ? (
                    <div className="space-y-3">
                      {[...analysis.work_experience, ...analysis.internships].map((exp, i) => (
                        <div key={i} className="p-3 rounded-lg bg-canvas border border-border-subtle space-y-1">
                          <p className="text-xs font-semibold text-ink-primary">
                            {exp.role} · {exp.organization}
                          </p>
                          {exp.duration && <p className="text-[11px] text-ink-secondary">{exp.duration}</p>}
                          <ul className="space-y-1 text-xs text-ink-secondary pt-1">
                            {exp.highlights.map((h, j) => (
                              <li key={j}>• {h}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-ink-secondary">No work experience or internships listed.</p>
                  )}
                </Card>
              </div>

              {/* Actionable Bullet Improvements */}
              <Card className="space-y-4">
                <div>
                  <h3 className="text-base font-semibold text-ink-primary">
                    Actionable Resume Improvement Suggestions
                  </h3>
                  <p className="text-xs text-ink-secondary">
                    Concrete rewrites grounded strictly in your existing projects and experience.
                  </p>
                </div>

                {analysis.rewrite_suggestions.length > 0 && (
                  <div className="space-y-3">
                    {analysis.rewrite_suggestions.map((rw, i) => (
                      <div key={i} className="p-4 rounded-xl bg-canvas border border-border-subtle space-y-2 text-xs">
                        <p className="text-ink-secondary">
                          <span className="font-semibold text-status-error">Original:</span> {rw.original}
                        </p>
                        <p className="text-ink-primary">
                          <span className="font-semibold text-status-success">Suggested:</span> {rw.improved}
                        </p>
                        <p className="text-ink-secondary italic">Why: {rw.reason}</p>
                      </div>
                    ))}
                  </div>
                )}

                {analysis.improvement_recommendations.length > 0 && (
                  <ul className="space-y-1.5 text-xs text-ink-secondary">
                    {analysis.improvement_recommendations.map((rec, i) => (
                      <li key={i}>• {rec}</li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          ) : (
            <Card className="text-center py-8 space-y-3">
              <p className="text-sm font-medium text-ink-primary">
                This resume has not been analyzed by AI yet.
              </p>
              <p className="text-xs text-ink-secondary">
                Select your target job role above and click &ldquo;Analyze Selected Resume&rdquo;.
              </p>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};
