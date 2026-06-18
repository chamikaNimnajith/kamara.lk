// ==========================================================================
// APPLICATION STATE
// ==========================================================================

let state = {
  notices: [],
  favorites: [],
  users: [],
  currentUser: null,
  activeView: "explore", // explore, favorites, my-notices
  theme: "light",
  filters: {
    search: "",
    type: "all",
    hub: "all",
    maxPrice: 60000,
    gender: "all",
    amenities: []
  },
  currentFormTab: "tab-basics",
  selectedImagePreset: "",
  activeNoticeId: null // Stores notice currently open in details view
};

// ==========================================================================
// INITIALIZATION
// ==========================================================================

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initData();
  setupEventListeners();
  updateAuthHeader();
  renderPresets();
  renderNotices();
  updateStats();
  
  // Initialize Lucide icons
  lucide.createIcons();
});

// Load theme from localStorage or system preference
function initTheme() {
  const savedTheme = localStorage.getItem("kamara_theme");
  if (savedTheme) {
    state.theme = savedTheme;
  } else {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    state.theme = prefersDark ? "dark" : "light";
  }
  document.documentElement.setAttribute("data-theme", state.theme);
}

// Load notices, favorites, users, and session from localStorage
function initData() {
  // 1. Users
  const savedUsers = localStorage.getItem("kamara_users");
  if (savedUsers) {
    state.users = JSON.parse(savedUsers);
  } else {
    state.users = [];
    localStorage.setItem("kamara_users", JSON.stringify(state.users));
  }

  // 2. Active Session
  const savedSession = localStorage.getItem("kamara_current_user");
  if (savedSession) {
    state.currentUser = JSON.parse(savedSession);
  } else {
    state.currentUser = null;
  }

  // 3. Notices (Migrate/Initialize)
  const savedNotices = localStorage.getItem("kamara_notices");
  if (savedNotices) {
    const parsed = JSON.parse(savedNotices);
    // Ensure comments, author, and multiple images exist on every notice
    parsed.forEach(n => {
      if (!n.comments) n.comments = [];
      n.comments.forEach(c => {
        if (!c.replies) c.replies = [];
      });
      if (!n.author) n.author = n.isSeed ? "system" : "anonymous";
      if (!n.images || n.images.length === 0) {
        const others = PRESET_IMAGES.filter(img => img.url !== n.image).map(img => img.url);
        n.images = [n.image, ...others.slice(0, 2)];
      }
    });
    state.notices = parsed;
  } else {
    // Inject comments & author into seed listings (Threaded Ranjan -> Mrs. Jayasinghe reply)
    const seedData = INITIAL_NOTICES.map(notice => ({
      ...notice,
      author: "system",
      comments: [
        {
          id: "comment-seed-1",
          author: "Ranjan",
          text: "Is water supply available 24 hours?",
          createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          replies: [
            {
              id: "reply-seed-1",
              author: "Mrs. Jayasinghe",
              text: "Yes, there is an overhead water tank, so 24/7 water is fully available.",
              createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
            }
          ]
        }
      ]
    }));
    state.notices = seedData;
    localStorage.setItem("kamara_notices", JSON.stringify(state.notices));
  }

  // 4. Favorites
  const savedFavs = localStorage.getItem("kamara_favorites");
  if (savedFavs) {
    state.favorites = JSON.parse(savedFavs);
  } else {
    state.favorites = [];
    localStorage.setItem("kamara_favorites", JSON.stringify(state.favorites));
  }
}

// Save notices to localStorage
function saveNotices() {
  localStorage.setItem("kamara_notices", JSON.stringify(state.notices));
  updateStats();
}

// Save favorites to localStorage
function saveFavorites() {
  localStorage.setItem("kamara_favorites", JSON.stringify(state.favorites));
  updateStats();
}

// Save users registry to localStorage
function saveUsers() {
  localStorage.setItem("kamara_users", JSON.stringify(state.users));
}

// Update badges on navigation links
function updateStats() {
  const myNoticesCount = state.notices.filter(n => !n.isSeed && state.currentUser && n.author === state.currentUser.username).length;
  const favoritesCount = state.favorites.length;

  document.getElementById("fav-count").textContent = favoritesCount;
  document.getElementById("fav-count-mobile").textContent = favoritesCount;
  
  document.getElementById("my-count").textContent = myNoticesCount;
  document.getElementById("my-count-mobile").textContent = myNoticesCount;
}

// Update navigation header session widgets
function updateAuthHeader() {
  const loginBtn = document.getElementById("btn-login-trigger");
  const profileWidget = document.getElementById("user-profile-widget");
  const greeting = document.getElementById("user-greeting");

  if (state.currentUser) {
    loginBtn.classList.add("hidden");
    profileWidget.classList.remove("hidden");
    greeting.textContent = `Hi, ${state.currentUser.username}`;
  } else {
    loginBtn.classList.remove("hidden");
    profileWidget.classList.add("hidden");
    greeting.textContent = "";
  }
  updateStats();
}

// ==========================================================================
// EVENT LISTENERS SETUP
// ==========================================================================

