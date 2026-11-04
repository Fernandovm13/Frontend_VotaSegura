"use client";

import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "text";
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
  children: React.ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = true,
  className = "",
  disabled,
  children,
  ...props
}: ButtonProps) {
  const baseStyles =
    "inline-flex items-center justify-center font-medium rounded-2xl transition-all duration-200 focus:outline-none select-none cursor-pointer active:scale-[0.99]";

  const variantStyles = {
    primary: disabled
      ? "bg-[#EAE8F0] text-gray-400 cursor-not-allowed active:scale-100"
      : "bg-[#6C5CE7] hover:bg-[#5A4AD1] text-white shadow-sm shadow-[#6C5CE7]/20",
    secondary:
      "bg-[#F0EBFF] text-[#6C5CE7] hover:bg-[#E2DAFF] active:bg-[#D5CAFF]",
    outline:
      "border border-gray-200 text-gray-700 bg-white hover:bg-gray-50 active:bg-gray-100",
    text: "bg-transparent text-[#6C5CE7] hover:underline p-0 h-auto font-medium",
  };

  const sizeStyles = {
    sm: "py-2 px-3 text-xs",
    md: "py-3.5 px-4 text-base",
    lg: "py-4 px-6 text-lg",
  };

  const widthStyle = fullWidth ? "w-full" : "w-auto";

  return (
    <button
      disabled={disabled}
      className={`${baseStyles} ${variantStyles[variant]} ${
        variant !== "text" ? sizeStyles[size] : ""
      } ${widthStyle} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
