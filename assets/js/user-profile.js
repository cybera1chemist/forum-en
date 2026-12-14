(() => {
  const AUTH_STORAGE_KEY = "alchemist-forum-authenticated";
  const UNLOCKED_USERS_STORAGE_KEY = "alchemist-forum-unlocked-users";
  const projectRoot = new URL("../../", document.currentScript.src);
  const profile = document.querySelector("#user-profile");

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);
  }

  async function fetchJson(url, description) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to load ${description} (HTTP ${response.status}).`);
    }
    return response.json();
  }

  function getUnlockedUserIds() {
    const storedValue = localStorage.getItem(UNLOCKED_USERS_STORAGE_KEY);
    if (storedValue === null) return new Set();

    let userIds;
    try {
      userIds = JSON.parse(storedValue);
    } catch {
      throw new Error("Unlocked-user data is invalid. Clear the forum's unlock records in your browser and try again.");
    }

    if (!Array.isArray(userIds) || userIds.some((id) => !Number.isInteger(id) || id < 1)) {
      throw new Error("Unlocked-user data is invalid. Clear the forum's unlock records in your browser and try again.");
    }

    return new Set(userIds);
  }

  function getUserGender(gender) {
    return ({ female: "Female", male: "Male", other: "Other" })[gender] ?? gender ?? "Not provided";
  }

  function renderAvatar(user) {
    const profileAttributes = `data-profile-user-id="${Number(user.id)}" data-profile-route-id="${escapeHTML(user.route_id)}" title="View ${escapeHTML(user.nickname)}'s profile"`;
    if (user.avatar_path) {
      const avatarUrl = escapeHTML(new URL(user.avatar_path, projectRoot).href);
      return `<img class="user-profile-avatar" src="${avatarUrl}" alt="${escapeHTML(user.nickname)}" ${profileAttributes}>`;
    }
    return `
      <span class="user-profile-avatar user-profile-avatar--fallback" aria-hidden="true" ${profileAttributes}>
        ${escapeHTML((user.nickname ?? "?").slice(0, 1))}
      </span>
    `;
  }

  async function initialize() {
    if (localStorage.getItem(AUTH_STORAGE_KEY) !== "true") {
      window.location.replace(new URL("pages/log_in.html", projectRoot).href);
      return;
    }

    const userRouteId = new URLSearchParams(window.location.search).get("u");
    if (!/^[\da-f]{12}$/i.test(userRouteId ?? "")) {
      profile.innerHTML = '<div class="error-row">No valid user specified. <a href="../index.html">Return to the forum home page</a></div>';
      return;
    }

    try {
      const userConfig = await fetchJson(new URL("configs/users.json", projectRoot), "User profiles");
      if (!userConfig || typeof userConfig !== "object" || Array.isArray(userConfig)) {
        throw new Error("Invalid user profile data: expected an object.");
      }

      const user = Object.values(userConfig).find((candidate) => candidate.route_id === userRouteId);
      if (!user) throw new Error("User not found.");
      const userId = Number(user.id);
      if (!Number.isInteger(userId)) throw new Error("Invalid user profile: user ID is invalid.");

      if (userId >= 1 && userId <= 6 && !getUnlockedUserIds().has(userId)) {
        profile.innerHTML = `
          <div class="error-row">
            This user's profile has not been unlocked. <a href="user_search.html">Go to user lookup</a>
          </div>
        `;
        return;
      }

      const messagesUrl = new URL("pages/messages.html", projectRoot);
      messagesUrl.searchParams.set("u", user.route_id);
      const details = [
        ["Gender", getUserGender(user.gender)],
        ["Age", user.age === undefined ? "Not provided" : `${user.age} years old`],
        ["Hometown", user.home || "Not provided"],
        ["Occupation", user.job || "Not provided"]
      ];

      profile.innerHTML = `
        <section class="user-profile-hero">
          ${renderAvatar(user)}
          <h1>${escapeHTML(user.nickname ?? "Unnamed user")}</h1>
        </section>
        <section class="user-profile-info" aria-label="Profile information">
          ${details.map(([label, value]) => `
            <div class="user-profile-info-item">
              <span>${escapeHTML(label)}</span>
              <strong>${escapeHTML(value)}</strong>
            </div>
          `).join("")}
        </section>
        <div class="user-profile-actions">
          <a class="tool-button tool-button--secondary profile-messages-link" href="${escapeHTML(messagesUrl.href)}" target="_self">
            View messages (administrators only)
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      `;
      document.title = `${user.nickname} — The Alchemist Forum`;
    } catch (error) {
      profile.innerHTML = `<div class="error-row">${escapeHTML(error.message)}<br><a href="../index.html">Return to the forum home page</a></div>`;
    }
  }

  initialize();
})();
