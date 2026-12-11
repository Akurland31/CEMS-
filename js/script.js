console.log("Beam Box website loaded successfully.");

// 1. Shared Navbar Component
const navbarHTML = `
    <nav class="navbar">
        <a href="index.html" class="nav-brand">
            <img src="images/logo.png" alt="ACED Logo" class="nav-logo" width="40" height="40">
            <span>ACED - Beam Box EDD Project</span>
        </a>
        <ul class="nav-links">
            <li><a href="index.html">Home</a></li>
            <li><a href="research.html">Research</a></li>
            <li><a href="team.html">Meet the Team</a></li>
        </ul>
    </nav>
`;

const navbarPlaceholder = document.getElementById("navbar-placeholder");
if (navbarPlaceholder) {
    navbarPlaceholder.innerHTML = navbarHTML;

    // Automatically highlight the active page link
    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    const navLinks = navbarPlaceholder.querySelectorAll(".nav-links a");

    navLinks.forEach(function (link) {
        if (link.getAttribute("href") === currentPage) {
            link.classList.add("active");
        }
    });
}

// 2. Team Card Bio Toggle (for team.html)
const teamCards = document.querySelectorAll(".team-card");

teamCards.forEach(function (card) {
    card.addEventListener("click", function () {
        const bio = card.querySelector(".bio");
        const hint = card.querySelector(".bio-toggle-hint");

        if (bio.style.display === "none" || bio.style.display === "") {
            bio.style.display = "block";
            card.classList.add("open");
            if (hint) hint.textContent = "Click to hide bio −";
        } else {
            bio.style.display = "none";
            card.classList.remove("open");
            if (hint) hint.textContent = "Click to view bio +";
        }
    });
});
