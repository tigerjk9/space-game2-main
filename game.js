// 게임 캔버스 설정
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = 800;
canvas.height = 700;

// 게임 상태
let gameActive = false; // 시작 화면에서 시작
let gameStarted = false;
let score = 0;
let health = 100;
let keys = {};
let boosterActive = false;
let boosterGauge = 100; // 부스터 게이지 (0-100)
let maxBoosterGauge = 100;
let boosterDrainRate = 1.5; // 초당 소모율
let boosterRechargeRate = 100 / 20; // 20초에 100% 충전 (더 빠른 충전)
let weaponLevel = 1; // 무기 레벨 (1-5+)
let difficulty = 'normal'; // 난이도: easy, normal, hard
let enemySpawnRate = 0.02; // 적 생성 확률
let satellites = []; // 위성 배열
let enemySpeedMultiplier = 1.0; // 적 속도 배율
let gameStartTime = 0; // 게임 시작 시간

// 플레이어 피격 피드백 시스템
let playerInvulnerable = false; // 무적 상태
let invulnerabilityDuration = 1000; // 1초
let invulnerabilityStartTime = 0;
let screenShake = 0; // 화면 흔들림 강도
let damageFlash = 0; // 피격 플래시 효과

// 보스 시스템
let currentBoss = null;
let bossActive = false;
// 각 스테이지 내에서 보스 출현까지 필요한 점수 (스테이지 시작 후 이만큼 점수를 얻으면 보스 등장)
let bossSpawnScorePerStage = 300;
let defeatedBosses = []; // 이미 처치한 보스 스테이지 저장
let normalEnemiesDisabled = false; // 보스전 중 일반 적 비활성화

// 폭탄 시스템
let bombs = 3; // 스테이지당 3개
let bombCooldown = false;
let bombCooldownTime = 1000; // 1초 쿨다운

// 스테이지 시스템
let currentStage = 1;
let maxStage = 3;
let stageStartScore = 0; // 현재 스테이지 시작 시 점수
let stageStartTime = 0; // 스테이지 시작 시간
let stageTransitioning = false;

// 적 생성 시간 기반 시스템
let lastEnemySpawn = 0;
let enemySpawnInterval = 800; // 기본 800ms마다 적 생성

// 일시정지 시스템
let gamePaused = false;
let pauseCountdown = 3; // 일시정지 후 재시작 카운트다운

// 코인 및 상점 시스템
let coins = 0; // 게임 시작 시 항상 0
let lastCoinScore = 0; // 마지막으로 코인을 받은 점수
let currentShip = 'red'; // 기본 우주선 (게임 시작 시 항상 red)
let ownedShips = ['red']; // 보유 우주선 (게임 시작 시 항상 red만)

// 스토리텔링 시스템 변수
let typingIntervals = [];
let currentStoryTimeout = null;

// 개발자 모드 변수 (window 객체에 할당하여 안전하게 사용)
window.godMode = false;
window.invincibleMode = false;
let invincibleTimeout = null;

// 오디오 컨텍스트 및 사운드 시스템
let audioContext;
let masterGain;

// HTML5 Audio 객체들 (실제 오디오 파일용)
let audioFiles = {
    bgm: {
        menu: null,
        gameplay: null,
        boss: null
    },
    sfx: {
        shoot: null,
        explosion: null,
        powerup: null,
        hit: null,
        victory: null,
        bomb: null
    }
};

let currentBGM = null; // 현재 재생 중인 배경음악

// 오디오 초기화
function initAudio() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        masterGain = audioContext.createGain();
        masterGain.gain.value = 0.3;
        masterGain.connect(audioContext.destination);
    }
    
    // HTML5 Audio 파일 로드 (효과음만)
    try {
        // 효과음
        audioFiles.sfx.shoot = new Audio('assets/audio/sfx/shoot.mp3');
        audioFiles.sfx.explosion = new Audio('assets/audio/sfx/explosion.mp3');
        audioFiles.sfx.powerup = new Audio('assets/audio/sfx/powerup.mp3');
        audioFiles.sfx.hit = new Audio('assets/audio/sfx/hit.mp3');
        audioFiles.sfx.victory = new Audio('assets/audio/sfx/victory.mp3');
        audioFiles.sfx.bomb = new Audio('assets/audio/sfx/bomb.mp3');
        
        // 효과음 설정
        Object.values(audioFiles.sfx).forEach(audio => {
            if (audio) {
                audio.volume = 0.5;
            }
        });
        
        console.log('✅ 효과음 파일 로드 시도');
    } catch (e) {
        console.log('⚠️ 오디오 파일 없음 - Web Audio API 사용');
    }
}

// 배경 음악 (Web Audio API로 생성)
let bgMusicSource = null;
let bgMusicGain = null;

// 배경음악 재생 (비활성화됨)
function startBackgroundMusic(type = 'gameplay') {
    // 배경음악 비활성화 - 파일 없음
    return;
    
    const now = audioContext.currentTime;
    
    // 베이스 라인 (어두운 분위기)
    const bass = audioContext.createOscillator();
    bass.type = 'sawtooth';
    bass.frequency.value = 55; // A1
    
    const bassGain = audioContext.createGain();
    bassGain.gain.value = 0.15;
    
    bass.connect(bassGain);
    bassGain.connect(masterGain);
    
    // 리듬 펄스
    const rhythm = audioContext.createOscillator();
    rhythm.type = 'square';
    rhythm.frequency.value = 110; // A2
    
    const rhythmGain = audioContext.createGain();
    rhythmGain.gain.value = 0;
    
    // 펄스 패턴 생성
    let time = now;
    const beatInterval = 0.4; // 150 BPM
    for (let i = 0; i < 200; i++) {
        rhythmGain.gain.setValueAtTime(0.08, time);
        rhythmGain.gain.setValueAtTime(0, time + 0.05);
        time += beatInterval;
    }
    
    rhythm.connect(rhythmGain);
    rhythmGain.connect(masterGain);
    
    // 화음 패드 (암울한 분위기)
    const chord1 = audioContext.createOscillator();
    chord1.type = 'sine';
    chord1.frequency.value = 220; // A3
    
    const chord2 = audioContext.createOscillator();
    chord2.type = 'sine';
    chord2.frequency.value = 261.63; // C4
    
    const chord3 = audioContext.createOscillator();
    chord3.type = 'sine';
    chord3.frequency.value = 329.63; // E4
    
    const chordGain = audioContext.createGain();
    chordGain.gain.value = 0.05;
    
    chord1.connect(chordGain);
    chord2.connect(chordGain);
    chord3.connect(chordGain);
    chordGain.connect(masterGain);
    
    // 긴장감을 주는 고음 신시사이저
    const lead = audioContext.createOscillator();
    lead.type = 'triangle';
    lead.frequency.value = 440; // A4
    
    const leadGain = audioContext.createGain();
    leadGain.gain.value = 0;
    
    // 멜로디 패턴
    let melodyTime = now;
    const notes = [440, 493.88, 523.25, 587.33, 523.25, 493.88]; // A, B, C, D, C, B
    for (let i = 0; i < 100; i++) {
        const noteIndex = i % notes.length;
        lead.frequency.setValueAtTime(notes[noteIndex], melodyTime);
        leadGain.gain.setValueAtTime(0.06, melodyTime);
        leadGain.gain.setValueAtTime(0, melodyTime + 0.3);
        melodyTime += 0.8;
    }
    
    lead.connect(leadGain);
    leadGain.connect(masterGain);
    
    // 모든 오실레이터 시작
    bass.start(now);
    rhythm.start(now);
    chord1.start(now);
    chord2.start(now);
    chord3.start(now);
    lead.start(now);
    
    // 80초 후 페이드아웃 및 정지
    const duration = 80;
    const fadeOutTime = 0.5; // 0.5초 페이드아웃
    
    // 페이드아웃 적용
    bassGain.gain.setValueAtTime(0.15, now + duration - fadeOutTime);
    bassGain.gain.linearRampToValueAtTime(0, now + duration);
    
    rhythmGain.gain.setValueAtTime(0.08, now + duration - fadeOutTime);
    rhythmGain.gain.linearRampToValueAtTime(0, now + duration);
    
    chordGain.gain.setValueAtTime(0.05, now + duration - fadeOutTime);
    chordGain.gain.linearRampToValueAtTime(0, now + duration);
    
    leadGain.gain.setValueAtTime(0.06, now + duration - fadeOutTime);
    leadGain.gain.linearRampToValueAtTime(0, now + duration);
    
    bass.stop(now + duration + 0.1);
    rhythm.stop(now + duration + 0.1);
    chord1.stop(now + duration + 0.1);
    chord2.stop(now + duration + 0.1);
    chord3.stop(now + duration + 0.1);
    lead.stop(now + duration + 0.1);
    
    bgMusicSource = { bass, rhythm, chord1, chord2, chord3, lead, bassGain, rhythmGain, chordGain, leadGain };
    
    // 음악 반복 (페이드아웃 시간 고려)
    setTimeout(() => {
        bgMusicSource = null;
        if (gameActive) {
            setTimeout(() => startBackgroundMusic(), 300); // 0.3초 대기 후 재시작
        }
    }, (duration + 0.5) * 1000);
}

// 배경음악 정지 (비활성화됨)
function stopBackgroundMusic() {
    // 배경음악 비활성화 - 파일 없음
    return;
    
    if (bgMusicSource && audioContext) {
        const now = audioContext.currentTime;
        const fadeTime = 0.3;
        
        // 페이드아웃
        if (bgMusicSource.bassGain) {
            bgMusicSource.bassGain.gain.setValueAtTime(bgMusicSource.bassGain.gain.value, now);
            bgMusicSource.bassGain.gain.linearRampToValueAtTime(0, now + fadeTime);
        }
        if (bgMusicSource.rhythmGain) {
            bgMusicSource.rhythmGain.gain.setValueAtTime(bgMusicSource.rhythmGain.gain.value, now);
            bgMusicSource.rhythmGain.gain.linearRampToValueAtTime(0, now + fadeTime);
        }
        if (bgMusicSource.chordGain) {
            bgMusicSource.chordGain.gain.setValueAtTime(bgMusicSource.chordGain.gain.value, now);
            bgMusicSource.chordGain.gain.linearRampToValueAtTime(0, now + fadeTime);
        }
        if (bgMusicSource.leadGain) {
            bgMusicSource.leadGain.gain.setValueAtTime(bgMusicSource.leadGain.gain.value, now);
            bgMusicSource.leadGain.gain.linearRampToValueAtTime(0, now + fadeTime);
        }
        
        // 페이드아웃 후 정지
        setTimeout(() => {
            if (bgMusicSource) {
                try {
                    bgMusicSource.bass && bgMusicSource.bass.stop();
                    bgMusicSource.rhythm && bgMusicSource.rhythm.stop();
                    bgMusicSource.chord1 && bgMusicSource.chord1.stop();
                    bgMusicSource.chord2 && bgMusicSource.chord2.stop();
                    bgMusicSource.chord3 && bgMusicSource.chord3.stop();
                    bgMusicSource.lead && bgMusicSource.lead.stop();
                } catch(e) {
                    // 이미 정지된 경우 무시
                }
                bgMusicSource = null;
            }
        }, fadeTime * 1000 + 100);
    }
}

// 총 발사 효과음
function playShootSound() {
    // HTML5 Audio 파일이 있으면 사용
    if (audioFiles.sfx.shoot) {
        try {
            const sound = audioFiles.sfx.shoot.cloneNode();
            sound.volume = 0.3;
            sound.play().catch(e => {});
            return;
        } catch (e) {}
    }
    
    // Web Audio API 폴백
    if (!audioContext) return;
    
    const now = audioContext.currentTime;
    
    // 높은 음에서 낮은 음으로 빠르게 하강
    const osc = audioContext.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.1);
    
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    
    osc.connect(gain);
    gain.connect(masterGain);
    
    osc.start(now);
    osc.stop(now + 0.1);
}

// 폭발 효과음
function playExplosionSound() {
    // HTML5 Audio 파일이 있으면 사용
    if (audioFiles.sfx.explosion) {
        try {
            const sound = audioFiles.sfx.explosion.cloneNode();
            sound.volume = 0.4;
            sound.play().catch(e => {});
            return;
        } catch (e) {}
    }
    
    // Web Audio API 폴백
    if (!audioContext) return;
    
    const now = audioContext.currentTime;
    
    // 폭발 소리 (두 개의 노이즈 버스트)
    const noise = audioContext.createBufferSource();
    const noiseBuffer = audioContext.createBuffer(1, audioContext.sampleRate * 0.3, audioContext.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseData.length; i++) {
        noiseData[i] = Math.random() * 2 - 1;
    }
    noise.buffer = noiseBuffer;
    
    const noiseFilter = audioContext.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(1000, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(50, now + 0.2);
    
    const noiseGain = audioContext.createGain();
    noiseGain.gain.setValueAtTime(0.3, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
    
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(masterGain);
    
    noise.start(now);
    noise.stop(now + 0.3);
    
    // 폭발 저음 펄스
    const bass = audioContext.createOscillator();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(100, now);
    bass.frequency.exponentialRampToValueAtTime(30, now + 0.2);
    
    const bassGain = audioContext.createGain();
    bassGain.gain.setValueAtTime(0.4, now);
    bassGain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
    
    bass.connect(bassGain);
    bassGain.connect(masterGain);
    
    bass.start(now);
    bass.stop(now + 0.2);
}

// 아이템 획득 효과음
function playItemSound() {
    // HTML5 Audio 파일이 있으면 사용
    if (audioFiles.sfx.powerup) {
        try {
            const sound = audioFiles.sfx.powerup.cloneNode();
            sound.volume = 0.5;
            sound.play().catch(e => {});
            return;
        } catch (e) {}
    }
    
    // Web Audio API 폴백
    if (!audioContext) return;
    
    const now = audioContext.currentTime;
    
    // 상승하는 톤 (긍정적인 느낌)
    const osc1 = audioContext.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(400, now);
    osc1.frequency.exponentialRampToValueAtTime(800, now + 0.15);
    
    const osc2 = audioContext.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(500, now + 0.05);
    osc2.frequency.exponentialRampToValueAtTime(1000, now + 0.2);
    
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
    
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(masterGain);
    
    osc1.start(now);
    osc2.start(now + 0.05);
    osc1.stop(now + 0.15);
    osc2.stop(now + 0.2);
}

// 플레이어 우주선
// 폭탄 효과음
function playBombSound() {
    if (audioFiles.sfx.bomb) {
        try {
            const sound = audioFiles.sfx.bomb.cloneNode();
            sound.volume = 0.6;
            sound.play().catch(e => {});
            return;
        } catch (e) {}
    }
    // 폭발음으로 대체
    playExplosionSound();
}

// 승리 효과음
function playVictorySound() {
    if (audioFiles.sfx.victory) {
        try {
            const sound = audioFiles.sfx.victory.cloneNode();
            sound.volume = 0.6;
            sound.play().catch(e => {});
            return;
        } catch (e) {}
    }
}

// 피격 효과음
function playHitSound() {
    if (audioFiles.sfx.hit) {
        try {
            const sound = audioFiles.sfx.hit.cloneNode();
            sound.volume = 0.4;
            sound.play().catch(e => {});
            return;
        } catch (e) {}
    }
    // 폭발음으로 대체
    playExplosionSound();
}

const player = {
    x: canvas.width / 2,
    y: canvas.height - 80,
    width: 30,
    height: 40,
    speed: 3.75, // 5 * 0.75 = 3.75
    color: '#ff0000',
    rotation: 0 // 기울임 각도 (라디안)
};

// 배열들
let playerBullets = [];
let enemies = [];
let enemyBullets = [];
let stars = [];
let planets = [];
let powerUps = [];
let healthItems = [];
let explosions = []; // 폭발 효과
let floatingNumbers = []; // 플로팅 숫자 (폭탄 감소 등)
let lastPowerUpSpawn = 0;
let lastHealthItemSpawn = 0;

// 별 생성
function createStars() {
    for (let i = 0; i < 100; i++) {
        stars.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            size: Math.random() * 2,
            speed: Math.random() * 0.5 + 0.2
        });
    }
}

// 행성 생성
function createPlanets() {
    for (let i = 0; i < 3; i++) {
        planets.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            size: Math.random() * 20 + 10,
            speed: Math.random() * 0.2 + 0.1,
            color: `hsl(${Math.random() * 360}, 50%, 30%)`
        });
    }
}

// 플레이어 피격 처리
function onPlayerDamage(damage) {
    if (playerInvulnerable) return false; // 무적 상태면 데미지 받지 않음
    
    health -= damage;
    playExplosionSound();
    
    // 무적 상태 활성화
    playerInvulnerable = true;
    invulnerabilityStartTime = Date.now();
    
    // 화면 흔들림 효과
    screenShake = 10;
    
    // 피격 플래시 효과
    damageFlash = 0.5;
    
    updateUI();
    
    // 무적 시간 종료
    setTimeout(() => {
        playerInvulnerable = false;
    }, invulnerabilityDuration);
    
    if (health <= 0) {
        gameOver();
    }
    
    return true;
}

// 화면 흔들림 업데이트
function updateScreenShake() {
    if (screenShake > 0) {
        screenShake *= 0.9; // 서서히 감소
        if (screenShake < 0.1) screenShake = 0;
    }
}

// 피격 플래시 업데이트
function updateDamageFlash() {
    if (damageFlash > 0) {
        damageFlash -= 0.05; // 서서히 사라짐
        if (damageFlash < 0) damageFlash = 0;
    }
}

// 피격 플래시 그리기
function drawDamageFlash() {
    if (damageFlash > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 0, 0, ${damageFlash * 0.5})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
    }
}

