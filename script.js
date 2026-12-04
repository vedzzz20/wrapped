
(() => {
  "use strict";

  const slides = [...document.querySelectorAll(".slide")];
  const progressTrack = document.getElementById("progressTrack");
  const counter = document.getElementById("slideCounter");
  const previousButton = document.getElementById("prevButton");
  const nextButton = document.getElementById("nextButton");
  const replayButton = document.getElementById("replayButton");
  const confettiLayer = document.getElementById("confettiLayer");
  const soundToggle = document.getElementById("soundToggle");
  const story = document.getElementById("story");

  let currentSlide = 0;
  let soundEnabled = false;
  let audioContext = null;
  let touchStartX = 0;
  let touchStartY = 0;
  let animationTimers = [];

  // Create the progress indicators.
  slides.forEach((_, index) => {
    const segment = document.createElement("div");
    segment.className = "progress-segment";

    const fill = document.createElement("span");
    segment.appendChild(fill);
    progressTrack.appendChild(segment);
  });

  const progressSegments = [...progressTrack.children];

  // Add a share button without needing another HTML edit.
  const topbar = document.querySelector(".app-topbar");
  const shareButton = document.createElement("button");
  shareButton.className = "sound-toggle share-toggle";
  shareButton.id = "shareButton";
  shareButton.textContent = "↗";
  shareButton.setAttribute("aria-label", "Share this slide");
  shareButton.style.marginLeft = "auto";
  shareButton.style.marginRight = "9px";
  topbar.insertBefore(shareButton, soundToggle);

  function clearAnimationTimers() {
    animationTimers.forEach(clearTimeout);
    animationTimers = [];
  }

  function formatNumber(number) {
    return Math.round(number).toLocaleString("en-IN");
  }

  function animateCounters(slide) {
    const counters = slide.querySelectorAll(".count-up");

    counters.forEach(element => {
      const target = Number(element.dataset.count || 0);
      const duration = 1250;
      const start = performance.now();

      element.textContent = "0";

      function update(now) {
        const elapsed = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - elapsed, 4);
        const value = target * eased;

        element.textContent = formatNumber(value);

        if (elapsed < 1) {
          requestAnimationFrame(update);
        } else {
          element.textContent = formatNumber(target);
        }
      }

      requestAnimationFrame(update);
    });
  }

  function updateProgress() {
    progressSegments.forEach((segment, index) => {
      const fill = segment.querySelector("span");
      fill.style.width = index <= currentSlide ? "100%" : "0%";
    });

    counter.textContent =
      String(currentSlide + 1).padStart(2, "0") +
      " / " +
      String(slides.length).padStart(2, "0");

    previousButton.disabled = currentSlide === 0;
    nextButton.disabled = currentSlide === slides.length - 1;
  }

  function showSlide(index, direction = 1) {
    const nextIndex = Math.max(0, Math.min(index, slides.length - 1));

    if (nextIndex === currentSlide && slides[currentSlide].classList.contains("active")) {
      return;
    }

    clearAnimationTimers();

    slides.forEach((slide, i) => {
      slide.classList.remove("active", "exit-left");

      if (i === currentSlide && direction > 0) {
        slide.classList.add("exit-left");
      }
    });

    currentSlide = nextIndex;

    const activeSlide = slides[currentSlide];
    activeSlide.classList.add("active");

    updateProgress();
    animateCounters(activeSlide);

    if (currentSlide === slides.length - 1) {
      setTimeout(createConfetti, 180);
    }

    playTick();
  }

  function nextSlide() {
    if (currentSlide < slides.length - 1) {
      showSlide(currentSlide + 1, 1);
    }
  }

  function previousSlide() {
    if (currentSlide > 0) {
      showSlide(currentSlide - 1, -1);
    }
  }

  // Small optional sound effect.
  function playTick() {
    if (!soundEnabled) return;

    try {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioContextClass) return;

      if (!audioContext) {
        audioContext = new AudioContextClass();
      }

      if (audioContext.state === "suspended") {
        audioContext.resume();
      }

      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();

      oscillator.type = "sine";
      oscillator.frequency.value = 650;

      gain.gain.setValueAtTime(0.045, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + 0.075
      );

      oscillator.connect(gain);
      gain.connect(audioContext.destination);

      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.08);
    } catch (error) {
      console.warn("Sound effect unavailable:", error);
    }
  }

  soundToggle.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundToggle.classList.toggle("off", !soundEnabled);
    soundToggle.textContent = soundEnabled ? "♫" : "♪";
    soundToggle.setAttribute(
      "aria-label",
      soundEnabled ? "Turn sound effects off" : "Turn sound effects on"
    );

    if (soundEnabled) playTick();
  });

  // Confetti celebration.
  function createConfetti() {
    if (!confettiLayer) return;

    confettiLayer.innerHTML = "";

    const colors = [
      "#ff7eaa",
      "#ffe28a",
      "#8de2ed",
      "#b6a0ff",
      "#b5e8c2",
      "#ffb77f",
      "#fff9ed"
    ];

    for (let i = 0; i < 85; i++) {
      const piece = document.createElement("span");
      piece.className = "confetti";

      piece.style.left = Math.random() * 100 + "%";
      piece.style.background = colors[
        Math.floor(Math.random() * colors.length)
      ];
      piece.style.animationDelay = Math.random() * 1.2 + "s";
      piece.style.animationDuration = 2 + Math.random() * 1.8 + "s";
      piece.style.setProperty(
        "--drift",
        (Math.random() * 240 - 120) + "px"
      );

      if (Math.random() > 0.5) {
        piece.style.width = "5px";
        piece.style.height = "10px";
        piece.style.borderRadius = "50%";
      }

      confettiLayer.appendChild(piece);
    }

    setTimeout(() => {
      confettiLayer.innerHTML = "";
    }, 5000);
  }

  // Navigation buttons.
  nextButton.addEventListener("click", nextSlide);
  previousButton.addEventListener("click", previousSlide);

  document.querySelectorAll("[data-next]").forEach(button => {
    button.addEventListener("click", nextSlide);
  });

  // Keyboard navigation.
  document.addEventListener("keydown", event => {
    if (event.key === "ArrowRight" || event.key === " ") {
      event.preventDefault();
      nextSlide();
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      previousSlide();
    }

    if (event.key === "Home") {
      showSlide(0, -1);
    }

    if (event.key === "End") {
      showSlide(slides.length - 1, 1);
    }
  });

  // Touch / swipe navigation.
  story.addEventListener("touchstart", event => {
    const touch = event.changedTouches[0];
    touchStartX = touch.screenX;
    touchStartY = touch.screenY;
  }, { passive: true });

  story.addEventListener("touchend", event => {
    const touch = event.changedTouches[0];
    const deltaX = touch.screenX - touchStartX;
    const deltaY = touch.screenY - touchStartY;

    if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < 0) nextSlide();
      else previousSlide();
    }
  }, { passive: true });

  // Share the current slide as text.
  function getSlideShareText() {
    const slide = slides[currentSlide];
    const heading = slide.querySelector("h1, h2");
    const title = heading ? heading.innerText.replace(/\n/g, " ") : "Our Little Universe";

    const number = String(currentSlide + 1).padStart(2, "0");
    return (
      "OUR LITTLE UNIVERSE — " + number + "/" + slides.length + "\n\n" +
      title + "\n\n" +
      "Vedant & Anjali · October 2025 – 25 September 2026\n" +
      "The chat ended. The memories didn't..."
    );
  }

  shareButton.addEventListener("click", async () => {
    const text = getSlideShareText();

    try {
      if (navigator.share) {
        await navigator.share({
          title: "Our Little Universe — Wrapped",
          text
        });
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        shareButton.textContent = "✓";
        setTimeout(() => shareButton.textContent = "↗", 1600);
      } else {
        window.prompt("Copy this slide text:", text);
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.warn("Sharing unavailable:", error);
      }
    }
  });

  // Replay from the beginning.
  replayButton.addEventListener("click", () => {
    confettiLayer.innerHTML = "";
    showSlide(0, -1);
  });

  // Start on the cover.
  slides.forEach(slide => slide.classList.remove("active"));
  slides[0].classList.add("active");
  updateProgress();
})();
