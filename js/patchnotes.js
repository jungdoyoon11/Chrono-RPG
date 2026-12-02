/* patchnotes.js — 《크로노 RPG》 v2.4.0 · 9) 패치노트
   ------------------------------------------------------------
   · 로비 상단 📰 버튼 · 로비 버튼 줄 · 캐릭터 선택 화면 · 설정(⚙️)에서 열람
   · 버전별 탭(최신 v2.4.0 기본) · 처음 보기 전까지 NEW 표시(이 브라우저 기준)
   · 숨겨진 직업 관련 스포일러는 어떤 버전 노트에도 넣지 않는다 (sanitize 로 한 번 더 차단)
   ------------------------------------------------------------ */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA, UI = C.UI, V6 = C.V6;
  var PN = (C.PatchNotes = { tab: '2.4.0', SEEN_KEY: 'chrono.patch.seen.v1' });

  PN.NOTES = [
    {
      v: '2.4.0', name: 'v6 · 새 시대의 장비와 보스', date: '2026-12', items: [
        ['📋', '일일 · 주간 · 메인 퀘스트', '퀘스트 창(📋)에 일일 6종 · 주간 6종(올클리어 보너스) · 메인 스토리 18장 추가. 진행도는 세이브와 클라우드에 동기화되고, 기존 지역 퀘스트는 "지역" 탭에서 확인합니다.'],
        ['🗼', '무한의 탑 템포 개선', '층마다 몬스터가 더 많이(동시 최대 22) · 더 자주(0.3~0.65초, 2마리씩) 생성되고, 층 클리어 필요 처치 수가 줄었습니다(1층 8 → 5, 최대 30 → 20).'],
        ['💀', '파괴 의식 후 대장간 유지', '파괴 의식을 확인(또는 취소)해도 대장간 화면이 닫히지 않고 바로 갱신됩니다. 초월 강화도 동일하게 개선.'],
        ['🛡️', '장비 업데이트', '갑옷·장갑·장화 7티어(심연·크로노·초월) 확장, 신규 부위 투구·목걸이·반지, 강화 한도 +25, 티어별 추가 옵션(최대 3줄)과 옵션 재설정, 3/6부위 세트 효과.'],
        ['🐉', '신규 던전 보스 4종', '빙결의 여제 · 태엽 거신 · 심연의 군주 · 시간의 직조자. 동심원 충격파 · 격자 폭격 · 중력 소용돌이 · 나선 탄막 · 순간이동 강타 등 고유 패턴과 텔레그래프, 전용 보스 핵 · 칭호 · 연대기 · 스토리.'],
        ['🌟', '각성의 주문서 대장간 사용', '대장간 상단에 각성의 주문서 보유량을 표시하고, 대장간에서 바로 사용(장착 무기 +3, 파괴된 무기·+99 불가)할 수 있습니다.'],
        ['📈', '난이도 · 성장 속도 조정', '경험치 요구량이 중·고레벨과 한계 돌파 구간에서 크게 늘었습니다. 사냥터 몬스터 체력/공격, 보스 체력/공격/보상, 지역 퀘스트 보상도 재조정되어 성장 기간이 길어졌습니다.'],
        ['🎁', '유저 간 선물', '다른 유저의 아이디·닉네임·캐릭터 이름으로 골드·강화석·시간의 파편·아이템을 선물. 서버가 보유량을 확인해 차감하며, 접속 중이면 실시간 알림, 아니면 선물함에 보관됩니다. 음수·초과·자기 자신·과도한 전송은 차단됩니다.'],
        ['📰', '패치노트', '지금 보고 있는 이 창! 로비 상단 📰 버튼에서 언제든 다시 볼 수 있습니다.']
      ]
    },
    {
      v: '2.3.0', name: 'v5 · 함께 오르는 탑', date: '2026-12', items: [
        ['👥', '유저 파티', '최대 4인 파티 · 같은 맵 사냥/보스 협력 보너스 · 파티원 HUD'],
        ['🤝', '동료 업그레이드', '동료 레벨업 · 강화(+20) · 진화(★3)'],
        ['⚒️', '0강 기본 공격력 표시', '대장간에서 무기의 +0 기준 공격력 확인'],
        ['📱', '모바일 포션 버튼 정리', '작은 화면에서 버튼 겹침 해소'],
        ['🔓', '한계 돌파', '레벨 상한 100 → 120 → 150 → 200 → 초월'],
        ['🔑', '비밀번호 변경', '설정·캐릭터 선택 화면에서 변경'],
        ['📚', '직업 확장', '계열 × 속성 × 티어 × 등급 504종 직업 도감 · 전직 트리'],
        ['🗼', '신규 콘텐츠', '무한의 탑 · 돌발 필드 이벤트 · 일일/주간 레이드 · 유물 제작'],
        ['🏰', '길드 멤버 탭', '서버의 실제 가입 멤버 · 기여도 · 접속 상태']
      ]
    },
    {
      v: '2.2.0', name: 'v4 · 결투와 가챠', date: '2026-11', items: [
        ['⚔️', '실시간 PvP 결투장', '서버 판정 1:1 결투 · 랭킹'],
        ['🎰', '가챠', '골드/다이아 배너 · 천장 · 확률 공개 (다이아는 플레이로만 획득)'],
        ['🏷️', '칭호 3개 장착', '보너스 합산 · 배지 3개'],
        ['🧩', '스킬 장착', '해금 스킬을 1~5번 슬롯에 자유 배치'],
        ['🏹', '신규 직업 계열', '궁수 · 창술사 · 정령술사'],
        ['🧪', '포션 퀵슬롯', 'Q = HP · E = MP']
      ]
    },
    {
      v: '2.1.0', name: '꾸미기와 칭호', date: '2026-11', items: [
        ['🎨', '커스터마이즈', '피부 · 헤어 · 눈 · 의상 · 망토 · 오라'],
        ['🏷️', '칭호', '조건 해금 칭호와 소소한 보너스'],
        ['🛠️', 'GM 도구 확장', '공지 · 운영자 선물 · 서버 관리'],
        ['🐞', '세이브 수정', '저장값이 기본값으로 덮이던 문제 해결']
      ]
    },
    {
      v: '2.0.0', name: '멀티플레이', date: '2026-11', items: [
        ['🌐', '실시간 멀티플레이', '방 만들기 · 코드 입장 · 보스 협동'],
        ['☁️', '클라우드 세이브', '다른 기기에서 이어하기']
      ]
    }
  ];

  /* 스포일러 차단: 숨겨진 직업 중 비공개(secret) 항목의 이름/아이디/스킬명이 들어가면 제거 */
  PN.banned = function () {
    var out = [];
    (D.HIDDEN_JOBS || []).forEach(function (h) {
      if (!h || !h.secret) return;
      if (h.name) out.push(h.name);
      if (h.id) out.push(h.id);
      (h.skills || [h.skill]).forEach(function (s) { if (s && D.SKILLS && D.SKILLS[s] && D.SKILLS[s].name) out.push(D.SKILLS[s].name); if (s) out.push(s); });
    });
    return out.filter(function (s) { return s && String(s).length >= 2; });
  };
  PN.sanitize = function (html) {
    var b = PN.banned();
    b.forEach(function (w) { html = html.split(w).join('???'); });
    return html;
  };
  PN.seen = function () { try { return localStorage.getItem(PN.SEEN_KEY) === V6.VERSION; } catch (e) { return false; } };
  PN.markSeen = function () { try { localStorage.setItem(PN.SEEN_KEY, V6.VERSION); } catch (e) { } var b = document.getElementById('btn-patch'); if (b) b.classList.remove('btn-glow'); var n = document.getElementById('patch-new'); if (n) n.remove(); };

  PN.body = function () {
    var cur = PN.NOTES.find(function (n) { return n.v === PN.tab; }) || PN.NOTES[0];
    var html = '<div class="tabs pn-tabs">' + PN.NOTES.map(function (n) { return '<button class="' + (n.v === cur.v ? 'on' : '') + '" data-pv="' + n.v + '" onclick="C.PatchNotes.tab=\'' + n.v + '\';C.UI.refresh()">v' + n.v + (n.v === V6.VERSION ? ' <span class="tag gold" style="font-size:9px">최신</span>' : '') + '</button>'; }).join('') + '</div>';
    html += '<div class="pn-head" id="pn-head"><b>크로노 RPG v' + cur.v + '</b> · ' + cur.name + ' <span class="tiny dim">' + cur.date + '</span></div>';
    html += '<div class="pn-list" id="patch-list">' + cur.items.map(function (it, i) {
      return '<div class="pn-item" data-pn="' + i + '"><span class="pn-ico">' + it[0] + '</span><div><b>' + (cur.v === V6.VERSION ? (i + 1) + '. ' : '') + it[1] + '</b><p>' + it[2] + '</p></div></div>';
    }).join('') + '</div>';
    if (cur.v === V6.VERSION) html += '<p class="tiny dim" style="margin-top:10px">현금 결제 요소는 없습니다. 다이아는 플레이 보상으로만 얻습니다.</p>';
    return { body: PN.sanitize(html), footer: '<button class="btn btn-primary" onclick="C.UI.close()">확인</button>' };
  };
  PN.open = function (v) {
    PN.tab = v || V6.VERSION;
    UI.open({ title: '패치노트', icon: '📰', sub: '최신 업데이트 한눈에 보기', wide: true, build: PN.body });
    PN.markSeen();
  };

  V6.addLobbyButton('btn-patch', function () { var seen = PN.seen(); return '<button class="btn btn-ghost btn-sm' + (seen ? '' : ' btn-glow') + '" id="btn-patch" onclick="C.PatchNotes.open()">📰 패치노트' + (seen ? '' : ' <span class="tag gold" id="patch-new" style="font-size:9px">NEW</span>') + '</button>'; }, 90);
  /* 캐릭터 선택 화면 · 설정에서도 열람 */
  var origShow = UI.show;
  UI.show = function (name) {
    var r = origShow.apply(this, arguments);
    if (name === 'slots') {
      try { var top = document.querySelector('#scr-slots .page-top'); if (top && !document.getElementById('slots-patch')) top.insertAdjacentHTML('beforeend', '<button class="btn btn-ghost btn-sm" id="slots-patch" onclick="C.PatchNotes.open()">📰 v' + V6.VERSION + '</button>'); } catch (e) { }
    }
    return r;
  };
  var origSettings = UI.settingsBody;
  if (origSettings) UI.settingsBody = function () {
    var out = origSettings.apply(this, arguments);
    try { if (out && out.body) out.body += '<button class="btn btn-ghost btn-sm" id="settings-patch" style="margin-top:10px" onclick="C.UI.close();C.PatchNotes.open()">📰 패치노트 v' + V6.VERSION + '</button>'; } catch (e) { }
    return out;
  };
})();
