import React, { useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { gsap } from 'gsap';

/**
 * GSAPPageTransition – wraps route outlet content and animates entry/exit.
 * It fades in and slides up on navigation, creating a premium cinematic feel.
 */
const GSAPPageTransition: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  // Run animation on pathname change
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    // Reset any previous animation state
    gsap.killTweensOf(el);
    gsap.fromTo(
      el,
      { opacity: 0, y: 30, scale: 0.97 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.6,
        ease: 'power3.out',
      }
    );
    // Optional cleanup for exit animation (handled by next navigation)
    return () => {
      gsap.to(el, { opacity: 0, y: -20, duration: 0.4, ease: 'power3.in' });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  return (
    <div ref={containerRef} className="relative">
      {children}
    </div>
  );
};

export default GSAPPageTransition;




