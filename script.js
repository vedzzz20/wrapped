(() => {
  "use strict";
  const slides = [...document.querySelectorAll(".slide")];
  const progress = document.getElementById("progress");
  const counter = document.getElementById("slideCounter");
  const prev = document.getElementById("prevButton");
  const next = document.getElementById("nextButton");
  const replay = document.getElementById("replayButton");
  const confettiLayer = document.getElementById("confettiLayer");
  const story = document.getElementById("story");
  const soundToggle = document.getElementById("soundToggle");
  const shareButton = document.getElementById("shareButton");
  let current = 0;
  let soundOn = false;
  let audioContext = null;
  let startX = 0;
  let startY = 0;

  slides.forEach(() => {
    const segment = document.createElement("div");
    segment.className = "progress-segment";
    segment.innerHTML = "<span></span>";
    progress.appendChild(segment);
  });
  const segments = [...progress.children];

  function numberFormat(value) {
    return Math.round(value).toLocaleString("en-IN");
  }

  function animateCounters(slide) {
    slide.querySelectorAll(".count-up").forEach(element => {
      const target = Number(element.dataset.count || 0);
      const duration = 1150;
      const start = performance.now();
      element.textContent = "0";
      function frame(now) {
        const progressValue = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progressValue, 4);
        element.textContent = numberFormat(target * eased);
        if (progressValue < 1) requestAnimationFrame(frame);
        else element.textContent = numberFormat(target);
      }
      requestAnimationFrame(frame);
    });
  }

  function updateUI() {
    segments.forEach((segment, index) => {
      segment.querySelector("span").style.width = index <= current ? "100%" : "0%";
    });
    counter.textContent = `${String(current + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
    prev.disabled = current === 0;
    next.disabled = current === slides.length - 1;
  }

  function showSlide(index, direction = 1) {
    const target = Math.max(0, Math.min(index, slides.length - 1));
    if (target === current && slides[current].classList.contains("active")) return;
    slides.forEach((slide, i) => {
      slide.classList.remove("active", "exit-left");
      if (i === current && direction > 0) slide.classList.add("exit-left");
    });
    current = target;
    slides[current].scrollTop = 0;
    slides[current].classList.add("active");
    updateUI();
    animateCounters(slides[current]);
    if (current === slides.length - 1) window.setTimeout(makeConfetti, 160);
    playTick();
  }

  function nextSlide() { if (current < slides.length - 1) showSlide(current + 1, 1); }
  function previousSlide() { if (current > 0) showSlide(current - 1, -1); }

  function playTick() {
    if (!soundOn) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioContext) audioContext = new AudioContextClass();
      if (audioContext.state === "suspended") audioContext.resume();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = 620;
      gain.gain.setValueAtTime(0.035, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.07);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.075);
    } catch (error) {
      console.warn("Sound effects are unavailable in this browser.", error);
    }
  }

  function makeConfetti() {
    confettiLayer.innerHTML = "";
    const colors = ["#ff8eae", "#ffe28a", "#91e1e9", "#b9a6ff", "#b9e8c5", "#ffb77f", "#fff9ed"];
    for (let i = 0; i < 90; i++) {
      const piece = document.createElement("span");
      piece.className = "confetti";
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      piece.style.animationDelay = `${Math.random() * 1.1}s`;
      piece.style.animationDuration = `${2 + Math.random() * 1.5}s`;
      piece.style.setProperty("--drift", `${Math.random() * 240 - 120}px`);
      if (Math.random() > 0.5) { piece.style.width = "5px"; piece.style.height = "10px"; piece.style.borderRadius = "50%"; }
      confettiLayer.appendChild(piece);
    }
    window.setTimeout(() => { confettiLayer.innerHTML = ""; }, 5000);
  }

  next.addEventListener("click", nextSlide);
  prev.addEventListener("click", previousSlide);
  document.querySelectorAll("[data-next]").forEach(button => button.addEventListener("click", nextSlide));
  replay.addEventListener("click", () => { confettiLayer.innerHTML = ""; showSlide(0, -1); });

  soundToggle.addEventListener("click", () => {
    soundOn = !soundOn;
    soundToggle.classList.toggle("off", !soundOn);
    soundToggle.textContent = soundOn ? "♫" : "♪";
    soundToggle.setAttribute("aria-label", soundOn ? "Turn sound effects off" : "Turn sound effects on");
    if (soundOn) playTick();
  });

  document.addEventListener("keydown", event => {
    if (event.key === "ArrowRight" || event.key === " ") { event.preventDefault(); nextSlide(); }
    if (event.key === "ArrowLeft") { event.preventDefault(); previousSlide(); }
    if (event.key === "Home") showSlide(0, -1);
    if (event.key === "End") showSlide(slides.length - 1, 1);
  });

  story.addEventListener("touchstart", event => {
    const touch = event.changedTouches[0];
    startX = touch.screenX;
    startY = touch.screenY;
  }, { passive: true });
  story.addEventListener("touchend", event => {
    const touch = event.changedTouches[0];
    const dx = touch.screenX - startX;
    const dy = touch.screenY - startY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) dx < 0 ? nextSlide() : previousSlide();
  }, { passive: true });

  shareButton.addEventListener("click", async () => {
    const heading = slides[current].querySelector("h1, h2");
    const title = heading ? heading.innerText.replace(/\n/g, " ") : "Our Little Universe";
    const text = `OUR LITTLE UNIVERSE — ${current + 1}/${slides.length}\n\n${title}\n\nVedant & Anjali · October 2025 – 25 September 2026\nThe chat ended. The memories didn't...`;
    try {
      if (navigator.share) await navigator.share({ title: "Our Little Universe — Wrapped", text });
      else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        shareButton.textContent = "✓";
        window.setTimeout(() => { shareButton.textContent = "↗"; }, 1400);
      } else window.prompt("Copy this slide text:", text);
    } catch (error) {
      if (error.name !== "AbortError") console.warn("Sharing was unavailable.", error);
    }
  });

  updateUI();
  animateCounters(slides[0]);
})();
