/* ============================================================
   INARI Institute of Japanese Language — site behaviour
   ============================================================ */

(function () {
    "use strict";

    /* ---------- Mobile navigation ---------- */

    var header = document.querySelector(".site-header");
    var toggle = document.querySelector(".nav-toggle");

    function setNavOpen(open) {
        header.classList.toggle("nav-open", open);
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }

    if (header && toggle) {
        toggle.addEventListener("click", function () {
            setNavOpen(toggle.getAttribute("aria-expanded") !== "true");
        });

        // Close after choosing a link (important for same-page anchors)
        header.querySelectorAll(".nav-links a").forEach(function (link) {
            link.addEventListener("click", function () {
                setNavOpen(false);
            });
        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape" && header.classList.contains("nav-open")) {
                setNavOpen(false);
                toggle.focus();
            }
        });

        document.addEventListener("click", function (event) {
            if (header.classList.contains("nav-open") && !header.contains(event.target)) {
                setNavOpen(false);
            }
        });

        window.addEventListener("resize", function () {
            if (window.innerWidth > 960) setNavOpen(false);
        });
    }

    /* ---------- Header shadow on scroll ---------- */

    if (header) {
        var onScroll = function () {
            header.classList.toggle("is-scrolled", window.scrollY > 8);
        };
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
    }

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------- Count-up numbers (stats band) ---------- */

    function countUp(el) {
        var target = parseInt(el.getAttribute("data-count"), 10);
        var suffix = el.getAttribute("data-suffix") || "";
        if (isNaN(target) || reduceMotion) return;

        var duration = 1600;
        var start = null;

        function step(now) {
            if (start === null) start = now;
            var t = Math.min((now - start) / duration, 1);
            var eased = 1 - Math.pow(1 - t, 3);
            el.textContent = Math.round(target * eased) + suffix;
            if (t < 1) requestAnimationFrame(step);
        }

        el.textContent = "0" + suffix;
        requestAnimationFrame(step);
    }

    /* ---------- Scroll reveal ---------- */

    var revealEls = document.querySelectorAll("[data-reveal]");

    function reveal(el, delay) {
        el.style.setProperty("--reveal-delay", delay + "s");
        el.classList.add("is-visible");

        el.querySelectorAll("[data-count]").forEach(function (num) {
            setTimeout(function () { countUp(num); }, delay * 1000);
        });

        // Once finished, hand the element back to its normal hover transitions
        setTimeout(function () {
            el.removeAttribute("data-reveal");
            el.style.removeProperty("--reveal-delay");
        }, delay * 1000 + 1400);
    }

    if (!("IntersectionObserver" in window) || reduceMotion) {
        revealEls.forEach(function (el) { reveal(el, 0); });
    } else {
        var observer = new IntersectionObserver(function (entries) {
            // Elements arriving together are staggered in reading order
            var arriving = entries.filter(function (e) { return e.isIntersecting; });
            arriving.forEach(function (entry, i) {
                reveal(entry.target, Math.min(i * 0.12, 0.48));
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

        revealEls.forEach(function (el) { observer.observe(el); });
    }

    /* ---------- Back to top + scroll progress ring ---------- */

    var toTop = document.createElement("button");
    toTop.type = "button";
    toTop.className = "to-top";
    toTop.setAttribute("aria-label", "Back to top");
    toTop.innerHTML =
        '<svg class="ring" viewBox="0 0 52 52" aria-hidden="true">' +
        '<circle class="ring-track" cx="26" cy="26" r="24" />' +
        '<circle class="ring-progress" cx="26" cy="26" r="24" pathLength="1" />' +
        "</svg>" +
        '<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true">' +
        '<path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />' +
        "</svg>";
    document.body.appendChild(toTop);

    toTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });

    var ticking = false;

    function updateProgress() {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        var progress = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
        toTop.style.setProperty("--progress-offset", String(1 - progress));
        toTop.classList.toggle("is-shown", window.scrollY > 600);
        ticking = false;
    }

    window.addEventListener("scroll", function () {
        if (!ticking) {
            requestAnimationFrame(updateProgress);
            ticking = true;
        }
    }, { passive: true });
    updateProgress();

    /* ---------- Footer year ---------- */

    document.querySelectorAll("[data-year]").forEach(function (el) {
        el.textContent = new Date().getFullYear();
    });

    /* ---------- Enquiry form ---------- */

    var form = document.querySelector(".contact-form");
    if (!form) return;

    var status = form.querySelector(".form-status");
    var submitBtn = form.querySelector('button[type="submit"]');
    var courseSelect = form.querySelector("#course");
    var profileSelect = form.querySelector("#profile");

    // Pre-select from the URL, e.g. enroll.html?course=n3 or ?profile=college
    var params = new URLSearchParams(window.location.search);

    function preselect(select, value) {
        if (value && select && select.querySelector('option[value="' + CSS.escape(value) + '"]')) {
            select.value = value;
        }
    }

    preselect(courseSelect, params.get("course"));
    preselect(profileSelect, params.get("profile"));

    var messages = {
        name: "Please enter your full name.",
        email: "Please enter a valid email address.",
        phone: "Please enter a valid phone number (10–15 digits).",
        profile: "Please tell us which best describes you.",
        course: "Please choose a course."
    };

    function showError(field, message) {
        var error = form.querySelector("#" + field.id + "-error");
        field.setAttribute("aria-invalid", message ? "true" : "false");
        if (error) error.textContent = message || "";
    }

    function validateField(field) {
        var value = field.value.trim();
        var valid = field.checkValidity() && !(field.required && value === "");

        if (field.id === "phone" && value) {
            var digits = value.replace(/\D/g, "");
            valid = digits.length >= 10 && digits.length <= 15;
        }

        showError(field, valid ? "" : messages[field.id] || "Please check this field.");
        return valid;
    }

    var fields = Array.prototype.slice.call(form.querySelectorAll("input, select, textarea"))
        .filter(function (f) { return f.id && messages[f.id]; });

    fields.forEach(function (field) {
        field.addEventListener("blur", function () { validateField(field); });
        field.addEventListener("input", function () {
            if (field.getAttribute("aria-invalid") === "true") validateField(field);
        });
    });

    function setStatus(type, text) {
        status.className = "form-status" + (type ? " is-" + type : "");
        status.textContent = text;
    }

    function buildMailto(data) {
        var to = form.getAttribute("data-fallback-email");
        var courseLabel = courseSelect.options[courseSelect.selectedIndex].text;
        var profileLabel = profileSelect.options[profileSelect.selectedIndex].text;
        var body =
            "Name: " + data.get("name") + "\n" +
            "Email: " + data.get("email") + "\n" +
            "Phone: " + data.get("phone") + "\n" +
            "I am a: " + profileLabel + "\n" +
            "Course: " + courseLabel + "\n\n" +
            (data.get("message") || "");
        return "mailto:" + to +
            "?subject=" + encodeURIComponent("Course enquiry — " + data.get("name")) +
            "&body=" + encodeURIComponent(body);
    }

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        setStatus("", "");

        var allValid = fields.map(validateField).every(Boolean);
        if (!allValid) {
            var firstInvalid = form.querySelector('[aria-invalid="true"]');
            if (firstInvalid) firstInvalid.focus();
            setStatus("error", "Please correct the highlighted fields.");
            return;
        }

        var data = new FormData(form);

        // Bots tend to fill every field — silently drop those submissions
        if (data.get("_gotcha")) {
            form.reset();
            setStatus("success", "Thank you! We will get back to you shortly.");
            return;
        }

        var endpoint = form.getAttribute("data-endpoint");

        // No form service configured yet: hand off to the visitor's email app
        if (!endpoint) {
            window.location.href = buildMailto(data);
            setStatus("success", "Your email app should open with your enquiry filled in — just press send. You can also call us directly.");
            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = "Sending…";

        fetch(endpoint, {
            method: "POST",
            body: data,
            headers: { Accept: "application/json" }
        })
            .then(function (response) {
                if (!response.ok) throw new Error("Request failed");
                form.reset();
                fields.forEach(function (f) { showError(f, ""); });
                setStatus("success", "Thank you! Your enquiry has been sent. Our team will contact you shortly.");
            })
            .catch(function () {
                setStatus("error", "Sorry, something went wrong. Please try again, or call / email us directly.");
            })
            .finally(function () {
                submitBtn.disabled = false;
                submitBtn.textContent = "Submit Enquiry";
            });
    });
})();
