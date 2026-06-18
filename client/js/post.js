/**
 * ConnectHub — Post Module
 * Handles creating, editing, deleting posts, image upload preview, and like toggling.
 */

/**
 * Render a single post card
 */
function renderPostCard(post, currentUser) {
  const isAuthor = currentUser && post.author._id === currentUser._id;
  const isLiked = currentUser && post.likes && post.likes.some(id =>
    (typeof id === 'string' ? id : id._id || id) === currentUser._id
  );
  const likeCount = post.likes ? post.likes.length : 0;
  const commentCount = post.commentCount || 0;
  const shareCount = post.shares || 0;

  // Build image gallery
  let imagesHtml = '';
  if (post.images && post.images.length > 0) {
    const galleryClass = `gallery-${Math.min(post.images.length, 4)}`;
    const imgs = post.images.map(src =>
      `<img src="${escapeHtml(src)}" alt="Post image" loading="lazy" onclick="openImageViewer('${escapeHtml(src)}')">`
    ).join('');
    imagesHtml = `<div class="image-gallery ${galleryClass}">${imgs}</div>`;
  }

  return `
    <article class="post-card animate-fadeInUp" data-post-id="${post._id}" id="post-${post._id}">
      <div class="post-header">
        <a href="/profile/${post.author.username}" onclick="event.preventDefault(); navigateToProfile('${post.author.username}')">
          ${renderAvatar(post.author)}
        </a>
        <div class="post-author-info">
          <div class="post-meta">
            <a class="post-author-name" href="/profile/${post.author.username}" onclick="event.preventDefault(); navigateToProfile('${post.author.username}')">${escapeHtml(post.author.name)}</a>
            <span class="post-author-handle">@${escapeHtml(post.author.username)}</span>
            <span class="post-dot">·</span>
            <span class="post-time" title="${new Date(post.createdAt).toLocaleString()}">${formatDate(post.createdAt)}</span>
          </div>
        </div>
        ${isAuthor ? `
          <div class="dropdown">
            <button class="btn-icon btn-ghost btn-sm" onclick="toggleDropdown(this)">
              ${icons.more}
            </button>
            <div class="dropdown-menu">
              <button class="dropdown-item" onclick="openEditPostModal('${post._id}')">
                ${icons.edit} Edit Post
              </button>
              <div class="dropdown-divider"></div>
              <button class="dropdown-item danger" onclick="deletePost('${post._id}')">
                ${icons.trash} Delete Post
              </button>
            </div>
          </div>
        ` : ''}
      </div>

      ${post.content ? `<div class="post-content">${escapeHtml(post.content)}</div>` : ''}
      ${imagesHtml}

      <div class="post-actions">
        <button class="post-action ${isLiked ? 'liked' : ''}" onclick="handleLike('${post._id}', this)" id="like-btn-${post._id}">
          ${isLiked ? icons.heartFilled : icons.heart}
          <span class="like-count">${likeCount > 0 ? formatNumber(likeCount) : ''}</span>
        </button>
        <button class="post-action" onclick="toggleComments('${post._id}')">
          ${icons.comment}
          <span>${commentCount > 0 ? formatNumber(commentCount) : ''}</span>
        </button>
        <button class="post-action" onclick="handleShare('${post._id}', this)">
          ${icons.share}
          <span>${shareCount > 0 ? formatNumber(shareCount) : ''}</span>
        </button>
      </div>

      <div class="comments-section hidden" id="comments-${post._id}"></div>
    </article>
  `;
}

/**
 * Handle like/unlike
 */
