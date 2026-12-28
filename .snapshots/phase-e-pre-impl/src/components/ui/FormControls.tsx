import React, { useId } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Search,
  X,
} from 'lucide-react';
import { ICON_STROKE_WIDTH } from '../../styles/designTokens';

export interface FieldMessageProps {
  id?: string;
  tone?: 'helper' | 'error' | 'success';
  children: React.ReactNode;
  className?: string;
}

/**
 * Accessible helper or validation message paired with an explicit icon
 * so error/success state is never communicated by color alone.
 */
export const FieldMessage: React.FC<FieldMessageProps> = ({
  id,
  tone = 'helper',
  children,
  className = '',
}) => {
  if (!children) return null;

  const toneClasses =
    tone === 'error'
      ? 'text-[var(--cf-danger-text)]'
      : tone === 'success'
      ? 'text-[var(--cf-success-text)]'
      : 'text-[var(--cf-text-muted)]';

  return (
    <p
      id={id}
      role={tone === 'error' ? 'alert' : undefined}
      data-cf-ui="true"
      className={`mt-1.5 flex items-center gap-1.5 text-xs leading-snug ${toneClasses} ${className}`}
    >
      {tone === 'error' && (
        <AlertCircle
          className="h-3.5 w-3.5 shrink-0"
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      )}
      {tone === 'success' && (
        <CheckCircle2
          className="h-3.5 w-3.5 shrink-0"
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      )}
      <span>{children}</span>
    </p>
  );
};

export interface FormFieldProps {
  label?: string;
  htmlFor?: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  success?: string;
  className?: string;
  children: React.ReactNode;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  htmlFor,
  required = false,
  helperText,
  error,
  success,
  className = '',
  children,
}) => {
  return (
    <div data-cf-ui="true" className={`min-w-0 ${className}`}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5"
        >
          {label}
          {required && (
            <span
              className="ms-1 text-[var(--cf-danger-text)]"
              aria-hidden="true"
            >
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <FieldMessage tone="error">{error}</FieldMessage>
      ) : success ? (
        <FieldMessage tone="success">{success}</FieldMessage>
      ) : helperText ? (
        <FieldMessage tone="helper">{helperText}</FieldMessage>
      ) : null}
    </div>
  );
};

const CONTROL_BASE =
  'w-full rounded-[var(--cf-radius-md)] border bg-[var(--cf-bg-inset)] text-sm text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] transition-colors duration-150 focus:outline-none disabled:opacity-55 disabled:cursor-not-allowed';

const CONTROL_BORDER_DEFAULT =
  'border-[var(--cf-border-default)] hover:border-[var(--cf-border-strong)] focus:border-[var(--cf-border-focus)] focus:ring-2 focus:ring-[var(--cf-primary-soft)]';

const CONTROL_BORDER_ERROR =
  'border-[var(--cf-danger)] focus:border-[var(--cf-danger)] focus:ring-2 focus:ring-[var(--cf-danger-soft)]';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  leadingIcon?: React.ReactNode;
  trailingSlot?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      hasError = false,
      leadingIcon,
      trailingSlot,
      className = '',
      ...props
    },
    ref
  ) => {
    return (
      <div className="relative flex items-center min-w-0 w-full">
        {leadingIcon && (
          <span
            className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-[var(--cf-text-muted)]"
            aria-hidden="true"
          >
            {leadingIcon}
          </span>
        )}
        <input
          ref={ref}
          data-cf-ui="true"
          aria-invalid={hasError || undefined}
          className={`${CONTROL_BASE} min-h-[40px] py-2 ${
            leadingIcon ? 'ps-9' : 'ps-3.5'
          } ${trailingSlot ? 'pe-9' : 'pe-3.5'} ${
            hasError ? CONTROL_BORDER_ERROR : CONTROL_BORDER_DEFAULT
          } ${className}`}
          {...props}
        />
        {trailingSlot && (
          <span className="absolute inset-y-0 end-2 flex items-center">
            {trailingSlot}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

export interface SearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  onClear?: () => void;
  clearLabel?: string;
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      value,
      onClear,
      clearLabel = 'Clear search',
      placeholder = 'Search...',
      className = '',
      ...props
    },
    ref
  ) => {
    const hasValue = typeof value === 'string' && value.length > 0;

    return (
      <Input
        ref={ref}
        type="search"
        value={value}
        placeholder={placeholder}
        className={className}
        leadingIcon={
          <Search className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} />
        }
        trailingSlot={
          hasValue && onClear ? (
            <button
              type="button"
              onClick={onClear}
              aria-label={clearLabel}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--cf-radius-xs)] text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
            </button>
          ) : undefined
        }
        {...props}
      />
    );
  }
);

SearchInput.displayName = 'SearchInput';

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ hasError = false, rows = 4, className = '', ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        rows={rows}
        data-cf-ui="true"
        aria-invalid={hasError || undefined}
        className={`${CONTROL_BASE} px-3.5 py-2.5 leading-relaxed resize-y ${
          hasError ? CONTROL_BORDER_ERROR : CONTROL_BORDER_DEFAULT
        } ${className}`}
        {...props}
      />
    );
  }
);

