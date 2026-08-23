// src/components/auth/FormField.jsx

export default function FormField({
  label,
  name,
  type = "text",
  value,
  onChange,
  placeholder,
  required = false,
  disabled = false,
  error,
  autoComplete,
  inputMode,
  maxLength,
  min,
  step,
}) {
  const inputId = `field-${name}`;

  return (
    <div className="space-y-2">
      <label
        htmlFor={inputId}
        className="block text-sm font-semibold text-slate-900"
      >
        {label}
        {required && (
          <span aria-hidden="true" className="ml-1 text-red-500">
            *
          </span>
        )}
      </label>

      <input
        id={inputId}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        autoComplete={autoComplete}
        inputMode={inputMode}
        maxLength={maxLength}
        min={min}
        step={step}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : undefined}
        className={[
          "min-h-11 w-full rounded-xl border bg-white px-3.5 py-2.5",
          "text-sm text-slate-900 shadow-sm outline-none transition-all duration-200",
          "placeholder:text-slate-400",
          "hover:border-slate-400",
          "focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10",
          "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
          error
            ? "border-red-300 bg-red-50/20 focus:border-red-500 focus:ring-red-500/10"
            : "border-slate-300",
        ].join(" ")}
      />

      {error && (
        <p
          id={`${inputId}-error`}
          role="alert"
          className="flex items-center gap-1.5 text-xs font-medium text-red-600"
        >
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-red-500"
          />
          {error}
        </p>
      )}
    </div>
  );
}
