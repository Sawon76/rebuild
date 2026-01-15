
import React, { useId } from "react";

interface StripedPatternProps extends React.SVGProps<SVGSVGElement> {
  width?: number;
  height?: number;
  x?: number;
  y?: number;
  className?: string;
}

export function StripedPattern({
  width = 32,
  height = 32,
  x = 0,
  y = 0,
  className = "",
  ...props
}: StripedPatternProps) {
  const id = useId();

  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      {...props}
    >
      <defs>
        <pattern
          id={id}
          width={width}
          height={height}
          patternUnits="userSpaceOnUse"
          x={x}
          y={y}
        >
           {/* Diagonal line from bottom-left to top-right */}
           <path d={`M0 ${height} L${width} 0`} stroke="currentColor" strokeWidth="1.5" fill="none" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" strokeWidth={0} fill={`url(#${id})`} />
    </svg>
  );
}
