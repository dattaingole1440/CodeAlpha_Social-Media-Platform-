/**
 * ConnectHub — Notifications Page Logic
 * Handles notification list, mark as read, and notification rendering.
 */

let notifPage = 1;
let notifLoading = false;
let notifHasMore = true;

document.addEventListener('DOMContentLoaded', () => {
  initTheme();

  if (!isAuthenticated()) {
    window.location.href = '/';
    return;
  }

  initSidebar();
  loadNotifications();
  setupNotifScroll();
  updateNotificationBadge();
});

/**
 * Load notifications
 */
async function loadNotifications() {
  if (notifLoading || !notifHasMore) return;
  notifLoading = true;

  const container = document.getElementById('notification-list');
  if (!container) return;

  if (notifPage === 1) {
    container.innerHTML = '<div class="loading-center"><div class="spinner spinner-lg"></div></div>';
  }

  try {
    const { notifications, hasMore } = await notificationAPI.getAll(notifPage);

    if (notifPage === 1) container.innerHTML = '';

    if (notifications.length === 0 && notifPage === 1) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">${icons.bell}</div>
          <h3>No notifications</h3>
          <p>You're all caught up! Notifications about likes, comments, and follows will appear here.</p>
        </div>
      `;
      notifHasMore = false;
      return;
    }

    notifications.forEach(notif => {
      container.insertAdjacentHTML('beforeend', renderNotification(notif));
    });

    notifHasMore = hasMore;
    notifPage++;
  } catch (error) {
    if (notifPage === 1) {
      container.innerHTML = `<div class="empty-state"><h3>Failed to load notifications</h3></div>`;
    }
  } finally {
    notifLoading = false;
  }
}

/**
 * Render a notification item
 */
function renderNotification(notif) {
  const typeConfig = {
    like: {
      icon: icons.heartFilled,
      iconClass: 'type-like',
      text: 'liked your post'
    },
    comment: {
      icon: icons.comment,
      iconClass: 'type-comment',
      text: 'commented on your post'
    },
    follow: {
      icon: icons.user,
      iconClass: 'type-follow',
      text: 'started following you'
    },
    reply: {
      icon: icons.reply,
      iconClass: 'type-reply',
      text: 'replied to your comment'
    }
  };

  const config = typeConfig[notif.type] || typeConfig.like;
  const sender = notif.sender || { name: 'Unknown', username: 'unknown' };

  return `
    <div class="notification-item ${notif.read ? '' : 'unread'} animate-fadeIn" 
      onclick="handleNotificationClick('${notif._id}', '${notif.type}', '${sender.username}')"
      id="notif-${notif._id}">
      ${renderAvatar(sender, 'avatar-md')}
      <div class="notification-content">
        <p class="notification-text">
          <strong>${escapeHtml(sender.name)}</strong> ${config.text}
        </p>
        <span class="notification-time">${formatDate(notif.createdAt)}</span>
      </div>
      <div class="notification-icon ${config.iconClass}">
        ${config.icon}
      </div>
      ${!notif.read ? '<div class="notification-unread-dot"></div>' : ''}
    </div>
  `;
}

/**
 * Handle notification click
 */
async function handleNotificationClick(notifId, type, senderUsername) {
  try {
    // Mark as read
    await notificationAPI.markAsRead(notifId);
    const el = document.getElementById(`notif-${notifId}`);
    if (el) {
      el.classList.remove('unread');
      const dot = el.querySelector('.notification-unread-dot');
      if (dot) dot.remove();
    }

    // Navigate based on type
    if (type === 'follow') {
      navigateToProfile(senderUsername);
    } else {
      // For like, comment, reply — navigate to profile for now
      navigateToProfile(senderUsername);
    }
  } catch (error) {
    // Silent fail
  }
}

/**
 * Mark all notifications as read
 */
async function markAllNotificationsRead() {
  try {
    await notificationAPI.markAllRead();
    document.querySelectorAll('.notification-item.unread').forEach(el => {
      el.classList.remove('unread');
      const dot = el.querySelector('.notification-unread-dot');
      if (dot) dot.remove();
    });
    updateNotificationBadge();
    showToast('All notifications marked as read.', 'success');
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/**
 * Infinite scroll for notifications
 */
function setupNotifScroll() {
  window.addEventListener('scroll', debounce(() => {
    if (notifLoading || !notifHasMore) return;
    const scrollTop = window.scrollY;
    const windowHeight = window.innerHeight;
    const docHeight = document.documentElement.scrollHeight;
    if (scrollTop + windowHeight >= docHeight - 400) {
      loadNotifications();
    }
  }, 150));
}
