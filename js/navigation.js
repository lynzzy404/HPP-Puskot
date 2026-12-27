import { animate } from "motion";
import { createInitialNavigationState } from "./navigation-state.js";

const panels = [...document.querySelectorAll("[data-calculator-panel]")];
const navigationTargets = [...document.querySelectorAll("[data-nav-target]")];
const mobileInputTabs = document.querySelector("#mobile-input-tabs");
const mobileInputToggle = document.querySelector('[data-nav-toggle="input"]');
const mobileBottomNav = document.querySelector(".mobile-bottom-nav");
const desktopSidebar = document.querySelector(".desktop-sidebar");
const railIndicator = document.querySelector(".rail-indicator");
const railItems = [...document.querySelectorAll(".desktop-nav-list .rail-item")];
const mobileLayout = window.matchMedia("(max-width: 63.999rem)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const inputPanels = new Set([
  "business",
  "materials",
  "labor",
  "overhead",
  "production",
]);

if (
  panels.length === 0
  || navigationTargets.length === 0
  || !mobileInputTabs
  || !mobileInputToggle
  || !mobileBottomNav
  || !desktopSidebar
  || !railIndicator
  || railItems.length === 0
) {
  throw new Error("Navigasi kalkulator tidak lengkap.");
}

const initialState = createInitialNavigationState(mobileLayout.matches);
let activePanel = initialState.activePanel;
let lastInputPanel = initialState.lastInputPanel;
let inputTabsOpen = initialState.inputTabsOpen;
let activeAnimation;
let indicatorAnimation;
let indicatorY = 0;
const railIconAnimations = new Map();

function animateRailIcon(control, keyframes, options = {}) {
  if (reducedMotion.matches || mobileLayout.matches) {
    return;
  }

  const icon = control.querySelector(".rail-icon");
  if (!icon) {
    return;
  }

  railIconAnimations.get(icon)?.stop();
  const animation = animate(icon, keyframes, {
    duration: 0.18,
    ease: "easeOut",
    ...options,
  });
  railIconAnimations.set(icon, animation);
}

function positionRailIndicator(shouldAnimate = true) {
  const activeControl = document.querySelector(
    '.desktop-nav-list .rail-item[aria-current="page"]',
  );
  if (!activeControl || railIndicator.offsetParent === null) {
    return;
  }

  const targetY = activeControl.offsetTop
    + (activeControl.offsetHeight - railIndicator.offsetHeight) / 2;
  const canAnimate = shouldAnimate && !reducedMotion.matches && !mobileLayout.matches;

  indicatorAnimation?.stop();
  if (canAnimate) {
    indicatorAnimation = animate(
      railIndicator,
      { y: [indicatorY, targetY] },
      { duration: 0.2, ease: "easeOut" },
    );
  } else {
    railIndicator.style.transform = `translateY(${targetY}px)`;
  }
  indicatorY = targetY;
}

function pulseActiveRailIcon() {
  const activeControl = document.querySelector(
    '.desktop-nav-list .rail-item[aria-current="page"]',
  );
  if (activeControl) {
    animateRailIcon(activeControl, { scale: [1, 1.12, 1] }, { duration: 0.2 });
  }
}

function resetRailMotion() {
  indicatorAnimation?.stop();
  indicatorAnimation = undefined;
  for (const [icon, animation] of railIconAnimations) {
    animation.stop();
    icon.style.removeProperty("transform");
  }
  railIconAnimations.clear();
  railIndicator.style.removeProperty("transform");
  indicatorY = 0;
  positionRailIndicator(false);
}

for (const control of railItems) {
  control.addEventListener("pointerenter", () => {
    animateRailIcon(control, { scale: 1.08, y: -1 }, { duration: 0.16 });
  });
  control.addEventListener("pointerleave", () => {
    animateRailIcon(control, { scale: 1, y: 0 }, { duration: 0.16 });
  });
  control.addEventListener("focus", () => {
    animateRailIcon(control, { scale: 1.08, y: -1 }, { duration: 0.16 });
  });
  control.addEventListener("blur", () => {
    animateRailIcon(control, { scale: 1, y: 0 }, { duration: 0.16 });
  });
}

function renderNavigationState(positionAnimation = true) {
  for (const control of navigationTargets) {
    if (control.classList.contains("navbar-cta")) {
      control.removeAttribute("aria-current");
      continue;
    }
    if (control.dataset.navTarget === activePanel) {
      control.setAttribute("aria-current", "page");
    } else {
      control.removeAttribute("aria-current");
    }
  }

  if (inputPanels.has(activePanel)) {
    mobileInputToggle.setAttribute("aria-current", "page");
  } else {
    mobileInputToggle.removeAttribute("aria-current");
  }

  mobileInputTabs.hidden = !mobileLayout.matches || !inputTabsOpen;
  mobileInputToggle.setAttribute("aria-expanded", String(!mobileInputTabs.hidden));
  positionRailIndicator(positionAnimation);
}

function clearPanelAnimation(panel) {
  panel.style.removeProperty("opacity");
  panel.style.removeProperty("transform");
}

function activatePanel(name, shouldScroll = true, shouldAnimateRail = true) {
  const nextPanel = panels.find((panel) => panel.dataset.calculatorPanel === name);
  if (!nextPanel) {
    return;
  }

  activeAnimation?.stop();
  const previousPanel = panels.find(
    (panel) => panel.dataset.calculatorPanel === activePanel,
  );
  if (previousPanel) {
    clearPanelAnimation(previousPanel);
  }

  for (const panel of panels) {
    panel.hidden = panel !== nextPanel;
  }
  activePanel = name;

  if (inputPanels.has(name)) {
    lastInputPanel = name;
  } else {
    inputTabsOpen = false;
  }
  renderNavigationState(shouldAnimateRail);

  if (!reducedMotion.matches) {
    clearPanelAnimation(nextPanel);
    activeAnimation = animate(
      nextPanel,
      { opacity: [0, 1], y: [6, 0] },
      { duration: 0.2, ease: "easeOut" },
    );
  }

  if (shouldAnimateRail) {
    pulseActiveRailIcon();
  }

  if (shouldScroll) {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion.matches ? "auto" : "smooth",
    });
  }
}

for (const control of navigationTargets) {
  control.addEventListener("click", () => activatePanel(control.dataset.navTarget));
}

mobileInputToggle.addEventListener("click", () => {
  const opening = mobileInputTabs.hidden;
  inputTabsOpen = opening;
  if (opening && !inputPanels.has(activePanel)) {
    activatePanel(lastInputPanel, false);
  } else {
    renderNavigationState();
  }
});

mobileLayout.addEventListener("change", () => {
  resetRailMotion();
  renderNavigationState(false);
});
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches) {
    activeAnimation?.stop();
    for (const panel of panels) {
      clearPanelAnimation(panel);
    }
    resetRailMotion();
  } else {
    positionRailIndicator(false);
  }
});

function updateMobileNavigationPosition() {
  const viewport = window.visualViewport;
  const keyboardOffset = viewport
    ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
    : 0;
  mobileBottomNav.style.setProperty("--keyboard-offset", `${keyboardOffset}px`);
  mobileInputTabs.style.setProperty("--keyboard-offset", `${keyboardOffset}px`);
}

window.addEventListener("resize", () => {
  updateMobileNavigationPosition();
  positionRailIndicator(false);
});
window.visualViewport?.addEventListener("resize", updateMobileNavigationPosition);
window.visualViewport?.addEventListener("scroll", updateMobileNavigationPosition);

activatePanel(activePanel, false, false);
updateMobileNavigationPosition();
