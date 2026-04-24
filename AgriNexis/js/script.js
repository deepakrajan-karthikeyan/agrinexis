/* AgriNexis Core UI and Feature Scripts */
(function () {
  const inAuthFolder = window.location.pathname.replaceAll("\\", "/").includes("/auth/");
  const API_BASE = inAuthFolder ? "../api" : "api";

  function randomInRange(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function setText(id, value) {
    const element = document.getElementById(id);
    if (element) {
      element.textContent = value;
    }
  }

  function showToast(message, type = "success") {
    const root = document.getElementById("toastRoot");
    if (!root) {
      return;
    }

    const toast = document.createElement("div");
    toast.className = `toast ${type === "error" ? "error" : ""}`;
    toast.textContent = message;
    root.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3000);
  }

  window.showToast = showToast;

  async function postApi(endpoint, body) {
    const response = await fetch(`${API_BASE}/${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });

    const payload = await response.json().catch(() => ({
      success: false,
      message: "Invalid server response."
    }));

    if (!response.ok || !payload.success) {
      throw new Error(payload.message || "Request failed.");
    }

    return payload;
  }

  function setupLoader() {
    const loader = document.getElementById("pageLoader");
    if (!loader) {
      return;
    }

    window.addEventListener("load", () => {
      setTimeout(() => {
        loader.style.opacity = "0";
        loader.style.pointerEvents = "none";
        setTimeout(() => loader.remove(), 280);
      }, 450);
    });
  }

  function setupMenu() {
    const toggle = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");

    if (!toggle || !navLinks) {
      return;
    }

    toggle.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  function setupScrollTop() {
    const button = document.getElementById("scrollTopBtn");
    if (!button) {
      return;
    }

    window.addEventListener("scroll", () => {
      button.style.display = window.scrollY > 250 ? "grid" : "none";
    });

    button.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  function setupReveal() {
    const revealElements = document.querySelectorAll(".reveal");
    if (!revealElements.length) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    revealElements.forEach((element) => observer.observe(element));
  }

  function setupCounters() {
    const counters = document.querySelectorAll(".counter:not([data-live-counter='true'])");
    if (!counters.length) {
      return;
    }

    counters.forEach((counter) => {
      const target = Number(counter.getAttribute("data-target"));
      let current = 0;
      const step = Math.max(1, Math.floor(target / 65));
      const timer = setInterval(() => {
        current += step;
        if (current >= target) {
          current = target;
          clearInterval(timer);
        }
        counter.textContent = String(current);
      }, 22);
    });
  }

  function animateNumber(element, target, options = {}) {
    if (!element) {
      return;
    }

    const decimals = options.decimals || 0;
    const duration = options.duration || 600;
    const startValue = Number(element.dataset.currentValue || element.textContent || 0);
    const endValue = Number(target);

    if (Number.isNaN(endValue)) {
      return;
    }

    if (Math.abs(endValue - startValue) < 0.01) {
      element.textContent = endValue.toFixed(decimals);
      element.dataset.currentValue = String(endValue);
      return;
    }

    const startAt = performance.now();
    function tick(now) {
      const progress = Math.min((now - startAt) / duration, 1);
      const value = startValue + (endValue - startValue) * progress;
      element.textContent = value.toFixed(decimals);

      if (progress < 1) {
        requestAnimationFrame(tick);
        return;
      }

      element.dataset.currentValue = String(endValue);
    }

    requestAnimationFrame(tick);
  }

  function initHomePage() {
    if (document.body.dataset.page !== "home") {
      return;
    }

    const farmsNode = document.getElementById("statFarmsConnected");
    const waterNode = document.getElementById("statWaterSaved");
    const yieldNode = document.getElementById("statYieldIncreased");

    function renderImpactFallback() {
      animateNumber(farmsNode, 0, { decimals: 0, duration: 350 });
      animateNumber(waterNode, 0, { decimals: 1, duration: 350 });
      animateNumber(yieldNode, 0, { decimals: 1, duration: 350 });
    }

    async function refreshImpactStats() {
      if (!farmsNode || !waterNode || !yieldNode) {
        return;
      }

      try {
        const response = await fetch(`${API_BASE}/stats.php`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json"
          }
        });

        const payload = await response.json().catch(() => null);
        if (!response.ok || !payload?.success || !payload?.data) {
          renderImpactFallback();
          return;
        }

        const stats = payload.data;
        animateNumber(farmsNode, Number(stats.farmsConnected || 0), { decimals: 0, duration: 550 });
        animateNumber(waterNode, Number(stats.waterSavedKl || 0), { decimals: 1, duration: 650 });
        animateNumber(yieldNode, Number(stats.yieldIncreasedPercent || 0), { decimals: 1, duration: 650 });
      } catch (_error) {
        renderImpactFallback();
      }
    }

    function updateLiveFarmPreview() {
      setText("liveSoil", `${randomInRange(38, 82)}%`);
      setText("liveTemp", `${randomInRange(25, 39)}°C`);
      setText("liveHumidity", `${randomInRange(45, 88)}%`);
      setText("liveTank", `${randomInRange(24, 95)}%`);
    }

    if (farmsNode) {
      farmsNode.dataset.currentValue = farmsNode.textContent.trim() || "0";
    }
    if (waterNode) {
      waterNode.dataset.currentValue = waterNode.textContent.trim() || "0";
    }
    if (yieldNode) {
      yieldNode.dataset.currentValue = yieldNode.textContent.trim() || "0";
    }

    updateLiveFarmPreview();
    refreshImpactStats();
    setInterval(updateLiveFarmPreview, 4000);
    setInterval(refreshImpactStats, 10000);
  }

  function statusPill(level) {
    if (level === "good") {
      return '<span class="status-pill status-good">Good</span>';
    }
    if (level === "warning") {
      return '<span class="status-pill status-warning">Warning</span>';
    }
    return '<span class="status-pill status-danger">Critical</span>';
  }

  function initDashboardPage() {
    if (document.body.dataset.page !== "dashboard") {
      return;
    }

    const user = typeof window.getSessionUser === "function" ? window.getSessionUser() : null;
    if (user?.name) {
      setText("welcomeUser", `Welcome, ${user.name}`);
    }

    const alertList = document.getElementById("alertList");

    function addAlert(message, type = "warning") {
      if (!alertList) {
        return;
      }

      const item = document.createElement("li");
      item.className = type === "danger" ? "danger-text" : "warning-text";
      item.textContent = `${new Date().toLocaleTimeString()} - ${message}`;
      alertList.prepend(item);

      while (alertList.children.length > 6) {
        alertList.removeChild(alertList.lastChild);
      }

      showToast(message, type === "danger" ? "error" : "success");
    }

    function updateTime() {
      setText("dashboardTime", `Current Time: ${new Date().toLocaleString()}`);
    }

    function renderSensorTable(data) {
      const body = document.getElementById("sensorTableBody");
      if (!body) {
        return;
      }

      const soilStatus = data.soil < 35 ? "danger" : data.soil < 45 ? "warning" : "good";
      const tempStatus = data.temp > 37 ? "warning" : "good";
      const humidityStatus = data.humidity < 40 ? "warning" : "good";
      const irrigationStatus = data.irrigation === "Active" ? "warning" : "good";

      body.innerHTML = `
        <tr><td>Soil Moisture</td><td>${data.soil}%</td><td>${statusPill(soilStatus)}</td></tr>
        <tr><td>Temperature</td><td>${data.temp}°C</td><td>${statusPill(tempStatus)}</td></tr>
        <tr><td>Humidity</td><td>${data.humidity}%</td><td>${statusPill(humidityStatus)}</td></tr>
        <tr><td>Irrigation Motor</td><td>${data.irrigation}</td><td>${statusPill(irrigationStatus)}</td></tr>
      `;
    }

    function updateDashboard() {
      const soil = randomInRange(28, 86);
      const temp = randomInRange(24, 43);
      const humidity = randomInRange(34, 90);
      const rainChance = randomInRange(6, 88);
      const wind = randomInRange(6, 26);
      const health = randomInRange(50, 96);
      const irrigation = soil < 40 ? "Active" : "Idle";

      setText("dbSoil", `${soil}%`);
      setText("dbTemp", `${temp}°C`);
      setText("dbHumidity", `${humidity}%`);
      setText("dbIrrigation", irrigation);
      setText("rainChance", `${rainChance}%`);
      setText("windSpeed", `${wind} km/h`);
      setText("heatIndex", temp > 38 ? "High" : temp > 33 ? "Moderate" : "Normal");
      setText("cropHealthText", health > 80 ? "Healthy" : health > 62 ? "Moderate" : "At Risk");

      const cropHealthBar = document.getElementById("cropHealthBar");
      if (cropHealthBar) {
        cropHealthBar.style.width = `${health}%`;
      }

      renderSensorTable({ soil, temp, humidity, irrigation });

      if (soil < 35) {
        addAlert("Low moisture detected: irrigation recommended.");
      }
      if (temp > 39) {
        addAlert("High temperature warning: heat stress likely.", "danger");
      }
      if (humidity > 82 && temp > 31) {
        addAlert("Disease risk increased due to warm humidity.", "danger");
      }
    }

    updateTime();
    updateDashboard();
    setInterval(updateTime, 1000);
    setInterval(updateDashboard, 3000);
  }

  function initPredictionPage() {
    if (document.body.dataset.page !== "prediction") {
      return;
    }

    const form = document.getElementById("predictionForm");
    const resultNode = document.getElementById("predictionResult");
    if (!form || !resultNode) {
      return;
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      const crop = document.getElementById("cropType").value;
      const soil = Number(document.getElementById("soilMoisture").value);
      const temp = Number(document.getElementById("temperature").value);
      const humidity = Number(document.getElementById("humidity").value);

      if (!crop || Number.isNaN(soil) || Number.isNaN(temp) || Number.isNaN(humidity)) {
        showToast("Please provide valid prediction inputs.", "error");
        return;
      }

      const irrigationNeeded = soil < 45 || (temp > 34 && humidity < 55);
      let diseaseRisk = "Low";
      if ((humidity > 76 && temp > 30) || (humidity > 85 && temp > 27)) {
        diseaseRisk = "High";
      } else if (humidity > 64 || temp > 33) {
        diseaseRisk = "Medium";
      }

      const fertilizerMap = {
        paddy: "Apply balanced NPK with micronutrient foliar spray.",
        sugarcane: "Use nitrogen-rich feeding with organic compost boost.",
        banana: "Add potassium-rich fertilizer for fruit development.",
        cotton: "Use phosphorus support during flowering stage.",
        groundnut: "Use calcium and sulfur mix for pod formation."
      };

      resultNode.innerHTML = `
        <p><strong>Irrigation:</strong> ${irrigationNeeded ? "Needed within 6 hours" : "Not required immediately"}</p>
        <p><strong>Disease Risk:</strong> ${diseaseRisk}</p>
        <p><strong>Fertilizer Suggestion:</strong> ${fertilizerMap[crop]}</p>
        <p><strong>Confidence:</strong> ${randomInRange(82, 97)}%</p>
      `;

      showToast("Prediction generated successfully");
    });
  }

  function drawAxes(ctx, width, height, labels) {
    const padding = 36;
    ctx.strokeStyle = "#9bc99d";
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.moveTo(padding, 14);
    ctx.lineTo(padding, height - padding);
    ctx.lineTo(width - 14, height - padding);
    ctx.stroke();

    ctx.fillStyle = "#4f6d52";
    ctx.font = "12px Poppins";
    labels.forEach((label, index) => {
      const x = padding + (index * (width - padding - 24)) / Math.max(labels.length - 1, 1);
      ctx.fillText(label, x - 12, height - 12);
    });

    return { padding };
  }

  function drawLineChart(canvas, data, labels, color) {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    const { padding } = drawAxes(ctx, width, height, labels);

    const max = Math.max(...data) + 10;
    const min = Math.max(0, Math.min(...data) - 10);
    const graphWidth = width - padding - 24;
    const graphHeight = height - padding - 24;

    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();

    data.forEach((value, index) => {
      const x = padding + (index * graphWidth) / Math.max(data.length - 1, 1);
      const y = 16 + ((max - value) * graphHeight) / Math.max(max - min, 1);
      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });

    ctx.stroke();

    ctx.fillStyle = color;
    data.forEach((value, index) => {
      const x = padding + (index * graphWidth) / Math.max(data.length - 1, 1);
      const y = 16 + ((max - value) * graphHeight) / Math.max(max - min, 1);
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawBarChart(canvas, data, labels) {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    const { padding } = drawAxes(ctx, width, height, labels);

    const max = Math.max(...data) + 15;
    const chartHeight = height - padding - 24;
    const availableWidth = width - padding - 24;
    const barWidth = Math.max(14, availableWidth / data.length - 16);

    data.forEach((value, index) => {
      const x = padding + (index * availableWidth) / data.length + 8;
      const barHeight = (value / max) * chartHeight;
      const y = height - padding - barHeight;

      ctx.fillStyle = "#66BB6A";
      ctx.fillRect(x, y, barWidth, barHeight);
      ctx.fillStyle = "#2d5f30";
      ctx.font = "11px Poppins";
      ctx.fillText(String(value), x + 2, y - 6);
    });
  }

  function initReportsPage() {
    if (document.body.dataset.page !== "reports") {
      return;
    }

    const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const moisture = labels.map(() => randomInRange(36, 82));
    const temperature = labels.map(() => randomInRange(24, 39));
    const waterUsage = labels.map(() => randomInRange(190, 420));

    const moistureCanvas = document.getElementById("moistureChart");
    const tempCanvas = document.getElementById("tempChart");
    const waterCanvas = document.getElementById("waterChart");

    if (moistureCanvas && tempCanvas && waterCanvas) {
      drawLineChart(moistureCanvas, moisture, labels, "#2E7D32");
      drawLineChart(tempCanvas, temperature, labels, "#ef6c00");
      drawBarChart(waterCanvas, waterUsage, labels);
    }
  }

  function initIrrigationPage() {
    if (document.body.dataset.page !== "irrigation") {
      return;
    }

    const form = document.getElementById("irrigationForm");
    const tankOneCapacityInput = document.getElementById("tankOneCapacity");
    const tankTwoCapacityInput = document.getElementById("tankTwoCapacity");
    const durationInput = document.getElementById("irrigationDuration");
    const stopButton = document.getElementById("stopIrrigationBtn");

    const statusNode = document.getElementById("irrigationStatus");
    const remainingNode = document.getElementById("irrigationRemaining");
    const tankOneNode = document.getElementById("tankOneRemaining");
    const tankTwoNode = document.getElementById("tankTwoRemaining");
    const estimateNode = document.getElementById("waterUsageEstimate");

    if (
      !form ||
      !tankOneCapacityInput ||
      !tankTwoCapacityInput ||
      !durationInput ||
      !stopButton ||
      !statusNode ||
      !remainingNode ||
      !tankOneNode ||
      !tankTwoNode ||
      !estimateNode
    ) {
      return;
    }

    const STORAGE_KEY = "irrigationAutomationState";
    const FLOW_LITERS_PER_MIN = 16;

    const defaultState = {
      tankOneCapacity: 2200,
      tankTwoCapacity: 1800,
      durationMinutes: 20,
      running: false,
      startedAt: 0,
      elapsedMs: 0
    };

    let timerId = null;

    function loadState() {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { ...defaultState };
      }

      try {
        const parsed = JSON.parse(raw);
        return {
          ...defaultState,
          ...parsed
        };
      } catch {
        return { ...defaultState };
      }
    }

    function saveState(state) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }

    function formatLiters(value) {
      return `${Math.max(0, Math.round(value))} L`;
    }

    function formatTime(ms) {
      const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
      const minutes = Math.floor(totalSeconds / 60)
        .toString()
        .padStart(2, "0");
      const seconds = (totalSeconds % 60).toString().padStart(2, "0");
      return `${minutes}:${seconds}`;
    }

    function getElapsedMs(state) {
      if (!state.running) {
        return state.elapsedMs;
      }

      const now = Date.now();
      return state.elapsedMs + Math.max(0, now - state.startedAt);
    }

    function getAutomationMetrics(state) {
      const durationMs = Math.max(1, state.durationMinutes) * 60 * 1000;
      const elapsedMs = Math.min(getElapsedMs(state), durationMs);
      const progress = Math.min(1, elapsedMs / durationMs);

      const usageTotal = state.durationMinutes * FLOW_LITERS_PER_MIN;
      const usageTankOne = usageTotal * 0.55;
      const usageTankTwo = usageTotal * 0.45;

      return {
        durationMs,
        elapsedMs,
        progress,
        remainingMs: Math.max(0, durationMs - elapsedMs),
        usageTotal,
        tankOneRemaining: state.tankOneCapacity - usageTankOne * progress,
        tankTwoRemaining: state.tankTwoCapacity - usageTankTwo * progress
      };
    }

    function render(state) {
      const metrics = getAutomationMetrics(state);
      const isCompleted = metrics.elapsedMs >= metrics.durationMs;

      statusNode.textContent = state.running ? "Running" : isCompleted ? "Completed" : "Idle";
      remainingNode.textContent = state.running || isCompleted ? formatTime(metrics.remainingMs) : "--";
      tankOneNode.textContent = formatLiters(metrics.tankOneRemaining);
      tankTwoNode.textContent = formatLiters(metrics.tankTwoRemaining);
      estimateNode.textContent = `${Math.round(metrics.usageTotal)} L`;

      tankOneCapacityInput.value = String(state.tankOneCapacity);
      tankTwoCapacityInput.value = String(state.tankTwoCapacity);
      durationInput.value = String(state.durationMinutes);

      form.querySelector("button[type='submit']").disabled = state.running;
      stopButton.disabled = !state.running;
    }

    function stopTimer() {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
    }

    function finishIfCompleted(state) {
      const metrics = getAutomationMetrics(state);
      if (metrics.elapsedMs >= metrics.durationMs && state.running) {
        state.running = false;
        state.elapsedMs = metrics.durationMs;
        state.startedAt = 0;
        saveState(state);
        stopTimer();
        showToast("Irrigation automation completed.");
      }
      render(state);
    }

    function startTimer(state) {
      stopTimer();
      timerId = setInterval(() => {
        finishIfCompleted(state);
      }, 1000);
    }

    const irrigationState = loadState();
    render(irrigationState);
    if (irrigationState.running) {
      startTimer(irrigationState);
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      const tankOneCapacity = Number(tankOneCapacityInput.value);
      const tankTwoCapacity = Number(tankTwoCapacityInput.value);
      const durationMinutes = Number(durationInput.value);

      if (
        Number.isNaN(tankOneCapacity) ||
        Number.isNaN(tankTwoCapacity) ||
        Number.isNaN(durationMinutes) ||
        tankOneCapacity < 100 ||
        tankTwoCapacity < 100 ||
        durationMinutes < 1 ||
        durationMinutes > 240
      ) {
        showToast("Please enter valid capacities and duration.", "error");
        return;
      }

      const totalCapacity = tankOneCapacity + tankTwoCapacity;
      const requiredUsage = durationMinutes * FLOW_LITERS_PER_MIN;
      if (requiredUsage > totalCapacity) {
        showToast("Water in tanks is not enough for selected duration.", "error");
        return;
      }

      irrigationState.tankOneCapacity = tankOneCapacity;
      irrigationState.tankTwoCapacity = tankTwoCapacity;
      irrigationState.durationMinutes = durationMinutes;
      irrigationState.running = true;
      irrigationState.startedAt = Date.now();
      irrigationState.elapsedMs = 0;

      saveState(irrigationState);
      render(irrigationState);
      startTimer(irrigationState);
      showToast("Irrigation automation started.");
    });

    stopButton.addEventListener("click", () => {
      if (!irrigationState.running) {
        return;
      }

      irrigationState.elapsedMs = getElapsedMs(irrigationState);
      irrigationState.running = false;
      irrigationState.startedAt = 0;
      saveState(irrigationState);
      stopTimer();
      render(irrigationState);
      showToast("Irrigation automation stopped.");
    });
  }

  function initContactForm() {
    if (document.body.dataset.page !== "contact") {
      return;
    }

    const form = document.getElementById("contactForm");
    if (!form) {
      return;
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const name = document.getElementById("contactName").value.trim();
      const phone = document.getElementById("contactPhone").value.trim();
      const location = document.getElementById("contactLocation").value.trim();
      const crop = document.getElementById("contactCrop").value.trim();
      const message = document.getElementById("contactMessage").value.trim();
      const submitButton = form.querySelector("button[type='submit']");

      const phoneOk = /^\d{10}$/.test(phone);

      if (!name || !location || !crop || !message || !phoneOk) {
        showToast("Please fill all fields with a valid 10-digit phone number.", "error");
        return;
      }

      if (submitButton) {
        submitButton.disabled = true;
      }

      try {
        const result = await postApi("contact.php", {
          name,
          phone,
          location,
          crop,
          message
        });
        showToast(result.message || "Thank you! Your message has been submitted.");
        form.reset();
      } catch (error) {
        showToast(error.message || "Unable to submit message right now.", "error");
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
        }
      }
    });
  }

  setupLoader();
  setupMenu();
  setupScrollTop();
  setupReveal();
  setupCounters();
  initHomePage();
  initDashboardPage();
  initPredictionPage();
  initReportsPage();
  initIrrigationPage();
  initContactForm();
})();
