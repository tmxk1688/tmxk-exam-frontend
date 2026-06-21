import { useEffect, useRef, useCallback, useState } from 'react';
import { io } from 'socket.io-client';

function getSocketUrl() {
  if (import.meta.env.VITE_SOCKET_URL) return import.meta.env.VITE_SOCKET_URL;
  return window.location.origin;
}

function captureVideoFrame(video) {
  if (!video || video.readyState < 2) return null;
  try {
    const canvas = document.createElement('canvas');
    const w = 480;
    const h = Math.round((video.videoHeight / video.videoWidth) * w) || 360;
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(video, 0, 0, w, h);
    return canvas.toDataURL('image/jpeg', 0.5);
  } catch {
    return null;
  }
}

export function useExamProctor({
  token,
  enabled,
  screenRequired,
  cameraRequired,
  currentQ,
  answeredCount,
  totalQuestions,
  timeLeft,
  markedCount,
  focusEvents
}) {
  const socketRef = useRef(null);
  const screenStreamRef = useRef(null);
  const cameraStreamRef = useRef(null);
  const screenVideoRef = useRef(null);
  const cameraVideoRef = useRef(null);
  const heartbeatTimerRef = useRef(null);
  const screenSharingRef = useRef(false);
  const cameraActiveRef = useRef(false);
  const stateRef = useRef({});
  const [connected, setConnected] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [screenError, setScreenError] = useState('');
  const [cameraError, setCameraError] = useState('');

  stateRef.current = {
    currentQ,
    answeredCount,
    totalQuestions,
    timeLeft,
    markedCount,
    focusEvents,
    pageVisible: typeof document !== 'undefined' ? !document.hidden : true,
    fullscreen: typeof document !== 'undefined' ? !!document.fullscreenElement : false
  };

  useEffect(() => { screenSharingRef.current = screenSharing; }, [screenSharing]);
  useEffect(() => { cameraActiveRef.current = cameraActive; }, [cameraActive]);

  const emitHeartbeat = useCallback((extra = {}) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('proctor:heartbeat', {
      ...stateRef.current,
      screenSharing: screenSharingRef.current,
      cameraActive: cameraActiveRef.current,
      ...extra
    });
  }, []);

  const startScreenShareRef = useRef(null);
  const startCameraRef = useRef(null);

  startScreenShareRef.current = async () => {
    setScreenError('');
    try {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        setScreenError('当前浏览器不支持屏幕共享');
        return false;
      }
      if (screenStreamRef.current) return true;

      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 5 },
        audio: false
      });
      screenStreamRef.current = stream;
      if (!screenVideoRef.current) {
        screenVideoRef.current = document.createElement('video');
        screenVideoRef.current.muted = true;
        screenVideoRef.current.playsInline = true;
      }
      screenVideoRef.current.srcObject = stream;
      await screenVideoRef.current.play();
      setScreenSharing(true);

      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        setScreenSharing(false);
        screenStreamRef.current = null;
        emitHeartbeat({ screenSharing: false, eventType: 'screen_share_ended' });
      });

      emitHeartbeat({ screenSharing: true, eventType: 'screen_share_started' });
      return true;
    } catch (err) {
      setScreenError(err.message || '屏幕共享被拒绝或未授权');
      setScreenSharing(false);
      return false;
    }
  };

  startCameraRef.current = async () => {
    setCameraError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('当前浏览器不支持摄像头');
        return false;
      }
      if (cameraStreamRef.current) return true;

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });
      cameraStreamRef.current = stream;
      if (!cameraVideoRef.current) {
        cameraVideoRef.current = document.createElement('video');
        cameraVideoRef.current.muted = true;
        cameraVideoRef.current.playsInline = true;
      }
      cameraVideoRef.current.srcObject = stream;
      await cameraVideoRef.current.play();
      setCameraActive(true);

      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        setCameraActive(false);
        cameraStreamRef.current = null;
        emitHeartbeat({ cameraActive: false, eventType: 'camera_stopped' });
      });

      emitHeartbeat({ cameraActive: true, eventType: 'camera_started' });
      return true;
    } catch (err) {
      setCameraError(err.message || '摄像头未授权或不可用');
      setCameraActive(false);
      return false;
    }
  };

  const startScreenShare = useCallback(() => startScreenShareRef.current?.(), []);
  const startCamera = useCallback(() => startCameraRef.current?.(), []);

  useEffect(() => {
    if (!enabled || !token) {
      setConnected(false);
      return;
    }

    const socket = io(getSocketUrl(), {
      path: '/socket.io',
      auth: { role: 'candidate', token },
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionAttempts: 10,
      timeout: 15000
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      emitHeartbeat({ eventType: 'connected' });
      if (screenRequired) startScreenShareRef.current?.();
      if (cameraRequired) startCameraRef.current?.();
    });
    socket.on('disconnect', () => setConnected(false));

    heartbeatTimerRef.current = setInterval(() => {
      const screenPreview = screenSharingRef.current ? captureVideoFrame(screenVideoRef.current) : null;
      const cameraPreview = cameraActiveRef.current ? captureVideoFrame(cameraVideoRef.current) : null;
      emitHeartbeat({
        screenPreview: screenPreview || undefined,
        cameraPreview: cameraPreview || undefined
      });
    }, 5000);

    const onVisibility = () => {
      stateRef.current.pageVisible = !document.hidden;
      emitHeartbeat({
        pageVisible: !document.hidden,
        eventType: document.hidden ? 'page_hidden' : 'page_visible'
      });
    };
    const onFullscreen = () => {
      stateRef.current.fullscreen = !!document.fullscreenElement;
      emitHeartbeat({ fullscreen: !!document.fullscreenElement });
    };

    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('fullscreenchange', onFullscreen);

    return () => {
      clearInterval(heartbeatTimerRef.current);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('fullscreenchange', onFullscreen);
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      cameraStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      cameraStreamRef.current = null;
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [enabled, token, screenRequired, cameraRequired, emitHeartbeat]);

  useEffect(() => {
    if (enabled) emitHeartbeat();
  }, [enabled, currentQ, answeredCount, timeLeft, markedCount, focusEvents, screenSharing, cameraActive, emitHeartbeat]);

  return {
    connected,
    screenSharing,
    cameraActive,
    screenError,
    cameraError,
    startScreenShare,
    startCamera,
    getCaptures: () => ({
      proctorScreen: screenSharingRef.current ? captureVideoFrame(screenVideoRef.current) : null,
      proctorCamera: cameraActiveRef.current ? captureVideoFrame(cameraVideoRef.current) : null
    })
  };
}

export function useAdminProctor(token, active, options = {}) {
  const onCriticalAlertRef = useRef(options.onCriticalAlert);
  onCriticalAlertRef.current = options.onCriticalAlert;

  const [sessions, setSessions] = useState([]);
  const [summary, setSummary] = useState({});
  const [updatedAt, setUpdatedAt] = useState('');
  const [connected, setConnected] = useState(false);
  const [connectionError, setConnectionError] = useState('');
  const [alerts, setAlerts] = useState([]);
  const socketRef = useRef(null);

  const pushAlert = useCallback((alert) => {
    setAlerts((prev) => [{ ...alert, uid: `${alert.id}-${Date.now()}` }, ...prev].slice(0, 30));
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification('监考告警', {
          body: `${alert.name || ''} ${alert.message || ''}`.trim(),
          tag: `proctor-${alert.recordId}-${alert.eventType}`
        });
      } catch { /* ignore */ }
    }
  }, []);

  const dismissAlert = useCallback((uid) => {
    setAlerts((prev) => prev.filter((a) => a.uid !== uid));
  }, []);

  const clearAlerts = useCallback(() => setAlerts([]), []);

  useEffect(() => {
    if (!active || !token) {
      setConnected(false);
      setConnectionError('');
      return;
    }

    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }

    setConnectionError('');

    const socket = io(getSocketUrl(), {
      path: '/socket.io',
      auth: { role: 'admin', token },
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionAttempts: 10,
      timeout: 15000
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      setConnectionError('');
      socket.emit('proctor:refresh');
    });

    socket.on('disconnect', (reason) => {
      setConnected(false);
      if (reason === 'io server disconnect') {
        setConnectionError('连接被服务端断开，请重新登录管理后台');
      }
    });

    socket.on('connect_error', (err) => {
      setConnected(false);
      const msg = err.message || '连接失败';
      if (msg.includes('认证') || msg.includes('auth') || msg.includes('jwt') || msg.includes('expired')) {
        setConnectionError('登录已过期，请退出后重新登录管理后台');
      } else {
        setConnectionError(`WebSocket 连接失败：${msg}。请确认后端已启动（端口 3001）`);
      }
    });

    socket.on('proctor:init', (data) => {
      setSessions(data.sessions || []);
      setSummary(data.summary || {});
    });

    socket.on('proctor:update', (data) => {
      setSessions(data.sessions || []);
      setSummary(data.summary || {});
      setUpdatedAt(data.updatedAt || '');
    });

    socket.on('proctor:alert', (alert) => {
      pushAlert(alert);
      if (alert.level === 'alert') onCriticalAlertRef.current?.(alert);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [active, token, pushAlert]);

  const refresh = useCallback(() => {
    socketRef.current?.emit('proctor:refresh');
  }, []);

  return {
    sessions, summary, updatedAt, connected, connectionError,
    refresh, alerts, dismissAlert, clearAlerts
  };
}
