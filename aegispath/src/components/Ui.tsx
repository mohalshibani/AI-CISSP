import React from 'react';
import { Sparkles, Cpu } from 'lucide-react';
import { cn } from '../lib/utils.js';
import type { AiStatusResponse, CertTrack, Difficulty } from '../types/index.js';

export const Card: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { padded?: boolean }
> = ({ className, padded = true, ...props }) => (
  <div
    className={cn('card-surface rounded-2xl', padded && 'p-5', className)}
    {...props}
  />
);

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'cissp' | 'cism';
    size?: 'sm' | 'md' | 'lg';
  }
> = ({ className, variant = 'primary', size = 'md', type = 'button', ...props }) => {
  const variants = {
    primary: 'bg-ink text-canvas hover:opacity-90 border border-transparent',
    secondary: 'bg-surface border border-border text-ink hover:bg-surface-muted',
    ghost: 'bg-transparent border border-transparent text-ink-secondary hover:bg-surface-muted hover:text-ink',
    danger: 'bg-rose-600 text-white hover:bg-rose-700 border border-transparent',
    cissp: 'bg-cissp text-white hover:bg-blue-700 border border-transparent',
    cism: 'bg-cism text-white hover:bg-teal-700 border border-transparent',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs gap-1.5 rounded-lg',
    md: 'px-4 py-2 text-sm gap-2 rounded-xl',
    lg: 'px-5 py-2.5 text-sm gap-2 rounded-xl',
  };
  return (
    <button
      type={type}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
};

export const CertBadge: React.FC<{ cert: CertTrack | 'BOTH'; className?: string }> = ({
  cert,
  className,
}) => {
  if (cert === 'BOTH') {
    return (
      <span
        className={cn(
          'inline-flex items-center rounded-md border border-indigo-500/25 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-indigo-700 dark:text-indigo-300',
          className
        )}
      >
        CISSP + CISM
      </span>
    );
  }
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-wide',
        cert === 'CISSP'
          ? 'border-blue-500/25 bg-cissp-soft text-blue-700 dark:text-blue-300'
          : 'border-teal-500/25 bg-cism-soft text-teal-700 dark:text-teal-300',
        className
      )}
    >
      {cert}
    </span>
  );
};

export const DifficultyBadge: React.FC<{ difficulty: Difficulty }> = ({ difficulty }) => {
  const styles = {
    easy: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    medium: 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    hard: 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize',
        styles[difficulty]
      )}
    >
      {difficulty}
    </span>
  );
};

export const AiModePill: React.FC<{
  status: AiStatusResponse;
  onClick?: () => void;
  compact?: boolean;
}> = ({ status, onClick, compact }) => {
  const isLive = status.activeMode === 'live';
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all hover:opacity-90',
        isLive
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
          : 'border-border bg-surface-muted text-ink-secondary'
      )}
      title="Configure AI provider (Gemini, OpenAI/Ollama, Anthropic, or Built-in Local Engine)"
    >
      {isLive ? <Sparkles className="h-3 w-3" /> : <Cpu className="h-3 w-3" />}
      <span className={cn('truncate', compact ? 'max-w-[130px]' : 'max-w-[230px]')}>
        {compact ? (isLive ? `Live: ${status.provider}` : 'Local AI Engine') : status.label}
      </span>
    </button>
  );
};

export const ProgressRing: React.FC<{
  value: number;
  size?: number;
  strokeWidth?: number;
  color: string;
  label?: string;
  sublabel?: string;
}> = ({ value, size = 108, strokeWidth = 9, color, label, sublabel }) => {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--border-subtle)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-2xl font-bold tabular-nums text-ink">
          {label ?? `${clamped}%`}
        </span>
        {sublabel && <span className="text-[10px] font-medium text-ink-muted">{sublabel}</span>}
      </div>
    </div>
  );
};

export const SectionHeader: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ title, subtitle, action }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-[28px]">
        {title}
      </h1>
      {subtitle && <p className="mt-1 text-sm text-ink-secondary">{subtitle}</p>}
    </div>
    {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
  </div>
);
