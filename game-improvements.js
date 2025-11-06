// ========== 새로운 게임 기능들 ==========

// 폭탄 사용 함수
function useBomb() {
    if (bombs <= 0 || bombCooldown || !gameActive || gamePaused) return;
    
    bombs--;
    bombCooldown = true;
    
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
            currentBoss = null;
            bossActive = false;
            normalEnemiesDisabled = false;
        }
    }
    
    playExplosionSound();
    screenShake = 20;
    updateUI();
    
    // 쿨다운 해제
    setTimeout(() => {
        bombCooldown = false;
    }, bombCooldownTime);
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

// 스테이지 전환
function advanceStage() {
    if (currentStage >= maxStage) {
        // 게임 클리어
        gameOver();
        return;
    }
    
    currentStage++;
    stageTransitioning = true;
    
    // 스테이지 클리어 메시지
    const stageMessage = document.getElementById('stageMessage');
    stageMessage.innerHTML = `<h1>🎉 Stage ${currentStage - 1} Clear!</h1><p>Next Stage: ${currentStage}</p>`;
    stageMessage.style.display = 'flex';
    
    // 플레이어 보상
    bombs = 3; // 폭탄 리필
    health = Math.min(100, health + 30); // 체력 30 회복
    
    setTimeout(() => {
        stageMessage.style.display = 'none';
        stageTransitioning = false;
        
        // 스테이지별 난이도 조정
        if (currentStage === 2) {
            enemySpawnRate = 0.03;
            bossSpawnScores = [400, 800];
        } else if (currentStage === 3) {
            enemySpawnRate = 0.04;
            bossSpawnScores = [500, 1000, 1500]; // 마지막은 최종 보스
        }
        
        defeatedBosses = [];
        updateUI();
    }, 3000);
}

// 보스 미사일 발사 개선
function bossShoot(boss) {
    const bulletSpeed = 4;
    const bulletSize = 6;
    
    // 플레이어를 향해 3발 발사
    for (let i = -1; i <= 1; i++) {
        const angle = Math.atan2(player.y - boss.y, player.x - boss.x) + (i * 0.2);
        
        enemyBullets.push({
            x: boss.x + boss.width / 2,
            y: boss.y + boss.height / 2,
            width: bulletSize,
            height: bulletSize,
            vx: Math.cos(angle) * bulletSpeed,
            vy: Math.sin(angle) * bulletSpeed,
            color: boss.color || '#ff0000'
        });
    }
    
    playExplosionSound();
}
