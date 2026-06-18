/**
 * ConnectHub — Profile Page Logic
 * Handles profile display, editing, follow/unfollow, followers/following modals.
 */

let profileUser = null;
let profilePostPage = 1;
let profilePostsLoading = false;
let profilePostsHasMore = true;

document.addEventListener('DOMContentLoaded', () => {
  initTheme();

  if (!isAuthenticated()) {
    window.location.href = '/';
    return;
  }

  initSidebar();
  loadProfile();
  updateNotificationBadge();
});

/**
 * Load user profile
 */
async function loadProfile() {
  const params = new URLSearchParams(window.location.search);
  const username = params.get('user') || getCurrentUser()?.username;

  if (!username) {
    window.location.href = '/home';
    return;
  }

  const profileContainer = document.getElementById('profile-content');
  if (!profileContainer) return;

  try {
    const { user } = await userAPI.getProfile(username);
    profileUser = user;
    const currentUser = getCurrentUser();
    const isOwnProfile = currentUser && currentUser._id === user._id;
    const isFollowing = currentUser && user.followers.some(f => f._id === currentUser._id || f === currentUser._id);

    profileContainer.innerHTML = `
      <!-- Cover Photo -->
      <div class="profile-cover" id="profile-cover">
        ${user.coverPhoto
          ? `<img src="${user.coverPhoto}" alt="Cover Photo">`
          : ''
        }
        ${isOwnProfile ? `
          <label class="profile-cover-edit" for="cover-photo-input">
            ${icons.camera} Change Cover
            <input type="file" id="cover-photo-input" accept="image/*" style="display:none" onchange="uploadCoverPhoto(this.files[0])">
          </label>
        ` : ''}
      </div>

      <!-- Profile Info -->
      <div class="profile-info">
        <div class="profile-avatar-container">
          ${user.profilePic
            ? `<img src="${user.profilePic}" alt="${escapeHtml(user.name)}" class="avatar avatar-2xl">`
            : `<div class="avatar avatar-2xl avatar-placeholder">${user.name.charAt(0).toUpperCase()}</div>`
          }
          ${isOwnProfile ? `
            <label class="profile-avatar-edit" for="profile-pic-input">
              ${icons.camera}
              <input type="file" id="profile-pic-input" accept="image/*" style="display:none" onchange="uploadProfilePic(this.files[0])">
            </label>
          ` : ''}
        </div>

        <div class="profile-header-actions">
          ${isOwnProfile
            ? `<button class="btn btn-outline" onclick="openEditProfileModal()">Edit Profile</button>`
            : `<button class="btn ${isFollowing ? 'btn-outline' : 'btn-primary'}" id="follow-btn" onclick="handleFollowToggle('${user._id}')">
                ${isFollowing ? 'Following' : 'Follow'}
              </button>`
          }
        </div>

        <h1 class="profile-name">${escapeHtml(user.name)}</h1>
        <div class="profile-username">@${escapeHtml(user.username)}</div>
        ${user.bio ? `<p class="profile-bio">${escapeHtml(user.bio)}</p>` : ''}

        <div class="profile-details">
          ${user.location ? `<span class="profile-detail">${icons.mapPin} ${escapeHtml(user.location)}</span>` : ''}
          ${user.website ? `<span class="profile-detail">${icons.link} <a href="${escapeHtml(user.website)}" target="_blank" rel="noopener">${escapeHtml(user.website.replace(/^https?:\/\//, ''))}</a></span>` : ''}
          <span class="profile-detail">${icons.calendar} Joined ${formatFullDate(user.createdAt)}</span>
        </div>

        <div class="profile-stats">
          <span class="profile-stat" onclick="showFollowingModal('${user._id}')">
            <strong>${formatNumber(user.followingCount)}</strong> Following
          </span>
          <span class="profile-stat" onclick="showFollowersModal('${user._id}')">
            <strong>${formatNumber(user.followersCount)}</strong> Followers
          </span>
          <span class="profile-stat">
            <strong>${formatNumber(user.postCount)}</strong> Posts
          </span>
        </div>
      </div>

      <!-- Post tabs -->
      <div class="tabs">
        <div class="tab active">Posts</div>
      </div>

      <!-- Posts -->
      <div id="profile-posts"></div>
    `;

    // Load user posts
    loadProfilePosts(user._id);
    setupProfileInfiniteScroll(user._id);

  } catch (error) {
    profileContainer.innerHTML = `
      <div class="empty-state">
        <h3>User not found</h3>
        <p>${escapeHtml(error.message)}</p>
        <a href="/home" class="btn btn-primary" style="margin-top:var(--space-4)">Back to Home</a>
      </div>
    `;
  }
}

/**
 * Load profile posts
 */
async function loadProfilePosts(userId) {
  if (profilePostsLoading || !profilePostsHasMore) return;
  profilePostsLoading = true;

  const container = document.getElementById('profile-posts');
  if (!container) return;

  if (profilePostPage === 1) {
    container.innerHTML = renderPostSkeleton(2);
  }

  try {
    const data = await postAPI.getUserPosts(userId, profilePostPage);
    const currentUser = getCurrentUser();

    if (profilePostPage === 1) container.innerHTML = '';

    if (data.posts.length === 0 && profilePostPage === 1) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">${icons.edit}</div>
          <h3>No posts yet</h3>
          <p>When this user posts something, it will appear here.</p>
        </div>
      `;
      profilePostsHasMore = false;
      return;
    }

    data.posts.forEach(post => {
      container.insertAdjacentHTML('beforeend', renderPostCard(post, currentUser));
    });

    profilePostsHasMore = data.hasMore !== false && data.posts.length > 0;
    profilePostPage++;
  } catch (error) {
    showToast('Failed to load posts.', 'error');
  } finally {
    profilePostsLoading = false;
  }
}

/**
 * Infinite scroll for profile posts
 */
function setupProfileInfiniteScroll(userId) {
  window.addEventListener('scroll', debounce(() => {
    if (profilePostsLoading || !profilePostsHasMore) return;
    const scrollTop = window.scrollY;
    const windowHeight = window.innerHeight;
    const docHeight = document.documentElement.scrollHeight;
    if (scrollTop + windowHeight >= docHeight - 500) {
      loadProfilePosts(userId);
    }
  }, 150));
}

/**
 * Handle follow/unfollow
 */
async function handleFollowToggle(userId) {
  const btn = document.getElementById('follow-btn');
  if (!btn) return;

  try {
    const data = await userAPI.toggleFollow(userId);
    if (data.followed) {
      btn.textContent = 'Following';
      btn.className = 'btn btn-outline';
    } else {
      btn.textContent = 'Follow';
      btn.className = 'btn btn-primary';
    }
    showToast(data.message, 'success');

    // Update follower count
    loadProfile();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/**
 * Upload profile picture
 */
async function uploadProfilePic(file) {
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    showToast('Image must be under 5MB.', 'error');
    return;
  }

  try {
    const formData = new FormData();
    formData.append('image', file);
    const data = await userAPI.uploadProfilePic(formData);

    // Update current user in localStorage
    const user = getCurrentUser();
    if (user) {
      user.profilePic = data.profilePic;
      setCurrentUser(user);
    }

    showToast('Profile picture updated!', 'success');
    loadProfile();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/**
 * Upload cover photo
 */
async function uploadCoverPhoto(file) {
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    showToast('Image must be under 5MB.', 'error');
    return;
  }

  try {
    const formData = new FormData();
    formData.append('image', file);
    const data = await userAPI.uploadCoverPhoto(formData);

    showToast('Cover photo updated!', 'success');
    loadProfile();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/**
 * Open edit profile modal
 */
function openEditProfileModal() {
  const user = profileUser || getCurrentUser();
  if (!user) return;

  const modalHtml = `
    <div class="modal-overlay active" id="edit-profile-modal" onclick="if(event.target===this)this.remove()">
      <div class="modal">
        <div class="modal-header">
          <h3>Edit Profile</h3>
          <button class="btn-icon btn-ghost btn-sm" onclick="document.getElementById('edit-profile-modal').remove()">
            ${icons.x}
          </button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Name</label>
            <input class="form-input" type="text" id="edit-name" value="${escapeHtml(user.name)}" maxlength="50">
          </div>
          <div class="form-group">
            <label class="form-label">Bio</label>
            <textarea class="form-textarea" id="edit-bio" maxlength="160" rows="3" placeholder="Tell people about yourself">${escapeHtml(user.bio || '')}</textarea>
            <div style="text-align:right;font-size:var(--font-xs);color:var(--text-tertiary);margin-top:var(--space-1)">
              <span id="bio-count">${(user.bio || '').length}</span>/160
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Location</label>
            <input class="form-input" type="text" id="edit-location" value="${escapeHtml(user.location || '')}" placeholder="Where are you based?" maxlength="100">
          </div>
          <div class="form-group">
            <label class="form-label">Website</label>
            <input class="form-input" type="url" id="edit-website" value="${escapeHtml(user.website || '')}" placeholder="https://yourwebsite.com" maxlength="200">
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline" onclick="document.getElementById('edit-profile-modal').remove()">Cancel</button>
          <button class="btn btn-primary" onclick="submitEditProfile()">Save</button>
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', modalHtml);

  // Bio character counter
  const bioInput = document.getElementById('edit-bio');
  bioInput.addEventListener('input', () => {
    document.getElementById('bio-count').textContent = bioInput.value.length;
  });
}

/**
 * Submit profile edits
 */
async function submitEditProfile() {
  const name = document.getElementById('edit-name').value.trim();
  const bio = document.getElementById('edit-bio').value.trim();
  const location = document.getElementById('edit-location').value.trim();
  const website = document.getElementById('edit-website').value.trim();

  if (!name || name.length < 2) {
    showToast('Name must be at least 2 characters.', 'error');
    return;
  }

  try {
    const { user } = await userAPI.updateProfile({ name, bio, location, website });

    // Update localStorage
    const currentUser = getCurrentUser();
    if (currentUser) {
      currentUser.name = user.name;
      currentUser.bio = user.bio;
      setCurrentUser(currentUser);
    }

    document.getElementById('edit-profile-modal').remove();
    showToast('Profile updated!', 'success');

    // Reload profile
    profilePostPage = 1;
    profilePostsHasMore = true;
    loadProfile();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/**
 * Show followers modal
 */
async function showFollowersModal(userId) {
  try {
    const { followers } = await userAPI.getFollowers(userId);
    showUserListModal('Followers', followers);
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/**
 * Show following modal
 */
async function showFollowingModal(userId) {
  try {
    const { following } = await userAPI.getFollowing(userId);
    showUserListModal('Following', following);
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/**
 * Generic user list modal
 */
function showUserListModal(title, users) {
  const listHtml = users.length > 0
    ? users.map(u => `
        <div class="user-item" onclick="navigateToProfile('${u.username}'); document.getElementById('user-list-modal').remove();">
          ${renderAvatar(u)}
          <div class="user-item-info">
            <div class="user-item-name">${escapeHtml(u.name)}</div>
            <div class="user-item-username">@${escapeHtml(u.username)}</div>
          </div>
        </div>
      `).join('')
    : '<p style="text-align:center;color:var(--text-tertiary);padding:var(--space-8)">No users to show</p>';

  const modalHtml = `
    <div class="modal-overlay active" id="user-list-modal" onclick="if(event.target===this)this.remove()">
      <div class="modal">
        <div class="modal-header">
          <h3>${title}</h3>
          <button class="btn-icon btn-ghost btn-sm" onclick="document.getElementById('user-list-modal').remove()">
            ${icons.x}
          </button>
        </div>
        <div class="modal-body" style="max-height:400px;overflow-y:auto;padding:var(--space-2)">
          ${listHtml}
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', modalHtml);
}
