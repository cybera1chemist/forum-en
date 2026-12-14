const LOGIN_USERNAME = "cutecute";
const LOGIN_PASSWORD = "123456";

const AUTH_STORAGE_KEY = "alchemist-forum-authenticated";
const UNLOCKED_USERS_STORAGE_KEY = "alchemist-forum-unlocked-users";
const projectRoot = new URL("../../", document.currentScript.src);

const HOME_OPTIONS = [
  ["Anhui", "Anhui"],
  ["Macau", "Macao Special Administrative Region"],
  ["Beijing", "Beijing"],
  ["Chongqing", "Chongqing"],
  ["Fujian", "Fujian"],
  ["Gansu", "Gansu"],
  ["Guangdong", "Guangdong"],
  ["Guangxi", "Guangxi Zhuang Autonomous Region"],
  ["Guizhou", "Guizhou"],
  ["Hainan", "Hainan"],
  ["Hebei", "Hebei"],
  ["Henan", "Henan"],
  ["Heilongjiang", "Heilongjiang"],
  ["Hubei", "Hubei"],
  ["Hunan", "Hunan"],
  ["Jilin", "Jilin"],
  ["Jiangsu", "Jiangsu"],
  ["Jiangxi", "Jiangxi"],
  ["Liaoning", "Liaoning"],
  ["Inner Mongolia", "Inner Mongolia Autonomous Region"],
  ["Ningxia", "Ningxia Hui Autonomous Region"],
  ["Qinghai", "Qinghai"],
  ["Shaanxi", "Shaanxi"],
  ["Shandong", "Shandong"],
  ["Shanghai", "Shanghai"],
  ["Shanxi", "Shanxi"],
  ["Sichuan", "Sichuan"],
  ["Taiwan", "Taiwan"],
  ["Tianjin", "Tianjin"],
  ["Hong Kong", "Hong Kong Special Administrative Region"],
  ["Xinjiang", "Xinjiang Uyghur Autonomous Region"],
  ["Tibet", "Tibet Autonomous Region"],
  ["Yunnan", "Yunnan"],
  ["Zhejiang", "Zhejiang"]
];

const PROFESSION_CATEGORIES = [
  {
    name: "Arts and Culture",
    options: [
      "Comic Artist", "Novelist", "Music Producer", "Photographer", "Director", "Actor", "Journalist",
      "Translator", "Art Conservator", "Video Game Producer"
    ]
  },
  {
    name: "Science and Research",
    options: [
      "Programmer", "Social Scientist", "Data Analyst", "Astronomer", "Biologist",
      "Geologist", "Archaeologist", "Historian", "Meteorologist", "Food Safety Inspector"
    ]
  },
  {
    name: "Business and Organizations",
    options: [
      "Entrepreneur", "Accountant", "Financial Analyst", "Bank Teller", "Marketing Specialist",
      "Human Resources Specialist", "Sales Representative", "Public Relations Specialist", "Customer Service Representative", "Product Manager"
    ]
  },
  {
    name: "Healthcare",
    options: [
      "Doctor", "Nurse", "Pharmacist", "Veterinarian", "Nutritionist",
      "Physical Therapist", "Optometrist", "Midwife"
    ]
  },
  {
    name: "Law and Public Service",
    options: [
      "Lawyer", "Judge", "Police Officer", "Firefighter", "Military Personnel", "Social Worker",
      "Diplomat", "Notary Public"
    ]
  },
  {
    name: "Education and Knowledge Services",
    options: [
      "Primary or Secondary School Teacher", "Librarian", "Career Counselor", "Museum Guide",
      "Counseling Psychologist", "Occult Consultant", "Relationship Coach", "Training Center Instructor"
    ]
  },
  {
    name: "Food and Personal Services",
    options: [
      "Chef", "Barista", "Tea Ceremony Practitioner", "Restaurant Server", "Pet Groomer",
      "Hairdresser", "Housekeeper", "Tour Guide", "Fitness Trainer"
    ]
  },
  {
    name: "Transportation and Logistics",
    options: [
      "Pilot", "Ship's Crew Member", "Railway Dispatcher", "Logistics Specialist", "Air Traffic Controller"
    ]
  }
];

