/**
 * ConnectHub — Search Page Logic
 * Handles user and post search with debounced input and tab switching.
 */

let searchTab = 'users'; // 'users' or 'posts'

document.addEventListener('DOMContentLoaded', () => {
  initTheme();

  if (!isAuthenticated()) {
    window.location.href = '/';
    return;
  }

  initSidebar();
  setupSearch();
  updateNotificationBadge();
});

/**
 * Setup search input and tabs
 */
function setupSearch() {
  const input = document.getElementById('search-input');
  if (!input) return;

  const debouncedSearch = debounce((query) => {
    performSearch(query);
  }, 350);

  input.addEventListener('input', (e) => {
    debouncedSearch(e.target.value.trim());
  });

  // Tab switching
  document.querySelectorAll('.search-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.search-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      searchTab = tab.dataset.tab;

      const query = input.value.trim();
      if (query) performSearch(query);
    });
  });

  // Focus input on page load
  input.focus();
}

/**
 * Perform search based on active tab
 */
async function performSearch(query) {
  const resultsContainer = document.getElementById('search-results');
  if (!resultsContainer) return;

  if (!query) {
    resultsContainer.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">${icons.search}</div>
        <h3>Search ConnectHub</h3>
        <p>Find users and posts by typing in the search bar above.</p>
      </div>
    `;
    return;
  }

  resultsContainer.innerHTML = '<div class="loading-center"><div class="spinner spinner-lg"></div></div>';

  try {
    if (searchTab === 'users') {
      const { users } = await userAPI.search(query);
      renderUserResults(users, resultsContainer);
    } else {
      const { posts } = await postAPI.search(query);
      renderPostResults(posts, resultsContainer);
    }
  } catch (error) {
    resultsContainer.innerHTML = `
      <div class="empty-state">
        <h3>Search failed</h3>
        <p>${escapeHtml(error.message)}</p>
      </div>
    `;
  }
}

/**
 * Render user search results
 */
function renderUserResults(users, container) {
  if (users.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">${icons.users}</div>
        <h3>No users found</h3>
        <p>Try a different search term.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = users.map(user => `
    <div class="user-item" onclick="navigateToProfile('${user.username}')" style="padding:var(--space-4) var(--space-6)">
      ${renderAvatar(user, 'avatar-lg')}
      <div class="user-item-info">
        <div class="user-item-name" style="font-size:var(--font-base)">${escapeHtml(user.name)}</div>
        <div class="user-item-username">@${escapeHtml(user.username)}</div>
        ${user.bio ? `<p style="color:var(--text-tertiary);font-size:var(--font-sm);margin-top:var(--space-1)">${escapeHtml(user.bio)}</p>` : ''}
      </div>
      <div style="color:var(--text-tertiary);font-size:var(--font-xs)">${formatNumber(user.followers ? user.followers.length : 0)} followers</div>
    </div>
  `).join('');
}

/**
 * Render post search results
 */
function renderPostResults(posts, container) {
  if (posts.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">${icons.search}</div>
        <h3>No posts found</h3>
        <p>Try a different search term.</p>
      </div>
    `;
    return;
  }

  const currentUser = getCurrentUser();
  container.innerHTML = posts.map(post => renderPostCard(post, currentUser)).join('');
}
