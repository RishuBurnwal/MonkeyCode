/* ============================================================
   MonkeyCode Live Demo — interaction layer
   Vanilla JS, no dependencies, no network calls.
   ============================================================ */

(function () {
  "use strict";

  var THEME_KEY = "mc-demo-theme";

  var IDEAS = [
    {
      tag: "Developer tools",
      text: "Docs that answer back — a documentation site where every code block runs in the browser, so examples stay green instead of rotting in a README."
    },
    {
      tag: "Automation",
      text: "Release radar — a dashboard that watches your repositories and turns merged pull requests into a plain-language changelog draft every Friday."
    },
    {
      tag: "Observability",
      text: "Latency lens — a tiny dev-only overlay that shows how long every fetch on the page took, sorted by the worst offender."
    },
    {
      tag: "Team ops",
      text: "Onboarding in a box — a generated first-week checklist for new engineers, assembled from the repo's own README, ADRs, and CI config."
    },
    {
      tag: "Open source",
      text: "Patch garden — a weekly digest that matches beginner-friendly issues to the skills you actually want to practise."
    },
    {
      tag: "Content",
      text: "Copy coach — an editor that flags jargon, passive voice, and hedging in release notes before they ship."
    },
    {
      tag: "Reliability",
      text: "Shadow deploy — a pre-deploy rehearsal that replays yesterday's real traffic against the new build in a sandbox first."
    },
    {
      tag: "Planning",
      text: "Ticket weather — a forecast for your sprint that predicts which tickets will slip, based on comment cadence and review load."
    },
    {
      tag: "Product",
      text: "Local-first notes — a note app that syncs peer-to-peer first and treats the server as a backup, not the source of truth."
    },
    {
      tag: "Quality",
      text: "Accessibility diff — a pull-request check that reports exactly which accessibility rules improved or regressed between two commits."
    }
  ];

  var root = document.documentElement;
  var themeToggle = document.getElementById("theme-toggle");
  var themeLabel = document.getElementById("theme-toggle-label");
  var generateBtn = document.getElementById("generate-btn");
  var ideaCard = document.getElementById("idea-card");
  var ideaText = document.getElementById("idea-text");
  var ideaTag = document.getElementById("idea-tag");
  var ideaCount = document.getElementById("idea-count");
  var ideaTotal = document.getElementById("idea-total");
  var yearEl = document.getElementById("year");

  // Exposed for automated verification / debugging only.
  var demoState = {
    ideas: [],
    themeChanges: [],
    themeKey: THEME_KEY
  };
  window.__mcDemo = demoState;

  /* ---------------- theme ---------------- */

  function readStoredTheme() {
    try {
      return window.localStorage.getItem(THEME_KEY);
    } catch (err) {
      return null;
    }
  }

  function storeTheme(theme) {
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch (err) {
      /* Storage can be blocked; the toggle still works for this page view. */
    }
  }

  function preferredTheme() {
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    return "light";
  }

  function applyTheme(theme, persist) {
    var next = theme === "dark" ? "dark" : "light";
    root.setAttribute("data-theme", next);
    root.style.colorScheme = next;

    if (themeToggle) {
      themeToggle.setAttribute("aria-pressed", next === "dark" ? "true" : "false");
      themeToggle.setAttribute(
        "aria-label",
        next === "dark" ? "Switch to light theme" : "Switch to dark theme"
      );
    }

    if (themeLabel) {
      themeLabel.textContent = next === "dark" ? "Dark" : "Light";
    }

    demoState.themeChanges.push(next);
    if (persist) {
      storeTheme(next);
    }
    return next;
  }

  var stored = readStoredTheme();
  var initialTheme = stored === "dark" || stored === "light" ? stored : preferredTheme();
  applyTheme(initialTheme, false);

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var current = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
      applyTheme(current === "dark" ? "light" : "dark", true);
    });
  }

  /* ---------------- idea generator ---------------- */

  var lastIndex = -1;
  var drawCount = 0;

  function pickIdeaIndex() {
    if (IDEAS.length < 2) {
      return 0;
    }
    var index = lastIndex;
    while (index === lastIndex) {
      index = Math.floor(Math.random() * IDEAS.length);
    }
    return index;
  }

  function renderIdea() {
    var index = pickIdeaIndex();
    var idea = IDEAS[index];
    lastIndex = index;
    drawCount += 1;

    if (ideaTag) {
      ideaTag.textContent = idea.tag;
    }
    if (ideaText) {
      ideaText.textContent = idea.text;
    }
    if (ideaCount) {
      ideaCount.textContent =
        "Idea drawn " + drawCount + (drawCount === 1 ? " time" : " times") +
        " — " + IDEAS.length + " in the deck.";
    }
    if (ideaCard) {
      ideaCard.classList.remove("is-fresh");
      void ideaCard.offsetWidth; /* restart the entrance animation */
      ideaCard.classList.add("is-fresh");
    }

    demoState.ideas.push({ tag: idea.tag, text: idea.text });
    return idea;
  }

  if (generateBtn) {
    generateBtn.addEventListener("click", renderIdea);
  }

  if (ideaTotal) {
    ideaTotal.textContent = String(IDEAS.length);
  }

  /* ---------------- footer year ---------------- */

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
})();