function showToast(message) {
  const toast = document.querySelector(".toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(showToast.timeoutId);
  showToast.timeoutId = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2600);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function formatPostText(value) {
  return escapeHTML(value)
    .replace(/\*([^*\r\n]+)\*/g, "<strong>$1</strong>")
    .replace(
      /https?:\/\/[^\s<>"']+/gi,
      (url) => `<a class="post-content-link" href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`
    );
}

async function fetchJson(url, description) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load ${description} (HTTP ${response.status}).`);
  }
  return response.json();
}

function getUnlockedUserIds() {
  let storedValue;
  try {
    storedValue = localStorage.getItem(UNLOCKED_USERS_STORAGE_KEY);
  } catch {
    throw new Error("Couldn't read unlock status. Check your browser's privacy or storage settings and try again.");
  }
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

function unlockUser(userId) {
  const unlockedUserIds = getUnlockedUserIds();
  unlockedUserIds.add(Number(userId));
  try {
    localStorage.setItem(
      UNLOCKED_USERS_STORAGE_KEY,
      JSON.stringify([...unlockedUserIds].sort((first, second) => first - second))
    );
  } catch {
    throw new Error("Couldn't save unlock status. Check your browser's privacy or storage settings and try again.");
  }
}

function initializeLoginPage() {
  if (localStorage.getItem(AUTH_STORAGE_KEY) === "true") {
    window.location.replace("../index.html");
    return;
  }

  const form = document.querySelector("[data-login-form]");
  const message = document.querySelector("[data-login-message]");
  const successOverlay = document.querySelector("[data-login-success]");
  const passwordInput = document.querySelector("#password");
  const passwordToggle = document.querySelector("[data-password-toggle]");

  passwordToggle.addEventListener("click", () => {
    const reveal = passwordInput.type === "password";
    passwordInput.type = reveal ? "text" : "password";
    passwordToggle.textContent = reveal ? "Hide" : "Show";
    passwordToggle.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    message.classList.remove("is-success");

    const formData = new FormData(form);
    const username = formData.get("username");
    const password = formData.get("password");

    if (username !== LOGIN_USERNAME || password !== LOGIN_PASSWORD) {
      message.textContent = "Incorrect username or password. Check your details and try again.";
      return;
    }

    try {
      localStorage.setItem(AUTH_STORAGE_KEY, "true");
    } catch {
      message.textContent = "Couldn't save your login. Check your browser's privacy or storage settings and try again.";
      return;
    }

    message.textContent = "Authentication successful. Establishing a secure connection.";
    message.classList.add("is-success");
    successOverlay.hidden = false;
    window.setTimeout(() => window.location.replace("../index.html"), 1000);
  });
}

async function loadForumData() {
  const [postIndex, users, anonymousIdentities] = await Promise.all([
    fetchJson(new URL("texts/posts/index.json", projectRoot), "Post index"),
    fetchJson(new URL("configs/users.json", projectRoot), "User profiles"),
    fetchJson(new URL("configs/anonymous.json", projectRoot), "Anonymous identities")
  ]);
  const postEntries = validatePostIndex(postIndex);
  if (!Array.isArray(anonymousIdentities)) {
    throw new Error("Invalid anonymous identity configuration: expected an array.");
  }
  validateAnonymousIdentities(anonymousIdentities);

  const posts = await Promise.all(postEntries.map(async ({ id, filename }) => {
    const post = await fetchJson(
      new URL(`texts/posts/${encodeURIComponent(filename)}`, projectRoot),
      `Post ${filename}`
    );
    if (typeof post.meta?.["search-only"] !== "boolean") {
      throw new Error(`Invalid post ${filename}: meta["search-only"] must be a boolean.`);
    }
    validateAnonymousMapping(post, filename, anonymousIdentities);
    return { ...post, id, filename };
  }));

  return { posts, users, anonymousIdentities };
}

function validatePostIndex(postIndex) {
  if (
    !postIndex
    || typeof postIndex !== "object"
    || Array.isArray(postIndex)
    || Object.keys(postIndex).length === 0
    || Object.entries(postIndex).some(([id, filename]) => (
      !/^[\da-f]{12}$/i.test(id)
      || typeof filename !== "string"
      || !filename.endsWith(".json")
    ))
  ) {
    throw new Error("Invalid post index: expected an object mapping 12-character hexadecimal post IDs to JSON filenames.");
  }

  return Object.entries(postIndex).map(([id, filename]) => ({ id, filename }));
}

function validateAnonymousMapping(post, filename, anonymousIdentities) {
  if (!post.meta?.isAnonymous) return;

  const identityIds = new Set(anonymousIdentities.map((identity) => Number(identity.id)));
  const mapping = post.anonymousIdentities;
  if (
    !Array.isArray(mapping)
    || mapping.length !== 6
    || mapping.some((identityId) => !Number.isInteger(identityId) || !identityIds.has(identityId))
  ) {
    throw new Error(`Invalid anonymous identity mapping in post ${filename}: expected 6 valid anonymous identity IDs.`);
  }
}

function validateAnonymousIdentities(anonymousIdentities) {
  if (
    !Array.isArray(anonymousIdentities)
    || anonymousIdentities.some((identity) => (
      !identity || typeof identity.color !== "string" || !/^#[\da-f]{6}$/i.test(identity.color)
    ))
  ) {
    throw new Error("Invalid anonymous identity configuration: each identity must have a valid six-digit hexadecimal color.");
  }
}

function getAnonymousAssignments(post, anonymousIdentities) {
  const meta = post.meta ?? {};
  if (!meta.isAnonymous) return new Map();

  const identityById = new Map(anonymousIdentities.map((identity) => [Number(identity.id), identity]));
  const participantIds = [meta.author_id, ...(post.replies ?? []).map((reply) => reply.authorId)]
    .filter((id) => id !== undefined && id !== null)
    .map(String)
    .filter((id, index, ids) => ids.indexOf(id) === index);
  return new Map(participantIds.map((participantId) => {
    const anonymousIdentityId = post.anonymousIdentities[Number(participantId) - 1];
    return [participantId, identityById.get(anonymousIdentityId)];
  }));
}

function getAuthorIdentity(post, authorId, users, anonymousIdentities) {
  const author = Object.values(users).find((user) => Number(user.id) === Number(authorId));

  if (
    post.meta?.isAnonymous
    && Number(authorId) !== 0
    && !getUnlockedUserIds().has(Number(authorId))
  ) {
    const assignedIdentity = getAnonymousAssignments(post, anonymousIdentities).get(String(authorId));
    return {
      name: assignedIdentity?.name ?? "Anonymous User",
      avatarPath: assignedIdentity?.avatar_path ?? null,
      color: assignedIdentity?.color ?? null,
      userId: null
    };
  }

  return {
    name: author?.nickname ?? "Unknown User",
    avatarPath: author?.avatar_path ?? (Number(authorId) === 0 ? "assets/images/rabbit_avatar.jpg" : null),
    userId: Number(authorId),
    routeId: author?.route_id ?? null
  };
}

function getAuthorName(post, users, anonymousIdentities) {
  return getAuthorIdentity(post, post.meta?.author_id, users, anonymousIdentities).name;
}

function renderPosts(posts, selectedBoard, users, anonymousIdentities, fakePosts = []) {
  const postList = document.querySelector("#recent-posts");
  const filteredPosts = posts
    .filter((post) => post.meta?.["search-only"] === false)
    .filter((post) => selectedBoard === "all" || (post.meta?.board || "Uncategorized") === selectedBoard);
  const filteredFakePosts = fakePosts.filter((post) => (
    selectedBoard === "all" || post.board === selectedBoard
  ));

  if (filteredPosts.length === 0 && filteredFakePosts.length === 0) {
    const emptyMessage = selectedBoard === "all"
      ? "No recent discussions yet."
      : `There are no discussions in "${escapeHTML(selectedBoard)}" yet.`;
    postList.innerHTML = `<div class="empty-row">${emptyMessage}</div>`;
    return;
  }

  renderPostList(postList, filteredPosts, users, anonymousIdentities, filteredFakePosts);
}

function renderPostList(postList, posts, users, anonymousIdentities, fakePosts = []) {
  const realPostRows = posts.map((post) => {
    const meta = post.meta ?? {};
    const title = escapeHTML(meta.title || "Untitled Post");
    const board = escapeHTML(meta.board || "Uncategorized");
    const authorName = escapeHTML(getAuthorName(post, users, anonymousIdentities));
    const replyCount = Array.isArray(post.replies) ? post.replies.length : 0;
    const pinned = meta.pinned ? '<span class="post-tag post-tag--pinned">Pinned</span>' : "";
    const postUrl = new URL("pages/post.html", projectRoot);
    postUrl.searchParams.set("p", post.id);

    return `
      <article class="post-row">
        <div class="post-main">
          <div class="post-meta">${pinned}<span class="post-tag">${board}</span></div>
          <a class="post-title" href="${escapeHTML(postUrl.href)}">${title}</a>
          <p class="post-author">OP: ${authorName}</p>
        </div>
        <span class="post-count">${replyCount} ${replyCount === 1 ? "reply" : "replies"}</span>
      </article>
    `;
  });
  const fakePostRows = fakePosts.map((post) => `
    <article class="post-row">
      <div class="post-main">
        <div class="post-meta"><span class="post-tag">${escapeHTML(post.board)}</span></div>
        <span class="post-title post-title--fake">${escapeHTML(post.title)}</span>
        <p class="post-author">OP: ${escapeHTML(post.authorName)}</p>
      </div>
      <span class="post-count">${post.replyCount} ${post.replyCount === 1 ? "reply" : "replies"}</span>
    </article>
  `);
  postList.innerHTML = [...realPostRows, ...fakePostRows].join("");
}

function validateFakePosts(data, anonymousIdentities) {
  const validBoards = new Set(
    [...document.querySelectorAll(".board-tab")].map((tab) => tab.dataset.board)
  );
  const anonymousIdentityById = new Map(
    anonymousIdentities.map((identity) => [Number(identity.id), identity])
  );
  if (
    !data
    || typeof data !== "object"
    || Array.isArray(data)
    || !Array.isArray(data.posts)
    || data.posts.some((post) => (
      !post
      || typeof post.board !== "string"
      || !validBoards.has(post.board)
      || typeof post.title !== "string"
      || !post.title.trim()
      || !Number.isInteger(post.authorId)
      || post.authorId < 1
      || post.authorId > anonymousIdentities.length
      || !anonymousIdentityById.has(post.authorId)
      || typeof anonymousIdentityById.get(post.authorId)?.name !== "string"
      || !Number.isInteger(post.replyCount)
      || post.replyCount < 0
    ))
  ) {
    throw new Error("Invalid fake post list: each post must have a valid board, title, anonymous author ID, and non-negative reply count.");
  }

  return data.posts.map((post) => ({
    ...post,
    authorName: anonymousIdentityById.get(post.authorId).name
  }));
}

function normalizeSearchText(value) {
  return String(value ?? "").replace(/\s/gu, "").toLowerCase();
}

function searchPosts(posts, query) {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return [];

  return posts.filter((post) => Array.isArray(post.meta?.keywords)
    && post.meta.keywords.some((keyword) => (
      normalizeSearchText(keyword) === normalizedQuery
    )));
}

function initializeSearchForm(form) {
  const input = form.querySelector('input[type="search"]');
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!normalizeSearchText(input.value)) {
      showToast("Enter a keyword to search.");
      input.focus();
      return;
    }

    const searchUrl = new URL("pages/search.html", projectRoot);
    searchUrl.searchParams.set("q", input.value.trim());
    window.location.assign(searchUrl.href);
  });
}

function initializeHomePage() {
  if (localStorage.getItem(AUTH_STORAGE_KEY) !== "true") {
    window.location.replace("pages/log_in.html");
    return;
  }

  let posts = [];
  let users = {};
  let anonymousIdentities = [];
  let homeFakePosts = [];
  let selectedBoard = "Interests";
  Promise.all([
    loadForumData(),
    fetchJson(new URL("texts/posts/fake-posts.json", projectRoot), "Fake post list")
  ]).then(([loadedPosts, fakePostData]) => {
    posts = loadedPosts.posts;
    users = loadedPosts.users;
    anonymousIdentities = loadedPosts.anonymousIdentities;
    homeFakePosts = validateFakePosts(fakePostData, anonymousIdentities);
    renderPosts(posts, selectedBoard, users, anonymousIdentities, homeFakePosts);
  }).catch((error) => {
    document.querySelector("#recent-posts").innerHTML = `<div class="error-row">${escapeHTML(error.message)}<br>Open the forum through a static web server to allow the browser to read JSON files.</div>`;
  });

  initializeSearchForm(document.querySelector("[data-search-form]"));

  document.querySelectorAll(".board-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      selectedBoard = tab.dataset.board;
      document.querySelectorAll(".board-tab").forEach((otherTab) => {
        const isSelected = otherTab === tab;
        otherTab.classList.toggle("is-active", isSelected);
        otherTab.setAttribute("aria-selected", String(isSelected));
        otherTab.tabIndex = isSelected ? 0 : -1;
      });
      renderPosts(posts, selectedBoard, users, anonymousIdentities, homeFakePosts);
    });
  });
}

async function initializeSearchPage() {
  if (localStorage.getItem(AUTH_STORAGE_KEY) !== "true") {
    window.location.replace(new URL("pages/log_in.html", projectRoot).href);
    return;
  }

  const form = document.querySelector("[data-search-form]");
  const input = form.querySelector('input[type="search"]');
  const summary = document.querySelector("#search-summary");
  const results = document.querySelector("#search-results");
  const query = new URLSearchParams(window.location.search).get("q") ?? "";
  input.value = query;
  initializeSearchForm(form);

  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) {
    summary.textContent = "Enter a keyword to find related posts.";
    results.innerHTML = '<div class="empty-row">Enter a keyword to search.</div>';
    return;
  }
  summary.textContent = `Posts related to "${query.trim()}":`;

  try {
    const { posts, users, anonymousIdentities } = await loadForumData();
    const matches = searchPosts(posts, query);
    if (matches.length === 0) {
      results.innerHTML = '<div class="empty-row">No posts matched that keyword.</div>';
      return;
    }
    renderPostList(results, matches, users, anonymousIdentities);
  } catch (error) {
    results.innerHTML = `<div class="error-row">${escapeHTML(error.message)}<br>Open the forum through a static web server to allow the browser to read JSON files.</div>`;
  }
}

function renderAuthorAvatar(identity) {
  const profileAttributes = Number.isInteger(identity.userId)
    ? `data-profile-user-id="${identity.userId}" data-profile-route-id="${escapeHTML(identity.routeId)}" title="View ${escapeHTML(identity.name)}'s profile"`
    : "";
  if (identity.avatarPath) {
    const avatarUrl = escapeHTML(new URL(identity.avatarPath, projectRoot).href);
    if (identity.color) {
      return `<span class="post-detail-avatar post-detail-avatar--anonymous" style="--avatar-color:${identity.color};--avatar-image:url('${avatarUrl}')" role="img" aria-label="${escapeHTML(identity.name)}"></span>`;
    }
    return `<img class="post-detail-avatar" src="${avatarUrl}" alt="" ${profileAttributes}>`;
  }

  return `<span class="post-detail-avatar post-detail-avatar--fallback" aria-hidden="true" ${profileAttributes}>${escapeHTML(identity.name.slice(0, 1))}</span>`;
}

function renderPostDetails(post, users, anonymousIdentities) {
  const target = document.querySelector("#post-detail");
  const meta = post.meta;
  const title = formatPostText(meta.title || "Untitled Post");
  const board = escapeHTML(meta.board || "Uncategorized");
  const author = getAuthorIdentity(post, meta.author_id, users, anonymousIdentities);
  const authorName = escapeHTML(author.name);
  const pinned = meta.pinned ? '<span class="post-tag post-tag--pinned">Pinned</span>' : "";
  const replies = Array.isArray(post.replies) ? post.replies : [];

  document.title = `${meta.title || "Post"} — The Alchemist Forum`;
  target.innerHTML = `
    <nav class="post-breadcrumb" aria-label="Breadcrumb">
      <a href="../index.html" target="_self">Forum Home</a><span aria-hidden="true">/</span><span>${board}</span>
    </nav>
    <article class="post-detail-card">
      <header class="post-detail-heading">
        <div class="post-detail-tags">${pinned}<span class="post-tag">${board}</span></div>
        <h1>${title}</h1>
        <div class="post-detail-author">
          ${renderAuthorAvatar(author)}
          <div><strong>${authorName}</strong><span>Original Poster</span></div>
        </div>
      </header>
      <div class="post-detail-content">${formatPostText(post.content || "")}</div>
    </article>
    <section class="post-replies" aria-labelledby="reply-heading">
      <div class="post-replies-heading">
        <h2 id="reply-heading">All Replies</h2>
        <span>${replies.length} ${replies.length === 1 ? "reply" : "replies"}</span>
      </div>
      <div class="post-reply-list">
        ${replies.length
          ? replies.map((reply, index) => {
            const identity = getAuthorIdentity(post, reply.authorId, users, anonymousIdentities);
            return `
              <article class="post-reply">
                <div class="post-detail-author">
                  ${renderAuthorAvatar(identity)}
                  <div><strong>${escapeHTML(identity.name)}</strong><span>Floor ${index + 2}</span></div>
                </div>
                <p>${formatPostText(reply.content || "")}</p>
              </article>
            `;
          }).join("")
          : '<p class="post-replies-empty">There are no replies yet.</p>'}
      </div>
    </section>
    <form class="reply-composer">
      <label for="reply-content">Join the discussion</label>
      <textarea id="reply-content" placeholder="Replies are temporarily disabled by the administrator~"></textarea>
      <button type="button" disabled>Post Reply</button>
    </form>
  `;
}

async function initializePostPage() {
  if (localStorage.getItem(AUTH_STORAGE_KEY) !== "true") {
    window.location.replace(new URL("pages/log_in.html", projectRoot).href);
    return;
  }

  const target = document.querySelector("#post-detail");
  const postId = new URLSearchParams(window.location.search).get("p");
  if (!postId) {
    target.innerHTML = '<div class="error-row">No post specified. <a href="../index.html">Return to the forum home page</a></div>';
    return;
  }

  try {
    const [postIndex, users, anonymousIdentities] = await Promise.all([
      fetchJson(new URL("texts/posts/index.json", projectRoot), "Post index"),
      fetchJson(new URL("configs/users.json", projectRoot), "User profiles"),
      fetchJson(new URL("configs/anonymous.json", projectRoot), "Anonymous identities")
    ]);
    const postEntries = validatePostIndex(postIndex);
    const postEntry = postEntries.find((entry) => entry.id === postId);
    if (!postEntry) {
      throw new Error("Post not found. Please choose another one from the forum home page.");
    }
    if (!Array.isArray(anonymousIdentities)) {
      throw new Error("Invalid anonymous identity configuration: expected an array.");
    }
    validateAnonymousIdentities(anonymousIdentities);

    const post = await fetchJson(
      new URL(`texts/posts/${encodeURIComponent(postEntry.filename)}`, projectRoot),
      `Post ${postEntry.filename}`
    );
    validateAnonymousMapping(post, postEntry.filename, anonymousIdentities);
    if (!post.meta || !Array.isArray(post.replies) || typeof post.content !== "string") {
      throw new Error(`Invalid content in post ${postEntry.filename}.`);
    }
    renderPostDetails(post, users, anonymousIdentities);
  } catch (error) {
    target.innerHTML = `<div class="error-row">${escapeHTML(error.message)}<br><a href="../index.html">Return to the forum home page</a></div>`;
  }
}

function requireAuthentication() {
  if (localStorage.getItem(AUTH_STORAGE_KEY) === "true") return true;
  window.location.replace(new URL("pages/log_in.html", projectRoot).href);
  return false;
}

async function loadUsersForQuery() {
  const userConfig = await fetchJson(new URL("configs/users.json", projectRoot), "User profiles");
  if (!userConfig || typeof userConfig !== "object" || Array.isArray(userConfig)) {
    throw new Error("Invalid user profile data: expected an object.");
  }

  const users = Object.values(userConfig).filter((user) => Number(user?.id) !== 0);
  if (users.length === 0 || users.some((user) => (
    !user
    || !Number.isInteger(user.id)
    || typeof user.nickname !== "string"
    || typeof user.gender !== "string"
    || typeof user.home !== "string"
    || typeof user.job !== "string"
    || typeof user.avatar_path !== "string"
  ))) {
    throw new Error("Invalid user profile data: each searchable user must include a nickname, gender, hometown, occupation, and avatar path.");
  }

  return users;
}

function normalizeGender(gender) {
  return ({ "女": "female", "男": "male", "其他": "other" })[gender] ?? gender;
}

function shuffleOptions(options) {
  const shuffled = [...options];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function populateSelect(select, options) {
  options.forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    select.append(option);
  });
}

function renderProfessionOptions(container) {
  PROFESSION_CATEGORIES.forEach((category, categoryIndex) => {
    const fieldset = document.createElement("fieldset");
    fieldset.className = "profession-category";

    const legend = document.createElement("legend");
    legend.textContent = category.name;
    fieldset.append(legend);

    const choices = document.createElement("div");
    choices.className = "profession-choices";
    shuffleOptions(category.options).forEach((job) => {
      const optionId = `profession-${categoryIndex}-${category.options.indexOf(job)}`;
      const label = document.createElement("label");
      label.className = "profession-option";

      const input = document.createElement("input");
      input.type = "radio";
      input.name = "job";
      input.value = job;
      input.id = optionId;
      input.required = categoryIndex === 0 && choices.childElementCount === 0;

      const indicator = document.createElement("span");
      indicator.className = "profession-option-indicator";
      indicator.setAttribute("aria-hidden", "true");

      const text = document.createElement("span");
      text.textContent = job;

      label.htmlFor = optionId;
      label.append(input, indicator, text);
      choices.append(label);
    });
    fieldset.append(choices);
    container.append(fieldset);
  });
}

function renderQueriedUser(user, result) {
  const profileUrl = new URL("pages/user.html", projectRoot);
  profileUrl.searchParams.set("u", user.route_id);
  const avatarUrl = escapeHTML(new URL(user.avatar_path, projectRoot).href);

  result.innerHTML = `
    <p class="query-success-note">User matched. Their anonymity has been lifted.</p>
    <a class="queried-user-card" href="${escapeHTML(profileUrl.href)}">
      <img src="${avatarUrl}" alt="" data-profile-user-id="${Number(user.id)}" data-profile-route-id="${escapeHTML(user.route_id)}" title="View ${escapeHTML(user.nickname)}'s profile">
      <span>${escapeHTML(user.nickname)}</span>
      <span class="queried-user-arrow" aria-hidden="true">↗</span>
    </a>
  `;
  result.hidden = false;
}

function initializeAdminPage() {
  if (!requireAuthentication()) return;

  document.querySelectorAll("[data-admin-unavailable]").forEach((button) => {
    button.addEventListener("click", () => showToast("This feature is currently unavailable."));
  });
}

async function initializeUserSearchPage() {
  if (!requireAuthentication()) return;

  const form = document.querySelector("[data-user-query-form]");
  const message = document.querySelector("#user-query-message");
  const result = document.querySelector("#user-query-result");
  const homeSelect = form.querySelector('[name="home"]');
  const professionOptions = form.querySelector("#profession-options");
  const submitButton = form.querySelector("button[type='submit']");
  populateSelect(homeSelect, HOME_OPTIONS);
  renderProfessionOptions(professionOptions);

  try {
    const users = await loadUsersForQuery();
    submitButton.disabled = false;
    form.addEventListener("input", clearQueryResult);
    form.addEventListener("change", clearQueryResult);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      message.classList.remove("is-success");
      result.hidden = true;

      const formData = new FormData(form);
      const nickname = String(formData.get("nickname") ?? "").trim();
      const gender = String(formData.get("gender") ?? "");
      const home = String(formData.get("home") ?? "");
      const job = String(formData.get("job") ?? "");
      const user = users.find((candidate) => (
        candidate.nickname.trim() === nickname
        && normalizeGender(candidate.gender) === gender
        && candidate.home === home
        && candidate.job === job
      ));

      if (!user) {
        message.textContent = "No users matched those details.";
        return;
      }

      try {
        unlockUser(user.id);
      } catch (error) {
        message.textContent = error.message;
        return;
      }

      message.textContent = "";
      message.classList.add("is-success");
      renderQueriedUser(user, result);
    });
  } catch (error) {
    message.textContent = error.message;
    form.querySelector("button[type='submit']").disabled = true;
  }
}

function clearQueryResult() {
  const message = document.querySelector("#user-query-message");
  const result = document.querySelector("#user-query-result");
  message.textContent = "";
  message.classList.remove("is-success");
  result.hidden = true;
}

const pageType = document.body.dataset.page;
if (pageType === "login") initializeLoginPage();
if (pageType === "home") initializeHomePage();
if (pageType === "post") initializePostPage();
if (pageType === "search") initializeSearchPage();
if (pageType === "admin") initializeAdminPage();
if (pageType === "user-search") initializeUserSearchPage();
