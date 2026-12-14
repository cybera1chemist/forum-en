(() => {
  const projectRoot = new URL("../../", document.currentScript.src);
  const navigationHost = document.querySelector("#site-navigation");
  const adminProfileRouteId = "c047b8e63a21";

  if (!navigationHost) {
    throw new Error("Navigation component host #site-navigation was not found.");
  }

  navigationHost.innerHTML = `
    <header class="site-header">
      <a class="brand" href="${projectRoot.href}" target="_self" aria-label="The Alchemist Forum home">
        <span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="brand-copy"><strong>The Alchemist Forum</strong></span>
      </a>
      <div class="account-menu">
        <button class="account-trigger" type="button" aria-expanded="false">
          <img src="${new URL("assets/images/rabbit_avatar.jpg", projectRoot).href}" alt="" data-profile-user-id="0" data-profile-route-id="${adminProfileRouteId}" title="View Cute Little Rabbit Baby's profile">
          <span class="account-name">[Administrator] Cute Little Rabbit Baby</span>
          <span class="chevron" aria-hidden="true">⌄</span>
        </button>
        <div class="account-dropdown">
          <a href="${new URL(`pages/user.html?u=${adminProfileRouteId}`, projectRoot).href}">Profile <span>↗</span></a>
          <a href="${new URL("pages/admin.html", projectRoot).href}">Admin Tools <span>↗</span></a>
          <button type="button" data-logout>Log Out <span>⇥</span></button>
        </div>
      </div>
    </header>
  `;

  const accountMenu = navigationHost.querySelector(".account-menu");
  const accountTrigger = navigationHost.querySelector(".account-trigger");

  accountTrigger.addEventListener("click", () => {
    const isOpen = accountMenu.classList.toggle("is-open");
    accountTrigger.setAttribute("aria-expanded", String(isOpen));
  });

  navigationHost.querySelector("[data-logout]").addEventListener("click", () => {
    localStorage.removeItem("alchemist-forum-authenticated");
    window.location.replace(new URL("pages/log_in.html", projectRoot).href);
  });

  navigationHost.querySelectorAll("[data-unavailable]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const toast = document.querySelector(".toast");
      if (!toast) return;

      toast.textContent = "This page is under construction. Check out the forum home page instead.";
      toast.classList.add("is-visible");
      window.clearTimeout(window.navigationToastTimeout);
      window.navigationToastTimeout = window.setTimeout(() => {
        toast.classList.remove("is-visible");
      }, 2600);
    });
  });
})();
