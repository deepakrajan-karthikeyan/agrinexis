/* AgriNexis Authentication and Access Control */
(function () {
  const FARMERS_KEY = "farmers";
  const SESSION_KEY = "sessionUser";
  const ADMIN_ID = "admin";
  const ADMIN_PASSWORD = "agrinexis123";
  const GOOGLE_CLIENT_ID =
    document.querySelector("meta[name='google-client-id']")?.getAttribute("content")?.trim() || "";

  const inAuthFolder = window.location.pathname.replaceAll("\\", "/").includes("/auth/");
  const API_BASE = inAuthFolder ? "../api" : "api";

  const routes = {
    home: inAuthFolder ? "../index.html" : "index.html",
    login: inAuthFolder ? "login.html" : "auth/login.html",
    register: inAuthFolder ? "register.html" : "auth/register.html",
    dashboard: inAuthFolder ? "../dashboard.html" : "dashboard.html",
    prediction: inAuthFolder ? "../prediction.html" : "prediction.html",
    irrigation: inAuthFolder ? "../irrigation.html" : "irrigation.html",
    reports: inAuthFolder ? "../reports.html" : "reports.html",
    admin: inAuthFolder ? "admin.html" : "auth/admin.html"
  };

  function getFarmers() {
    return JSON.parse(localStorage.getItem(FARMERS_KEY) || "[]");
  }

  function setFarmers(farmers) {
    localStorage.setItem(FARMERS_KEY, JSON.stringify(farmers));
  }

  function getSessionUser() {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
  }

  function setSessionUser(user) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
  }

  function notify(message, type) {
    if (typeof window.showToast === "function") {
      window.showToast(message, type);
      return;
    }

    const root = document.getElementById("toastRoot");
    if (!root) {
      return;
    }

    const toast = document.createElement("div");
    toast.className = `toast ${type === "error" ? "error" : ""}`;
    toast.textContent = message;
    root.appendChild(toast);
    setTimeout(() => toast.remove(), 2800);
  }

  function redirect(path) {
    window.location.href = path;
  }

  async function apiRequest(endpoint, options = {}) {
    const isGet = (options.method || "GET").toUpperCase() === "GET";
    const response = await fetch(`${API_BASE}/${endpoint}`, {
      method: options.method || "GET",
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {})
      },
      body: isGet ? undefined : options.body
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

  function enforceProtection() {
    const protectedRole = document.body.dataset.protected;
    if (!protectedRole) {
      return;
    }

    const sessionUser = getSessionUser();
    if (!sessionUser || sessionUser.role !== protectedRole) {
      redirect(routes.login);
    }
  }

  function handleAuthPageRedirect() {
    const page = document.body.dataset.page;
    if (page !== "login" && page !== "register") {
      return;
    }

    const sessionUser = getSessionUser();
    if (!sessionUser) {
      return;
    }

    if (sessionUser.role === "admin") {
      redirect(routes.admin);
      return;
    }

    redirect(routes.dashboard);
  }

  function injectFarmerLogoutInNavbar() {
    const sessionUser = getSessionUser();
    if (!sessionUser || sessionUser.role !== "farmer") {
      return;
    }

    const navLinks = document.getElementById("navLinks");
    if (!navLinks) {
      return;
    }

    const irrigationLinkExists = Array.from(navLinks.querySelectorAll("a")).some((anchor) =>
      anchor.getAttribute("href")?.includes("irrigation.html")
    );

    if (!irrigationLinkExists) {
      const irrigationItem = document.createElement("li");
      const irrigationLink = document.createElement("a");
      irrigationLink.href = routes.irrigation;
      irrigationLink.textContent = "Irrigation";
      irrigationItem.appendChild(irrigationLink);

      const logoutItem = navLinks.querySelector("[data-logout], #logoutBtn")?.closest("li");
      if (logoutItem) {
        navLinks.insertBefore(irrigationItem, logoutItem);
      } else {
        navLinks.appendChild(irrigationItem);
      }
    }

    const existingFarmerLogout = navLinks.querySelector("[data-logout]");
    if (existingFarmerLogout) {
      return;
    }

    const loginLinkItem = Array.from(navLinks.querySelectorAll("a")).find((anchor) =>
      anchor.getAttribute("href")?.includes("login.html")
    )?.parentElement;

    if (loginLinkItem) {
      loginLinkItem.remove();
    }

    const listItem = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-sm";
    button.setAttribute("data-logout", "true");
    button.textContent = "Logout";

    listItem.appendChild(button);
    navLinks.appendChild(listItem);
  }

  function bindLogout() {
    const logoutButtons = [
      ...document.querySelectorAll("[data-logout]"),
      ...document.querySelectorAll("#logoutBtn")
    ];

    if (!logoutButtons.length) {
      return;
    }

    logoutButtons.forEach((logoutButton) => {
      logoutButton.addEventListener("click", () => {
        sessionStorage.clear();
        notify("Logged out successfully");
        setTimeout(() => redirect(routes.login), 300);
      });
    });
  }

  function bindRegistration() {
    const form = document.getElementById("registerForm");
    if (!form) {
      return;
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const name = document.getElementById("regName").value.trim();
      const phone = document.getElementById("regPhone").value.trim();
      const location = document.getElementById("regLocation").value.trim();
      const crop = document.getElementById("regCrop").value.trim();
      const password = document.getElementById("regPassword").value.trim();
      const submitButton = form.querySelector("button[type='submit']");

      if (!name || !phone || !location || !crop || password.length < 6) {
        notify("Please complete all fields. Password must be at least 6 characters.", "error");
        return;
      }

      if (submitButton) {
        submitButton.disabled = true;
      }

      try {
        const result = await apiRequest("register.php", {
          method: "POST",
          body: JSON.stringify({ name, phone, location, crop, password })
        });

        notify(result.message || "Registration successful. Please login.");
        form.reset();
        setTimeout(() => redirect(routes.login), 500);
      } catch (error) {
        notify(error.message || "Unable to complete registration.", "error");
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
        }
      }
    });
  }

  function bindLogin() {
    const form = document.getElementById("loginForm");
    if (!form) {
      return;
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const role = document.getElementById("loginRole").value;
      const id = document.getElementById("loginId").value.trim();
      const password = document.getElementById("loginPassword").value.trim();
      const submitButton = form.querySelector("button[type='submit']");

      if (!id || !password) {
        notify("Please enter credentials.", "error");
        return;
      }

      if (submitButton) {
        submitButton.disabled = true;
      }

      try {
        const result = await apiRequest("login.php", {
          method: "POST",
          body: JSON.stringify({ role, id, password })
        });

        const user = result.data?.user;
        if (!user?.role) {
          throw new Error("Login response is incomplete.");
        }

        setSessionUser(user);
        if (user.role === "admin") {
          notify(result.message || "Admin login successful");
          setTimeout(() => redirect(routes.admin), 300);
          return;
        }

        notify(`Welcome back, ${user.name || "Farmer"}`);
        setTimeout(() => redirect(routes.dashboard), 300);
      } catch (error) {
        notify(error.message || "Unable to login right now.", "error");
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
        }
      }
    });
  }

  function bindSocialLogin() {
    const socialButtons = document.querySelectorAll("[data-social-login]");
    if (!socialButtons.length) {
      return;
    }

    function upsertGoogleFarmerAndLogin(profile) {
      const googleSub = profile?.sub || profile?.id;
      if (!googleSub) {
        notify("Google account data is unavailable. Please try again.", "error");
        return;
      }

      const farmerName = profile?.name || "Google Farmer";
      const farmerPhone = `google-${googleSub}`;
      const farmerLocation = "Tamil Nadu";
      const farmerCrop = "Paddy";

      const farmers = getFarmers();
      const existingFarmer = farmers.find((farmer) => farmer.phone === farmerPhone);

      if (!existingFarmer) {
        farmers.push({
          name: farmerName,
          phone: farmerPhone,
          location: farmerLocation,
          crop: farmerCrop,
          password: "google-auth"
        });
        setFarmers(farmers);
      }

      setSessionUser({
        role: "farmer",
        name: farmerName,
        phone: farmerPhone,
        location: farmerLocation,
        crop: farmerCrop,
        email: profile?.email || "",
        provider: "Google"
      });

      notify(`Google login successful. Welcome, ${farmerName}`);
      setTimeout(() => redirect(routes.dashboard), 300);
    }

    function startGoogleLogin() {
      const hasClientId = GOOGLE_CLIENT_ID && !GOOGLE_CLIENT_ID.startsWith("YOUR_GOOGLE_CLIENT_ID");
      if (!hasClientId) {
        notify("Set your Google Client ID in the page meta tag to enable Google login.", "error");
        return;
      }

      if (!window.google?.accounts?.oauth2) {
        notify("Google login script is not loaded yet. Please try again.", "error");
        return;
      }

      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: "openid profile email",
        prompt: "select_account",
        callback: async (tokenResponse) => {
          if (!tokenResponse || tokenResponse.error || !tokenResponse.access_token) {
            notify("Google login was cancelled or failed.", "error");
            return;
          }

          try {
            const response = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
              headers: {
                Authorization: `Bearer ${tokenResponse.access_token}`
              }
            });

            if (!response.ok) {
              throw new Error("Unable to fetch Google profile");
            }

            const profile = await response.json();
            upsertGoogleFarmerAndLogin(profile);
          } catch (_error) {
            notify("Could not fetch Google profile. Please try again.", "error");
          }
        }
      });

      tokenClient.requestAccessToken();
    }

    socialButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const provider = button.getAttribute("data-social-login");

        if (provider === "google") {
          startGoogleLogin();
          return;
        }

        const providerLabel = provider === "facebook" ? "Facebook" : "Google";
        const demoPhone = provider === "facebook" ? "9000000002" : "9000000001";
        const demoName = provider === "facebook" ? "Facebook Farmer" : "Google Farmer";

        const farmers = getFarmers();
        const existing = farmers.find((farmer) => farmer.phone === demoPhone);

        if (!existing) {
          farmers.push({
            name: demoName,
            phone: demoPhone,
            location: "Tamil Nadu",
            crop: "Paddy",
            password: "social-auth"
          });
          setFarmers(farmers);
        }

        setSessionUser({
          role: "farmer",
          name: demoName,
          phone: demoPhone,
          location: "Tamil Nadu",
          crop: "Paddy",
          provider: providerLabel
        });

        notify(`${providerLabel} login successful (demo)`);
        setTimeout(() => redirect(routes.dashboard), 300);
      });
    });
  }

  async function renderAdminTable() {
    const page = document.body.dataset.page;
    if (page !== "admin") {
      return;
    }

    const tableBody = document.getElementById("farmersTableBody");
    const totalFarmers = document.getElementById("totalFarmers");
    if (!tableBody || !totalFarmers) {
      return;
    }

    let farmers = [];
    try {
      const result = await apiRequest("farmers.php", { method: "GET" });
      farmers = result.data?.farmers || [];
    } catch (error) {
      tableBody.innerHTML = "<tr><td colspan='5'>Unable to load farmers. Check backend and MySQL.</td></tr>";
      notify(error.message || "Unable to load farmer records.", "error");
      return;
    }

    totalFarmers.textContent = String(farmers.length);

    if (farmers.length === 0) {
      tableBody.innerHTML = "<tr><td colspan='5'>No farmers registered yet.</td></tr>";
      return;
    }

    tableBody.innerHTML = farmers
      .map((farmer) => `
        <tr>
          <td>${farmer.name}</td>
          <td>${farmer.phone}</td>
          <td>${farmer.location}</td>
          <td>${farmer.crop}</td>
          <td><button class="btn btn-sm" data-delete-id="${farmer.id}">Delete</button></td>
        </tr>
      `)
      .join("");

    tableBody.querySelectorAll("button[data-delete-id]").forEach((button) => {
      button.addEventListener("click", async () => {
        const farmerId = Number(button.getAttribute("data-delete-id"));
        if (!farmerId) {
          notify("Invalid farmer selection.", "error");
          return;
        }

        button.disabled = true;
        try {
          const result = await apiRequest("delete_farmer.php", {
            method: "POST",
            body: JSON.stringify({ farmerId })
          });
          notify(result.message || "Farmer deleted successfully");
          renderAdminTable();
        } catch (error) {
          notify(error.message || "Unable to delete farmer.", "error");
          button.disabled = false;
        }
      });
    });
  }

  window.getSessionUser = getSessionUser;

  enforceProtection();
  handleAuthPageRedirect();
  injectFarmerLogoutInNavbar();
  bindLogout();
  bindRegistration();
  bindLogin();
  bindSocialLogin();
  renderAdminTable();
})();