// 플레이어 그리기 (멋진 빨간 우주선)
// 우주선 그리기 (입체적 디자인)
function drawPlayer() {
    // 무적 상태일 때 깜빡임 효과
    if (playerInvulnerable) {
        const blinkInterval = 100; // 100ms마다 깜빡임
        const elapsed = Date.now() - invulnerabilityStartTime;
        if (Math.floor(elapsed / blinkInterval) % 2 === 0) {
            return; // 깜빡임: 그리지 않음
        }
    }
    
    ctx.save();
    
    // 우주선 중심점으로 이동 및 회전
    const centerX = player.x + player.width / 2;
    const centerY = player.y + player.height / 2;
    ctx.translate(centerX, centerY);
    ctx.rotate(player.rotation);
    ctx.translate(-centerX, -centerY);
    
    // 부스터 불꽃 효과
    if (boosterActive) {
        // 외곽 불꽃 (주황)
        ctx.fillStyle = 'rgba(255, 100, 0, 0.6)';
        ctx.beginPath();
        ctx.moveTo(player.x - 10, player.y + player.height);
        ctx.lineTo(player.x - 6, player.y + player.height + 18 + Math.random() * 4);
        ctx.lineTo(player.x - 3, player.y + player.height);
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(player.x + 10, player.y + player.height);
        ctx.lineTo(player.x + 6, player.y + player.height + 18 + Math.random() * 4);
        ctx.lineTo(player.x + 3, player.y + player.height);
        ctx.fill();
        
        // 중간 불꽃 (밝은 주황)
        ctx.fillStyle = 'rgba(255, 165, 0, 0.8)';
        ctx.beginPath();
        ctx.moveTo(player.x - 8, player.y + player.height);
        ctx.lineTo(player.x - 5, player.y + player.height + 14);
        ctx.lineTo(player.x - 2, player.y + player.height);
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(player.x + 8, player.y + player.height);
        ctx.lineTo(player.x + 5, player.y + player.height + 14);
        ctx.lineTo(player.x + 2, player.y + player.height);
        ctx.fill();
        
        // 내부 불꽃 (노랑)
        ctx.fillStyle = 'rgba(255, 255, 100, 0.9)';
        ctx.beginPath();
        ctx.moveTo(player.x - 6, player.y + player.height);
        ctx.lineTo(player.x - 4, player.y + player.height + 10);
        ctx.lineTo(player.x - 3, player.y + player.height);
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(player.x + 6, player.y + player.height);
        ctx.lineTo(player.x + 4, player.y + player.height + 10);
        ctx.lineTo(player.x + 3, player.y + player.height);
        ctx.fill();
        
        // 중앙 불꽃 (흰색)
        ctx.fillStyle = 'rgba(255, 255, 255, 1)';
        ctx.beginPath();
        ctx.moveTo(player.x - 3, player.y + player.height);
        ctx.lineTo(player.x, player.y + player.height + 6);
        ctx.lineTo(player.x + 3, player.y + player.height);
        ctx.fill();
    }
    
    // 우주선 종류별 렌더링
    switch(currentShip) {
        case 'red':
            drawRedShip();
            break;
        case 'blue':
            drawBlueShip();
            break;
        case 'black':
            drawBlackShip();
            break;
    }
    
    ctx.restore();
}

// 빨간 우주선 (기본) - 입체적 디자인
function drawRedShip() {
    const px = player.x;
    const py = player.y;
    
    // 그림자
    ctx.shadowBlur = 15;
    ctx.shadowColor = 'rgba(255, 0, 0, 0.5)';
    
    // 후면 날개 (어두운 부분)
    ctx.fillStyle = '#660000';
    ctx.beginPath();
    ctx.moveTo(px - 18, py + 30);
    ctx.lineTo(px - 28, py + 38);
    ctx.lineTo(px - 18, py + 38);
    ctx.closePath();
    ctx.fill();
    
    ctx.beginPath();
    ctx.moveTo(px + 18, py + 30);
    ctx.lineTo(px + 28, py + 38);
    ctx.lineTo(px + 18, py + 38);
    ctx.closePath();
    ctx.fill();
    
    // 메인 몸체 외곽 (어두운 빨강)
    ctx.fillStyle = '#990000';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - 16, py + 42);
    ctx.lineTo(px - 8, py + 42);
    ctx.lineTo(px - 8, py + 48);
    ctx.lineTo(px + 8, py + 48);
    ctx.lineTo(px + 8, py + 42);
    ctx.lineTo(px + 16, py + 42);
    ctx.closePath();
    ctx.fill();
    
    // 메인 몸체 중앙 (밝은 빨강)
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.moveTo(px, py + 3);
    ctx.lineTo(px - 12, py + 42);
    ctx.lineTo(px - 6, py + 42);
    ctx.lineTo(px - 6, py + 45);
    ctx.lineTo(px + 6, py + 45);
    ctx.lineTo(px + 6, py + 42);
    ctx.lineTo(px + 12, py + 42);
    ctx.closePath();
    ctx.fill();
    
    // 중앙 하이라이트
    ctx.fillStyle = '#ff3333';
    ctx.beginPath();
    ctx.moveTo(px, py + 8);
    ctx.lineTo(px - 8, py + 42);
    ctx.lineTo(px + 8, py + 42);
    ctx.closePath();
    ctx.fill();
    
    // 측면 엔진 블록
    ctx.fillStyle = '#cc0000';
    ctx.fillRect(px - 15, py + 32, 6, 8);
    ctx.fillRect(px + 9, py + 32, 6, 8);
    
    // 엔진 하이라이트
    ctx.fillStyle = '#ff6666';
    ctx.fillRect(px - 14, py + 33, 2, 6);
    ctx.fillRect(px + 10, py + 33, 2, 6);
    
    // 콕핏 (유리창)
    const gradient = ctx.createRadialGradient(px, py + 18, 0, px, py + 18, 6);
    gradient.addColorStop(0, '#00ffff');
    gradient.addColorStop(0.6, '#0088ff');
    gradient.addColorStop(1, '#003366');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(px, py + 18, 6, 0, Math.PI * 2);
    ctx.fill();
    
    // 콕핏 하이라이트
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.arc(px - 1, py + 16, 2, 0, Math.PI * 2);
    ctx.fill();
    
    // 측면 무기
    ctx.strokeStyle = '#ff6600';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px - 12, py + 25);
    ctx.lineTo(px - 12, py + 35);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(px + 12, py + 25);
    ctx.lineTo(px + 12, py + 35);
    ctx.stroke();
    
    // 엔진 노즐 (빛나는 부분)
    ctx.fillStyle = '#ffaa00';
    ctx.fillRect(px - 10, py + 43, 4, 5);
    ctx.fillRect(px + 6, py + 43, 4, 5);
    
    ctx.fillStyle = '#ffff00';
    ctx.fillRect(px - 9, py + 44, 2, 3);
    ctx.fillRect(px + 7, py + 44, 2, 3);
    
    // 장식 라인
    ctx.strokeStyle = '#ff6666';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px - 4, py + 10);
    ctx.lineTo(px - 4, py + 30);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px + 4, py + 10);
    ctx.lineTo(px + 4, py + 30);
    ctx.stroke();
    
    ctx.shadowBlur = 0;
}

// 파란 우주선 - 고급형
function drawBlueShip() {
    const px = player.x;
    const py = player.y;
    
    ctx.shadowBlur = 20;
    ctx.shadowColor = 'rgba(0, 150, 255, 0.7)';
    
    // 후면 날개
    ctx.fillStyle = '#003366';
    ctx.beginPath();
    ctx.moveTo(px - 20, py + 28);
    ctx.lineTo(px - 30, py + 40);
    ctx.lineTo(px - 18, py + 40);
    ctx.closePath();
    ctx.fill();
    
    ctx.beginPath();
    ctx.moveTo(px + 20, py + 28);
    ctx.lineTo(px + 30, py + 40);
    ctx.lineTo(px + 18, py + 40);
    ctx.closePath();
    ctx.fill();
    
    // 유선형 몸체 (어두운 파랑)
    ctx.fillStyle = '#0055aa';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.bezierCurveTo(px - 18, py + 15, px - 16, py + 35, px - 10, py + 50);
    ctx.lineTo(px + 10, py + 50);
    ctx.bezierCurveTo(px + 16, py + 35, px + 18, py + 15, px, py);
    ctx.fill();
    
    // 중앙 밝은 부분
    ctx.fillStyle = '#0088ff';
    ctx.beginPath();
    ctx.moveTo(px, py + 5);
    ctx.bezierCurveTo(px - 12, py + 18, px - 10, py + 35, px - 6, py + 48);
    ctx.lineTo(px + 6, py + 48);
    ctx.bezierCurveTo(px + 10, py + 35, px + 12, py + 18, px, py + 5);
    ctx.fill();
    
    // 하이라이트
    ctx.fillStyle = '#33aaff';
    ctx.beginPath();
    ctx.moveTo(px, py + 10);
    ctx.bezierCurveTo(px - 8, py + 20, px - 6, py + 32, px - 3, py + 45);
    ctx.lineTo(px + 3, py + 45);
    ctx.bezierCurveTo(px + 6, py + 32, px + 8, py + 20, px, py + 10);
    ctx.fill();
    
    // 에너지 코어
    const coreGradient = ctx.createRadialGradient(px, py + 25, 0, px, py + 25, 8);
    coreGradient.addColorStop(0, '#ffffff');
    coreGradient.addColorStop(0.4, '#00ffff');
    coreGradient.addColorStop(1, '#0066cc');
    ctx.fillStyle = coreGradient;
    ctx.beginPath();
    ctx.arc(px, py + 25, 8, 0, Math.PI * 2);
    ctx.fill();
    
    // 코어 빛
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(px - 2, py + 23, 3, 0, Math.PI * 2);
    ctx.fill();
    
    // 콕핏
    const cockpitGradient = ctx.createRadialGradient(px, py + 12, 0, px, py + 12, 5);
    cockpitGradient.addColorStop(0, '#ffffff');
    cockpitGradient.addColorStop(0.5, '#00ffff');
    cockpitGradient.addColorStop(1, '#0066cc');
    ctx.fillStyle = cockpitGradient;
    ctx.beginPath();
    ctx.arc(px, py + 12, 5, 0, Math.PI * 2);
    ctx.fill();
    
    // 엔진 글로우
    ctx.fillStyle = '#00ffff';
    ctx.beginPath();
    ctx.arc(px - 8, py + 46, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px + 8, py + 46, 3, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px - 8, py + 46, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px + 8, py + 46, 1.5, 0, Math.PI * 2);
    ctx.fill();
    
    // 에너지 라인
    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.moveTo(px - 6, py + 15);
    ctx.lineTo(px - 6, py + 40);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px + 6, py + 15);
    ctx.lineTo(px + 6, py + 40);
    ctx.stroke();
    ctx.globalAlpha = 1;
    
    ctx.shadowBlur = 0;
}

// 검은 함선 - 최고급형
function drawBlackShip() {
    const px = player.x;
    const py = player.y;
    
    ctx.shadowBlur = 25;
    ctx.shadowColor = 'rgba(255, 0, 0, 0.8)';
    
    // 대형 후면 날개
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(px - 22, py + 25);
    ctx.lineTo(px - 35, py + 42);
    ctx.lineTo(px - 20, py + 42);
    ctx.closePath();
    ctx.fill();
    
    ctx.beginPath();
    ctx.moveTo(px + 22, py + 25);
    ctx.lineTo(px + 35, py + 42);
    ctx.lineTo(px + 20, py + 42);
    ctx.closePath();
    ctx.fill();
    
    // 날개 빨간 테두리
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px - 22, py + 25);
    ctx.lineTo(px - 35, py + 42);
    ctx.lineTo(px - 20, py + 42);
    ctx.closePath();
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(px + 22, py + 25);
    ctx.lineTo(px + 35, py + 42);
    ctx.lineTo(px + 20, py + 42);
    ctx.closePath();
    ctx.stroke();
    
    // 메인 함체 (검은색)
    ctx.fillStyle = '#0a0a0a';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - 18, py + 45);
    ctx.lineTo(px - 10, py + 52);
    ctx.lineTo(px + 10, py + 52);
    ctx.lineTo(px + 18, py + 45);
    ctx.closePath();
    ctx.fill();
    
    // 어두운 회색 레이어
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.moveTo(px, py + 5);
    ctx.lineTo(px - 14, py + 45);
    ctx.lineTo(px - 8, py + 50);
    ctx.lineTo(px + 8, py + 50);
    ctx.lineTo(px + 14, py + 45);
    ctx.closePath();
    ctx.fill();
    
    // 중앙 빨간 라인
    ctx.fillStyle = '#660000';
    ctx.beginPath();
    ctx.moveTo(px, py + 8);
    ctx.lineTo(px - 10, py + 45);
    ctx.lineTo(px - 4, py + 48);
    ctx.lineTo(px + 4, py + 48);
    ctx.lineTo(px + 10, py + 45);
    ctx.closePath();
    ctx.fill();
    
    // 빨간 하이라이트
    ctx.fillStyle = '#cc0000';
    ctx.beginPath();
    ctx.moveTo(px, py + 12);
    ctx.lineTo(px - 6, py + 45);
    ctx.lineTo(px + 6, py + 45);
    ctx.closePath();
    ctx.fill();
    
    // 빨간 에너지 코어 (대형)
    const coreGradient = ctx.createRadialGradient(px, py + 22, 0, px, py + 22, 10);
    coreGradient.addColorStop(0, '#ffffff');
    coreGradient.addColorStop(0.3, '#ff0000');
    coreGradient.addColorStop(0.7, '#990000');
    coreGradient.addColorStop(1, '#330000');
    ctx.fillStyle = coreGradient;
    ctx.beginPath();
    ctx.arc(px, py + 22, 10, 0, Math.PI * 2);
    ctx.fill();
    
    // 코어 내부 빛
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px - 2, py + 20, 4, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#ff3333';
    ctx.beginPath();
    ctx.arc(px, py + 22, 6, 0, Math.PI * 2);
    ctx.fill();
    
    // 콕핏 (빨간 빛)
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.arc(px, py + 10, 4, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px - 1, py + 9, 1.5, 0, Math.PI * 2);
    ctx.fill();
    
    // 측면 무기 마운트
    ctx.fillStyle = '#333333';
    ctx.fillRect(px - 16, py + 30, 8, 12);
    ctx.fillRect(px + 8, py + 30, 8, 12);
    
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 1;
    ctx.strokeRect(px - 16, py + 30, 8, 12);
    ctx.strokeRect(px + 8, py + 30, 8, 12);
    
    // 강력한 엔진 (빨간 글로우)
    const engineGradient = ctx.createRadialGradient(px - 10, py + 48, 0, px - 10, py + 48, 5);
    engineGradient.addColorStop(0, '#ffffff');
    engineGradient.addColorStop(0.4, '#ff0000');
    engineGradient.addColorStop(1, '#660000');
    ctx.fillStyle = engineGradient;
    ctx.beginPath();
    ctx.arc(px - 10, py + 48, 5, 0, Math.PI * 2);
    ctx.fill();
    
    const engineGradient2 = ctx.createRadialGradient(px + 10, py + 48, 0, px + 10, py + 48, 5);
    engineGradient2.addColorStop(0, '#ffffff');
    engineGradient2.addColorStop(0.4, '#ff0000');
    engineGradient2.addColorStop(1, '#660000');
    ctx.fillStyle = engineGradient2;
    ctx.beginPath();
    ctx.arc(px + 10, py + 48, 5, 0, Math.PI * 2);
    ctx.fill();
    
    // 장갑판 디테일
    ctx.strokeStyle = '#ff3333';
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(px - 12, py + 15 + i * 6);
        ctx.lineTo(px + 12, py + 15 + i * 6);
        ctx.stroke();
    }
    ctx.globalAlpha = 1;
    
    // 에너지 실드 라인
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.moveTo(px - 8, py + 15);
    ctx.lineTo(px - 8, py + 45);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px + 8, py + 15);
    ctx.lineTo(px + 8, py + 45);
    ctx.stroke();
    ctx.globalAlpha = 1;
    
    ctx.shadowBlur = 0;
}

