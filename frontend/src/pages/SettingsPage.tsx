import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, FileText, Moon, Sun, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { authService } from '../services/authService';
import { ApiError } from '../services/apiClient';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';

export const SettingsPage: React.FC = () => {
  const { user, setUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [targetRole, setTargetRole] = useState(user?.target_role || '');
  const [profileSaving, setProfileSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingData, setDeletingData] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (name.trim().length < 2) {
      setFeedback({ type: 'error', text: 'Full name must be at least 2 characters.' });
      return;
    }
    setProfileSaving(true);
    try {
      const updated = await authService.updateProfile({
        name: name.trim(),
        target_role: targetRole.trim() || undefined,
        theme_preference: theme,
      });
      setUser(updated);
      setFeedback({ type: 'success', text: 'Profile settings saved.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof ApiError ? err.message : 'Update failed.' });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleThemeChange = async (next: 'light' | 'dark') => {
    setTheme(next);
    try {
      const updated = await authService.updateProfile({ theme_preference: next });
      setUser(updated);
    } catch {
      // Local theme already applied
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (newPassword.length < 8) {
      setFeedback({ type: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }
    setPasswordSaving(true);
    try {
      const res = await authService.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setFeedback({ type: 'success', text: res.message });
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof ApiError ? err.message : 'Password update failed.' });
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleDeleteAllData = async () => {
    setDeletingData(true);
    try {
      await authService.deleteUserData();
      setDeleteModalOpen(false);
      logout();
      navigate('/');
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof ApiError ? err.message : 'Deletion failed.' });
    } finally {
      setDeletingData(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink-primary">Settings</h1>
        <p className="text-sm text-ink-secondary mt-1">
          Manage your profile, theme preference, resumes, password, and account data.
        </p>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-status-success'
              : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-status-error'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Profile Management */}
      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-ink-primary">Profile &amp; Account</h2>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-ink-primary">Full name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-canvas border border-border-subtle text-sm text-ink-primary"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-ink-primary">Email address</label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full h-10 px-3 rounded-lg bg-canvas border border-border-subtle text-sm text-ink-secondary opacity-70"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink-primary">Preferred Target Role</label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Backend Python Developer"
              className="w-full h-10 px-3 rounded-lg bg-canvas border border-border-subtle text-sm text-ink-primary"
            />
          </div>
          <Button type="submit" loading={profileSaving}>
            Save Profile
          </Button>
        </form>
      </Card>

      {/* Theme Preferences */}
      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-ink-primary">Appearance</h2>
          <p className="text-xs text-ink-secondary mt-0.5">
            Choose between crisp light mode (default) or dark slate mode.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={theme === 'light' ? 'primary' : 'outline'}
            icon={<Sun className="h-4 w-4" />}
            onClick={() => handleThemeChange('light')}
          >
            Light
          </Button>
          <Button
            size="sm"
            variant={theme === 'dark' ? 'primary' : 'outline'}
            icon={<Moon className="h-4 w-4" />}
            onClick={() => handleThemeChange('dark')}
          >
            Dark
          </Button>
        </div>
      </Card>

      {/* Resume Management Shortcut */}
      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-ink-primary">Resume Management</h2>
          <p className="text-xs text-ink-secondary mt-0.5">
            Upload, inspect, analyze, or delete stored resumes.
          </p>
        </div>
        <Button variant="outline" icon={<FileText className="h-4 w-4" />} onClick={() => navigate('/resume')}>
          Manage Resumes
        </Button>
      </Card>

      {/* Password Management */}
      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-ink-primary">Change Password</h2>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-ink-primary">Current password</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-canvas border border-border-subtle text-sm text-ink-primary"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-ink-primary">New password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full h-10 px-3 rounded-lg bg-canvas border border-border-subtle text-sm text-ink-primary"
              />
            </div>
          </div>
          <Button type="submit" variant="outline" loading={passwordSaving}>
            Update Password
          </Button>
        </form>
      </Card>

      {/* Data Deletion */}
      <Card className="border-red-200 dark:border-red-900/50 space-y-3">
        <h2 className="text-base font-semibold text-status-error">Danger Zone — Delete Account &amp; Data</h2>
        <p className="text-xs text-ink-secondary leading-relaxed">
          Permanently remove your account, uploaded resumes, interview transcripts, evaluations, and
          improvement roadmap items. This action cannot be undone.
        </p>
        <Button
          variant="danger"
          size="sm"
          icon={<Trash2 className="h-4 w-4" />}
          onClick={() => setDeleteModalOpen(true)}
        >
          Delete My Account &amp; All Data
        </Button>
      </Card>

      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Permanently delete account?"
        description="All resumes, interview sessions, scores, and roadmap records will be permanently erased."
      >
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" loading={deletingData} onClick={handleDeleteAllData}>
            Yes, Delete Everything
          </Button>
        </div>
      </Modal>
    </div>
  );
};
