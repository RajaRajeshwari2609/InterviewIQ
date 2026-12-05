import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Lock, Mail } from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { authService } from '../services/authService';
import { ApiError } from '../services/apiClient';

export const ForgotPasswordPage: React.FC = () => {
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.forgotPassword(email.trim());
      setSuccess(res.message);
      if (res.reset_token) {
        setToken(res.reset_token);
      }
      setStep('reset');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to process request.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!token.trim()) {
      setError('Please enter the reset token.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.resetPassword({
        token: token.trim(),
        new_password: newPassword,
      });
      setSuccess(res.message);
      window.setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center items-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-md space-y-6"
      >
        <div className="flex flex-col items-center text-center space-y-2">
          <Link to="/">
            <Logo />
          </Link>
          <h1 className="text-2xl font-bold text-ink-primary pt-2">Reset your password</h1>
          <p className="text-sm text-ink-secondary">
            {step === 'request'
              ? 'Enter your account email to generate a secure password reset token.'
              : 'Enter your reset token and choose a new password.'}
          </p>
        </div>

        <Card padding="lg">
          {error && (
            <div className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-xs text-status-error">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-status-success">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {step === 'request' ? (
            <form onSubmit={handleRequestReset} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label htmlFor="reset-email" className="block text-xs font-medium text-ink-primary">
                  Account email
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="reset-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="w-full h-10 pl-9 pr-3 rounded-lg bg-canvas border border-border-subtle text-sm text-ink-primary focus:outline-none focus:ring-2 focus:ring-accent-primary/30 focus:border-accent-primary"
                  />
                </div>
              </div>
              <Button type="submit" loading={loading} className="w-full" size="lg">
                Request Reset Token
              </Button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label htmlFor="reset-token" className="block text-xs font-medium text-ink-primary">
                  Reset token
                </label>
                <div className="relative">
                  <KeyRound className="h-4 w-4 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="reset-token"
                    type="text"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder="Paste reset token"
                    className="w-full h-10 pl-9 pr-3 rounded-lg bg-canvas border border-border-subtle text-sm text-ink-primary focus:outline-none focus:ring-2 focus:ring-accent-primary/30 focus:border-accent-primary"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="new-password" className="block text-xs font-medium text-ink-primary">
                  New password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="new-password"
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full h-10 pl-9 pr-10 rounded-lg bg-canvas border border-border-subtle text-sm text-ink-primary focus:outline-none focus:ring-2 focus:ring-accent-primary/30 focus:border-accent-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-secondary"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" loading={loading} className="w-full" size="lg">
                Update Password
              </Button>
            </form>
          )}
        </Card>

        <p className="text-center text-sm text-ink-secondary">
          Remembered your password?{' '}
          <Link to="/login" className="font-medium text-accent-primary hover:underline">
            Back to sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
};