// 적 그리기 (외계인 우주선)
function drawEnemy(enemy) {
    ctx.save();
    ctx.fillStyle = enemy.color || '#00ff00';
    
    // 적 우주선 몸체
    ctx.beginPath();
    ctx.ellipse(enemy.x, enemy.y, 20, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#ff00ff';
    ctx.beginPath();
    ctx.ellipse(enemy.x, enemy.y - 5, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // 외계인 눈
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(enemy.x - 4, enemy.y - 5, 2, 0, Math.PI * 2);
    ctx.arc(enemy.x + 4, enemy.y - 5, 2, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
}

// 별 그리기
function drawStars() {
    ctx.fillStyle = '#fff';
    stars.forEach(star => {
        ctx.globalAlpha = star.brightness;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;
}

// 행성 그리기
function drawPlanets() {
    planets.forEach(planet => {
        ctx.save();
        
        // 행성 본체
        ctx.fillStyle = planet.color;
        ctx.beginPath();
        ctx.arc(planet.x, planet.y, planet.size, 0, Math.PI * 2);
        ctx.fill();
        
        // 행성 그림자 효과
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.arc(planet.x + 5, planet.y + 5, planet.size * 0.8, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    });
}

// 키보드 이벤트
document.addEventListener('keydown', (e) => {
    // 화살표 키만 지원
    if (e.key === 'ArrowUp') keys['w'] = true;
    if (e.key === 'ArrowDown') keys['s'] = true;
    if (e.key === 'ArrowLeft') keys['a'] = true;
    if (e.key === 'ArrowRight') keys['d'] = true;
    
    // A키로 공격
    if ((e.key === 'a' || e.key === 'A') && gameActive) {
        shoot();
    }
    
    // 스페이스바로 부스터 (게이지가 있을 때만)
    if (e.key === ' ' && gameActive) {
        e.preventDefault(); // 페이지 스크롤 방지
        if (!boosterActive && boosterGauge > 0) {
            boosterActive = true;
        }
    }
    
    // B키로 폭탄
    if ((e.key === 'b' || e.key === 'B') && gameActive) {
        useBomb();
    }
    
    // P키로 일시정지
    if ((e.key === 'p' || e.key === 'P')) {
        togglePause();
    }
    
    // R키로 재시작
    if ((e.key === 'r' || e.key === 'R') && gameActive) {
        restartGame();
    }
});

document.addEventListener('keyup', (e) => {
    // 화살표 키만 지원
    if (e.key === 'ArrowUp') keys['w'] = false;
    if (e.key === 'ArrowDown') keys['s'] = false;
    if (e.key === 'ArrowLeft') keys['a'] = false;
    if (e.key === 'ArrowRight') keys['d'] = false;
    
    // 스페이스바를 떼면 부스터 비활성화
    if (e.key === ' ') {
        boosterActive = false;
    }
});

// 플레이어 이동
function movePlayer() {
    const currentSpeed = boosterActive ? player.speed * 1.4 : player.speed;
    
    // 회전 각도 초기화
    let targetRotation = 0;
    let moving = false;
    
    if (keys['w'] && player.y > 0) {
        player.y -= currentSpeed;
        moving = true;
    }
    if (keys['s'] && player.y < canvas.height - player.height) {
        player.y += currentSpeed;
        moving = true;
    }
    if (keys['a'] && player.x > 25) {
        player.x -= currentSpeed;
        targetRotation = -0.3; // 왼쪽으로 기울임 (약 17도)
        moving = true;
    }
    if (keys['d'] && player.x < canvas.width - 25) {
        player.x += currentSpeed;
        targetRotation = 0.3; // 오른쪽으로 기울임 (약 17도)
        moving = true;
    }
    
    // 회전 각도 부드럽게 보간
    player.rotation += (targetRotation - player.rotation) * 0.2;
}

// 위성 생성
function createSatellite() {
    const newSatellite = {
        angle: (satellites.length * (Math.PI * 2)) / (satellites.length + 1),
        distance: 60,
        lastShot: Date.now()
    };
    satellites.push(newSatellite);
    
    // 위성이 추가되면 모든 위성의 각도를 재분배
    satellites.forEach((sat, index) => {
        sat.angle = (index * (Math.PI * 2)) / satellites.length;
    });
    
    console.log(`✨ 위성 추가! 총 ${satellites.length}개 (각도 재분배 완료)`);
}

// 위성 업데이트 및 발사
function updateSatellites() {
    const now = Date.now();
    satellites.forEach((satellite, index) => {
        // 위성 회전
        satellite.angle += 0.02;
        
        // 위성 위치 계산
        const satX = player.x + Math.cos(satellite.angle) * satellite.distance;
        const satY = player.y + Math.sin(satellite.angle) * satellite.distance;
        
        // 1초마다 자동 발사 (위로 발사)
        if (now - satellite.lastShot > 1000) {
            playerBullets.push({
                x: satX,
                y: satY,
                vy: -8, // 위로 발사
                width: 4,
                height: 12,
                color: '#00ff88',
                damage: 1,
                type: 'satellite'
            });
            satellite.lastShot = now;
        }
    });
}

// 위성 그리기
function drawSatellites() {
    satellites.forEach(satellite => {
        const satX = player.x + Math.cos(satellite.angle) * satellite.distance;
        const satY = player.y + Math.sin(satellite.angle) * satellite.distance;
        
        ctx.save();
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00ff00';
        
        // 위성 본체
        ctx.fillStyle = '#00ff00';
        ctx.beginPath();
        ctx.arc(satX, satY, 6, 0, Math.PI * 2);
        ctx.fill();
        
        // 위성 코어
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(satX, satY, 3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.shadowBlur = 0;
        ctx.restore();
    });
}

// 폭발 생성 (강화된 버전)
function createExplosion(x, y, radius) {
    explosions.push({
        x: x,
        y: y,
        radius: 0,
        maxRadius: radius,
        alpha: 1,
        growing: true,
        particles: [] // 파티클 효과 추가
    });
    
    // 파티클 생성
    const particleCount = Math.floor(radius / 5);
    for (let i = 0; i < particleCount; i++) {
        const angle = (Math.PI * 2 * i) / particleCount;
        const speed = 2 + Math.random() * 3;
        explosions[explosions.length - 1].particles.push({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: 2 + Math.random() * 3,
            alpha: 1
        });
    }
}

// 폭발 업데이트 (강화된 버전)
function updateExplosions() {
    for (let index = explosions.length - 1; index >= 0; index--) {
        const explosion = explosions[index];
        
        if (explosion.growing) {
            explosion.radius += 8;
            if (explosion.radius >= explosion.maxRadius) {
                explosion.growing = false;
            }
        } else {
            explosion.alpha -= 0.08;
            if (explosion.alpha <= 0) {
                explosions.splice(index, 1);
                continue;
            }
        }
        
        // 파티클 업데이트
        if (explosion.particles) {
            for (let pIndex = explosion.particles.length - 1; pIndex >= 0; pIndex--) {
                const particle = explosion.particles[pIndex];
                particle.x += particle.vx;
                particle.y += particle.vy;
                particle.vy += 0.1; // 중력
                particle.alpha -= 0.02;
                
                if (particle.alpha <= 0) {
                    explosion.particles.splice(pIndex, 1);
                }
            }
        }
    }
}

// 폭발 그리기 (강화된 버전)
function drawExplosions() {
    explosions.forEach(explosion => {
        ctx.save();
        ctx.globalAlpha = explosion.alpha;
        
        // 외곽 충격파
        ctx.shadowBlur = 30;
        ctx.shadowColor = '#ff6600';
        ctx.fillStyle = '#ff6600';
        ctx.beginPath();
        ctx.arc(explosion.x, explosion.y, explosion.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // 중앙 불꽃
        ctx.shadowColor = '#ffaa00';
        ctx.fillStyle = '#ffaa00';
        ctx.beginPath();
        ctx.arc(explosion.x, explosion.y, explosion.radius * 0.7, 0, Math.PI * 2);
        ctx.fill();
        
        // 밝은 코어
        ctx.shadowColor = '#ffffff';
        ctx.fillStyle = '#ffff00';
        ctx.beginPath();
        ctx.arc(explosion.x, explosion.y, explosion.radius * 0.4, 0, Math.PI * 2);
        ctx.fill();
        
        // 흰색 중심
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(explosion.x, explosion.y, explosion.radius * 0.2, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.shadowBlur = 0;
        
        // 파티클 그리기
        if (explosion.particles) {
            explosion.particles.forEach(particle => {
                ctx.globalAlpha = particle.alpha * explosion.alpha;
                ctx.fillStyle = '#ffaa00';
                ctx.shadowBlur = 10;
                ctx.shadowColor = '#ffaa00';
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
                ctx.fill();
            });
        }
        
        ctx.restore();
    });
}

// 플레이어 발사
function shoot() {
    playShootSound(); // 발사 효과음
    
    // 디버깅: 보스가 있을 때 총알 발사 로그
    if (currentBoss && playerBullets.length < 5) {
        console.log(`🔫 총알 발사! 무기 레벨: ${weaponLevel}, 플레이어 위치: (${player.x}, ${player.y})`);
    }
    
    if (weaponLevel === 1) {
        // 레벨 1: 단일 발사
        playerBullets.push({
            x: player.x,
            y: player.y,
            width: 4,
            height: 15,
            speed: 8,
            color: '#ffff00',
            damage: 1,
            type: 'normal'
        });
    } else if (weaponLevel === 2) {
        // 레벨 2: 2연발
        playerBullets.push({
            x: player.x - 8,
            y: player.y,
            width: 4,
            height: 15,
            speed: 8,
            color: '#00ffff',
            damage: 1,
            type: 'normal'
        });
        playerBullets.push({
            x: player.x + 8,
            y: player.y,
            width: 4,
            height: 15,
            speed: 8,
            color: '#00ffff',
            damage: 1,
            type: 'normal'
        });
    } else if (weaponLevel === 3) {
        // 레벨 3: 3연발
        playerBullets.push({
            x: player.x - 12,
            y: player.y,
            width: 5,
            height: 18,
            speed: 9,
            color: '#ff00ff',
            damage: 2,
            type: 'normal'
        });
        playerBullets.push({
            x: player.x,
            y: player.y,
            width: 5,
            height: 18,
            speed: 9,
            color: '#ff00ff',
            damage: 2,
            type: 'normal'
        });
        playerBullets.push({
            x: player.x + 12,
            y: player.y,
            width: 5,
            height: 18,
            speed: 9,
            color: '#ff00ff',
            damage: 2,
            type: 'normal'
        });
    } else if (weaponLevel === 4) {
        // 레벨 4: 폭발 불꽃 발사
        playerBullets.push({
            x: player.x,
            y: player.y,
            width: 15,
            height: 15,
            speed: 6,
            color: '#ff6600',
            damage: 3,
            type: 'explosive',
            explosionRadius: 60
        });
    } else if (weaponLevel >= 5) {
        // 레벨 5+: 강화된 폭발 불꽃 (위성과 함께 지속 사용)
        const baseDamage = 4;
        const bonusDamage = Math.floor((weaponLevel - 5) / 2); // 2레벨마다 추가 데미지 +1
        playerBullets.push({
            x: player.x,
            y: player.y,
            width: 18,
            height: 18,
            speed: 7,
            color: '#ff0000',
            damage: baseDamage + bonusDamage,
            type: 'explosive',
            explosionRadius: 70 + (bonusDamage * 5) // 보너스 데미지당 폭발 범위 +5
        });
    }
}

// 부스터 게이지 업데이트
function updateBoosterGauge() {
    if (boosterActive && boosterGauge > 0) {
        // 부스터 사용 중: 게이지 소모
        boosterGauge -= boosterDrainRate;
        if (boosterGauge <= 0) {
            boosterGauge = 0;
            boosterActive = false;
        }
    } else if (!boosterActive && boosterGauge < maxBoosterGauge) {
        // 부스터 미사용: 게이지 충전
        boosterGauge += boosterRechargeRate / 60; // 60fps 기준
        if (boosterGauge > maxBoosterGauge) {
            boosterGauge = maxBoosterGauge;
        }
    }
}

// 체력 아이템 생성
function spawnHealthItem() {
    const currentTime = Date.now();
    if (currentTime - lastHealthItemSpawn > 15000 && gameActive) { // 15초마다
        healthItems.push({
            x: Math.random() * (canvas.width - 40) + 20,
            y: -20,
            width: 25,
            height: 25,
            speed: 2,
            pulse: 0
        });
        lastHealthItemSpawn = currentTime;
    }
}

// 체력 아이템 업데이트
function updateHealthItems() {
    healthItems.forEach((item, index) => {
        item.y += item.speed;
        item.pulse += 0.1;
        
        // 화면 밖으로 나간 아이템 제거
        if (item.y > canvas.height + 50) {
            healthItems.splice(index, 1);
            return;
        }
        
        // 플레이어와 충돌 체크
        if (checkCollision(player, item)) {
            health = Math.min(health + 30, 100); // 최대 100
            playItemSound();
            updateUI();
            healthItems.splice(index, 1);
        }
    });
}

// 체력 아이템 그리기
function drawHealthItems() {
    healthItems.forEach(item => {
        ctx.save();
        
        // 펄스 효과
        const scale = 1 + Math.sin(item.pulse) * 0.2;
        
        // 외곽 빛
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#ff0000';
        
        // 십자가 모양 (체력 표시)
        ctx.fillStyle = '#ff0000';
        ctx.translate(item.x, item.y);
        ctx.scale(scale, scale);
        
        // 가로 막대
        ctx.fillRect(-10, -3, 20, 6);
        // 세로 막대
        ctx.fillRect(-3, -10, 6, 20);
        
        // 흰색 하이라이트
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-8, -2, 16, 4);
        ctx.fillRect(-2, -8, 4, 16);
        
        ctx.shadowBlur = 0;
        ctx.restore();
    });
}

// 에너지 아이템 생성
function spawnPowerUp() {
    const currentTime = Date.now();
    if (currentTime - lastPowerUpSpawn > 20000 && gameActive) { // 20초마다
        powerUps.push({
            x: Math.random() * (canvas.width - 40) + 20,
            y: -20,
            width: 25,
            height: 25,
            speed: 2,
            rotation: 0
        });
        lastPowerUpSpawn = currentTime;
    }
}

// 에너지 아이템 업데이트
function updatePowerUps() {
    powerUps.forEach((powerUp, index) => {
        powerUp.y += powerUp.speed;
        powerUp.rotation += 0.05;
        
        // 화면 밖으로 나간 아이템 제거
        if (powerUp.y > canvas.height + 50) {
            powerUps.splice(index, 1);
            return;
        }
        
        // 플레이어와 충돌 체크
        if (checkCollision(player, powerUp)) {
            weaponLevel++;
            playItemSound();
            
            // 5레벨 달성 시 첫 위성 추가, 이후 3레벨마다 위성 추가
            if (weaponLevel === 5) {
                createSatellite();
                addTerminalLine && addTerminalLine(`🛰️ 첫 위성 추가! 총 ${satellites.length}개`, 'terminalSuccess');
            } else if (weaponLevel > 5 && (weaponLevel - 5) % 3 === 0) {
                createSatellite();
                addTerminalLine && addTerminalLine(`🛰️ 위성 추가! 총 ${satellites.length}개`, 'terminalSuccess');
            }
            
            addTerminalLine && addTerminalLine(`⚡ 무기 레벨 ${weaponLevel} 달성!`, 'terminalSuccess');
            powerUps.splice(index, 1);
        }
    });
}

// 에너지 아이템 그리기
function drawPowerUps() {
    powerUps.forEach(powerUp => {
        ctx.save();
        ctx.translate(powerUp.x, powerUp.y);
        ctx.rotate(powerUp.rotation);
        
        // 외곽 빛
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#ffaa00';
        
        // 별 모양
        ctx.fillStyle = '#ffaa00';
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI * 2 * i) / 8;
            const radius = i % 2 === 0 ? 12 : 6;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        
        // 중앙 코어
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.shadowBlur = 0;
        ctx.restore();
    });
}

// 난이도 설정 함수
function setDifficulty(level) {
    difficulty = level;
    switch(level) {
        case 'easy':
            enemySpawnRate = 0.02 * 0.6; // 60% (호환성 유지)
            enemySpawnInterval = 1200; // 1.2초마다
            break;
        case 'normal':
            enemySpawnRate = 0.02 * 0.8; // 80%
            enemySpawnInterval = 800; // 0.8초마다
            break;
        case 'hard':
            enemySpawnRate = 0.02 * 1.25; // 125%
            enemySpawnInterval = 500; // 0.5초마다
            break;
    }
}

// 스테이지별 난이도 증가
function applyStageDifficulty() {
    // 현재 스테이지에 따라 적 생성 속도 증가
    const stageMultiplier = 1 + (currentStage - 1) * 0.15; // 스테이지마다 15% 증가
    
    switch(difficulty) {
        case 'easy':
            enemySpawnInterval = Math.max(600, 1200 / stageMultiplier); // 최소 600ms
            break;
        case 'normal':
            enemySpawnInterval = Math.max(400, 800 / stageMultiplier); // 최소 400ms
            break;
        case 'hard':
            enemySpawnInterval = Math.max(300, 500 / stageMultiplier); // 최소 300ms
            break;
    }
    
    addTerminalLine && addTerminalLine(`⚡ 스테이지 ${currentStage}: 적 출현 속도 증가!`, 'terminalWarning');
}

// ========== 보스 시스템 ==========

// 보스 생성
function spawnBoss(level) {
    normalEnemiesDisabled = true;
    bossActive = true;
    
    const bossData = [
        {
            name: '경비대장',
            health: 600,
            maxHealth: 600,
            width: 120,
            height: 120,
            color: '#00ff88',
            speed: 1.2,
            attackPatterns: ['tracking', 'spreadShot'],
            attackCooldown: 1200,
            movePattern: 'horizontal',
            stage: 1
        },
        {
            name: '중간보스',
            health: 1000,
            maxHealth: 1000,
            width: 130,
            height: 130,
            color: '#ff6600',
            speed: 1.5,
            attackPatterns: ['tracking', 'spreadShot'],
            attackCooldown: 1500,
            movePattern: 'figure8',
            stage: 2
        },
        {
            name: '최종보스',
            health: 1600,
            maxHealth: 1600,
            width: 150,
            height: 150,
            color: '#ff00ff',
            speed: 2.0,
            attackPatterns: ['tracking', 'spiralShot', 'spreadShot'],
            attackCooldown: 1300,
            movePattern: 'aggressive',
            stage: 3,
            isFinalBoss: true
        },
        {
            name: '차원의 지배자',
            health: 2400,
            maxHealth: 1200,
            width: 140,
            height: 140,
            color: '#9900ff',
            speed: 3.5,
            attackPatterns: ['teleportAttack', 'waveShot', 'tracking'],
            attackCooldown: 500,
            movePattern: 'teleport'
        },
        {
            name: '심연의 왕',
            health: 3600,
            maxHealth: 1800,
            width: 160,
            height: 160,
            color: '#cc0000',
            speed: 4,
            attackPatterns: ['meteorShower', 'laserBeam', 'spiralShot', 'rapidFire'],
            attackCooldown: 400,
            movePattern: 'erratic'
        },
        {
            name: '파멸의 신',
            health: 5000,
            maxHealth: 2500,
            width: 180,
            height: 180,
            color: '#000000',
            glowColor: '#ff0000',
            speed: 4.5,
            attackPatterns: ['ultimateAttack', 'meteorShower', 'laserBeam', 'teleportAttack', 'spiralShot'],
            attackCooldown: 300,
            movePattern: 'omnipotent'
        }
    ];
    
    currentBoss = {
        ...bossData[level],
        x: canvas.width / 2 - bossData[level].width / 2,
        y: 50,
        vx: 0,
        vy: 0,
        phase: 0,
        time: 0,
        lastAttack: 0,
        targetX: canvas.width / 2,
        targetY: 150,
        enraged: false
    };
    
    console.log(`🚨 보스 생성! ${bossData[level].name} - 위치: (${currentBoss.x}, ${currentBoss.y}), 크기: ${currentBoss.width}x${currentBoss.height}, 체력: ${currentBoss.health}`);
    console.log(`📊 보스 충돌 박스: 중심(${currentBoss.x + currentBoss.width/2}, ${currentBoss.y + currentBoss.height/2}), 반지름: ${currentBoss.width/2}`);
    addTerminalLine && addTerminalLine(`⚠️ 보스 출현: ${bossData[level].name}! ⚠️`, 'terminalError');
    
    // 보스 상태 UI 표시
    showBossStatus(bossData[level].name, bossData[level].stage);
}

// 보스 등장 체크 (점수 + 시간 조건)
function checkBossSpawn() {
    if (bossActive) return;
    
    // 현재 스테이지에서 보스를 이미 처치했으면 스폰하지 않음
    if (defeatedBosses.includes(currentStage)) return;
    
    // 스테이지 시작 후 일정 점수 이상 획득 시 보스 등장
    const scoreInStage = score - stageStartScore;
    const timeInStage = (Date.now() - stageStartTime) / 1000; // 초 단위
    
    // 점수 조건 충족 + 30초 경과 시 보스 등장
    if (scoreInStage >= bossSpawnScorePerStage && timeInStage >= 30) {
        spawnBoss(currentStage - 1); // 0-indexed이므로 -1
        defeatedBosses.push(currentStage); // 보스 스폰 시 기록하여 중복 방지
    }
}

// 보스 이동 패턴
function updateBossMovement(boss) {
    boss.time += 0.02;
    
    switch(boss.movePattern) {
        case 'horizontal': // 좌우 이동
            if (boss.y < boss.targetY) {
                boss.y += boss.speed;
            } else {
                boss.x += Math.sin(boss.time * 2) * 3;
            }
            break;
            
        case 'figure8': // 8자 이동
            if (boss.y < boss.targetY) {
                boss.y += boss.speed;
            } else {
                boss.x = canvas.width / 2 + Math.sin(boss.time) * 150;
                boss.y = boss.targetY + Math.sin(boss.time * 2) * 50;
            }
            break;
            
        case 'aggressive': // 공격적인 이동
            if (boss.y < boss.targetY) {
                boss.y += boss.speed;
            } else {
                const dx = player.x - boss.x;
                const dy = player.y - boss.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > 200) {
                    boss.x += (dx / dist) * boss.speed * 0.5;
                    boss.y += (dy / dist) * boss.speed * 0.3;
                } else {
                    boss.x += Math.sin(boss.time * 3) * 4;
                }
            }
            break;
            
        case 'teleport': // 순간이동
            if (boss.y < boss.targetY) {
                boss.y += boss.speed;
            } else {
                if (Math.random() < 0.01) {
                    boss.x = Math.random() * (canvas.width - boss.width);
                    boss.y = 50 + Math.random() * 150;
                    createExplosion(boss.x + boss.width / 2, boss.y + boss.height / 2, 50);
                }
            }
            break;
            
        case 'erratic': // 불규칙적 이동
            if (boss.y < boss.targetY) {
                boss.y += boss.speed;
            } else {
                boss.x += Math.sin(boss.time * 4) * 5 + Math.cos(boss.time * 2) * 3;
                boss.y += Math.sin(boss.time * 3) * 2;
                boss.y = Math.max(50, Math.min(boss.y, 250));
            }
            break;
            
        case 'omnipotent': // 최종 보스 이동
            if (boss.y < boss.targetY) {
                boss.y += boss.speed;
            } else {
                boss.x = canvas.width / 2 + Math.sin(boss.time * 1.5) * 200 + Math.cos(boss.time * 3) * 100;
                boss.y = boss.targetY + Math.sin(boss.time * 2) * 70;
                
                if (Math.random() < 0.005) {
                    boss.x = Math.random() * (canvas.width - boss.width);
                }
            }
            break;
    }
    
    // 화면 경계 체크
    boss.x = Math.max(0, Math.min(boss.x, canvas.width - boss.width));
    boss.y = Math.max(0, Math.min(boss.y, canvas.height / 2));
    
    // 분노 모드 (체력 30% 이하)
    if (boss.health < boss.maxHealth * 0.3 && !boss.enraged) {
        boss.enraged = true;
        boss.speed *= 1.3;
        boss.attackCooldown *= 0.7;
        addTerminalLine && addTerminalLine(`${boss.name}이(가) 분노했다!`, 'terminalError');
    }
}

// 보스 공격 패턴
function bossAttack(boss) {
    const now = Date.now();
    if (now - boss.lastAttack < boss.attackCooldown) return;
    
    boss.lastAttack = now;
    const pattern = boss.attackPatterns[Math.floor(Math.random() * boss.attackPatterns.length)];
    
    switch(pattern) {
        case 'tracking': // 추적탄 (플레이어를 향해 발사)
            const bulletCount = boss.name === '경비대장' ? 3 : 4;
            const bulletSpeed = boss.name === '경비대장' ? 3.5 : 3.5;
            
            for (let i = 0; i < bulletCount; i++) {
                const dx = player.x - boss.x;
                const dy = player.y - boss.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const spread = (i - Math.floor(bulletCount / 2)) * 0.25;
                
                enemyBullets.push({
                    x: boss.x + boss.width / 2,
                    y: boss.y + boss.height / 2,
                    vx: (dx / dist) * bulletSpeed + spread,
                    vy: (dy / dist) * bulletSpeed,
                    width: 10,
                    height: 10,
                    color: boss.color || '#ff0000'
                });
            }
            break;
            
        case 'spreadShot': // 확산 발사
            const spreadCount = boss.name === '경비대장' ? 5 : 6;
            
            for (let i = 0; i < spreadCount; i++) {
                const angle = Math.PI / 2 - Math.PI / 3 + (Math.PI * 2 / 3 * i) / (spreadCount - 1);
                
                enemyBullets.push({
                    x: boss.x + boss.width / 2,
                    y: boss.y + boss.height,
                    vx: Math.cos(angle) * 3.5,
                    vy: Math.sin(angle) * 3.5,
                    width: 8,
                    height: 8,
                    color: boss.color || '#ff6600'
                });
            }
            break;
            
        case 'rapidFire': // 연속 발사
            for (let i = 0; i < 8; i++) {
                setTimeout(() => {
                    if (currentBoss) {
                        const dx = player.x - currentBoss.x;
                        const dy = player.y - currentBoss.y;
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        enemyBullets.push({
                            x: currentBoss.x + currentBoss.width / 2,
                            y: currentBoss.y + currentBoss.height,
                            vx: (dx / dist) * 4,
                            vy: (dy / dist) * 4,
                            width: 6,
                            height: 6
                        });
                    }
                }, i * 120);
            }
            break;
            
        case 'spiralShot': // 나선 발사
            let spiralAngle = 0;
            for (let i = 0; i < 12; i++) {
                setTimeout(() => {
                    if (currentBoss) {
                        enemyBullets.push({
                            x: currentBoss.x + currentBoss.width / 2,
                            y: currentBoss.y + currentBoss.height / 2,
                            vx: Math.cos(spiralAngle) * 2.5,
                            vy: Math.sin(spiralAngle) * 2.5,
                            width: 7,
                            height: 7,
                            color: '#ff00ff'
                        });
                        spiralAngle += Math.PI / 5;
                    }
                }, i * 60);
            }
            break;
            
        case 'laserBeam': // 레이저 빔
            const beamWidth = 30;
            for (let i = 0; i < 10; i++) {
                enemyBullets.push({
                    x: boss.x + boss.width / 2 - beamWidth / 2 + Math.random() * beamWidth,
                    y: boss.y + boss.height,
                    vx: 0,
                    vy: 8,
                    width: 4,
                    height: 20,
                    color: '#ff0000'
                });
            }
            break;
            
        case 'waveShot': // 파동 발사
            for (let i = 0; i < canvas.width; i += 40) {
                enemyBullets.push({
                    x: i,
                    y: boss.y + boss.height,
                    vx: Math.sin(i * 0.1) * 2,
                    vy: 4,
                    width: 8,
                    height: 8,
                    color: '#00ffff'
                });
            }
            break;
            
        case 'teleportAttack': // 순간이동 공격
            createExplosion(boss.x + boss.width / 2, boss.y + boss.height / 2, 30);
            setTimeout(() => {
                if (currentBoss) {
                    currentBoss.x = player.x - currentBoss.width / 2;
                    currentBoss.y = player.y - 200;
                    createExplosion(currentBoss.x + currentBoss.width / 2, currentBoss.y + currentBoss.height / 2, 30);
                    // 원형 폭발
                    for (let i = 0; i < 16; i++) {
                        const angle = (Math.PI * 2 * i) / 16;
                        enemyBullets.push({
                            x: currentBoss.x + currentBoss.width / 2,
                            y: currentBoss.y + currentBoss.height / 2,
                            vx: Math.cos(angle) * 4,
                            vy: Math.sin(angle) * 4,
                            width: 10,
                            height: 10,
                            color: '#9900ff'
                        });
                    }
                }
            }, 500);
            break;
            
        case 'meteorShower': // 운석 낙하
            for (let i = 0; i < 20; i++) {
                setTimeout(() => {
                    enemyBullets.push({
                        x: Math.random() * canvas.width,
                        y: 0,
                        vx: (Math.random() - 0.5) * 2,
                        vy: 6 + Math.random() * 3,
                        width: 12,
                        height: 12,
                        color: '#ff6600'
                    });
                }, i * 150);
            }
            break;
            
        case 'ultimateAttack': // 최종 공격
            // 3단계 복합 공격
            setTimeout(() => {
                // 1단계: 원형 공격
                for (let i = 0; i < 20; i++) {
                    const angle = (Math.PI * 2 * i) / 20;
                    enemyBullets.push({
                        x: boss.x + boss.width / 2,
                        y: boss.y + boss.height / 2,
                        vx: Math.cos(angle) * 5,
                        vy: Math.sin(angle) * 5,
                        width: 12,
                        height: 12,
                        color: '#ff0000'
                    });
                }
            }, 0);
            
            setTimeout(() => {
                // 2단계: 추적탄
                for (let i = 0; i < 10; i++) {
                    const dx = player.x - boss.x;
                    const dy = player.y - boss.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    enemyBullets.push({
                        x: boss.x + boss.width / 2,
                        y: boss.y + boss.height / 2,
                        vx: (dx / dist) * 6,
                        vy: (dy / dist) * 6,
                        width: 10,
                        height: 10,
                        color: '#ffff00'
                    });
                }
            }, 300);
            
            setTimeout(() => {
                // 3단계: 레이저 벽
                for (let i = 0; i < 15; i++) {
                    enemyBullets.push({
                        x: boss.x + boss.width / 2,
                        y: boss.y + boss.height,
                        vx: 0,
                        vy: 10,
                        width: 6,
                        height: 30,
                        color: '#ffffff'
                    });
                }
            }, 600);
            break;
    }
}

// 보스 업데이트
function updateBoss() {
    if (!currentBoss) return;
    
    updateBossMovement(currentBoss);
    bossAttack(currentBoss);
    
    // 보스 상태 메시지 동적 업데이트
    updateBossStatusMessage();
    
    // 플레이어와 충돌 체크
    if (checkCollision(player, currentBoss)) {
        if (onPlayerDamage(20)) {
            // 플레이어를 밀어냄
            player.x = canvas.width / 2;
            player.y = canvas.height - 100;
        }
    }
}

// 보스 그리기
function drawBoss() {
    if (!currentBoss) return;
    
    const boss = currentBoss;
    
    ctx.save();
    
    // 그림자/외광
    ctx.shadowBlur = 30;
    ctx.shadowColor = boss.glowColor || boss.color;
    
    // 보스 본체
    if (boss.glowColor) {
        // 최종 보스는 검은색 + 빨간 외광
        const gradient = ctx.createRadialGradient(
            boss.x + boss.width / 2, 
            boss.y + boss.height / 2, 
            0,
            boss.x + boss.width / 2, 
            boss.y + boss.height / 2, 
            boss.width / 2
        );
        gradient.addColorStop(0, '#330000');
        gradient.addColorStop(0.5, '#000000');
        gradient.addColorStop(1, '#ff0000');
        ctx.fillStyle = gradient;
    } else {
        ctx.fillStyle = boss.color;
    }
    
    // 복잡한 형태
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
        const angle = (Math.PI * 2 * i) / 6 + boss.time;
        const radius = boss.width / 2;
        const x = boss.x + boss.width / 2 + Math.cos(angle) * radius;
        const y = boss.y + boss.height / 2 + Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    
    // 중앙 코어
    ctx.fillStyle = boss.enraged ? '#ff0000' : '#ffffff';
    ctx.beginPath();
    ctx.arc(boss.x + boss.width / 2, boss.y + boss.height / 2, boss.width / 4, 0, Math.PI * 2);
    ctx.fill();
    
    // 회전하는 링
    ctx.strokeStyle = boss.enraged ? '#ff0000' : boss.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(boss.x + boss.width / 2, boss.y + boss.height / 2, boss.width / 3, boss.time, boss.time + Math.PI);
    ctx.stroke();
    
    ctx.shadowBlur = 0;
    ctx.restore();
    
    // 체력바
    drawBossHealthBar();
}

// 보스 체력바
function drawBossHealthBar() {
    if (!currentBoss) return;
    
    const barWidth = canvas.width - 100;
    const barHeight = 25;
    const barX = 50;
    const barY = 30;
    
    // 배경
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(barX - 5, barY - 5, barWidth + 10, barHeight + 10);
    
    // 체력바 배경
    ctx.fillStyle = '#330000';
    ctx.fillRect(barX, barY, barWidth, barHeight);
    
    // 체력바
    const healthPercent = currentBoss.health / currentBoss.maxHealth;
    const healthBarWidth = barWidth * healthPercent;
    
    const gradient = ctx.createLinearGradient(barX, 0, barX + healthBarWidth, 0);
    if (healthPercent > 0.6) {
        gradient.addColorStop(0, '#00ff00');
        gradient.addColorStop(1, '#ffff00');
    } else if (healthPercent > 0.3) {
        gradient.addColorStop(0, '#ffff00');
        gradient.addColorStop(1, '#ff6600');
    } else {
        gradient.addColorStop(0, '#ff6600');
        gradient.addColorStop(1, '#ff0000');
    }
    
    ctx.fillStyle = gradient;
    ctx.fillRect(barX, barY, healthBarWidth, barHeight);
    
    // 테두리
    ctx.strokeStyle = currentBoss.enraged ? '#ff0000' : '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barY, barWidth, barHeight);
    
    // 보스 이름 및 체력 텍스트 (현재체력/최대체력 순서)
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(
        `${currentBoss.name} ${currentBoss.enraged ? '(분노!)' : ''} - ${Math.ceil(currentBoss.health)} / ${currentBoss.maxHealth}`, 
        canvas.width / 2, 
        barY - 10
    );
}

// 적 생성 (시간 기반)
function spawnEnemy() {
    if (normalEnemiesDisabled) return; // 보스전 중에는 일반 적 생성 안함
    if (!gameActive) return;
    
    const currentTime = Date.now();
    
    // 시간 기반 스폰 (약간의 랜덤성 포함)
    const randomVariation = (Math.random() - 0.5) * 200; // ±100ms 변동
    if (currentTime - lastEnemySpawn >= enemySpawnInterval + randomVariation) {
        lastEnemySpawn = currentTime;
        const enemyType = Math.random() < 0.5 ? 'straight' : 'diagonal';
        
        const enemy = {
            x: Math.random() * (canvas.width - 40) + 20,
            y: -30,
            width: 40,
            height: 30,
            speed: Math.random() * 1.5 + 1,
            health: 2,
            color: `hsl(${Math.random() * 360}, 100%, 50%)`,
            shootTimer: Math.random() * 100,
            type: enemyType
        };
        
        // 사선형 적의 경우 방향 설정
        if (enemyType === 'diagonal') {
            enemy.horizontalSpeed = (Math.random() - 0.5) * 2; // -1 ~ 1
            enemy.color = '#ff00ff'; // 보라색으로 구분
        }
        
        enemies.push(enemy);
    }
}

// 적 이동 및 공격
function updateEnemies() {
    enemies.forEach((enemy, index) => {
        // 적 타입에 따른 이동
        if (enemy.type === 'straight') {
            // 직선형: 플레이어를 향해 천천히 이동
            const dx = player.x - enemy.x;
            const dy = player.y - enemy.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            enemy.x += (dx / distance) * enemy.speed * 0.3;
            enemy.y += enemy.speed;
        } else if (enemy.type === 'diagonal') {
            // 사선형: 대각선으로 이동
            enemy.x += enemy.horizontalSpeed * enemy.speed * 0.5;
            enemy.y += enemy.speed;
            
            // 화면 가장자리에 닿으면 방향 반전
            if (enemy.x < 20 || enemy.x > canvas.width - 20) {
                enemy.horizontalSpeed *= -1;
            }
        }
        
        // 적 발사 (빈도 0.8배 = 0.02 * 0.8 = 0.016)
        enemy.shootTimer++;
        if (enemy.shootTimer > 60 && Math.random() < 0.016) {
            enemyBullets.push({
                x: enemy.x,
                y: enemy.y + enemy.height,
                width: 4,
                height: 10,
                speed: 4,
                color: '#ff0000'
            });
            enemy.shootTimer = 0;
        }
        
        // 화면 밖으로 나간 적 제거
        if (enemy.y > canvas.height + 50 || enemy.x < -50 || enemy.x > canvas.width + 50) {
            enemies.splice(index, 1);
        }
        
        // 플레이어와 충돌 체크
        if (checkCollision(player, enemy)) {
            // 갓모드/무적 모드 체크 (안전한 방식)
            const isGodMode = window.godMode || false;
            const isInvincible = window.invincibleMode || false;
            
            if (!isGodMode && !isInvincible) {
                onPlayerDamage(20); // 올바른 피격 처리 (무적 시스템 포함)
            }
            enemies.splice(index, 1);
        }
    });
}

// 총알 업데이트
function updateBullets() {
    // 플레이어 총알 (역순으로 순회하여 splice 문제 방지)
    for (let bIndex = playerBullets.length - 1; bIndex >= 0; bIndex--) {
        const bullet = playerBullets[bIndex];
        
        // 총알 이동
        if (bullet.vx) bullet.x += bullet.vx;
        if (bullet.vy) bullet.y += bullet.vy;
        else bullet.y -= bullet.speed;
        
        // 화면 밖으로 나간 총알 제거
        if (bullet.y < -bullet.height || bullet.x < 0 || bullet.x > canvas.width) {
            playerBullets.splice(bIndex, 1);
            continue;
        }
        
        let bulletRemoved = false;
        
        // 보스와 충돌 체크
        if (currentBoss) {
            // 디버깅: 처음 몇 개 총알만 체크 로그 출력
            if (bIndex < 3 && playerBullets.length < 10) {
                console.log(`🎯 충돌 체크 중... 총알 #${bIndex}: (${bullet.x.toFixed(0)}, ${bullet.y.toFixed(0)}), 보스: (${currentBoss.x.toFixed(0)}, ${currentBoss.y.toFixed(0)})`);
            }
            
            const bossCollision = checkBossBulletCollision(bullet, currentBoss);
            
            if (bossCollision) {
                const damage = bullet.damage || 1;
                currentBoss.health -= damage;
                console.log(`🎯 보스 피격! ${currentBoss.name} 체력: ${currentBoss.health}/${currentBoss.maxHealth} (데미지: -${damage})`);
                
                // 폭발 효과
                if (bullet.explosive) {
                    createExplosion(bullet.x, bullet.y, bullet.explosionRadius);
                }
                
                playerBullets.splice(bIndex, 1);
                bulletRemoved = true;
            }
        }
        
        // 보스 처치 체크
        if (bulletRemoved && currentBoss && currentBoss.health <= 0) {
            const bossScore = 500 * (currentBoss.stage || 1);
            score += bossScore;
            
            createExplosion(currentBoss.x + currentBoss.width / 2, currentBoss.y + currentBoss.height / 2, currentBoss.width);
            playExplosionSound();
            addTerminalLine && addTerminalLine(`💥 보스 처치! ${currentBoss.name} +${bossScore}점`, 'terminalSuccess');
            
            // 보스 상태 UI 숨기기
            hideBossStatus();
            
            // 최종 보스 처치 시 게임 승리
            if (currentBoss.isFinalBoss) {
                currentBoss = null;
                bossActive = false;
                normalEnemiesDisabled = false;
                triggerFinalBossDefeatEffect(); // 극적 효과 후 승리 화면 표시
            } else {
                // 다음 스테이지로
                const defeatedStage = currentBoss.stage;
                
                currentBoss = null;
                bossActive = false;
                normalEnemiesDisabled = false;
                
                // 스테이지 증가
                currentStage = defeatedStage + 1;
                
                // 스테이지 시작 점수 리셋 (새 스테이지에서 다시 점수 축적)
                stageStartScore = score;
                stageStartTime = Date.now(); // 새 스테이지 시작 시간 기록
                
                // 폭탄 3개로 리셋
                bombs = 3;
                
                // 스테이지별 난이도 증가 적용
                applyStageDifficulty();
                
                // UI 즉시 업데이트
                const stageNumberElement = document.querySelector('#stageNumber');
                if (stageNumberElement) {
                    stageNumberElement.textContent = currentStage;
                }
                
                addTerminalLine && addTerminalLine(`🎊 스테이지 ${currentStage} 시작!`, 'terminalSuccess');
                updateUI(); // 스테이지 번호 업데이트
            }
            
            continue;
        }
        
        // 일반 적과 충돌 체크 (보스가 없거나 보스에 맞지 않았을 때만)
        if (!bulletRemoved) {
            for (let eIndex = enemies.length - 1; eIndex >= 0; eIndex--) {
                const enemy = enemies[eIndex];
                if (checkCollision(bullet, enemy)) {
                    const damage = bullet.damage || 1;
                    enemy.health -= damage;
                    
                    // 폭발 효과
                    if (bullet.explosive) {
                        createExplosion(bullet.x, bullet.y, bullet.explosionRadius);
                        // 주변 적에게도 피해
                        for (let nearIndex = enemies.length - 1; nearIndex >= 0; nearIndex--) {
                            if (nearIndex !== eIndex) {
                                const nearEnemy = enemies[nearIndex];
                                const dx = nearEnemy.x - bullet.x;
                                const dy = nearEnemy.y - bullet.y;
                                const dist = Math.sqrt(dx * dx + dy * dy);
                                if (dist < bullet.explosionRadius) {
                                    nearEnemy.health -= Math.ceil(damage / 2);
                                    if (nearEnemy.health <= 0) {
                                        enemies.splice(nearIndex, 1);
                                        score += 10;
                                        playExplosionSound();
                                        if (nearIndex < eIndex) eIndex--;
                                    }
                                }
                            }
                        }
                    }
                    
                    playerBullets.splice(bIndex, 1);
                    bulletRemoved = true;
                    
                    if (enemy.health <= 0) {
                        enemies.splice(eIndex, 1);
                        score += 10;
                        playExplosionSound();
                        // 더 큰 폭발 효과
                        createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, 35);
                        updateUI();
                    }
                    break;
                }
            }
        }
    }
    
    // 적 총알 (역순으로 순회)
    for (let index = enemyBullets.length - 1; index >= 0; index--) {
        const bullet = enemyBullets[index];
        
        // 총알 이동
        if (bullet.vx !== undefined) bullet.x += bullet.vx;
        if (bullet.vy !== undefined) bullet.y += bullet.vy;
        else bullet.y += bullet.speed || 5;
        
        // 화면 밖으로 나간 총알 제거
        if (bullet.y > canvas.height || bullet.y < -50 || bullet.x < -50 || bullet.x > canvas.width + 50) {
            enemyBullets.splice(index, 1);
            continue;
        }
        
        // 플레이어와 충돌 체크 (갓모드/무적 모드가 아닐 때만)
        if (checkCollision(bullet, player)) {
            if (!godMode && !invincibleMode) {
                onPlayerDamage(10);
            }
            enemyBullets.splice(index, 1);
        }
    }
}

// 충돌 체크
function checkCollision(obj1, obj2) {
    // 더 정확한 충돌 감지를 위해 객체의 실제 위치와 크기 사용
    const obj1Width = obj1.width || 20;
    const obj1Height = obj1.height || 20;
    const obj2Width = obj2.width || 20;
    const obj2Height = obj2.height || 20;
    
    return obj1.x < obj2.x + obj2Width &&
           obj1.x + obj1Width > obj2.x &&
           obj1.y < obj2.y + obj2Height &&
           obj1.y + obj1Height > obj2.y;
}

// 보스와 총알의 충돌 체크
function checkBossBulletCollision(bullet, boss) {
    // 보스는 육각형 모양이므로 원형 충돌 감지 사용
    // 보스 중심점 계산
    const bossCenterX = boss.x + boss.width / 2;
    const bossCenterY = boss.y + boss.height / 2;
    const bossRadius = boss.width / 2; // 육각형의 반지름
    
    // 총알 중심점 계산
    const bulletWidth = bullet.width || 5;
    const bulletHeight = bullet.height || 10;
    const bulletCenterX = bullet.x + bulletWidth / 2;
    const bulletCenterY = bullet.y + bulletHeight / 2;
    
    // 중심점 간 거리 계산
    const dx = bulletCenterX - bossCenterX;
    const dy = bulletCenterY - bossCenterY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    // 총알 반지름 (더 큰 값 사용하여 충돌 감지 향상)
    const bulletRadius = Math.max(bulletWidth, bulletHeight) / 2;
    
    // 원형 충돌 감지: 거리가 두 반지름의 합보다 작으면 충돌
    const isColliding = distance < (bossRadius + bulletRadius);
    
    // 디버깅: 충돌 발생 시 로그 출력
    if (isColliding) {
        console.log(`✅ 보스 충돌! 거리: ${distance.toFixed(1)}, 임계값: ${(bossRadius + bulletRadius).toFixed(1)}, 총알: (${bullet.x.toFixed(0)}, ${bullet.y.toFixed(0)}), 보스: (${boss.x.toFixed(0)}, ${boss.y.toFixed(0)})`);
    }
    
    return isColliding;
}

// 배경 업데이트
function updateBackground() {
    // 별 이동
    stars.forEach(star => {
        star.y += star.speed;
        if (star.y > canvas.height) {
            star.y = 0;
            star.x = Math.random() * canvas.width;
        }
    });
    
    // 행성 이동
    planets.forEach(planet => {
        planet.y += planet.speed;
        if (planet.y > canvas.height + planet.size) {
            planet.y = -planet.size;
            planet.x = Math.random() * canvas.width;
        }
    });
}

// 총알 그리기
function drawBullets() {
    // 플레이어 총알
    playerBullets.forEach(bullet => {
        ctx.fillStyle = bullet.color || '#ffff00';
        ctx.fillRect(bullet.x - 2, bullet.y, bullet.width, bullet.height);
        // 총알 빛 효과
        ctx.shadowBlur = 10;
        ctx.shadowColor = bullet.color || '#ffff00';
        ctx.fillRect(bullet.x - 2, bullet.y, bullet.width, bullet.height);
        ctx.shadowBlur = 0;
    });
    
    // 적 총알
    enemyBullets.forEach(bullet => {
        ctx.fillStyle = bullet.color || '#ff0000';
        ctx.shadowBlur = 10;
        ctx.shadowColor = bullet.color || '#ff0000';
        ctx.fillRect(bullet.x - bullet.width / 2, bullet.y - bullet.height / 2, bullet.width, bullet.height);
        ctx.shadowBlur = 0;
    });
}

// UI 업데이트
function updateUI() {
    // 갓모드 체크 (안전한 방식)
    try {
        if (window.godMode && health < 9999) {
            health = 9999;
        }
    } catch (e) {
        // godMode 미정의 시 무시
    }
    
    // 새로운 UI 구조에 맞게 업데이트
    const scoreValue = document.querySelector('#score .stat-value');
    const healthValue = document.querySelector('#health .stat-value');
    const bombsValue = document.querySelector('#bombs .stat-value');
    const coinsValue = document.querySelector('#coins .stat-value');
    const stageNumber = document.querySelector('#stageNumber');
    
    // 200점마다 5코인 지급 (수정된 로직)
    const currentTier = Math.floor(score / 200);
    const previousTier = Math.floor(lastCoinScore / 200);
    
    if (currentTier > previousTier) {
        const earnedCoins = (currentTier - previousTier) * 5;
        coins += earnedCoins;
        console.log(`💰 [코인 획득] 점수: ${score}, 코인 +${earnedCoins}, 총 코인: ${coins}`);
        addTerminalLine && addTerminalLine(`💰 +${earnedCoins} 코인 획득! (총 ${coins}코인)`, 'terminalSuccess');
    }
    
    lastCoinScore = score;
    
    // UI 실시간 업데이트 (코인 증가 후 반영)
    if (scoreValue) scoreValue.textContent = score;
    if (healthValue) healthValue.textContent = health;
    if (bombsValue) bombsValue.textContent = bombs;
    if (coinsValue) {
        coinsValue.textContent = coins;
        // 디버깅: 코인 UI 업데이트 확인
        if (score > 0 && score % 200 < 10) { // 200점 근처에서만 로그
            console.log(`🔄 [UI 업데이트] 코인 UI 반영: ${coins}`);
        }
    }
    if (stageNumber) stageNumber.textContent = currentStage;
}

// 게임 오버
function gameOver() {
    gameActive = false;
    stopBackgroundMusic();
    
    // 게임 컨트롤 버튼 숨김
    const gameControls = document.querySelector('.game-controls');
    if (gameControls) {
        gameControls.classList.remove('active');
    }
    
    // 보스 상태 UI 숨김
    hideBossStatus();
    
    console.log(`[gameOver] 게임 종료 - 최종 점수: ${score}, 획득 코인: ${coins}`);
    
    // 게임 오버 화면 표시
    document.getElementById('gameOver').classList.remove('hidden');
    document.getElementById('finalScore').textContent = score;
}


// 게임 시작 함수
function startGame(selectedDifficulty) {
    console.log('[startGame] 호출됨, 난이도:', selectedDifficulty);
    // 난이도 설정
    if (selectedDifficulty) {
        setDifficulty(selectedDifficulty);
    }
    
    // 시작 화면 숨기고 스토리 표시
    document.getElementById('startScreen').classList.add('hidden');
    console.log('[startGame] 시작 화면 숨김, 스토리 표시 시작');
    showStoryIntro();
}

// 실제 게임 시작 (스토리 후)
function actuallyStartGame() {
    gameActive = true;
    gameStarted = true;
    gameStartTime = Date.now();
    stageStartTime = Date.now(); // 스테이지 시작 시간 초기화
    lastPowerUpSpawn = Date.now();
    lastHealthItemSpawn = Date.now();
    lastEnemySpawn = Date.now(); // 적 생성 타이머 초기화
    
    // 게임 변수 완전 초기화
    score = 0;
    health = 100;
    weaponLevel = 1;
    satellites = [];
    bombs = 3; // 폭탄 3개로 리셋
    currentStage = 1;
    currentBoss = null;
    bossActive = false;
    defeatedBosses = [];
    normalEnemiesDisabled = false;
    enemySpeedMultiplier = 1.0;
    
    // 코인 시스템 초기화
    coins = 0; // 코인 0으로 리셋
    lastCoinScore = 0;
    
    // 우주선 초기화 (기본 우주선만 보유)
    currentShip = 'red';
    ownedShips = ['red'];
    localStorage.removeItem('spaceGameCurrentShip');
    localStorage.removeItem('spaceGameOwnedShips');
    
    // 배열 초기화
    playerBullets = [];
    enemies = [];
    enemyBullets = [];
    powerUps = [];
    healthItems = [];
    explosions = [];
    floatingNumbers = [];
    
    // 플레이어 위치 초기화
    player.x = canvas.width / 2;
    player.y = canvas.height - 80;
    player.rotation = 0;
    
    // 부스터 초기화
    boosterActive = false;
    boosterGauge = 100;
    
    // 난이도 적용
    applyStageDifficulty();
    
    console.log(`[actuallyStartGame] 게임 완전 초기화 - 점수: ${score}, 체력: ${health}, 코인: ${coins}, 폭탄: ${bombs}`);
    
    // UI 업데이트
    updateUI();
    updateShopUI(); // 우주선 상점 UI 업데이트 추가
    
    // 게임 컨트롤 버튼 표시
    const gameControls = document.querySelector('.game-controls');
    if (gameControls) {
        gameControls.classList.add('active');
    }
    
    // 오디오 초기화 및 배경음악 시작
    initAudio();
    startBackgroundMusic();
}

// 승리 화면 표시
function showVictoryScreen() {
    gameActive = false;
    
    // 게임 컨트롤 버튼 숨김
    const gameControls = document.querySelector('.game-controls');
    if (gameControls) {
        gameControls.classList.remove('active');
    }
    
    // 보스 상태 UI 숨김
    hideBossStatus();
    
    // 배경음악 정지
    stopBackgroundMusic();
    
    // 최종 점수와 코인을 전역 변수에 저장 (모달에서 사용)
    window.victoryScore = score;
    window.victoryCoins = Math.floor(score / 200) * 5;
    
    console.log('🏆 게임 승리! 최종 점수:', score);
    
    // 스토리 아웃트로 표시
    showStoryOutro();
}

// 처음으로 돌아가기
function goToHome() {
    // 게임 정지
    gameActive = false;
    gameStarted = false;
    
    // 게임 컨트롤 버튼 숨김
    const gameControls = document.querySelector('.game-controls');
    if (gameControls) {
        gameControls.classList.remove('active');
    }
    
    // 배경음악 정지
    stopBackgroundMusic();
    
    // 게임 상태 완전 리셋
    score = 0;
    health = 100;
    weaponLevel = 1;
    satellites = [];
    enemySpeedMultiplier = 1.0;
    currentBoss = null;
    bossActive = false;
    defeatedBosses = [];
    normalEnemiesDisabled = false;
    lastCoinScore = 0;
    player.x = canvas.width / 2;
    player.y = canvas.height - 80;
    player.rotation = 0;
    playerBullets = [];
    enemies = [];
    enemyBullets = [];
    powerUps = [];
    healthItems = [];
    explosions = [];
    floatingNumbers = []; // 플로팅 숫자 초기화
    boosterActive = false;
    boosterGauge = 100;
    
    // 코인 및 폭탄 리셋
    coins = 0;
    bombs = 3;
    
    // 우주선 초기화 (기본 우주선만 보유)
    currentShip = 'red';
    ownedShips = ['red'];
    localStorage.removeItem('spaceGameCurrentShip');
    localStorage.removeItem('spaceGameOwnedShips');
    
    // 플레이어 이름 초기화
    localStorage.removeItem('lastPlayerName');
    
    console.log(`[goToHome] 게임 상태 완전 리셋 (우주선 + 이름 포함)`);
    
    // 스테이지 초기화
    currentStage = 1;
    stageStartScore = 0;
    stageStartTime = 0; // 스테이지 시작 시간 초기화
    defeatedBosses = [];
    
    // 보스 상태 UI 숨김
    hideBossStatus();
    
    // 스테이지 표시 UI 업데이트
    const stageNumberElement = document.querySelector('#stageNumber');
    if (stageNumberElement) {
        stageNumberElement.textContent = '1';
    }
    
    // 일시정지 상태 해제
    gamePaused = false;
    
    // 모든 오버레이 숨기기
    document.getElementById('pauseOverlay').classList.add('hidden');
    const gameOverScreen = document.getElementById('gameOverScreen');
    if (gameOverScreen) gameOverScreen.classList.add('hidden');
    document.getElementById('restartModal').classList.add('hidden');
    document.getElementById('countdownOverlay').classList.add('hidden');
    document.getElementById('victoryScreen').classList.add('hidden');
    document.getElementById('storyIntro').classList.add('hidden');
    document.getElementById('storyOutro').classList.add('hidden');
    const victoryModal = document.getElementById('victoryModal');
    if (victoryModal) {
        victoryModal.classList.remove('show');
        victoryModal.classList.add('hidden');
    }
    
    // UI 업데이트
    updateUI();
    updateShopUI(); // 우주선 상점 UI 업데이트 추가
    
    // 코인 UI 명시적 업데이트
    const coinsValueElement = document.querySelector('#coins .stat-value');
    if (coinsValueElement) {
        coinsValueElement.textContent = coins;
        console.log(`[goToHome UI 업데이트] 코인 UI: ${coins}`);
    }
    
    // 시작 화면 표시
    document.getElementById('startScreen').classList.remove('hidden');
}

// 재시작 확인 모달 표시
function confirmRestart() {
    document.getElementById('restartModal').classList.remove('hidden');
}

// 재시작 모달 닫기
function closeRestartModal() {
    document.getElementById('restartModal').classList.add('hidden');
}

// 카운트다운 시작 후 재시작
function startRestartCountdown() {
    // 모든 모달 숨기기
    closeRestartModal();
    document.getElementById('victoryScreen').classList.add('hidden');
    document.getElementById('pauseOverlay').classList.add('hidden');
    
    const countdownOverlay = document.getElementById('countdownOverlay');
    const countdownNumber = document.getElementById('countdownNumber');
    
    countdownOverlay.classList.remove('hidden');
    
    let count = 3;
    countdownNumber.textContent = count;
    
    const countInterval = setInterval(() => {
        count--;
        if (count > 0) {
            countdownNumber.textContent = count;
            // 애니메이션 재시작을 위해 클래스 제거 후 재추가
            countdownNumber.style.animation = 'none';
            setTimeout(() => {
                countdownNumber.style.animation = 'countdownPulse 1s ease-in-out';
            }, 10);
        } else {
            clearInterval(countInterval);
            countdownOverlay.classList.add('hidden');
            restartGame();
        }
    }, 1000);
}

// 게임 재시작
function restartGame() {
    gameActive = true;
    gameStarted = true;
    gameStartTime = Date.now();
    score = 0;
    health = 100;
    weaponLevel = 1;
    satellites = [];
    enemySpeedMultiplier = 1.0;
    currentBoss = null;
    bossActive = false;
    defeatedBosses = [];
    normalEnemiesDisabled = false;
    lastCoinScore = 0;
    player.x = canvas.width / 2;
    player.y = canvas.height - 80;
    player.rotation = 0; // 회전 초기화
    playerBullets = [];
    enemies = [];
    enemyBullets = [];
    powerUps = [];
    healthItems = [];
    explosions = [];
    floatingNumbers = []; // 플로팅 숫자 초기화
    boosterActive = false;
    boosterGauge = 100;
    lastPowerUpSpawn = Date.now();
    lastHealthItemSpawn = Date.now();
    lastEnemySpawn = Date.now(); // 적 생성 타이머 초기화
    
    // 스테이지 및 폭탄 초기화
    currentStage = 1;
    stageStartScore = 0;
    stageStartTime = Date.now(); // 스테이지 시작 시간 초기화
    defeatedBosses = [];
    bombs = 3;
    
    // 보스 상태 UI 숨김
    hideBossStatus();
    
    // 스테이지 표시 UI 업데이트
    const stageNumberElement = document.querySelector('#stageNumber');
    if (stageNumberElement) {
        stageNumberElement.textContent = '1';
    }
    
    // 코인 리셋
    coins = 0;
    
    // 우주선 초기화 (기본 우주선만 보유)
    currentShip = 'red';
    ownedShips = ['red'];
    localStorage.removeItem('spaceGameCurrentShip');
    localStorage.removeItem('spaceGameOwnedShips');
    
    // 플레이어 이름 초기화
    localStorage.removeItem('lastPlayerName');
    
    console.log(`[restartGame] 게임 재시작 - 코인: ${coins}, 폭탄: ${bombs}, 우주선: ${currentShip}`);
    
    // UI 업데이트
    updateUI();
    
    // 게임 컨트롤 버튼 표시 (재시작이므로)
    const gameControls = document.querySelector('.game-controls');
    if (gameControls) {
        gameControls.classList.add('active');
    }
    
    // 난이도를 기본값으로 재설정
    setDifficulty(difficulty);
    
    document.getElementById('gameOver').classList.add('hidden');
    document.getElementById('pauseOverlay').classList.add('hidden');
    document.getElementById('victoryScreen').classList.add('hidden');
    document.getElementById('storyIntro').classList.add('hidden');
    document.getElementById('storyOutro').classList.add('hidden');
    const victoryModal = document.getElementById('victoryModal');
    if (victoryModal) {
        victoryModal.classList.remove('show');
        victoryModal.classList.add('hidden');
    }
    updateUI();
    updateShopUI(); // 우주선 상점 UI 업데이트 추가
    
    // 배경음악 재시작
    stopBackgroundMusic();
    setTimeout(() => startBackgroundMusic(), 100);
}

// 부스터 게이지 그리기
function drawBoosterGauge() {
    const gaugeX = canvas.width - 60;
    const gaugeY = canvas.height - 180;
    const gaugeWidth = 35;
    const gaugeHeight = 140;
    
    // 게이지 배경
    ctx.fillStyle = 'rgba(10, 20, 60, 0.9)';
    ctx.fillRect(gaugeX, gaugeY, gaugeWidth, gaugeHeight);
    ctx.strokeStyle = '#00d4ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(gaugeX, gaugeY, gaugeWidth, gaugeHeight);
    
    // 게이지 채우기
    const fillHeight = (boosterGauge / maxBoosterGauge) * gaugeHeight;
    const gradient = ctx.createLinearGradient(gaugeX, gaugeY + gaugeHeight, gaugeX, gaugeY);
    gradient.addColorStop(0, '#ffaa00');
    gradient.addColorStop(0.5, '#ffff00');
    gradient.addColorStop(1, '#00ff88');
    ctx.fillStyle = gradient;
    ctx.fillRect(gaugeX + 3, gaugeY + gaugeHeight - fillHeight - 3, gaugeWidth - 6, fillHeight);
    
    // 부스터 텍스트
    ctx.fillStyle = '#00d4ff';
    ctx.font = 'bold 13px Pretendard, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#00d4ff';
    ctx.fillText('BOOST', gaugeX + gaugeWidth / 2, gaugeY - 8);
    ctx.shadowBlur = 0;
    
    // 퍼센트 표시
    ctx.fillStyle = boosterGauge > 30 ? '#00ff88' : '#ff4444';
    ctx.font = 'bold 11px Pretendard, sans-serif';
    ctx.fillText(`${Math.round(boosterGauge)}%`, gaugeX + gaugeWidth / 2, gaugeY + gaugeHeight + 18);
}

// 무기 레벨 표시
function drawWeaponLevel() {
    const satelliteCount = satellites.length;
    
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px Pretendard, sans-serif';
    ctx.textAlign = 'right';
    ctx.shadowBlur = 6;
    ctx.shadowColor = '#00d4ff';
    ctx.fillText(`무기 Lv.${weaponLevel}`, canvas.width - 80, canvas.height - 30);
    
    // 위성 표시
    if (satelliteCount > 0) {
        ctx.fillStyle = '#00ff88';
        ctx.font = 'bold 13px Pretendard, sans-serif';
        ctx.shadowBlur = 6;
        ctx.shadowColor = '#00ff88';
        ctx.fillText(`🛰️ 위성 ×${satelliteCount}`, canvas.width - 80, canvas.height - 10);
        ctx.shadowBlur = 0;
    }
}

// ========== 새로운 게임 기능들 ==========

// 폭탄 사용 함수
function useBomb() {
    if (bombs <= 0 || bombCooldown || !gameActive || gamePaused) return;
    
    bombs--;
    bombCooldown = true;
    
    // 즉시 UI 업데이트 (폭탄 개수 표시)
    const bombsValue = document.querySelector('#bombs .stat-value');
    if (bombsValue) {
        bombsValue.textContent = bombs;
        // 플로팅 숫자 생성 (폭탄 UI 위치에서)
        createFloatingNumber(bombs, 80, 650);
    }
    
    // 화면의 모든 적과 적 총알 제거
    enemies.forEach(enemy => {
        createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, 50);
        score += 10;
    });
    enemies = [];
    enemyBullets = [];
    
    // 보스에게 큰 데미지
    if (currentBoss) {
        currentBoss.health -= 100;
        createExplosion(currentBoss.x + currentBoss.width / 2, currentBoss.y + currentBoss.height / 2, 80);
        
        if (currentBoss.health <= 0) {
            const bossScore = 200;
            score += bossScore;
            createExplosion(currentBoss.x + currentBoss.width / 2, currentBoss.y + currentBoss.height / 2, currentBoss.width);
            addTerminalLine && addTerminalLine(`보스 처치! +${bossScore}점`, 'terminalSuccess');
            currentBoss = null;
            bossActive = false;
            normalEnemiesDisabled = false;
        }
    }
    
    playExplosionSound();
    screenShake = 20;
    updateUI(); // 폭탄 사용 후 UI 업데이트
    
    // 쿨다운 해제
    setTimeout(() => {
        bombCooldown = false;
    }, bombCooldownTime);
}

// 플로팅 숫자 생성 함수
function createFloatingNumber(number, x, y) {
    floatingNumbers.push({
        text: number,
        x: x,
        y: y,
        life: 60, // 프레임 단위 (약 1초)
        maxLife: 60,
        color: '#ff6600'
    });
}

// 플로팅 숫자 업데이트
function updateFloatingNumbers() {
    for (let i = floatingNumbers.length - 1; i >= 0; i--) {
        const num = floatingNumbers[i];
        num.life--;
        num.y -= 2; // 위로 올라감
        
        if (num.life <= 0) {
            floatingNumbers.splice(i, 1);
        }
    }
}

// 플로팅 숫자 그리기
function drawFloatingNumbers() {
    floatingNumbers.forEach(num => {
        const alpha = num.life / num.maxLife; // 페이드 아웃 효과
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = num.color;
        ctx.font = 'bold 24px Arial';
        ctx.textAlign = 'center';
        ctx.shadowBlur = 8;
        ctx.shadowColor = num.color;
        ctx.fillText(num.text, num.x, num.y);
        ctx.restore();
    });
}

// 일시정지 토글
function togglePause() {
    if (!gameActive) return;
    
    gamePaused = !gamePaused;
    
    const pauseOverlay = document.getElementById('pauseOverlay');
    if (gamePaused) {
        pauseOverlay.style.display = 'flex';
    } else {
        pauseOverlay.style.display = 'none';
    }
}

// 일시정지에서 재시작 (카운트다운 포함)
function resumeFromPause() {
    const pauseOverlay = document.getElementById('pauseOverlay');
    pauseOverlay.style.display = 'none';
    
    // 카운트다운 시작
    const countdownOverlay = document.getElementById('countdownOverlay');
    const countdownNumber = document.getElementById('countdownNumber');
    
    countdownOverlay.classList.remove('hidden');
    
    let count = 3;
    countdownNumber.textContent = count;
    
    const countInterval = setInterval(() => {
        count--;
        if (count > 0) {
            countdownNumber.textContent = count;
            countdownNumber.style.animation = 'none';
            setTimeout(() => {
                countdownNumber.style.animation = 'countdownPulse 1s ease-in-out';
            }, 10);
        } else {
            clearInterval(countInterval);
            countdownOverlay.classList.add('hidden');
            gamePaused = false;
        }
    }, 1000);
}

// 보스 미사일 발사
function bossShoot(boss) {
    const bulletSpeed = 4;
    const bulletSize = 8;
    
    // 플레이어를 향해 3발 발사
    for (let i = -1; i <= 1; i++) {
        const angle = Math.atan2(player.y - boss.y, player.x - boss.x) + (i * 0.3);
        
        enemyBullets.push({
            x: boss.x + boss.width / 2,
            y: boss.y + boss.height / 2,
            width: bulletSize,
            height: bulletSize,
            vx: Math.cos(angle) * bulletSpeed,
            vy: Math.sin(angle) * bulletSpeed,
            color: boss.color || '#00ff88'
        });
    }
}

// 메인 게임 루프
function gameLoop() {
    // 일시정지 중이면 게임 로직 업데이트 안 함
    if (gamePaused) {
        requestAnimationFrame(gameLoop);
        return;
    }
    // 캠버스 클리어
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 화면 흔들림 업데이트
    updateScreenShake();
    updateDamageFlash();
    
    // 화면 흔들림 적용
    ctx.save();
    if (screenShake > 0) {
        const shakeX = (Math.random() - 0.5) * screenShake;
        const shakeY = (Math.random() - 0.5) * screenShake;
        ctx.translate(shakeX, shakeY);
    }
    
    // 배경 항상 그리기
    drawStars();
    drawPlanets();
    updateBackground();
    
    if (gameActive) {
        // 20초마다 적 속도 1.1배 증가
        const elapsedTime = (Date.now() - gameStartTime) / 1000;
        const speedTier = Math.floor(elapsedTime / 20);
        enemySpeedMultiplier = Math.pow(1.1, speedTier);
        
        // 플레이어 업데이트
        movePlayer();
        drawPlayer();
        
        // 위성 업데이트 및 그리기
        updateSatellites();
        drawSatellites();
        
        // 부스터 게이지 업데이트
        updateBoosterGauge();
        
        // 파워업 생성 및 업데이트
        spawnPowerUp();
        updatePowerUps();
        drawPowerUps();
        
        // 체력 아이템 생성 및 업데이트
        spawnHealthItem();
        updateHealthItems();
        drawHealthItems();
        
        // 폭발 효과
        updateExplosions();
        drawExplosions();
        
        // 플로팅 숫자 업데이트 및 그리기
        updateFloatingNumbers();
        drawFloatingNumbers();
        
        // 보스 체크 및 업데이트
        checkBossSpawn();
        if (currentBoss) {
            updateBoss();
            drawBoss();
        }
        
        // 적 생성 및 업데이트
        spawnEnemy();
        updateEnemies();
        enemies.forEach(enemy => drawEnemy(enemy));
        
        // 총알 업데이트
        updateBullets();
        drawBullets();
        
        // UI 업데이트 및 그리기
        updateUI(); // 코인 등 실시간 업데이트
        drawBoosterGauge();
        drawWeaponLevel();
    }
    
    // 화면 흔들림 해제
    ctx.restore();
    
    // 피격 플래시 그리기 (화면 흔들림 영향을 받지 않도록 따로 그림)
    if (gameActive) {
        drawDamageFlash();
    }
    
    if (!gameStarted) {
        // 시작 화면일 때 플레이어만 보여주기
        drawPlayer();
    }
    
    requestAnimationFrame(gameLoop);
}

// 게임 초기화
function initGame() {
    // 페이지 로드 시 코인 0으로 초기화
    coins = 0;
    bombs = 3;
    
    // 우주선 초기화 (기본 우주선만 보유)
    currentShip = 'red';
    ownedShips = ['red'];
    localStorage.removeItem('spaceGameCurrentShip');
    localStorage.removeItem('spaceGameOwnedShips');
    
    console.log(`[initGame] 게임 초기화 - 코인: ${coins}, 폭탄: ${bombs}, 우주선: ${currentShip}`);
    
    createStars();
    createPlanets();
    floatingNumbers = []; // 플로팅 숫자 초기화
    updateUI();
    updateShopUI();
    
    // 환영 메시지
    console.log('%c🚀 우주선 게임에 오신 것을 환영합니다!', 'color: #00d4ff; font-size: 24px; font-weight: bold; text-shadow: 0 0 10px #00d4ff;');
    console.log('%c✨ 멋진 우주 여행을 즐기세요!', 'color: #ffaa00; font-size: 16px;');
    console.log('%c🔑 개발자신가요? Ctrl+Shift+D를 눌러보세요...', 'color: #888; font-size: 12px; font-style: italic;');
    
    // 스토리 버튼 이벤트 리스너 등록
    const skipStoryBtn = document.getElementById('skipStory');
    if (skipStoryBtn) {
        skipStoryBtn.addEventListener('click', skipStory);
        console.log('[initGame] ✅ 스토리 스킵 버튼 등록');
    }
    
    const continueBtn = document.getElementById('continueAfterStory');
    if (continueBtn) {
        continueBtn.addEventListener('click', continueAfterStory);
        console.log('[initGame] ✅ 스토리 계속 버튼 등록');
    }
    
    // 난이도 버튼 이벤트 리스너 등록
    const difficultyButtons = document.querySelectorAll('.difficulty-btn');
    console.log('[initGame] 발견된 난이도 버튼 개수:', difficultyButtons.length);
    
    if (difficultyButtons.length === 0) {
        console.error('[initGame] ⚠️ 난이도 버튼을 찾을 수 없습니다!');
    } else {
        difficultyButtons.forEach((btn, index) => {
            const difficulty = btn.getAttribute('data-difficulty');
            console.log(`[initGame] 버튼 ${index + 1} - 난이도: ${difficulty}`);
            
            btn.addEventListener('click', function(e) {
                console.log('=== 난이도 버튼 클릭 ===');
                console.log('클릭된 난이도:', difficulty);
                e.preventDefault();
                e.stopPropagation();
                
                // 모든 버튼의 선택 상태 제거
                difficultyButtons.forEach(b => b.classList.remove('selected'));
                // 현재 버튼 선택 상태 추가
                this.classList.add('selected');
                
                // 게임 시작
                console.log('[난이도 버튼] startGame 호출:', difficulty);
                startGame(difficulty);
            });
        });
        console.log('[initGame] ✅ 난이도 버튼 이벤트 리스너 등록 완료');
    }
    
    gameLoop();
}

// 게임 시작 - DOM이 완전히 로드된 후 실행
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGame);
} else {
    // DOM이 이미 로드된 경우 즉시 실행
    initGame();
}

// ============================================
// 상점 시스템
// ============================================

// 상점 열기/닫기
function toggleShop() {
    const shop = document.getElementById('shop');
    const isHidden = shop.classList.contains('hidden');
    
    if (isHidden) {
        shop.classList.remove('hidden');
        updateShopUI();
        // 게임 일시정지
        if (gameActive) {
            gameActive = false;
            stopBackgroundMusic();
        }
    } else {
        shop.classList.add('hidden');
        // 게임 재개 (시작 화면이 아니고 게임오버가 아닐 때)
        if (gameStarted && health > 0) {
            gameActive = true;
            startBackgroundMusic();
        }
    }
}

// 상점 UI 업데이트
function updateShopUI() {
    document.getElementById('shopCoins').textContent = coins;
    
    // 각 우주선 카드 상태 업데이트
    const ships = ['red', 'blue', 'black'];
    ships.forEach(shipType => {
        const card = document.querySelector(`.ship-card[data-ship="${shipType}"]`);
        if (!card) return;
        
        const isOwned = ownedShips.includes(shipType);
        const isSelected = currentShip === shipType;
        
        if (isOwned) {
            card.classList.add('owned');
            if (isSelected) {
                card.classList.add('selected');
            } else {
                card.classList.remove('selected');
            }
            
            // 버튼 업데이트
            const btn = card.querySelector('button');
            if (btn) {
                btn.className = 'select-btn';
                btn.textContent = isSelected ? '사용 중' : '선택';
                btn.onclick = () => selectShip(shipType);
                if (isSelected) {
                    btn.classList.add('active');
                }
            }
            
            // 가격 대신 보유 중 표시
            const price = card.querySelector('.ship-price');
            if (price) {
                price.className = 'owned-badge';
                price.textContent = '보유 중';
            }
        } else {
            card.classList.remove('owned', 'selected');
        }
    });
    
    // canvas에 우주선 그리기
    drawShopShipPreview('red', 'shipPreviewRed');
    drawShopShipPreview('blue', 'shipPreviewBlue');
    drawShopShipPreview('black', 'shipPreviewBlack');
}

// 상점용 우주선 미리보기 그리기
function drawShopShipPreview(shipType, canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 배경 그라데이션
    const gradient = ctx.createRadialGradient(100, 125, 30, 100, 125, 100);
    gradient.addColorStop(0, 'rgba(0, 0, 50, 0.3)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0.8)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 별 배경
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    for (let i = 0; i < 30; i++) {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        const size = Math.random() * 1.5;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // 우주선 중앙 위치
    const shipX = 100;
    const shipY = 100;
    const scale = 2; // 크기 확대
    
    ctx.save();
    ctx.translate(shipX, shipY);
    ctx.scale(scale, scale);
    
    // 우주선 종류별 그리기
    switch(shipType) {
        case 'red':
            drawShopRedShip(ctx);
            break;
        case 'blue':
            drawShopBlueShip(ctx);
            break;
        case 'black':
            drawShopBlackShip(ctx);
            break;
    }
    
    ctx.restore();
}

// 상점용 빨간 우주선
function drawShopRedShip(ctx) {
    // 그림자
    ctx.shadowBlur = 15;
    ctx.shadowColor = 'rgba(255, 0, 0, 0.7)';
    
    // 후면 날개
    ctx.fillStyle = '#660000';
    ctx.beginPath();
    ctx.moveTo(-9, 15);
    ctx.lineTo(-14, 19);
    ctx.lineTo(-9, 19);
    ctx.closePath();
    ctx.fill();
    
    ctx.beginPath();
    ctx.moveTo(9, 15);
    ctx.lineTo(14, 19);
    ctx.lineTo(9, 19);
    ctx.closePath();
    ctx.fill();
    
    // 메인 몸체
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(-8, 21);
    ctx.lineTo(-4, 21);
    ctx.lineTo(-4, 24);
    ctx.lineTo(4, 24);
    ctx.lineTo(4, 21);
    ctx.lineTo(8, 21);
    ctx.closePath();
    ctx.fill();
    
    // 하이라이트
    ctx.fillStyle = '#ff6666';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-5, 21);
    ctx.lineTo(5, 21);
    ctx.closePath();
    ctx.fill();
    
    // 콕핏
    const gradient = ctx.createRadialGradient(0, 8, 0, 0, 8, 4);
    gradient.addColorStop(0, '#00ffff');
    gradient.addColorStop(1, '#003366');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 8, 4, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.shadowBlur = 0;
}

// 상점용 파란 우주선
function drawShopBlueShip(ctx) {
    ctx.shadowBlur = 15;
    ctx.shadowColor = 'rgba(0, 100, 255, 0.7)';
    
    // 날개
    ctx.fillStyle = '#003399';
    ctx.beginPath();
    ctx.moveTo(-12, 12);
    ctx.lineTo(-16, 20);
    ctx.lineTo(-10, 20);
    ctx.closePath();
    ctx.fill();
    
    ctx.beginPath();
    ctx.moveTo(12, 12);
    ctx.lineTo(16, 20);
    ctx.lineTo(10, 20);
    ctx.closePath();
    ctx.fill();
    
    // 메인 몸체
    ctx.fillStyle = '#0066ff';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(-10, 22);
    ctx.lineTo(-3, 22);
    ctx.lineTo(-3, 25);
    ctx.lineTo(3, 25);
    ctx.lineTo(3, 22);
    ctx.lineTo(10, 22);
    ctx.closePath();
    ctx.fill();
    
    // 하이라이트
    ctx.fillStyle = '#3399ff';
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.lineTo(-6, 22);
    ctx.lineTo(6, 22);
    ctx.closePath();
    ctx.fill();
    
    // 콕핏
    const gradient = ctx.createRadialGradient(0, 7, 0, 0, 7, 5);
    gradient.addColorStop(0, '#ffff00');
    gradient.addColorStop(1, '#ff6600');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 7, 5, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.shadowBlur = 0;
}

// 상점용 검은 우주선
function drawShopBlackShip(ctx) {
    ctx.shadowBlur = 15;
    ctx.shadowColor = 'rgba(139, 0, 139, 0.7)';
    
    // 큰 날개
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.moveTo(-14, 10);
    ctx.lineTo(-18, 22);
    ctx.lineTo(-12, 22);
    ctx.closePath();
    ctx.fill();
    
    ctx.beginPath();
    ctx.moveTo(14, 10);
    ctx.lineTo(18, 22);
    ctx.lineTo(12, 22);
    ctx.closePath();
    ctx.fill();
    
    // 메인 몸체
    ctx.fillStyle = '#333333';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(-11, 23);
    ctx.lineTo(-4, 23);
    ctx.lineTo(-4, 26);
    ctx.lineTo(4, 26);
    ctx.lineTo(4, 23);
    ctx.lineTo(11, 23);
    ctx.closePath();
    ctx.fill();
    
    // 다크 하이라이트
    ctx.fillStyle = '#555555';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(-7, 23);
    ctx.lineTo(7, 23);
    ctx.closePath();
    ctx.fill();
    
    // 보라색 엔진
    ctx.fillStyle = '#8b00ff';
    ctx.fillRect(-5, 20, 3, 4);
    ctx.fillRect(2, 20, 3, 4);
    
    // 콕핏
    const gradient = ctx.createRadialGradient(0, 6, 0, 0, 6, 5);
    gradient.addColorStop(0, '#ff00ff');
    gradient.addColorStop(1, '#8b008b');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 6, 5, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.shadowBlur = 0;
}

// 우주선 구매
function buyShip(shipType, price) {
    if (ownedShips.includes(shipType)) {
        alert('이미 보유한 우주선입니다!');
        return;
    }
    
    if (coins < price) {
        alert(`코인이 부족합니다! (필요: ${price}, 보유: ${coins})`);
        return;
    }
    
    // 구매 확인
    if (!confirm(`${price} 코인으로 이 우주선을 구매하시겠습니까?`)) {
        return;
    }
    
    // 코인 차감
    coins -= price;
    // localStorage에 코인 저장 제거 (게임 세션 중에만 유효)
    
    // 우주선 추가 (게임 세션 중에만 유효)
    ownedShips.push(shipType);
    // localStorage에 우주선 저장 제거 (게임 종료 시 초기화됨)
    
    // 자동 선택
    selectShip(shipType);
    
    // UI 업데이트
    updateShopUI();
    
    alert('구매 완료! 새로운 우주선이 자동으로 선택되었습니다.');
}

// 우주선 선택
function selectShip(shipType) {
    if (!ownedShips.includes(shipType)) {
        alert('보유하지 않은 우주선입니다!');
        return;
    }
    
    currentShip = shipType;
    // localStorage에 저장 제거 (게임 세션 중에만 유효)
    
    updateShopUI();
    addTerminalLine && addTerminalLine(`우주선 변경: ${shipType}`, 'terminalSuccess');
}

// ============================================
// 터미널 시스템
// ============================================

let terminalHistory = [];
let historyIndex = -1;

// 터미널 토글
function toggleTerminal() {
    const terminal = document.getElementById('terminal');
    const toggle = document.getElementById('terminalToggle');
    
    if (terminal.classList.contains('hidden')) {
        terminal.classList.remove('hidden');
        toggle.style.display = 'none';
        document.getElementById('terminalInput').focus();
        addTerminalLine('==============================================', 'terminalSuccess');
        addTerminalLine('🚀 개발자 콘솔 활성화', 'terminalSuccess');
        addTerminalLine('"help"를 입력하여 명령어 목록을 확인하세요.', 'terminalInfo');
        addTerminalLine('==============================================', 'terminalSuccess');
    } else {
        terminal.classList.add('hidden');
        if (devModeEnabled) {
            toggle.style.display = 'flex';
        }
    }
}

// 터미널에 라인 추가
function addTerminalLine(text, className = '') {
    const output = document.getElementById('terminalOutput');
    const line = document.createElement('div');
    line.className = `terminalLine ${className}`;
    line.textContent = text;
    output.appendChild(line);
    output.scrollTop = output.scrollHeight;
}

// 터미널 입력 처리
document.getElementById('terminalInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        const input = e.target.value.trim();
        if (input) {
            addTerminalLine(`> ${input}`, 'terminalPromptLine');
            terminalHistory.push(input);
            historyIndex = terminalHistory.length;
            executeCommand(input);
            e.target.value = '';
        }
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (historyIndex > 0) {
            historyIndex--;
            e.target.value = terminalHistory[historyIndex];
        }
    } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (historyIndex < terminalHistory.length - 1) {
            historyIndex++;
            e.target.value = terminalHistory[historyIndex];
        } else {
            historyIndex = terminalHistory.length;
            e.target.value = '';
        }
    }
});

