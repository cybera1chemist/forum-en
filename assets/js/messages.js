const MESSAGE_SHARED_LINK_URL = "https://cybera1chemist.github.io/palandu-en/";

function validateMessage(message, filename, usersByNickname) {
  if (
    !message
    || typeof message.speaker1 !== "string"
    || typeof message.speaker2 !== "string"
    || message.speaker1 === message.speaker2
    || !usersByNickname.has(message.speaker1)
    || !usersByNickname.has(message.speaker2)
    || !Array.isArray(message.dialogs)
  ) {
    throw new Error(`Message ${filename} has invalid participants or dialogue structure.`);
  }

  message.dialogs.forEach((dialog, index) => {
    if (
      !dialog
      || typeof dialog.time !== "string"
      || !Array.isArray(dialog.content)
      || dialog.content.length === 0
      || dialog.content.some((entry) => {
        if (!entry || typeof entry.content !== "string") return true;
        if (entry.type === "notice") return "speaker" in entry;
        if (entry.type === "link") {
          return ![message.speaker1, message.speaker2].includes(entry.speaker)
            || entry.content !== "[Shared link: Palandu]"
            || entry.link_text !== "[Shared link: Palandu]"
            || entry.href !== MESSAGE_SHARED_LINK_URL;
        }
        return entry.type !== undefined
          || ![message.speaker1, message.speaker2].includes(entry.speaker);
      })
    ) {
      throw new Error(`Dialogue ${index + 1} in message ${filename} has an invalid format.`);
    }
  });

  return {
    ...message,
    speaker1User: usersByNickname.get(message.speaker1),
    speaker2User: usersByNickname.get(message.speaker2)
  };
}

function renderMessageAvatar(user) {
  const profileAttributes = `data-profile-user-id="${Number(user.id)}" data-profile-route-id="${escapeHTML(user.route_id)}" title="View ${escapeHTML(user.nickname)}'s profile"`;
  const avatarUrl = user.avatar_path
    ? escapeHTML(new URL(user.avatar_path, projectRoot).href)
    : "";
  if (avatarUrl) {
    return `<img class="message-avatar" src="${avatarUrl}" alt="" ${profileAttributes}>`;
  }
  return `<span class="message-avatar message-avatar--fallback" aria-hidden="true" ${profileAttributes}>${escapeHTML(user.nickname.slice(0, 1))}</span>`;
}

function renderLockedMessageAvatar() {
  return '<span class="message-avatar message-avatar--locked" aria-hidden="true">?</span>';
}

function isConversationUnlocked(message, unlockedUsers) {
  return message.participants.every((participant) => (
    Number(participant.id) === 0 || unlockedUsers.has(Number(participant.id))
  ));
}

function renderConversation(message, viewerId) {
  const speaker1 = message.speaker1User;
  const speaker2 = message.speaker2User;
  const dialogs = message.dialogs.map((dialog) => {
    return `
      <section class="message-dialog">
        <h2 class="message-time">${escapeHTML(dialog.time)}</h2>
        <div class="message-dialog-list">
          ${dialog.content.map((entry) => {
            if (entry.type === "notice") {
              return `<p class="message-notice">${escapeHTML(entry.content)}</p>`;
            }

            const sender = entry.speaker === message.speaker1 ? speaker1 : speaker2;
            const isViewer = Number(sender.id) === viewerId;
            const content = entry.type === "link"
              ? `<a class="message-shared-link" href="${MESSAGE_SHARED_LINK_URL}">${escapeHTML(entry.link_text)}</a>`
              : formatPostText(entry.content);
            return `
              <article class="message-line${isViewer ? " message-line--right" : " message-line--left"}">
                ${renderMessageAvatar(sender)}
                <div class="message-bubble-wrap">
                  ${isViewer ? "" : `<span class="message-sender">${escapeHTML(sender.nickname)}</span>`}
                  <p class="message-bubble">${content}</p>
                </div>
              </article>
            `;
          }).join("")}
        </div>
      </section>
    `;
  }).join("");

  return `<article class="message-conversation">${dialogs}</article>`;
}

function renderConversationList(conversations, viewerId, selectedId, unlockedUsers) {
  return conversations.map((message) => {
    const otherSpeaker = message.participants.find((participant) => (
      Number(participant.id) !== viewerId
    ));
    const lastDialog = message.dialogs[message.dialogs.length - 1];
    const preview = lastDialog.content[lastDialog.content.length - 1].content;
    const otherSpeakerUnlocked = Number(otherSpeaker.id) === 0
      || unlockedUsers.has(Number(otherSpeaker.id));
    const displayName = otherSpeakerUnlocked ? otherSpeaker.nickname : "Unknown user";
    const avatar = otherSpeakerUnlocked
      ? renderMessageAvatar(otherSpeaker)
      : renderLockedMessageAvatar();
    const selected = message.id === selectedId;
    return `
      <button
        class="conversation-tab${selected ? " is-active" : ""}"
        type="button"
        role="tab"
        id="conversation-tab-${escapeHTML(message.id)}"
        aria-selected="${selected}"
        aria-controls="message-conversation-panel"
        data-message-id="${escapeHTML(message.id)}"
      >
        ${avatar}
        <span class="conversation-tab-copy">
          <strong>${escapeHTML(displayName)}</strong>
          <small>${escapeHTML(preview)}</small>
        </span>
      </button>
    `;
  }).join("");
}

