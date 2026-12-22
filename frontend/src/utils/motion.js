import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

// Register GSAP plugins exactly once at module level
gsap.registerPlugin(ScrollTrigger, useGSAP);

export const MOTION_EASE = "power2.out";

export function prefersReducedMotion() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Reusable GSAP page motion hook:
 * - Page header / hero gentle entrance ([data-anim="hero"])
 * - Bento card / summary stagger ([data-anim="card"])
 * - Lower-section scroll reveal ([data-anim="reveal"], once: true)
 * Respects prefers-reduced-motion via gsap.matchMedia() and auto-cleans up on unmount.
 */
export function usePageMotion(scopeRef, { key, enabled = true } = {}) {
  useGSAP(
    () => {
      if (!enabled || !scopeRef?.current) return undefined;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const heroEls = scopeRef.current.querySelectorAll('[data-anim="hero"]');
        if (heroEls.length) {
          gsap.fromTo(
            heroEls,
            { opacity: 0, y: 10 },
            {
              opacity: 1,
              y: 0,
              duration: 0.34,
              ease: MOTION_EASE,
              clearProps: "transform,opacity",
            },
          );
        }

        const cards = scopeRef.current.querySelectorAll('[data-anim="card"]');
        if (cards.length) {
          gsap.fromTo(
            cards,
            { opacity: 0, y: 10 },
            {
              opacity: 1,
              y: 0,
              duration: 0.28,
              stagger: { amount: Math.min(cards.length * 0.035, 0.18), from: "start" },
              ease: MOTION_EASE,
              clearProps: "transform,opacity",
            },
          );
        }

        const panels = scopeRef.current.querySelectorAll('[data-anim="panel"]');
        if (panels.length) {
          gsap.fromTo(
            panels,
            { opacity: 0, y: 8 },
            {
              opacity: 1,
              y: 0,
              duration: 0.3,
              delay: 0.04,
              stagger: 0.04,
              ease: MOTION_EASE,
              clearProps: "transform,opacity",
            },
          );
        }

        const revealEls = scopeRef.current.querySelectorAll('[data-anim="reveal"]');
        revealEls.forEach((el) => {
          const rect = el.getBoundingClientRect();
          const alreadyVisible = rect.top < window.innerHeight * 0.96;
          if (alreadyVisible) {
            gsap.fromTo(
              el,
              { opacity: 0, y: 10 },
              {
                opacity: 1,
                y: 0,
                duration: 0.36,
                delay: 0.08,
                ease: MOTION_EASE,
                clearProps: "transform,opacity",
              },
            );
          } else {
            gsap.fromTo(
              el,
              { opacity: 0, y: 16 },
              {
                opacity: 1,
                y: 0,
                duration: 0.4,
                ease: MOTION_EASE,
                clearProps: "transform,opacity",
                scrollTrigger: {
                  trigger: el,
                  start: "top 92%",
                  once: true,
                },
              },
            );
          }
        });
      });

      mm.add("(prefers-reduced-motion: reduce)", () => {
        const targets = scopeRef.current.querySelectorAll("[data-anim]");
        if (targets.length) {
          gsap.set(targets, { opacity: 1, y: 0, scale: 1, clearProps: "transform" });
        }
      });

      return () => mm.revert();
    },
    { scope: scopeRef, dependencies: [key, enabled], revertOnUpdate: true },
  );
}

/**
 * Smooth entrance when switching tabs (non-blocking, compositor-only).
 */
export function useTabPanelMotion(panelRef, activeKey) {
  useGSAP(
    () => {
      if (!panelRef?.current || prefersReducedMotion()) return;
      gsap.fromTo(
        panelRef.current,
        { opacity: 0, y: 6 },
        {
          opacity: 1,
          y: 0,
          duration: 0.24,
          ease: MOTION_EASE,
          clearProps: "transform,opacity",
        },
      );
    },
    { dependencies: [activeKey], scope: panelRef },
  );
}

export { gsap, ScrollTrigger, useGSAP };
