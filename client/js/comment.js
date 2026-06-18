/**
 * ConnectHub — Comment Module
 * Handles comments, nested replies, and comment UI rendering.
 */

/**
 * Toggle comments section for a post
 */
async function toggleComments(postId) {
  const section = document.getElementById(`comments-${postId}`);
  if (!section) return;

  if (section.classList.contains('hidden')) {
    section.classList.remove('hidden');
    await loadComments(postId);
  } else {
    section.classList.add('hidden');
  }
}

/**
 * Load comments for a post
 */
async function loadComments(postId, page = 1) {
  const section = document.getElementById(`comments-${postId}`);
  if (!section) return;

  if (page === 1) {
    section.innerHTML = '<div class="loading-center"><div class="spinner"></div></div>';
  }

  try {
    const { comments, hasMore } = await commentAPI.getAll(postId, page);
    const currentUser = getCurrentUser();

    if (page === 1) {
      section.innerHTML = '';

      // Comment input
      section.innerHTML += `
        <div class="comment-input-container">
          ${renderAvatar(currentUser, 'avatar-sm')}
          <input class="form-input" type="text" placeholder="Write a comment..." 
            id="comment-input-${postId}"
            onkeypress="if(event.key==='Enter')submitComment('${postId}')">
          <button class="btn btn-primary btn-sm" onclick="submitComment('${postId}')">Post</button>
        </div>
      `;
    }

    // Remove existing load-more if present
    const existingLoadMore = section.querySelector('.load-more-comments');
    if (existingLoadMore) existingLoadMore.remove();

    // Render comments
    comments.forEach(comment => {
      section.insertAdjacentHTML('beforeend', renderComment(comment, currentUser, postId));
    });

    // Load more button
    if (hasMore) {
      section.insertAdjacentHTML('beforeend', `
        <div class="load-more-comments" style="text-align:center;padding:var(--space-3)">
          <button class="btn btn-ghost btn-sm" onclick="loadComments('${postId}', ${page + 1}); this.parentElement.remove();">
            Load more comments
          </button>
        </div>
      `);
    }

    if (comments.length === 0 && page === 1) {
      section.insertAdjacentHTML('beforeend', `
        <div style="text-align:center;padding:var(--space-6);color:var(--text-tertiary);font-size:var(--font-sm)">
          No comments yet. Be the first to comment!
        </div>
      `);
    }
  } catch (error) {
    section.innerHTML = `<div style="text-align:center;padding:var(--space-4);color:var(--error)">Failed to load comments.</div>`;
  }
}

/**
 * Render a single comment
 */
function renderComment(comment, currentUser, postId) {
  const isAuthor = currentUser && comment.user._id === currentUser._id;
  const replyCount = comment.replyCount || 0;

  return `
    <div class="comment-item animate-fadeIn" id="comment-${comment._id}">
      <a href="/profile?user=${comment.user.username}">
        ${renderAvatar(comment.user, 'avatar-sm')}
      </a>
      <div class="comment-body">
        <div>
          <span class="comment-author" onclick="navigateToProfile('${comment.user.username}')">${escapeHtml(comment.user.name)}</span>
          <span class="comment-handle">@${escapeHtml(comment.user.username)} · ${formatDate(comment.createdAt)}</span>
        </div>
        <p class="comment-text" id="comment-text-${comment._id}">${escapeHtml(comment.text)}</p>
        <div class="comment-actions">
          <span class="comment-action" onclick="toggleReplyInput('${comment._id}', '${postId}')">Reply</span>
          ${replyCount > 0 ? `<span class="comment-action" onclick="loadReplies('${comment._id}')">View ${replyCount} ${replyCount === 1 ? 'reply' : 'replies'}</span>` : ''}
          ${isAuthor ? `
            <span class="comment-action" onclick="editComment('${comment._id}')">Edit</span>
            <span class="comment-action" style="color:var(--error)" onclick="deleteComment('${comment._id}', '${postId}')">Delete</span>
          ` : ''}
        </div>
        <div id="reply-input-${comment._id}" class="hidden" style="margin-top:var(--space-2)"></div>
        <div id="replies-${comment._id}" class="comment-replies"></div>
      </div>
    </div>
  `;
}

/**
 * Submit a new comment
 */
async function submitComment(postId) {
  const input = document.getElementById(`comment-input-${postId}`);
  if (!input || !input.value.trim()) return;

  const text = input.value.trim();
  input.disabled = true;

  try {
    const { comment } = await commentAPI.add(postId, text);
    const currentUser = getCurrentUser();
    const section = document.getElementById(`comments-${postId}`);

    // Remove empty state message if present
    const emptyMsg = section.querySelector('[style*="text-align:center"][style*="color:var(--text-tertiary)"]');
    if (emptyMsg) emptyMsg.remove();

    // Insert after the input container
    const inputContainer = section.querySelector('.comment-input-container');
    inputContainer.insertAdjacentHTML('afterend', renderComment({ ...comment, replyCount: 0 }, currentUser, postId));

    // Update comment count on the post action button
    const postCard = document.getElementById(`post-${postId}`);
    if (postCard) {
      const commentBtn = postCard.querySelector('.post-action:nth-child(2) span');
      if (commentBtn) {
        const current = parseInt(commentBtn.textContent) || 0;
        commentBtn.textContent = formatNumber(current + 1);
      }
    }

    input.value = '';
    showToast('Comment added!', 'success');
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    input.disabled = false;
    input.focus();
  }
}