function selectConversation(conversations, viewerId, messageId, unlockedUsers) {
  const conversation = conversations.find((message) => message.id === messageId);
  if (!conversation) return;

  document.querySelectorAll(".conversation-tab").forEach((tab) => {
    const selected = tab.dataset.messageId === messageId;
    tab.classList.toggle("is-active", selected);
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });

  const panel = document.querySelector("#message-conversation-panel");
  panel.innerHTML = isConversationUnlocked(conversation, unlockedUsers)
    ? renderConversation(conversation, viewerId)
    : '<div class="message-locked-placeholder">This conversation is locked.</div>';
  panel.setAttribute("aria-labelledby", `conversation-tab-${messageId}`);
  panel.scrollTop = panel.scrollHeight;

  const url = new URL(window.location.href);
  url.searchParams.set("m", messageId);
  window.history.replaceState(null, "", url.href);
}

async function initializeMessagesPage() {
  if (!requireAuthentication()) return;

  const target = document.querySelector("#messages-content");
  const userRouteId = new URLSearchParams(window.location.search).get("u");
  if (!/^[\da-f]{12}$/i.test(userRouteId ?? "")) {
    target.innerHTML = '<div class="error-row">No valid user specified. <a href="../index.html">Return to the forum home page</a></div>';
    return;
  }

  try {
    const [userConfig, messageIndex] = await Promise.all([
      fetchJson(new URL("configs/users.json", projectRoot), "User profiles"),
      fetchJson(new URL("texts/messages/index.json", projectRoot), "Message index")
    ]);
    if (!userConfig || typeof userConfig !== "object" || Array.isArray(userConfig)) {
      throw new Error("Invalid user profile data: expected an object.");
    }
    if (!messageIndex || typeof messageIndex !== "object" || Array.isArray(messageIndex)) {
      throw new Error("Invalid message index: expected an object.");
    }

    const usersByNickname = new Map(
      Object.values(userConfig).map((user) => [user.nickname, user])
    );
    const user = Object.values(userConfig).find((candidate) => candidate.route_id === userRouteId);
    if (!user) throw new Error("User not found.");
    const viewerId = Number(user.id);
    if (!Number.isInteger(viewerId) || viewerId < 0) {
      throw new Error("Invalid user profile: user ID is invalid.");
    }

    if (viewerId === 0) {
      target.innerHTML = `
        <section class="messages-empty">
          <h1>Administrator's Messages</h1>
          <p>Your inbox is empty.</p>
        </section>
      `;
      return;
    }

    const entries = Object.entries(messageIndex);
    if (entries.some(([messageId, filename]) => (
      !/^[\da-f]{12}$/i.test(messageId)
      || typeof filename !== "string"
      || !/^msg-[\da-z-]+\.json$/i.test(filename)
    ))) {
      throw new Error("Invalid message index: ID or filename format is invalid.");
    }

    const conversations = await Promise.all(entries.map(async ([id, filename]) => {
      const rawMessage = await fetchJson(
        new URL(`texts/messages/${encodeURIComponent(filename)}`, projectRoot),
        `Message ${filename}`
      );
      const message = validateMessage(rawMessage, filename, usersByNickname);
      return {
        id,
        ...message,
        participants: [message.speaker1User, message.speaker2User]
      };
    }));

    const userConversations = conversations.filter((message) => (
      message.participants.some((participant) => Number(participant.id) === viewerId)
    ));
    const unlockedUsers = getUnlockedUserIds();

    if (userConversations.length === 0) {
      target.innerHTML = `
        <section class="messages-empty">
          <h1>${escapeHTML(user.nickname)}'s Messages</h1>
          <p>There are no conversations to display yet.</p>
          <a class="message-back-link" href="user.html?u=${encodeURIComponent(user.route_id)}">Back to profile</a>
        </section>
      `;
      return;
    }

    const requestedMessageId = new URLSearchParams(window.location.search).get("m");
    const requestedConversation = userConversations.find((message) => (
      message.id === requestedMessageId
    ));
    const selectedMessageId = requestedConversation
      && isConversationUnlocked(requestedConversation, unlockedUsers)
      ? requestedMessageId
      : userConversations.find((message) => (
        isConversationUnlocked(message, unlockedUsers)
      ))?.id ?? userConversations[0].id;
    target.innerHTML = `
      <header class="messages-page-heading">
        <div>
          <h1>${escapeHTML(user.nickname)}'s Messages</h1>
        </div>
        <a class="message-back-link" href="user.html?u=${encodeURIComponent(user.route_id)}" target="_self">Back to profile</a>
      </header>
      <div class="messages-inbox-layout">
        <aside class="conversation-sidebar">
          <h2>Conversations</h2>
          <div class="conversation-tabs" role="tablist" aria-label="Choose a conversation">
            ${renderConversationList(userConversations, viewerId, selectedMessageId, unlockedUsers)}
          </div>
        </aside>
        <section
          id="message-conversation-panel"
          class="message-conversation-panel"
          role="tabpanel"
          aria-live="polite"
        ></section>
      </div>
    `;
    target.querySelectorAll(".conversation-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        selectConversation(userConversations, viewerId, tab.dataset.messageId, unlockedUsers);
      });
    });
    selectConversation(userConversations, viewerId, selectedMessageId, unlockedUsers);
    document.title = `${user.nickname}'s Messages — The Alchemist Forum`;
  } catch (error) {
    target.innerHTML = `<div class="error-row">${escapeHTML(error.message)}<br><a href="user.html?u=${encodeURIComponent(userRouteId)}">Back to profile</a></div>`;
  }
}

initializeMessagesPage();
