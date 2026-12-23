// ============================================================
// POCKET HATCH: ELEMENTAL FRIENDS — COMPLETE GAME ENGINE
// Supports BOTH Online Firebase Mode & Instant Local Demo Mode
// Upgraded with BattleFX visual/sound triggers & English logs
// ============================================================

const App = (() => {
  // ---------------- CONFIG & CONSTANTS ----------------
  const MAX_STAMINA = 60;
  const TEACHER_EMAIL_FALLBACK = 'quocnam.aspk34@gmail.com';

  // ---------------- STATE & PERSISTENCE ----------------
  let isFirebaseOnline = false;
  let db = null, auth = null;
  let currentUser = null;
  let currentEmail = null;
  let selectedGender = 'male';
  let selectedFrameId = 'frame_00';
  let gachaRoll = null;
  let currentMapId = 1;
  let wildSpawns = [];
  let battle = null;
  let quizTimer = null;
  let teacherPrevScreen = 'login';
  let rtUnsub = null; // Realtime Firestore listener

  const LS_USERS = 'ph_users_v1';
  const LS_QUESTIONS = 'ph_questions_v1';
  const LS_BOSS = 'ph_boss_v1';
  const LS_VISUALS = 'ph_visuals_v1';

  const SEED_CLASSMATES = [
    {
      email: 'linh.classmate@gmail.com', id: '#PH-1002', name: 'Linh Tran', gender: 'female',
      frameId: 'frame_03', approved: true, hatched: true, gold: 420, stamina: MAX_STAMINA, lastStaminaTs: Date.now(),
      nets: 4, potions: 2, unlockedMap: 2, defeatedLeaders: ['m1_l1','m1_l2'], ownedFrames: ['frame_00','frame_03'],
      bag: ['item_14'], friends: [],
      pets: [{ uid: 'p_seed_1', speciesId: 'water', lv: 6, exp: 40, natureId: 'bold', itemId: 'item_15' }]
    },
    {
      email: 'minh.classmate@gmail.com', id: '#PH-1003', name: 'Minh Le', gender: 'male',
      frameId: 'frame_01', approved: true, hatched: true, gold: 650, stamina: MAX_STAMINA, lastStaminaTs: Date.now(),
      nets: 4, potions: 2, unlockedMap: 3, defeatedLeaders: ['m1_l1','m1_l2','m1_l3','m1_l4','m1_l5'], ownedFrames: ['frame_00','frame_01'],
      bag: ['item_07'], friends: [],
      pets: [{ uid: 'p_seed_2', speciesId: 'electric', lv: 11, exp: 120, natureId: 'jolly', itemId: 'item_03' }]
    },
    {
      email: 'vy.classmate@gmail.com', id: '#PH-1004', name: 'Vy Nguyen', gender: 'female',
      frameId: 'frame_06', approved: true, hatched: true, gold: 1200, stamina: MAX_STAMINA, lastStaminaTs: Date.now(),
      nets: 5, potions: 3, unlockedMap: 4, defeatedLeaders: [], ownedFrames: ['frame_00','frame_06'],
      bag: ['item_08'], friends: [],
      pets: [{ uid: 'p_seed_3', speciesId: 'dragon', lv: 16, exp: 300, natureId: 'adamant', itemId: 'item_01' }]
    }
  ];

  function isTeacherEmail(email) {
    if (!email) return false;
    const e = email.toLowerCase().trim();
    if (e === TEACHER_EMAIL_FALLBACK) return true;
    return Array.isArray(window.TEACHER_EMAILS) && window.TEACHER_EMAILS.map(x => x.toLowerCase()).includes(e);
  }

  function loadAllUsers() {
    let raw = localStorage.getItem(LS_USERS);
    let users = raw ? JSON.parse(raw) : {};
    if (!Object.keys(users).length) {
      SEED_CLASSMATES.forEach(c => { users[c.email] = c; });
      localStorage.setItem(LS_USERS, JSON.stringify(users));
    }
    return users;
  }
  function saveAllUsers(users) {
    localStorage.setItem(LS_USERS, JSON.stringify(users));
  }
  async function saveCurrentUser() {
    if (!currentUser) return;
    const users = loadAllUsers();
    users[currentUser.email] = currentUser;
    saveAllUsers(users);
    if (isFirebaseOnline && db) {
      try { await db.collection('users').doc(currentUser.email).set(currentUser); } catch (e) { console.warn(e); }
    }
  }
  async function fetchUser(email) {
    if (isFirebaseOnline && db) {
      try {
        const doc = await db.collection('users').doc(email).get();
        if (doc.exists) return doc.data();
      } catch (e) {}
    }
    const users = loadAllUsers();
    return users[email] || null;
  }

  function loadQuestions() {
    const raw = localStorage.getItem(LS_QUESTIONS);
    if (raw) return JSON.parse(raw);
    return JSON.parse(JSON.stringify(window.DEFAULT_QUESTIONS));
  }
  function saveQuestions(qObj) {
    localStorage.setItem(LS_QUESTIONS, JSON.stringify(qObj));
    if (isFirebaseOnline && db) {
      db.collection('config').doc('questions').set(qObj).catch(()=>{});
    }
  }

  function loadBossState() {
    const raw = localStorage.getItem(LS_BOSS);
    if (raw) return JSON.parse(raw);
    return {
      activeForce: false,
      name: 'Abyssal Eclipse Aethelgard',
      speciesId: 'aethelgard',
      maxHp: 15000,
      hp: 15000,
      lastHitBy: null,
      defeatedToday: false
    };
  }
  function saveBossState(b) {
    localStorage.setItem(LS_BOSS, JSON.stringify(b));
    if (isFirebaseOnline && db) {
      db.collection('events').doc('world_boss').set(b).catch(()=>{});
    }
  }

  function loadVisuals() {
    const raw = localStorage.getItem(LS_VISUALS);
    return raw ? JSON.parse(raw) : { maleRoom: '', femaleRoom: '', map1: '', map2: '', map3: '', map4: '' };
  }
  function saveVisuals(v) {
    localStorage.setItem(LS_VISUALS, JSON.stringify(v));
  }

  // ---------------- HELPERS ----------------
  function toast(msg) {
    const box = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }
  function showScreen(id) {
    ['screen-login','screen-register','screen-pending','screen-gacha','app-shell'].forEach(s => {
      document.getElementById(s).classList.toggle('hidden', s !== id);
    });
  }
  function showModal(html) {
    document.getElementById('modal-box').innerHTML = html;
    document.getElementById('modal-backdrop').classList.remove('hidden');
  }
  function closeModal() {
    if (quizTimer) { clearInterval(quizTimer); quizTimer = null; }
    document.getElementById('modal-backdrop').classList.add('hidden');
  }
  function randChoice(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function generateTrainerId() {
    return '#PH-' + Math.floor(1000 + Math.random() * 8999);
  }

  // Stamina regeneration: +5 every 60 minutes, max 60
  function regenStamina() {
    if (!currentUser) return;
    const now = Date.now();
    const last = currentUser.lastStaminaTs || now;
    const hoursPassed = Math.floor((now - last) / 3600000);
    if (hoursPassed > 0 && currentUser.stamina < MAX_STAMINA) {
      currentUser.stamina = Math.min(MAX_STAMINA, currentUser.stamina + hoursPassed * 5);
      currentUser.lastStaminaTs = last + hoursPassed * 3600000;
      saveCurrentUser();
    }
    if (currentUser.stamina >= MAX_STAMINA) currentUser.lastStaminaTs = now;
  }

  function isWorldBossLive() {
    const b = loadBossState();
    if (b.defeatedToday) return false;
    if (b.activeForce) return true;
    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes();
    return mins >= (19 * 60 + 30) && mins <= (20 * 60 + 30);
  }

  // ---------------- REALTIME LISTENER (PVP & TRADES) ----------------
  function attachRealtimeListeners() {
    if (!isFirebaseOnline || !db || !currentUser) return;
    if (rtUnsub) { try { rtUnsub(); } catch (e) {} }
    rtUnsub = db.collection('trades')
      .where('toEmail', '==', currentUser.email)
      .where('status', '==', 'pending')
      .onSnapshot(snap => {
        snap.docChanges().forEach(change => {
          if (change.type === 'added') {
            const tr = change.doc.data();
            toast(`🔁 ${tr.fromName} sent a trade offer!`);
          }
        });
      }, () => {});
    if (typeof pvpInitListener === 'function') pvpInitListener();
  }

  // ---------------- INIT ----------------
  function init() {
    try {
      if (window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey && window.FIREBASE_CONFIG.apiKey !== 'YOUR_API_KEY') {
        firebase.initializeApp(window.FIREBASE_CONFIG);
        auth = firebase.auth();
        db = firebase.firestore();
        isFirebaseOnline = true;
        auth.getRedirectResult().then(res => {
          if (res && res.user) {
            handleSignedInEmail(res.user.email, res.user.displayName);
          }
        }).catch(() => {});
      }
    } catch (e) { console.warn('Firebase init skipped:', e); }

    const ind = document.getElementById('mode-indicator');
    ind.textContent = isFirebaseOnline ? '🟢 Online Class Mode (Firebase Connected)' : '🟡 Demo / Offline Mode (Ready to Test)';

    const fp = document.getElementById('reg-frame-picker');
    fp.innerHTML = AVATAR_FRAMES.slice(0, 4).map(fr => `
      <div class="pick-option ${fr.id==='frame_00'?'selected':''}" id="reg-fr-${fr.id}" onclick="App.selectRegFrame('${fr.id}')">
        ${fr.img ? `<img src="${fr.img}" alt="${fr.name}"/>` : `<div style="height:64px;display:flex;align-items:center;justify-content:center;font-size:1.8rem;">⭕</div>`}
        <div style="font-size:0.75rem;font-weight:700;margin-top:4px;">${fr.name}</div>
        <span class="badge rarity-${fr.rarity}" style="font-size:0.62rem;">${fr.rarity}</span>
      </div>
    `).join('');

    setInterval(() => {
      if (currentUser && currentUser.hatched) {
        regenStamina();
        updateHud();
      }
    }, 15000);
  }

  // ---------------- AUTH & REGISTRATION ----------------
 async function loginWithGoogle() {
  SoundFX.unlock();
  SoundFX.click();
  if (!isFirebaseOnline || !auth) {
    toast('Firebase chưa kết nối - dùng Demo bên dưới!');
    return loginDemoStudent();
  }
  const provider = new firebase.auth.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    toast('Opening Google Sign-In...');
    const res = await auth.signInWithPopup(provider);
    await handleSignedInEmail(res.user.email, res.user.displayName);
  } catch (e) {
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') {
      alert('Trình duyệt đang chặn cửa sổ đăng nhập Google.\nVui lòng bấm "Cho phép" (Allow) bật pop-up hoặc mở link bằng Safari/Chrome!');
    } else if (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request') {
      toast('Sign-in cancelled.');
    } else {
      alert('Login error: ' + (e.code || '') + ' - ' + (e.message || e));
    }
  }
}

  async function loginDemoStudent() {
    SoundFX.unlock();
    SoundFX.click();
    const email = (document.getElementById('demo-email-input').value || '').trim().toLowerCase();
    if (!email || !email.includes('@')) return toast('Please enter a valid Gmail address.');
    await handleSignedInEmail(email, '');
  }

  async function handleSignedInEmail(email, defaultName) {
    currentEmail = email.toLowerCase().trim();
    if (isTeacherEmail(currentEmail)) {
      teacherPrevScreen = 'login';
      showScreen('app-shell');
      switchView('teacher');
      showTeacherTab('approvals');
      return;
    }
    const existing = await fetchUser(currentEmail);
    if (!existing) {
      document.getElementById('reg-name').value = defaultName || currentEmail.split('@')[0];
      showScreen('screen-register');
      return;
    }
    currentUser = existing;
    routeAfterUserLoad();
  }

  function routeAfterUserLoad() {
    if (!currentUser.approved) {
      showScreen('screen-pending');
    } else if (!currentUser.hatched) {
      showScreen('screen-gacha');
    } else {
      regenStamina();
      showScreen('app-shell');
      updateHud();
      switchView('room');
      attachRealtimeListeners();
      if (isWorldBossLive()) SoundFX.bossAlert();
    }
  }

  function selectGender(g) {
    SoundFX.click();
    selectedGender = g;
    document.getElementById('pick-male').classList.toggle('selected', g === 'male');
    document.getElementById('pick-female').classList.toggle('selected', g === 'female');
  }
  function selectRegFrame(fid) {
    SoundFX.click();
    selectedFrameId = fid;
    AVATAR_FRAMES.slice(0, 4).forEach(fr => {
      const el = document.getElementById('reg-fr-' + fr.id);
      if (el) el.classList.toggle('selected', fr.id === fid);
    });
  }

  async function submitRegistration() {
    SoundFX.click();
    const name = document.getElementById('reg-name').value.trim();
    if (!name) return toast('Please enter your Trainer Name!');
    const needsApproval = selectedFrameId !== 'frame_00';
    currentUser = {
      email: currentEmail,
      id: generateTrainerId(),
      name,
      gender: selectedGender,
      frameId: selectedFrameId,
      ownedFrames: ['frame_00', selectedFrameId],
      approved: !needsApproval,
      hatched: false,
      gold: 150,
      stamina: MAX_STAMINA,
      lastStaminaTs: Date.now(),
      nets: 4,
      potions: 2,
      unlockedMap: 1,
      defeatedLeaders: [],
      bag: [],
      friends: ['#PH-1002'],
      pets: [],
      activePetIdx: 0
    };
    await saveCurrentUser();
    if (needsApproval) {
      toast('Rare Frame selected! Approval request sent to Teacher.');
      showScreen('screen-pending');
    } else {
      toast('Profile created! Spin for your starter Elemental Egg!');
      showScreen('screen-gacha');
    }
  }

  async function checkApprovalStatus() {
    SoundFX.click();
    const updated = await fetchUser(currentEmail);
    if (!updated) { toast('Account was removed by Teacher.'); return logout(); }
    currentUser = updated;
    if (currentUser.approved) {
      toast('Approved by Teacher! Welcome to the Egg Sanctuary!');
      routeAfterUserLoad();
    } else {
      toast('Still waiting for Teacher approval...');
    }
  }

  function logout() {
    SoundFX.stopLowHp();
    if (rtUnsub) { try { rtUnsub(); } catch (e) {} rtUnsub = null; }
    currentUser = null;
    currentEmail = null;
    showScreen('screen-login');
  }

  // ---------------- EGG GACHA, REROLL QUIZ & HATCH TEST ----------------
  function spinEggWheel() {
    SoundFX.click();
    const img = document.getElementById('gacha-egg-img');
    img.classList.add('egg-spinning');
    document.getElementById('btn-spin-egg').disabled = true;
    document.getElementById('gacha-pet-title').textContent = 'Summoning Elemental Egg...';
    let ticks = 0;
    const iv = setInterval(() => {
      const rndType = randChoice(STANDARD_18_IDS);
      img.src = `assets/pets/${rndType}_egg.png`;
      ticks++;
      if (ticks > 12) {
        clearInterval(iv);
        img.classList.remove('egg-spinning');
        const speciesId = randChoice(STANDARD_18_IDS);
        const nature = randChoice(NATURES);
        gachaRoll = { speciesId, natureId: nature.id };
        const sp = PET_SPECIES[speciesId];
        img.src = `assets/pets/${speciesId}_egg.png`;
        SoundFX.itemDrop();
        document.getElementById('gacha-pet-title').innerHTML = `${sp.type.toUpperCase()} EGG — ${sp.baseName}`;
        document.getElementById('gacha-nature-text').textContent = `Nature: ${nature.name} (${nature.desc})`;
        document.getElementById('gacha-desc').textContent = `Role: ${sp.role} • Evolves into ${sp.evoName} at Lv.15!`;
        document.getElementById('btn-spin-egg').classList.add('hidden');
        document.getElementById('btn-reroll-egg').classList.remove('hidden');
        document.getElementById('btn-accept-egg').classList.remove('hidden');
      }
    }, 90);
  }

  function runMultiQuestionQuiz(title, pool, count, passNeeded, onSuccess) {
    let qs = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(count, pool.length));
    let idx = 0, score = 0;

    function renderStep() {
      const q = qs[idx];
      let timeLeft = 20;
      showModal(`
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h3>${title} (${idx+1}/${qs.length})</h3>
          <span class="badge rarity-Rare" id="mq-timer">⏱ 20s</span>
        </div>
        <div class="timer-track"><div class="timer-fill" id="mq-bar" style="width:100%;"></div></div>
        <div style="font-size:1.05rem;font-weight:700;margin-bottom:8px;">${q.q}</div>
        <div class="quiz-opts">
          ${q.opts.map((o, i) => `<button class="quiz-opt" id="mq-opt-${i}">${String.fromCharCode(65+i)}. ${o}</button>`).join('')}
        </div>
      `);
      q.opts.forEach((_, i) => {
        document.getElementById(`mq-opt-${i}`).onclick = () => finishStep(i === q.a, i, q.a);
      });
      if (quizTimer) clearInterval(quizTimer);
      quizTimer = setInterval(() => {
        timeLeft--;
        const tEl = document.getElementById('mq-timer');
        const bEl = document.getElementById('mq-bar');
        if (tEl) tEl.textContent = `⏱ ${timeLeft}s`;
        if (bEl) bEl.style.width = `${(timeLeft/20)*100}%`;
        if (timeLeft <= 0) { clearInterval(quizTimer); finishStep(false, -1, q.a); }
      }, 1000);
    }

    function finishStep(isCorrect, picked, correctIdx) {
      if (quizTimer) { clearInterval(quizTimer); quizTimer = null; }
      if (isCorrect) { score++; SoundFX.heal(); } else { SoundFX.wrongAnswer(); }
      const cBtn = document.getElementById(`mq-opt-${correctIdx}`);
      if (cBtn) cBtn.classList.add('correct');
      if (!isCorrect && picked >= 0) {
        const wBtn = document.getElementById(`mq-opt-${picked}`);
        if (wBtn) wBtn.classList.add('wrong');
      }
      setTimeout(() => {
        idx++;
        if (idx < qs.length) renderStep();
        else {
          closeModal();
          if (score >= passNeeded) onSuccess(score, qs.length);
          else toast(`Score ${score}/${qs.length}. Need at least ${passNeeded} correct — try again!`);
        }
      }, 700);
    }
    renderStep();
  }

  function startRerollQuiz() {
    SoundFX.click();
    const qs = loadQuestions().reroll_easy;
    runMultiQuestionQuiz('🔄 Egg Re-roll Quiz (Easy Grades 6–8)', qs, 10, 6, (sc, tot) => {
      toast(`Passed (${sc}/${tot})! Spinning a brand new Egg!`);
      document.getElementById('btn-spin-egg').classList.remove('hidden');
      document.getElementById('btn-spin-egg').disabled = false;
      document.getElementById('btn-reroll-egg').classList.add('hidden');
      document.getElementById('btn-accept-egg').classList.add('hidden');
      spinEggWheel();
    });
  }

  function startHatchTest() {
    if (!gachaRoll) return;
    SoundFX.click();
    const qs = loadQuestions().hatch_test;
    runMultiQuestionQuiz('🐣 Egg Hatching Multi-Skill Test', qs, 5, 3, async (sc, tot) => {
      SoundFX.eggHatch();
      const sp = PET_SPECIES[gachaRoll.speciesId];
      currentUser.pets = [{
        uid: 'pet_' + Date.now(),
        speciesId: gachaRoll.speciesId,
        lv: 2,
        exp: 0,
        natureId: gachaRoll.natureId,
        itemId: null
      }];
      currentUser.activePetIdx = 0;
      currentUser.hatched = true;
      currentUser.nets = 4;
      await saveCurrentUser();
      showModal(`
        <div style="text-align:center;">
          <h2>🎉 Your Egg Hatched!</h2>
          <p class="subtitle">Test Score: ${sc}/${tot} • Welcome to your Personal Room!</p>
          <img src="${getPetSprite(gachaRoll.speciesId, 2, 'front')}" style="width:150px;height:150px;object-fit:contain;border-radius:18px;margin:10px 0;"/>
          <h3>${sp.baseName} (Lv.2 • ${sp.type.toUpperCase()})</h3>
          <p style="color:var(--gold-light);margin:6px 0;">You also received 4 Catching Nets & 2 HP Potions!</p>
          <button class="btn btn-gold" style="margin-top:12px;" onclick="App.enterHomeAfterHatch()">🏠 Enter My Room</button>
        </div>
      `);
    });
  }

  function enterHomeAfterHatch() {
    closeModal();
    showScreen('app-shell');
    updateHud();
    switchView('room');
    attachRealtimeListeners();
  }

  // ---------------- HUD & NAVIGATION ----------------
  function getActivePet() {
    if (!currentUser || !currentUser.pets.length) return null;
    if (currentUser.activePetIdx >= currentUser.pets.length) currentUser.activePetIdx = 0;
    return currentUser.pets[currentUser.activePetIdx];
  }

  function updateHud() {
    if (!currentUser) return;
    document.getElementById('hud-name').textContent = currentUser.name;
    document.getElementById('hud-id').textContent = currentUser.id;
    document.getElementById('hud-avatar').src = `assets/avatars/${currentUser.gender}.png`;
    const fr = AVATAR_FRAMES.find(f => f.id === currentUser.frameId);
    const frEl = document.getElementById('hud-frame');
    if (fr && fr.img) { frEl.src = fr.img; frEl.classList.remove('hidden'); }
    else frEl.classList.add('hidden');

    document.getElementById('hud-gold').textContent = currentUser.gold;
    document.getElementById('hud-stamina').textContent = `${currentUser.stamina}/${MAX_STAMINA}`;
    document.getElementById('hud-nets').textContent = currentUser.nets;
    document.getElementById('hud-potions').textContent = currentUser.potions;
    document.getElementById('hud-map-unlock').textContent = `Map ${currentUser.unlockedMap} Unlocked • Grade ${5 + currentUser.unlockedMap}`;
    document.getElementById('dock-pet-count').textContent = currentUser.pets.length;
    document.getElementById('dock-bag-count').textContent = currentUser.bag.length;

    const live = isWorldBossLive();
    document.getElementById('world-boss-banner').classList.toggle('hidden', !live);
    document.getElementById('room-boss-clock').textContent = live ? '🔥 WORLD BOSS LIVE NOW!' : '🕒 World Boss: 19:30 Daily';

    const visuals = loadVisuals();
    const roomBg = currentUser.gender === 'female'
      ? (visuals.femaleRoom || 'assets/rooms/female_room.jpg')
      : (visuals.maleRoom || 'assets/rooms/male_room.jpg');
    document.getElementById('room-stage').style.backgroundImage = `url('${roomBg}')`;
    const petSpot = document.getElementById('room-pet-spot');
    petSpot.classList.toggle('female-pos', currentUser.gender === 'female');
    const ap = getActivePet();
    if (ap) {
      const sp = PET_SPECIES[ap.speciesId];
      const pname = ap.lv >= 15 ? sp.evoName : sp.baseName;
      document.getElementById('room-pet-img').src = getPetSprite(ap.speciesId, ap.lv, 'front');
      document.getElementById('room-pet-label').textContent = `Lv.${ap.lv} ${pname}`;
    }
  }

  function switchView(view) {
    SoundFX.click();
    if (view !== 'battle') SoundFX.stopLowHp();
    document.body.classList.toggle('in-battle', view === 'battle');
    ['room','adventure','battle','pets','bag','shop','pvp','friends','teacher'].forEach(v => {
      document.getElementById('view-' + v).classList.toggle('hidden', v !== view);
    });
    if (view === 'room') updateHud();
    if (view === 'adventure') renderAdventure();
    if (view === 'pets') renderPets();
    if (view === 'bag') renderBag();
    if (view === 'shop') renderShop();
    if (view === 'pvp') renderPvP();
    if (view === 'friends') renderFriends();
  }

  function toggleMute() {
    const m = SoundFX.toggleMute();
    document.getElementById('btn-mute').textContent = m ? '🔇 Muted' : '🔊 Sound';
  }

  // ---------------- ADVENTURE MAPS ----------------
  function renderAdventure() {
    const tabs = document.getElementById('map-tabs');
    tabs.innerHTML = ADVENTURE_MAPS.map(m => {
      const unlocked = m.id <= currentUser.unlockedMap;
      return `<button class="btn btn-sm ${m.id===currentMapId?'btn-gold':'btn-outline'}" ${!unlocked?'disabled':''} onclick="App.selectMap(${m.id})">
        ${unlocked?'':'🔒 '}Map ${m.id}: Lv.${m.lvRange[0]}–${m.lvRange[1]}
      </button>`;
    }).join('');

    const map = ADVENTURE_MAPS.find(m => m.id === currentMapId);
    const visuals = loadVisuals();
    const customBg = visuals['map' + map.id];
    document.getElementById('map-canvas').style.backgroundImage = `url('${customBg || map.bg}')`;
    document.getElementById('map-title-pill').textContent = `Map ${map.id}: ${map.name} (Lv.${map.lvRange[0]}–${map.lvRange[1]})`;
    document.getElementById('map-grade-pill').textContent = map.grade;

    if (!wildSpawns.length || wildSpawns[0].mapId !== map.id) spawnWildPets(map);
    renderWildGrid();

    const beatenCount = map.leaders.filter(l => currentUser.defeatedLeaders.includes(l.id)).length;
    document.getElementById('leader-progress').textContent = `${beatenCount}/5`;
    document.getElementById('leaders-row').innerHTML = map.leaders.map((l, idx) => {
      const sp = PET_SPECIES[l.petId];
      const beaten = currentUser.defeatedLeaders.includes(l.id);
      const pname = l.lv >= 15 ? sp.evoName : sp.baseName;
      return `
        <div class="leader-card ${beaten?'defeated':''} ${l.isGodLeader?'god-leader':''}">
          <span class="badge ${l.isGodLeader?'rarity-God':'rarity-Rare'}">${l.isGodLeader?'GOD LEADER':'Leader '+(idx+1)}</span>
          <div style="font-weight:800;font-size:0.88rem;margin-top:4px;">${l.name}</div>
          <img src="${getPetSprite(l.petId, l.lv, 'front')}" alt="${pname}" />
          <div style="font-size:0.8rem;font-weight:700;">${pname} (Lv.${l.lv})</div>
          <div style="font-size:0.74rem;color:var(--muted);margin-bottom:8px;">${sp.type.toUpperCase()}</div>
          <button class="btn btn-sm ${beaten?'btn-emerald':'btn-gold'}" style="width:100%;" onclick="App.startLeaderBattle(${map.id}, '${l.id}')">
            ${beaten ? '✅ Rematch' : '⚔️ Challenge'}
          </button>
        </div>
      `;
    }).join('');
  }

  function selectMap(id) {
    currentMapId = id;
    wildSpawns = [];
    renderAdventure();
  }

  function spawnWildPets(map) {
    wildSpawns = [];
    for (let i = 0; i < 3; i++) {
      const speciesId = randChoice(map.wildPool);
      const lv = map.lvRange[0] + Math.floor(Math.random() * (map.lvRange[1] - map.lvRange[0] + 1));
      const natureId = randChoice(NATURES).id;
      wildSpawns.push({ mapId: map.id, speciesId, lv, natureId });
    }
  }

  function refreshWildPets() {
    SoundFX.click();
    const map = ADVENTURE_MAPS.find(m => m.id === currentMapId);
    spawnWildPets(map);
    renderWildGrid();
  }

  function renderWildGrid() {
    document.getElementById('wild-grid').innerHTML = wildSpawns.map((w, idx) => {
      const sp = PET_SPECIES[w.speciesId];
      const pname = w.lv >= 15 ? sp.evoName : sp.baseName;
      return `
        <div class="wild-card" onclick="App.startWildBattle(${idx})">
          <span class="badge" style="background:${TYPE_COLORS[sp.type]||'#475569'};color:#fff;">${sp.type}</span>
          <div style="margin:6px 0;"><img src="${getPetSprite(w.speciesId, w.lv, 'front')}" alt="${pname}"/></div>
          <div style="font-weight:800;">Wild ${pname}</div>
          <div style="font-size:0.82rem;color:var(--gold-light);margin-top:2px;">Lv.${w.lv} • Click to Battle</div>
        </div>
      `;
    }).join('');
  }

  // ---------------- BATTLE ENGINE (1 TURN = 1 ACTION) ----------------
  function consumeStaminaOrWarn() {
    regenStamina();
    if (currentUser.stamina < 5) {
      toast('Not enough Stamina (need 5)! Wait 1 hour (+5) or buy a Stamina Drink in Shop.');
      return false;
    }
    currentUser.stamina -= 5;
    saveCurrentUser();
    updateHud();
    return true;
  }

  function initBattle(config) {
    const ap = getActivePet();
    if (!ap) return toast('No active pet!');
    const eStats = computePetStats(config.enemy);
    const enemyMaxHp = config.overrideEnemyMaxHp || eStats.hp;
    const enemyCurHp = config.overrideEnemyCurHp !== undefined ? config.overrideEnemyCurHp : enemyMaxHp;

    battle = {
      mode: config.mode,
      title: config.title,
      mapId: config.mapId || currentMapId,
      leaderId: config.leaderId || null,
      isGodLeader: !!config.isGodLeader,
      qPoolKey: config.qPoolKey,
      playerTeam: currentUser.pets.map((p, idx) => {
        const st = computePetStats(p);
        return {
          idx, pet: p, stats: st, maxHp: st.hp, hp: st.hp,
          shield: p.speciesId === 'aethelgard' ? Math.round(st.hp * 0.20) : 0,
          status: null, atkBuff: 1, defBuff: 1, spdBuff: 1, revived: false, sashUsed: false
        };
      }),
      pIdx: currentUser.activePetIdx,
      enemy: {
        pet: config.enemy,
        stats: eStats,
        maxHp: enemyMaxHp,
        hp: enemyCurHp,
        shield: config.enemy.speciesId === 'aethelgard' ? Math.round(enemyMaxHp * 0.20) : 0,
        status: null, atkBuff: 1, defBuff: 1, spdBuff: 1, starlightMarks: 0
      },
      turn: 1,
      damageDealtToBoss: 0,
      locked: false
    };

    document.getElementById('battle-stage').style.backgroundImage =
      `url('${config.mode === 'boss' ? 'assets/maps/boss_bg.svg' : 'assets/maps/battle_bg.svg'}')`;
    document.getElementById('battle-title').textContent = config.title;
    document.getElementById('btn-catch-pet').classList.toggle('hidden', config.mode !== 'wild' && !config.isGodLeader);
    switchView('battle');
    renderBattleUI('Choose 1 action (Skill, HP Potion, or Net) for this turn!');
  }

  function startWildBattle(wildIdx) {
    if (!consumeStaminaOrWarn()) return;
    const w = wildSpawns[wildIdx];
    const sp = PET_SPECIES[w.speciesId];
    initBattle({
      mode: 'wild',
      title: `🌿 Wild Battle — ${w.lv>=15?sp.evoName:sp.baseName}`,
      mapId: w.mapId,
      qPoolKey: `map${w.mapId}_wild`,
      enemy: { speciesId: w.speciesId, lv: w.lv, natureId: w.natureId, itemId: null }
    });
  }

  function startLeaderBattle(mapId, leaderId) {
    if (!consumeStaminaOrWarn()) return;
    const map = ADVENTURE_MAPS.find(m => m.id === mapId);
    const l = map.leaders.find(x => x.id === leaderId);
    initBattle({
      mode: 'leader',
      title: `👑 ${l.name} — ${l.isGodLeader ? 'GOD LEADER' : 'Map Leader'}`,
      mapId,
      leaderId,
      isGodLeader: !!l.isGodLeader,
      qPoolKey: l.isGodLeader ? 'god_extreme' : `map${mapId}_leader`,
      enemy: { speciesId: l.petId, lv: l.lv, natureId: 'adamant', itemId: l.isGodLeader ? 'item_18' : 'item_01', bstBoost: l.bstBoost }
    });
  }

  function enterWorldBoss() {
    SoundFX.bossAlert();
    const bState = loadBossState();
    if (bState.hp <= 0) return toast('Today\'s World Boss has already been defeated!');
    initBattle({
      mode: 'boss',
      title: `🔥 19:30 WORLD BOSS — ${bState.name}`,
      mapId: 4,
      qPoolKey: 'god_extreme',
      enemy: { speciesId: bState.speciesId, lv: 20, natureId: 'fierce', itemId: 'item_18' },
      overrideEnemyMaxHp: bState.maxHp,
      overrideEnemyCurHp: bState.hp
    });
  }

  function renderBattleUI(logMsg) {
    if (!battle) return;
    const p = battle.playerTeam[battle.pIdx];
    const e = battle.enemy;
    const pSp = PET_SPECIES[p.pet.speciesId];
    const eSp = PET_SPECIES[e.pet.speciesId];

    const pName = p.pet.lv >= 15 ? pSp.evoName : pSp.baseName;
    const eName = e.pet.lv >= 15 ? eSp.evoName : eSp.baseName;

    document.getElementById('b-p-name').textContent = pName;
    document.getElementById('b-p-lv').textContent = `Lv.${p.pet.lv}`;
    document.getElementById('b-p-img').src = getPetSprite(p.pet.speciesId, p.pet.lv, 'back');
    const pPct = Math.max(0, Math.round((p.hp / p.maxHp) * 100));
    const pBar = document.getElementById('b-p-hpbar');
    pBar.style.width = pPct + '%';
    pBar.className = 'hp-bar-fill ' + (pPct < 25 ? 'low' : pPct < 55 ? 'mid' : '');
    document.getElementById('b-p-hptext').textContent = `${p.hp}/${p.maxHp} HP` + (p.shield > 0 ? ` (+${p.shield} 🛡️)` : '');
    document.getElementById('b-p-status').textContent = p.status ? p.status.toUpperCase() : '';

    if (pPct > 0 && pPct <= 25) SoundFX.startLowHp(); else SoundFX.stopLowHp();

    document.getElementById('b-e-name').textContent = eName;
    document.getElementById('b-e-lv').textContent = `Lv.${e.pet.lv}`;
    document.getElementById('b-e-img').src = getPetSprite(e.pet.speciesId, e.pet.lv, 'front');
    const ePct = Math.max(0, Math.round((e.hp / e.maxHp) * 100));
    const eBar = document.getElementById('b-e-hpbar');
    eBar.style.width = ePct + '%';
    eBar.className = 'hp-bar-fill ' + (ePct < 25 ? 'low' : ePct < 55 ? 'mid' : '');
    document.getElementById('b-e-hptext').textContent = `${e.hp}/${e.maxHp} HP` + (e.shield > 0 ? ` (+${e.shield} 🛡️)` : '');
    document.getElementById('b-e-status').textContent = e.status ? e.status.toUpperCase() : '';

    const mult = getTypeMultiplier(pSp.type, eSp.type);
    const hint = document.getElementById('battle-type-hint');
    hint.textContent = mult >= 1.5 ? `×${mult} Super` : mult === 0 ? 'Immune' : mult < 1 ? `×${mult} Weak` : `×1.0`;
    hint.className = 'badge ' + (mult >= 1.5 ? 'rarity-Legendary' : mult < 1 ? 'rarity-Common' : 'rarity-Rare');

    if (logMsg) document.getElementById('battle-log').textContent = logMsg;
    const potBtn = document.getElementById('btn-use-potion');
    const swBtn = document.getElementById('btn-switch-pet');
    const netBtn = document.getElementById('btn-catch-pet');
    potBtn.textContent = `🧪 HP (${currentUser.potions})`;
    netBtn.textContent = `🥅 Net (${currentUser.nets})`;
    potBtn.disabled = battle.locked;
    swBtn.disabled = battle.locked;
    netBtn.disabled = battle.locked;

    document.getElementById('battle-skills').innerHTML = pSp.skills.map((sk, idx) => {
      const unlocked = p.pet.lv >= sk.lv;
      return `
        <button class="skill-btn ${sk.kind==='ulti'?'ulti':''}" ${(!unlocked || battle.locked)?'disabled':''} onclick="App.chooseBattleSkill(${idx})">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>${sk.name}</strong>
            <span class="badge ${unlocked?'rarity-Rare':'rarity-Common'}">${unlocked ? (sk.kind==='ulti'?'ULTI':sk.kind.toUpperCase()) : 'Lv.'+sk.lv}</span>
          </div>
          <div style="font-size:0.72rem;color:var(--muted);margin-top:3px;">${sk.desc}</div>
        </button>
      `;
    }).join('');
  }

  function getQuestionForBattle() {
    const bank = loadQuestions();
    const pool = bank[battle.qPoolKey] && bank[battle.qPoolKey].length ? bank[battle.qPoolKey] : bank.map1_wild;
    return randChoice(pool);
  }

  function chooseBattleSkill(skillIdx) {
    if (!battle || battle.locked) return;
    SoundFX.click();
    battle.locked = true;
    renderBattleUI();
    const p = battle.playerTeam[battle.pIdx];
    const sk = PET_SPECIES[p.pet.speciesId].skills[skillIdx];
    const q = getQuestionForBattle();
    const qType = q.type || (q.opts ? 'mcq' : (q.words ? 'drag_drop' : 'quick_type'));
    let timeLeft = 20;

    let bodyHtml = '';
    if (qType === 'mcq') {
      bodyHtml = `<div class="quiz-opts">
        ${q.opts.map((o, i) => `<button class="quiz-opt" id="bq-opt-${i}">${String.fromCharCode(65+i)}. ${o}</button>`).join('')}
      </div>`;
    } else if (qType === 'gap_fill' || qType === 'quick_type') {
      bodyHtml = `
        ${q.hint ? `<div style="font-size:0.8rem;color:var(--gold-light);margin-bottom:6px;">Hint: ${q.hint}</div>` : ''}
        <input id="bq-text-in" class="form-control" placeholder="Type your answer..." autocomplete="off" />
        <button id="bq-submit-btn" class="btn btn-emerald" style="width:100%;margin-top:10px;">Submit Answer</button>
      `;
    } else if (qType === 'drag_drop') {
      const shuffled = [...q.words].sort(() => Math.random() - 0.5);
      bodyHtml = `
        <div id="bq-dd-answer" style="min-height:42px;padding:8px;border:2px dashed var(--cyan);border-radius:10px;margin-bottom:10px;display:flex;flex-wrap:wrap;gap:6px;"></div>
        <div id="bq-dd-bank" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
          ${shuffled.map((w, i) => `<button class="btn btn-sm btn-outline bq-word-chip" data-w="${w}" id="bq-w-${i}">${w}</button>`).join('')}
        </div>
        <div style="display:flex;gap:8px;">
          <button id="bq-dd-clear" class="btn btn-sm btn-rose" style="flex:1;">Clear</button>
          <button id="bq-submit-btn" class="btn btn-sm btn-emerald" style="flex:2;">Check Answer</button>
        </div>
      `;
    }

    showModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3>⚡ Cast: ${sk.name}</h3>
        <span class="badge rarity-Legendary" id="bq-timer">⏱ 20s</span>
      </div>
      <div class="timer-track"><div class="timer-fill" id="bq-bar" style="width:100%;"></div></div>
      <div style="font-size:0.78rem;color:var(--cyan);margin-bottom:4px;">${q.tag || qType.toUpperCase()} — Answer correctly to unleash skill!</div>
      <div style="font-size:1.05rem;font-weight:700;margin-bottom:10px;">${q.q}</div>
      ${bodyHtml}
    `);

    if (qType === 'mcq') {
      q.opts.forEach((_, i) => {
        document.getElementById(`bq-opt-${i}`).onclick = () => resolveQuizAnswer(i === q.a, i, q.a, sk);
      });
    } else if (qType === 'gap_fill' || qType === 'quick_type') {
      const input = document.getElementById('bq-text-in');
      const submitFn = () => {
        const val = (input.value || '').trim().toLowerCase();
        const ans = String(q.answer || '').trim().toLowerCase();
        resolveQuizAnswer(val === ans, -1, -1, sk);
      };
      document.getElementById('bq-submit-btn').onclick = submitFn;
      input.onkeydown = e => { if (e.key === 'Enter') submitFn(); };
      setTimeout(() => input.focus(), 100);
    } else if (qType === 'drag_drop') {
      let pickedWords = [];
      const ansBox = document.getElementById('bq-dd-answer');
      const renderPicked = () => {
        ansBox.innerHTML = pickedWords.map(w => `<span class="badge rarity-Rare">${w}</span>`).join('');
      };
      document.querySelectorAll('.bq-word-chip').forEach(btn => {
        btn.onclick = () => {
          pickedWords.push(btn.dataset.w);
          btn.disabled = true;
          renderPicked();
        };
      });
      document.getElementById('bq-dd-clear').onclick = () => {
        pickedWords = [];
        document.querySelectorAll('.bq-word-chip').forEach(btn => btn.disabled = false);
        renderPicked();
      };
      document.getElementById('bq-submit-btn').onclick = () => {
        const built = pickedWords.join(' ').trim().toLowerCase();
        const target = String(q.answer || '').trim().toLowerCase();
        resolveQuizAnswer(built === target, -1, -1, sk);
      };
    }

    if (quizTimer) clearInterval(quizTimer);
    quizTimer = setInterval(() => {
      timeLeft--;
      const tEl = document.getElementById('bq-timer');
      const bEl = document.getElementById('bq-bar');
      if (tEl) tEl.textContent = `⏱ ${timeLeft}s`;
      if (bEl) bEl.style.width = `${(timeLeft/20)*100}%`;
      if (timeLeft <= 0) {
        clearInterval(quizTimer); quizTimer = null;
        resolveQuizAnswer(false, -1, q.a !== undefined ? q.a : -1, sk, true);
      }
    }, 1000);
  }

  function resolveQuizAnswer(isCorrect, picked, correctIdx, sk, timedOut = false) {
    if (quizTimer) { clearInterval(quizTimer); quizTimer = null; }
    if (correctIdx >= 0) {
      const cBtn = document.getElementById(`bq-opt-${correctIdx}`);
      if (cBtn) cBtn.classList.add('correct');
    }
    if (!isCorrect && picked >= 0) {
      const wBtn = document.getElementById(`bq-opt-${picked}`);
      if (wBtn) wBtn.classList.add('wrong');
    }
    setTimeout(() => {
      closeModal();
      if (isCorrect) {
        executePlayerSkill(sk);
      } else {
        SoundFX.wrongAnswer();
        renderBattleUI(timedOut ? '⏰ Time is up (20s)! You lost your turn!' : '❌ Wrong answer! Your pet missed the turn!');
        setTimeout(executeEnemyTurn, 850);
      }
    }, 650);
  }

  function calcDamage(attacker, defender, sk) {
    const aSp = PET_SPECIES[attacker.pet.speciesId];
    const dSp = PET_SPECIES[defender.pet.speciesId];
    let atk = attacker.stats.atk * attacker.atkBuff;
    let def = defender.stats.def * defender.defBuff * (1 - (sk.pierce || 0));
    let mult = sk.mult || 1.0;
    if (sk.kind === 'ulti') mult *= (1 + (attacker.stats.ultiBonus || 0));

    let base = atk * mult + (sk.defScale ? attacker.stats.def * sk.defScale : 0);
    let typeMult = getTypeMultiplier(aSp.type, dSp.type);
    if (attacker.pet.itemId === 'item_14' && (aSp.type === 'fire' || aSp.type === 'fire_god')) base *= 1.20;
    if (attacker.pet.itemId === 'item_15' && (aSp.type === 'water' || aSp.type === 'water_god')) base *= 1.20;
    if (attacker.pet.itemId === 'item_16' && (aSp.type === 'grass' || aSp.type === 'wood')) base *= 1.15;
    if (attacker.pet.itemId === 'item_17' && aSp.type === 'electric') base *= 1.20;
    if (attacker.pet.itemId === 'item_18') base *= 1.10;

    const spdDiff = Math.max(0, attacker.stats.spd - defender.stats.spd);
    const critChance = (attacker.stats.critRate || 0.08) + Math.min(0.15, (spdDiff / 10) * 0.015) + (sk.bonusCrit || 0);
    const isCrit = Math.random() < critChance;
    const variance = 0.95 + Math.random() * 0.10;
    let dmg = Math.round(base * (100 / (100 + Math.max(0, def))) * typeMult * variance * (isCrit ? (attacker.stats.critDmg || 1.5) : 1));
    if (typeMult > 0 && dmg < 5) dmg = 5;
    return { dmg, typeMult, isCrit };
  }

  function applyDamage(target, dmg) {
    let rem = dmg;
    if (target.shield > 0) {
      const absorbed = Math.min(target.shield, rem);
      target.shield -= absorbed;
      rem -= absorbed;
    }
    target.hp = Math.max(0, target.hp - rem);
    if (target.hp === 0 && target.pet.itemId === 'item_10' && !target.sashUsed) {
      target.sashUsed = true;
      target.hp = 1;
      toast('🔥 Focus Sash activated! Survived with 1 HP!');
    }
    if (target.hp === 0 && target.pet.itemId === 'item_06' && !target.revived) {
      target.revived = true;
      target.hp = Math.round(target.maxHp * 0.35);
      target.status = null;
      toast('🪶 Phoenix Feather revived your pet with 35% HP!');
    }
  }

  function executePlayerSkill(sk) {
    const p = battle.playerTeam[battle.pIdx];
    const e = battle.enemy;
    const pSp = PET_SPECIES[p.pet.speciesId];
    const pName = p.pet.lv >= 15 ? pSp.evoName : pSp.baseName;
    let msg = '';

    // Trigger BattleFX animation & elemental/action sound directly
    if (window.BattleFX && typeof window.BattleFX.playSkillVisual === 'function') {
      window.BattleFX.playSkillVisual('player', sk.name);
    }

    if (sk.kind === 'buff' || sk.kind === 'heal') {
      SoundFX.heal();
      if (sk.healPct) {
        const h = Math.round(p.maxHp * sk.healPct);
        p.hp = Math.min(p.maxHp, p.hp + h);
        p.status = null;
        msg = `${pName} used ${sk.name}! Restored ${h} HP!`;
      } else {
        p.atkBuff = Math.min(1.5, p.atkBuff + 0.18);
        p.defBuff = Math.min(1.5, p.defBuff + 0.18);
        if (sk.shieldPct) p.shield += Math.round(p.maxHp * sk.shieldPct);
        msg = `${pName} used ${sk.name}! Stats & defenses boosted!`;
      }
    } else {
      const { dmg, typeMult, isCrit } = calcDamage(p, e, sk);
      applyDamage(e, dmg);
      if (typeMult >= 1.5) SoundFX.superEffective(); else SoundFX.skillCast();
      const eImg = document.getElementById('b-e-img');
      if (eImg) {
        eImg.classList.add('hit-shake');
        setTimeout(() => eImg.classList.remove('hit-shake'), 360);
      }

      const lsPct = (sk.lifesteal || 0) + (p.pet.itemId === 'item_08' ? 0.15 : 0);
      if (lsPct > 0 && dmg > 0) {
        const heal = Math.round(dmg * lsPct);
        p.hp = Math.min(p.maxHp, p.hp + heal);
      }
      if (sk.healPct) p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * sk.healPct));
      if (sk.shieldPct) p.shield += Math.round(p.maxHp * sk.shieldPct);
      if (sk.effect && e.pet.speciesId !== 'aethelgard' && Math.random() < 0.45) e.status = sk.effect;

      msg = `${pName} used ${sk.name}! (${dmg} DMG)`;
      if (isCrit) msg += ' CRITICAL!';
      if (typeMult >= 1.5) msg += ' Super Effective!';
      if (typeMult === 0) msg += ' Immune (0 DMG)!';

      if (battle.mode === 'boss') {
        battle.damageDealtToBoss += dmg;
        const bState = loadBossState();
        bState.hp = Math.max(0, bState.hp - dmg);
        e.hp = bState.hp;
        if (bState.hp === 0) {
          bState.lastHitBy = currentUser.name;
          bState.defeatedToday = true;
        }
        saveBossState(bState);
      }
    }

    if (p.pet.itemId === 'item_16' && p.hp > 0) {
      p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.06));
    }

    renderBattleUI(msg);
    if (e.hp <= 0) {
      setTimeout(() => handleBattleVictory(), 750);
    } else {
      setTimeout(() => executeEnemyTurn(), 900);
    }
  }

  function executeEnemyTurn() {
    if (!battle) return;
    const p = battle.playerTeam[battle.pIdx];
    const e = battle.enemy;
    const eSp = PET_SPECIES[e.pet.speciesId];
    const eName = e.pet.lv >= 15 ? eSp.evoName : eSp.baseName;

    if (e.status === 'freeze' || e.status === 'stun') {
      const stName = e.status.toUpperCase();
      e.status = null;
      battle.locked = false;
      battle.turn++;
      renderBattleUI(`The foe ${eName} is ${stName} and skips its turn!`);
      return;
    }

    const avail = eSp.skills.filter(s => e.pet.lv >= s.lv && s.kind !== 'buff' && s.kind !== 'heal');
    const eSk = randChoice(avail.length ? avail : [eSp.skills[0]]);

    // Trigger BattleFX animation & sound for enemy attack
    if (window.BattleFX && typeof window.BattleFX.playSkillVisual === 'function') {
      window.BattleFX.playSkillVisual('enemy', eSk.name);
    }

    const { dmg, typeMult } = calcDamage(e, p, eSk);

    if (Math.random() < (p.stats.dodge || 0.04)) {
      battle.locked = false;
      battle.turn++;
      renderBattleUI(`Your pet gracefully dodged The foe ${eName}'s ${eSk.name}!`);
      return;
    }

    applyDamage(p, dmg);
    SoundFX.hitEnemy();
    const pImg = document.getElementById('b-p-img');
    if (pImg) {
      pImg.classList.add('hit-shake');
      setTimeout(() => pImg.classList.remove('hit-shake'), 360);
    }

    if (p.pet.itemId === 'item_11' && dmg > 0) {
      applyDamage(e, Math.round(dmg * 0.15));
    }

    let msg = `The foe ${eName} used ${eSk.name}! (${dmg} DMG)`;
    if (typeMult >= 1.5) msg += ' Super Effective!';

    if (p.hp <= 0) {
      const alive = battle.playerTeam.filter(x => x.hp > 0);
      if (alive.length > 0) {
        renderBattleUI('Your active pet was fainted! Choose another pet from your team!');
        openSwitchPetModal(true);
        return;
      } else {
        handleBattleDefeat();
        return;
      }
    }

    battle.locked = false;
    battle.turn++;
    renderBattleUI(msg);
  }

  // 1 TURN = 1 ACTION: Using HP Potion consumes the turn & triggers enemy attack!
  function useBattlePotion() {
    if (!battle || battle.locked) return;
    if (currentUser.potions <= 0) return toast('No HP Potions left! Buy more in the Shop.');
    const p = battle.playerTeam[battle.pIdx];
    const pSp = PET_SPECIES[p.pet.speciesId];
    const pName = p.pet.lv >= 15 ? pSp.evoName : pSp.baseName;
    if (p.hp >= p.maxHp) return toast('HP is already full!');
    battle.locked = true;
    currentUser.potions--;
    const heal = Math.round(p.maxHp * 0.45);
    p.hp = Math.min(p.maxHp, p.hp + heal);
    SoundFX.heal();
    saveCurrentUser();
    updateHud();
    renderBattleUI(`${pName} used a Healing Potion (+${heal} HP)!`);
    setTimeout(executeEnemyTurn, 900);
  }

  function openSwitchPetModal(forced = false) {
    if (!battle) return;
    const html = `
      <h3>🔄 Select Battle Pet</h3>
      <p class="subtitle">Choose a healthy companion to enter the arena (EXP goes to the Last Hit pet).</p>
      <div style="display:grid;gap:10px;margin-top:12px;">
        ${battle.playerTeam.map((t, i) => {
          const sp = PET_SPECIES[t.pet.speciesId];
          const disabled = t.hp <= 0 || i === battle.pIdx;
          return `
            <button class="btn btn-outline" style="justify-content:space-between;" ${disabled?'disabled':''} onclick="App.doSwitchPet(${i})">
              <span>${t.pet.lv>=15?sp.evoName:sp.baseName} (Lv.${t.pet.lv})</span>
              <span>${t.hp}/${t.maxHp} HP</span>
            </button>
          `;
        }).join('')}
      </div>
      ${!forced ? `<button class="btn btn-sm btn-rose" style="margin-top:12px;" onclick="App.closeModal()">Cancel</button>` : ''}
    `;
    showModal(html);
  }

  function doSwitchPet(newIdx) {
    battle.pIdx = newIdx;
    battle.locked = false;
    closeModal();
    renderBattleUI(`Switched active pet! Ready for action!`);
  }

  // 1 TURN = 1 ACTION: Throwing Net consumes the turn!
  function attemptCatchPet() {
    if (!battle || battle.locked) return;
    if (currentUser.nets <= 0) return toast('No Catching Nets left! Buy more in Shop.');
    if (currentUser.pets.length >= 5) return toast('Your Pet Team is full (Max 5 Pets)! Release one first.');

    battle.locked = true;
    currentUser.nets--;
    saveCurrentUser();
    updateHud();

    const e = battle.enemy;
    const eSp = PET_SPECIES[e.pet.speciesId];
    const hpRatio = e.hp / e.maxHp;
    let baseRate = eSp.tier === 'Mythic' ? 0.08 : (eSp.tier === 'God' ? 0.14 : 0.72);
    const catchChance = Math.min(0.95, baseRate * (1.25 - hpRatio * 0.85));

    if (Math.random() < catchChance) {
      SoundFX.victory();
      currentUser.pets.push({
        uid: 'pet_' + Date.now(),
        speciesId: e.pet.speciesId,
        lv: e.pet.lv,
        exp: 0,
        natureId: e.pet.natureId || randChoice(NATURES).id,
        itemId: null
      });
      saveCurrentUser();
      battle = null;
      showModal(`
        <div style="text-align:center;">
          <h2>🥅 Gotcha! Pet Caught!</h2>
          <img src="${getPetSprite(e.pet.speciesId, e.pet.lv, 'front')}" style="width:140px;height:140px;object-fit:contain;margin:10px 0;"/>
          <h3>${e.pet.lv>=15?eSp.evoName:eSp.baseName} (Lv.${e.pet.lv}) joined your team!</h3>
          <button class="btn btn-gold" style="margin-top:14px;" onclick="App.finishBattleToAdventure()">Continue Adventure</button>
        </div>
      `);
    } else {
      SoundFX.wrongAnswer();
      renderBattleUI(`Oh no! The foe ${eSp.baseName} broke free!`);
      setTimeout(executeEnemyTurn, 900);
    }
  }

  async function handleBattleVictory() {
    SoundFX.victory();
    const map = ADVENTURE_MAPS.find(m => m.id === battle.mapId) || ADVENTURE_MAPS[0];
    const lastHitPet = currentUser.pets[battle.pIdx];
    const sp = PET_SPECIES[lastHitPet.speciesId];

    let expGain = Math.round(map.baseExp * 0.65);
    let goldGain = Math.round(map.baseGold * 0.65);
    let extraNote = '';

    if (battle.mode === 'leader') {
      expGain = Math.round(map.baseExp * (battle.isGodLeader ? 2.0 : 1.25));
      goldGain = Math.round(map.baseGold * (battle.isGodLeader ? 2.2 : 1.3));
      if (battle.leaderId && !currentUser.defeatedLeaders.includes(battle.leaderId)) {
        currentUser.defeatedLeaders.push(battle.leaderId);
        const beatenAll = map.leaders.every(l => currentUser.defeatedLeaders.includes(l.id));
        if (beatenAll && currentUser.unlockedMap < 4 && currentUser.unlockedMap === map.id) {
          currentUser.unlockedMap++;
          extraNote += ` 🎉 UNLOCKED MAP ${currentUser.unlockedMap}!`;
        }
      }
    } else if (battle.mode === 'boss') {
      expGain = Math.max(120, Math.round(battle.damageDealtToBoss * 0.35));
      goldGain = 300;
      extraNote = ' 🏆 LAST HIT BONUS! Legendary loot drop chance activated!';
    } else if (battle.mode === 'pvp_rta' || battle.mode === 'pvp_async') {
      expGain = 70;
      goldGain = 60;
    }

    const oldLv = lastHitPet.lv;
    lastHitPet.exp += expGain;
    while (lastHitPet.lv < 20 && lastHitPet.exp >= expNeededForLevel(lastHitPet.lv)) {
      lastHitPet.exp -= expNeededForLevel(lastHitPet.lv);
      lastHitPet.lv++;
    }
    const evolvedNow = oldLv < 15 && lastHitPet.lv >= 15;
    currentUser.gold += goldGain;

    let droppedItem = null;
    const dropRate = battle.mode === 'leader' ? 0.70 : (battle.mode === 'boss' ? 0.90 : map.dropChance);
    if (Math.random() < dropRate && currentUser.bag.length < 9) {
      const allowed = HELD_ITEMS.filter(it => map.dropTiers.includes(it.rarity) || battle.mode === 'boss');
      droppedItem = randChoice(allowed.length ? allowed : HELD_ITEMS);
      currentUser.bag.push(droppedItem.id);
      SoundFX.itemDrop();
    }

    await saveCurrentUser();
    updateHud();
    const isBoss = battle.mode === 'boss';
    battle = null;

    showModal(`
      <div style="text-align:center;">
        <h2>🏆 Victory!</h2>
        <p style="color:var(--emerald);font-weight:700;margin:6px 0;">+${expGain} EXP (to ${lastHitPet.lv>=15?sp.evoName:sp.baseName}) • +${goldGain} Gold</p>
        ${lastHitPet.lv > oldLv ? `<div class="badge rarity-Legendary" style="margin:6px 0;">⬆️ LEVEL UP! Lv.${oldLv} → Lv.${lastHitPet.lv}</div>` : ''}
        ${evolvedNow ? `<div style="margin:10px 0;padding:10px;background:rgba(245,158,11,0.18);border-radius:12px;">✨ <strong>EVOLUTION!</strong> Your pet evolved into <strong>${sp.evoName}</strong>!</div>` : ''}
        ${droppedItem ? `<div style="margin:10px 0;"><img src="assets/items/${droppedItem.id}.png" style="width:60px;height:60px;border-radius:10px;"/><div style="font-weight:700;color:var(--cyan);">🎁 Dropped: ${droppedItem.name} (${droppedItem.rarity})</div></div>` : ''}
        ${extraNote ? `<p style="color:var(--gold-light);font-weight:700;margin-top:6px;">${extraNote}</p>` : ''}
        <p style="font-size:0.8rem;color:var(--muted);margin-top:8px;">All pets automatically recovered 100% HP after battle!</p>
        <button class="btn btn-gold" style="margin-top:14px;" onclick="App.${isBoss?'finishBattleToRoom':'finishBattleToAdventure'}()">Continue</button>
      </div>
    `);
  }

  function handleBattleDefeat() {
    SoundFX.stopLowHp();
    SoundFX.wrongAnswer();
    let bossNote = '';
    if (battle && battle.mode === 'boss' && battle.damageDealtToBoss > 0) {
      const dmgExp = Math.round(battle.damageDealtToBoss * 0.25);
      const ap = getActivePet();
      ap.exp += dmgExp;
      saveCurrentUser();
      bossNote = `<p style="color:var(--gold-light);margin-top:6px;">World Boss Damage Reward: +${dmgExp} EXP!</p>`;
    }
    battle = null;
    showModal(`
      <div style="text-align:center;">
        <h2>💫 All Pets Fainted</h2>
        <p class="subtitle">Don't worry — your pets automatically healed to 100% HP back in your Room!</p>
        ${bossNote}
        <button class="btn btn-primary" style="margin-top:12px;" onclick="App.finishBattleToRoom()">🏠 Return to Room</button>
      </div>
    `);
  }

  function fleeBattle() {
    SoundFX.stopLowHp();
    if (battle && window.BattleFX && typeof window.BattleFX.setBattleLog === 'function') {
      const p = battle.playerTeam[battle.pIdx];
      const pSp = PET_SPECIES[p.pet.speciesId];
      const pName = p.pet.lv >= 15 ? pSp.evoName : pSp.baseName;
      window.BattleFX.setBattleLog(`${pName} fled from battle!`);
    }
    battle = null;
    switchView('adventure');
  }
  function finishBattleToAdventure() { closeModal(); switchView('adventure'); }
  function finishBattleToRoom() { closeModal(); switchView('room'); }

  // ---------------- MY PETS (MAX 5) ----------------
  function renderPets() {
    document.getElementById('pets-grid').innerHTML = currentUser.pets.map((p, idx) => {
      const sp = PET_SPECIES[p.speciesId];
      const st = computePetStats(p);
      const nat = NATURES.find(n => n.id === p.natureId);
      const item = HELD_ITEMS.find(i => i.id === p.itemId);
      const isAct = idx === currentUser.activePetIdx;
      const need = expNeededForLevel(p.lv);
      return `
        <div class="pet-card ${isAct?'active-pet':''}">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="badge" style="background:${TYPE_COLORS[sp.type]||'#475569'};color:#fff;">${sp.type}</span>
            <span class="badge rarity-${sp.tier==='Standard'?'Common':sp.tier}">${sp.tier}</span>
          </div>
          <img src="${getPetSprite(p.speciesId, p.lv, 'front')}" alt="${sp.baseName}" style="margin:8px 0;"/>
          <div style="font-weight:800;font-size:1.05rem;">${p.lv>=15?sp.evoName:sp.baseName}</div>
          <div style="font-size:0.8rem;color:var(--gold-light);">Lv.${p.lv} • EXP ${p.exp}/${need}</div>
          <div style="font-size:0.78rem;color:var(--muted);">Nature: ${nat ? nat.name : 'Hardy'}</div>
          <div class="stat-mini">
            <div>❤️ HP: <strong>${st.hp}</strong></div>
            <div>⚔️ ATK: <strong>${st.atk}</strong></div>
            <div>🛡️ DEF: <strong>${st.def}</strong></div>
            <div>⚡ SPD: <strong>${st.spd}</strong></div>
          </div>
          <div style="font-size:0.78rem;padding:6px;background:rgba(15,23,42,0.7);border-radius:8px;margin-bottom:8px;">
            Held Item: <strong>${item ? item.name : 'None'}</strong>
            ${item ? `<button class="btn btn-sm btn-outline" style="padding:2px 6px;margin-left:4px;" onclick="App.unequipPetItem(${idx})">×</button>` : ''}
          </div>
          <div style="display:flex;gap:6px;justify-content:center;">
            <button class="btn btn-sm ${isAct?'btn-gold':'btn-primary'}" onclick="App.setActivePet(${idx})">${isAct?'⭐ Active':'Set Active'}</button>
            ${currentUser.pets.length > 1 ? `<button class="btn btn-sm btn-rose" onclick="App.releasePet(${idx})">Release</button>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  function setActivePet(idx) {
    SoundFX.click();
    currentUser.activePetIdx = idx;
    saveCurrentUser();
    updateHud();
    renderPets();
  }
  function unequipPetItem(idx) {
    if (currentUser.bag.length >= 9) return toast('Bag is full (9/9)! Sell an item first.');
    const itemId = currentUser.pets[idx].itemId;
    if (!itemId) return;
    currentUser.pets[idx].itemId = null;
    currentUser.bag.push(itemId);
    saveCurrentUser();
    updateHud();
    renderPets();
  }
  function releasePet(idx) {
    if (currentUser.pets.length <= 1) return;
    if (!confirm('Release this pet to free a slot?')) return;
    currentUser.pets.splice(idx, 1);
    currentUser.activePetIdx = 0;
    saveCurrentUser();
    updateHud();
    renderPets();
  }

  // ---------------- BAG (9 SLOTS) ----------------
  function renderBag() {
    let html = '';
    for (let i = 0; i < 9; i++) {
      const itemId = currentUser.bag[i];
      if (!itemId) {
        html += `<div class="bag-slot"><span style="color:var(--muted);font-size:0.8rem;">Empty Slot ${i+1}</span></div>`;
      } else {
        const it = HELD_ITEMS.find(x => x.id === itemId);
        const sellVal = Math.round(it.price * 0.5);
        html += `
          <div class="bag-slot filled">
            <span class="badge rarity-${it.rarity}" style="font-size:0.65rem;margin-bottom:4px;">${it.rarity}</span>
            <img src="assets/items/${it.id}.png" alt="${it.name}"/>
            <div style="font-weight:800;font-size:0.82rem;">${it.name}</div>
            <div style="font-size:0.7rem;color:var(--cyan);margin-bottom:6px;">${it.tag}</div>
            <div style="display:flex;gap:4px;">
              <button class="btn btn-sm btn-emerald" style="padding:4px 7px;font-size:0.72rem;" onclick="App.equipFromBag(${i})">Equip</button>
              <button class="btn btn-sm btn-gold" style="padding:4px 7px;font-size:0.72rem;" onclick="App.sellFromBag(${i})">Sell ${sellVal}g</button>
            </div>
          </div>
        `;
      }
    }
    document.getElementById('bag-grid').innerHTML = html;
  }

  function equipFromBag(bagIdx) {
    SoundFX.click();
    const ap = getActivePet();
    if (!ap) return;
    const newItem = currentUser.bag[bagIdx];
    currentUser.bag.splice(bagIdx, 1);
    if (ap.itemId) currentUser.bag.push(ap.itemId);
    ap.itemId = newItem;
    saveCurrentUser();
    updateHud();
    renderBag();
    toast('Equipped to your Active Pet!');
  }

  function sellFromBag(bagIdx) {
    const it = HELD_ITEMS.find(x => x.id === currentUser.bag[bagIdx]);
    const val = Math.round(it.price * 0.5);
    currentUser.bag.splice(bagIdx, 1);
    currentUser.gold += val;
    SoundFX.itemDrop();
    saveCurrentUser();
    updateHud();
    renderBag();
    toast(`Sold ${it.name} for +${val} Gold!`);
  }

  // ---------------- SHOP ----------------
  function renderShop() {
    const consumables = [
      { id: 'potion',  name: 'HP Potion',      icon: '🧪', price: 60,  desc: 'Restores 45% Max HP during battle.' },
      { id: 'stamina', name: 'Stamina Drink',  icon: '⚡', price: 120, desc: 'Instantly restores +15 Stamina.' },
      { id: 'net',     name: 'Catching Net',   icon: '🥅', price: 90,  desc: 'Used to catch wild pets & God pets.' }
    ];
    document.getElementById('shop-consumables').innerHTML = consumables.map(c => `
      <div class="pet-card">
        <div style="font-size:2.4rem;margin-bottom:6px;">${c.icon}</div>
        <div style="font-weight:800;">${c.name}</div>
        <div style="font-size:0.78rem;color:var(--muted);margin:6px 0;">${c.desc}</div>
        <button class="btn btn-gold btn-sm" style="width:100%;" onclick="App.buyConsumable('${c.id}', ${c.price})">Buy — ${c.price} Gold</button>
      </div>
    `).join('');

    const relics = HELD_ITEMS.filter(i => i.rarity === 'Rare' || i.rarity === 'Epic').slice(0, 6);
    document.getElementById('shop-relics').innerHTML = relics.map(it => `
      <div class="pet-card">
        <span class="badge rarity-${it.rarity}">${it.rarity}</span>
        <div style="margin:8px 0;"><img src="assets/items/${it.id}.png" style="width:70px;height:70px;"/></div>
        <div style="font-weight:800;">${it.name}</div>
        <div style="font-size:0.76rem;color:var(--cyan);margin:4px 0;">${it.desc}</div>
        <button class="btn btn-gold btn-sm" style="width:100%;" onclick="App.buyRelic('${it.id}')">Buy — ${it.price} Gold</button>
      </div>
    `).join('');

    document.getElementById('shop-frames').innerHTML = AVATAR_FRAMES.slice(1).map(fr => {
      const owned = (currentUser.ownedFrames || []).includes(fr.id);
      const equipped = currentUser.frameId === fr.id;
      return `
        <div class="pet-card">
          <span class="badge rarity-${fr.rarity}">${fr.rarity}</span>
          <div style="margin:8px 0;"><img src="${fr.img}" style="width:74px;height:74px;"/></div>
          <div style="font-weight:800;">${fr.name}</div>
          <button class="btn btn-sm ${equipped?'btn-emerald':owned?'btn-primary':'btn-gold'}" style="width:100%;margin-top:8px;" onclick="App.buyOrEquipFrame('${fr.id}')">
            ${equipped ? '✅ Equipped' : owned ? 'Equip Frame' : `Buy — ${fr.price} Gold`}
          </button>
        </div>
      `;
    }).join('');
  }

  function buyConsumable(id, price) {
    if (currentUser.gold < price) return toast('Not enough Gold!');
    currentUser.gold -= price;
    if (id === 'potion') currentUser.potions++;
    if (id === 'net') currentUser.nets++;
    if (id === 'stamina') currentUser.stamina = Math.min(MAX_STAMINA, currentUser.stamina + 15);
    SoundFX.itemDrop();
    saveCurrentUser(); updateHud();
    toast('Purchase successful!');
  }

  function buyRelic(itemId) {
    const it = HELD_ITEMS.find(x => x.id === itemId);
    if (currentUser.gold < it.price) return toast('Not enough Gold!');
    if (currentUser.bag.length >= 9) return toast('Bag is full (9/9)! Sell an item first.');
    currentUser.gold -= it.price;
    currentUser.bag.push(itemId);
    SoundFX.itemDrop();
    saveCurrentUser(); updateHud();
    toast(`Bought ${it.name}! Check your Bag.`);
  }

  function buyOrEquipFrame(fid) {
    const fr = AVATAR_FRAMES.find(x => x.id === fid);
    if (!currentUser.ownedFrames) currentUser.ownedFrames = ['frame_00'];
    if (currentUser.ownedFrames.includes(fid)) {
      currentUser.frameId = fid;
      saveCurrentUser(); updateHud(); renderShop();
      toast(`Equipped ${fr.name}!`);
    } else {
      if (currentUser.gold < fr.price) return toast('Not enough Gold!');
      currentUser.gold -= fr.price;
      currentUser.ownedFrames.push(fid);
      currentUser.frameId = fid;
      SoundFX.itemDrop();
      saveCurrentUser(); updateHud(); renderShop();
      toast(`Unlocked & Equipped ${fr.name}!`);
    }
  }

  // ---------------- PVP ARENA ----------------
  function renderPvP() {
    const users = Object.values(loadAllUsers()).filter(u => u.email !== currentUser.email && u.hatched && u.pets && u.pets.length);
    document.getElementById('pvp-opponents').innerHTML = users.map(u => {
      const p = u.pets[0];
      const sp = PET_SPECIES[p.speciesId];
      return `
        <div class="pet-card">
          <div style="font-weight:800;">${u.name} <span class="badge rarity-Common">${u.id}</span></div>
          <img src="${getPetSprite(p.speciesId, p.lv, 'front')}" style="margin:8px 0;"/>
          <div style="font-weight:700;">${p.lv>=15?sp.evoName:sp.baseName} (Lv.${p.lv})</div>
          <div style="font-size:0.78rem;color:var(--muted);margin-bottom:10px;">Type: ${sp.type.toUpperCase()}</div>
          <div style="display:grid;gap:6px;">
            <button class="btn btn-sm btn-primary" onclick="App.startPvPBattle('${u.email}', 'pvp_rta')">⚡ Live RTA Duel</button>
            <button class="btn btn-sm btn-outline" onclick="App.startPvPBattle('${u.email}', 'pvp_async')">🤖 Offline Team Battle</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function startPvPBattle(oppEmail, mode) {
    const opp = loadAllUsers()[oppEmail];
    if (!opp || !opp.pets.length) return;
    if (mode === 'pvp_rta' && isFirebaseOnline && db && auth?.currentUser) {
      pvpChallengeFriend(opp);
      return;
    }
    const p = opp.pets[0];
    initBattle({
      mode,
      title: mode === 'pvp_rta' ? `⚡ Live RTA Duel vs ${opp.name}` : `🤖 Offline Challenge vs ${opp.name}`,
      mapId: currentUser.unlockedMap,
      qPoolKey: `map${currentUser.unlockedMap}_leader`,
      enemy: { ...p }
    });
  }

  // ---------------- FRIENDS & REALTIME TRADE ----------------
  function renderFriends() {
    const users = loadAllUsers();
    const list = (currentUser.friends || []).map(fid => Object.values(users).find(u => u.id === fid)).filter(Boolean);
    if (!list.length) {
      document.getElementById('friends-list').innerHTML = `<p style="color:var(--muted);">No friends yet. Try adding #PH-1002, #PH-1003, or #PH-1004!</p>`;
      return;
    }
    document.getElementById('friends-list').innerHTML = list.map(f => `
      <div class="pet-card">
        <img src="assets/avatars/${f.gender}.png" style="width:68px;height:68px;border-radius:50%;"/>
        <div style="font-weight:800;margin-top:6px;">${f.name}</div>
        <div class="badge rarity-Common" style="margin:4px 0;">${f.id}</div>
        <div style="display:grid;gap:6px;margin-top:8px;">
          <button class="btn btn-sm btn-gold" onclick="App.openTradeModal('${f.email}')">🔁 Trade Item</button>
          <button class="btn btn-sm btn-primary" onclick="App.startPvPBattle('${f.email}', 'pvp_async')">⚔️ Friendly Battle</button>
        </div>
      </div>
    `).join('');
  }

  async function addFriendById() {
    const code = document.getElementById('friend-id-input').value.trim().toUpperCase();
    if (!code) return toast('Please enter a Trainer ID!');

    let usersMap = loadAllUsers();
    let target = Object.values(usersMap).find(u => u.id === code && u.email !== currentUser.email);

    if (!target && isFirebaseOnline && db) {
      toast('Searching classmate...');
      try {
        const snap = await db.collection('users').where('id', '==', code).get();
        snap.forEach(doc => {
          const data = doc.data();
          if (!data.email) data.email = doc.id;
          usersMap[doc.id] = data;
          if (data.email !== currentUser.email) {
            target = data;
          }
        });
        saveAllUsers(usersMap);
      } catch (e) {
        console.warn('Error searching friend on Firebase:', e);
      }
    }

    if (!target) return toast('Trainer ID not found!');
    if (!currentUser.friends) currentUser.friends = [];
    if (currentUser.friends.includes(code)) return toast('Already in your Friends list!');
    currentUser.friends.push(code);
    saveCurrentUser();
    renderFriends();
    toast(`Added ${target.name} (${code}) as a Friend!`);
  }

  function openTradeModal(friendEmail) {
    const users = loadAllUsers();
    const friend = users[friendEmail];
    if (!currentUser.bag.length) return toast('Your Bag is empty — nothing to trade!');
    if (!friend || !friend.bag || !friend.bag.length) return toast(`${friend ? friend.name : 'Classmate'} has no items in their Bag to trade!`);
    showModal(`
      <h3>🔁 Trade Items with ${friend.name}</h3>
      <p class="subtitle">Select 1 item from your Bag to swap for ${friend.name}'s item.</p>
      <div class="form-group">
        <label>Your Item to Offer:</label>
        <select id="trade-my-idx" class="form-control">
          ${currentUser.bag.map((id, i) => `<option value="${i}">${HELD_ITEMS.find(x=>x.id===id).name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>${friend.name}'s Item to Receive:</label>
        <select id="trade-fr-idx" class="form-control">
          ${friend.bag.map((id, i) => `<option value="${i}">${HELD_ITEMS.find(x=>x.id===id).name}</option>`).join('')}
        </select>
      </div>
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <button class="btn btn-outline btn-sm" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-emerald btn-sm" onclick="App.confirmTrade('${friendEmail}')">Confirm Trade</button>
      </div>
    `);
  }

  async function confirmTrade(friendEmail) {
    const users = loadAllUsers();
    const friend = users[friendEmail];
    const myI = parseInt(document.getElementById('trade-my-idx').value, 10);
    const frI = parseInt(document.getElementById('trade-fr-idx').value, 10);
    const myItem = currentUser.bag[myI];
    const frItem = friend.bag[frI];
    currentUser.bag[myI] = frItem;
    friend.bag[frI] = myItem;
    users[currentUser.email] = currentUser;
    users[friendEmail] = friend;
    saveAllUsers(users);
    if (isFirebaseOnline && db) {
      try {
        await db.collection('users').doc(currentUser.email).set(currentUser);
        await db.collection('users').doc(friendEmail).set(friend);
        await db.collection('trades').add({
          fromEmail: currentUser.email, fromName: currentUser.name,
          toEmail: friendEmail, myItem, frItem, status: 'completed', ts: Date.now()
        });
      } catch (e) { console.warn(e); }
    }
    SoundFX.itemDrop();
    closeModal();
    updateHud();
    toast(`Trade complete! Received ${HELD_ITEMS.find(x=>x.id===frItem).name}!`);
  }

  // ---------------- TEACHER DASHBOARD (GMAIL-ONLY AUTH) ----------------
  function openTeacherPinLogin() {
    SoundFX.click();
    if (isTeacherEmail(currentEmail)) {
      teacherPrevScreen = currentUser ? 'app' : 'login';
      showScreen('app-shell');
      switchView('teacher');
      showTeacherTab('approvals');
    } else {
      toast('Only the teacher Gmail account can access the Teacher Dashboard!');
    }
  }

  function verifyTeacherPin() {
    openTeacherPinLogin();
  }

  function exitTeacherDashboard() {
    if (teacherPrevScreen === 'app' && currentUser && currentUser.hatched) switchView('room');
    else showScreen('screen-login');
  }

  async function showTeacherTab(tab) {
    const box = document.getElementById('teacher-tab-content');
    let usersMap = loadAllUsers();
    if (isFirebaseOnline && db) {
      box.innerHTML = `<p style="color:var(--muted);">⏳ Loading student list from Firebase...</p>`;
      try {
        const snap = await db.collection('users').get();
        usersMap = {};
        snap.forEach(doc => {
          const data = doc.data();
          if (!data.email) data.email = doc.id;
          usersMap[doc.id] = data;
        });
        saveAllUsers(usersMap);
      } catch (e) {
        console.warn('Error loading users from Firebase:', e);
      }
    }
    const users = Object.values(usersMap);

    if (tab === 'approvals') {
      const pending = users.filter(u => !u.approved);
      box.innerHTML = pending.length ? `
        <table class="data-table">
          <thead><tr><th>Student Name</th><th>Gmail</th><th>Room</th><th>Requested Frame</th><th>Action</th></tr></thead>
          <tbody>
            ${pending.map(u => `
              <tr>
                <td><strong>${u.name}</strong> (${u.id})</td>
                <td>${u.email}</td>
                <td>${u.gender}</td>
                <td>${(AVATAR_FRAMES.find(f=>f.id===u.frameId)||{}).name}</td>
                <td>
                  <button class="btn btn-sm btn-emerald" onclick="App.teacherApprove('${u.email}', true)">Approve</button>
                  <button class="btn btn-sm btn-rose" onclick="App.teacherApprove('${u.email}', false)">Reject</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : `<p style="color:var(--muted);">✅ No pending student approvals right now.</p>`;
    }

    if (tab === 'students') {
      box.innerHTML = `
        <table class="data-table">
          <thead><tr><th>Trainer ID</th><th>Name & Gmail</th><th>Map</th><th>Pets</th><th>Gold</th><th>Actions</th></tr></thead>
          <tbody>
            ${users.map(u => `
              <tr>
                <td>${u.id}</td>
                <td><strong>${u.name}</strong><br/><span style="font-size:0.76rem;color:var(--muted);">${u.email}</span></td>
                <td>Map ${u.unlockedMap}</td>
                <td>${(u.pets||[]).length}/5</td>
                <td>${u.gold}g</td>
                <td style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button class="btn btn-sm btn-gold" onclick="App.openTeacherGiftModal('${u.email}')">🎁 Gift</button>
                  <button class="btn btn-sm btn-rose" onclick="App.teacherDeleteUser('${u.email}')">🗑️ Delete</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }

    if (tab === 'questions') {
      const bank = loadQuestions();
      box.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:14px;">
          <label class="btn btn-sm btn-gold" style="text-align:center;cursor:pointer;">📤 Up Map 1 (G6)<input type="file" accept=".json" hidden onchange="App.teacherUploadMapQuestions(1, this)"/></label>
          <label class="btn btn-sm btn-gold" style="text-align:center;cursor:pointer;">📤 Up Map 2 (G7)<input type="file" accept=".json" hidden onchange="App.teacherUploadMapQuestions(2, this)"/></label>
          <label class="btn btn-sm btn-gold" style="text-align:center;cursor:pointer;">📤 Up Map 3 (G8)<input type="file" accept=".json" hidden onchange="App.teacherUploadMapQuestions(3, this)"/></label>
          <label class="btn btn-sm btn-gold" style="text-align:center;cursor:pointer;">📤 Up Map 4 (G9)<input type="file" accept=".json" hidden onchange="App.teacherUploadMapQuestions(4, this)"/></label>
        </div>
        <div class="form-group">
          <label>Target Category</label>
          <select id="tq-cat" class="form-control">
            <option value="map1_wild">Map 1 Wild (Grade 6)</option>
            <option value="map1_leader">Map 1 Leader (Grade 6 Hard)</option>
            <option value="map2_wild">Map 2 Wild (Grade 7)</option>
            <option value="map2_leader">Map 2 Leader (Grade 7 Hard)</option>
            <option value="map3_wild">Map 3 Wild (Grade 8)</option>
            <option value="map3_leader">Map 3 Leader (Grade 8 Hard)</option>
            <option value="map4_wild">Map 4 Wild (Grade 9)</option>
            <option value="map4_leader">Map 4 Leader (Grade 9 Hard)</option>
            <option value="god_extreme">God Leaders & 19:30 World Boss</option>
            <option value="reroll_easy">Egg Re-roll Easy Quiz</option>
          </select>
        </div>
        <div class="form-group"><label>English Question</label><input id="tq-text" class="form-control" placeholder="e.g. She _____ to school every day."/></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
          <input id="tq-a" class="form-control" placeholder="Option A"/>
          <input id="tq-b" class="form-control" placeholder="Option B"/>
          <input id="tq-c" class="form-control" placeholder="Option C"/>
          <input id="tq-d" class="form-control" placeholder="Option D"/>
        </div>
        <div class="form-group">
          <label>Correct Option</label>
          <select id="tq-ans" class="form-control"><option value="0">A</option><option value="1">B</option><option value="2">C</option><option value="3">D</option></select>
        </div>
        <button class="btn btn-emerald" onclick="App.teacherAddQuestion()">➕ Add Question to Live Bank</button>
        <p style="font-size:0.82rem;color:var(--muted);margin-top:10px;">Total questions currently in bank: <strong>${Object.values(bank).reduce((s,a)=>s+a.length,0)}</strong></p>
      `;
    }

    if (tab === 'boss') {
      const b = loadBossState();
      box.innerHTML = `
        <div class="form-group"><label>World Boss Name</label><input id="tb-name" class="form-control" value="${b.name}"/></div>
        <div class="form-group"><label>Boss Max HP</label><input id="tb-hp" type="number" class="form-control" value="${b.maxHp}"/></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-gold" onclick="App.teacherTriggerBoss(true)">🔥 Force Spawn World Boss Now</button>
          <button class="btn btn-outline" onclick="App.teacherTriggerBoss(false)">⏸️ Reset to 19:30 Schedule</button>
        </div>
        <p style="font-size:0.84rem;color:var(--muted);margin-top:10px;">Current Boss HP: <strong>${b.hp} / ${b.maxHp}</strong> • Last Hit Winner: <strong>${b.lastHitBy || 'None yet'}</strong></p>
      `;
    }

    if (tab === 'visuals') {
      const v = loadVisuals();
      box.innerHTML = `
        <p class="subtitle">Paste any direct image URL to override Room or Map backgrounds.</p>
        <div class="form-group"><label>Male Room URL</label><input id="tv-mr" class="form-control" value="${v.maleRoom||''}"/></div>
        <div class="form-group"><label>Female Room URL</label><input id="tv-fr" class="form-control" value="${v.femaleRoom||''}"/></div>
        <div class="form-group"><label>Map 1 Background URL</label><input id="tv-m1" class="form-control" value="${v.map1||''}"/></div>
        <div class="form-group"><label>Map 2 Background URL</label><input id="tv-m2" class="form-control" value="${v.map2||''}"/></div>
        <div class="form-group"><label>Map 3 Background URL</label><input id="tv-m3" class="form-control" value="${v.map3||''}"/></div>
        <div class="form-group"><label>Map 4 Background URL</label><input id="tv-m4" class="form-control" value="${v.map4||''}"/></div>
        <button class="btn btn-emerald" onclick="App.teacherSaveVisuals()">💾 Save Custom Backgrounds</button>
      `;
    }
  }

  function openTeacherGiftModal(email) {
    const u = loadAllUsers()[email];
    if (!u) return;
    showModal(`
      <h3>🎁 Gift to ${u.name} (${u.id})</h3>
      <div class="form-group">
        <label>Gift Type</label>
        <select id="gift-type" class="form-control" onchange="App.toggleGiftFields()">
          <option value="gold">💰 Gold</option>
          <option value="pet">🐾 Pet (Custom Level)</option>
          <option value="item">🎒 Held Item</option>
        </select>
      </div>
      <div id="gift-gold-box" class="form-group">
        <label>Gold Amount</label>
        <input id="gift-gold-val" type="number" class="form-control" value="200" min="1"/>
      </div>
      <div id="gift-pet-box" class="hidden">
        <div class="form-group">
          <label>Select Species</label>
          <select id="gift-pet-id" class="form-control">
            ${Object.values(PET_SPECIES).map(s => `<option value="${s.id}">${s.baseName} (${s.type} • ${s.tier})</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Pet Level (1–20)</label>
          <input id="gift-pet-lv" type="number" class="form-control" value="5" min="1" max="20"/>
        </div>
      </div>
      <div id="gift-item-box" class="form-group hidden">
        <label>Select Item</label>
        <select id="gift-item-id" class="form-control">
          ${HELD_ITEMS.map(it => `<option value="${it.id}">${it.name} (${it.rarity})</option>`).join('')}
        </select>
      </div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;">
        <button class="btn btn-outline btn-sm" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-emerald btn-sm" onclick="App.teacherSendGift('${email}')">Send Gift</button>
      </div>
    `);
  }

  function toggleGiftFields() {
    const t = document.getElementById('gift-type').value;
    document.getElementById('gift-gold-box').classList.toggle('hidden', t !== 'gold');
    document.getElementById('gift-pet-box').classList.toggle('hidden', t !== 'pet');
    document.getElementById('gift-item-box').classList.toggle('hidden', t !== 'item');
  }

  async function teacherSendGift(email) {
    const users = loadAllUsers();
    const u = users[email];
    if (!u) return;
    const t = document.getElementById('gift-type').value;

    if (t === 'gold') {
      const amt = Math.max(1, parseInt(document.getElementById('gift-gold-val').value, 10) || 0);
      u.gold = (u.gold || 0) + amt;
      toast(`Gifted +${amt} Gold to ${u.name}!`);
    } else if (t === 'pet') {
      if (!u.pets) u.pets = [];
      if (u.pets.length >= 5) return toast('Student already has 5 Pets!');
      const sid = document.getElementById('gift-pet-id').value;
      const lv = Math.min(20, Math.max(1, parseInt(document.getElementById('gift-pet-lv').value, 10) || 1));
      u.pets.push({ uid: 'gift_' + Date.now(), speciesId: sid, lv, exp: 0, natureId: randChoice(NATURES).id, itemId: null });
      toast(`Gifted ${PET_SPECIES[sid].baseName} (Lv.${lv}) to ${u.name}!`);
    } else if (t === 'item') {
      if (!u.bag) u.bag = [];
      if (u.bag.length >= 9) return toast('Student bag is full (9/9)!');
      const iid = document.getElementById('gift-item-id').value;
      u.bag.push(iid);
      toast(`Gifted ${HELD_ITEMS.find(x=>x.id===iid).name} to ${u.name}!`);
    }

    users[email] = u;
    saveAllUsers(users);
    if (isFirebaseOnline && db) {
      try { await db.collection('users').doc(email).set(u); } catch (e) { console.warn(e); }
    }
    closeModal();
    showTeacherTab('students');
  }

  function teacherUploadMapQuestions(mapNum, input) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const list = Array.isArray(parsed) ? parsed : (parsed.questions || []);
        if (!list.length) return toast('Invalid JSON file!');
        const bank = loadQuestions();
        const key = `map${mapNum}_wild`;
        bank[key] = (bank[key] || []).concat(list);
        saveQuestions(bank);
        toast(`Added ${list.length} questions to Map ${mapNum}!`);
        showTeacherTab('questions');
      } catch (e) {
        toast('Error reading JSON file: ' + e.message);
      }
    };
    reader.readAsText(file);
  }

  async function teacherApprove(email, accept) {
    const users = loadAllUsers();
    if (!users[email]) return;
    if (accept) {
      users[email].approved = true;
      if (isFirebaseOnline && db) {
        try { await db.collection('users').doc(email).update({ approved: true }); } catch (e) { console.warn(e); }
      }
    } else {
      delete users[email];
      if (isFirebaseOnline && db) {
        try { await db.collection('users').doc(email).delete(); } catch (e) { console.warn(e); }
      }
    }
    saveAllUsers(users);
    toast(accept ? 'Student Approved!' : 'Registration Rejected & Removed.');
    showTeacherTab('approvals');
  }

  async function teacherDeleteUser(email) {
    if (!confirm(`Permanently delete account ${email}?`)) return;
    const users = loadAllUsers();
    delete users[email];
    saveAllUsers(users);
    if (isFirebaseOnline && db) {
      try { await db.collection('users').doc(email).delete(); } catch (e) { console.warn(e); }
    }
    if (currentUser && currentUser.email === email) currentUser = null;
    toast('Student account deleted.');
    showTeacherTab('students');
  }

  function teacherAddQuestion() {
    const cat = document.getElementById('tq-cat').value;
    const q = document.getElementById('tq-text').value.trim();
    const opts = [
      document.getElementById('tq-a').value.trim(),
      document.getElementById('tq-b').value.trim(),
      document.getElementById('tq-c').value.trim(),
      document.getElementById('tq-d').value.trim()
    ];
    const a = parseInt(document.getElementById('tq-ans').value, 10);
    if (!q || opts.some(x => !x)) return toast('Please fill in the question and all 4 options!');
    const bank = loadQuestions();
    if (!bank[cat]) bank[cat] = [];
    bank[cat].push({ type: 'mcq', q, opts, a, tag: 'Teacher Added' });
    saveQuestions(bank);
    toast('Question added to live bank!');
    showTeacherTab('questions');
  }

  function teacherTriggerBoss(force) {
    const maxHp = Math.max(1000, parseInt(document.getElementById('tb-hp').value, 10) || 15000);
    const b = {
      activeForce: force,
      name: document.getElementById('tb-name').value.trim() || 'Abyssal Eclipse Aethelgard',
      speciesId: 'aethelgard',
      maxHp,
      hp: maxHp,
      lastHitBy: null,
      defeatedToday: false
    };
    saveBossState(b);
    updateHud();
    toast(force ? '🔥 World Boss is LIVE NOW! Banner activated!' : 'World Boss reset to 19:30 daily schedule.');
    showTeacherTab('boss');
  }

  function teacherSaveVisuals() {
    saveVisuals({
      maleRoom: document.getElementById('tv-mr').value.trim(),
      femaleRoom: document.getElementById('tv-fr').value.trim(),
      map1: document.getElementById('tv-m1').value.trim(),
      map2: document.getElementById('tv-m2').value.trim(),
      map3: document.getElementById('tv-m3').value.trim(),
      map4: document.getElementById('tv-m4').value.trim()
    });
    updateHud();
    toast('Custom backgrounds saved!');
  }

  // ================== REAL-TIME PVP ARENA (FIRESTORE) ==================
  let pvpRoomUnsub = null;
  let pvpInviteUnsub = null;
  let pvpState = { roomId: null, myRole: null, locked: false, resolving: false };

  function pvpInjectStyles() {
    if (document.getElementById('pvp-auto-style')) return;
    const style = document.createElement('style');
    style.id = 'pvp-auto-style';
    style.textContent = `
      .pvp-modal-bg { position:fixed; inset:0; background:rgba(15,23,42,.78); display:flex; align-items:center; justify-content:center; z-index:9999; padding:14px; backdrop-filter:blur(3px); }
      .pvp-card { width:min(420px,100%); background:#1e293b; color:#f8fafc; border:2px solid #38bdf8; border-radius:18px; padding:18px; box-shadow:0 20px 50px rgba(0,0,0,.45); font-family:inherit; }
      .pvp-arena-bar { display:flex; justify-content:space-between; align-items:center; font-size:12px; color:#cbd5e1; margin-bottom:10px; }
      .pvp-vs-row { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:12px; }
      .pvp-pet-box { background:#0f172a; border:1px solid #334155; border-radius:12px; padding:10px; }
      .pvp-hp-track { width:100%; height:10px; background:#334155; border-radius:999px; overflow:hidden; margin-top:6px; }
      .pvp-hp-fill { height:100%; background:linear-gradient(90deg,#22c55e,#4ade80); transition:width .25s ease; }
      .pvp-hp-fill.low { background:linear-gradient(90deg,#ef4444,#f97316); }
      .pvp-actions { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px; }
      .pvp-btn { border:none; border-radius:10px; padding:10px 12px; font-weight:700; cursor:pointer; color:#fff; background:#0284c7; }
      .pvp-btn:disabled { opacity:.45; cursor:not-allowed; }
      .pvp-btn.green { background:#16a34a; }
      .pvp-btn.red { background:#dc2626; }
      .pvp-btn.gray { background:#475569; }
      .pvp-log { margin-top:10px; padding:8px 10px; border-radius:10px; background:#0f172a; color:#fde047; font-size:13px; min-height:36px; }
    `;
    document.head.appendChild(style);
  }

  function pvpGetActivePetSnapshot() {
    const p = (currentUser?.pets && currentUser.pets[0]) || { speciesId: 'fire', lv: 1 };
    const lv = Number(p.lv || 1);
    const maxHp = 80 + lv * 12;
    const spName = (p.speciesId || 'Pet').toString();
    const niceName = spName.charAt(0).toUpperCase() + spName.slice(1);
    return {
      speciesId: p.speciesId || 'normal',
      name: niceName,
      lv,
      hp: maxHp,
      maxHp,
      atk: 20 + lv * 4,
      def: 12 + lv * 2,
      spd: 15 + lv * 2
    };
  }

  function pvpInitListener() {
    pvpInjectStyles();
    if (!isFirebaseOnline || !db || !currentUser || !auth?.currentUser) return;
    if (pvpInviteUnsub) { try { pvpInviteUnsub(); } catch (e) {} }
    pvpInviteUnsub = db.collection('pvp_rooms')
      .where('guest.email', '==', currentUser.email)
      .where('status', '==', 'waiting')
      .onSnapshot(snap => {
        snap.docChanges().forEach(change => {
          if (change.type === 'added') {
            pvpShowInvitePopup(change.doc.data());
          }
        });
      }, () => {});
  }

  async function pvpChallengeFriend(friend) {
    pvpInjectStyles();
    if (!isFirebaseOnline || !db || !auth?.currentUser || !currentUser) {
      toast('Firebase login required for real-time PvP!');
      return;
    }
    const targetEmail = friend?.email || '';
    const targetName = friend?.name || friend?.id || 'Friend';
    if (!targetEmail) { toast('Friend email not found!'); return; }

    const roomRef = db.collection('pvp_rooms').doc();
    const roomData = {
      roomId: roomRef.id,
      status: 'waiting',
      host: {
        uid: auth.currentUser.uid,
        email: currentUser.email,
        id: currentUser.id || '#PH-0000',
        name: currentUser.name || 'Trainer',
        pet: pvpGetActivePetSnapshot(),
        action: null
      },
      guest: {
        uid: friend.uid || '',
        email: targetEmail,
        id: friend.id || '',
        name: targetName,
        pet: null,
        action: null
      },
      turn: 1,
      lastLog: `Waiting for ${targetName} to accept...`,
      winnerUid: null,
      updatedAt: Date.now()
    };
    await roomRef.set(roomData);
    pvpJoinRoom(roomRef.id, 'host');
  }

  function pvpShowInvitePopup(room) {
    if (document.getElementById('pvp-invite-modal')) return;
    const wrap = document.createElement('div');
    wrap.id = 'pvp-invite-modal';
    wrap.className = 'pvp-modal-bg';
    wrap.innerHTML = `
      <div class="pvp-card" style="text-align:center">
        <div style="font-size:18px;font-weight:800;margin-bottom:6px">⚔️ PvP Arena Challenge!</div>
        <div style="color:#cbd5e1;font-size:14px;margin-bottom:14px">
          <strong>${room.host.name}</strong> (${room.host.id}) invited you to battle!<br>
          Pet: <strong>${room.host.pet.name}</strong> (Lv.${room.host.pet.lv})
        </div>
        <div style="display:flex;gap:10px;justify-content:center">
          <button class="pvp-btn green" id="pvp-accept-btn">Accept</button>
          <button class="pvp-btn red" id="pvp-decline-btn">Decline</button>
        </div>
      </div>`;
    document.body.appendChild(wrap);

    wrap.querySelector('#pvp-accept-btn').onclick = async () => {
      wrap.remove();
      await db.collection('pvp_rooms').doc(room.roomId).update({
        status: 'active',
        'guest.uid': auth.currentUser.uid,
        'guest.pet': pvpGetActivePetSnapshot(),
        lastLog: 'Battle started! Choose your action!',
        updatedAt: Date.now()
      });
      pvpJoinRoom(room.roomId, 'guest');
    };
    wrap.querySelector('#pvp-decline-btn').onclick = async () => {
      wrap.remove();
      await db.collection('pvp_rooms').doc(room.roomId).update({
        status: 'cancelled',
        lastLog: 'Challenge declined.',
        updatedAt: Date.now()
      });
    };
  }

  function pvpJoinRoom(roomId, myRole) {
    if (pvpRoomUnsub) { try { pvpRoomUnsub(); } catch (e) {} }
    pvpState = { roomId, myRole, locked: false, resolving: false };

    let modal = document.getElementById('pvp-arena-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'pvp-arena-modal';
      modal.className = 'pvp-modal-bg';
      modal.innerHTML = `<div class="pvp-card" id="pvp-arena-content">Entering Arena...</div>`;
      document.body.appendChild(modal);
    }

    pvpRoomUnsub = db.collection('pvp_rooms').doc(roomId).onSnapshot(async doc => {
      if (!doc.exists) return pvpCloseArena();
      const room = doc.data();
      pvpRenderArena(room, myRole);

      if (myRole === 'host' && room.status === 'active' && room.host.action && room.guest.action && !pvpState.resolving) {
        pvpState.resolving = true;
        try { await pvpResolveTurn(roomId, room); } finally { pvpState.resolving = false; }
      }
    });
  }

  function pvpRenderArena(room, myRole) {
    const box = document.getElementById('pvp-arena-content');
    if (!box) return;
    const oppRole = myRole === 'host' ? 'guest' : 'host';
    const meSide = room[myRole];
    const oppSide = room[oppRole];
    pvpState.locked = Boolean(meSide.action);
    const hpPct = p => p ? Math.max(0, Math.min(100, Math.round((p.hp / p.maxHp) * 100))) : 0;

    if (room.status === 'cancelled') {
      box.innerHTML = `<div style="text-align:center"><div style="font-size:17px;font-weight:800;margin-bottom:8px">Match Cancelled</div><div style="color:#cbd5e1;margin-bottom:14px">${room.lastLog || ''}</div><button class="pvp-btn gray" id="pvp-close-btn">Close</button></div>`;
      box.querySelector('#pvp-close-btn').onclick = pvpCloseArena;
      return;
    }
    if (room.status === 'waiting') {
      box.innerHTML = `<div style="text-align:center"><div style="font-size:17px;font-weight:800;margin-bottom:8px">Waiting for ${oppSide.name}...</div><button class="pvp-btn red" id="pvp-cancel-btn">Cancel</button></div>`;
      box.querySelector('#pvp-cancel-btn').onclick = () => pvpLeaveRoom(room);
      return;
    }
    if (room.status === 'finished') {
      const won = room.winnerUid === meSide.uid;
      box.innerHTML = `<div style="text-align:center"><div style="font-size:22px;font-weight:900;color:${won ? '#4ade80' : '#f87171'};margin-bottom:6px">${won ? 'VICTORY!' : 'DEFEAT'}</div><div style="color:#cbd5e1;font-size:13px;margin-bottom:14px">${room.lastLog || ''}</div><button class="pvp-btn green" id="pvp-close-btn">Back</button></div>`;
      box.querySelector('#pvp-close-btn').onclick = pvpCloseArena;
      return;
    }

    const myPet = meSide.pet, oppPet = oppSide.pet;
    const myPct = hpPct(myPet), oppPct = hpPct(oppPet);
    box.innerHTML = `
      <div class="pvp-arena-bar"><span>Turn ${room.turn}</span><button class="pvp-btn gray" id="pvp-leave-btn" style="padding:4px 8px;font-size:11px">Leave</button></div>
      <div class="pvp-vs-row">
        <div class="pvp-pet-box">
          <div style="font-size:12px;color:#38bdf8;font-weight:700">YOU • ${meSide.name}</div>
          <div style="font-weight:800;margin-top:2px">${myPet.name} <span style="font-size:11px;color:#94a3b8">Lv.${myPet.lv}</span></div>
          <div style="font-size:11px;color:#cbd5e1">${myPet.hp}/${myPet.maxHp} HP</div>
          <div class="pvp-hp-track"><div class="pvp-hp-fill ${myPct < 30 ? 'low' : ''}" style="width:${myPct}%"></div></div>
        </div>
        <div class="pvp-pet-box">
          <div style="font-size:12px;color:#fb7185;font-weight:700">${oppSide.name}</div>
          <div style="font-weight:800;margin-top:2px">${oppPet.name} <span style="font-size:11px;color:#94a3b8">Lv.${oppPet.lv}</span></div>
          <div style="font-size:11px;color:#cbd5e1">${oppPet.hp}/${oppPet.maxHp} HP</div>
          <div class="pvp-hp-track"><div class="pvp-hp-fill ${oppPct < 30 ? 'low' : ''}" style="width:${oppPct}%"></div></div>
        </div>
      </div>
      <div class="pvp-log">${pvpState.locked ? '⏳ Waiting for opponent...' : (room.lastLog || 'Choose 1 action!')}</div>
      <div class="pvp-actions" id="pvp-actions-grid">
        <button class="pvp-btn" data-type="attack" ${pvpState.locked ? 'disabled' : ''}>⚡ Attack</button>
        <button class="pvp-btn green" data-type="potion" ${pvpState.locked ? 'disabled' : ''}>🧪 Heal +35 HP</button>
      </div>`;
    box.querySelector('#pvp-leave-btn').onclick = () => pvpLeaveRoom(room);
    box.querySelectorAll('#pvp-actions-grid button').forEach(btn => {
      btn.onclick = () => {
        if (pvpState.locked) return;
        pvpState.locked = true;
        db.collection('pvp_rooms').doc(room.roomId).update({
          [`${myRole}.action`]: { type: btn.dataset.type },
          updatedAt: Date.now()
        });
      };
    });
  }

  async function pvpResolveTurn(roomId, room) {
    const hPet = { ...room.host.pet }, gPet = { ...room.guest.pet };
    const order = hPet.spd >= gPet.spd ? ['host', 'guest'] : ['guest', 'host'];
    const logs = [];
    for (const side of order) {
      const atk = side === 'host' ? hPet : gPet;
      const def = side === 'host' ? gPet : hPet;
      const act = side === 'host' ? room.host.action : room.guest.action;
      if (atk.hp <= 0) continue;
      if (act.type === 'attack') {
        const dmg = Math.max(8, Math.round(atk.atk * 1.1 - def.def * 0.4 + Math.random() * 10));
        def.hp = Math.max(0, def.hp - dmg);
        logs.push(`${atk.name} dealt ${dmg} DMG`);
      } else {
        const heal = Math.min(atk.maxHp - atk.hp, 35);
        atk.hp += heal;
        logs.push(`${atk.name} restored +${heal} HP`);
      }
    }
    let status = 'active', winnerUid = null;
    if (hPet.hp <= 0) { status = 'finished'; winnerUid = room.guest.uid; }
    else if (gPet.hp <= 0) { status = 'finished'; winnerUid = room.host.uid; }
    await db.collection('pvp_rooms').doc(roomId).update({
      'host.pet': hPet, 'guest.pet': gPet,
      'host.action': null, 'guest.action': null,
      turn: room.turn + 1, status, winnerUid,
      lastLog: logs.join(' • '), updatedAt: Date.now()
    });
  }

  async function pvpLeaveRoom(room) {
    try { await db.collection('pvp_rooms').doc(room.roomId).update({ status: 'cancelled', lastLog: 'A player left the match.', updatedAt: Date.now() }); } catch (e) {}
    pvpCloseArena();
  }

  function pvpCloseArena() {
    if (pvpRoomUnsub) { try { pvpRoomUnsub(); } catch (e) {} pvpRoomUnsub = null; }
    pvpState = { roomId: null, myRole: null, locked: false, resolving: false };
    document.getElementById('pvp-arena-modal')?.remove();
  }

  window.addEventListener('DOMContentLoaded', init);

  return {
    loginWithGoogle, loginDemoStudent, selectGender, selectRegFrame, submitRegistration,
    checkApprovalStatus, logout, spinEggWheel, startRerollQuiz, startHatchTest, enterHomeAfterHatch,
    switchView, toggleMute, selectMap, refreshWildPets, startWildBattle, startLeaderBattle,
    enterWorldBoss, chooseBattleSkill, useBattlePotion, openSwitchPetModal, doSwitchPet,
    attemptCatchPet, fleeBattle, finishBattleToAdventure, finishBattleToRoom, closeModal,
    setActivePet, unequipPetItem, releasePet, equipFromBag, sellFromBag,
    buyConsumable, buyRelic, buyOrEquipFrame, startPvPBattle, addFriendById, openTradeModal, confirmTrade,
    openTeacherPinLogin, verifyTeacherPin, exitTeacherDashboard, showTeacherTab,
    openTeacherGiftModal, toggleGiftFields, teacherSendGift, teacherUploadMapQuestions,
    teacherApprove, teacherDeleteUser, teacherAddQuestion, teacherTriggerBoss, teacherSaveVisuals,
    pvpInitListener, pvpChallengeFriend
  };
})();
