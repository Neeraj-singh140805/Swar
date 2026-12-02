import React, { useEffect, useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { SWAR_CONFIG, prefersReducedMotion } from '../../config/swarConfig';
import { SlideDock } from './SlideDock';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

interface HorizontalJourneyProps {
  children: React.ReactNode[];
  onSlideChange?: (index: number) => void;
}

export const HorizontalJourney: React.FC<HorizontalJourneyProps> = ({
  children,
  onSlideChange
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);

  const [activeSlide, setActiveSlide] = useState(0);
  const [progress, setProgress] = useState(0);
  const visitedSlidesRef = useRef<Set<number>>(new Set([0]));

  const totalSlides = children.length;
  const isReduced = prefersReducedMotion();

  // Glide to a specific slide smoothly
  const glideToSlide = useCallback((index: number) => {
    const clampedIndex = Math.max(0, Math.min(totalSlides - 1, index));
    const st = scrollTriggerRef.current;

    if (!st || isReduced) {
      setActiveSlide(clampedIndex);
      onSlideChange?.(clampedIndex);
      if (trackRef.current && isReduced) {
        trackRef.current.style.transform = `translateX(-${clampedIndex * 100}vw)`;
      }
      return;
    }

    const scrollDistance = st.end - st.start;
    const targetScroll = st.start + (clampedIndex / (totalSlides - 1)) * scrollDistance;

    gsap.to(window, {
      scrollTo: targetScroll,
      duration: 0.75,
      ease: 'power2.inOut',
      overwrite: 'auto'
    });
  }, [totalSlides, isReduced, onSlideChange]);

  useEffect(() => {
    // Listen for global custom events to glide to slide (e.g. from header nav links)
    const handleGlideEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ index: number }>;
      if (typeof customEvent.detail?.index === 'number') {
        glideToSlide(customEvent.detail.index);
      }
    };

    window.addEventListener('swar-glide-to-slide', handleGlideEvent);
    return () => window.removeEventListener('swar-glide-to-slide', handleGlideEvent);
  }, [glideToSlide]);

  // Handle keyboard arrow navigation (Left / Right)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in form inputs
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        glideToSlide(activeSlide + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        glideToSlide(activeSlide - 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeSlide, glideToSlide]);

  // Trigger content stagger entrance when slide is reached, with clearProps
  const triggerSlideEntrance = useCallback((slideIndex: number) => {
    if (isReduced) return;

    const slideEl = trackRef.current?.children[slideIndex];
    if (!slideEl) return;

    const staggerElements = slideEl.querySelectorAll('.slide-stagger');
    if (staggerElements.length > 0) {
      gsap.fromTo(
        staggerElements,
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.08,
          ease: 'power2.out',
          clearProps: 'all', // Clears inline transform & opacity so CSS styles take over cleanly
          overwrite: 'auto'
        }
      );
    }
  }, [isReduced]);

  // Entrance trigger on slide change with 1.2s safety fallback
  useEffect(() => {
    triggerSlideEntrance(activeSlide);

    // 1.2s safety fallback: guarantees every slide element is fully visible (opacity 1, no leftover transforms)
    const fallbackTimer = setTimeout(() => {
      const slideEl = trackRef.current?.children[activeSlide];
      if (slideEl) {
        const staggerElements = slideEl.querySelectorAll('.slide-stagger');
        gsap.set(staggerElements, { opacity: 1, y: 0, clearProps: 'all' });
      }
    }, 1200);

    return () => clearTimeout(fallbackTimer);
  }, [activeSlide, triggerSlideEntrance]);

  // Set up GSAP Horizontal Scroll with Pinned ScrollTrigger
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // StrictMode / double-mount safety via gsap.context()
    const ctx = gsap.context(() => {
      if (isReduced || !containerRef.current || !trackRef.current) return;

      const track = trackRef.current;
      const getScrollWidth = () => track.scrollWidth - window.innerWidth;

      const tween = gsap.to(track, {
        x: () => -getScrollWidth(),
        ease: 'none',
        scrollTrigger: {
          trigger: containerRef.current,
          pin: true,
          scrub: 1,
          start: 'top top',
          end: () => '+=' + getScrollWidth(),
          invalidateOnRefresh: true,
            snap: {
              snapTo: 1 / (totalSlides - 1),
              duration: {
                min: SWAR_CONFIG.journey.snapTiming.minDuration,
                max: SWAR_CONFIG.journey.snapTiming.maxDuration
              },
              ease: SWAR_CONFIG.journey.snapTiming.ease,
              delay: 0.02
            },
            onUpdate: (self) => {
              const p = self.progress;
              setProgress(p);

              const exactSlide = p * (totalSlides - 1);
              const slideIndex = Math.round(exactSlide);
              setActiveSlide(slideIndex);
              onSlideChange?.(slideIndex);

              // Only play entrance stagger once slide has snapped close to place (< 0.06 dist)
              if (Math.abs(exactSlide - slideIndex) < 0.06) {
                triggerSlideEntrance(slideIndex);
              }

              // Broadcast progress to Turntable 3D scene (drift, scale & opacity)
              window.dispatchEvent(
                new CustomEvent('swar-journey-progress', {
                  detail: { progress: p, slideIndex }
                })
              );
            }
        }
      });

      scrollTriggerRef.current = tween.scrollTrigger as ScrollTrigger;
    }, containerRef);

    // Refresh ScrollTrigger after fonts load
    document.fonts?.ready?.then(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      ctx.revert();
      ScrollTrigger.getAll().forEach(t => {
        try {
          t.kill(true);
        } catch {}
      });
      gsap.killTweensOf(window);
    };
  }, [totalSlides, isReduced, onSlideChange, triggerSlideEntrance]);

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden bg-transparent text-swar-text select-none"
    >
      {/* Top Thin Horizontal Scroll Progress Bar */}
      <div
        className="fixed top-0 left-0 right-0 h-[2.5px] z-50 pointer-events-none bg-swar-border/40"
      >
        <div
          style={{ width: `${Math.min(100, progress * 100)}%` }}
          className="h-full bg-swar-brass transition-[width] duration-75 ease-out"
        />
      </div>

      {/* Vertical Slide Dock Navigation */}
      <SlideDock
        currentSlideIndex={activeSlide}
        onSelectSlide={glideToSlide}
      />

      {/* Horizontal Slides Track */}
      <div
        ref={trackRef}
        style={{ width: `${totalSlides * 100}vw` }}
        className="flex h-[100svh] will-change-transform"
      >
        {React.Children.map(children, (child, idx) => {
          const dist = Math.abs(progress * (totalSlides - 1) - idx);
          // Active snapped slide is ALWAYS strictly opacity 1.0 (no washed-out or blank slide)
          const isActive = activeSlide === idx;
          const slideOpacity = isReduced 
            ? (isActive ? 1 : 0) 
            : (isActive ? 1 : Math.max(0.35, Math.min(1, 1 - (dist * 0.65))));

          return (
            <section
              key={idx}
              data-slide-index={idx}
              style={{
                width: '100vw',
                height: '100svh',
                flex: 'none',
                overflow: 'hidden',
                boxSizing: 'border-box'
              }}
              className="w-[100vw] h-[100svh] flex-none overflow-hidden relative box-border bg-transparent shrink-0"
            >
              <div
                style={{
                  opacity: slideOpacity,
                  transform: isReduced ? 'none' : `scale(${0.98 + 0.02 * slideOpacity})`,
                  transition: 'opacity 0.25s ease-out, transform 0.25s ease-out',
                  width: '100%',
                  height: '100%',
                  boxSizing: 'border-box'
                }}
                className="w-full h-full box-border"
              >
                {child}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
