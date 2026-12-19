interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  variant?: "default" | "inverse";
  className?: string;
}

const sizes = { sm: "h-8 w-8", md: "h-10 w-10", lg: "h-12 w-12" };

export default function BrandLogo({ size = "md", variant = "default", className = "" }: BrandLogoProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" fill="none" className={`shrink-0 ${sizes[size]} ${variant === "inverse" ? "text-accent-200" : "text-primary-700"} ${className}`}>
      <path d="M3 3h42v42H3z M6 6h36v36H6z" stroke="currentColor" />
      <path d="M11 17c5-1 10 0 13 3 3-3 8-4 13-3v15c-6-1-10 0-13 3-3-3-7-4-13-3z M24 20v15 M14 21c3 0 5 .4 7 1.5 M27 22.5c2.5-1.1 4-1.5 7-1.5 M14 25c3 0 5 .4 7 1.5 M27 26.5c2.5-1.1 4-1.5 7-1.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="m24 9 2.4 3-2.4 3-2.4-3z" className="fill-accent-500" />
    </svg>
  );
}
