export default function FormField({
  label,
  name,
  value,
  onChange,
  children,
  type = "text",
  required = false,
  readOnly = false,
  step,
  min,
  max,
  maxLength,
  placeholder,
  error = "",
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-slate-700">
        {label}
        {required && <span className="text-rose-600"> *</span>}
      </span>
      {children || (
        <input
          name={name}
          type={type}
          step={step}
          min={min}
          max={max}
          maxLength={maxLength}
          placeholder={placeholder}
          required={required}
          readOnly={readOnly}
          aria-invalid={error ? "true" : undefined}
          value={value ?? ""}
          onChange={onChange}
          className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:ring-2 ${
            error
              ? "border-rose-500 bg-white text-slate-900 focus:border-rose-600 focus:ring-rose-100"
              : readOnly
                ? "border-slate-300 bg-slate-50 text-slate-500 focus:border-[#0b2b62] focus:ring-blue-100"
                : "border-slate-300 bg-white text-slate-900 focus:border-[#0b2b62] focus:ring-blue-100"
          }`}
        />
      )}
      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </label>
  );
}
