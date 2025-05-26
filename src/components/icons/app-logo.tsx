import type { SVGProps } from 'react';

export function AppLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 50"
      width="120"
      height="30"
      aria-label="MediQuick Logo"
      {...props}
    >
      <rect width="200" height="50" fill="transparent" />
      <path d="M10 25 Q15 10 25 25 T40 25" stroke="hsl(var(--primary))" strokeWidth="4" fill="none" />
      <circle cx="25" cy="25" r="5" fill="hsl(var(--accent))" />
      <text
        x="50"
        y="35"
        fontFamily="var(--font-geist-sans), sans-serif"
        fontSize="28"
        fontWeight="bold"
        fill="hsl(var(--primary))"
      >
        MediQuick
      </text>
    </svg>
  );
}
