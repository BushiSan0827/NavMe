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
  const accountEmail = document.querySelector('#account-email');
  const coordinates = document.querySelector('#coordinates');
  const locationUpdated = document.querySelector('#location-updated');
  const speed = document.querySelector('#speed');
  const recenterButton = document.querySelector('#recenter');
  const followToggle = document.querySelector('#follow-toggle');

  const trackerSessionStorageKey = 'navme-tracker-session';
  const heartbeatIntervalMs = 5000;
  const heartbeatTimeoutMs = 60000;
  const senderLeaseTimeoutMs = 60000;
  const liveLocationWindowMs = senderLeaseTimeoutMs;
  let user = null;
  let trackerActive = false;
  let monitoringStarted = false;
  let heartbeatInFlight = false;
  let heartbeatTimer = null;
  let heartbeatHealthTimer = null;
  let locationTimer = null;
  let lastHeartbeatMonotonic = null;
  let lastHeartbeatServerAt = null;
  let heartbeatWrite = Promise.resolve();
  let locationRequestInFlight = false;
  let refreshPromise = null;
  let map = null;
  let marker = null;
  let autoFollow = true;
  let hasCenteredOnSender = false;
  let latestPoint = null;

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
    localStorage.setItem(
      trackerSessionStorageKey,
      JSON.stringify({
        uid: user.uid,
        email: user.email,
        refreshToken: user.refreshToken,
      }),
    );
  }

  function restoreUserSession() {
    const savedSession = localStorage.getItem(trackerSessionStorageKey);
    if (savedSession === null) return;

    let session;
    try {
      session = JSON.parse(savedSession);
    } catch {
      localStorage.removeItem(trackerSessionStorageKey);
      throw new Error('Saved sign-in is invalid. Please sign in again.');
    }

    if (
      typeof session?.uid !== 'string' ||
      typeof session.email !== 'string' ||
      typeof session.refreshToken !== 'string'
    ) {
      localStorage.removeItem(trackerSessionStorageKey);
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
    map = L.map('map', { zoomControl: true }).setView([0, 0], 2);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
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
    updateFollowToggle();
  }

  function updateFollowToggle() {
    followToggle.textContent = `Follow: ${autoFollow ? 'On' : 'Off'}`;
    followToggle.setAttribute('aria-pressed', String(autoFollow));
    followToggle.title = autoFollow
      ? 'Pause automatic map following'
      : 'Resume automatic map following';
  }

  function centerOnSender() {
    if (!map || !latestPoint) return;
    map.setView(latestPoint, Math.max(map.getZoom(), 15), { animate: true });
    hasCenteredOnSender = true;
  }

  async function recenterAndRefresh() {
    autoFollow = true;
    updateFollowToggle();
    centerOnSender();
    if (!user || !monitoringStarted) return;
    const wasTracking = trackerActive;
    await sendHeartbeat();
    if (wasTracking) await refreshSender();
    centerOnSender();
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
    const ageMinutes = Math.floor(ageMilliseconds / 60000);
    if (ageMinutes === 0) return 'Updated just now';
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
    const timestamp = new Date(location.timestamp);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180 ||
      !Number.isFinite(speedKmh) ||
      Number.isNaN(timestamp.getTime())
    ) {
      throw new Error('The sender location data is invalid.');
    }

    latestPoint = [lat, lng];
    coordinates.textContent = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    locationUpdated.textContent = formatAge(timestamp);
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
    } else if (autoFollow) {
      map.panTo(latestPoint, { animate: true });
    }
  }

  function renderStatus(senderActive, location) {
    statusDot.classList.toggle('active', trackerActive);
    if (!trackerActive) {
      statusTitle.textContent = 'Connecting to tracker';
      statusDetail.textContent = 'Starting automatic tracking after sign-in.';
      return;
    }
    if (!senderActive) {
      statusTitle.textContent = 'Waiting for sender';
      statusDetail.textContent =
        'Tracking is active. Start sender sharing on the Android device.';
      return;
    }
    statusTitle.textContent = location
      ? 'Receiving live location'
      : 'Sender connected';
    statusDetail.textContent = location
      ? 'Location updates arrive about every 5 seconds.'
      : 'Waiting for the sender’s first GPS fix.';
  }

  function setTrackingActive(active) {
    trackerActive = active;
    statusDot.classList.toggle('active', active);
    if (!active) {
      statusTitle.textContent = 'Connecting to tracker';
      statusDetail.textContent = 'Starting automatic tracking after sign-in.';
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

  function resumeTrackingWhenVisible() {
    if (
      document.visibilityState !== 'visible' ||
      !monitoringStarted ||
      !user
    ) {
      return;
    }

    void sendHeartbeat();
  }

  async function refreshSender() {
    if (!user || !trackerActive || locationRequestInFlight) return;
    locationRequestInFlight = true;
    try {
      const [lease, location] = await Promise.all([
        databaseRequest('sharingSession'),
        databaseRequest('location'),
      ]);
      const age = lease &&
          typeof lease.heartbeatAt === 'number' &&
          lastHeartbeatServerAt !== null
        ? lastHeartbeatServerAt - lease.heartbeatAt
        : Number.POSITIVE_INFINITY;
      const senderActive =
        typeof lease?.sessionId === 'string' &&
        age >= -senderLeaseTimeoutMs &&
        age < senderLeaseTimeoutMs;
      renderLocation(location, senderActive);
      renderStatus(senderActive, location);
      clearError(trackerError);
    } catch (error) {
      showError(trackerError, error);
    } finally {
      locationRequestInFlight = false;
    }
  }

  async function sendHeartbeat() {
    if (!user || heartbeatInFlight) return;
    heartbeatInFlight = true;
    const wasActive = trackerActive;
    heartbeatWrite = writePresence(true)
      .then(async (presence) => {
        if (typeof presence?.heartbeatAt !== 'number') {
          throw new Error('Firebase did not return tracker server time.');
        }
        lastHeartbeatMonotonic = performance.now();
        lastHeartbeatServerAt = presence.heartbeatAt;
        setTrackingActive(true);
        clearError(trackerError);
        if (!wasActive) await refreshSender();
      })
      .catch((error) => {
        setTrackingActive(false);
        statusTitle.textContent = 'Tracker connection error';
        statusDetail.textContent = 'Retrying the tracker heartbeat…';
        showError(trackerError, error);
      });
    heartbeatWrite = heartbeatWrite.finally(() => {
      heartbeatInFlight = false;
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
    locationTimer = window.setInterval(refreshSender, 2000);
    void sendHeartbeat();
  }

  async function stopTracking() {
    if (!monitoringStarted) return;
    window.clearInterval(heartbeatTimer);
    window.clearInterval(heartbeatHealthTimer);
    window.clearInterval(locationTimer);
    heartbeatTimer = null;
    heartbeatHealthTimer = null;
    locationTimer = null;
    monitoringStarted = false;
    lastHeartbeatMonotonic = null;
    lastHeartbeatServerAt = null;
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
    initializeMap();
    loginPanel.hidden = true;
    trackerPanel.hidden = false;
    accountEmail.textContent = user.email;
    window.setTimeout(() => map.invalidateSize(), 0);
    setTrackingActive(false);
    beginTracking();
  }

  async function signOut() {
    signOutButton.disabled = true;
    localStorage.removeItem(trackerSessionStorageKey);
    await stopTracking();
    localStorage.removeItem(trackerSessionStorageKey);
    user = null;
    trackerActive = false;
    window.clearInterval(heartbeatTimer);
    window.clearInterval(heartbeatHealthTimer);
    window.clearInterval(locationTimer);
    heartbeatTimer = null;
    heartbeatHealthTimer = null;
    locationTimer = null;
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

  document.addEventListener('visibilitychange', resumeTrackingWhenVisible);
  window.addEventListener('focus', resumeTrackingWhenVisible);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && user) beginTracking();
  });

  window.addEventListener('pagehide', () => {
    if (monitoringStarted && user) {
      monitoringStarted = false;
      trackerActive = false;
      window.clearInterval(heartbeatTimer);
      window.clearInterval(heartbeatHealthTimer);
      window.clearInterval(locationTimer);
      lastHeartbeatMonotonic = null;
      lastHeartbeatServerAt = null;
      void heartbeatWrite.then(() => writePresence(false, true));
    }
  });

  try {
    ensureConfigured();
    restoreUserSession();
  } catch (error) {
    showError(loginError, error);
  }
})();