async function handleLike(postId, btn) {
  try {
    const data = await postAPI.toggleLike(postId);
    const countSpan = btn.querySelector('.like-count');

    if (data.liked) {
      btn.classList.add('liked');
      btn.querySelector('svg').outerHTML = icons.heartFilled;
    } else {
      btn.classList.remove('liked');
      btn.querySelector('svg').outerHTML = icons.heart;
    }

    countSpan.textContent = data.likeCount > 0 ? formatNumber(data.likeCount) : '';
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/**
 * Handle share
 */
async function handleShare(postId, btn) {
  try {
    // Copy link to clipboard
    const url = `${window.location.origin}/home?post=${postId}`;

    if (navigator.clipboard) {
      await navigator.clipboard.writeText(url);
    }

    const data = await postAPI.share(postId);
    const countSpan = btn.querySelector('span');
    countSpan.textContent = data.shares > 0 ? formatNumber(data.shares) : '';

    showToast('Link copied to clipboard!', 'success');
  } catch (error) {
    showToast('Failed to share post.', 'error');
  }
}

/**
 * Delete post
 */
async function deletePost(postId) {
  if (!confirm('Are you sure you want to delete this post?')) return;

  try {
    await postAPI.delete(postId);
    const postEl = document.getElementById(`post-${postId}`);
    if (postEl) {
      postEl.style.animation = 'fadeIn 0.3s ease reverse forwards';
      setTimeout(() => postEl.remove(), 300);
    }
    showToast('Post deleted successfully.', 'success');
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/**
 * Open edit post modal
 */
async function openEditPostModal(postId) {
  try {
    const { post } = await postAPI.getPost(postId);

    // Create modal
    const modalHtml = `
      <div class="modal-overlay active" id="edit-post-modal" onclick="if(event.target===this)this.remove()">
        <div class="modal">
          <div class="modal-header">
            <h3>Edit Post</h3>
            <button class="btn-icon btn-ghost btn-sm" onclick="document.getElementById('edit-post-modal').remove()">
              ${icons.x}
            </button>
          </div>
          <div class="modal-body">
            <textarea class="form-textarea" id="edit-post-content" placeholder="What's on your mind?" rows="4">${escapeHtml(post.content)}</textarea>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" onclick="document.getElementById('edit-post-modal').remove()">Cancel</button>
            <button class="btn btn-primary" onclick="submitEditPost('${postId}')">Save Changes</button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    document.getElementById('edit-post-content').focus();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/**
 * Submit edited post
 */
async function submitEditPost(postId) {
  const content = document.getElementById('edit-post-content').value.trim();

  try {
    const { post } = await postAPI.update(postId, { content });

    // Update the post content in the DOM
    const postEl = document.getElementById(`post-${postId}`);
    if (postEl) {
      const contentEl = postEl.querySelector('.post-content');
      if (contentEl) {
        contentEl.textContent = post.content;
      }
    }

    document.getElementById('edit-post-modal').remove();
    showToast('Post updated successfully.', 'success');
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/**
 * Toggle dropdown menu
 */
function toggleDropdown(btn) {
  const menu = btn.nextElementSibling;
  // Close other dropdowns first
  document.querySelectorAll('.dropdown-menu.active').forEach(m => {
    if (m !== menu) m.classList.remove('active');
  });
  menu.classList.toggle('active');
  event.stopPropagation();
}

/**
 * Create post with image upload
 */
function setupCreatePost() {
  const textarea = document.getElementById('create-post-textarea');
  const imageInput = document.getElementById('post-image-input');
  const previewContainer = document.getElementById('image-preview-container');
  const submitBtn = document.getElementById('create-post-btn');

  if (!textarea || !submitBtn) return;

  let selectedFiles = [];

  // Auto-resize textarea
  textarea.addEventListener('input', () => {
    textarea.style.height = 'auto';
    textarea.style.height = textarea.scrollHeight + 'px';

    // Enable/disable submit
    submitBtn.disabled = !textarea.value.trim() && selectedFiles.length === 0;
  });

  // Image selection
  if (imageInput) {
    imageInput.addEventListener('change', (e) => {
      const files = Array.from(e.target.files);

      if (selectedFiles.length + files.length > 4) {
        showToast('Maximum 4 images allowed.', 'warning');
        return;
      }

      files.forEach(file => {
        if (file.size > 5 * 1024 * 1024) {
          showToast(`${file.name} is too large (max 5MB).`, 'warning');
          return;
        }
        selectedFiles.push(file);
      });

      renderImagePreviews();
      submitBtn.disabled = !textarea.value.trim() && selectedFiles.length === 0;
      imageInput.value = '';
    });
  }

  function renderImagePreviews() {
    if (!previewContainer) return;
    previewContainer.innerHTML = selectedFiles.map((file, index) => {
      const url = URL.createObjectURL(file);
      return `
        <div class="image-preview-item">
          <img src="${url}" alt="Preview">
          <button class="image-preview-remove" onclick="removeImagePreview(${index})">×</button>
        </div>
      `;
    }).join('');
  }

  // Make removeImagePreview global
  window.removeImagePreview = (index) => {
    selectedFiles.splice(index, 1);
    renderImagePreviews();
    submitBtn.disabled = !textarea.value.trim() && selectedFiles.length === 0;
  };

  // Submit post
  submitBtn.addEventListener('click', async () => {
    const content = textarea.value.trim();

    if (!content && selectedFiles.length === 0) {
      showToast('Write something or add an image.', 'warning');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<div class="spinner" style="width:16px;height:16px;border-width:2px"></div>';

    try {
      const formData = new FormData();
      if (content) formData.append('content', content);
      selectedFiles.forEach(file => formData.append('images', file));

      const { post } = await postAPI.create(formData);

      // Prepend to feed
      const feedContainer = document.getElementById('feed-posts');
      if (feedContainer) {
        const currentUser = getCurrentUser();
        feedContainer.insertAdjacentHTML('afterbegin', renderPostCard(post, currentUser));
      }

      // Reset
      textarea.value = '';
      textarea.style.height = 'auto';
      selectedFiles = [];
      if (previewContainer) previewContainer.innerHTML = '';

      showToast('Post created!', 'success');
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Post';
    }
  });
}

/**
 * Open full-screen image viewer
 */
function openImageViewer(src) {
  const viewer = document.createElement('div');
  viewer.className = 'modal-overlay active';
  viewer.style.cursor = 'zoom-out';
  viewer.onclick = () => viewer.remove();
  viewer.innerHTML = `<img src="${src}" style="max-width:90%;max-height:90%;object-fit:contain;border-radius:var(--radius-lg);animation:scaleIn 0.3s ease">`;
  document.body.appendChild(viewer);
}

/**
 * Navigate to profile
 */
function navigateToProfile(username) {
  window.location.href = `/profile?user=${username}`;
}
