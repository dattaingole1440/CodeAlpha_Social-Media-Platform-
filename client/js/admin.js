/**
 * ConnectHub — Admin Panel Logic
 * Handles admin dashboard, user management, post management, and comment management.
 */

let adminTab = 'dashboard'; // 'dashboard', 'users', 'posts', 'comments'

document.addEventListener('DOMContentLoaded', () => {
  initTheme();

  if (!isAuthenticated()) {
    window.location.href = '/';
    return;
  }

  // Check admin role
  const user = getCurrentUser();
  if (!user || user.role !== 'admin') {
    showToast('Access denied. Admin privileges required.', 'error');
    setTimeout(() => window.location.href = '/home', 1000);
    return;
  }

  initSidebar();
  setupAdminTabs();
  loadDashboard();
  updateNotificationBadge();
});

/**
 * Setup admin panel tabs
 */
function setupAdminTabs() {
  document.querySelectorAll('.admin-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      adminTab = tab.dataset.tab;

      switch (adminTab) {
        case 'dashboard': loadDashboard(); break;
        case 'users': loadAdminUsers(); break;
        case 'posts': loadAdminPosts(); break;
        case 'comments': loadAdminComments(); break;
      }
    });
  });
}

/**
 * Load dashboard statistics
 */
async function loadDashboard() {
  const container = document.getElementById('admin-content');
  if (!container) return;

  container.innerHTML = '<div class="loading-center"><div class="spinner spinner-lg"></div></div>';

  try {
    const stats = await adminAPI.getStats();

    container.innerHTML = `
      <div class="admin-stats-grid">
        <div class="admin-stat-card hover-lift">
          <div class="admin-stat-card-icon users">${icons.users}</div>
          <div class="admin-stat-value">${formatNumber(stats.totalUsers)}</div>
          <div class="admin-stat-label">Total Users</div>
          <div class="admin-stat-change positive">+${stats.newUsersToday} today</div>
        </div>
        <div class="admin-stat-card hover-lift">
          <div class="admin-stat-card-icon posts">${icons.edit}</div>
          <div class="admin-stat-value">${formatNumber(stats.totalPosts)}</div>
          <div class="admin-stat-label">Total Posts</div>
          <div class="admin-stat-change positive">+${stats.newPostsToday} today</div>
        </div>
        <div class="admin-stat-card hover-lift">
          <div class="admin-stat-card-icon comments">${icons.comment}</div>
          <div class="admin-stat-value">${formatNumber(stats.totalComments)}</div>
          <div class="admin-stat-label">Total Comments</div>
        </div>
        <div class="admin-stat-card hover-lift">
          <div class="admin-stat-card-icon growth">${icons.trendingUp}</div>
          <div class="admin-stat-value">${formatNumber(stats.newUsersThisWeek)}</div>
          <div class="admin-stat-label">New Users This Week</div>
          <div class="admin-stat-change positive">+${stats.newPostsThisWeek} posts</div>
        </div>
      </div>

      <div class="admin-table-container">
        <h3 style="margin-bottom:var(--space-4)">Monthly Overview</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--space-4)">
          <div class="card">
            <div style="font-size:var(--font-sm);color:var(--text-tertiary);margin-bottom:var(--space-2)">New Users This Month</div>
            <div style="font-size:var(--font-2xl);font-weight:800">${stats.newUsersThisMonth}</div>
          </div>
          <div class="card">
            <div style="font-size:var(--font-sm);color:var(--text-tertiary);margin-bottom:var(--space-2)">New Posts This Month</div>
            <div style="font-size:var(--font-2xl);font-weight:800">${stats.newPostsThisMonth}</div>
          </div>
        </div>
      </div>
    `;
  } catch (error) {
    container.innerHTML = `<div class="empty-state"><h3>Failed to load dashboard</h3><p>${escapeHtml(error.message)}</p></div>`;
  }
}

/**
 * Load admin users table
 */