// 명령어 실행
function executeCommand(cmd) {
    const parts = cmd.toLowerCase().split(' ');
    const command = parts[0];
    const args = parts.slice(1);
    
    switch(command) {
        case 'help':
            showHelp();
            break;
        case 'clear':
            document.getElementById('terminalOutput').innerHTML = '';
            break;
        case 'status':
            showStatus();
            break;
        case 'heal':
            healPlayer(args[0]);
            break;
        case 'score':
            addScore(args[0]);
            break;
        case 'speed':
            setSpeed(args[0]);
            break;
        case 'godmode':
            toggleGodMode();
            break;
        case 'kill':
            killAllEnemies();
            break;
        case 'spawn':
            spawnEnemies(args[0]);
            break;
        case 'tp':
        case 'teleport':
            teleportPlayer(args[0], args[1]);
            break;
        case 'invincible':
            toggleInvincible(args[0]);
            break;
        case 'booster':
            boosterGauge = 100;
            addTerminalLine('부스터 게이지가 완전히 충전되었습니다!', 'terminalSuccess');
            break;
        case 'reset':
            restartGame();
            addTerminalLine('게임이 초기화되었습니다.', 'terminalSuccess');
            break;
        case 'music':
            toggleMusic();
            break;
        case 'clear-leaderboard':
            clearLeaderboard();
            break;
        default:
            addTerminalLine(`알 수 없는 명령어: ${command}. "help"를 입력하여 명령어 목록을 확인하세요.`, 'terminalError');
    }
}

