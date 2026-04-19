import { type ButtonHTMLAttributes, type ReactNode, useState } from "react";
import { ArrowRight } from "lucide-react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "secondary" | "outline";
  isLoading?: boolean;
  showArrow?: boolean;
}

export default function Button({
  children,
  variant = "primary",
  isLoading = false,
  showArrow = false,
  className = "",
  disabled,
  ...props
}: ButtonProps) {
  const [isHovered, setIsHovered] = useState(false);

  const baseStyles = `
    w-full px-6 py-3 rounded-lg font-medium
    transition-all duration-300 ease-in-out
    disabled:opacity-50 disabled:cursor-not-allowed
    flex items-center justify-center gap-2
    relative overflow-hidden cursor-pointer
    hover:scale-[1.02] active:scale-[0.98]
  `;

  const variants = {
    primary: `
      bg-teal-600 text-white shadow-lg hover:shadow-xl
      dark:bg-sky-500 dark:hover:bg-sky-400
      transform hover:-translate-y-0.5
    `,
    secondary: `
      bg-indigo-600 text-white shadow-lg hover:shadow-xl
      dark:bg-indigo-500 dark:hover:bg-indigo-400
      transform hover:-translate-y-0.5
    `,
    outline: `
      bg-transparent border-2 border-gray-200
      hover:border-blue-500 hover:text-blue-600
      text-gray-700 dark:text-slate-200 dark:border-slate-700 dark:hover:border-sky-500 dark:hover:text-sky-300
    `,
  };

  const gradientColors = {
    primary: "from-cyan-400 to-sky-600",
    secondary: "from-indigo-400 to-violet-600",
    outline: "",
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${className}`}
      disabled={disabled || isLoading}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      {...props}
    >
      {variant !== "outline" && (
        <div
          className={`absolute inset-0 bg-linear-to-r ${gradientColors[variant]} opacity-0 hover:opacity-100 transition-all duration-600`}
          style={{
            transform: isHovered ? "translateX(0%)" : "translateX(-100%)",
            transition: "transform 0.2s ease-in-out, opacity 0.3s ease-in-out",
          }}
        />
      )}
      <span className="relative z-10 flex items-center justify-center gap-2">
        {isLoading ? (
          <>
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            <span>Processando...</span>
          </>
        ) : (
          <>
            <span>{children}</span>
            {showArrow && <ArrowRight size={20} />}
          </>
        )}
      </span>
    </button>
  );
}