Textarea.displayName = 'Textarea';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
  options?: SelectOption[];
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ hasError = false, options, children, className = '', ...props }, ref) => {
    return (
      <div className="relative flex items-center min-w-0 w-full">
        <select
          ref={ref}
          data-cf-ui="true"
          aria-invalid={hasError || undefined}
          className={`${CONTROL_BASE} min-h-[40px] appearance-none ps-3.5 pe-9 py-2 text-xs sm:text-sm font-medium cursor-pointer ${
            hasError ? CONTROL_BORDER_ERROR : CONTROL_BORDER_DEFAULT
          } ${className}`}
          {...props}
        >
          {options
            ? options.map((opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                  disabled={opt.disabled}
                >
                  {opt.label}
                </option>
              ))
            : children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute end-3 h-4 w-4 text-[var(--cf-text-muted)]"
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      </div>
    );
  }
);

Select.displayName = 'Select';

export interface DatePickerProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  hasError?: boolean;
}

export const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(
  ({ hasError = false, className = '', ...props }, ref) => {
    return (
      <Input
        ref={ref}
        type="date"
        hasError={hasError}
        leadingIcon={
          <Calendar className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} />
        }
        className={`tabular-nums ${className}`}
        {...props}
      />
    );
  }
);

DatePicker.displayName = 'DatePicker';

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  description?: string;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, description, id, className = '', disabled, ...props }, ref) => {
    const autoId = useId();
    const inputId = id || autoId;

    return (
      <label
        htmlFor={inputId}
        data-cf-ui="true"
        className={`inline-flex items-start gap-2.5 min-h-[40px] py-1 select-none ${
          disabled ? 'opacity-55 cursor-not-allowed' : 'cursor-pointer'
        } ${className}`}
      >
        <span className="relative mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center">
          <input
            ref={ref}
            id={inputId}
            type="checkbox"
            disabled={disabled}
            className="peer sr-only"
            {...props}
          />
          <span className="flex h-4 w-4 items-center justify-center rounded-[5px] border border-[var(--cf-border-strong)] bg-[var(--cf-bg-inset)] transition-colors peer-checked:border-[var(--cf-primary)] peer-checked:bg-[var(--cf-primary)] peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--cf-border-focus)] peer-focus-visible:outline-offset-2">
            <Check
              className="h-3 w-3 text-white opacity-0 transition-opacity peer-checked:opacity-100"
              strokeWidth={2.5}
              aria-hidden="true"
            />
          </span>
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-medium text-[var(--cf-text-primary)] leading-snug">
            {label}
          </span>
          {description && (
            <span className="block text-xs text-[var(--cf-text-muted)] leading-relaxed mt-0.5">
              {description}
            </span>
          )}
        </span>
      </label>
    );
  }
);

Checkbox.displayName = 'Checkbox';

export interface RadioGroupOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps<T extends string = string> {
  name: string;
  value: T;
  onChange: (value: T) => void;
  options: RadioGroupOption<T>[];
  orientation?: 'vertical' | 'horizontal';
  ariaLabel?: string;
  className?: string;
}

export function RadioGroup<T extends string = string>({
  name,
  value,
  onChange,
  options,
  orientation = 'vertical',
  ariaLabel,
  className = '',
}: RadioGroupProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      data-cf-ui="true"
      className={`flex ${
        orientation === 'horizontal' ? 'flex-wrap gap-4' : 'flex-col gap-2.5'
      } ${className}`}
    >
      {options.map((opt) => {
        const checked = opt.value === value;
        return (
          <label
            key={opt.value}
            className={`inline-flex items-start gap-2.5 min-h-[40px] py-1 select-none ${
              opt.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            }`}
          >
            <span className="relative mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center">
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={checked}
                disabled={opt.disabled}
                onChange={() => onChange(opt.value)}
                className="peer sr-only"
              />
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-full border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--cf-border-focus)] peer-focus-visible:outline-offset-2 ${
                  checked
                    ? 'border-[var(--cf-primary)] bg-[var(--cf-primary)]'
                    : 'border-[var(--cf-border-strong)] bg-[var(--cf-bg-inset)]'
                }`}
              >
                {checked && (
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                )}
              </span>
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-[var(--cf-text-primary)] leading-snug">
                {opt.label}
              </span>
              {opt.description && (
                <span className="block text-xs text-[var(--cf-text-muted)] leading-relaxed mt-0.5">
                  {opt.description}
                </span>
              )}
            </span>
          </label>
        );
      })}
    </div>
  );
}

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  id?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Accessible toggle switch using logical RTL/LTR alignment and keyboard support.
 */
export const Switch: React.FC<SwitchProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  id,
  ariaLabel,
  className = '',
}) => {
  const autoId = useId();
  const controlId = id || autoId;

  return (
    <div
      data-cf-ui="true"
      className={`flex items-center justify-between gap-3 min-h-[40px] ${className}`}
    >
      {(label || description) && (
        <label
          htmlFor={controlId}
          className={`min-w-0 flex-1 ${
            disabled ? 'opacity-55 cursor-not-allowed' : 'cursor-pointer'
          }`}
        >
          {label && (
            <span className="block text-sm font-medium text-[var(--cf-text-primary)] leading-snug">
              {label}
            </span>
          )}
          {description && (
            <span className="block text-xs text-[var(--cf-text-muted)] leading-relaxed mt-0.5">
              {description}
            </span>
          )}
        </label>
      )}

      <button
        id={controlId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={!label ? ariaLabel : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] focus-visible:outline-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
          checked
            ? 'justify-end border-[var(--cf-primary)] bg-[var(--cf-primary)]'
            : 'justify-start border-[var(--cf-border-strong)] bg-[var(--cf-bg-surface)]'
        }`}
      >
        <span className="h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform duration-150" />
      </button>
    </div>
  );
};
