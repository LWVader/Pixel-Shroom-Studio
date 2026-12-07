(function initHolidayCards() {
  const displays = document.querySelectorAll(".holiday-card-display");
  // Only an actual preview canvas owns a flight controller.
  function createSantaFlight(scene) {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const overlay = document.createElement("div");
    overlay.className = "santa-flight-overlay";
    overlay.setAttribute("aria-hidden", "true");
    overlay.hidden = true;
    const team = document.createElement("div");
    team.className = "santa-flight-team";
    const art = document.createElement("img");
    art.alt = "";
    art.draggable = false;
    team.append(art);
    overlay.append(team);
    scene.append(overlay);
    let animation = null,
      shake = null,
      active = null,
      completion = null,
      serial = 0,
      direction = 1,
      loaded = false,
      resizeTimer;
    const viewport = () => {
      const rect = scene.getBoundingClientRect();
      return { w: rect.width, h: rect.height, left: rect.left, top: rect.top };
    };
    const width = () => team.offsetWidth;
    const pose = (x, y, angle = 0, sx = 1, sy = 1) =>
      "translate3d(" +
      Math.round(x) +
      "px," +
      Math.round(y) +
      "px,0) rotate(" +
      angle +
      "deg) scale(" +
      sx +
      "," +
      sy +
      ")";
    const frame = (x, y, angle = 0, sx = 1, sy = 1, opacity = 1, offset) => ({
      transform: pose(x, y, angle, sx, sy),
      opacity,
      ...(offset === undefined ? {} : { offset }),
    });
    function stop() {
      serial++;
      if (animation) {
        animation.cancel();
        animation = null;
      }
      if (shake) {
        shake.cancel();
        shake = null;
      }
      overlay
        .querySelectorAll(".santa-flight-spark,.santa-impact-flash")
        .forEach((effect) => effect.remove());
    }
    function play(frames, duration, easing, done) {
      if (animation) animation.cancel();
      const id = serial;
      animation = team.animate(frames, { duration, easing, fill: "both" });
      animation.onfinish = () => {
        if (id === serial && done) done();
      };
    }
    function fly() {
      if (!loaded || reduced.matches || active) return;
      const { w, h } = viewport(),
        s = width(),
        height = s / 3;
      const left = direction === 1 ? -s - 30 : w + 30,
        right = direction === 1 ? w + 30 : -s - 30;
      art.style.setProperty("--santa-direction", direction);
      const top = Math.max(12, h * 0.13),
        low = Math.max(top + 16, Math.min(h * 0.61, h - height - 18));
      const mid = left + (right - left) * 0.5;
      play(
        [
          frame(left, top, 0, 1, 1, 1, 0),
          frame(left + (right - left) * 0.12, top - 4, -direction * 6, 1, 1, 1, 0.12),
          frame(mid, low, direction * 9, 1, 1, 1, 0.5),
          frame(left + (right - left) * 0.82, top + 13, -direction * 8, 1, 1, 1, 0.82),
          frame(right, top + 5, 0, 1, 1, 1, 1),
        ],
        8200,
        "linear",
        () => {
          direction *= -1;
          fly();
        },
      );
    }
    function burst(x, y, size) {
      const flash = document.createElement("span");
      flash.className = "santa-impact-flash";
      flash.style.left = x + "px";
      flash.style.top = y + "px";
      flash.style.setProperty("--impact-size", size + "px");
      overlay.append(flash);
      flash.addEventListener("animationend", () => flash.remove(), { once: true });
      for (let i = 0; i < 9; i++) {
        const spark = document.createElement("span");
        spark.className = "santa-flight-spark";
        spark.textContent = i % 3 === 0 ? "✧" : "✦";
        const theta = (i * Math.PI * 2) / 9,
          r = 40 + (i % 3) * 20;
        spark.style.left = x + "px";
        spark.style.top = y + "px";
        spark.style.setProperty("--spark-x", Math.cos(theta) * r + "px");
        spark.style.setProperty("--spark-y", Math.sin(theta) * r + "px");
        overlay.append(spark);
        spark.addEventListener("animationend", () => spark.remove(), { once: true });
      }
    }
    function crash(stage, target, onImpact, onComplete) {
      active = stage;
      completion = onComplete;
      if (!loaded || reduced.matches) {
        finish();
        return;
      }
      const current = team.getBoundingClientRect(),
        { w, h, left, top } = viewport(),
        s = width(),
        height = s / 3;
      stop();
      overlay.hidden = false;
      overlay.classList.toggle("is-crashing", true);
      // The destination is the measured OUTSIDE of the partially opened cover,
      // not either inside page. Work exclusively in canvas-local coordinates.
      const targetLeft = target.left - left,
        center = targetLeft + target.width / 2;
      const currentCenter = current.left - left + current.width / 2;
      const visible = current.width && current.right > left && current.left < left + w;
      if (visible) direction = currentCenter < center ? 1 : -1;
      const touchX = Math.max(
        25,
        Math.min(w - 25, targetLeft + target.width * (direction === 1 ? 0.16 : 0.84)),
      );
      const touchY = Math.max(
        height * 0.76 + 8,
        Math.min(h - height * 0.76 - 30, target.top - top + target.height * 0.43),
      );
      art.style.setProperty("--santa-direction", direction);
      const anchorX = (scale) => touchX - s / 2 - direction * ((s * scale) / 2 - 5);
      const impactY = touchY - height / 2;
      const impact = (scale, stretch, y = impactY, opacity = 1, offset) =>
        frame(anchorX(scale), y, 0, scale, stretch, opacity, offset);
      const currentX = current.left - left;
      const approaching = visible && (direction === 1 ? currentX + s < touchX : currentX > touchX);
      const startX = approaching ? currentX : direction === 1 ? -s : w;
      const startY = approaching
        ? Math.max(-height, Math.min(h, current.top - top))
        : Math.max(0, impactY - 110);
      const approachX = anchorX(1) - direction * Math.min(155, s * 0.34);
      play(
        [
          frame(startX, startY, 0, 1, 1, 1, 0),
          frame(approachX, Math.max(0, impactY - 14), -direction * 3, 1, 1, 1, 0.6),
          impact(1, 1, impactY, 1, 1),
        ],
        740,
        "cubic-bezier(.35,.02,.78,.85)",
        () => {
          onImpact();
          burst(touchX, touchY, Math.min(190, height * 1.6));
          shake = stage.animate(
            [
              { transform: "translateX(0)" },
              { transform: "translateX(" + direction * 6 + "px)" },
              { transform: "translateX(" + -direction * 3 + "px)" },
              { transform: "translateX(0)" },
            ],
            { duration: 210, easing: "ease-out" },
          );
          // A sudden, hard stop: squash against the cover and stay stuck there.
          // Unlike a springy recoil, the nose stays on the wall through the hold.
          play(
            [
              impact(1, 1, impactY, 1, 0),
              impact(0.22, 1.48, impactY, 1, 0.065),
              impact(0.3, 1.4, impactY, 1, 0.16),
              impact(0.3, 1.4, impactY, 1, 1),
            ],
            1150,
            "linear",
            () => {
              // The compressed team peels down the same vertical line, initially
              // barely moving, then speeding up under gravity before the floor.
              const floor = Math.max(impactY, h - (height * (1 + 1.14)) / 2 - 12);
              play(
                [
                  impact(0.3, 1.4, impactY, 1, 0),
                  impact(0.31, 1.38, Math.min(floor, impactY + 8), 1, 0.18),
                  impact(0.33, 1.34, impactY + (floor - impactY) * 0.23, 1, 0.48),
                  impact(0.35, 1.28, impactY + (floor - impactY) * 0.7, 1, 0.79),
                  impact(0.38, 1.14, floor, 1, 1),
                ],
                3100,
                "linear",
                () => {
                  // Settle visibly at the bottom before fading away.
                  const groundedY = h - (height * (1 + 0.83)) / 2 - 8;
                  const groundedX = Math.max(
                    8 - (s * (1 - 0.57)) / 2,
                    Math.min(w - (s * (1 + 0.57)) / 2 - 8, anchorX(0.57)),
                  );
                  play(
                    [
                      impact(0.38, 1.14, floor, 1, 0),
                      frame(groundedX, groundedY, 0, 0.57, 0.83, 1, 0.13),
                      frame(groundedX, groundedY, 0, 0.57, 0.83, 1, 0.55),
                      frame(groundedX, groundedY + 6, 0, 0.57, 0.83, 0, 1),
                    ],
                    1400,
                    "linear",
                    finish,
                  );
                },
              );
            },
          );
        },
      );
    }
    // Opening is resumed only after the team has completed the slide and landing.
    // A preference change / resize can safely finish it rather than leave it stuck.
    function finish() {
      stop();
      overlay.hidden = true;
      overlay.classList.toggle("is-crashing", false);
      const done = completion;
      completion = null;
      done?.();
    }
    function reset() {
      stop();
      active = null;
      completion = null;
      overlay.classList.toggle("is-crashing", false);
      overlay.hidden = reduced.matches || !loaded;
      fly();
    }
    art.addEventListener("load", () => {
      loaded = true;
      if (!active) reset();
    });
    art.addEventListener("error", () => {
      loaded = false;
      if (completion) finish();
      overlay.hidden = true;
    });
    const preferenceChanged = () => {
      if (completion) finish();
      else if (active) {
        stop();
        overlay.hidden = true;
      } else reset();
    };
    if (reduced.addEventListener) reduced.addEventListener("change", preferenceChanged);
    let previousSize = viewport();
    const resize = () => {
      const next = viewport();
      if (next.w === previousSize.w && next.h === previousSize.h) return;
      previousSize = next;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (completion) finish();
        else if (active) {
          stop();
          overlay.hidden = true;
        } else reset();
      }, 180);
    };
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(scene);
    else window.addEventListener("resize", resize);
    art.src = "/assets/holiday-cards/santa-sleigh.webp?v=2";
    return {
      begin: crash,
      canAnimate: () => loaded && !reduced.matches,
      reset,
      pause(stage) {
        stop();
        active = stage;
        completion = null;
        overlay.hidden = true;
      },
    };
  }
  function createNewYearFlight(scene, left) {
    const panel = left.querySelector?.(".new-year-interior");
    const overlay = scene?.querySelector?.(".new-year-flight");
    if (!panel || !overlay || typeof window.matchMedia !== "function") return null;
    const rig = overlay.querySelector(".new-year-rig");
    const chain = overlay.querySelector(".new-year-chain");
    const ball = rig.querySelector(".new-year-ball");
    const canvas = panel.querySelector(".new-year-fireworks");
    const paint = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const colors = ["#ffd16d", "#6ceaff", "#ff81ce", "#debdff", "#b6ffa9", "#ff8564"];
    const launchSites = [
      [0.23, 0.3],
      [0.75, 0.3],
      [0.49, 0.16],
      [0.31, 0.43],
      [0.69, 0.48],
      [0.83, 0.21],
    ];
    let launchTimer, animation, frame, previousTime, time, nextShell, index, shells;

    function stopSwing() {
      overlay.hidden = true;
      animation?.cancel();
      animation = null;
    }

    function reset() {
      clearTimeout(launchTimer);
      stopSwing();
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      if (paint) paint.clearRect(0, 0, canvas.width, canvas.height);
      panel.classList.remove("is-awaiting-impact", "has-impacted");
    }
    reduced.addEventListener?.("change", () => {
      if (reduced.matches) reset();
    });

    function launchShell(slot, start, grand = false) {
      const [x, y] = launchSites[slot];
      const count = grand ? 104 : 72;
      const willow = slot === 0 || slot === 3;
      shells.push({
        start,
        x,
        y,
        willow,
        grand,
        color: colors[slot],
        sparks: Array.from({ length: count }, (_, i) => {
          const angle = (i * Math.PI * 2) / count + (Math.random() - 0.5) * 0.13;
          const speed = (0.13 + Math.random() * 0.22) * (grand ? 1.23 : 1);
          return {
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0.75 + Math.random() * (willow ? 1.0 : 0.66),
            twinkle: Math.random() * Math.PI * 2,
          };
        }),
      });
    }
    function drawFireworks(now) {
      const width = canvas.clientWidth,
        height = canvas.clientHeight;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      if (
        canvas.width !== Math.round(width * ratio) ||
        canvas.height !== Math.round(height * ratio)
      ) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      time += Math.min(40, now - (previousTime ?? now)) / 1000;
      previousTime = now;
      if (time >= nextShell) {
        const slot = index++ % colors.length;
        launchShell(slot, time, slot === 2);
        if (slot === 0 || slot === 4) launchShell((slot + 3) % colors.length, time + 0.11);
        nextShell = time + (slot % 2 ? 0.57 : 0.47);
      }
      paint.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint.clearRect(0, 0, width, height);
      paint.globalCompositeOperation = "lighter";
      paint.lineCap = "round";
      shells = shells.filter((shell) => time - shell.start < 2.56);
      for (const shell of shells) {
        const age = time - shell.start,
          x = shell.x * width,
          y = shell.y * height;
        if (age < 0) continue;
        paint.strokeStyle = shell.color;
        paint.fillStyle = shell.color;
        if (age < 0.78) {
          const tail = Math.max(0, (age - 0.13) / 0.78),
            head = age / 0.78;
          const fromX = x + (1 - tail) * width * 0.12,
            fromY = height - (height - y) * tail;
          const toX = x + (1 - head) * width * 0.12,
            toY = height - (height - y) * head;
          paint.globalAlpha = 0.49;
          paint.lineWidth = 3.4;
          paint.beginPath();
          paint.moveTo(fromX, fromY);
          paint.lineTo(toX, toY);
          paint.stroke();
          paint.globalAlpha = 0.88;
          paint.lineWidth = 1.1;
          paint.beginPath();
          paint.moveTo(fromX, fromY);
          paint.lineTo(toX, toY);
          paint.stroke();
          paint.fillRect(toX - 1, toY - 1, 2.3, 2.3);
          continue;
        }
        const burst = age - 0.78;
        if (burst < 0.18) {
          paint.globalAlpha = (0.18 - burst) * 3;
          paint.beginPath();
          paint.arc(x, y, width * (0.012 + burst * 0.085), 0, Math.PI * 2);
          paint.fill();
        }
        const distance = (t) => 1 - Math.exp(-(shell.willow ? 2.3 : 3.45) * t);
        const gravity = width * (shell.willow ? 0.19 : 0.105);
        for (const spark of shell.sparks) {
          if (burst > spark.life) continue;
          const behind = Math.max(0, burst - (shell.willow ? 0.24 : 0.13));
          const endX = x + spark.vx * width * distance(burst),
            endY = y + spark.vy * width * distance(burst) + gravity * burst ** 2;
          paint.globalAlpha =
            (1 - burst / spark.life) ** 1.28 * (0.77 + 0.23 * Math.sin(burst * 37 + spark.twinkle));
          paint.lineWidth = burst < 0.35 ? (shell.grand ? 1.85 : 1.35) : 0.95;
          paint.beginPath();
          paint.moveTo(
            x + spark.vx * width * distance(behind),
            y + spark.vy * width * distance(behind) + gravity * behind ** 2,
          );
          paint.lineTo(endX, endY);
          paint.stroke();
          paint.fillRect(endX, endY, 1.15, 1.15);
        }
      }
      paint.globalAlpha = 1;
      frame = requestAnimationFrame(drawFireworks);
    }

    function swing() {
      const target = panel.getBoundingClientRect(),
        sceneBox = scene.getBoundingClientRect();
      const width = target.width;
      if (width < 10 || !ball.complete || !ball.naturalWidth) {
        panel.classList.remove("is-awaiting-impact");
        return;
      }
      const size = width * 0.43;
      const anchorX = target.left - sceneBox.left + width * 0.5;
      const anchorY = -Math.max(48, size * 0.78);
      // The ball center reaches the center of the page at the bottom of the arc.
      const length = target.top - sceneBox.top + target.height * 0.5 - anchorY;
      const horizontalRoom = Math.max(0, anchorX - size * 0.18);
      const amplitude = Math.max(
        0.1,
        Math.asin(Math.min(Math.sin(Math.PI / 3), horizontalRoom / length)),
      );
      // Integrate angular acceleration from gravity. Normalize the resulting time
      // to the shot duration, retaining the natural gain in speed on the descent.
      const step = 1 / 240;
      const samples = [];
      let angle = -amplitude,
        speed = 0,
        time = 0;
      while (angle < 0) {
        if (samples.length === 0 || time - samples.at(-1).time >= 1 / 80)
          samples.push({ time, angle });
        speed -= Math.sin(angle) * step;
        const next = angle + speed * step;
        time += next >= 0 ? -angle / speed : step;
        angle = next;
      }
      samples.push({ time, angle: 0 });
      const keyframes = samples.map((sample) => ({
        transform: `translate(${anchorX}px,${anchorY}px) rotate(${sample.angle}rad)`,
        offset: sample.time / time,
      }));
      rig.style.setProperty("--chain-length", length + "px");
      overlay.style.setProperty("--ball-size", size + "px");
      const linkStep = Math.max(4, size * 0.09);
      chain.style.setProperty("--link-step", linkStep + "px");
      chain.replaceChildren(
        ...Array.from({ length: Math.ceil((length - size * 0.46) / linkStep) + 1 }, (_, i) => {
          const link = document.createElement("i");
          link.style.setProperty("--link", i);
          return link;
        }),
      );
      overlay.hidden = false;
      animation = rig.animate(keyframes, { duration: 2450, fill: "both" });
      animation.onfinish = () => {
        stopSwing();
        panel.classList.remove("is-awaiting-impact");
        panel.classList.add("has-impacted");
        if (paint) [0, 2, 5].forEach((slot, i) => launchShell(slot, time - 0.75 + i * 0.14, true));
      };
    }
    function start() {
      reset();
      if (reduced.matches) return;
      previousTime = undefined;
      time = 0;
      nextShell = 0.09;
      index = 0;
      shells = [];
      if (paint) frame = requestAnimationFrame(drawFireworks);
      if (typeof rig.animate !== "function") return;
      panel.classList.add("is-awaiting-impact");
      // Wait for the desktop hinge and mobile interior layout to settle before measuring.
      launchTimer = setTimeout(swing, 830);
    }
    return { start, reset };
  }

  displays.forEach((display) => {
    const stage = display.querySelector(".holiday-card-stage"),
      cover = stage.querySelector(".holiday-card-cover");
    const front = stage.querySelector(".holiday-card-front"),
      left = stage.querySelector(".holiday-card-left"),
      right = stage.querySelector(".holiday-card-right");
    const button = display.querySelector(".open-button");
    const scene = display.closest?.(".holiday-scene");
    const newYear = () => stage.dataset?.occasion === "new-year";
    const celebration = createNewYearFlight(scene, left);
    const motion =
      scene &&
      !newYear() &&
      typeof window !== "undefined" &&
      window.matchMedia &&
      typeof Element !== "undefined" &&
      Element.prototype.animate
        ? createSantaFlight(scene)
        : null;
    const book = stage.querySelector(".holiday-book");
    let open = false,
      opening = false,
      drag = null,
      suppressClickUntil = 0,
      tiltX = -4,
      tiltY = -18;
    function applyTilt() {
      if (book?.style) {
        book.style.setProperty("--tilt-x", tiltX + "deg");
        book.style.setProperty("--tilt-y", tiltY + "deg");
      }
    }
    const reducedMotion = () =>
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    cover.addEventListener("pointerdown", (event) => {
      if (open || opening || reducedMotion() || event.button !== 0) return;
      drag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        rx: tiltX,
        ry: tiltY,
        moved: false,
      };
    });
    cover.addEventListener("pointermove", (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x,
        dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 7) return;
      if (!drag.moved) {
        drag.moved = true;
        cover.setPointerCapture?.(event.pointerId);
        book?.classList.add("is-tilting");
      }
      event.preventDefault?.();
      tiltX = Math.max(-24, Math.min(24, drag.rx - dy * 0.25));
      tiltY = Math.max(-45, Math.min(45, drag.ry + dx * 0.32));
      applyTilt();
    });
    const stopDrag = (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      if (drag.moved) {
        suppressClickUntil = Date.now() + 400;
        book?.classList.remove("is-tilting");
      }
      drag = null;
    };
    cover.addEventListener("pointerup", stopDrag);
    cover.addEventListener("pointercancel", stopDrag);
    cover.addEventListener("lostpointercapture", stopDrag);
    function showState(next) {
      opening = false;
      open = next;
      if (!open) {
        tiltX = -4;
        tiltY = -18;
        applyTilt();
      }
      stage.classList.toggle("is-impact", false);
      stage.classList.toggle("is-opening", false);
      stage.classList.toggle("is-open", open);
      front.inert = open;
      front.setAttribute("aria-hidden", String(open));
      left.inert = !open;
      left.setAttribute("aria-hidden", String(!open));
      right.inert = !open;
      right.setAttribute("aria-hidden", String(!open));
      button.setAttribute("aria-expanded", String(open));
      button.removeAttribute?.("aria-busy");
      button.textContent = open ? "Close card" : "Open card";
      if (open && newYear()) celebration?.start();
      else celebration?.reset();
    }
    function startOpening() {
      if (newYear() || !motion?.canAnimate()) {
        motion?.pause(stage);
        showState(true);
        return;
      }
      opening = true;
      button.textContent = "Cancel opening";
      button.setAttribute("aria-busy", "true");
      // Measure the real projected outside face at the precise 42-degree stopping
      // angle, without displaying an intermediate frame. Then animate to it.
      stage.classList.toggle("is-measuring", true);
      stage.classList.toggle("is-opening", true);
      const target = front.getBoundingClientRect();
      stage.classList.toggle("is-opening", false);
      void stage.offsetWidth;
      stage.classList.toggle("is-measuring", false);
      void stage.offsetWidth;
      stage.classList.toggle("is-opening", true);
      motion.begin(
        stage,
        target,
        () => {
          if (opening) {
            stage.classList.toggle("is-impact", true);
          }
        },
        () => {
          if (opening) showState(true);
        },
      );
    }
    function toggleCard() {
      if (open || opening) {
        if (!newYear()) motion?.reset();
        showState(false);
      } else startOpening();
    }
    button.addEventListener("click", toggleCard);
    stage.addEventListener("cardthemechange", () => {
      if (newYear()) motion?.pause(stage);
      else motion?.reset();
      showState(false);
      if (stage.scrollLeft) stage.scrollLeft = 0;
    });
    cover.addEventListener("click", () => {
      if (!open && !opening && Date.now() >= suppressClickUntil) startOpening();
    });
    stage.addEventListener("keydown", (event) => {
      if (event.target !== stage) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggleCard();
      } else if (event.key === "Escape" && (open || opening)) {
        event.preventDefault();
        toggleCard();
      }
    });
    stage.querySelectorAll("img").forEach((img) => {
      img.draggable = false;
      img.addEventListener("dragstart", (event) => event.preventDefault());
    });
  });
})();