function setupEventListeners() {
  // Navigation Links
  const navLinks = document.querySelectorAll(".nav-link, .mobile-nav-link, .footer-nav-link");
  navLinks.forEach(link => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const targetView = link.getAttribute("data-view");
      if (targetView) {
        switchView(targetView);
      }
    });
  });

  // Logo Click -> Go to Explore
  document.getElementById("nav-logo").addEventListener("click", () => {
    switchView("explore");
  });

  // Theme Toggle
  document.getElementById("theme-toggle").addEventListener("click", () => {
    state.theme = state.theme === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.theme);
    localStorage.setItem("kamara_theme", state.theme);
    showToast(`Switched to ${state.theme} mode`, "info");
  });

  // Authentication Triggers
  document.getElementById("btn-login-trigger").addEventListener("click", () => {
    openAuthModal("login");
  });

  document.getElementById("btn-logout").addEventListener("click", () => {
    state.currentUser = null;
    localStorage.removeItem("kamara_current_user");
    updateAuthHeader();
    showToast("Logged out successfully", "info");
    
    // If user is currently looking at 'My Notices', switch back to Explore
    if (state.activeView === "my-notices") {
      switchView("explore");
    } else {
      renderNotices();
    }
  });

  // Auth modal tabs
  const loginTab = document.getElementById("auth-login-tab");
  const signupTab = document.getElementById("auth-signup-tab");
  const loginForm = document.getElementById("login-form");
  const signupForm = document.getElementById("signup-form");

  loginTab.addEventListener("click", () => {
    loginTab.classList.add("active");
    signupTab.classList.remove("active");
    loginForm.classList.remove("hidden");
    signupForm.classList.add("hidden");
  });

  signupTab.addEventListener("click", () => {
    signupTab.classList.add("active");
    loginTab.classList.remove("active");
    signupForm.classList.remove("hidden");
    loginForm.classList.add("hidden");
  });

  // Auth Form Submissions
  loginForm.addEventListener("submit", handleLoginSubmit);
  signupForm.addEventListener("submit", handleSignupSubmit);

  // Post Notice Modal Action (Guarded)
  document.getElementById("btn-post-notice").addEventListener("click", () => {
    if (!state.currentUser) {
      showToast("Please log in or sign up to publish a notice", "error");
      openAuthModal("login");
    } else {
      openPostModal();
    }
  });

  document.getElementById("mobile-btn-post").addEventListener("click", () => {
    if (!state.currentUser) {
      showToast("Please log in or sign up to publish a notice", "error");
      openAuthModal("login");
    } else {
      openPostModal();
    }
  });

  // Close modals
  const closeBtns = document.querySelectorAll("[data-close]");
  closeBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      const modalId = btn.getAttribute("data-close");
      closeModal(modalId);
    });
  });

  // Form step navigation (Post wizard)
  document.getElementById("btn-next-tab").addEventListener("click", nextFormTab);
  document.getElementById("btn-prev-tab").addEventListener("click", prevFormTab);
  
  const formTabBtns = document.querySelectorAll(".form-tab-btn");
  formTabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      const targetTab = btn.getAttribute("data-tab");
      switchFormTab(targetTab);
    });
  });

  // Media picker mode toggles
  document.getElementById("mode-presets").addEventListener("click", () => switchMediaMode("presets"));
  document.getElementById("mode-upload").addEventListener("click", () => switchMediaMode("upload"));
  document.getElementById("mode-url").addEventListener("click", () => switchMediaMode("url"));

  // File Upload listener
  const fileInput = document.getElementById("form-image-file");
  fileInput.addEventListener("change", handleFileUpload);
  
  document.getElementById("btn-remove-upload").addEventListener("click", () => {
    fileInput.value = "";
    document.getElementById("upload-preview-container").classList.add("hidden");
    showToast("Uploaded photo removed", "info");
  });

  // Form Submission
  const noticeForm = document.getElementById("notice-form");
  noticeForm.addEventListener("submit", handleFormSubmit);

  // Search & Filter Interactions
  const searchInput = document.getElementById("search-input");
  searchInput.addEventListener("input", (e) => {
    state.filters.search = e.target.value;
    renderNotices();
  });

  // Hub Select (Hero Search)
  const hubSelect = document.getElementById("hub-select");
  hubSelect.addEventListener("change", (e) => {
    state.filters.hub = e.target.value;
    renderNotices();
  });

  // Sidebar Property Type
  const typeSelectSidebar = document.getElementById("type-select-sidebar");
  typeSelectSidebar.addEventListener("change", (e) => {
    state.filters.type = e.target.value;
    renderNotices();
  });

  // Search bar trigger button
  document.getElementById("search-trigger-btn").addEventListener("click", () => {
    renderNotices();
    showToast("Search filters applied!", "success");
  });

  // Price range slider (LKR)
  const priceSlider = document.getElementById("price-slider");
  const priceDisplay = document.getElementById("price-value");
  priceSlider.addEventListener("input", (e) => {
    state.filters.maxPrice = parseInt(e.target.value, 10);
    priceDisplay.textContent = `Rs. ${state.filters.maxPrice.toLocaleString()}`;
    renderNotices();
  });

  // Gender preference segmented control
  const genderFilterContainer = document.getElementById("gender-filter");
  const genderSegments = genderFilterContainer.querySelectorAll(".segment");
  genderSegments.forEach(segment => {
    segment.addEventListener("click", () => {
      genderSegments.forEach(s => s.classList.remove("active"));
      segment.classList.add("active");
      state.filters.gender = segment.getAttribute("data-value");
      renderNotices();
    });
  });

  // Amenities filters
  const amenityCheckboxes = document.querySelectorAll('input[name="amenity-filter"]');
  amenityCheckboxes.forEach(cb => {
    cb.addEventListener("change", () => {
      const selected = [];
      amenityCheckboxes.forEach(c => {
        if (c.checked) selected.push(c.value);
      });
      state.filters.amenities = selected;
      renderNotices();
    });
  });

  // Reset Filters
  const resetBtn = document.getElementById("btn-reset-filters");
  resetBtn.addEventListener("click", resetAllFilters);
  document.getElementById("empty-action-btn").addEventListener("click", resetAllFilters);

  // Sorting
  document.getElementById("sort-select").addEventListener("change", renderNotices);

  // Mobile Filters Drawer
  const mobileFilterBtn = document.getElementById("mobile-filter-trigger");
  const filterDrawer = document.getElementById("mobile-filter-drawer");
  const drawerCloseBtn = document.getElementById("close-drawer-btn");
  const drawerApplyBtn = document.getElementById("drawer-apply-btn");
  const drawerResetBtn = document.getElementById("drawer-reset-btn");
  const drawerBody = document.getElementById("drawer-body-container");
  const sidebarWrapper = document.querySelector(".sidebar-sticky-wrapper");

  mobileFilterBtn.addEventListener("click", () => {
    drawerBody.appendChild(sidebarWrapper);
    filterDrawer.classList.remove("hidden");
  });

  const closeDrawerFunc = () => {
    const aside = document.getElementById("sidebar-filters");
    aside.appendChild(sidebarWrapper);
    filterDrawer.classList.add("hidden");
  };

  drawerCloseBtn.addEventListener("click", closeDrawerFunc);
  drawerApplyBtn.addEventListener("click", () => {
    renderNotices();
    closeDrawerFunc();
    showToast("Filters applied", "success");
  });
  drawerResetBtn.addEventListener("click", () => {
    resetAllFilters();
    showToast("Filters reset", "info");
  });

  // Popular search tags click
  const quickTags = document.querySelectorAll(".quick-tag");
  quickTags.forEach(tag => {
    tag.addEventListener("click", () => {
      const tagVal = tag.getAttribute("data-tag");
      
      if (tagVal === "girls" || tagVal === "boys") {
        genderSegments.forEach(s => {
          if (s.getAttribute("data-value") === tagVal) s.classList.add("active");
          else s.classList.remove("active");
        });
        state.filters.gender = tagVal;
      } else if (tagVal === "annex") {
        typeSelectSidebar.value = "annex";
        state.filters.type = "annex";
      } else {
        hubSelect.value = tagVal;
        state.filters.hub = tagVal;
      }
      
      renderNotices();
      showToast(`Filtered by "${tag.textContent}"`, "success");
    });
  });

  // Landlord message quick form
  const msgForm = document.getElementById("landlord-msg-form");
  msgForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("landlord-msg-input");
    if (!state.currentUser) {
      showToast("Please log in first to message the landlord.", "error");
      openAuthModal("login");
      return;
    }
    if (input.value.trim()) {
      showToast("Message sent to landlord successfully!", "success");
      input.value = "";
    }
  });

  // Discussion / Comments Submit Form
  const commentForm = document.getElementById("comment-post-form");
  commentForm.addEventListener("submit", handleCommentSubmit);

  // Delegation for Comment Replies
  const commentsList = document.getElementById("comments-list");
  commentsList.addEventListener("click", (e) => {
    // 1. Reply Toggle Button Clicked
    const replyTrigger = e.target.closest(".btn-reply-trigger");
    if (replyTrigger) {
      const commentId = replyTrigger.getAttribute("data-comment-id");
      if (!state.currentUser) {
        showToast("Please log in first to reply to comments.", "error");
        openAuthModal("login");
        return;
      }
      const replyForm = document.getElementById(`reply-form-${commentId}`);
      if (replyForm) {
        replyForm.classList.toggle("hidden");
        if (!replyForm.classList.contains("hidden")) {
          const input = document.getElementById(`reply-input-${commentId}`);
          if (input) input.focus();
        }
      }
      return;
    }

    // 2. Submit Reply Button Clicked
    const submitReplyBtn = e.target.closest(".btn-submit-reply");
    if (submitReplyBtn) {
      const commentId = submitReplyBtn.getAttribute("data-comment-id");
      if (!state.currentUser) {
        showToast("Please log in first to reply to comments.", "error");
        openAuthModal("login");
        return;
      }
      const input = document.getElementById(`reply-input-${commentId}`);
      const text = input ? input.value.trim() : "";
      if (!text) return;

      const notice = state.notices.find(n => n.id === state.activeNoticeId);
      if (!notice) return;

      const comment = notice.comments.find(c => c.id === commentId);
      if (!comment) return;

      if (!comment.replies) comment.replies = [];
      comment.replies.push({
        id: "reply-" + Date.now(),
        author: state.currentUser.username,
        text: text,
        createdAt: new Date().toISOString()
      });

      saveNotices();
      renderCommentsList(notice);
      showToast("Reply posted successfully!", "success");
    }
  });

  commentsList.addEventListener("keypress", (e) => {
    if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.id.startsWith("reply-input-")) {
      const commentId = e.target.id.replace("reply-input-", "");
      if (!state.currentUser) {
        showToast("Please log in first to reply to comments.", "error");
        openAuthModal("login");
        return;
      }
      const text = e.target.value.trim();
      if (!text) return;

      const notice = state.notices.find(n => n.id === state.activeNoticeId);
      if (!notice) return;

      const comment = notice.comments.find(c => c.id === commentId);
      if (!comment) return;

      if (!comment.replies) comment.replies = [];
      comment.replies.push({
        id: "reply-" + Date.now(),
        author: state.currentUser.username,
        text: text,
        createdAt: new Date().toISOString()
      });

      saveNotices();
      renderCommentsList(notice);
      showToast("Reply posted successfully!", "success");
    }
  });
}

