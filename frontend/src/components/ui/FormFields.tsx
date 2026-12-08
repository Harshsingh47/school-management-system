'use client';

import React from 'react';

interface FieldWrapperProps {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  htmlFor?: string;
  children: React.ReactNode;
}

export function FormField({
  label,
  required,
  hint,
  error,
  htmlFor,
  children,
}: FieldWrapperProps) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={htmlFor}
        className="block text-[12px] font-medium text-[#172033]"
      >
        {label}
        {required && <span className="text-[#DC2626] ml-0.5">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-[11px] text-[#DC2626]">{error}</p>
      ) : hint ? (
        <p className="text-[11px] text-[#64748B]">{hint}</p>
      ) : null}
    </div>
  );
}

const INPUT_BASE =
  'w-full h-9.5 rounded-[8px] border border-[#E2E8F0] bg-white px-3 text-[13px] text-[#172033] placeholder:text-slate-400 transition-colors focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 disabled:bg-slate-50 disabled:text-[#64748B]';

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export function FormInput({
  label,
  required,
  hint,
  error,
  id,
  className = '',
  ...props
}: FormInputProps) {
  const inputEl = (
    <input
      id={id}
      required={required}
      className={`${INPUT_BASE} ${error ? 'border-[#DC2626]' : ''} ${className}`}
      {...props}
    />
  );

  if (!label) return inputEl;
  return (
    <FormField label={label} required={required} hint={hint} error={error} htmlFor={id}>
      {inputEl}
    </FormField>
  );
}

interface SelectInputProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export function SelectInput({
  label,
  required,
  hint,
  error,
  id,
  className = '',
  children,
  ...props
}: SelectInputProps) {
  const selectEl = (
    <select
      id={id}
      required={required}
      className={`${INPUT_BASE} ${error ? 'border-[#DC2626]' : ''} ${className}`}
      {...props}
    >
      {children}
    </select>
  );

  if (!label) return selectEl;
  return (
    <FormField label={label} required={required} hint={hint} error={error} htmlFor={id}>
      {selectEl}
    </FormField>
  );
}

export function ToggleSwitch({
  checked,
  onChange,
  disabled,
  label,
  description,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label: string;
  description?: string;
}) {
  return (
    <label
      className={`flex items-start justify-between gap-4 p-3.5 rounded-[8px] border border-[#E2E8F0] bg-slate-50/50 ${
        disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-slate-50'
      }`}
    >
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-[#172033]">{label}</p>
        {description && (
          <p className="text-[12px] text-[#64748B] mt-0.5">{description}</p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 ${
          checked ? 'bg-[#2563EB]' : 'bg-slate-300'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </button>
    </label>
  );
}
