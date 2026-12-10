console.log("Beam Box website loaded successfully.");

const teamCards = document.querySelectorAll(".team-card");

teamCards.forEach(function (card) {
    card.addEventListener("click", function () {
        const bio = card.querySelector(".bio");
        const hint = card.querySelector(".bio-toggle-hint");

        if (bio.style.display === "none" || bio.style.display === "") {
            bio.style.display = "block";
            card.classList.add("open");
            if (hint) hint.textContent = "Click to hide bio -";
        } else {
            bio.style.display = "none";
            card.classList.remove("open");
            if (hint) hint.textContent = "Click to view bio +";
        }
    });
});