async function loadAdminUsers(page = 1, search = '') {
  const container = document.getElementById('admin-content');
  if (!container) return;

  container.innerHTML = '<div class="loading-center"><div class="spinner spinner-lg"></div></div>';

  try {
    const data = await adminAPI.getUsers(page, search);

    container.innerHTML = `
      <div class="admin-table-container">
        <div class="admin-table-header">
          <h3>Users (${data.total})</h3>
          <div style="display:flex;gap:var(--space-3)">
            <input class="form-input" type="text" placeholder="Search users..." id="admin-user-search"
              value="${escapeHtml(search)}"
              style="width:250px;padding:var(--space-2) var(--space-4);font-size:var(--font-sm)"
              oninput="debounce(() => loadAdminUsers(1, this.value), 400)()">
          </div>
        </div>
        <table class="admin-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Role</th>
              <th>Followers</th>
              <th>Joined</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${data.users.map(user => `
              <tr>
                <td>
                  <div class="user-cell">
                    ${renderAvatar(user, 'avatar-sm')}
                    <div>
                      <div style="font-weight:600;color:var(--text-primary)">${escapeHtml(user.name)}</div>
                      <div style="font-size:var(--font-xs);color:var(--text-tertiary)">@${escapeHtml(user.username)}</div>
                    </div>
                  </div>
                </td>
                <td>${escapeHtml(user.email)}</td>
                <td><span class="role-badge ${user.role}">${user.role}</span></td>
                <td>${user.followers ? user.followers.length : 0}</td>
                <td>${formatDate(user.createdAt)}</td>
                <td>
                  <div style="display:flex;gap:var(--space-2)">
                    <button class="btn btn-ghost btn-sm" onclick="toggleAdminUserRole('${user._id}', '${user.role}')">
                      ${user.role === 'admin' ? 'Remove Admin' : 'Make Admin'}
                    </button>
                    ${user.role !== 'admin' ? `
                      <button class="btn btn-ghost btn-sm" style="color:var(--error)" onclick="deleteAdminUser('${user._id}')">
                        Delete
                      </button>
                    ` : ''}
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        ${data.totalPages > 1 ? `
          <div style="display:flex;justify-content:center;gap:var(--space-2);margin-top:var(--space-6)">
            ${page > 1 ? `<button class="btn btn-outline btn-sm" onclick="loadAdminUsers(${page - 1}, '${escapeHtml(search)}')">Previous</button>` : ''}
            <span style="padding:var(--space-2) var(--space-4);color:var(--text-tertiary);font-size:var(--font-sm)">Page ${page} of ${data.totalPages}</span>
            ${page < data.totalPages ? `<button class="btn btn-outline btn-sm" onclick="loadAdminUsers(${page + 1}, '${escapeHtml(search)}')">Next</button>` : ''}
          </div>
        ` : ''}
      </div>
    `;
  } catch (error) {
    container.innerHTML = `<div class="empty-state"><h3>Failed to load users</h3></div>`;
  }
}

/**
 * Toggle user role
 */
async function toggleAdminUserRole(userId, currentRole) {
  const newRole = currentRole === 'admin' ? 'user' : 'admin';
  if (!confirm(`Change this user's role to ${newRole}?`)) return;

  try {
    await adminAPI.changeRole(userId, newRole);
    showToast(`User role updated to ${newRole}.`, 'success');
    loadAdminUsers();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/**
 * Delete user from admin panel
 */
async function deleteAdminUser(userId) {
  if (!confirm('Are you sure? This will delete the user and all their content.')) return;

  try {
    await adminAPI.deleteUser(userId);
    showToast('User deleted successfully.', 'success');
    loadAdminUsers();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/**
 * Load admin posts table
 */
async function loadAdminPosts(page = 1) {
  const container = document.getElementById('admin-content');
  if (!container) return;

  container.innerHTML = '<div class="loading-center"><div class="spinner spinner-lg"></div></div>';

  try {
    const data = await adminAPI.getPosts(page);

    container.innerHTML = `
      <div class="admin-table-container">
        <div class="admin-table-header">
          <h3>Posts (${data.total})</h3>
        </div>
        <table class="admin-table">
          <thead>
            <tr>
              <th>Author</th>
              <th>Content</th>
              <th>Likes</th>
              <th>Comments</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${data.posts.map(post => `
              <tr>
                <td>
                  <div class="user-cell">
                    ${renderAvatar(post.author, 'avatar-sm')}
                    <span>@${escapeHtml(post.author?.username || 'unknown')}</span>
                  </div>
                </td>
                <td style="max-width:250px">
                  <div class="truncate">${escapeHtml(post.content || '(image post)')}</div>
                </td>
                <td>${post.likes ? post.likes.length : 0}</td>
                <td>${post.commentCount || 0}</td>
                <td>${formatDate(post.createdAt)}</td>
                <td>
                  <button class="btn btn-ghost btn-sm" style="color:var(--error)" onclick="deleteAdminPost('${post._id}')">
                    Delete
                  </button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        ${data.totalPages > 1 ? `
          <div style="display:flex;justify-content:center;gap:var(--space-2);margin-top:var(--space-6)">
            ${page > 1 ? `<button class="btn btn-outline btn-sm" onclick="loadAdminPosts(${page - 1})">Previous</button>` : ''}
            <span style="padding:var(--space-2) var(--space-4);color:var(--text-tertiary);font-size:var(--font-sm)">Page ${page} of ${data.totalPages}</span>
            ${page < data.totalPages ? `<button class="btn btn-outline btn-sm" onclick="loadAdminPosts(${page + 1})">Next</button>` : ''}
          </div>
        ` : ''}
      </div>
    `;
  } catch (error) {
    container.innerHTML = `<div class="empty-state"><h3>Failed to load posts</h3></div>`;
  }
}

/**
 * Delete post from admin panel
 */
async function deleteAdminPost(postId) {
  if (!confirm('Delete this post?')) return;

  try {
    await adminAPI.deletePost(postId);
    showToast('Post deleted.', 'success');
    loadAdminPosts();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/**
 * Load admin comments table
 */
async function loadAdminComments(page = 1) {
  const container = document.getElementById('admin-content');
  if (!container) return;

  container.innerHTML = '<div class="loading-center"><div class="spinner spinner-lg"></div></div>';

  try {
    const data = await adminAPI.getComments(page);

    container.innerHTML = `
      <div class="admin-table-container">
        <div class="admin-table-header">
          <h3>Comments (${data.total})</h3>
        </div>
        <table class="admin-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Comment</th>
              <th>On Post</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${data.comments.map(comment => `
              <tr>
                <td>
                  <div class="user-cell">
                    ${renderAvatar(comment.user, 'avatar-sm')}
                    <span>@${escapeHtml(comment.user?.username || 'unknown')}</span>
                  </div>
                </td>
                <td style="max-width:300px">
                  <div class="truncate">${escapeHtml(comment.text)}</div>
                </td>
                <td style="max-width:150px">
                  <div class="truncate">${escapeHtml(comment.post?.content || '—')}</div>
                </td>
                <td>${formatDate(comment.createdAt)}</td>
                <td>
                  <button class="btn btn-ghost btn-sm" style="color:var(--error)" onclick="deleteAdminComment('${comment._id}')">
                    Delete
                  </button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        ${data.totalPages > 1 ? `
          <div style="display:flex;justify-content:center;gap:var(--space-2);margin-top:var(--space-6)">
            ${page > 1 ? `<button class="btn btn-outline btn-sm" onclick="loadAdminComments(${page - 1})">Previous</button>` : ''}
            <span style="padding:var(--space-2) var(--space-4);color:var(--text-tertiary);font-size:var(--font-sm)">Page ${page} of ${data.totalPages}</span>
            ${page < data.totalPages ? `<button class="btn btn-outline btn-sm" onclick="loadAdminComments(${page + 1})">Next</button>` : ''}
          </div>
        ` : ''}
      </div>
    `;
  } catch (error) {
    container.innerHTML = `<div class="empty-state"><h3>Failed to load comments</h3></div>`;
  }
}

/**
 * Delete comment from admin panel
 */
async function deleteAdminComment(commentId) {
  if (!confirm('Delete this comment?')) return;

  try {
    await adminAPI.deleteComment(commentId);
    showToast('Comment deleted.', 'success');
    loadAdminComments();
  } catch (error) {
    showToast(error.message, 'error');
  }
}