function resetAllFilters() {
  state.filters = {
    search: "",
    type: "all",
    hub: "all",
    maxPrice: 60000,
    gender: "all",
    amenities: []
  };

  // Reset UI inputs
  document.getElementById("search-input").value = "";
  document.getElementById("hub-select").value = "all";
  document.getElementById("type-select-sidebar").value = "all";
  
  const priceSlider = document.getElementById("price-slider");
  priceSlider.value = 60000;
  document.getElementById("price-value").textContent = "Rs. 60,000";

  const genderSegments = document.getElementById("gender-filter").querySelectorAll(".segment");
  genderSegments.forEach((s, idx) => {
    if (idx === 0) s.classList.add("active");
    else s.classList.remove("active");
  });

  document.querySelectorAll('input[name="amenity-filter"]').forEach(cb => {
    cb.checked = false;
  });

  renderNotices();
  showToast("All filters cleared", "info");
}

// ==========================================================================
// NAVIGATION / VIEW ROUTER
// ==========================================================================

function switchView(viewName) {
  state.activeView = viewName;

  // Update nav UI active states
  const allNavs = document.querySelectorAll(".nav-link, .mobile-nav-link");
  allNavs.forEach(link => {
    if (link.getAttribute("data-view") === viewName) {
      link.classList.add("active");
    } else {
      link.classList.remove("active");
    }
  });

  // Customize headers & banners based on views
  const viewTitle = document.getElementById("view-title");
  const viewSubtitle = document.getElementById("view-subtitle");
  const heroBanner = document.getElementById("hero-banner");
  const sidebar = document.getElementById("sidebar-filters");

  if (viewName === "explore") {
    viewTitle.textContent = "Explore Boarding Options";
    viewSubtitle.textContent = "Search for bodims, rooms, and annexes across Sri Lanka.";
    heroBanner.classList.remove("hidden");
    sidebar.classList.remove("hidden");
    document.querySelector(".content-grid").style.gridTemplateColumns = "";
  } else {
    heroBanner.classList.add("hidden");
    sidebar.classList.add("hidden");
    document.querySelector(".content-grid").style.gridTemplateColumns = "1fr"; // Full width

    if (viewName === "favorites") {
      viewTitle.textContent = "My Bookmarked Rooms";
      viewSubtitle.textContent = "Your saved room listings.";
    } else if (viewName === "my-notices") {
      viewTitle.textContent = "My Posted Adverts";
      viewSubtitle.textContent = "Manage, edit, or delete your published notices.";
    }
  }

  window.scrollTo(0, 0);
  renderNotices();
}

// ==========================================================================
// MODAL CONTROLS
// ==========================================================================

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden"; // Disable background scrolling
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  modal.classList.add("hidden");
  document.body.style.overflow = ""; // Restore scrolling
  
  if (modalId === "notice-modal") {
    resetPostForm();
  }
}

// ==========================================================================
// AUTHENTICATION MODAL FLOWS
// ==========================================================================

function openAuthModal(mode = "login") {
  const loginTab = document.getElementById("auth-login-tab");
  const signupTab = document.getElementById("auth-signup-tab");
  const loginForm = document.getElementById("login-form");
  const signupForm = document.getElementById("signup-form");

  loginForm.reset();
  signupForm.reset();

  if (mode === "login") {
    loginTab.click();
  } else {
    signupTab.click();
  }

  openModal("auth-modal");
  lucide.createIcons();
}

