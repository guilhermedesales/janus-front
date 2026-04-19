import { type InputHTMLAttributes, forwardRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  className?: string;
  id?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, type, className = "", id, ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === "password";
    const inputType = isPassword && showPassword ? "text" : type;
    const resolvedId = id ?? props.name;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={resolvedId}
            className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <input
            ref={ref}
            id={resolvedId}
            type={inputType}
            className={`
              w-full px-4 py-3 rounded-lg border border-gray-200 
              focus:outline-none focus:border-blue-500 focus:ring-0
              transition-all duration-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-500
              ${error ? "border-red-500" : ""}
              ${className}
            `}
            {...props}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 bg-white p-2 text-gray-400 hover:text-gray-600 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          )}
        </div>
        {error && <p className="mt-1 text-sm text-red-500 dark:text-red-300">{error}</p>}
      </div>
    );
  },
);

Input.displayName = "Input";

export default Input;
