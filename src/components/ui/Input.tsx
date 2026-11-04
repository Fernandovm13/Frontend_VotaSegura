"use client";

import React from "react";
import { LucideIcon } from "lucide-react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  errorText?: string;
  isValid?: boolean;
  leftIcon?: LucideIcon;
  rightIcon?: React.ReactNode;
}

export function Input({
  label,
  helperText,
  errorText,
  isValid,
  leftIcon: LeftIcon,
  rightIcon,
  className = "",
  ...props
}: InputProps) {
  const hasError = Boolean(errorText);

  let borderStyle = "border-gray-200 focus:border-[#6C5CE7] focus:ring-[#6C5CE7]/15";
  if (hasError) {
    borderStyle = "border-red-300 bg-red-50/10 focus:border-red-400 focus:ring-red-200";
  } else if (isValid) {
    borderStyle = "border-emerald-500 focus:border-emerald-600 focus:ring-emerald-500/15";
  }

  return (
    <div className="w-full">
      {label && (
        <label className="block text-xs font-medium text-gray-500 mb-1.5">
          {label}
        </label>
      )}

      <div className="relative flex items-center">
        {LeftIcon && (
          <LeftIcon className="absolute left-3.5 w-4 h-4 text-gray-400 pointer-events-none" />
        )}

        <input
          className={`w-full bg-white border ${borderStyle} rounded-2xl py-3 text-sm text-gray-800 focus:outline-none focus:ring-2 transition-all ${
            LeftIcon ? "pl-10" : "pl-4"
          } ${rightIcon ? "pr-10" : "pr-4"} ${className}`}
          {...props}
        />

        {rightIcon && (
          <div className="absolute right-3.5 flex items-center justify-center">
            {rightIcon}
          </div>
        )}
      </div>

      {hasError && (
        <p className="text-xs text-red-500 font-normal mt-1.5 pl-1">{errorText}</p>
      )}

      {!hasError && helperText && (
        <p className="text-xs text-gray-400 font-normal mt-1.5 pl-1">{helperText}</p>
      )}
    </div>
  );
}
