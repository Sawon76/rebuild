
import React, { useEffect, useRef, useState } from "react";

interface HyperTextProps {
  text: string;
  duration?: number;
  className?: string;
  animateOnHover?: boolean;
}

const ALPHABETS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789$.,";

export function HyperText({
  text,
  duration = 800,
  className = "",
  animateOnHover = true,
}: HyperTextProps) {
  const [displayText, setDisplayText] = useState(text);
  const iterations = useRef(0);
  const isAnimating = useRef(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const triggerAnimation = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    
    iterations.current = 0;
    isAnimating.current = true;
    
    intervalRef.current = setInterval(() => {
      setDisplayText((current) => 
        text
          .split("")
          .map((letter, index) => {
            if (index < iterations.current) {
              return text[index];
            }
            return ALPHABETS[Math.floor(Math.random() * ALPHABETS.length)];
          })
          .join("")
      );

      if (iterations.current >= text.length) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        isAnimating.current = false;
      }
      
      iterations.current += 1/3; 
    }, 30);
  };

  useEffect(() => {
    triggerAnimation();
    return () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [text]);

  return (
    <span
      className={className}
      onMouseEnter={animateOnHover ? triggerAnimation : undefined}
      style={{ display: "inline-block", whiteSpace: "nowrap" }}
    >
      {displayText}
    </span>
  );
}