function handleLoginSubmit(e) {
  e.preventDefault();
  const usernameInput = document.getElementById("login-username").value.trim();
  const passwordInput = document.getElementById("login-password").value;

  const matchedUser = state.users.find(u => u.username.toLowerCase() === usernameInput.toLowerCase() && u.password === passwordInput);
  
  if (matchedUser) {
    state.currentUser = {
      username: matchedUser.username,
      email: matchedUser.email
    };
    localStorage.setItem("kamara_current_user", JSON.stringify(state.currentUser));
    updateAuthHeader();
    closeModal("auth-modal");
    renderNotices();
    showToast(`Welcome back, ${state.currentUser.username}!`, "success");
  } else {
    showToast("Invalid username or password.", "error");
  }
}

function handleSignupSubmit(e) {
  e.preventDefault();
  const usernameInput = document.getElementById("signup-username").value.trim();
  const emailInput = document.getElementById("signup-email").value.trim();
  const passwordInput = document.getElementById("signup-password").value;

  if (usernameInput.length < 3) {
    showToast("Username must be at least 3 characters.", "error");
    return;
  }

  if (passwordInput.length < 6) {
    showToast("Password must be at least 6 characters.", "error");
    return;
  }

  // Check if username taken
  const exists = state.users.some(u => u.username.toLowerCase() === usernameInput.toLowerCase());
  if (exists) {
    showToast("This username is already registered.", "error");
    return;
  }

  const newUser = {
    username: usernameInput,
    email: emailInput,
    password: passwordInput
  };

  state.users.push(newUser);
  saveUsers();

  state.currentUser = {
    username: newUser.username,
    email: newUser.email
  };
  localStorage.setItem("kamara_current_user", JSON.stringify(state.currentUser));

  updateAuthHeader();
  closeModal("auth-modal");
  renderNotices();
  showToast(`Account created! Logged in as ${state.currentUser.username}`, "success");
}

// ==========================================================================
// POST / EDIT NOTICE MULTI-STEP WIZARD
// ==========================================================================

function openPostModal(noticeId = null) {
  const formTitle = document.getElementById("modal-form-title");
  const submitBtn = document.getElementById("btn-submit-form");
  const noticeEditId = document.getElementById("notice-edit-id");

  resetPostForm();

  if (noticeId) {
    // EDIT MODE
    const notice = state.notices.find(n => n.id === noticeId);
    if (!notice) return;

    // Guard edit rights
    if (notice.isSeed || notice.author !== state.currentUser.username) {
      showToast("You are not authorized to edit this listing.", "error");
      return;
    }

    formTitle.innerHTML = `<i data-lucide="edit" class="modal-header-icon"></i> Edit Notice`;
    submitBtn.textContent = "Save Changes";
    noticeEditId.value = noticeId;

    // Populate fields
    document.getElementById("form-title").value = notice.title;
    document.getElementById("form-type").value = notice.type;
    document.getElementById("form-rent").value = notice.rent;
    document.getElementById("form-gender").value = notice.gender;
    document.getElementById("form-keymoney").value = notice.keyMoney;
    document.getElementById("form-location").value = notice.location;
    document.getElementById("form-description").value = notice.description;
    
    document.getElementById("form-hub").value = notice.hub || "none";
    document.getElementById("form-bedrooms").value = notice.bedrooms;
    document.getElementById("form-bathrooms").value = notice.bathrooms;

    notice.amenities.forEach(amenity => {
      const cb = document.querySelector(`input[name="form-amenity"][value="${amenity}"]`);
      if (cb) cb.checked = true;
    });

    document.getElementById("form-contact-name").value = notice.contactName;
    document.getElementById("form-contact-phone").value = notice.contactPhone;
    document.getElementById("form-contact-email").value = notice.contactEmail;

    if (notice.image.startsWith("data:image")) {
      switchMediaMode("upload");
      document.getElementById("upload-preview-container").classList.remove("hidden");
      document.getElementById("upload-preview-img").src = notice.image;
    } else if (PRESET_IMAGES.some(p => p.url === notice.image)) {
      switchMediaMode("presets");
      const presetUrlInput = document.getElementById("form-image-preset-url");
      presetUrlInput.value = notice.image;
      state.selectedImagePreset = notice.image;
      
      const grids = document.querySelectorAll(".preset-img-item");
      grids.forEach(g => {
        if (g.querySelector("img").src === notice.image) {
          g.classList.add("selected");
        }
      });
    } else {
      switchMediaMode("url");
      document.getElementById("form-image-url").value = notice.image;
    }
  } else {
    // POST MODE
    formTitle.innerHTML = `<i data-lucide="plus-circle" class="modal-header-icon"></i> Post a Notice`;
    submitBtn.textContent = "Publish Notice";
    noticeEditId.value = "";
    
    const firstPreset = PRESET_IMAGES[0].url;
    document.getElementById("form-image-preset-url").value = firstPreset;
    state.selectedImagePreset = firstPreset;
  }

  switchFormTab("tab-basics");
  openModal("notice-modal");
  lucide.createIcons();
}

function resetPostForm() {
  document.getElementById("notice-form").reset();
  document.querySelectorAll(".form-group").forEach(g => g.classList.remove("invalid"));
  document.getElementById("notice-edit-id").value = "";
  
  document.getElementById("upload-preview-container").classList.add("hidden");
  document.getElementById("upload-preview-img").src = "#";
  document.getElementById("form-image-file").value = "";
  document.querySelectorAll(".preset-img-item").forEach(p => p.classList.remove("selected"));
  state.selectedImagePreset = "";
  
  switchMediaMode("presets");
}

function switchFormTab(tabId) {
  state.currentFormTab = tabId;

  const tabBtns = document.querySelectorAll(".form-tab-btn");
  tabBtns.forEach(btn => {
    if (btn.getAttribute("data-tab") === tabId) btn.classList.add("active");
    else btn.classList.remove("active");
  });

  const tabContents = document.querySelectorAll(".form-tab-content");
  tabContents.forEach(content => {
    if (content.id === tabId) content.classList.remove("hidden");
    else content.classList.add("hidden");
  });

  const prevBtn = document.getElementById("btn-prev-tab");
  const nextBtn = document.getElementById("btn-next-tab");
  const submitBtn = document.getElementById("btn-submit-form");

  if (tabId === "tab-basics") {
    prevBtn.classList.add("hidden");
    nextBtn.classList.remove("hidden");
    submitBtn.classList.add("hidden");
  } else if (tabId === "tab-details") {
    prevBtn.classList.remove("hidden");
    nextBtn.classList.remove("hidden");
    submitBtn.classList.add("hidden");
  } else if (tabId === "tab-media") {
    prevBtn.classList.remove("hidden");
    nextBtn.classList.add("hidden");
    submitBtn.classList.remove("hidden");
  }
}

