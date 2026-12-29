(() => {
  const config = window.NAVME_FIREBASE_CONFIG;
  const loginPanel = document.querySelector('#login-panel');
  const trackerPanel = document.querySelector('#tracker-panel');
  const loginForm = document.querySelector('#login-form');
  const loginButton = loginForm.querySelector('button[type="submit"]');
  const loginError = document.querySelector('#login-error');
  const trackerError = document.querySelector('#tracker-error');
  const signOutButton = document.querySelector('#sign-out');
  const statusTitle = document.querySelector('#status-title');
  const statusDetail = document.querySelector('#status-detail');
  const statusDot = document.querySelector('#status-dot');
  const trackingMapView = document.querySelector('#tracking-view');
  const trackingMapToggle = document.querySelector('#tracking-map-toggle');
  const accountEmail = document.querySelector('#account-email');
  const coordinates = document.querySelector('#coordinates');
  const locationUpdated = document.querySelector('#location-updated');
  const speed = document.querySelector('#speed');
  const batteryLabel = document.querySelector('#battery-label');
  const batteryUpdated = document.querySelector('#battery-updated');
  const batteryIcon = document.querySelector('.battery-icon');
  const batteryLevel = document.querySelector('#battery-level');
  const chatForm = document.querySelector('#chat-form');
  const chatComposer = document.querySelector('#chat-composer');
  const chatEmojiPicker = document.querySelector('#chat-emoji-picker');
  const chatEmojiToggle = document.querySelector('#chat-emoji-toggle');
  const chatContactList = document.querySelector('#chat-contact-list');
  const chatContactButton = document.querySelector('#chat-contact');
  const chatContactPreview = document.querySelector('#chat-contact-preview');
  const chatUnreadBadge = document.querySelector('#chat-unread-badge');
  const chatSoundToggle = document.querySelector('#chat-sound-toggle');
  const chatSoundSelect = document.querySelector('#chat-sound-select');
  const chatConversation = document.querySelector('#chat-conversation');
  const chatBackButton = document.querySelector('#chat-back');
  const chatClearButton = document.querySelector('#chat-clear');
  const chatMessages = document.querySelector('#chat-messages');
  const chatStatus = document.querySelector('#chat-status');
  const chatTypingIndicator = document.querySelector('#chat-typing-indicator');
  const chatInput = document.querySelector('#chat-input');
  const chatSendButton = document.querySelector('#chat-send');
  const chatError = document.querySelector('#chat-error');
  const recenterButton = document.querySelector('#recenter');
  const followToggle = document.querySelector('#follow-toggle');
  const mapLayerSelect = document.querySelector('#map-layer');
  const trackerLocationButton = document.querySelector(
    '#tracker-location-toggle',
  );
  const trackerLocationStatus = document.querySelector(
    '#tracker-location-status',
  );

  const trackerSessionStorageKey = 'navme-tracker-session';
  const heartbeatIntervalMs = 5000;
  const heartbeatTimeoutMs = 60000;
  const senderLeaseTimeoutMs = 60000;
  const liveLocationWindowMs = senderLeaseTimeoutMs;
  const typingStatusLifetimeMs = 6000;
  const typingInactivityMs = 5000;
  const chatFallbackPollIntervalMs = 5000;
  const maxChatMessages = 50;
  const maxChatMessageLength = 500;
  const chatNotificationSoundPreferenceKey = 'navme-chat-notification-sound';
  const notificationSoundAssets = {
    applepay: 'assets/tones/applepay.mp3',
    ding: 'assets/tones/ding.mp3',
  };
  const chatEmojiOptions = [
    ['😀', 'Grinning face'],
    ['😃', 'Grinning face with big eyes'],
    ['😄', 'Grinning face with smiling eyes'],
    ['😁', 'Beaming face'],
    ['😆', 'Grinning squinting face'],
    ['😅', 'Grinning face with sweat'],
    ['😂', 'Face with tears of joy'],
    ['🙂', 'Slightly smiling face'],
    ['🙃', 'Upside-down face'],
    ['😉', 'Winking face'],
    ['😊', 'Smiling face with smiling eyes'],
    ['😍', 'Smiling face with heart-eyes'],
    ['🥰', 'Smiling face with hearts'],
    ['😘', 'Face blowing a kiss'],
    ['😎', 'Smiling face with sunglasses'],
    ['🤔', 'Thinking face'],
    ['😢', 'Crying face'],
    ['😭', 'Loudly crying face'],
    ['😡', 'Enraged face'],
    ['😴', 'Sleeping face'],
    ['🤗', 'Hugging face'],
    ['🥳', 'Partying face'],
    ['🙏', 'Folded hands'],
    ['👋', 'Waving hand'],
    ['👍', 'Thumbs up'],
    ['👎', 'Thumbs down'],
    ['👏', 'Clapping hands'],
    ['🙌', 'Raising hands'],
    ['❤️', 'Red heart'],
    ['🧡', 'Orange heart'],
    ['💛', 'Yellow heart'],
    ['💚', 'Green heart'],
    ['💙', 'Blue heart'],
    ['💜', 'Purple heart'],
    ['💔', 'Broken heart'],
    ['💯', 'Hundred points'],
    ['🔥', 'Fire'],
    ['🎉', 'Party popper'],
    ['✅', 'Check mark button'],
    ['🤝', 'Handshake'],
    ['🚗', 'Car'],
    ['🏠', 'House'],
  ];
  let chatInputSelectionStart = 0;
  let chatInputSelectionEnd = 0;
  let user = null;
  let trackerActive = false;
  let senderSessionActive = false;
  let chatSending = false;
  let chatClearing = false;
  let lastRenderedChat = null;
  let lastKnownSenderMessageIds = null;
  let latestChatMessages = [];
  let chatConversationOpen = false;
  let localIsTyping = false;
  let localTypingLastUpdatedAt = 0;
  let localTypingHeartbeatTimer = null;
  let localTypingInactivityTimer = null;
  let typingStatusWrite = Promise.resolve();
  let notificationAudioContext = null;
  let selectedNotificationSound = 'applepay';
  const notificationSoundBuffers = new Map();
  const notificationSoundLoads = new Map();
  let notificationSoundEnabled = false;
  let historyGuardInstalled = false;
  const pendingMessageStatusFields = new Set();
  const locallySeenMessageIds = new Set();
  let pendingMessageStatusUpdates = Promise.resolve();
  let monitoringStarted = false;
  let heartbeatInFlight = false;
  let heartbeatRefreshQueued = false;
  let heartbeatQueuedKeepalive = false;
  let heartbeatTimer = null;
  let heartbeatHealthTimer = null;
  let senderStatusTimer = null;
  let chatFallbackPollTimer = null;
  let chatFallbackPollInFlight = false;
  let realtimeTokenTimer = null;
  let realtimeSource = null;
  let realtimeConnectPromise = null;
  let realtimeUserData = null;
  let lastHeartbeatMonotonic = null;
  let lastHeartbeatServerAt = null;
  let heartbeatWrite = Promise.resolve();
  let reconnectTimer = null;
  let refreshPromise = null;
  let map = null;
  let marker = null;
  let trackerLocationWatchId = null;
  let trackerLocationMarker = null;
  let trackerHeading = null;
  let trackerHeadingListenersActive = false;
  let trackerLocationCentered = false;
  let autoFollow = true;
  let hasCenteredOnSender = false;
  let latestPoint = null;

  for (const [emoji, label] of chatEmojiOptions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chat-emoji';
    button.textContent = emoji;
    button.setAttribute('aria-label', label);
    button.dataset.emoji = emoji;
    chatEmojiPicker.append(button);
  }

  function showError(element, error) {
    element.textContent = error instanceof Error ? error.message : String(error);
    element.hidden = false;
  }

  function clearError(element) {
    element.textContent = '';
    element.hidden = true;
  }

  function ensureConfigured() {
    if (!config?.apiKey || !config?.databaseURL) {
      throw new Error('Set the Firebase API key and database URL in config.js.');
    }
    if (config.apiKey === 'YOUR_FIREBASE_WEB_API_KEY') {
      throw new Error('Set the Firebase Web API key in tracker_web/config.js.');
    }
  }

  function firebaseErrorMessage(code) {
    const messages = {
      EMAIL_NOT_FOUND: 'Email or password is incorrect.',
      INVALID_PASSWORD: 'Email or password is incorrect.',
      INVALID_LOGIN_CREDENTIALS: 'Email or password is incorrect.',
      INVALID_EMAIL: 'Enter a valid email address.',
      USER_DISABLED: 'This Firebase account has been disabled.',
      OPERATION_NOT_ALLOWED:
        'Enable Email/Password sign-in in Firebase Authentication.',
      TOO_MANY_ATTEMPTS_TRY_LATER:
        'Too many sign-in attempts. Try again later.',
    };
    return messages[code] || `Firebase request failed: ${code}`;
  }

  async function responseData(response) {
    const text = await response.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error('Firebase returned an invalid response.');
      }
    }
    if (!response.ok) {
      const code = data?.error?.message || `HTTP ${response.status}`;
      throw new Error(firebaseErrorMessage(code));
    }
    return data;
  }

  function authUrl(method) {
    const url = new URL(
      `https://identitytoolkit.googleapis.com/v1/${method}`,
    );
    url.searchParams.set('key', config.apiKey);
    return url;
  }

  async function signIn(email, password) {
    ensureConfigured();
    const response = await fetch(authUrl('accounts:signInWithPassword'), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: email.trim(),
        password,
        returnSecureToken: true,
      }),
    });
    const data = await responseData(response);
    return {
      uid: data.localId,
      email: data.email,
      idToken: data.idToken,
      refreshToken: data.refreshToken,
      expiresAt: Date.now() + Number(data.expiresIn) * 1000,
    };
  }

  function persistUserSession() {
    if (!user) throw new Error('Sign in to continue.');
    sessionStorage.setItem(
      trackerSessionStorageKey,
      JSON.stringify({
        uid: user.uid,
        email: user.email,
        refreshToken: user.refreshToken,
      }),
    );
  }

  function restoreUserSession() {
    const savedSession = sessionStorage.getItem(trackerSessionStorageKey);
    if (savedSession === null) return;

    let session;
    try {
      session = JSON.parse(savedSession);
    } catch {
      sessionStorage.removeItem(trackerSessionStorageKey);
      throw new Error('Saved sign-in is invalid. Please sign in again.');
    }

    if (
      typeof session?.uid !== 'string' ||
      typeof session.email !== 'string' ||
      typeof session.refreshToken !== 'string'
    ) {
      sessionStorage.removeItem(trackerSessionStorageKey);
      throw new Error('Saved sign-in is invalid. Please sign in again.');
    }

    user = {
      uid: session.uid,
      email: session.email,
      idToken: '',
      refreshToken: session.refreshToken,
      expiresAt: 0,
    };
    showTracker();
  }

  async function idToken() {
    if (!user) throw new Error('Sign in to continue.');
    if (Date.now() < user.expiresAt - 60000) return user.idToken;
    if (refreshPromise) return refreshPromise;

    refreshPromise = (async () => {
      const body = new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: user.refreshToken,
      });
      const url = new URL('https://securetoken.googleapis.com/v1/token');
      url.searchParams.set('key', config.apiKey);
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body,
      });
      const data = await responseData(response);
      user.idToken = data.id_token;
      user.refreshToken = data.refresh_token;
      user.expiresAt = Date.now() + Number(data.expires_in) * 1000;
      persistUserSession();
      return user.idToken;
    })();

    try {
      return await refreshPromise;
    } finally {
      refreshPromise = null;
    }
  }

  async function databaseRequest(node, options = {}) {
    const token = await idToken();
    const base = config.databaseURL.replace(/\/+$/, '');
    const uid = encodeURIComponent(user.uid);
    const url = new URL(
      `${base}/users/${uid}/${node}.json`,
    );
    url.searchParams.set('auth', token);
    const response = await fetch(url, options);
    return responseData(response);
  }

  async function writePresence(active, keepalive = false) {
    return databaseRequest('trackingRequest', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        active,
        mapVisible:
          active &&
          document.visibilityState === 'visible' &&
          !trackingMapView.hidden,
        heartbeatAt: { '.sv': 'timestamp' },
      }),
      keepalive,
    });
  }

  function initializeMap() {
    if (map) return;
    if (!window.L) {
      throw new Error('The map could not load. Check your internet connection.');
    }

    map = L.map('map', { zoomControl: true, maxZoom: 20 }).setView([0, 0], 2);
    const baseLayers = {
      street: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 20,
        maxNativeZoom: 18,
        attribution: '&copy; OpenStreetMap contributors',
      }),
      satellite: L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 20,
          maxNativeZoom: 18,
          attribution: 'Tiles &copy; Esri',
        },
      ),
      topographic: L.tileLayer(
        'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
        {
          maxZoom: 20,
          maxNativeZoom: 17,
          subdomains: 'abc',
          attribution:
            'Map data: &copy; OpenStreetMap contributors, SRTM | Map style: &copy; OpenTopoMap',
        },
      ),
    };
    let activeBaseLayer = null;
    function selectBaseLayer(name) {
      const layer = baseLayers[name];
      if (!layer) {
        throw new Error('The selected map layer is unavailable.');
      }
      if (activeBaseLayer) map.removeLayer(activeBaseLayer);
      activeBaseLayer = layer.addTo(map);
    }
    mapLayerSelect.addEventListener('change', () => {
      try {
        selectBaseLayer(mapLayerSelect.value);
        clearError(trackerError);
      } catch (error) {
        showError(trackerError, error);
      }
    });
    selectBaseLayer(mapLayerSelect.value);
    map.on('dragstart', () => {
      if (!autoFollow) return;
      autoFollow = false;
      updateFollowToggle();
    });
    recenterButton.addEventListener('click', () => {
      void recenterAndRefresh();
    });
    followToggle.addEventListener('click', () => {
      autoFollow = !autoFollow;
      updateFollowToggle();
      if (autoFollow) centerOnSender();
    });
    trackerLocationButton.addEventListener('click', toggleTrackerLocation);
    updateFollowToggle();
  }

  function installBackNavigationGuard() {
    if (historyGuardInstalled) return;
    window.history.pushState({ navmeTracker: true }, '', window.location.href);
    historyGuardInstalled = true;
  }

  function setTrackingMapVisible(visible) {
    if (visible) {
      initializeMap();
      trackingMapView.hidden = false;
      trackingMapToggle.textContent = 'Hide map';
      trackingMapToggle.setAttribute('aria-expanded', 'true');
      window.setTimeout(() => map.invalidateSize(), 0);
      if (monitoringStarted) void sendHeartbeat();
      return;
    }

    stopTrackerLocation('');
    trackingMapView.hidden = true;
    trackingMapToggle.textContent = 'Show map';
    trackingMapToggle.setAttribute('aria-expanded', 'false');
    if (monitoringStarted) void sendHeartbeat();
  }

  function setChatConversationOpen(open) {
    chatConversationOpen = open;
    chatContactList.hidden = open;
    chatConversation.hidden = !open;
    renderUnreadBadge(latestChatMessages);
    if (!open) return;

    window.requestAnimationFrame(() => {
      chatMessages.scrollTop = chatMessages.scrollHeight;
    });
    for (const message of latestChatMessages) {
      if (message.sender === 'sender' && message.seenAt === null) {
        locallySeenMessageIds.add(message.id);
      }
    }
    renderUnreadBadge(latestChatMessages);
    queueMessageStatusUpdates(latestChatMessages, senderSessionActive);
    chatInput.focus();
  }

  function renderUnreadBadge(messages) {
    const unreadCount = messages.filter(
      (message) =>
        message.sender === 'sender' &&
        message.seenAt === null &&
        !locallySeenMessageIds.has(message.id),
    ).length;
    chatUnreadBadge.hidden = unreadCount === 0;
    chatUnreadBadge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
    chatUnreadBadge.setAttribute(
      'aria-label',
      `${unreadCount} unread message${unreadCount === 1 ? '' : 's'}`,
    );
  }

  function setChatEmojiPickerOpen(open) {
    chatEmojiPicker.hidden = !open;
    chatEmojiToggle.setAttribute('aria-expanded', String(open));
  }

  function saveChatInputSelection() {
    const start = chatInput.selectionStart ?? chatInput.value.length;
    const end = chatInput.selectionEnd ?? start;
    chatInputSelectionStart = start;
    chatInputSelectionEnd = end;
  }

  function insertChatEmoji(emoji) {
    const text = chatInput.value;
    const start = Math.min(chatInputSelectionStart, text.length);
    const end = Math.max(start, Math.min(chatInputSelectionEnd, text.length));
    const nextText = text.slice(0, start) + emoji + text.slice(end);
    if (nextText.length > maxChatMessageLength) {
      showError(chatError, 'Messages must be 500 characters or fewer.');
      return;
    }

    const cursor = start + emoji.length;
    chatInput.value = nextText;
    chatInput.focus();
    chatInput.setSelectionRange(cursor, cursor);
    chatInputSelectionStart = cursor;
    chatInputSelectionEnd = cursor;
    handleChatInput();
    setChatEmojiPickerOpen(false);
    clearError(chatError);
  }

  function requestWebNotificationPermission() {
    if (
      !('Notification' in window) ||
      Notification.permission !== 'default'
    ) {
      return;
    }
    void Notification.requestPermission().catch((error) => {
      showError(chatError, `Could not enable notifications: ${error}`);
    });
  }

  function updateNotificationSoundToggle() {
    chatSoundToggle.textContent = notificationSoundEnabled
      ? 'Mute notification sound'
      : 'Enable notification sound';
    chatSoundToggle.setAttribute(
      'aria-pressed',
      String(notificationSoundEnabled),
    );
  }

  async function setNotificationSoundEnabled(enabled) {
    if (!enabled) {
      notificationSoundEnabled = false;
      updateNotificationSoundToggle();
      return;
    }

    if (!window.AudioContext) {
      showError(
        chatError,
        'Notification sound is not supported by this browser.',
      );
      return;
    }

    try {
      notificationAudioContext =
        notificationAudioContext || new window.AudioContext();
      await notificationAudioContext.resume();
      await loadNotificationSound(selectedNotificationSound);
      notificationSoundEnabled = true;
      updateNotificationSoundToggle();
      clearError(chatError);
    } catch (error) {
      showError(chatError, `Could not enable notification sound: ${error}`);
    }
  }

  async function loadNotificationSound(sound) {
    if (notificationSoundBuffers.has(sound)) return;
    if (!notificationSoundLoads.has(sound)) {
      notificationSoundLoads.set(
        sound,
        (async () => {
          const assetPath = notificationSoundAssets[sound];
          const response = await fetch(new URL(assetPath, document.baseURI));
          if (!response.ok) {
            throw new Error(
              `Sound file request failed with HTTP ${response.status}.`,
            );
          }
          return notificationAudioContext.decodeAudioData(
            await response.arrayBuffer(),
          );
        })(),
      );
    }

    try {
      const buffer = await notificationSoundLoads.get(sound);
      notificationSoundBuffers.set(sound, buffer);
    } finally {
      notificationSoundLoads.delete(sound);
    }
  }

  async function previewNotificationSound(sound) {
    if (!window.AudioContext) {
      throw new Error('Notification sound is not supported by this browser.');
    }

    notificationAudioContext =
      notificationAudioContext || new window.AudioContext();
    await notificationAudioContext.resume();
    await loadNotificationSound(sound);
    if (notificationAudioContext.state !== 'running') {
      throw new Error('The browser audio context is not running.');
    }

    const source = notificationAudioContext.createBufferSource();
    source.buffer = notificationSoundBuffers.get(sound);
    source.connect(notificationAudioContext.destination);
    source.start();
  }

  function loadNotificationSoundSelection() {
    const storedSound = window.localStorage.getItem(
      chatNotificationSoundPreferenceKey,
    );
    if (
      Object.prototype.hasOwnProperty.call(
        notificationSoundAssets,
        storedSound,
      )
    ) {
      selectedNotificationSound = storedSound;
    }
    chatSoundSelect.value = selectedNotificationSound;
  }

  async function changeNotificationSound() {
    const sound = chatSoundSelect.value;
    if (
      !Object.prototype.hasOwnProperty.call(notificationSoundAssets, sound)
    ) {
      chatSoundSelect.value = selectedNotificationSound;
      return;
    }

    try {
      await previewNotificationSound(sound);
      window.localStorage.setItem(chatNotificationSoundPreferenceKey, sound);
      selectedNotificationSound = sound;
      clearError(chatError);
    } catch (error) {
      chatSoundSelect.value = selectedNotificationSound;
      showError(chatError, `Could not preview notification tone: ${error}`);
    }
  }

  function playNotificationSound() {
    const soundBuffer = notificationSoundBuffers.get(
      selectedNotificationSound,
    );
    if (
      !notificationSoundEnabled ||
      !notificationAudioContext ||
      !soundBuffer
    ) {
      return;
    }

    const playSound = () => {
      if (
        !notificationSoundEnabled ||
        notificationAudioContext.state !== 'running'
      ) {
        return;
      }

      try {
        const source = notificationAudioContext.createBufferSource();
        source.buffer = soundBuffer;
        source.connect(notificationAudioContext.destination);
        source.start();
      } catch (error) {
        showError(chatError, `Could not play notification sound: ${error}`);
      }
    };

    if (notificationAudioContext.state === 'running') {
      playSound();
      return;
    }

    void notificationAudioContext.resume().then(playSound).catch((error) => {
      showError(chatError, `Could not play notification sound: ${error}`);
    });
  }

  function notifyIncomingMessages(messages) {
    if (
      chatConversationOpen ||
      !('Notification' in window) ||
      Notification.permission !== 'granted'
    ) {
      return;
    }

    for (const message of messages) {
      if (message.seenAt !== null || locallySeenMessageIds.has(message.id)) {
        continue;
      }
      try {
        const notification = new Notification('New message from App', {
          body: message.text,
          tag: `navme-${message.id}`,
          silent: true,
        });
        playNotificationSound();
        notification.onclick = () => {
          window.focus();
          setChatConversationOpen(true);
          notification.close();
        };
      } catch (error) {
        showError(chatError, `Could not show a message notification: ${error}`);
      }
    }
  }

  function updateFollowToggle() {
    followToggle.textContent = `Follow: ${autoFollow ? 'On' : 'Off'}`;
    followToggle.setAttribute('aria-pressed', String(autoFollow));
    followToggle.title = autoFollow
      ? 'Pause automatic map following'
      : 'Resume automatic map following';
  }

  function setTrackerLocationStatus(message) {
    trackerLocationStatus.textContent = message;
    trackerLocationStatus.hidden = message.length === 0;
  }

  function setTrackerLocationButtonActive(active) {
    trackerLocationButton.textContent = active
      ? 'Hide my location'
      : 'Show my location';
    trackerLocationButton.setAttribute('aria-pressed', String(active));
    trackerLocationButton.title = active
      ? 'Stop showing your location on this map'
      : 'Show your location on this map';
  }

  function updateTrackerLocationMarkerHeading() {
    if (!trackerLocationMarker) return;
    const element = trackerLocationMarker.getElement();
    if (!element) return;
    const headingArrow = element.querySelector('.tracker-location-heading');
    if (!headingArrow) return;

    element.classList.toggle('has-heading', trackerHeading !== null);
    if (trackerHeading !== null) {
      headingArrow.style.transform = `rotate(${trackerHeading}deg)`;
    }
  }

  function handleTrackerDeviceOrientation(event) {
    let heading = null;
    if (Number.isFinite(event.webkitCompassHeading)) {
      heading = event.webkitCompassHeading;
    } else if (event.absolute && Number.isFinite(event.alpha)) {
      heading = 360 - event.alpha;
    }
    if (heading === null) return;

    trackerHeading = ((heading % 360) + 360) % 360;
    updateTrackerLocationMarkerHeading();
    setTrackerLocationStatus(
      'Your location stays on this device. The arrow shows compass direction.',
    );
  }

  function renderTrackerLocation(position) {
    const latitude = position.coords.latitude;
    const longitude = position.coords.longitude;
    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      setTrackerLocationStatus('The browser returned an invalid location.');
      return;
    }

    const point = [latitude, longitude];
    if (trackerLocationMarker) {
      trackerLocationMarker.setLatLng(point);
    } else {
      trackerLocationMarker = L.marker(point, {
        icon: L.divIcon({
          className: 'tracker-location-marker',
          html: '<span class="tracker-location-icon" aria-hidden="true"><span class="tracker-location-heading"></span><span class="tracker-location-dot"></span></span>',
          iconSize: [44, 44],
          iconAnchor: [22, 22],
        }),
        keyboard: false,
        title: 'Tracker device location',
      }).addTo(map);
    }
    updateTrackerLocationMarkerHeading();

    if (!trackerLocationCentered) {
      autoFollow = false;
      updateFollowToggle();
      map.setView(point, Math.max(map.getZoom(), 15), { animate: true });
      trackerLocationCentered = true;
    }
    if (trackerHeading === null) {
      setTrackerLocationStatus(
        'Your location stays on this device. Compass direction is unavailable.',
      );
    }
  }

  function stopTrackerLocation(statusMessage) {
    if (trackerLocationWatchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(trackerLocationWatchId);
      trackerLocationWatchId = null;
    }
    if (trackerHeadingListenersActive) {
      window.removeEventListener(
        'deviceorientation',
        handleTrackerDeviceOrientation,
        true,
      );
      window.removeEventListener(
        'deviceorientationabsolute',
        handleTrackerDeviceOrientation,
        true,
      );
      trackerHeadingListenersActive = false;
    }
    if (trackerLocationMarker && map) {
      map.removeLayer(trackerLocationMarker);
      trackerLocationMarker = null;
    }
    trackerHeading = null;
    trackerLocationCentered = false;
    setTrackerLocationButtonActive(false);
    setTrackerLocationStatus(statusMessage);
  }

  function handleTrackerLocationError(error) {
    if (error.code === error.PERMISSION_DENIED) {
      stopTrackerLocation(
        'Location permission was denied. Allow it in your browser settings to show your location.',
      );
      return;
    }
    setTrackerLocationStatus(
      `Could not update your location: ${error.message}`,
    );
  }

  function requestTrackerHeadingPermission() {
    const orientation = window.DeviceOrientationEvent;
    if (!orientation) return Promise.resolve(false);
    if (typeof orientation.requestPermission !== 'function') {
      return Promise.resolve(true);
    }
    try {
      return orientation.requestPermission().then(
        (permission) => permission === 'granted',
      );
    } catch (error) {
      return Promise.reject(error);
    }
  }

  function toggleTrackerLocation() {
    if (trackerLocationWatchId !== null) {
      stopTrackerLocation('');
      return;
    }
    if (!navigator.geolocation) {
      setTrackerLocationStatus(
        'Location is not supported by this browser.',
      );
      return;
    }

    setTrackerLocationStatus(
      'Waiting for location permission. Your location is not sent to NavMe.',
    );
    const headingPermission = requestTrackerHeadingPermission();

    try {
      trackerLocationWatchId = navigator.geolocation.watchPosition(
        renderTrackerLocation,
        handleTrackerLocationError,
        { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 },
      );
    } catch (error) {
      setTrackerLocationStatus(`Could not start location tracking: ${error}`);
      return;
    }
    setTrackerLocationButtonActive(true);

    void headingPermission.then(
      (granted) => {
        if (!granted || trackerLocationWatchId === null) return;
        trackerHeadingListenersActive = true;
        window.addEventListener(
          'deviceorientation',
          handleTrackerDeviceOrientation,
          true,
        );
        window.addEventListener(
          'deviceorientationabsolute',
          handleTrackerDeviceOrientation,
          true,
        );
      },
      (error) => {
        if (trackerLocationWatchId !== null) {
          setTrackerLocationStatus(
            `Your location is shown on this device, but compass access failed: ${error}`,
          );
        }
      },
    );
  }

  function centerOnSender() {
    if (!map || !latestPoint) return;
    map.setView(latestPoint, Math.max(map.getZoom(), 15), { animate: true });
    hasCenteredOnSender = true;
  }

  function recenterAndRefresh() {
    autoFollow = true;
    updateFollowToggle();
    centerOnSender();
    renderRealtimeSenderState();
  }

  function locationAgeMilliseconds(timestamp) {
    if (lastHeartbeatServerAt === null || lastHeartbeatMonotonic === null) {
      throw new Error('Tracker server time is not available.');
    }
    return Math.max(
      0,
      lastHeartbeatServerAt -
        timestamp.getTime() +
        performance.now() -
        lastHeartbeatMonotonic,
    );
  }

  function formatAge(timestamp) {
    const ageMilliseconds = locationAgeMilliseconds(timestamp);
    const ageSeconds = Math.floor(ageMilliseconds / 1000);
    if (ageSeconds < 10) return 'Updated just now';
    if (ageSeconds < 60) return `Updated ${ageSeconds}s ago`;
    const ageMinutes = Math.floor(ageMilliseconds / 60000);
    return `Updated ${ageMinutes} min${ageMinutes === 1 ? '' : 's'} ago`;
  }

  function renderLocation(location, senderActive) {
    if (!senderActive || !location) {
      latestPoint = null;
      if (marker) {
        map.removeLayer(marker);
        marker = null;
      }
      coordinates.textContent = senderActive
        ? 'Waiting for first location fix'
        : 'No active sender';
      locationUpdated.textContent = senderActive
        ? 'Location will appear when the sender gets a GPS fix.'
        : 'The sender may be offline or not sharing.';
      speed.textContent = '—';
      return;
    }

    const lat = Number(location.latitude);
    const lng = Number(location.longitude);
    const speedKmh = Number(location.speedKmh);
    const accuracyMeters = location.accuracyMeters == null
      ? null
      : Number(location.accuracyMeters);
    const timestamp = new Date(location.timestamp);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180 ||
      !Number.isFinite(speedKmh) ||
      (accuracyMeters !== null &&
        (!Number.isFinite(accuracyMeters) || accuracyMeters < 0)) ||
      Number.isNaN(timestamp.getTime())
    ) {
      throw new Error('The sender location data is invalid.');
    }

    const hasMoved =
      !latestPoint || latestPoint[0] !== lat || latestPoint[1] !== lng;
    latestPoint = [lat, lng];
    coordinates.textContent = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    const accuracyLabel = accuracyMeters === null
      ? 'Accuracy unavailable'
      : `±${Math.round(accuracyMeters)} m accuracy`;
    const age = locationAgeMilliseconds(timestamp);
    const freshnessLabel = age > liveLocationWindowMs ? ' · possibly stale' : '';
    locationUpdated.textContent =
      `${formatAge(timestamp)}${freshnessLabel} · ${accuracyLabel}`;
    speed.textContent = Math.max(0, speedKmh).toFixed(1);
    if (marker) {
      marker.setLatLng(latestPoint);
    } else {
      marker = L.marker(latestPoint, {
        icon: L.divIcon({
          className: 'sender-location-marker',
          html: '<span class="sender-location-pulse" aria-hidden="true"><span class="sender-location-dot"></span></span>',
          iconSize: [48, 48],
          iconAnchor: [24, 24],
        }),
        title: 'Live sender location',
      }).addTo(map);
    }
    const markerElement = marker.getElement();
    if (markerElement) {
      markerElement.classList.toggle(
        'is-live',
        locationAgeMilliseconds(timestamp) <= liveLocationWindowMs,
      );
    }
    if (!hasCenteredOnSender) {
      map.setView(latestPoint, 15);
      hasCenteredOnSender = true;
    } else if (autoFollow && hasMoved) {
      map.panTo(latestPoint, { animate: true });
    }
  }

  function renderBatteryStatus(status, senderActive) {
    batteryIcon.classList.remove('low', 'critical');
    batteryLevel.style.width = '0%';
    if (!senderActive) {
      batteryLabel.textContent = 'Not sharing';
      batteryUpdated.textContent = 'Battery status is unavailable.';
      return;
    }
    if (!status) {
      batteryLabel.textContent = 'Waiting for battery status';
      batteryUpdated.textContent = 'The sender has not reported its battery.';
      return;
    }

    const percent = Number(status.batteryPercent);
    const timestamp = Number(status.timestamp);
    const validStates = [
      'charging',
      'connectedNotCharging',
      'discharging',
      'full',
      'unknown',
    ];
    if (
      !Number.isInteger(percent) ||
      percent < 0 ||
      percent > 100 ||
      !validStates.includes(status.batteryState) ||
      !Number.isFinite(timestamp)
    ) {
      throw new Error('The sender battery status is invalid.');
    }

    const labels = {
      charging: 'Charging',
      connectedNotCharging: 'Not charging',
      discharging: 'Not charging',
      full: 'Fully charged',
      unknown: 'Status unavailable',
    };
    batteryLabel.textContent = `${labels[status.batteryState]} · ${percent}%`;
    batteryLevel.style.width = `${percent}%`;
    if (percent <= 10) {
      batteryIcon.classList.add('critical');
    } else if (percent <= 25) {
      batteryIcon.classList.add('low');
    }
    const age = locationAgeMilliseconds(new Date(timestamp));
    const staleLabel = age > liveLocationWindowMs ? ' · possibly stale' : '';
    batteryUpdated.textContent =
      `${formatAge(new Date(timestamp))}${staleLabel}`;
  }

  function updateChatComposer() {
    const enabled = senderSessionActive && !chatSending && !chatClearing;
    chatInput.disabled = !enabled;
    chatEmojiToggle.disabled = !enabled;
    chatSendButton.disabled = !enabled;
    chatClearButton.disabled =
      chatClearing || chatSending || latestChatMessages.length === 0;
  }

  function renderPeerTyping(typingStatuses) {
    const senderStatus = typingStatuses?.sender;
    const updatedAt = senderStatus?.updatedAt;
    const age = typeof updatedAt === 'number'
      ? Date.now() - updatedAt
      : Number.POSITIVE_INFINITY;
    const peerIsTyping = senderStatus?.typing === true &&
      age >= -typingStatusLifetimeMs &&
      age <= typingStatusLifetimeMs;
    chatTypingIndicator.hidden = !peerIsTyping;
  }

  function queueChatTypingStatus(isTyping) {
    if (!user) return;
    typingStatusWrite = typingStatusWrite
      .catch(() => {})
      .then(() =>
        databaseRequest('chatTyping', {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            tracker: {
              typing: isTyping,
              updatedAt: { '.sv': 'timestamp' },
            },
          }),
        }),
      )
      .catch((error) => {
        showError(chatError, `Could not update typing status: ${error}`);
      });
  }

  function stopChatTyping() {
    window.clearTimeout(localTypingInactivityTimer);
    window.clearInterval(localTypingHeartbeatTimer);
    localTypingInactivityTimer = null;
    localTypingHeartbeatTimer = null;
    if (!localIsTyping) return;
    localIsTyping = false;
    localTypingLastUpdatedAt = 0;
    queueChatTypingStatus(false);
  }

  function handleChatInput() {
    if (
      !chatInput.value.trim() ||
      !chatConversationOpen ||
      !senderSessionActive
    ) {
      stopChatTyping();
      return;
    }

    const now = Date.now();
    if (!localIsTyping) {
      localIsTyping = true;
      localTypingLastUpdatedAt = now;
      queueChatTypingStatus(true);
      localTypingHeartbeatTimer = window.setInterval(() => {
        if (Date.now() - localTypingLastUpdatedAt >= typingInactivityMs) {
          stopChatTyping();
          return;
        }
        localTypingLastUpdatedAt = Date.now();
        queueChatTypingStatus(true);
      }, 2000);
    } else if (now - localTypingLastUpdatedAt >= 2000) {
      localTypingLastUpdatedAt = now;
      queueChatTypingStatus(true);
    }

    window.clearTimeout(localTypingInactivityTimer);
    localTypingInactivityTimer = window.setTimeout(
      stopChatTyping,
      typingInactivityMs,
    );
  }

  function renderChat(rawMessages, senderActive) {
    senderSessionActive = senderActive;
    chatStatus.textContent = senderActive
      ? 'Connected to sender'
      : 'Chat is available while the sender is sharing.';
    renderPeerTyping(realtimeUserData?.chatTyping);
    updateChatComposer();

    if (
      rawMessages !== null &&
      (typeof rawMessages !== 'object' || Array.isArray(rawMessages))
    ) {
      throw new Error('The chat message data is invalid.');
    }

    const entries = Object.entries(rawMessages ?? {})
      .sort(([firstId], [secondId]) =>
        firstId < secondId ? -1 : firstId > secondId ? 1 : 0,
      )
      .slice(-maxChatMessages);
    const messages = entries.map(([id, message]) => {
      if (
        !message ||
        typeof message !== 'object' ||
        Array.isArray(message) ||
        typeof message?.text !== 'string' ||
        message.text.trim().length === 0 ||
        message.text.length > maxChatMessageLength ||
        !['sender', 'tracker'].includes(message.sender) ||
        typeof message.timestamp !== 'number' ||
        !Number.isFinite(message.timestamp) ||
        message.timestamp < 0 ||
        (message.deliveredAt != null &&
          (typeof message.deliveredAt !== 'number' ||
            !Number.isFinite(message.deliveredAt) ||
            message.deliveredAt < 0)) ||
        (message.seenAt != null &&
          (typeof message.seenAt !== 'number' ||
            !Number.isFinite(message.seenAt) ||
            message.seenAt < 0))
      ) {
        throw new Error('A chat message from Firebase is invalid.');
      }
      return {
        id,
        sender: message.sender,
        text: message.text,
        timestamp: message.timestamp,
        deliveredAt: message.deliveredAt ?? null,
        seenAt: message.seenAt ?? null,
      };
    });
    queueMessageStatusUpdates(messages, senderActive);
    const senderMessageIds = new Set(
      messages
        .filter((message) => message.sender === 'sender')
        .map((message) => message.id),
    );
    const newIncomingMessages = lastKnownSenderMessageIds === null
      ? []
      : messages.filter(
          (message) =>
            message.sender === 'sender' &&
            !lastKnownSenderMessageIds.has(message.id),
        );
    latestChatMessages = messages;
    lastKnownSenderMessageIds = senderMessageIds;
    chatClearButton.disabled =
      chatClearing || chatSending || messages.length === 0;
    const latestMessage = messages[messages.length - 1];
    chatContactPreview.textContent = latestMessage
      ? `${latestMessage.sender === 'tracker' ? 'You: ' : ''}${latestMessage.text}`
      : senderActive
        ? 'No messages yet. Start the conversation.'
        : 'Open your conversation';
    renderUnreadBadge(messages);
    notifyIncomingMessages(newIncomingMessages);
    const signature = JSON.stringify(messages);
    if (signature === lastRenderedChat) return;
    lastRenderedChat = signature;
    chatMessages.replaceChildren();

    if (messages.length === 0) {
      const emptyMessage = document.createElement('p');
      emptyMessage.className = 'chat-empty';
      emptyMessage.textContent = senderActive
        ? 'No messages yet. Send a message to start chatting.'
        : 'Messages will appear when the sender is sharing.';
      chatMessages.append(emptyMessage);
      return;
    }

    for (const message of messages) {
      const bubble = document.createElement('article');
      bubble.className = 'chat-message';
      if (message.sender === 'tracker') {
        bubble.classList.add('from-tracker');
      }

      const senderLabel = document.createElement('p');
      senderLabel.className = 'chat-message-sender';
      senderLabel.textContent = message.sender === 'tracker' ? 'You' : 'Sender';

      const messageText = document.createElement('p');
      messageText.className = 'chat-message-text';
      messageText.textContent = message.text;

      const messageTime = document.createElement('p');
      messageTime.className = 'chat-message-time';
      messageTime.textContent = new Date(message.timestamp).toLocaleTimeString(
        [],
        { hour: 'numeric', minute: '2-digit' },
      );

      bubble.append(senderLabel, messageText, messageTime);
      if (message.sender === 'tracker') {
        const status = document.createElement('p');
        status.className = 'chat-message-status';
        status.textContent = message.seenAt !== null
          ? 'Seen'
          : message.deliveredAt !== null
            ? 'Delivered'
            : 'Sent';
        bubble.append(status);
      }
      chatMessages.append(bubble);
    }
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function isChatVisible() {
    if (
      trackerPanel.hidden ||
      !chatConversationOpen ||
      document.visibilityState !== 'visible' ||
      !document.hasFocus()
    ) {
      return false;
    }
    const bounds = chatMessages.getBoundingClientRect();
    return bounds.bottom > 0 && bounds.top < window.innerHeight;
  }

  function queueMessageStatusUpdates(messages, senderActive) {
    if (!user || chatClearing) return;
    const markAsSeen = isChatVisible();
    const updates = {};
    const pendingFields = [];

    for (const message of messages) {
      if (message.sender !== 'sender') continue;
      const deliveryField = `${message.id}:deliveredAt`;
      const seenField = `${message.id}:seenAt`;
      const needsDelivery = senderActive &&
        message.deliveredAt === null &&
        !pendingMessageStatusFields.has(deliveryField);
      const needsSeen = markAsSeen &&
        message.seenAt === null &&
        !pendingMessageStatusFields.has(seenField);

      if (needsDelivery || needsSeen) {
        updates[`${message.id}/deliveredAt`] = { '.sv': 'timestamp' };
      }
      if (needsSeen) {
        updates[`${message.id}/seenAt`] = { '.sv': 'timestamp' };
        locallySeenMessageIds.add(message.id);
      }
      if (needsDelivery) pendingFields.push(deliveryField);
      if (needsSeen) pendingFields.push(seenField);
    }

    if (pendingFields.length === 0) return;
    pendingFields.forEach((field) => pendingMessageStatusFields.add(field));
    const statusUpdate = databaseRequest('messages', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(updates),
    })
      .catch((error) => {
        for (const field of pendingFields) {
          if (field.endsWith(':seenAt')) {
            locallySeenMessageIds.delete(field.slice(0, -':seenAt'.length));
          }
        }
        renderUnreadBadge(latestChatMessages);
        showError(chatError, `Could not update message status: ${error}`);
      })
      .finally(() => {
        pendingFields.forEach((field) => pendingMessageStatusFields.delete(field));
      });
    pendingMessageStatusUpdates = Promise.all([
      pendingMessageStatusUpdates,
      statusUpdate,
    ]).then(() => {});
  }

  async function clearConversation() {
    if (
      !user ||
      chatClearing ||
      chatSending ||
      latestChatMessages.length === 0
    ) {
      return;
    }
    const confirmed = window.confirm(
      'Clear the entire conversation? This permanently removes all messages '
      + 'for both App and Web.',
    );
    if (!confirmed) return;

    chatClearing = true;
    clearError(chatError);
    updateChatComposer();
    try {
      await pendingMessageStatusUpdates;
      await databaseRequest('messages', { method: 'DELETE' });
      latestChatMessages = [];
      lastKnownSenderMessageIds = new Set();
      lastRenderedChat = null;
      locallySeenMessageIds.clear();
      clearError(chatError);
      renderChat(null, senderSessionActive);
    } catch (error) {
      showError(chatError, `Could not clear the conversation: ${error}`);
    } finally {
      chatClearing = false;
      updateChatComposer();
    }
  }

  async function sendChatMessage(event) {
    event.preventDefault();
    if (!user || !senderSessionActive || chatSending || chatClearing) return;
    const text = chatInput.value.trim();
    if (!text) return;
    if (text.length > maxChatMessageLength) {
      showError(chatError, 'Messages must be 500 characters or fewer.');
      return;
    }

    stopChatTyping();
    chatSending = true;
    updateChatComposer();
    try {
      const result = await databaseRequest('messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          sender: 'tracker',
          text,
          timestamp: { '.sv': 'timestamp' },
        }),
      });
      if (typeof result?.name !== 'string') {
        throw new Error('Firebase did not confirm the chat message.');
      }
      chatInput.value = '';
      clearError(chatError);
    } catch (error) {
      showError(chatError, error);
    } finally {
      chatSending = false;
      updateChatComposer();
      if (chatConversationOpen && !chatInput.disabled) {
        chatInput.focus({ preventScroll: true });
      }
    }
  }

  function renderStatus(senderActive, location) {
    statusDot.classList.toggle('active', trackerActive);
    if (!trackerActive) {
      statusTitle.textContent = 'Connecting to tracker';
      statusDetail.textContent =
        'Starting live updates. The map is hidden until you open it.';
      return;
    }
    if (!senderActive) {
      statusTitle.textContent = 'Waiting for sender';
      statusDetail.textContent =
        'Tracking is active. Start sender sharing on the Android device.';
      return;
    }
    statusTitle.textContent = location
      ? locationAgeMilliseconds(new Date(location.timestamp)) >
        liveLocationWindowMs
        ? 'Location may be outdated'
        : 'Receiving live location'
      : 'Sender connected';
    statusDetail.textContent = location
      ? locationAgeMilliseconds(new Date(location.timestamp)) >
        liveLocationWindowMs
        ? 'No recent GPS fix has arrived. Check the sender device.'
        : 'Location updates arrive live as the sender reports a new fix.'
      : 'Waiting for the sender’s first GPS fix.';
  }

  function setTrackingActive(active) {
    trackerActive = active;
    statusDot.classList.toggle('active', active);
    if (!active) {
      statusTitle.textContent = 'Connecting to tracker';
      statusDetail.textContent =
        'Starting live updates. The map is hidden until you open it.';
      renderLocation(null, false);
      renderBatteryStatus(null, false);
      if (realtimeUserData !== null) {
        renderChat(realtimeUserData.messages ?? null, false);
      }
    }
  }

  function checkHeartbeatFreshness() {
    if (
      !monitoringStarted ||
      !trackerActive ||
      lastHeartbeatMonotonic === null ||
      performance.now() - lastHeartbeatMonotonic < heartbeatTimeoutMs
    ) {
      return;
    }

    setTrackingActive(false);
    statusTitle.textContent = 'Tracker connection paused';
    statusDetail.textContent = 'Reconnecting to Firebase…';
  }

  function syncTrackingVisibility() {
    if (!monitoringStarted || !user) return;
    const visible = document.visibilityState === 'visible';
    void sendHeartbeat(!visible);
    if (visible) renderRealtimeSenderState();
  }

  function estimatedServerTime() {
    if (lastHeartbeatServerAt === null || lastHeartbeatMonotonic === null) {
      return null;
    }
    return lastHeartbeatServerAt + performance.now() - lastHeartbeatMonotonic;
  }

  function renderRealtimeSenderState() {
    if (!monitoringStarted || !trackerActive) return;
    const serverNow = estimatedServerTime();
    const lease = realtimeUserData?.sharingSession;
    const leaseAge = lease &&
        typeof lease.heartbeatAt === 'number' &&
        serverNow !== null
      ? serverNow - lease.heartbeatAt
      : Number.POSITIVE_INFINITY;
    const senderActive =
      typeof lease?.sessionId === 'string' &&
      leaseAge >= -senderLeaseTimeoutMs &&
      leaseAge < senderLeaseTimeoutMs;
    const location = realtimeUserData?.location ?? null;
    const deviceStatus = realtimeUserData?.deviceStatus ?? null;
    const messages = realtimeUserData?.messages ?? null;

    try {
      renderLocation(location, senderActive);
      renderBatteryStatus(deviceStatus, senderActive);
      if (realtimeUserData !== null) {
        renderChat(messages, senderActive);
      }
      renderStatus(senderActive, location);
    } catch (error) {
      showError(trackerError, error);
    }
  }

  function setRealtimeValue(path, value) {
    const segments = path.split('/').filter(Boolean);
    if (segments.length === 0) {
      const data = value && typeof value === 'object' && !Array.isArray(value)
        ? value
        : {};
      realtimeUserData = Object.assign(Object.create(null), {
        sharingSession: data.sharingSession ?? null,
        location: data.location ?? null,
        deviceStatus: data.deviceStatus ?? null,
        messages: data.messages ?? null,
        chatTyping: data.chatTyping ?? null,
      });
      return realtimeUserData;
    }

    const root = segments[0];
    if (!['sharingSession', 'location', 'deviceStatus', 'messages', 'chatTyping'].includes(root)) {
      return realtimeUserData;
    }
    if (realtimeUserData === null) {
      realtimeUserData = Object.create(null);
    }
    if (segments.length === 1) {
      if (value === null) {
        delete realtimeUserData[root];
      } else {
        realtimeUserData[root] = value;
      }
    } else {
      let branch = realtimeUserData[root];
      branch = branch && typeof branch === 'object' && !Array.isArray(branch)
        ? Object.assign(Object.create(null), branch)
        : Object.create(null);
      realtimeUserData[root] = branch;
      for (let index = 1; index < segments.length - 1; index += 1) {
        const child = branch[segments[index]];
        const nextBranch =
          child && typeof child === 'object' && !Array.isArray(child)
            ? Object.assign(Object.create(null), child)
            : Object.create(null);
        branch[segments[index]] = nextBranch;
        branch = nextBranch;
      }
      const leaf = segments[segments.length - 1];
      if (value === null) {
        delete branch[leaf];
      } else {
        branch[leaf] = value;
      }
    }
    return realtimeUserData;
  }

  function mergeRealtimePatch(path, value) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [key, childValue] of Object.entries(value)) {
        mergeRealtimePatch(`${path}/${key}`, childValue);
      }
      return;
    }
    realtimeUserData = setRealtimeValue(path, value);
  }

  function handleRealtimeUpdate(type, event) {
    try {
      const update = JSON.parse(event.data);
      if (typeof update?.path !== 'string') {
        throw new Error('Firebase returned an invalid live update.');
      }
      if (type === 'put') {
        realtimeUserData = setRealtimeValue(update.path, update.data);
      } else if (type === 'patch' && update.data &&
          typeof update.data === 'object' && !Array.isArray(update.data)) {
        const basePath = update.path.replace(/\/$/, '');
        for (const [path, value] of Object.entries(update.data)) {
          mergeRealtimePatch(`${basePath}/${path}`, value);
        }
      }
      renderRealtimeSenderState();
      clearError(trackerError);
    } catch (error) {
      showError(trackerError, error);
    }
  }

  function closeRealtimeSource() {
    if (realtimeSource) {
      realtimeSource.close();
      realtimeSource = null;
    }
    window.clearTimeout(realtimeTokenTimer);
    realtimeTokenTimer = null;
  }

  function scheduleRealtimeTokenRefresh() {
    window.clearTimeout(realtimeTokenTimer);
    if (!user || !monitoringStarted) return;
    const refreshInMs = Math.max(1000, user.expiresAt - Date.now() - 60000);
    realtimeTokenTimer = window.setTimeout(
      refreshRealtimeToken,
      refreshInMs,
    );
  }

  async function refreshRealtimeToken() {
    if (!user || !monitoringStarted) return;
    try {
      await idToken();
      if (!user || !monitoringStarted) return;
      closeRealtimeSource();
      await connectRealtimeUpdates();
    } catch (error) {
      showError(trackerError, error);
      startChatFallbackPolling();
      realtimeTokenTimer = window.setTimeout(
        refreshRealtimeToken,
        heartbeatIntervalMs * 3,
      );
    }
  }

  function scheduleRealtimeReconnect() {
    if (!user || !monitoringStarted || reconnectTimer !== null) return;
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null;
      user.expiresAt = 0;
      void connectRealtimeUpdates().catch((error) => {
        showError(trackerError, error);
        startChatFallbackPolling();
        scheduleRealtimeReconnect();
      });
    }, heartbeatIntervalMs * 3);
  }

  function stopChatFallbackPolling() {
    window.clearInterval(chatFallbackPollTimer);
    chatFallbackPollTimer = null;
  }

  function startChatFallbackPolling() {
    if (!user || !monitoringStarted || chatFallbackPollTimer !== null) return;
    void pollLatestChatMessages();
    chatFallbackPollTimer = window.setInterval(
      pollLatestChatMessages,
      chatFallbackPollIntervalMs,
    );
  }

  async function pollLatestChatMessages() {
    if (!user || !monitoringStarted || chatClearing || chatFallbackPollInFlight) {
      return;
    }

    const pollingUser = user;
    chatFallbackPollInFlight = true;
    try {
      const token = await idToken();
      if (user !== pollingUser || !monitoringStarted || chatClearing) return;
      const base = config.databaseURL.replace(/\/+$/, '');
      const uid = encodeURIComponent(pollingUser.uid);
      const url = new URL(`${base}/users/${uid}/messages.json`);
      url.searchParams.set('auth', token);
      url.searchParams.set('orderBy', JSON.stringify('$key'));
      url.searchParams.set('limitToLast', String(maxChatMessages));
      const [response, typingStatuses] = await Promise.all([
        fetch(url),
        databaseRequest('chatTyping'),
      ]);
      const messages = await responseData(response);
      if (user !== pollingUser || !monitoringStarted || chatClearing) return;
      if (
        messages !== null &&
        (typeof messages !== 'object' || Array.isArray(messages))
      ) {
        throw new Error('The chat message data is invalid.');
      }

      realtimeUserData = setRealtimeValue('/messages', messages);
      realtimeUserData = setRealtimeValue('/chatTyping', typingStatuses);
      renderChat(messages, senderSessionActive);
    } catch (error) {
      if (user === pollingUser && monitoringStarted) {
        showError(trackerError, `Could not refresh chat messages: ${error}`);
      }
    } finally {
      chatFallbackPollInFlight = false;
    }
  }

  async function connectRealtimeUpdates() {
    if (!user || !monitoringStarted || realtimeConnectPromise) return;
    realtimeConnectPromise = (async () => {
      const token = await idToken();
      if (!user || !monitoringStarted) return;
      closeRealtimeSource();
      const base = config.databaseURL.replace(/\/+$/, '');
      const uid = encodeURIComponent(user.uid);
      const url = new URL(`${base}/users/${uid}.json`);
      url.searchParams.set('auth', token);
      if (typeof EventSource !== 'function') {
        throw new Error('This browser does not support live database updates.');
      }
      const source = new EventSource(url);
      realtimeSource = source;
      source.addEventListener('put', (event) => {
        handleRealtimeUpdate('put', event);
      });
      source.addEventListener('patch', (event) => {
        handleRealtimeUpdate('patch', event);
      });
      source.addEventListener('auth_revoked', () => {
        if (realtimeSource !== source) return;
        closeRealtimeSource();
        user.expiresAt = 0;
        void connectRealtimeUpdates().catch((error) => {
          showError(trackerError, error);
          startChatFallbackPolling();
          scheduleRealtimeReconnect();
        });
      });
      source.addEventListener('cancel', (event) => {
        source.close();
        if (realtimeSource === source) realtimeSource = null;
        startChatFallbackPolling();
        showError(
          trackerError,
          `Firebase stopped live updates: ${event.data || 'access denied'}`,
        );
      });
      source.onopen = () => {
        if (realtimeSource !== source) return;
        void pollLatestChatMessages();
        stopChatFallbackPolling();
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
        scheduleRealtimeTokenRefresh();
        clearError(trackerError);
        renderRealtimeSenderState();
      };
      source.onerror = () => {
        if (realtimeSource !== source) return;
        startChatFallbackPolling();
        if (source.readyState === EventSource.CLOSED) {
          closeRealtimeSource();
          showError(trackerError, 'Live updates disconnected. Reconnecting…');
          scheduleRealtimeReconnect();
        } else {
          showError(trackerError, 'Live updates disconnected. Reconnecting…');
        }
      };
      scheduleRealtimeTokenRefresh();
    })().finally(() => {
      realtimeConnectPromise = null;
    });
    await realtimeConnectPromise;
  }

  async function sendHeartbeat(keepalive = false) {
    if (!user || !monitoringStarted) return;
    if (heartbeatInFlight) {
      heartbeatRefreshQueued = true;
      heartbeatQueuedKeepalive = heartbeatQueuedKeepalive || keepalive;
      return;
    }
    heartbeatInFlight = true;
    const wasActive = trackerActive;
    heartbeatWrite = writePresence(true, keepalive)
      .then(async (presence) => {
        if (typeof presence?.heartbeatAt !== 'number') {
          throw new Error('Firebase did not return tracker server time.');
        }
        lastHeartbeatMonotonic = performance.now();
        lastHeartbeatServerAt = presence.heartbeatAt;
        setTrackingActive(true);
        clearError(trackerError);
        if (!wasActive) renderRealtimeSenderState();
      })
      .catch((error) => {
        setTrackingActive(false);
        statusTitle.textContent = 'Tracker connection error';
        statusDetail.textContent = 'Retrying the tracker heartbeat…';
        showError(trackerError, error);
      });
    heartbeatWrite = heartbeatWrite.finally(() => {
      heartbeatInFlight = false;
      if (!heartbeatRefreshQueued) return;
      const queuedKeepalive = heartbeatQueuedKeepalive;
      heartbeatRefreshQueued = false;
      heartbeatQueuedKeepalive = false;
      if (monitoringStarted && user) {
        void sendHeartbeat(queuedKeepalive);
      }
    });
    await heartbeatWrite;
  }

  function beginTracking() {
    if (monitoringStarted) return;
    monitoringStarted = true;
    clearError(trackerError);
    lastHeartbeatMonotonic = null;
    lastHeartbeatServerAt = null;
    heartbeatTimer = window.setInterval(sendHeartbeat, heartbeatIntervalMs);
    heartbeatHealthTimer = window.setInterval(
      checkHeartbeatFreshness,
      heartbeatIntervalMs,
    );
    senderStatusTimer = window.setInterval(
      renderRealtimeSenderState,
      heartbeatIntervalMs,
    );
    void sendHeartbeat();
    void connectRealtimeUpdates().catch((error) => {
      showError(trackerError, error);
      startChatFallbackPolling();
      scheduleRealtimeReconnect();
    });
  }

  async function stopTracking() {
    if (!monitoringStarted) return;
    window.clearInterval(heartbeatTimer);
    window.clearInterval(heartbeatHealthTimer);
    window.clearInterval(senderStatusTimer);
    heartbeatTimer = null;
    heartbeatHealthTimer = null;
    senderStatusTimer = null;
    monitoringStarted = false;
    lastHeartbeatMonotonic = null;
    lastHeartbeatServerAt = null;
    window.clearTimeout(reconnectTimer);
    reconnectTimer = null;
    stopChatFallbackPolling();
    closeRealtimeSource();
    setTrackingActive(false);
    try {
      await heartbeatWrite;
      await writePresence(false);
      renderLocation(null, false);
      clearError(trackerError);
    } catch (error) {
      showError(trackerError, error);
    }
  }

  function showTracker() {
    installBackNavigationGuard();
    initializeMap();
    loginPanel.hidden = true;
    trackerPanel.hidden = false;
    accountEmail.textContent = user.email;
    setTrackingMapVisible(false);
    setTrackingActive(false);
    beginTracking();
  }

  async function signOut() {
    signOutButton.disabled = true;
    stopChatTyping();
    sessionStorage.removeItem(trackerSessionStorageKey);
    localStorage.removeItem(trackerSessionStorageKey);
    stopTrackerLocation('');
    await stopTracking();
    realtimeUserData = null;
    sessionStorage.removeItem(trackerSessionStorageKey);
    localStorage.removeItem(trackerSessionStorageKey);
    user = null;
    trackerActive = false;
    senderSessionActive = false;
    lastRenderedChat = null;
    lastKnownSenderMessageIds = null;
    latestChatMessages = [];
    locallySeenMessageIds.clear();
    chatConversationOpen = false;
    chatContactList.hidden = false;
    chatConversation.hidden = true;
    renderUnreadBadge([]);
    window.clearInterval(heartbeatTimer);
    window.clearInterval(heartbeatHealthTimer);
    window.clearInterval(senderStatusTimer);
    heartbeatTimer = null;
    heartbeatHealthTimer = null;
    senderStatusTimer = null;
    trackerPanel.hidden = true;
    loginPanel.hidden = false;
    loginForm.reset();
    clearError(loginError);
    clearError(trackerError);
    signOutButton.disabled = false;
  }

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError(loginError);
    requestWebNotificationPermission();
    void setNotificationSoundEnabled(true);
    loginButton.disabled = true;
    try {
      const formData = new FormData(loginForm);
      user = await signIn(
        String(formData.get('email') || ''),
        String(formData.get('password') || ''),
      );
      persistUserSession();
      showTracker();
    } catch (error) {
      user = null;
      showError(loginError, error);
    } finally {
      loginButton.disabled = false;
    }
  });

  signOutButton.addEventListener('click', () => {
    void signOut();
  });

  chatSoundToggle.addEventListener('click', () => {
    void setNotificationSoundEnabled(!notificationSoundEnabled);
  });

  chatSoundSelect.addEventListener('change', () => {
    void changeNotificationSound();
  });

  chatContactButton.addEventListener('click', () => {
    requestWebNotificationPermission();
    setChatConversationOpen(true);
  });

  chatBackButton.addEventListener('click', () => {
    stopChatTyping();
    setChatConversationOpen(false);
  });

  trackingMapToggle.addEventListener('click', () => {
    setTrackingMapVisible(trackingMapView.hidden);
  });

  chatClearButton.addEventListener('click', () => {
    void clearConversation();
  });

  chatInput.addEventListener('input', saveChatInputSelection);
  chatInput.addEventListener('input', handleChatInput);
  chatInput.addEventListener('blur', stopChatTyping);
  chatInput.addEventListener('select', saveChatInputSelection);
  chatInput.addEventListener('keyup', saveChatInputSelection);
  chatInput.addEventListener('mouseup', saveChatInputSelection);
  chatInput.addEventListener('blur', saveChatInputSelection);

  chatEmojiToggle.addEventListener('click', () => {
    setChatEmojiPickerOpen(chatEmojiPicker.hidden);
  });

  chatEmojiPicker.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest('button[data-emoji]');
    if (!button) return;
    insertChatEmoji(button.dataset.emoji);
  });

  document.addEventListener('click', (event) => {
    if (chatEmojiPicker.hidden || chatComposer.contains(event.target)) return;
    setChatEmojiPickerOpen(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || chatEmojiPicker.hidden) return;
    setChatEmojiPickerOpen(false);
    chatEmojiToggle.focus();
  });

  chatForm.addEventListener('submit', (event) => {
    void sendChatMessage(event);
  });

  window.addEventListener('popstate', () => {
    if (!user) return;
    window.history.pushState({ navmeTracker: true }, '', window.location.href);
  });

  document.addEventListener('visibilitychange', syncTrackingVisibility);
  window.addEventListener('focus', syncTrackingVisibility);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && user) beginTracking();
  });

  window.addEventListener('pagehide', () => {
    stopTrackerLocation('');
    if (monitoringStarted && user) {
      monitoringStarted = false;
      trackerActive = false;
      window.clearInterval(heartbeatTimer);
      window.clearInterval(heartbeatHealthTimer);
      window.clearInterval(senderStatusTimer);
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
      stopChatFallbackPolling();
      closeRealtimeSource();
      lastHeartbeatMonotonic = null;
      lastHeartbeatServerAt = null;
      void heartbeatWrite.then(() => writePresence(false, true));
    }
  });

  try {
    localStorage.removeItem(trackerSessionStorageKey);
    loadNotificationSoundSelection();
    ensureConfigured();
    restoreUserSession();
  } catch (error) {
    showError(loginError, error);
  }
})();