// 도움말
function showHelp() {
    const commands = [
        '=== 사용 가능한 명령어 ===',
        '',
        'help - 명령어 목록 표시',
        'clear - 터미널 화면 지우기',
        'status - 현재 게임 상태 표시',
        '',
        '=== 플레이어 관련 ===',
        'heal [amount] - 체력 회복 (기본: 100)',
        'speed [value] - 이동 속도 변경 (기본: 5)',
        'tp [x] [y] - 플레이어 텔레포트',
        'booster - 부스터 즉시 사용',
        'invincible [duration] - 무적 모드 (초 단위)',
        'godmode - 무적 + 무한 체력 토글',
        '',
        '=== 적 관련 ===',
        'kill - 모든 적 제거',
        'spawn [count] - 적 생성 (기본: 5)',
        '',
        '=== 게임 관련 ===',
        'score [amount] - 점수 추가',
        'music - 배경음악 토글',
        'reset - 게임 초기화',
        'clear-leaderboard - 리더보드 삭제',
        '',
    ];
    commands.forEach(line => addTerminalLine(line, 'terminalInfo'));
}

// 리더보드 삭제
function clearLeaderboard() {
    if (!confirm('⚠️ 리더보드의 모든 기록을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다!')) {
        addTerminalLine('리더보드 삭제가 취소되었습니다.', 'terminalInfo');
        return;
    }
    
    localStorage.removeItem('spaceGameLeaderboard');
    addTerminalLine('✅ 리더보드가 완전히 삭제되었습니다!', 'terminalSuccess');
}

