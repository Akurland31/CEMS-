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
            <li><a href="models.html">Models</a></li>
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

        if (!bio) return;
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

// 3. Prototype Gallery Lightbox (for models.html)
const lightbox = document.getElementById("photo-lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxCaption = document.getElementById("lightbox-caption");
const closeBtn = document.getElementById("lightbox-close");
const prevBtn = document.getElementById("lightbox-prev");
const nextBtn = document.getElementById("lightbox-next");

if (lightbox && lightboxImg && lightboxCaption && closeBtn && prevBtn && nextBtn) {
    let activeItems = [];
    let activeIndex = 0;

    function renderSlide() {
        const currentBtn = activeItems[activeIndex];
        if (!currentBtn) return;
        const img = currentBtn.querySelector("img");
        const caption = currentBtn.querySelector(".caption");
        if (!img) return;

        lightboxImg.src = img.getAttribute("src");
        lightboxImg.alt = img.getAttribute("alt") || "";
        const labelText = caption ? caption.textContent : img.alt;
        lightboxCaption.textContent = `${labelText} (${activeIndex + 1} of ${activeItems.length})`;
    }

    function openLightbox(galleryButtons, index) {
        activeItems = galleryButtons;
        activeIndex = index;
        renderSlide();
        lightbox.hidden = false;
        document.body.style.overflow = "hidden";
    }

    function closeLightbox() {
        lightbox.hidden = true;
        lightboxImg.src = "";
        document.body.style.overflow = "";
    }

    function stepSlide(delta) {
        if (activeItems.length === 0) return;
        activeIndex = (activeIndex + delta + activeItems.length) % activeItems.length;
        renderSlide();
    }

    document.querySelectorAll(".photo-gallery").forEach(function (gallery) {
        const buttons = Array.from(gallery.querySelectorAll(".gallery-thumb"));
        buttons.forEach(function (btn, idx) {
            btn.addEventListener("click", function () {
                openLightbox(buttons, idx);
            });
        });
    });

    closeBtn.addEventListener("click", closeLightbox);
    prevBtn.addEventListener("click", function () {
        stepSlide(-1);
    });
    nextBtn.addEventListener("click", function () {
        stepSlide(1);
    });

    lightbox.addEventListener("click", function (event) {
        if (event.target === lightbox) {
            closeLightbox();
        }
    });

    document.addEventListener("keydown", function (event) {
        if (lightbox.hidden) return;
        if (event.key === "Escape") closeLightbox();
        if (event.key === "ArrowLeft") stepSlide(-1);
        if (event.key === "ArrowRight") stepSlide(1);
    });
}