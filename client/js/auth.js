/**
 * ConnectHub — Auth Page Logic
 * Handles login, registration, forgot password, and form switching.
 */

document.addEventListener('DOMContentLoaded', () => {
  initTheme();

  // Redirect if already logged in
  if (isAuthenticated()) {
    window.location.href = '/home';
    return;
  }

  setupAuthTabs();
  setupLoginForm();
  setupRegisterForm();
  setupForgotPassword();
});

/**
 * Toggle between Login and Register forms
 */
function setupAuthTabs() {
  const tabs = document.querySelectorAll('.auth-tab');
  const forms = document.querySelectorAll('.auth-form');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;

      tabs.forEach(t => t.classList.remove('active'));
      forms.forEach(f => f.classList.remove('active'));

      tab.classList.add('active');
      document.getElementById(`${target}-form`).classList.add('active');
    });
  });
}

/**
 * Login form submission
 */
function setupLoginForm() {
  const form = document.getElementById('login-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const login = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const rememberMe = document.getElementById('remember-me')?.checked;
    const submitBtn = form.querySelector('button[type="submit"]');

    if (!login || !password) {
      showToast('Please fill in all fields.', 'error');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<div class="spinner" style="width:20px;height:20px;border-width:2px"></div> Signing in...';

    try {
      const data = await authAPI.login({ login, password });

      setToken(data.token);
      setCurrentUser(data.user);

      if (rememberMe) {
        localStorage.setItem('connecthub_remember', 'true');
      }

      showToast('Welcome back! Redirecting...', 'success');

      setTimeout(() => {
        window.location.href = '/home';
      }, 500);
    } catch (error) {
      showToast(error.message, 'error');
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Sign In';
    }
  });
}

/**
 * Registration form submission
 */
function setupRegisterForm() {
  const form = document.getElementById('register-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('reg-name').value.trim();
    const username = document.getElementById('reg-username').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const confirmPassword = document.getElementById('reg-confirm-password').value;
    const submitBtn = form.querySelector('button[type="submit"]');

    // Validation
    if (!name || !username || !email || !password || !confirmPassword) {
      showToast('Please fill in all fields.', 'error');
      return;
    }

    if (password.length < 6) {
      showToast('Password must be at least 6 characters.', 'error');
      return;
    }

    if (password !== confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<div class="spinner" style="width:20px;height:20px;border-width:2px"></div> Creating account...';

    try {
      const data = await authAPI.register({ name, username, email, password, confirmPassword });

      setToken(data.token);
      setCurrentUser(data.user);

      showToast('Account created successfully!', 'success');

      setTimeout(() => {
        window.location.href = '/home';
      }, 500);
    } catch (error) {
      showToast(error.message, 'error');
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Create Account';
    }
  });
}

/**
 * Forgot password modal
 */
function setupForgotPassword() {
  const forgotLink = document.getElementById('forgot-password-link');
  const modal = document.getElementById('forgot-password-modal');
  const closeBtn = modal?.querySelector('.modal-close');
  const form = document.getElementById('forgot-password-form');

  if (!forgotLink || !modal) return;

  forgotLink.addEventListener('click', (e) => {
    e.preventDefault();
    modal.classList.add('active');
  });

  closeBtn?.addEventListener('click', () => {
    modal.classList.remove('active');
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('active');
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('forgot-email').value.trim();
    const submitBtn = form.querySelector('button[type="submit"]');

    if (!email) {
      showToast('Please enter your email.', 'error');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending...';

    try {
      const data = await authAPI.forgotPassword(email);
      showToast(data.message || 'Reset link sent if account exists.', 'success');
      modal.classList.remove('active');
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send Reset Link';
    }
  });
}

/**
 * Toggle password visibility
 */
function togglePasswordVisibility(inputId, btn) {
  const input = document.getElementById(inputId);
  if (input.type === 'password') {
    input.type = 'text';
    btn.innerHTML = icons.eyeOff;
  } else {
    input.type = 'password';
    btn.innerHTML = icons.eye;
  }
}
