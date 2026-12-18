/**
 * Mohamed Ashraf — Portfolio Interactions & UI Logic
 * Vanilla ES6+, modular structure, zero external dependencies.
 */
(function () {
  "use strict";

  const THEME_STORAGE_KEY = "ma-portfolio-theme";
  const CONTACT_EMAIL = "mohamedashraf129.ma@gmail.com";
  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* --------------------------------------------------------------------------
     1. Theme Management (Dark Mode Default + localStorage Persistence)
     -------------------------------------------------------------------------- */
  function initThemeToggle() {
    const root = document.documentElement;
    const toggleBtn = document.getElementById("theme-toggle");
    const metaTheme = document.getElementById("meta-theme-color");
    if (!toggleBtn) return;

    function applyTheme(theme, persist) {
      const normalized = theme === "light" ? "light" : "dark";
      root.setAttribute("data-theme", normalized);

      const isLight = normalized === "light";
      toggleBtn.setAttribute("aria-pressed", String(isLight));
      toggleBtn.setAttribute(
        "aria-label",
        isLight ? "Switch to dark mode" : "Switch to light mode"
      );

      if (metaTheme) {
        metaTheme.setAttribute("content", isLight ? "#FFFFFF" : "#0A0A0A");
      }

      if (persist) {
        try {
          localStorage.setItem(THEME_STORAGE_KEY, normalized);
        } catch (err) {
          // Ignore storage errors in restricted browsing contexts.
        }
      }
    }

    const current = root.getAttribute("data-theme") || "dark";
    applyTheme(current, false);

    toggleBtn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      applyTheme(next, true);
    });
  }

  /* --------------------------------------------------------------------------
     2. Header Scroll State & Mobile Navigation Drawer
     -------------------------------------------------------------------------- */
  function initNavigation() {
    const header = document.getElementById("site-header");
    const menuToggle = document.getElementById("menu-toggle");
    const mobileDrawer = document.getElementById("mobile-drawer");
    const navLinks = document.querySelectorAll("[data-nav-link]");

    function updateHeaderScroll() {
      if (!header) return;
      header.classList.toggle("is-scrolled", window.scrollY > 12);
    }

    function setMenuOpen(isOpen) {
      if (!menuToggle || !mobileDrawer) return;
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute(
        "aria-label",
        isOpen ? "Close navigation menu" : "Open navigation menu"
      );
      mobileDrawer.classList.toggle("is-open", isOpen);
      mobileDrawer.setAttribute("aria-hidden", String(!isOpen));
    }

    if (menuToggle && mobileDrawer) {
      menuToggle.addEventListener("click", () => {
        const expanded = menuToggle.getAttribute("aria-expanded") === "true";
        setMenuOpen(!expanded);
      });

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && mobileDrawer.classList.contains("is-open")) {
          setMenuOpen(false);
          menuToggle.focus();
        }
      });

      document.addEventListener("click", (event) => {
        if (
          mobileDrawer.classList.contains("is-open") &&
          !mobileDrawer.contains(event.target) &&
          !menuToggle.contains(event.target)
        ) {
          setMenuOpen(false);
        }
      });

      window.addEventListener("resize", () => {
        if (window.innerWidth >= 900 && mobileDrawer.classList.contains("is-open")) {
          setMenuOpen(false);
        }
      });
    }

    // Smooth scroll and auto-close mobile drawer on navigation link selection
    navLinks.forEach((link) => {
      link.addEventListener("click", (event) => {
        const href = link.getAttribute("href");
        if (href && href.startsWith("#")) {
          const target = document.querySelector(href);
          if (target) {
            event.preventDefault();
            navLinks.forEach((item) => {
              item.classList.toggle("is-active", item.getAttribute("href") === href);
            });
            target.scrollIntoView({
              behavior: prefersReducedMotion() ? "auto" : "smooth",
              block: "start"
            });
            if (history.pushState) {
              history.pushState(null, "", href);
            }
          }
        }
        setMenuOpen(false);
      });
    });

    window.addEventListener("scroll", updateHeaderScroll, { passive: true });
    updateHeaderScroll();
  }

  /* --------------------------------------------------------------------------
     3. Active Navigation Highlighting (IntersectionObserver + Scroll Sync)
     -------------------------------------------------------------------------- */
  function initActiveNavObserver() {
    const navLinks = Array.from(document.querySelectorAll("[data-nav-link]"));
    const navSectionIds = Array.from(
      new Set(
        navLinks
          .map((link) => link.getAttribute("href"))
          .filter((href) => href && href.startsWith("#"))
          .map((href) => href.slice(1))
      )
    );

    const navSections = navSectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (!navSections.length) return;

    const allObservedSections = Array.from(
      document.querySelectorAll("main > section[id]")
    );

    function setActiveLink(activeId) {
      navLinks.forEach((link) => {
        const isMatch = link.getAttribute("href") === `#${activeId}`;
        link.classList.toggle("is-active", isMatch);
      });
    }

    function syncActiveNav() {
      const scrollBottom = window.scrollY + window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;

      // Ensure the final section highlights when scrolled to the bottom of the page
      if (scrollBottom >= docHeight - 6) {
        setActiveLink(navSections[navSections.length - 1].id);
        return;
      }

      // Trigger line sits comfortably below the sticky header (76px + scroll-padding)
      const triggerY = Math.min(200, Math.max(120, window.innerHeight * 0.25));
      let activeId = navSections[0].id;

      for (let i = 0; i < navSections.length; i++) {
        const rect = navSections[i].getBoundingClientRect();
        if (rect.top <= triggerY) {
          activeId = navSections[i].id;
        }
      }

      setActiveLink(activeId);
    }

    let rafPending = false;
    function scheduleSync() {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        syncActiveNav();
      });
    }

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(scheduleSync, {
        rootMargin: "-84px 0px -55% 0px",
        threshold: 0
      });
      allObservedSections.forEach((section) => observer.observe(section));
    }

    window.addEventListener("scroll", scheduleSync, { passive: true });
    window.addEventListener("resize", scheduleSync, { passive: true });
    syncActiveNav();
  }

  /* --------------------------------------------------------------------------
     4. Scroll Reveal Animations & Hero Stat Counters
     -------------------------------------------------------------------------- */
  function initScrollReveal() {
    const revealEls = document.querySelectorAll("[data-reveal]");
    if (!revealEls.length) return;

    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px"
      }
    );

    revealEls.forEach((el) => observer.observe(el));
  }

  function initCounters() {
    const counters = document.querySelectorAll("[data-counter]");
    if (!counters.length) return;

    function animateCounter(el) {
      const target = Number(el.getAttribute("data-counter"));
      const suffix = el.getAttribute("data-suffix") || "";
      if (!Number.isFinite(target)) return;

      if (prefersReducedMotion()) {
        el.textContent = `${target}${suffix}`;
        return;
      }

      const duration = 900;
      const startTime = performance.now();

      function tick(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(eased * target);
        el.textContent = `${current}${suffix}`;
        if (progress < 1) {
          requestAnimationFrame(tick);
        }
      }

      requestAnimationFrame(tick);
    }

    if (!("IntersectionObserver" in window) || prefersReducedMotion()) {
      counters.forEach(animateCounter);
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );

    counters.forEach((counter) => observer.observe(counter));
  }

  /* --------------------------------------------------------------------------
     5. Additional Projects Toggle
     -------------------------------------------------------------------------- */
  function initMoreProjectsToggle() {
    const toggleBtn = document.getElementById("toggle-more-projects");
    const grid = document.getElementById("more-projects-grid");
    if (!toggleBtn || !grid) return;

    toggleBtn.addEventListener("click", () => {
      const isExpanded = toggleBtn.getAttribute("aria-expanded") === "true";
      const nextExpanded = !isExpanded;
      toggleBtn.setAttribute("aria-expanded", String(nextExpanded));
      grid.hidden = !nextExpanded;
      const label = toggleBtn.querySelector("span");
      if (label) {
        label.textContent = nextExpanded
          ? "Hide Additional Projects"
          : "View More Projects";
      }
    });
  }

  /* --------------------------------------------------------------------------
     6. Back-to-Top & Copy Email Utility
     -------------------------------------------------------------------------- */
  function initUtilities() {
    const yearEl = document.getElementById("current-year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }

    const backToTop = document.getElementById("back-to-top");
    if (backToTop) {
      backToTop.addEventListener("click", (event) => {
        event.preventDefault();
        window.scrollTo({
          top: 0,
          behavior: prefersReducedMotion() ? "auto" : "smooth"
        });
      });
    }

    const copyBtn = document.getElementById("copy-email-btn");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        const value = copyBtn.getAttribute("data-copy") || CONTACT_EMAIL;
        try {
          await navigator.clipboard.writeText(value);
          copyBtn.textContent = "Copied";
          window.setTimeout(() => {
            copyBtn.textContent = "Copy";
          }, 2000);
        } catch (err) {
          copyBtn.textContent = "Email Ready";
          window.setTimeout(() => {
            copyBtn.textContent = "Copy";
          }, 2000);
        }
      });
    }
  }

  /* --------------------------------------------------------------------------
     7. Contact Form Validation & Mailto Draft Builder
     -------------------------------------------------------------------------- */
  function initContactForm() {
    const form = document.getElementById("contact-form");
    const statusBox = document.getElementById("form-status");
    if (!form || !statusBox) return;

    const fields = {
      fullName: {
        input: document.getElementById("full-name"),
        error: document.getElementById("error-full-name"),
        validate: (val) => {
          if (!val) return "Please enter your full name.";
          if (val.length < 2) return "Name must be at least 2 characters.";
          return "";
        }
      },
      email: {
        input: document.getElementById("email-address"),
        error: document.getElementById("error-email-address"),
        validate: (val) => {
          if (!val) return "Please enter your email address.";
          const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailPattern.test(val)) return "Please enter a valid email address.";
          return "";
        }
      },
      subject: {
        input: document.getElementById("subject"),
        error: document.getElementById("error-subject"),
        validate: (val) => {
          if (!val) return "Please enter a subject.";
          if (val.length < 3) return "Subject must be at least 3 characters.";
          return "";
        }
      },
      message: {
        input: document.getElementById("message"),
        error: document.getElementById("error-message"),
        validate: (val) => {
          if (!val) return "Please enter your message.";
          if (val.length < 10) return "Message must be at least 10 characters.";
          return "";
        }
      }
    };

    function setFieldError(fieldObj, message) {
      if (!fieldObj.input || !fieldObj.error) return;
      const wrapper = fieldObj.input.closest(".form-field");
      fieldObj.error.textContent = message;
      fieldObj.input.setAttribute("aria-invalid", message ? "true" : "false");
      if (wrapper) {
        wrapper.classList.toggle("has-error", Boolean(message));
      }
    }

    function validateField(fieldObj) {
      const val = fieldObj.input.value.trim();
      const message = fieldObj.validate(val);
      setFieldError(fieldObj, message);
      return !message;
    }

    Object.values(fields).forEach((fieldObj) => {
      if (!fieldObj.input) return;
      fieldObj.input.addEventListener("input", () => {
        if (fieldObj.error && fieldObj.error.textContent) {
          validateField(fieldObj);
        }
      });
      fieldObj.input.addEventListener("blur", () => {
        if (fieldObj.input.value.trim().length > 0) {
          validateField(fieldObj);
        }
      });
    });

    function showStatus(type, headingText, detailText, extraNodes) {
      statusBox.className = `form-status form-status--${type}`;
      statusBox.replaceChildren();

      const strong = document.createElement("strong");
      strong.textContent = headingText;

      const p = document.createElement("p");
      p.style.marginTop = "0.35rem";
      p.textContent = detailText;

      statusBox.appendChild(strong);
      statusBox.appendChild(p);

      if (extraNodes) {
        statusBox.appendChild(extraNodes);
      }

      statusBox.hidden = false;
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      let firstInvalid = null;
      let allValid = true;

      Object.values(fields).forEach((fieldObj) => {
        const valid = validateField(fieldObj);
        if (!valid) {
          allValid = false;
          if (!firstInvalid) firstInvalid = fieldObj.input;
        }
      });

      if (!allValid) {
        showStatus(
          "error",
          "Please review the highlighted fields.",
          "All fields are required before preparing your email message."
        );
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const nameVal = fields.fullName.input.value.trim();
      const emailVal = fields.email.input.value.trim();
      const subjectVal = fields.subject.input.value.trim();
      const messageVal = fields.message.input.value.trim();

      const formattedBody = [
        `Name: ${nameVal}`,
        `Email: ${emailVal}`,
        "",
        messageVal
      ].join("\n");

      const mailtoUrl =
        `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subjectVal)}` +
        `&body=${encodeURIComponent(formattedBody)}`;

      const actionsWrap = document.createElement("div");
      actionsWrap.className = "form-status-actions";

      const mailLink = document.createElement("a");
      mailLink.href = mailtoUrl;
      mailLink.className = "btn btn-primary btn-sm";
      mailLink.textContent = "Open in Email App";

      const copyDetailsBtn = document.createElement("button");
      copyDetailsBtn.type = "button";
      copyDetailsBtn.className = "btn btn-secondary btn-sm";
      copyDetailsBtn.textContent = "Copy Message Details";
      copyDetailsBtn.addEventListener("click", async () => {
        const copyPayload = `To: ${CONTACT_EMAIL}\nSubject: ${subjectVal}\n\n${formattedBody}`;
        try {
          await navigator.clipboard.writeText(copyPayload);
          copyDetailsBtn.textContent = "Copied!";
        } catch (err) {
          copyDetailsBtn.textContent = "Copy Manually";
        }
      });

      actionsWrap.appendChild(mailLink);
      actionsWrap.appendChild(copyDetailsBtn);

      showStatus(
        "success",
        "Your message is validated and ready to send.",
        `Because this portfolio has no backend mail server, click "Open in Email App" to send directly to ${CONTACT_EMAIL}, or copy the formatted message below.`,
        actionsWrap
      );
    });
  }

  /* --------------------------------------------------------------------------
     Initialize Modules on DOM Ready
     -------------------------------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", () => {
    initThemeToggle();
    initNavigation();
    initActiveNavObserver();
    initScrollReveal();
    initCounters();
    initMoreProjectsToggle();
    initUtilities();
    initContactForm();
  });
})();
