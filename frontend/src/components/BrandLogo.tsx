import { useId } from "react";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  variant?: "default" | "inverse";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-8 w-8",
  md: "h-9 w-9",
  lg: "h-10 w-10",
};

export default function BrandLogo({ size = "md", variant = "default", className = "" }: BrandLogoProps) {
  const uid = useId().replace(/:/g, "");
  const bgId = `edu-bg-${uid}`;
  const sparkId = `edu-spark-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${SIZE_CLASSES[size]} ${className}`}
    >
      <defs>
        <linearGradient id={bgId} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          {variant === "inverse" ? (
            <>
              <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.08)" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#0D9488" />
              <stop offset="55%" stopColor="#0F766E" />
              <stop offset="100%" stopColor="#064E3B" />
            </>
          )}
        </linearGradient>
        <linearGradient id={sparkId} x1="20" y1="6" x2="20" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      <rect width="40" height="40" rx="11" fill={`url(#${bgId})`} />
      <rect
        x="0.75"
        y="0.75"
        width="38.5"
        height="38.5"
        rx="10.25"
        stroke="white"
        strokeOpacity={variant === "inverse" ? 0.3 : 0.18}
        strokeWidth="1.5"
      />
      {/* AI Spark */}
      <path
        d="M20 6.5L21.35 10.15L25 11.5L21.35 12.85L20 16.5L18.65 12.85L15 11.5L18.65 10.15L20 6.5Z"
        fill={`url(#${sparkId})`}
      />
      {/* Left Page */}
      <path
        d="M9.5 16.5C9.5 15.67 10.17 15 11 15H15.2C17.4 15 19.25 16.25 19.5 18.2V29.8C18.55 28.85 17.05 28.25 15.2 28.25H11C10.17 28.25 9.5 27.58 9.5 26.75V16.5Z"
        fill="white"
        fillOpacity="0.96"
      />
      {/* Right Page */}
      <path
        d="M30.5 16.5C30.5 15.67 29.83 15 29 15H24.8C22.6 15 20.75 16.25 20.5 18.2V29.8C21.45 28.85 22.95 28.25 24.8 28.25H29C29.83 28.25 30.5 27.58 30.5 26.75V16.5Z"
        fill="white"
        fillOpacity="0.78"
      />
      {/* Spine */}
      <path
        d="M20 18.4V30.4"
        stroke={variant === "inverse" ? "#064E3B" : "#0F766E"}
        strokeOpacity="0.35"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