function validateFormTab(tabId) {
  let isValid = true;

  if (tabId === "tab-basics") {
    const title = document.getElementById("form-title");
    const type = document.getElementById("form-type");
    const rent = document.getElementById("form-rent");
    const gender = document.getElementById("form-gender");
    const location = document.getElementById("form-location");
    const desc = document.getElementById("form-description");

    if (title.value.trim().length < 8) {
      title.parentElement.classList.add("invalid");
      isValid = false;
    } else {
      title.parentElement.classList.remove("invalid");
    }

    if (!type.value) {
      type.parentElement.classList.add("invalid");
      isValid = false;
    } else {
      type.parentElement.classList.remove("invalid");
    }

    if (!rent.value || parseFloat(rent.value) < 1000) {
      rent.parentElement.classList.add("invalid");
      isValid = false;
    } else {
      rent.parentElement.classList.remove("invalid");
    }

    if (!gender.value) {
      gender.parentElement.classList.add("invalid");
      isValid = false;
    } else {
      gender.parentElement.classList.remove("invalid");
    }

    if (location.value.trim().length < 4) {
      location.parentElement.classList.add("invalid");
      isValid = false;
    } else {
      location.parentElement.classList.remove("invalid");
    }

    if (desc.value.trim().length < 20) {
      desc.parentElement.classList.add("invalid");
      isValid = false;
    } else {
      desc.parentElement.classList.remove("invalid");
    }
  } else if (tabId === "tab-media") {
    const name = document.getElementById("form-contact-name");
    const phone = document.getElementById("form-contact-phone");
    const email = document.getElementById("form-contact-email");

    if (name.value.trim().length < 2) {
      name.parentElement.classList.add("invalid");
      isValid = false;
    } else {
      name.parentElement.classList.remove("invalid");
    }

    const phoneRegex = /^(?:\+94|0)[1-9][0-9]{8}$/;
    if (!phoneRegex.test(phone.value.trim().replace(/\s/g, ""))) {
      phone.parentElement.classList.add("invalid");
      isValid = false;
    } else {
      phone.parentElement.classList.remove("invalid");
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.value.trim())) {
      email.parentElement.classList.add("invalid");
      isValid = false;
    } else {
      email.parentElement.classList.remove("invalid");
    }
  }

  return isValid;
}

function nextFormTab() {
  if (state.currentFormTab === "tab-basics") {
    if (validateFormTab("tab-basics")) {
      switchFormTab("tab-details");
    } else {
      showToast("Please fix the validation errors on this page.", "error");
    }
  } else if (state.currentFormTab === "tab-details") {
    switchFormTab("tab-media");
  }
}

function prevFormTab() {
  if (state.currentFormTab === "tab-details") {
    switchFormTab("tab-basics");
  } else if (state.currentFormTab === "tab-media") {
    switchFormTab("tab-details");
  }
}

function switchMediaMode(mode) {
  const btns = document.querySelectorAll(".media-selector-modes .mode-btn");
  btns.forEach(btn => {
    if (btn.id === `mode-${mode}`) btn.classList.add("active");
    else btn.classList.remove("active");
  });

  const panels = document.querySelectorAll(".media-content-panel");
  panels.forEach(panel => {
    if (panel.id === `panel-${mode}`) panel.classList.remove("hidden");
    else panel.classList.add("hidden");
  });
}

function renderPresets() {
  const container = document.getElementById("presets-grid");
  container.innerHTML = "";

  PRESET_IMAGES.forEach((img, idx) => {
    const item = document.createElement("div");
    item.className = `preset-img-item ${state.selectedImagePreset === img.url ? 'selected' : ''}`;
    item.innerHTML = `<img src="${img.url}" alt="${img.name}">`;
    item.addEventListener("click", () => {
      document.querySelectorAll(".preset-img-item").forEach(p => p.classList.remove("selected"));
      item.classList.add("selected");
      state.selectedImagePreset = img.url;
      document.getElementById("form-image-preset-url").value = img.url;
    });
    container.appendChild(item);
  });
}

function handleFileUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  if (file.size > 2 * 1024 * 1024) {
    showToast("File is too large. Maximum size allowed is 2MB.", "error");
    e.target.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = function (event) {
    const base64Data = event.target.result;
    const previewContainer = document.getElementById("upload-preview-container");
    const previewImg = document.getElementById("upload-preview-img");
    
    previewImg.src = base64Data;
    previewContainer.classList.remove("hidden");
    showToast("Photo uploaded successfully!", "success");
  };
  reader.readAsDataURL(file);
}

function handleFormSubmit(e) {
  e.preventDefault();
  
  if (!state.currentUser) {
    showToast("Your session has expired. Please log in.", "error");
    return;
  }

  if (!validateFormTab("tab-basics") || !validateFormTab("tab-media")) {
    showToast("Please check all steps for valid details.", "error");
    return;
  }

  let finalImageUrl = "";
  const activeModeBtn = document.querySelector(".media-selector-modes .mode-btn.active");
  
  if (activeModeBtn.id === "mode-presets") {
    finalImageUrl = state.selectedImagePreset || PRESET_IMAGES[0].url;
  } else if (activeModeBtn.id === "mode-upload") {
    const uploadImgSrc = document.getElementById("upload-preview-img").src;
    if (uploadImgSrc && uploadImgSrc !== "#") {
      finalImageUrl = uploadImgSrc;
    } else {
      showToast("Please upload an image file or choose a preset.", "error");
      return;
    }
  } else if (activeModeBtn.id === "mode-url") {
    const urlInput = document.getElementById("form-image-url");
    if (urlInput.value.trim()) {
      finalImageUrl = urlInput.value.trim();
    } else {
      showToast("Please enter a valid image web URL.", "error");
      return;
    }
  }

  const editId = document.getElementById("notice-edit-id").value;

  const amenities = [];
  document.querySelectorAll('input[name="form-amenity"]:checked').forEach(cb => {
    amenities.push(cb.value);
  });

  const getMultipleImagesForNotice = (mainUrl) => {
    const others = PRESET_IMAGES.filter(img => img.url !== mainUrl).map(img => img.url);
    return [mainUrl, ...others.slice(0, 2)];
  };

  const noticeData = {
    title: document.getElementById("form-title").value.trim(),
    type: document.getElementById("form-type").value,
    rent: parseFloat(document.getElementById("form-rent").value),
    gender: document.getElementById("form-gender").value,
    keyMoney: parseInt(document.getElementById("form-keymoney").value, 10) || 0,
    location: document.getElementById("form-location").value.trim(),
    description: document.getElementById("form-description").value.trim(),
    hub: document.getElementById("form-hub").value,
    bedrooms: parseInt(document.getElementById("form-bedrooms").value, 10) || 1,
    bathrooms: parseFloat(document.getElementById("form-bathrooms").value) || 1,
    size: 0,
    amenities: amenities,
    contactName: document.getElementById("form-contact-name").value.trim(),
    contactPhone: document.getElementById("form-contact-phone").value.trim(),
    contactEmail: document.getElementById("form-contact-email").value.trim(),
    image: finalImageUrl,
    images: getMultipleImagesForNotice(finalImageUrl),
    isSeed: false
  };

  if (editId) {
    const idx = state.notices.findIndex(n => n.id === editId);
    if (idx !== -1) {
      const existingNotice = state.notices[idx];
      const newImages = (existingNotice.image === finalImageUrl && existingNotice.images && existingNotice.images.length > 0)
        ? existingNotice.images
        : getMultipleImagesForNotice(finalImageUrl);

      state.notices[idx] = {
        ...existingNotice,
        ...noticeData,
        images: newImages,
        updatedAt: new Date().toISOString()
      };
      showToast("Notice updated successfully!", "success");
    }
  } else {
    const newNotice = {
      id: "notice-" + Date.now(),
      createdAt: new Date().toISOString(),
      author: state.currentUser.username,
      comments: [],
      ...noticeData
    };
    state.notices.unshift(newNotice);
    showToast("Notice published successfully!", "success");
    setTimeout(() => {
      switchView("my-notices");
    }, 300);
  }

  saveNotices();
  closeModal("notice-modal");
  renderNotices();
}

