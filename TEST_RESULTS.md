# 크로노 RPG v2.2.0 (v4) 테스트 결과

실행: 2026-11-30 KST · Chromium(Playwright) 실제 브라우저 · Node 서버(포트 3111)

| 스위트 | 결과 |
| --- | --- |
| 프론트 E2E v2.2 (`tests/e2e_v22.py`, 신규 8기능 + 회귀) | **101 PASS / 0 FAIL** |
| 프론트 E2E v2.1 회귀 (`tests/e2e_v21.py`) | **77 PASS / 0 FAIL** |
| 서버 `npm run test:sync` | **36 PASS / 0 FAIL** |
| 서버 `npm run test:pvp` (PvP + 클랜 검색) | **48 PASS / 0 FAIL** |
| 서버 `npm run smoke` | **ALL PASS** |
| `node --check js/*.js` | 전체 통과 |

## E2E v2.2 상세

- ✅ 서버 온라인 연결
- ✅ config.js VERSION='2.2.0' — 2.2.0
- ✅ /health v2.2.0 · initialSyncFailed · syncTimeout 12000
- ✅ U.deepMerge 원형(빈 키만) · U.deepAssign(덮어쓰기) 유지
- ✅ 회원가입
- ✅ 캐릭터 생성 → 로비
- ✅ 신규 2차 직업 3종 (궁수·창술사·정령술사) + 3차 3종 = 총 17직업 — blacksmith,berserker,paladin,mage,assassin,archer,lancer,summoner
- ✅ 극비 히든 직업 secret · 기존 직업 밸런스 유지
- ✅ 전직 화면에 8개 직업 선택지
- ✅ 궁수 전직
- ✅ 궁수 고유 스킬 4종 — arrow_volley,piercing_arrow,arrow_rain,hawk_eye
- ✅ 해금 스킬 = 견습(4) + 궁수(4) — 8
- ✅ 3차 명사수 전직 · 해금 12종
- ✅ 신규 직업 스킬 시전(쿨다운 등록) — {"cds": 1, "projs": 0}
- ✅ HUD 포션 퀵슬롯(HP·MP) 표시
- ✅ 보유 수량 표시 (HP 5 · MP 3) — [5, 3] / 5
- ✅ Q 키 → HP 즉시 회복(35%) — 710 → 1332
- ✅ HP 물약 1개 소모 · 표시 갱신 (5→4)
- ✅ 포션 쿨타임 시작 · 세이브 데이터(p.hp) 반영
- ✅ 쿨타임 중 재사용 차단
- ✅ E 키 → MP 회복 · MP 물약 소모(3→2) — {"mp": 208.714, "n": 2}
- ✅ HUD 버튼 터치(pointerdown) → 사용 (4→3)
- ✅ HP 가득 찼을 때는 소모하지 않음
- ✅ 포션 소모 클라우드 세이브 반영 — {"potion_hp": 3, "potion_mp": 2}
- ✅ 기존 스킬 단축키(1~5)와 충돌 없음
- ✅ 스킬 장착 UI: 슬롯 5 · 해금 스킬 12
- ✅ 1번=강타(견습) · 5번=화살비 배치 — smash,t3_pierce,t3_rain,deadeye,arrow_rain
- ✅ 전투 스킬바에 배치 반영 — 강타,천공의 일격,유성 화살비,데드아이,화살비
- ✅ 5번 슬롯 시전 → 쿨다운 키 4:arrow_rain — ['4:arrow_rain']
- ✅ 미해금 스킬은 장착 거부(빈 슬롯)
- ✅ 미설정 시 직업 기본 스킬 폴백
- ✅ 구 세이브 equipped 문자열 → equippedList 자동 마이그레이션 — {"eq": "lv30", "list": ["lv30"]}
- ✅ 칭호 3개 장착 — ['lv10', 'lv30', 'boss1']
- ✅ titles.equipped(문자열) 하위 호환 = 첫 번째 칭호
- ✅ 패시브 합산 (경험치 +1%+2% · 공격력 +2%) — 1.000→1.030
- ✅ 칭호 모달 장착 슬롯 3/3 표시
- ✅ 4번째 장착 시 마지막 슬롯 교체(최대 3개 유지)
- ✅ 로비 닉네임 앞 배지 3개 — 3
- ✅ 로비 다이아 표시
- ✅ 가챠 모달
- ✅ 확률표 공개 (골드 전설 0.5% · 다이아 전설 3%)
- ✅ 10연차 → 결과 연출 모달(카드 10장)
- ✅ 다이아 270 소모 — 1000→730
- ✅ 10연차 희귀 이상 1개 확정 — legend,common,rare,common,common,common,rare,common,rare,common
- ✅ 천장 카운트 증가 · pityCount 기록 — {"gold": 0, "dia": 9}
- ✅ 천장 70회째 전설 확정 → 카운트 0 — {"tier": "legend", "after": 0}
- ✅ 코스메틱 부품 획득(황금 광휘 오라) — {"t1": "rare", "k1": "cosmetic", "d1": false, "d2": true, "conv": {"stones": 60}, "gain": 60, "has": true}
- ✅ 중복 → 강화석 60 환원 — {"stones": 60}
- ✅ 획득 코스메틱 해금 · 미획득 가챠 오라는 잠금 표시 — {"gold": true, "rain": true}
- ✅ 가챠 코스메틱 장착
- ✅ 가챠 동료 획득 → 동료 로스터 등록 — {"kind": "ally", "allies": ["gacha_rin", "gacha_sylph"], "roster": true}
- ✅ 천장·코스메틱 서버 DB 세이브 — {"gold": 2, "dia": 0}
- ✅ 칭호 3개·스킬 배치 서버 DB 세이브
- ✅ 대장간에 공격력 미리보기 표시
- ✅ '현재 공격력 → 강화 후 공격력 (+증가량)' 형식 — 강화 성공 시 공격력 (+12 → +13)430→450(+20)대성공(+15) 시 490 (+60)
- ✅ 증가량 = 강화 후 − 현재 — 430 → 450 (+20)
- ✅ 실제 강화 성공 후 공격력 = 미리보기 값 — {"outcome": "success", "to": 13, "pvNext": 450, "actual": 450}
- ✅ 강화 후 미리보기 자동 갱신 (+13 → +14)
- ✅ UI 강화 버튼 사용 후에도 미리보기 유지
- ✅ +99 에서는 초월 성공 시 공격력 표시
- ✅ 길드 UI 상단 검색창
- ✅ 태그 있는 클랜 창설 (CHR2) — g_mx36go9v
- ✅ 서버 길드 레지스트리 등록 (/api/guilds) — ['시간 탐험대']
- ✅ B 회원가입
- ✅ B 캐릭터
- ✅ 실시간 이름 검색 "달빛" → 1건 — ['npc_moon']
- ✅ 태그 검색 "chr" → 서버 유저 클랜 + NPC(CHRN) — ['npc_chrono', 'g_mx36go9v']
- ✅ 검색어 하이라이트
- ✅ 결과 없음 안내
- ✅ B: 검색한 서버 클랜 가입
- ✅ 서버 멤버 수 2 — 2
- ✅ A 결투장 방 생성 → 아레나 입장
- ✅ 아레나에는 몬스터 없음
- ✅ B 결투장 입장
- ✅ A HUD: 상대 목록 + 결투 신청 버튼
- ✅ 멀티 동기화: 상대 칭호 3개 — ['lv10', 'lv30', 'boss1']
- ✅ B 결투 신청 알림
- ✅ 수락 → 양쪽 결투 시작
- ✅ 카운트다운 연출
- ✅ A 평타 → 서버 판정 → 상대 결투 HP 감소 — 556
- ✅ B 화면: 내 결투 HP 감소 (서버 동기화)
- ✅ B 결투 HP 바 표시 — 430 / 556
- ✅ PvP 중 포션(Q) → 서버 결투 HP 회복
- ✅ A 승리 판정 (K.O.)
- ✅ B 패배 판정
- ✅ 승패 연출 표시
- ✅ 전적 저장 (A 1승 · B 1패)
- ✅ 서버 DB 전적 pvpWins/pvpLosses — [1, 0]
- ✅ 로비 결투장 버튼 전적 표시 — ⚔️ 결투장
1승 0패
- ✅ 결투장 모달 랭킹
- ✅ logout(): 세션 즉시 정리 · _cloudRetryTimer 정리 (동기) — {"sess": null, "timer": null, "ms": 1}
- ✅ 재로그인
- ✅ 슬롯 입장
- ✅ 재로그인 후 레벨·골드·강화석 유지 (deepAssign) — [57, 424242, 3131]
- ✅ 재로그인 후 v4 데이터(칭호3·스킬·천장·전적·직업·코스메틱) 유지 — {"lv": 57, "g": 424242, "s": 3131, "eq": ["lv10", "lv30", "boss1"], "sk": "smash", "pity": 0, "dia": 99945, "wins": 1, "job": "sharpshooter", "aura": "goldlight", "hp": 6}
- ✅ 새로고침 후 설정 유지 (C.Settings.load) — {"a": true, "s": false, "l": true}
- ✅ 기존 401 세션 만료 처리 유지
- ✅ 모바일 터치(tap) → 포션 사용 — 6→5
- ✅ 모바일 포션 버튼이 공격 버튼과 겹치지 않음
- ✅ 다른 기기 로그인 → 서버에서 클랜 정보 복원 — CHR2
- ✅ JS 콘솔/페이지 에러 0 — {"A": [], "B": [], "M": []}

---

## v2.2.1 핫픽스 — PC 조이스틱 숨김 (2026-12-01)

변경 파일: `js/game.js` (touchActive 플래그 · `bindInputMode()` · `syncTouchUI()`), 테스트 `tests/e2e_touch.py` 추가.
`js/ui.js`의 `this.isTouch`(반응형 UI용)는 그대로 유지. `js/v4.js`(5dce86c 길드 핫픽스) · auth · util · config · bosses · entities · net 변경 없음.

| 테스트 | 결과 |
|---|---|
| e2e_touch.py (PC · 좁은 창 PC · 터치 노트북 동적 전환 · 모바일 · 태블릿) | 28 PASS / 0 FAIL |
| e2e_v22.py (v2.2 회귀) | 101 PASS / 0 FAIL |
| e2e_v21.py (v2.1 회귀) | 77 PASS / 0 FAIL |
| node --check js/*.js | 전부 OK |

참고: Chromium의 has_touch 에뮬레이션은 `(pointer: coarse)`로 보고하므로, 터치스크린 노트북 케이스는 실제 Windows 터치 노트북처럼 `pointer: fine / hover: hover` + `maxTouchPoints > 0`이 되도록 matchMedia를 덮어써 재현했다.
