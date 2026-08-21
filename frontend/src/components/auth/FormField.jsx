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
}) {
  const inputId = `field-${name}`;

  return (
    <div className="space-y-2">
      <label
        htmlFor={inputId}
        className="block text-sm font-semibold text-slate-800"
      >
        {label}

        {required && (
          <span
            aria-hidden="true"
            className="ml-1 text-red-600"
          >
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
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? `${inputId}-error` : undefined
        }
        className={[
          "min-h-11 w-full rounded-xl border bg-white px-3.5 py-2.5",
          "text-sm text-slate-900 outline-none transition",
          "placeholder:text-slate-400",
          "focus:ring-2 focus:ring-emerald-600 focus:ring-offset-1",
          "disabled:cursor-not-allowed disabled:bg-slate-100",
          error
            ? "border-red-300 focus:ring-red-500"
            : "border-slate-300",
        ].join(" ")}
      />

      {error && (
        <p
          id={`${inputId}-error`}
          role="alert"
          className="text-sm text-red-700"
        >
          {error}
        </p>
      )}
    </div>
  );
}