function deleteNotice(id) {
  const notice = state.notices.find(n => n.id === id);
  if (!notice) return;

  if (notice.isSeed || notice.author !== state.currentUser.username) {
    showToast("You are not authorized to delete this listing.", "error");
    return;
  }

  if (confirm("Are you sure you want to delete this notice? This action cannot be undone.")) {
    state.notices = state.notices.filter(n => n.id !== id);
    state.favorites = state.favorites.filter(favId => favId !== id);
    
    saveNotices();
    saveFavorites();
    renderNotices();
    showToast("Notice deleted", "warning");
  }
}

// ==========================================================================
// RENDER LISTINGS CARDS
// ==========================================================================

function renderNotices() {
  const grid = document.getElementById("listings-grid");
  const countDisplay = document.getElementById("results-count");
  const emptyState = document.getElementById("empty-state");
  
  grid.innerHTML = "";
  
  let filtered = [...state.notices];

  if (state.activeView === "favorites") {
    filtered = filtered.filter(n => state.favorites.includes(n.id));
  } else if (state.activeView === "my-notices") {
    // Only show posts created by active user
    if (state.currentUser) {
      filtered = filtered.filter(n => !n.isSeed && n.author === state.currentUser.username);
    } else {
      filtered = [];
    }
  } else {
    // Explore View: Run search filters
    filtered = filtered.filter(item => {
      if (state.filters.search) {
        const query = state.filters.search.toLowerCase();
        const matchesQuery = 
          item.title.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query) ||
          item.location.toLowerCase().includes(query);
        if (!matchesQuery) return false;
      }

      if (state.filters.type !== "all" && item.type !== state.filters.type) {
        return false;
      }

      if (state.filters.hub !== "all" && item.hub !== state.filters.hub) {
        return false;
      }

      if (item.rent > state.filters.maxPrice) {
        return false;
      }

      if (state.filters.gender !== "all" && item.gender !== state.filters.gender) {
        return false;
      }

      if (state.filters.amenities.length > 0) {
        const hasAll = state.filters.amenities.every(amenity => 
          item.amenities.includes(amenity)
        );
        if (!hasAll) return false;
      }

      return true;
    });
  }

  // Sorting
  const sortVal = document.getElementById("sort-select").value;
  filtered.sort((a, b) => {
    if (sortVal === "price-asc") {
      return a.rent - b.rent;
    } else if (sortVal === "price-desc") {
      return b.rent - a.rent;
    } else if (sortVal === "keymoney-asc") {
      return a.keyMoney - b.keyMoney;
    } else {
      return new Date(b.createdAt) - new Date(a.createdAt);
    }
  });

  countDisplay.textContent = filtered.length;

  if (filtered.length === 0) {
    grid.classList.add("hidden");
    emptyState.classList.remove("hidden");
    
    const emptyTitle = document.getElementById("empty-title");
    const emptyDesc = document.getElementById("empty-desc");
    const emptyBtn = document.getElementById("empty-action-btn");
    
    if (state.activeView === "favorites") {
      emptyTitle.textContent = "No saved bookmarks yet";
      emptyDesc.textContent = "Browse boarding notices and click the heart icon to save listings here.";
      emptyBtn.classList.add("hidden");
    } else if (state.activeView === "my-notices") {
      if (!state.currentUser) {
        emptyTitle.textContent = "Log In Required";
        emptyDesc.textContent = "Please log in to view and manage your posted notices.";
        emptyBtn.innerHTML = `<i data-lucide="user"></i> Log In Now`;
        emptyBtn.classList.remove("hidden");
        const newBtn = emptyBtn.cloneNode(true);
        emptyBtn.replaceWith(newBtn);
        newBtn.addEventListener("click", () => openAuthModal("login"));
      } else {
        emptyTitle.textContent = "No notices posted yet";
        emptyDesc.textContent = "Click 'Post Notice' above to publish your first boarding room advert.";
        emptyBtn.innerHTML = `<i data-lucide="plus"></i> Post Your First Notice`;
        emptyBtn.classList.remove("hidden");
        const newBtn = emptyBtn.cloneNode(true);
        emptyBtn.replaceWith(newBtn);
        newBtn.addEventListener("click", () => openPostModal());
      }
    } else {
      emptyTitle.textContent = "No options match your search";
      emptyDesc.textContent = "Try broadening your filters, expanding your budget range, or resetting options.";
      emptyBtn.classList.remove("hidden");
      const newBtn = emptyBtn.cloneNode(true);
      emptyBtn.replaceWith(newBtn);
      newBtn.addEventListener("click", resetAllFilters);
    }
  } else {
    grid.classList.remove("hidden");
    emptyState.classList.add("hidden");

    filtered.forEach(notice => {
      const isFav = state.favorites.includes(notice.id);
      const card = document.createElement("div");
      card.className = "listing-card";
      
      const typeDisplay = notice.type === "bodim" ? "Boarding" : notice.type;
      const hasOwnership = !notice.isSeed && state.currentUser && notice.author === state.currentUser.username;
      
      card.innerHTML = `
        <div class="card-img-wrapper">
          <img src="${notice.image}" alt="${notice.title}">
          <span class="card-badge">${typeDisplay}</span>
          <span class="card-badge gender-badge ${notice.gender}">${notice.gender === 'any' ? 'Mixed' : notice.gender}</span>
          ${hasOwnership ? `<span class="card-badge my-listing-tag" style="top: 50px;">My Notice</span>` : ""}
          <button class="card-fav-btn ${isFav ? 'favorited' : ''}" data-id="${notice.id}" title="Bookmark property">
            <i data-lucide="heart"></i>
          </button>
          
          ${hasOwnership ? `
            <div class="card-actions-overlay">
              <button class="btn-card-edit" data-id="${notice.id}"><i data-lucide="edit"></i> Edit</button>
              <button class="btn-card-delete" data-id="${notice.id}"><i data-lucide="trash-2"></i> Delete</button>
            </div>
          ` : ""}
        </div>
        
        <div class="card-content">
          <div class="card-price-row">
            <span class="card-price">Rs. ${notice.rent.toLocaleString()}<span>/mo</span></span>
          </div>
          <h3 class="card-title">${notice.title}</h3>
          <div class="card-location">
            <i data-lucide="map-pin"></i>
            <span>${notice.location}</span>
          </div>
          <div class="card-divider"></div>
          <div class="card-specs">
            <div class="card-spec-item">
              <i data-lucide="bed-double"></i>
              <span>${notice.bedrooms} Bed${notice.bedrooms > 1 ? 's' : ''}</span>
            </div>
            <div class="card-spec-item">
              <i data-lucide="bath"></i>
              <span>${notice.bathrooms} Bath</span>
            </div>
            <div class="card-spec-item">
              <i data-lucide="coins"></i>
              <span>${notice.keyMoney === 0 ? 'No Deposit' : notice.keyMoney + ' Mo. Key'}</span>
            </div>
          </div>
        </div>
      `;

      card.addEventListener("click", (e) => {
        if (e.target.closest(".card-fav-btn") || e.target.closest(".card-actions-overlay")) {
          return;
        }
        openDetailsModal(notice.id);
      });

      card.querySelector(".card-fav-btn").addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFavorite(notice.id);
      });

      if (hasOwnership) {
        card.querySelector(".btn-card-edit").addEventListener("click", (e) => {
          e.stopPropagation();
          openPostModal(notice.id);
        });
        card.querySelector(".btn-card-delete").addEventListener("click", (e) => {
          e.stopPropagation();
          deleteNotice(notice.id);
        });
      }

      grid.appendChild(card);
    });
  }

  lucide.createIcons();
}

