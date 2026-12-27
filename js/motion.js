import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { animate } from "motion";

gsap.registerPlugin(ScrollTrigger);

const landing = document.querySelector(".landing-hero");
if (landing) {
  const animationScope = document.querySelector(".app-shell");
  const cta = landing.querySelector("#landing-cta");
  if (!animationScope || !cta) {
    throw new Error("Konten landing untuk animasi tidak lengkap.");
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let disposeMotion = () => {};

  function mountMotion() {
    if (reducedMotion.matches) {
      return () => {};
    }

    const lenis = new Lenis({ anchors: true });
    lenis.on("scroll", ScrollTrigger.update);

    const updateLenis = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(updateLenis);
    gsap.ticker.lagSmoothing(0);

    const context = gsap.context(() => {
      const entrance = gsap.timeline({ defaults: { ease: "power2.out" } });
      entrance.from(landing.querySelector(".landing-copy"), {
        y: 20,
        autoAlpha: 0,
        duration: 0.55,
      });
      entrance.from(
        landing.querySelector(".landing-visual"),
        { scale: 1.03, autoAlpha: 0, duration: 0.65 },
        0.12,
      );
      gsap.from(".menu-card", {
        y: 18,
        autoAlpha: 0,
        duration: 0.45,
        stagger: 0.08,
        ease: "power2.out",
        scrollTrigger: {
          trigger: "#menu-board",
          start: "top 82%",
          once: true,
        },
      });
    }, animationScope);

    let ctaAnimation;
    const setCtaScale = (scale) => {
      ctaAnimation?.stop();
      ctaAnimation = animate(cta, { scale }, { duration: 0.18, ease: "easeOut" });
    };
    const onPointerEnter = () => setCtaScale(1.03);
    const onPointerLeave = () => setCtaScale(1);
    const onFocus = () => setCtaScale(1.03);
    const onBlur = () => setCtaScale(1);
    cta.addEventListener("pointerenter", onPointerEnter);
    cta.addEventListener("pointerleave", onPointerLeave);
    cta.addEventListener("focus", onFocus);
    cta.addEventListener("blur", onBlur);

    return () => {
      cta.removeEventListener("pointerenter", onPointerEnter);
      cta.removeEventListener("pointerleave", onPointerLeave);
      cta.removeEventListener("focus", onFocus);
      cta.removeEventListener("blur", onBlur);
      ctaAnimation?.stop();
      context.revert();
      lenis.destroy();
      gsap.ticker.remove(updateLenis);
      gsap.ticker.lagSmoothing(500, 33);
    };
  }

  function refreshMotion() {
    disposeMotion();
    disposeMotion = mountMotion();
  }

  function onPageHide() {
    disposeMotion();
    disposeMotion = () => {};
    reducedMotion.removeEventListener("change", refreshMotion);
  }

  function onPageShow(event) {
    if (event.persisted) {
      reducedMotion.addEventListener("change", refreshMotion);
      refreshMotion();
    }
  }

  reducedMotion.addEventListener("change", refreshMotion);
  window.addEventListener("pagehide", onPageHide);
  window.addEventListener("pageshow", onPageShow);
  refreshMotion();
}