// 상태 표시
function showStatus() {
    addTerminalLine('=== 게임 상태 ===', 'terminalSuccess');
    addTerminalLine(`점수: ${score}`, 'terminalInfo');
    addTerminalLine(`체력: ${health}`, 'terminalInfo');
    addTerminalLine(`게임 활성: ${gameActive ? 'YES' : 'NO'}`, 'terminalInfo');
    addTerminalLine(`플레이어 위치: (${Math.round(player.x)}, ${Math.round(player.y)})`, 'terminalInfo');
    addTerminalLine(`플레이어 속도: ${player.speed}`, 'terminalInfo');
    addTerminalLine(`적 수: ${enemies.length}`, 'terminalInfo');
    addTerminalLine(`부스터 활성: ${boosterActive ? 'YES' : 'NO'}`, 'terminalInfo');
    addTerminalLine(`부스터 쿨타임: ${boosterCooldown ? 'YES' : 'NO'}`, 'terminalInfo');
}

// 체력 회복
function healPlayer(amount) {
    const healAmount = amount ? parseInt(amount) : 100;
    if (isNaN(healAmount)) {
        addTerminalLine('올바른 숫자를 입력하세요.', 'terminalError');
        return;
    }
    health = Math.min(health + healAmount, 100);
    updateUI();
    addTerminalLine(`체력을 ${healAmount}만큼 회복했습니다. 현재 체력: ${health}`, 'terminalSuccess');
}

