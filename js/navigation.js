import { animate } from "motion";
import { createInitialNavigationState } from "./navigation-state.js";

const panels = [...document.querySelectorAll("[data-calculator-panel]")];
const navigationTargets = [...document.querySelectorAll("[data-nav-target]")];
const mobileInputTabs = document.querySelector("#mobile-input-tabs");
const mobileInputToggle = document.querySelector('[data-nav-toggle="input"]');
const mobileBottomNav = document.querySelector(".mobile-bottom-nav");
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
) {
  throw new Error("Navigasi kalkulator tidak lengkap.");
}

const initialState = createInitialNavigationState(mobileLayout.matches);
let activePanel = initialState.activePanel;
let lastInputPanel = initialState.lastInputPanel;
let inputTabsOpen = initialState.inputTabsOpen;
let activeAnimation;

function renderNavigationState() {
  for (const control of navigationTargets) {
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
}

function clearPanelAnimation(panel) {
  panel.style.removeProperty("opacity");
  panel.style.removeProperty("transform");
}

function activatePanel(name, shouldScroll = true) {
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
  renderNavigationState();

  if (!reducedMotion.matches) {
    clearPanelAnimation(nextPanel);
    activeAnimation = animate(
      nextPanel,
      { opacity: [0, 1], y: [6, 0] },
      { duration: 0.2, ease: "easeOut" },
    );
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

mobileLayout.addEventListener("change", renderNavigationState);
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches) {
    activeAnimation?.stop();
    for (const panel of panels) {
      clearPanelAnimation(panel);
    }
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

window.addEventListener("resize", updateMobileNavigationPosition);
window.visualViewport?.addEventListener("resize", updateMobileNavigationPosition);
window.visualViewport?.addEventListener("scroll", updateMobileNavigationPosition);

activatePanel(activePanel, false);
updateMobileNavigationPosition();
