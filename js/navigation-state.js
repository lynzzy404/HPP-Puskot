export function createInitialNavigationState(isMobile) {
  return {
    activePanel: "business",
    lastInputPanel: "business",
    inputTabsOpen: isMobile,
  };
}
