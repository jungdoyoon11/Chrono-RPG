/* config.js — 서버 주소 설정 (이 파일 한 곳만 수정하면 됩니다)
   ------------------------------------------------------------
   Render 배포 예:  SERVER_URL: 'https://chrono-rpg-server.onrender.com'
   비워 두면:
     · 페이지가 서버에서 서빙 중이면 같은 주소로 자동 연결 시도
     · 그 외(file://, GitHub Pages 등)에는 오프라인 싱글 플레이로 동작
   URL 파라미터 ?server=https://... 로도 덮어쓸 수 있습니다.
   ------------------------------------------------------------ */
(function () {
  'use strict';
  var CFG = {
    SERVER_URL: 'https://chrono-rpg-server.onrender.com',  // ← Render URL을 여기에 넣으면 끝
    WS_PATH: '/ws',
    API_TIMEOUT: 9000,          // API 응답 대기 (ms)
    CONNECT_TIMEOUT: 9000,      // 최초 헬스체크 대기 (ms) — Render 무료 플랜 슬립 대기
    HEALTH_RETRY: 2,            // 헬스체크 재시도 횟수
    SAME_ORIGIN: true,          // 페이지가 http(s)로 서빙 중이면 같은 오리진 자동 시도
    MULTI: true,                // 멀티플레이 UI 사용
    VERSION: '2.2.0'
  };

  /* ?server=... 또는 localStorage('chrono.serverUrl') 우선순위 */
  try {
    var q = new URLSearchParams(location.search);
    var qs = q.get('server');
    if (qs) {
      CFG.SERVER_URL = qs;
      try { localStorage.setItem('chrono.serverUrl', qs); } catch (e) { }
    } else {
      var stored = localStorage.getItem('chrono.serverUrl');
      if (stored && !CFG.SERVER_URL) CFG.SERVER_URL = stored;
    }
  } catch (e) { }

  /* 실제 접속 베이스 계산 */
  CFG.resolvedBase = function () {
    var raw = (CFG.SERVER_URL || '').trim().replace(/\/+$/, '');
    if (raw) return raw;
    if (CFG.SAME_ORIGIN && /^https?:$/.test(location.protocol)) {
      return location.origin.replace(/\/+$/, '');
    }
    return '';
  };
  CFG.setServer = function (url) {
    CFG.SERVER_URL = (url || '').trim().replace(/\/+$/, '');
    try { localStorage.setItem('chrono.serverUrl', CFG.SERVER_URL); } catch (e) { }
  };
  window.CHRONO_CONFIG = CFG;
})();
