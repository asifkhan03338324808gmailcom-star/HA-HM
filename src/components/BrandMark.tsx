export function BrandMark({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="48" height="48" rx="10" fill="#0C2E20" />
      <path
        d="M8 34C14 22 24 14 40 12"
        stroke="#CFA953"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M11 33L18.5 16L24 27.5L29.5 16L37 33"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M32 10C35.5 10 38.5 12.2 39 15.5C35.7 16 32.8 13.8 32 10Z"
        fill="#1E9E66"
      />
    </svg>
  );
}
