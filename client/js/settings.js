/**
 * ConnectHub — Settings Page Logic
 * Handles theme toggle, profile editing from settings, and account management.
 */

document.addEventListener('DOMContentLoaded', () => {
  initTheme();

  if (!isAuthenticated()) {
    window.location.href = '/';
    return;
  }

  initSidebar();
  loadSettingsPage();
  updateNotificationBadge();
});

/**
 * Load settings page content
 */
async function loadSettingsPage() {
  const container = document.getElementById('settings-content');
  if (!container) return;

  const currentUser = getCurrentUser();
  const currentTheme = getTheme();

  try {
    // Get fresh user data
    const { user } = await authAPI.getMe();
    setCurrentUser(user);

    container.innerHTML = `
      <!-- Appearance Section -->
      <div class="settings-section">
        <h2 class="settings-section-title">Appearance</h2>
        <div class="theme-toggle" onclick="handleThemeToggle()">
          <div class="theme-toggle-label">
            ${currentTheme === 'dark' ? icons.moon : icons.sun}
            <div>
              <div style="font-weight:600;color:var(--text-primary)">Dark Mode</div>
              <div style="font-size:var(--font-xs);color:var(--text-tertiary)">Toggle dark/light theme</div>
            </div>
          </div>
          <div class="toggle-switch ${currentTheme === 'dark' ? 'active' : ''}" id="theme-toggle-switch"></div>
        </div>
      </div>

      <!-- Profile Section -->
      <div class="settings-section">
        <h2 class="settings-section-title">Profile Information</h2>
        <form id="settings-profile-form">
          <div class="form-group">
            <label class="form-label">Display Name</label>
            <input class="form-input" type="text" id="settings-name" value="${escapeHtml(user.name)}" maxlength="50">
          </div>
          <div class="form-group">
            <label class="form-label">Username</label>
            <input class="form-input" type="text" value="@${escapeHtml(user.username)}" disabled style="opacity:0.6">
            <div class="form-error" style="color:var(--text-tertiary)">Username cannot be changed</div>
          </div>
          <div class="form-group">
            <label class="form-label">Email</label>
            <input class="form-input" type="email" value="${escapeHtml(user.email)}" disabled style="opacity:0.6">
          </div>
          <div class="form-group">
            <label class="form-label">Bio</label>
            <textarea class="form-textarea" id="settings-bio" maxlength="160" rows="3" placeholder="Tell people about yourself">${escapeHtml(user.bio || '')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label">Location</label>
            <input class="form-input" type="text" id="settings-location" value="${escapeHtml(user.location || '')}" placeholder="Where are you based?">
          </div>
          <div class="form-group">
            <label class="form-label">Website</label>
            <input class="form-input" type="url" id="settings-website" value="${escapeHtml(user.website || '')}" placeholder="https://yourwebsite.com">
          </div>
          <button type="submit" class="btn btn-primary">Save Changes</button>
        </form>
      </div>

      <!-- Account Section -->
      <div class="settings-section">
        <h2 class="settings-section-title">Account</h2>
        <div style="display:flex;flex-direction:column;gap:var(--space-3)">
          <div style="display:flex;align-items:center;justify-content:space-between;padding:var(--space-3) 0">
            <div>
              <div style="font-weight:600;color:var(--text-primary)">Account Type</div>
              <div style="font-size:var(--font-sm);color:var(--text-tertiary)">${user.role === 'admin' ? 'Administrator' : 'Standard User'}</div>
            </div>
            ${user.role === 'admin' ? `<span class="badge badge-primary">Admin</span>` : ''}
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:var(--space-3) 0">
            <div>
              <div style="font-weight:600;color:var(--text-primary)">Member Since</div>
              <div style="font-size:var(--font-sm);color:var(--text-tertiary)">${formatFullDate(user.createdAt)}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Danger Zone -->
      <div class="settings-section">
        <h2 class="settings-section-title" style="color:var(--error)">Danger Zone</h2>
        <button class="btn btn-danger" onclick="handleLogout()">
          ${icons.logout} Sign Out
        </button>
      </div>
    `;

    // Setup form submission
    document.getElementById('settings-profile-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      await saveSettings();
    });

  } catch (error) {
    container.innerHTML = `<div class="empty-state"><h3>Failed to load settings</h3><p>${escapeHtml(error.message)}</p></div>`;
  }
}

/**
 * Handle theme toggle
 */
function handleThemeToggle() {
  const newTheme = toggleTheme();
  const switchEl = document.getElementById('theme-toggle-switch');
  if (switchEl) {
    switchEl.classList.toggle('active', newTheme === 'dark');
  }

  // Refresh the theme icon
  const themeLabel = document.querySelector('.theme-toggle-label svg');
  if (themeLabel) {
    const parent = themeLabel.parentElement;
    themeLabel.remove();
    parent.insertAdjacentHTML('afterbegin', newTheme === 'dark' ? icons.moon : icons.sun);
  }

  showToast(`Switched to ${newTheme} mode.`, 'info');
}

/**
 * Save settings
 */
async function saveSettings() {
  const name = document.getElementById('settings-name').value.trim();
  const bio = document.getElementById('settings-bio').value.trim();
  const location = document.getElementById('settings-location').value.trim();
  const website = document.getElementById('settings-website').value.trim();

  if (!name || name.length < 2) {
    showToast('Name must be at least 2 characters.', 'error');
    return;
  }

  try {
    const { user } = await userAPI.updateProfile({ name, bio, location, website });
    const currentUser = getCurrentUser();
    if (currentUser) {
      currentUser.name = user.name;
      currentUser.bio = user.bio;
      setCurrentUser(currentUser);
    }
    showToast('Settings saved successfully!', 'success');
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/**
 * Logout handler
 */
function handleLogout() {
  if (confirm('Are you sure you want to sign out?')) {
    clearUserData();
    window.location.href = '/';
  }
}