function toggleFavorite(id) {
  const index = state.favorites.indexOf(id);
  if (index === -1) {
    state.favorites.push(id);
    showToast("Added to bookmarked list!", "success");
  } else {
    state.favorites.splice(index, 1);
    showToast("Removed from bookmarks", "info");
  }
  
  saveFavorites();
  renderNotices();
  
  const detailsModal = document.getElementById("details-modal");
  if (!detailsModal.classList.contains("hidden")) {
    const modalFavBtn = document.getElementById("detail-fav-btn");
    const isNowFav = state.favorites.includes(id);
    if (isNowFav) modalFavBtn.classList.add("favorited");
    else modalFavBtn.classList.remove("favorited");
  }
}

// ==========================================================================
// DETAILS MODAL & DISCUSSIONS
// ==========================================================================

function openDetailsModal(id) {
  const notice = state.notices.find(n => n.id === id);
  if (!notice) return;

  state.activeNoticeId = id;
  const typeDisplay = notice.type === "bodim" ? "Boarding Room (Bodim)" : notice.type;

  // Initialize Multi-Image Gallery State
  const galleryImages = notice.images && notice.images.length > 0 ? notice.images : [notice.image];
  let activeImageIdx = 0;

  const updateGalleryMainImage = () => {
    const mainImg = document.getElementById("detail-image");
    mainImg.src = galleryImages[activeImageIdx];

    // Update thumbnail classes
    const thumbs = document.querySelectorAll(".thumbnail-item");
    thumbs.forEach((t, idx) => {
      if (idx === activeImageIdx) t.classList.add("active");
      else t.classList.remove("active");
    });
  };

  const thumbnailsContainer = document.getElementById("detail-thumbnails");
  thumbnailsContainer.innerHTML = "";
  
  if (galleryImages.length > 1) {
    galleryImages.forEach((imgUrl, idx) => {
      const thumb = document.createElement("div");
      thumb.className = `thumbnail-item ${idx === activeImageIdx ? 'active' : ''}`;
      thumb.innerHTML = `<img src="${imgUrl}" alt="Thumbnail ${idx + 1}">`;
      thumb.addEventListener("click", () => {
        activeImageIdx = idx;
        updateGalleryMainImage();
      });
      thumbnailsContainer.appendChild(thumb);
    });
    thumbnailsContainer.classList.remove("hidden");
  } else {
    thumbnailsContainer.classList.add("hidden");
  }

  // Navigation Arrows
  const prevBtn = document.getElementById("detail-gallery-prev");
  const nextBtn = document.getElementById("detail-gallery-next");

  if (galleryImages.length > 1) {
    prevBtn.classList.remove("hidden");
    nextBtn.classList.remove("hidden");

    // Remove old event handlers by cloning
    const newPrevBtn = prevBtn.cloneNode(true);
    const newNextBtn = nextBtn.cloneNode(true);
    prevBtn.replaceWith(newPrevBtn);
    nextBtn.replaceWith(newNextBtn);

    newPrevBtn.addEventListener("click", () => {
      activeImageIdx = (activeImageIdx - 1 + galleryImages.length) % galleryImages.length;
      updateGalleryMainImage();
    });

    newNextBtn.addEventListener("click", () => {
      activeImageIdx = (activeImageIdx + 1) % galleryImages.length;
      updateGalleryMainImage();
    });
  } else {
    prevBtn.classList.add("hidden");
    nextBtn.classList.add("hidden");
  }

  // Initialize display
  updateGalleryMainImage();

  document.getElementById("detail-type-badge").textContent = typeDisplay;
  
  const createdDate = new Date(notice.createdAt);
  const diffTime = Math.abs(new Date() - createdDate);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) - 1;
  const dateTxt = diffDays === 0 ? "Posted Today" : `Posted ${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  document.getElementById("detail-date").innerHTML = `<i data-lucide="calendar"></i> ${dateTxt}`;

  document.getElementById("detail-title").textContent = notice.title;
  document.getElementById("detail-location").textContent = notice.location;
  document.getElementById("detail-rent").textContent = `Rs. ${notice.rent.toLocaleString()}`;
  
  const genderTxt = notice.gender === "any" ? "Mixed (Boys/Girls)" : notice.gender + " only";
  document.getElementById("detail-gender-spec").textContent = genderTxt;
  
  const keyMoneyTxt = notice.keyMoney === 0 ? "No Deposit" : `${notice.keyMoney} Month${notice.keyMoney > 1 ? 's' : ''}`;
  document.getElementById("detail-keymoney-spec").textContent = keyMoneyTxt;
  
  document.getElementById("detail-beds").textContent = `${notice.bedrooms} Bed${notice.bedrooms > 1 ? 's' : ''}`;
  document.getElementById("detail-baths").textContent = notice.bathrooms;
  document.getElementById("detail-description").textContent = notice.description;

  // Amenities
  const amenitiesList = document.getElementById("detail-amenities");
  amenitiesList.innerHTML = "";
  notice.amenities.forEach(amenity => {
    const item = document.createElement("span");
    item.className = "amenity-tag";
    item.innerHTML = `<i data-lucide="check-circle-2"></i> ${amenity}`;
    amenitiesList.appendChild(item);
  });

  // Contact Info
  document.getElementById("detail-contact-name").textContent = notice.contactName;
  
  const phoneLink = document.getElementById("detail-contact-phone");
  phoneLink.href = `tel:${notice.contactPhone}`;
  phoneLink.querySelector(".contact-val").textContent = notice.contactPhone;

  const emailLink = document.getElementById("detail-contact-email");
  emailLink.href = `mailto:${notice.contactEmail}`;
  emailLink.querySelector(".contact-val").textContent = notice.contactEmail;

  // Sync Fav button
  const favBtn = document.getElementById("detail-fav-btn");
  const isFav = state.favorites.includes(notice.id);
  if (isFav) {
    favBtn.classList.add("favorited");
  } else {
    favBtn.classList.remove("favorited");
  }

  const newFavBtn = favBtn.cloneNode(true);
  favBtn.replaceWith(newFavBtn);
  newFavBtn.addEventListener("click", () => {
    toggleFavorite(notice.id);
  });

  // Render comments list
  renderCommentsList(notice);

  // Sync comments posting form authentication state
  const commentForm = document.getElementById("comment-post-form");
  const commentInput = document.getElementById("comment-text-input");
  const submitCommentBtn = document.getElementById("btn-submit-comment");

  commentForm.reset();

  if (state.currentUser) {
    commentForm.classList.remove("logged-out");
    commentInput.disabled = false;
    submitCommentBtn.disabled = false;
    commentInput.placeholder = "Ask a question or comment on this listing...";
  } else {
    commentForm.classList.add("logged-out");
    commentInput.disabled = true;
    submitCommentBtn.disabled = true;
    commentInput.placeholder = "Log in to join the discussion...";
  }

  openModal("details-modal");
  lucide.createIcons();
}

function renderCommentsList(notice) {
  const list = document.getElementById("comments-list");
  list.innerHTML = "";

  if (!notice.comments || notice.comments.length === 0) {
    list.innerHTML = `
      <div class="empty-comments-txt" style="text-align: center; color: var(--text-muted); font-size: 0.85rem; padding: 20px 0;">
        No questions or comments yet. Ask a question to start the discussion!
      </div>
    `;
    return;
  }

  // Sort comments by date ascending (oldest first so it reads top-to-bottom)
  const sortedComments = [...notice.comments].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  sortedComments.forEach(c => {
    const threadBlock = document.createElement("div");
    threadBlock.className = "comment-thread-block";
    threadBlock.style.marginBottom = "16px";
    
    // Check if author of comment is the listing owner
    const isOwner = (notice.author !== "system" && c.author === notice.author) || (notice.isSeed && c.author === notice.contactName.split(" ")[0]);
    const authorClass = isOwner ? "comment-author owner-badge" : "comment-author";

    // Format dates
    const cDate = new Date(c.createdAt);
    const dateTxt = cDate.toLocaleDateString() + " at " + cDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Build replies HTML
    let repliesHTML = "";
    if (c.replies && c.replies.length > 0) {
      repliesHTML = `<div class="comment-replies-list">`;
      const sortedReplies = [...c.replies].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      sortedReplies.forEach(r => {
        const isReplyOwner = (notice.author !== "system" && r.author === notice.author) || (notice.isSeed && r.author === notice.contactName.split(" ")[0]);
        const replyAuthorClass = isReplyOwner ? "comment-author owner-badge" : "comment-author";
        const rDate = new Date(r.createdAt);
        const rDateTxt = rDate.toLocaleDateString() + " at " + rDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        repliesHTML += `
          <div class="reply-bubble">
            <div class="comment-header">
              <span class="${replyAuthorClass}">${r.author}</span>
              <span class="comment-time">${rDateTxt}</span>
            </div>
            <div class="comment-body">${escapeHTML(r.text)}</div>
          </div>
        `;
      });
      repliesHTML += `</div>`;
    }

    const replyFormHTML = `
      <div class="reply-input-wrapper hidden" id="reply-form-${c.id}">
        <input type="text" placeholder="Reply to this question..." id="reply-input-${c.id}">
        <button class="btn-submit-reply" data-comment-id="${c.id}">Reply</button>
      </div>
    `;

    threadBlock.innerHTML = `
      <div class="comment-bubble">
        <div class="comment-header">
          <span class="${authorClass}">${c.author}</span>
          <span class="comment-time">${dateTxt}</span>
        </div>
        <div class="comment-body">${escapeHTML(c.text)}</div>
        <div class="comment-action-row">
          <button class="btn-reply-trigger" data-comment-id="${c.id}">
            <i data-lucide="message-square" style="width: 12px; height: 12px; display: inline-block; vertical-align: middle;"></i> Reply
          </button>
        </div>
      </div>
      ${repliesHTML}
      ${replyFormHTML}
    `;
    list.appendChild(threadBlock);
  });

  // Auto scroll comments to the bottom
  list.scrollTop = list.scrollHeight;
  lucide.createIcons();
}

function handleCommentSubmit(e) {
  e.preventDefault();
  
  if (!state.currentUser) {
    showToast("Please log in to add a comment.", "error");
    return;
  }

  const notice = state.notices.find(n => n.id === state.activeNoticeId);
  if (!notice) return;

  const commentInput = document.getElementById("comment-text-input");
  const commentText = commentInput.value.trim();

  if (!commentText) return;

  const newComment = {
    id: "comment-" + Date.now(),
    author: state.currentUser.username,
    text: commentText,
    createdAt: new Date().toISOString()
  };

  if (!notice.comments) notice.comments = [];
  notice.comments.push(newComment);
  
  saveNotices();
  commentInput.value = "";
  renderCommentsList(notice);
  showToast("Comment posted!", "success");
}

// Helper to escape HTML tags in comments input
function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

// ==========================================================================
// TOAST NOTIFICATIONS
// ==========================================================================

function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;

  let iconName = "check-circle";
  if (type === "error") iconName = "alert-circle";
  if (type === "warning") iconName = "trash-2";
  if (type === "info") iconName = "info";

  toast.innerHTML = `
    <i data-lucide="${iconName}" class="toast-icon"></i>
    <span class="toast-msg">${message}</span>
  `;

  container.appendChild(toast);
  lucide.createIcons();

  setTimeout(() => {
    toast.remove();
  }, 4000);
}
