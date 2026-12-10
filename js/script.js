// JavaScript for CEMS Team R - Beam Box EDD Project
// JavaScript for CEMS Team R - Beam Box EDD Project
console.log("Beam Box website loaded successfully.");

document.addEventListener("DOMContentLoaded", () => {
    const teamCards = document.querySelectorAll(".team-card");

    teamCards.forEach((card) => {
        const toggleCard = () => {
            const isOpen = card.classList.toggle("open");
            card.setAttribute("aria-expanded", isOpen);

            const hint = card.querySelector(".bio-toggle-hint");
            if (hint) {
                hint.textContent = isOpen ? "Click to hide bio −" : "Click to view bio +";
            }
        };

        card.addEventListener("click", toggleCard);

        // Allow keyboard users to open/close cards with Enter or Space
        card.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                toggleCard();
            }
        });
    });
});