// 점수 추가
function addScore(amount) {
    const scoreAmount = amount ? parseInt(amount) : 100;
    if (isNaN(scoreAmount)) {
        addTerminalLine('올바른 숫자를 입력하세요.', 'terminalError');
        return;
    }
    score += scoreAmount;
    updateUI();
    addTerminalLine(`점수를 ${scoreAmount}만큼 추가했습니다. 현재 점수: ${score}`, 'terminalSuccess');
}

// 속도 변경
function setSpeed(value) {
    const newSpeed = value ? parseFloat(value) : 5;
    if (isNaN(newSpeed) || newSpeed <= 0) {
        addTerminalLine('올바른 숫자를 입력하세요. (양수)', 'terminalError');
        return;
    }
    player.speed = newSpeed;
    addTerminalLine(`이동 속도를 ${newSpeed}로 설정했습니다.`, 'terminalSuccess');
}

// 갓모드 토글
function toggleGodMode() {
    window.godMode = !window.godMode;
    if (window.godMode) {
        health = 9999;
        updateUI();
        addTerminalLine('갓모드 활성화! 무적 상태입니다.', 'terminalSuccess');
    } else {
        health = 100;
        updateUI();
        addTerminalLine('갓모드 비활성화.', 'terminalInfo');
    }
}

// 모든 적 제거
function killAllEnemies() {
    const count = enemies.length;
    enemies = [];
    enemyBullets = [];
    addTerminalLine(`${count}개의 적을 제거했습니다.`, 'terminalSuccess');
}

// 적 생성 (터미널용)
function spawnEnemies(count) {
    const spawnCount = count ? parseInt(count) : 5;
    if (isNaN(spawnCount) || spawnCount <= 0) {
        addTerminalLine('올바른 숫자를 입력하세요. (양수)', 'terminalError');
        return;
    }
    for (let i = 0; i < spawnCount; i++) {
        const enemyType = Math.random() < 0.5 ? 'straight' : 'diagonal';
        
        const enemy = {
            x: Math.random() * (canvas.width - 40) + 20,
            y: Math.random() * 200 - 100,
            width: 40,
            height: 30,
            speed: Math.random() * 1.5 + 1,
            health: 2,
            color: `hsl(${Math.random() * 360}, 100%, 50%)`,
            shootTimer: Math.random() * 100,
            type: enemyType
        };
        
        // 사선형 적의 경우 방향 설정
        if (enemyType === 'diagonal') {
            enemy.horizontalSpeed = (Math.random() - 0.5) * 2;
            enemy.color = '#ff00ff';
        }
        
        enemies.push(enemy);
    }
    addTerminalLine(`${spawnCount}개의 적을 생성했습니다.`, 'terminalSuccess');
}

// 텔레포트
function teleportPlayer(x, y) {
    const newX = x ? parseInt(x) : canvas.width / 2;
    const newY = y ? parseInt(y) : canvas.height - 80;
    
    if (isNaN(newX) || isNaN(newY)) {
        addTerminalLine('올바른 좌표를 입력하세요.', 'terminalError');
        return;
    }
    
    player.x = Math.max(25, Math.min(newX, canvas.width - 25));
    player.y = Math.max(0, Math.min(newY, canvas.height - player.height));
    addTerminalLine(`플레이어를 (${Math.round(player.x)}, ${Math.round(player.y)})로 텔레포트했습니다.`, 'terminalSuccess');
}

// 무적 모드
function toggleInvincible(duration) {
    const time = duration ? parseInt(duration) : 10;
    if (isNaN(time) || time <= 0) {
        addTerminalLine('올바른 시간을 입력하세요. (초 단위, 양수)', 'terminalError');
        return;
    }
    
    window.invincibleMode = true;
    addTerminalLine(`${time}초간 무적 상태입니다!`, 'terminalSuccess');
    
    if (invincibleTimeout) clearTimeout(invincibleTimeout);
    invincibleTimeout = setTimeout(() => {
        window.invincibleMode = false;
        addTerminalLine('무적 모드가 종료되었습니다.', 'terminalInfo');
    }, time * 1000);
}

// 배경음악 토글 (비활성화됨)
function toggleMusic() {
    addTerminalLine('배경음악이 비활성화되어 있습니다.', 'terminalInfo');
}

// 갓모드 및 무적 모드는 원본 updateEnemies 함수 내부에서 처리됨
// updateBullets 함수는 원본 함수 사용 (보스 충돌 로직 포함)
// 적 총알 충돌 체크에 갓모드/무적 모드 조건은 원본 함수 내부에서 처리됨
// 갓모드 체력 유지는 updateUI() 함수 내부에서 처리됨

// 개발자 모드 활성화 상태
let devModeEnabled = false;

// Ctrl+Shift+D로 개발자 모드 활성화
document.addEventListener('keydown', (e) => {
    // Ctrl+Shift+D로 개발자 모드 토글
    if (e.ctrlKey && e.shiftKey && e.key === 'D') {
        e.preventDefault();
        devModeEnabled = !devModeEnabled;
        const toggle = document.getElementById('terminalToggle');
        
        if (devModeEnabled) {
            toggle.classList.add('show');
            console.log('%c개발자 모드 활성화!', 'color: #00ff00; font-size: 20px; font-weight: bold;');
            console.log('%c` 키로 터미널을 열 수 있습니다.', 'color: #00d4ff; font-size: 14px;');
        } else {
            toggle.classList.remove('show');
            const terminal = document.getElementById('terminal');
            if (!terminal.classList.contains('hidden')) {
                toggleTerminal();
            }
            console.log('%c개발자 모드 비활성화', 'color: #ff6600; font-size: 16px;');
        }
        return;
    }
    
    // ` 키로 터미널 토글 (개발자 모드가 활성화된 경우에만)
    if ((e.key === '`' || e.key === '~') && devModeEnabled) {
        e.preventDefault();
        toggleTerminal();
    }
});

// ========== 스토리텔링 시스템 ==========

// 타이핑 효과 (랜덤 문자 효과 포함)
function typeText(element, text, speed = 50) {
    return new Promise((resolve) => {
        element.style.opacity = '1';
        let i = 0;
        const randomChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()';
        
        const interval = setInterval(() => {
            if (i < text.length) {
                // 랜덤 문자 효과: 실제 문자를 표시하기 전에 랜덤 문자 2-3개 표시
                if (Math.random() < 0.3 && i > 0) {
                    const randomCount = Math.floor(Math.random() * 2) + 1;
                    let tempText = element.textContent.substring(0, i);
                    for (let j = 0; j < randomCount; j++) {
                        tempText += randomChars.charAt(Math.floor(Math.random() * randomChars.length));
                    }
                    element.textContent = tempText;
                    
                    // 잠시 후 원래 텍스트로
                    setTimeout(() => {
                        element.textContent = text.substring(0, i + 1);
                    }, speed * 0.3);
                } else {
                    element.textContent = text.substring(0, i + 1);
                }
                i++;
            } else {
                clearInterval(interval);
                const index = typingIntervals.indexOf(interval);
                if (index > -1) typingIntervals.splice(index, 1);
                resolve();
            }
        }, speed);
        typingIntervals.push(interval);
    });
}

// 인트로 스토리 표시
function showStoryIntro() {
    console.log('[showStoryIntro] 호출됨');
    const storyIntro = document.getElementById('storyIntro');
    if (!storyIntro) {
        console.error('[showStoryIntro] storyIntro 요소를 찾을 수 없음!');
        return;
    }
    storyIntro.classList.remove('hidden');
    console.log('[showStoryIntro] 스토리 화면 표시됨');
    
    const stories = [
        "[조종석 녹음 - 서기 2157년 12월 20일 06:42, 지구 궤도 상공]",
        "네뷸라 스트라이커 시동 완료... 계기판의 붉은 경고등이 눈을 찌른다. 성운 제7구역에서 외계 함대가 지구로 접근 중이다.",
        "통신: \"조종사, 상황은 최악입니다. 아군 전력 70% 손실. 대형 전함 3척, 호위함 다수 확인. 당신이 우리의 마지막 희망입니다.\"",
        "내 손에 쥐어진 것은 '네뷸라 스트라이커'. 외계 기술을 역설계한 최첨단 전투기... 이론상으론 완벽하지만, 실전은 처음이다.",
        "생존 확률 8%. 성공 확률 12%. 냉정한 수치가 HUD에 표시된다. 하지만 망설일 시간은 없다.",
        "콕핏 유리 너머로 보이는 지구... 저 푸른 행성에 70억의 생명이 숨 쉬고 있다.",
        "제어봉을 움켜쥔다. 손에 땀이 밴다. 심장이 두근거린다. 하지만 나는 준비되었다.",
        "통신: \"출격 경로 클리어. 발진 허가합니다. 행운을 빕니다, 조종사.\"",
        "부스터 점화. 중력이 몸을 짓누른다. 어둠 속으로, 전장 속으로 날아간다. 나는 인류의 방패다."
    ];
    
    // 모든 라인 초기화
    for (let i = 1; i <= 9; i++) {
        const line = document.getElementById(`storyLine${i}`);
        if (line) {
            line.textContent = '';
            line.style.opacity = '0';
        }
    }
    
    // 순차적으로 타이핑
    async function playStory() {
        try {
            for (let i = 0; i < stories.length; i++) {
                const line = document.getElementById(`storyLine${i + 1}`);
                if (line) {
                    await typeText(line, stories[i], 35);
                    await new Promise(resolve => {
                        currentStoryTimeout = setTimeout(resolve, 250);
                    });
                }
            }
            
            // 모든 텍스트 표시 후 버튼 활성화
            const skipBtn = document.getElementById('skipStory');
            if (skipBtn) {
                skipBtn.textContent = '출격하기';
            }
        } catch (error) {
            console.error('스토리 재생 오류:', error);
        }
    }
    
    playStory();
}

