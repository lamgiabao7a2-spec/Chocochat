/* ChocoChat Pro – PWA registration, install prompt & offline status */
(function () {
  'use strict';

  const DISMISS_KEY = 'choco_pwa_install_dismissed_v1';
  let deferredPrompt = null;
  let installToast = null;
  let updateToast = null;
  let offlineBadge = null;

  function makeToast(extraClass) {
    const el = document.createElement('div');
    el.className = 'choco-pwa-toast' + (extraClass ? ' ' + extraClass : '');
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
    return el;
  }

  function showInstallPrompt() {
    if (!deferredPrompt) return;
    if (localStorage.getItem(DISMISS_KEY) === '1') return;
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return;

    if (!installToast) {
      installToast = makeToast('choco-pwa-install-toast');
    }
    installToast.innerHTML = '';

    const text = document.createElement('span');
    text.textContent = 'Cài ChocoChat lên màn hình chính?';

    const btnInstall = document.createElement('button');
    btnInstall.type = 'button';
    btnInstall.className = 'choco-pwa-btn choco-pwa-btn-primary';
    btnInstall.textContent = 'Cài app';
    btnInstall.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      installToast.classList.remove('is-visible');
      deferredPrompt.prompt();
      try {
        await deferredPrompt.userChoice;
      } finally {
        deferredPrompt = null;
      }
    });

    const btnClose = document.createElement('button');
    btnClose.type = 'button';
    btnClose.className = 'choco-pwa-btn choco-pwa-btn-ghost';
    btnClose.textContent = 'Để sau';
    btnClose.addEventListener('click', () => {
      localStorage.setItem(DISMISS_KEY, '1');
      installToast.classList.remove('is-visible');
    });

    installToast.append(text, btnInstall, btnClose);
    requestAnimationFrame(() => installToast.classList.add('is-visible'));
  }

  function showUpdateToast(worker) {
    if (!updateToast) {
      updateToast = makeToast('choco-pwa-update-toast');
    }
    updateToast.innerHTML = '';

    const text = document.createElement('span');
    text.textContent = 'Có bản cập nhật mới cho ChocoChat.';

    const btnReload = document.createElement('button');
    btnReload.type = 'button';
    btnReload.className = 'choco-pwa-btn choco-pwa-btn-primary';
    btnReload.textContent = 'Cập nhật';
    btnReload.addEventListener('click', () => {
      worker.postMessage({ type: 'SKIP_WAITING' });
    });

    const btnClose = document.createElement('button');
    btnClose.type = 'button';
    btnClose.className = 'choco-pwa-btn choco-pwa-btn-ghost';
    btnClose.textContent = 'Đóng';
    btnClose.addEventListener('click', () => {
      updateToast.classList.remove('is-visible');
    });

    updateToast.append(text, btnReload, btnClose);
    requestAnimationFrame(() => updateToast.classList.add('is-visible'));
  }

  function syncOfflineBadge() {
    if (navigator.onLine) {
      if (offlineBadge) {
        offlineBadge.remove();
        offlineBadge = null;
      }
      return;
    }
    if (!offlineBadge) {
      offlineBadge = document.createElement('div');
      offlineBadge.className = 'choco-pwa-offline';
      offlineBadge.textContent = 'Đang ngoại tuyến (chế độ Offline)';
      document.body.appendChild(offlineBadge);
    }
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    setTimeout(showInstallPrompt, 2500);
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    if (installToast) installToast.classList.remove('is-visible');
  });

  window.addEventListener('online', syncOfflineBadge);
  window.addEventListener('offline', syncOfflineBadge);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncOfflineBadge);
  } else {
    syncOfflineBadge();
  }

  // Register Service Worker on HTTPS or localhost
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('./sw.js', { scope: './' })
        .then((reg) => {
          if (reg.waiting) {
            showUpdateToast(reg.waiting);
          }
          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            if (!newWorker) return;
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                showUpdateToast(newWorker);
              }
            });
          });
        })
        .catch((err) => {
          console.warn('[ChocoChat PWA] Không thể đăng ký Service Worker:', err);
        });
    });
  }
})();
