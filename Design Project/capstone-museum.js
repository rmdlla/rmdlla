document.addEventListener("DOMContentLoaded", () => {
  const folderCard = document.getElementById("eduFolderCard");
  const openMuseumButtons = document.querySelectorAll("[data-open-museum]");

  if (!folderCard) return;

  const frontFace = folderCard.querySelector(".edu-folder-front");
  const backFace = folderCard.querySelector(".edu-folder-back");

  // Dynamically match container height to the active face so Skills & Tech Stack moves smoothly without overlap
  function syncFolderHeight() {
    const isFlipped = folderCard.classList.contains("is-flipped");
    const activeFace = isFlipped ? backFace : frontFace;
    if (activeFace) {
      folderCard.style.height = `${activeFace.offsetHeight}px`;
    }
  }

  function setFlipped(flipped) {
    folderCard.classList.toggle("is-flipped", flipped);
    if (frontFace) frontFace.setAttribute("aria-hidden", String(flipped));
    if (backFace) backFace.setAttribute("aria-hidden", String(!flipped));
    syncFolderHeight();
  }

  // Initial height sync & keep synced on window resize
  syncFolderHeight();
  window.addEventListener("resize", syncFolderHeight);

  // Click anywhere on the folder card (except action buttons) to flip smoothly
  folderCard.addEventListener("click", (e) => {
    if (e.target.closest("button") || e.target.closest("a")) return;
    const nextState = !folderCard.classList.contains("is-flipped");
    setFlipped(nextState);
  });

  // Hook for "Open Interactive 3D Exhibit ->" on the back of the folder
  openMuseumButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      window.dispatchEvent(new CustomEvent("open-plant-tech-museum"));
    });
  });
});