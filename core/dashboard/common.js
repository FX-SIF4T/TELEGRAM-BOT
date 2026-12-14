let botData = null;

function attachBotProfilePhoto(host, className = 'avatar-photo') {
    if (!host) return null;
    const avatar = document.createElement('img');
    avatar.className = className;
    avatar.alt = '';
    avatar.addEventListener('error', () => avatar.remove(), { once: true });
    avatar.addEventListener('load', () => {
        if (!avatar.naturalWidth) avatar.remove();
    }, { once: true });
    avatar.src = '/api/bot-avatar';
    host.prepend(avatar);
    return avatar;
}

async function loadBotData() {
    try {
        const response = await fetch('/api/bot-info');
        if (response.status === 401) {
            window.location.replace('/');
            return null;
        }
        if (!response.ok) throw new Error(`Bot information request failed (${response.status}).`);
        botData = await response.json();
        return botData;
    } catch (error) {
        console.error('Failed to load bot data:', error);
        return null;
    }
}

function showNotification(message) {
    document.querySelectorAll('.ri-toast').forEach(toast => toast.remove());

    const notification = document.createElement('div');
    notification.className = 'ri-toast';
    notification.setAttribute('role', 'status');

    const icon = document.createElement('span');
    icon.className = 'ri-toast-icon';
    icon.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg>';

    const text = document.createElement('span');
    text.textContent = String(message);

    notification.append(icon, text);
    document.body.appendChild(notification);

    window.setTimeout(() => {
        notification.classList.add('is-leaving');
        window.setTimeout(() => notification.remove(), 220);
    }, 3200);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function updateActiveNav(currentPage) {
    document.querySelectorAll('.nav-link').forEach(link => {
        const isCurrent = link.getAttribute('data-page') === currentPage;
        link.classList.toggle('is-active', isCurrent);
        if (isCurrent) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
    });
}