/**
 * Toggle reply input for a comment
 */
function toggleReplyInput(commentId, postId) {
  const container = document.getElementById(`reply-input-${commentId}`);
  if (!container) return;

  if (container.classList.contains('hidden')) {
    container.classList.remove('hidden');
    const currentUser = getCurrentUser();
    container.innerHTML = `
      <div style="display:flex;gap:var(--space-2);align-items:center">
        <input class="form-input" type="text" placeholder="Write a reply..." style="font-size:var(--font-sm)"
          id="reply-text-${commentId}"
          onkeypress="if(event.key==='Enter')submitReply('${commentId}','${postId}')">
        <button class="btn btn-primary btn-sm" onclick="submitReply('${commentId}','${postId}')">Reply</button>
      </div>
    `;
    document.getElementById(`reply-text-${commentId}`).focus();
  } else {
    container.classList.add('hidden');
    container.innerHTML = '';
  }
}

/**
 * Submit a reply to a comment
 */
async function submitReply(commentId, postId) {
  const input = document.getElementById(`reply-text-${commentId}`);
  if (!input || !input.value.trim()) return;

  try {
    const { reply } = await commentAPI.addReply(commentId, input.value.trim());
    const currentUser = getCurrentUser();
    const repliesContainer = document.getElementById(`replies-${commentId}`);

    if (repliesContainer) {
      repliesContainer.insertAdjacentHTML('beforeend', `
        <div class="comment-item animate-fadeIn" id="comment-${reply._id}" style="padding:var(--space-3) 0">
          ${renderAvatar(reply.user, 'avatar-sm')}
          <div class="comment-body" style="margin-left:var(--space-2)">
            <span class="comment-author">${escapeHtml(reply.user.name)}</span>
            <span class="comment-handle">@${escapeHtml(reply.user.username)} · ${formatDate(reply.createdAt)}</span>
            <p class="comment-text">${escapeHtml(reply.text)}</p>
          </div>
        </div>
      `);
    }

    // Hide reply input
    const container = document.getElementById(`reply-input-${commentId}`);
    container.classList.add('hidden');
    container.innerHTML = '';

    showToast('Reply added!', 'success');
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/**
 * Load replies for a comment
 */
async function loadReplies(commentId) {
  const container = document.getElementById(`replies-${commentId}`);
  if (!container) return;

  if (container.children.length > 0) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = '<div class="loading-center"><div class="spinner" style="width:16px;height:16px"></div></div>';

  try {
    const { replies } = await commentAPI.getReplies(commentId);
    container.innerHTML = '';

    replies.forEach(reply => {
      container.insertAdjacentHTML('beforeend', `
        <div class="comment-item animate-fadeIn" id="comment-${reply._id}" style="padding:var(--space-3) 0">
          <a href="/profile?user=${reply.user.username}">
            ${renderAvatar(reply.user, 'avatar-sm')}
          </a>
          <div class="comment-body" style="margin-left:var(--space-2)">
            <span class="comment-author">${escapeHtml(reply.user.name)}</span>
            <span class="comment-handle">@${escapeHtml(reply.user.username)} · ${formatDate(reply.createdAt)}</span>
            <p class="comment-text">${escapeHtml(reply.text)}</p>
          </div>
        </div>
      `);
    });

    if (replies.length === 0) {
      container.innerHTML = '<div style="padding:var(--space-2);color:var(--text-tertiary);font-size:var(--font-xs)">No replies yet.</div>';
    }
  } catch (error) {
    container.innerHTML = '<div style="color:var(--error);font-size:var(--font-xs)">Failed to load replies.</div>';
  }
}

/**
 * Edit a comment
 */
async function editComment(commentId) {
  const textEl = document.getElementById(`comment-text-${commentId}`);
  if (!textEl) return;

  const currentText = textEl.textContent;
  const newText = prompt('Edit your comment:', currentText);

  if (newText === null || newText.trim() === currentText) return;

  try {
    const { comment } = await commentAPI.update(commentId, newText.trim());
    textEl.textContent = comment.text;
    showToast('Comment updated!', 'success');
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/**
 * Delete a comment
 */
async function deleteComment(commentId, postId) {
  if (!confirm('Delete this comment?')) return;

  try {
    await commentAPI.delete(commentId);
    const el = document.getElementById(`comment-${commentId}`);
    if (el) el.remove();

    showToast('Comment deleted.', 'success');
  } catch (error) {
    showToast(error.message, 'error');
  }
}
