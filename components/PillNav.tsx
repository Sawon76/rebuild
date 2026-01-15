
import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { AppView } from '../types';

export type PillNavItem = {
  label: string;
  view: AppView;
  ariaLabel?: string;
  icon?: React.ReactNode;
};

export interface PillNavProps {
  items: PillNavItem[];
  activeView: AppView;
  onNavClick: (view: AppView) => void;
  className?: string;
  ease?: string;
  baseColor?: string;
  pillColor?: string;
  hoveredPillTextColor?: string;
  pillTextColor?: string;
}

export const PillNav: React.FC<PillNavProps> = ({
  items,
  activeView,
  onNavClick,
  className = '',
  ease = 'power3.easeOut',
  baseColor = '#fff', // No longer used for background, but kept for interface compatibility
  pillColor = '#00949E',
  hoveredPillTextColor = '#fff',
  pillTextColor = '#0F2E35',
}) => {
  const circleRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const tlRefs = useRef<Array<gsap.core.Timeline | null>>([]);
  const activeTweenRefs = useRef<Array<gsap.core.Tween | null>>([]);
  const navItemsRef = useRef<HTMLDivElement | null>(null);
  
  // Track active view in a ref to access it inside the layout effect without triggering re-runs
  const activeViewRef = useRef(activeView);
  useEffect(() => { activeViewRef.current = activeView; }, [activeView]);

  // 1. Entrance Animation (Runs once on mount)
  useEffect(() => {
      const navItems = navItemsRef.current;
      if (navItems) {
          gsap.fromTo(navItems, 
              { y: 50, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.8, ease: 'back.out(1.2)' }
          );
      }
  }, []); // Empty dependency array ensures it only runs once

  // 2. Layout Initialization (Runs on mount and resize, and if items change)
  useEffect(() => {
    const layout = () => {
      circleRefs.current.forEach((circle, index) => {
        if (!circle?.parentElement) return;

        const pill = circle.parentElement as HTMLElement;
        const rect = pill.getBoundingClientRect();
        const { width: w, height: h } = rect;
        
        const R = ((w * w) / 4 + h * h) / (2 * h);
        const D = Math.ceil(2 * R) + 2;
        const delta = Math.ceil(R - Math.sqrt(Math.max(0, R * R - (w * w) / 4))) + 1;
        const originY = D - delta;

        circle.style.width = `${D}px`;
        circle.style.height = `${D}px`;
        circle.style.bottom = `-${delta}px`;

        gsap.set(circle, {
          xPercent: -50,
          scale: 0,
          transformOrigin: `50% ${originY}px`
        });

        const defaultIcon = pill.querySelector<HTMLElement>('.pill-icon-default');
        const activeIcon = pill.querySelector<HTMLElement>('.pill-icon-active');

        if (defaultIcon) gsap.set(defaultIcon, { y: 0, opacity: 1 });
        if (activeIcon) gsap.set(activeIcon, { y: h + 12, opacity: 0 });

        if (index === -1) return;

        // Kill existing timelines
        tlRefs.current[index]?.kill();
        const tl = gsap.timeline({ paused: true });

        // Build Timeline
        tl.to(circle, { scale: 1.2, xPercent: -50, duration: 0.5, ease, overwrite: 'auto' }, 0);

        if (defaultIcon) {
          tl.to(defaultIcon, { y: -20, opacity: 0, duration: 0.3, ease, overwrite: 'auto' }, 0);
        }

        if (activeIcon) {
            tl.fromTo(activeIcon, 
                { y: 20, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.4, ease, overwrite: 'auto' }, 
            0.1);
        }

        tlRefs.current[index] = tl;
      });

      // SYNC ACTIVE STATE IMMEDIATELY AFTER LAYOUT
      const currentActive = activeViewRef.current;
      items.forEach((item, i) => {
           const tl = tlRefs.current[i];
           if (item.view === currentActive && tl) {
               tl.progress(1); // Set timeline to end (filled state)
           }
      });
    };

    // Small delay to ensure DOM is ready and styled
    const timer = setTimeout(layout, 100);
    window.addEventListener('resize', layout);

    if (document.fonts) {
      document.fonts.ready.then(layout).catch(() => {});
    }

    return () => {
        window.removeEventListener('resize', layout);
        clearTimeout(timer);
    };
  }, [items, ease]); 

  // 3. Handle Active State Changes (Runs when activeView changes)
  useEffect(() => {
     items.forEach((item, i) => {
         const tl = tlRefs.current[i];
         if (!tl) return;

         activeTweenRefs.current[i]?.kill();

         if (item.view === activeView) {
             activeTweenRefs.current[i] = tl.tweenTo(tl.duration(), {
                duration: 0.4,
                ease,
                overwrite: 'auto'
             });
         } else {
             activeTweenRefs.current[i] = tl.tweenTo(0, {
                duration: 0.4,
                ease,
                overwrite: 'auto'
             });
         }
     });
  }, [activeView, items, ease]);

  const handleEnter = (i: number) => {
    if (items[i].view === activeView) return; 
    const tl = tlRefs.current[i];
    if (!tl) return;
    
    activeTweenRefs.current[i]?.kill();
    activeTweenRefs.current[i] = tl.tweenTo(tl.duration(), {
      duration: 0.4,
      ease,
      overwrite: 'auto'
    });
  };

  const handleLeave = (i: number) => {
    if (items[i].view === activeView) return;
    const tl = tlRefs.current[i];
    if (!tl) return;

    activeTweenRefs.current[i]?.kill();
    activeTweenRefs.current[i] = tl.tweenTo(0, {
      duration: 0.3,
      ease,
      overwrite: 'auto'
    });
  };

  const cssVars = {
    ['--pill-bg']: pillColor,
    ['--hover-text']: hoveredPillTextColor,
    ['--pill-text']: pillTextColor,
  } as React.CSSProperties;

  return (
      <nav
        className={`flex items-center justify-center ${className}`}
        style={cssVars}
      >
        <div
          ref={navItemsRef}
          className="
            relative items-center rounded-full flex 
            shadow-[0_8px_32px_0_rgba(31,38,135,0.15)] 
            dark:shadow-[0_8px_32px_0_rgba(0,0,0,0.4)]
            border border-white/40 dark:border-white/10 
            backdrop-blur-xl 
            bg-white/30 dark:bg-black/30
            supports-[backdrop-filter]:bg-white/10 supports-[backdrop-filter]:dark:bg-black/20
          "
          style={{
            height: 'var(--nav-h)',
            padding: '4px'
          }}
        >
          {/* Subtle gloss overlay */}
          <div className="absolute inset-0 rounded-full bg-gradient-to-b from-white/20 to-transparent pointer-events-none opacity-50" />
          
          <ul
            className="list-none flex items-stretch m-0 p-0 h-full relative z-10"
            style={{ gap: 'var(--pill-gap)' }}
          >
            {items.map((item, i) => {
              return (
                <li key={item.view} className="flex h-full relative">
                  <button
                    onClick={() => onNavClick(item.view)}
                    className="relative overflow-hidden inline-flex items-center justify-center h-full no-underline rounded-full cursor-pointer transition-colors focus:outline-none select-none aspect-square group"
                    style={{
                        // Width removed to allow aspect-square to control shape (perfect circle)
                        color: 'var(--pill-text)'
                    }}
                    aria-label={item.label}
                    onMouseEnter={() => handleEnter(i)}
                    onMouseLeave={() => handleLeave(i)}
                  >
                     {/* Expanding Circle Background */}
                    <span
                      className="hover-circle absolute left-1/2 bottom-0 rounded-full z-[1] block pointer-events-none"
                      style={{
                        background: 'var(--pill-bg)',
                        willChange: 'transform'
                      }}
                      ref={el => {
                        circleRefs.current[i] = el;
                      }}
                    />
                    
                    {/* Icon Stack */}
                    <span className="label-stack relative inline-block z-[2] w-full h-full">
                        {/* Default Icon */}
                        <span className="pill-icon-default absolute inset-0 z-[2] flex items-center justify-center text-finova-text dark:text-white opacity-80 group-hover:opacity-100 transition-opacity">
                             {item.icon}
                        </span>
                        
                        {/* Hover/Active Icon (White) */}
                        <span
                            className="pill-icon-active absolute inset-0 z-[3] flex items-center justify-center"
                            style={{
                                color: 'var(--hover-text)',
                                willChange: 'transform, opacity'
                            }}
                        >
                            {item.icon}
                        </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
  );
};
