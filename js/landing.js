import {
  clearCalculationDraft,
  loadCalculationDraft,
} from "./storage.js";

const landingStatus = document.querySelector("#landing-status");

for (const card of document.querySelectorAll(".menu-card[data-product-id]")) {
  card.addEventListener("click", (event) => {
    if (
      event.defaultPrevented
      || event.button !== 0
      || event.metaKey
      || event.ctrlKey
      || event.shiftKey
      || event.altKey
    ) {
      return;
    }

    try {
      const draft = loadCalculationDraft(window.sessionStorage);
      if (!draft?.dirty || draft.productId === card.dataset.productId) {
        return;
      }

      event.preventDefault();
      const productName = card.querySelector(".menu-card-name").textContent;
      const confirmed = window.confirm(
        `Isian untuk produk lain belum disimpan. Ganti dengan ${productName}?`,
      );
      if (!confirmed) {
        return;
      }

      clearCalculationDraft(window.sessionStorage);
      window.location.assign(card.href);
    } catch (error) {
      event.preventDefault();
      landingStatus.textContent = error.message;
      landingStatus.dataset.state = "error";
    }
  });
}
