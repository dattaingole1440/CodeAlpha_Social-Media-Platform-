/**
 * ConnectHub — Home Page Logic
 * Handles feed loading, infinite scroll, sidebar, create post, and suggested users.
 */

let feedPage = 1;
let feedLoading = false;
let feedHasMore = true;
let currentFeedTab = 'latest'; // 'latest' or 'trending'

document.addEventListener('DOMContentLoaded', () => {
  initTheme();

  if (!isAuthenticated()) {
    window.location.href = '/';
    return;
  }

  initSidebar();
  setupCreatePost();
  loadFeed();
  loadSuggestedUsers();
  setupInfiniteScroll();
  setupFeedTabs();
  updateNotificationBadge();
});

/**
 * Initialize sidebar with user info and navigation
 */
function initSidebar() {
  const user = getCurrentUser();
  if (!user) return;

  // Update sidebar user info
  const sidebarUser = document.getElementById('sidebar-user');
  if (sidebarUser) {
    sidebarUser.innerHTML = `
      ${renderAvatar(user, 'avatar-md')}
      <div class="sidebar-user-info">
        <div class="sidebar-user-name">${escapeHtml(user.name)}</div>
        <div class="sidebar-user-handle">@${escapeHtml(user.username)}</div>
      </div>
    `;
    sidebarUser.onclick = () => navigateToProfile(user.username);
  }

  // Setup logout
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      clearUserData();
      window.location.href = '/';
    });
  }

  // Mobile menu toggle
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const sidebar = document.querySelector('.sidebar');
  const overlay = document.getElementById('sidebar-overlay');

  if (mobileMenuBtn && sidebar) {
    mobileMenuBtn.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      if (overlay) overlay.classList.toggle('active');
    });

    if (overlay) {
      overlay.addEventListener('click', () => {
        sidebar.classList.remove('open');
        overlay.classList.remove('active');
      });
    }
  }

  // Set active nav item
  setActiveNav();
}

/**
 * Set active nav item based on current page
 */
function setActiveNav() {
  const path = window.location.pathname;
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
    const href = item.getAttribute('href') || item.dataset.page;
    if (href === path || (path === '/home' && href === '/home')) {
      item.classList.add('active');
    }
  });
}

/**
 * Setup feed tabs (Latest / Trending)
 */
function setupFeedTabs() {
  const tabs = document.querySelectorAll('.feed-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      currentFeedTab = tab.dataset.tab;
      feedPage = 1;
      feedHasMore = true;

      const feedContainer = document.getElementById('feed-posts');
      if (feedContainer) feedContainer.innerHTML = renderPostSkeleton(3);

      loadFeed();
    });
  });
}

/**
 * Load feed posts
 */
async function loadFeed() {
  if (feedLoading || !feedHasMore) return;
  feedLoading = true;

  const feedContainer = document.getElementById('feed-posts');
  if (!feedContainer) return;

  if (feedPage === 1) {
    feedContainer.innerHTML = renderPostSkeleton(3);
  }

  try {
    let data;
    if (currentFeedTab === 'trending') {
      data = await postAPI.getTrending(feedPage);
    } else {
      data = await postAPI.getFeed(feedPage);
    }

    const currentUser = getCurrentUser();

    if (feedPage === 1) {
      feedContainer.innerHTML = '';
    }

    if (data.posts.length === 0 && feedPage === 1) {
      feedContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">${icons.home}</div>
          <h3>Your feed is empty</h3>
          <p>Follow some users to see their posts here, or create your first post!</p>
        </div>
      `;
      feedHasMore = false;
      return;
    }

    data.posts.forEach(post => {
      feedContainer.insertAdjacentHTML('beforeend', renderPostCard(post, currentUser));
    });

    feedHasMore = data.hasMore !== false && data.posts.length > 0;
    feedPage++;
  } catch (error) {
    if (feedPage === 1) {
      feedContainer.innerHTML = `
        <div class="empty-state">
          <h3>Failed to load feed</h3>
          <p>${escapeHtml(error.message)}</p>
          <button class="btn btn-primary" style="margin-top:var(--space-4)" onclick="feedPage=1;feedHasMore=true;loadFeed()">Retry</button>
        </div>
      `;
    }
  } finally {
    feedLoading = false;
  }
}

/**
 * Infinite scroll
 */
function setupInfiniteScroll() {
  window.addEventListener('scroll', debounce(() => {
    if (feedLoading || !feedHasMore) return;

    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const windowHeight = window.innerHeight;
    const docHeight = document.documentElement.scrollHeight;

    if (scrollTop + windowHeight >= docHeight - 500) {
      loadFeed();
    }
  }, 150));
}

/**
 * Load suggested users widget
 */
async function loadSuggestedUsers() {
  const container = document.getElementById('suggested-users');
  if (!container) return;

  try {
    const { users } = await userAPI.getSuggested();

    if (users.length === 0) {
      container.innerHTML = '<p style="color:var(--text-tertiary);font-size:var(--font-sm);text-align:center;padding:var(--space-4)">No suggestions right now</p>';
      return;
    }

    container.innerHTML = users.slice(0, 5).map(user => `
      <div class="user-item" onclick="navigateToProfile('${user.username}')">
        ${renderAvatar(user)}
        <div class="user-item-info">
          <div class="user-item-name">${escapeHtml(user.name)}</div>
          <div class="user-item-username">@${escapeHtml(user.username)}</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="event.stopPropagation(); followFromWidget('${user._id}', this)">Follow</button>
      </div>
    `).join('');
  } catch (error) {
    container.innerHTML = '';
  }
}

/**
 * Follow from suggested widget
 */
async function followFromWidget(userId, btn) {
  try {
    const data = await userAPI.toggleFollow(userId);
    if (data.followed) {
      btn.textContent = 'Following';
      btn.className = 'btn btn-outline btn-sm';
    } else {
      btn.textContent = 'Follow';
      btn.className = 'btn btn-primary btn-sm';
    }
    showToast(data.message, 'success');
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/**
 * Update notification badge count
 */
async function updateNotificationBadge() {
  try {
    const { count } = await notificationAPI.getUnreadCount();
    const badges = document.querySelectorAll('.notification-badge-count');
    badges.forEach(badge => {
      if (count > 0) {
        badge.textContent = count > 99 ? '99+' : count;
        badge.style.display = 'flex';
      } else {
        badge.style.display = 'none';
      }
    });
  } catch (error) {
    // Silent fail for badge update
  }
}

// Refresh badge every 30 seconds
setInterval(updateNotificationBadge, 30000);
