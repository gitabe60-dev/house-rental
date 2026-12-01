import { AlertCircle, CheckCircle, Info } from "lucide-react";

/**
 * FormField — Smart labeled input with animated validation feedback.
 *
 * Props:
 *   label        string — field label
 *   required     bool   — show red asterisk
 *   error        string — error message (shown red)
 *   hint         string — helper text (shown gray, hidden when error)
 *   touched      bool   — suppress errors until user has interacted
 *   showSuccess  bool   — show green check when value is valid
 *   children     node   — the input/select/textarea
 */
export default function FormField({
  label, required, error, hint, touched = true, showSuccess = false, children
}) {
  const showError = touched && !!error;
  const showOk    = touched && showSuccess && !error;

  return (
    <div className="space-y-1.5">
      {/* Label */}
      {label && (
        <label className="block text-sm font-semibold text-gray-700">
          {label}
          {required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}

      {/* Input wrapper — border color driven by state */}
      <div className={`relative rounded-xl transition-all duration-200 ${
        showError
          ? "[&>input]:border-red-400 [&>input]:focus:ring-red-200 [&>input]:focus:border-red-500 [&>select]:border-red-400 [&>textarea]:border-red-400 [&>div>input]:border-red-400 [&>div>input]:focus:ring-red-200"
          : showOk
            ? "[&>input]:border-green-400 [&>select]:border-green-400 [&>textarea]:border-green-400 [&>div>input]:border-green-400"
            : ""
      }`}>
        {children}

        {/* Status icon — only shown for plain inputs (not wrapped ones) */}
        {(showError || showOk) && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none z-10">
            {showError
              ? <AlertCircle size={15} className="text-red-500" />
              : <CheckCircle size={15} className="text-green-500" />
            }
          </div>
        )}
      </div>

      {/* Error message with animation */}
      {showError && (
        <p className="flex items-start gap-1.5 text-xs text-red-600 font-medium animate-[fadeIn_0.15s_ease]">
          <AlertCircle size={12} className="flex-shrink-0 mt-0.5" />
          {error}
        </p>
      )}

      {/* Hint text (shown when no error) */}
      {hint && !showError && (
        <p className="flex items-center gap-1 text-xs text-gray-400">
          <Info size={11} className="flex-shrink-0" />
          {hint}
        </p>
      )}
    </div>
  );
}
