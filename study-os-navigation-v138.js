/* Study OS v138 — separate management workspace; cloud account/sync remains its own panel. */
(() => {
  "use strict";
  if (window.__studyOSNavigationV138) return;
  window.__studyOSNavigationV138 = true;
  const byId = id => document.getElementById(id);
  const api = window.StudyOSCloudV108;
  if (!api || typeof api.openAdminConsole !== "function") return;

  let workspace;
  function ensureWorkspace() {
    if (workspace) return workspace;
    workspace = document.createElement("section");
    workspace.id = "sosManagementWorkspace";
    workspace.hidden = true;
    workspace.setAttribute("role", "dialog");
    workspace.setAttribute("aria-modal", "true");
    workspace.setAttribute("aria-labelledby", "v138ManagementTitle");
    workspace.innerHTML =
      '<div class="v138-management-shell">' +
        '<header class="v138-management-head"><div><h2 id="v138ManagementTitle">مدیریت سامانه</h2><p>حساب‌ها، درخواست‌های عضویت، سطح دسترسی و دستگاه‌های متصل</p></div><button class="v138-management-close" type="button" aria-label="بستن">×</button></header>' +
        '<div class="v138-management-access" id="v138ManagementAccess" hidden></div>' +
        '<div id="v138ManagementAdminMount"></div>' +
        '<div class="v138-management-footer"><button id="v138ManagementCloudLink" type="button">رفتن به فضای ابری و ورود به حساب</button></div>' +
      '</div>';
    document.body.appendChild(workspace);
    workspace.querySelector(".v138-management-close").addEventListener("click", closeWorkspace);
    workspace.addEventListener("click", event => { if (event.target === workspace) closeWorkspace(); });
    byId("v138ManagementCloudLink").addEventListener("click", () => {
      closeWorkspace();
      api.openCloudPanel();
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && workspace && !workspace.hidden) closeWorkspace();
    });
    const panel = byId("sosCloudAdminPanel");
    if (panel && panel.parentElement !== byId("v138ManagementAdminMount")) {
      byId("v138ManagementAdminMount").appendChild(panel);
    }
    return workspace;
  }
  function closeWorkspace() {
    if (workspace) workspace.hidden = true;
  }
  const originalOpenAdmin = api.openAdminConsole.bind(api);
  api.openAdminConsole = function () {
    const result = originalOpenAdmin();
    const page = ensureWorkspace();
    const panel = byId("sosCloudAdminPanel");
    const note = byId("sosCloudNote");
    const access = byId("v138ManagementAccess");
    if (panel && !panel.hidden) {
      access.hidden = true;
      panel.hidden = false;
    } else {
      access.hidden = false;
      access.textContent = note && note.textContent
        ? note.textContent
        : "برای مشاهده بخش مدیریت، ابتدا با حساب مدیر اصلی وارد شو. ورود از بخش فضای ابری انجام می‌شود.";
    }
    page.hidden = false;
    const cloudClose = byId("sosCloudClose");
    if (cloudClose) cloudClose.click();
    page.querySelector(".v138-management-close").focus({preventScroll:true});
    return result;
  };
})();