// 아웃트로 스토리 표시
function showStoryOutro() {
    const storyOutro = document.getElementById('storyOutro');
    storyOutro.classList.remove('hidden');
    
    const playerName = localStorage.getItem('lastPlayerName') || '익명의 조종사';
    const stories = [
        "[조종석 녹음 - 서기 2157년 12월 25일 14:28, 성운 제7구역]",
        "최종 표적 '네뷸라 임페리얼' 격파 확인... 그녀석의 핵 반응로가 폭발하며 우주가 붉게 타오르는 것이 보인다. 끝났다.",
        "레이더에 적 반응 제로. 대형 전함 3척 전멸. 호위함 전멸. 성운 제7구역이 조용해졌다... 아니, 우리가 이겼다.",
        "통신: \"지구 방위 시스템 재가동. 민간인 대피소 봉쇄 해제. 조종사, 당신이 70억 인류를 구했습니다!\"",
        `손이 떨린다. 헬멧이 무겁다. 하지만 가슴 한쪽이 뜨겁다. ${playerName}, 오늘부터 나는 영웅이라 불릴 것이다.`,
        "콕핏 유리에 비친 지구가 눈에 들어온다. 저 푸른 행성이 여전히 그곳에 있다. 아름답고, 살아있다.",
        "통신: \"'네뷸라 스트라이커'는 박물관에 영구 보존됩니다. 당신의 이야기는 영원히 기억될 것입니다.\"",
        "통신: \"임무 완료. 귀환 허가합니다. 지구가 당신을 기다리고 있습니다, 영웅.\"",
        `돌아가는 길, 헬멧을 벗는다. 이제는 조종사 ${playerName}이 아닌, 그냥 한 명의 사람으로 돌아간다. 하지만 오늘은, 영원히 기억될 것이다.`
    ];
    
    // 모든 라인 초기화
    for (let i = 1; i <= 9; i++) {
        const line = document.getElementById(`outroLine${i}`);
        if (line) {
            line.textContent = '';
            line.style.opacity = '0';
        }
    }
    
    // 순차적으로 타이핑
    async function playStory() {
        for (let i = 0; i < stories.length; i++) {
            const line = document.getElementById(`outroLine${i + 1}`);
            if (line) {
                await typeText(line, stories[i], 35);
                await new Promise(resolve => {
                    currentStoryTimeout = setTimeout(resolve, 250);
                });
            }
        }
    }
    
    playStory();
}

// 스토리 스킵
function skipStory() {
    // 모든 타이핑 인터벌 정리
    typingIntervals.forEach(interval => clearInterval(interval));
    typingIntervals = [];
    if (currentStoryTimeout) {
        clearTimeout(currentStoryTimeout);
        currentStoryTimeout = null;
    }
    
    document.getElementById('storyIntro').classList.add('hidden');
    
    // 카운트다운 시작
    startGameCountdown();
}

// 게임 시작 카운트다운
function startGameCountdown() {
    const countdownOverlay = document.getElementById('countdownOverlay');
    const countdownNumber = document.getElementById('countdownNumber');
    
    countdownOverlay.classList.remove('hidden');
    
    let count = 3;
    countdownNumber.textContent = count;
    
    const countdownInterval = setInterval(() => {
        count--;
        if (count > 0) {
            countdownNumber.textContent = count;
        } else {
            clearInterval(countdownInterval);
            countdownOverlay.classList.add('hidden');
            actuallyStartGame();
        }
    }, 1000);
}

// 스토리 후 계속
function continueAfterStory() {
    // 모든 타이핑 인터벌 정리
    typingIntervals.forEach(interval => clearInterval(interval));
    typingIntervals = [];
    if (currentStoryTimeout) {
        clearTimeout(currentStoryTimeout);
        currentStoryTimeout = null;
    }
    
    document.getElementById('storyOutro').classList.add('hidden');
    document.getElementById('victoryScreen').classList.remove('hidden');
    
    // 극적인 모달 표시
    setTimeout(() => {
        showVictoryModal();
    }, 500);
}

// 승리 점수/코인 모달 표시
function showVictoryModal() {
    const modal = document.getElementById('victoryModal');
    const scoreElement = document.getElementById('modalVictoryScore');
    const coinsElement = document.getElementById('modalVictoryCoins');
    
    // 초기값 설정
    scoreElement.textContent = '0';
    coinsElement.textContent = '0';
    
    // 모달 표시
    modal.classList.remove('hidden');
    setTimeout(() => {
        modal.classList.add('show');
    }, 50);
    
    // 숫자 카운트업 애니메이션
    setTimeout(() => {
        animateNumber(scoreElement, 0, window.victoryScore || 0, 1500);
        animateNumber(coinsElement, 0, window.victoryCoins || 0, 1500);
    }, 800);
}

// 숫자 카운트업 애니메이션
function animateNumber(element, start, end, duration) {
    const startTime = Date.now();
    const range = end - start;
    
    function update() {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // easeOutQuart easing
        const easeProgress = 1 - Math.pow(1 - progress, 4);
        const current = Math.floor(start + range * easeProgress);
        
        element.textContent = current.toLocaleString();
        
        if (progress < 1) {
            requestAnimationFrame(update);
        } else {
            element.textContent = end.toLocaleString();
        }
    }
    
    update();
}

// ========== 리더보드 시스템 ==========

// 사용자 이름 저장 (리더보드 등록 + localStorage 저장)
function savePlayerName() {
    const nameInput = document.getElementById('playerNameInput');
    const playerName = nameInput.value.trim();
    
    if (!playerName) {
        alert('이름을 입력해주세요!');
        return;
    }
    
    // localStorage에 플레이어 이름 저장 (영웅 훈장용)
    localStorage.setItem('lastPlayerName', playerName);
    
    // 플레이 시간 계산 (초 단위)
    const playTime = Math.floor((Date.now() - gameStartTime) / 1000);
    const playTimeFormatted = formatTime(playTime);
    
    // 현재 우주선 이름
    const shipNames = {
        'red': '레드 파이터',
        'blue': '블루 크루저',
        'black': '블랙 어설트'
    };
    const shipName = shipNames[currentShip] || '레드 파이터';
    
    // 리더보드 데이터 생성
    const entry = {
        name: playerName,
        score: score,
        time: playTime,
        timeFormatted: playTimeFormatted,
        ship: shipName,
        date: new Date().toLocaleDateString('ko-KR')
    };
    
    // localStorage에서 기존 리더보드 불러오기
    let leaderboard = JSON.parse(localStorage.getItem('spaceGameLeaderboard')) || [];
    
    // 새 항목 추가
    leaderboard.push(entry);
    
    // 점수 기준으로 정렬 (높은 순)
    leaderboard.sort((a, b) => b.score - a.score);
    
    // 상위 10개만 유지
    leaderboard = leaderboard.slice(0, 10);
    
    // localStorage에 저장
    localStorage.setItem('spaceGameLeaderboard', JSON.stringify(leaderboard));
    
    alert(`✅ "${playerName}" 님의 이름이 저장되고 리더보드에 등록되었습니다!\n이제 영웅 훈장을 다운로드하면 저장된 이름이 표시됩니다.`);
    
    // 입력 필드는 비우지 않음 (영웅 훈장 다운로드를 위해 유지)
}

// 기존 함수 유지 (호환성)
function saveToLeaderboard() {
    savePlayerName();
}

function showLeaderboard() {
    const leaderboardScreen = document.getElementById('leaderboardScreen');
    const leaderboardTable = document.getElementById('leaderboardTable');
    
    // 리더보드 데이터 불러오기
    const leaderboard = JSON.parse(localStorage.getItem('spaceGameLeaderboard')) || [];
    
    // 테이블 초기화
    leaderboardTable.innerHTML = '';
    
    if (leaderboard.length === 0) {
        leaderboardTable.innerHTML = '<div class="empty-leaderboard">아직 기록이 없습니다. 첫 번째 영웅이 되어주세요!</div>';
    } else {
        // 헤더 추가
        const header = document.createElement('div');
        header.className = 'leaderboard-header';
        header.innerHTML = `
            <div>순위</div>
            <div>이름</div>
            <div>점수</div>
            <div>플레이 시간</div>
            <div>우주선</div>
        `;
        leaderboardTable.appendChild(header);
        
        // 각 항목 추가
        leaderboard.forEach((entry, index) => {
            const row = document.createElement('div');
            row.className = `leaderboard-row rank-${index + 1}`;
            row.innerHTML = `
                <div class="leaderboard-rank">#${index + 1}</div>
                <div class="leaderboard-name">${entry.name}</div>
                <div class="leaderboard-score">${entry.score.toLocaleString()}</div>
                <div class="leaderboard-time">${entry.timeFormatted}</div>
                <div class="leaderboard-ship">${entry.ship}</div>
            `;
            leaderboardTable.appendChild(row);
        });
    }
    
    // 리더보드 화면 표시
    leaderboardScreen.classList.remove('hidden');
}

function closeLeaderboard() {
    document.getElementById('leaderboardScreen').classList.add('hidden');
}

function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}분 ${secs}초`;
}

// 영웅 훈장 이미지 생성 및 다운로드
function downloadHeroBadge() {
    // 입력된 이름 가져오기 (localStorage에서도 확인)
    const nameInput = document.getElementById('playerNameInput');
    let playerName = nameInput ? nameInput.value.trim() : '';
    
    // 입력이 없으면 localStorage에서 가져오기
    if (!playerName) {
        playerName = localStorage.getItem('lastPlayerName') || '익명의 영웅';
    } else {
        // 입력이 있으면 localStorage에 저장
        localStorage.setItem('lastPlayerName', playerName);
    }
    
    console.log(`[영웅 훈장] 생성 중... 이름: ${playerName}`);
    
    // Canvas 생성 (더 큰 사이즈로 고해상도)
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 1700;
    const ctx = canvas.getContext('2d');
    
    // 배경 그라데이션
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#0a0a2e');
    gradient.addColorStop(0.5, '#16213e');
    gradient.addColorStop(1, '#0f3460');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 별 배경 효과
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    for (let i = 0; i < 200; i++) {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        const size = Math.random() * 2;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // 테두리
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 15;
    ctx.strokeRect(30, 30, canvas.width - 60, canvas.height - 60);
    
    // 내부 테두리
    ctx.strokeStyle = '#ff6600';
    ctx.lineWidth = 8;
    ctx.strokeRect(50, 50, canvas.width - 100, canvas.height - 100);
    
    // 상단 장식 원
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.arc(canvas.width / 2, 200, 120, 0, Math.PI * 2);
    ctx.fill();
    
    // 별 장식 (중앙 상단)
    drawStar(ctx, canvas.width / 2, 200, 80, 40, 5, '#fff');
    
    // 타이틀
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 85px Arial';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(255, 215, 0, 0.8)';
    ctx.shadowBlur = 30;
    ctx.fillText('지구 방위 영웅', canvas.width / 2, 390);
    
    ctx.font = 'bold 65px Arial';
    ctx.fillStyle = '#00d4ff';
    ctx.shadowColor = 'rgba(0, 212, 255, 0.8)';
    ctx.fillText('EARTH DEFENDER', canvas.width / 2, 470);
    ctx.shadowBlur = 0;
    
    // 구분선
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(200, 520);
    ctx.lineTo(1000, 520);
    ctx.stroke();
    
    // 플레이어 이름 (대형, 동적 크기 조정)
    ctx.fillStyle = '#ffffff';
    // 이름 길이에 따라 폰트 크기 조정
    let nameFontSize = 95;
    if (playerName.length > 10) {
        nameFontSize = 75;
    } else if (playerName.length > 7) {
        nameFontSize = 85;
    }
    ctx.font = `bold ${nameFontSize}px Arial`;
    ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
    ctx.shadowBlur = 20;
    ctx.fillText(playerName, canvas.width / 2, 640);
    ctx.shadowBlur = 0;
    
    // 훈장 내용
    ctx.fillStyle = '#00ff88';
    ctx.font = 'bold 48px Arial';
    ctx.fillText('파일럿', canvas.width / 2, 715);
    
    // 성과 정보 박스
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(150, 790, canvas.width - 300, 360);
    
    ctx.strokeStyle = '#00d4ff';
    ctx.lineWidth = 5;
    ctx.strokeRect(150, 790, canvas.width - 300, 360);
    
    // 성과 정보
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px Arial';
    ctx.textAlign = 'left';
    
    const finalScore = score;
    const playTime = Math.floor((Date.now() - gameStartTime) / 1000);
    const playTimeFormatted = formatTime(playTime);
    const shipNames = {
        'red': '레드 파이터',
        'blue': '블루 크루저',
        'black': '블랙 어설트'
    };
    const shipName = shipNames[currentShip] || '레드 파이터';
    const date = new Date().toLocaleDateString('ko-KR');
    
    const lineHeight = 75;
    let yPos = 865;
    ctx.fillText(`🎯 최종 점수: ${finalScore.toLocaleString()}`, 200, yPos);
    yPos += lineHeight;
    ctx.fillText(`⏱️ 플레이 시간: ${playTimeFormatted}`, 200, yPos);
    yPos += lineHeight;
    ctx.fillText(`🚀 전투기: ${shipName}`, 200, yPos);
    yPos += lineHeight;
    ctx.fillText(`📅 임무 완수일: ${date}`, 200, yPos);
    
    // 하단 문구
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 52px Arial';
    ctx.fillText('이 영웅은 70억 인류를 구했다', canvas.width / 2, 1270);
    
    ctx.fillStyle = '#ff6600';
    ctx.font = 'bold 48px Arial';
    ctx.fillText('성운의 수호자', canvas.width / 2, 1345);
    
    ctx.fillStyle = '#00d4ff';
    ctx.font = '38px Arial';
    ctx.fillText('네뷸라 스트라이커 프로젝트', canvas.width / 2, 1425);
    
    // 서명 라인
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(350, 1530);
    ctx.lineTo(850, 1530);
    ctx.stroke();
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '34px Arial';
    ctx.fillText('지구 방위군 사령관', canvas.width / 2, 1590);
    
    // 이미지 다운로드
    canvas.toBlob(function(blob) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = `영웅훈장_${playerName}_${date.replace(/\./g, '-')}.png`;
        link.href = url;
        link.click();
        URL.revokeObjectURL(url);
        
        alert(`🎖️ ${playerName}님의 영웅 훈장이 다운로드되었습니다!`);
    });
}

// 별 그리기 헬퍼 함수
function drawStar(ctx, cx, cy, outerRadius, innerRadius, points, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.translate(cx, cy);
    ctx.moveTo(0, 0 - outerRadius);
    
    for (let i = 0; i < points; i++) {
        ctx.rotate(Math.PI / points);
        ctx.lineTo(0, 0 - innerRadius);
        ctx.rotate(Math.PI / points);
        ctx.lineTo(0, 0 - outerRadius);
    }
    
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

// ========== 최종 보스 격파 극적 효과 ==========

let finalBossDefeatInProgress = false;

function triggerFinalBossDefeatEffect() {
    if (finalBossDefeatInProgress) return;
    finalBossDefeatInProgress = true;
    gameActive = false;
    
    // 화면 흔들림 효과
    let screenShakeIntensity = 20;
    const originalTransform = canvas.style.transform;
    
    // 화이트 플래시 오버레이 생성
    const flashOverlay = document.createElement('div');
    flashOverlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: white;
        opacity: 0;
        z-index: 9999;
        pointer-events: none;
    `;
    document.body.appendChild(flashOverlay);
    
    // 애니메이션 시퀀스
    const sequence = async () => {
        // Phase 1: 화면 정지 + 화이트 플래시 (0.5초)
        flashOverlay.style.transition = 'opacity 0.3s';
        flashOverlay.style.opacity = '1';
        
        await wait(300);
        
        // Phase 2: 화면 흔들림 시작 (0.8초)
        flashOverlay.style.opacity = '0';
        const shakeInterval = setInterval(() => {
            const shakeX = (Math.random() - 0.5) * screenShakeIntensity;
            const shakeY = (Math.random() - 0.5) * screenShakeIntensity;
            canvas.style.transform = `translate(${shakeX}px, ${shakeY}px)`;
            screenShakeIntensity *= 0.9;
        }, 16);
        
        await wait(800);
        clearInterval(shakeInterval);
        canvas.style.transform = originalTransform || '';
        
        // Phase 3: 두 번째 플래시 (0.2초)
        flashOverlay.style.transition = 'opacity 0.1s';
        flashOverlay.style.opacity = '0.8';
        await wait(100);
        flashOverlay.style.opacity = '0';
        await wait(200);
        
        // Phase 4: 페이드 아웃 (1초)
        const fadeOverlay = document.createElement('div');
        fadeOverlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: black;
            opacity: 0;
            z-index: 9998;
            pointer-events: none;
            transition: opacity 1s ease-in;
        `;
        document.body.appendChild(fadeOverlay);
        
        await wait(50);
        fadeOverlay.style.opacity = '1';
        await wait(1000);
        
        // Phase 5: 정리 및 스토리 표시
        document.body.removeChild(flashOverlay);
        document.body.removeChild(fadeOverlay);
        finalBossDefeatInProgress = false;
        
        // 승리 화면으로
        showVictoryScreen();
    };
    
    sequence();
}

function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// 보스 상태 표시
function showBossStatus(bossName, stage) {
    const bossStatus = document.getElementById('bossStatus');
    const bossNameElement = document.getElementById('bossName');
    const bossSubtitleElement = document.getElementById('bossSubtitle');
    
    if (bossStatus && bossNameElement && bossSubtitleElement) {
        bossNameElement.textContent = bossName;
        bossSubtitleElement.textContent = `Stage ${stage} Boss`;
        bossStatus.classList.remove('hidden');
    }
}

// 보스 상태 숨기기
function hideBossStatus() {
    const bossStatus = document.getElementById('bossStatus');
    if (bossStatus) {
        bossStatus.classList.add('hidden');
    }
}

// 보스 상태 메시지 동적 업데이트
function updateBossStatusMessage() {
    if (!currentBoss) return;
    
    const bossSubtitleElement = document.getElementById('bossSubtitle');
    if (!bossSubtitleElement) return;
    
    const healthPercent = (currentBoss.health / currentBoss.maxHealth) * 100;
    let statusMessage = `Stage ${currentBoss.stage} Boss`;
    
    // 체력 상태에 따른 메시지 변경
    if (healthPercent > 70) {
        statusMessage += " - 출현!";
    } else if (healthPercent > 50) {
        statusMessage += " - 경계 중...";
    } else if (healthPercent > 30) {
        statusMessage += " - 약해지고 있다!";
    } else if (healthPercent > 10) {
        statusMessage += " - 분노! 위험!";
    } else {
        statusMessage += " - 거의 처치 직전!";
    }
    
    bossSubtitleElement.textContent = statusMessage;
}
