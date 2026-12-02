import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    // 1. If leaving landing page or entering a new route, kill any lingering ScrollTriggers
    if (pathname !== '/') {
      ScrollTrigger.getAll().forEach((t) => {
        try {
          t.kill(true); // Revert styles & pin-spacers cleanly
        } catch {}
      });
      gsap.killTweensOf(window);

      // Clean up any remaining .pin-spacer elements in the DOM
      const pinSpacers = document.querySelectorAll('.pin-spacer');
      pinSpacers.forEach((spacer) => {
        if (spacer.parentNode) {
          while (spacer.firstChild) {
            spacer.parentNode.insertBefore(spacer.firstChild, spacer);
          }
          spacer.parentNode.removeChild(spacer);
        }
      });

      // Clear any leaked styles on body or html
      document.body.style.removeProperty('overflow');
      document.body.style.removeProperty('height');
      document.documentElement.style.removeProperty('overflow');
      document.documentElement.style.removeProperty('height');
    }

    // 2. Immediately scroll to the top of the new route
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant' as ScrollBehavior
    });
  }, [pathname]);

  return null;
};
