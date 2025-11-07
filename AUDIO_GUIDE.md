# 🎵 오디오 가이드

## 📁 폴더 구조

게임에 오디오를 추가하려면 다음 폴더 구조를 만드세요:

```
space-game2-main/
├── index.html
├── game.js
├── style.css
└── assets/          ← 새로 만들기
    └── audio/       ← 새로 만들기
        ├── bgm/     ← 배경음악
        │   ├── menu.mp3
        │   ├── gameplay.mp3
        │   └── boss.mp3
        └── sfx/     ← 효과음
            ├── shoot.mp3
            ├── explosion.mp3
            ├── powerup.mp3
            ├── hit.mp3
            ├── victory.mp3
            └── bomb.mp3
```

## 🎼 필요한 오디오 파일

### **배경음악 (BGM)**

1. **menu.mp3** - 메뉴 화면 음악
   - 분위기: 차분하고 신비로운 우주 테마
   - 길이: 1-2분 (루프 가능)
   - 추천: 앰비언트, 신스웨이브

2. **gameplay.mp3** - 게임 플레이 음악
   - 분위기: 긴장감 있는 액션 음악
   - 길이: 2-3분 (루프 가능)
   - 추천: 일렉트로닉, 테크노, 게임 OST

3. **boss.mp3** - 보스전 음악
   - 분위기: 더 강렬하고 박진감 넘치는 음악
   - 길이: 2-3분 (루프 가능)
   - 추천: 오케스트라, 헤비 일렉트로닉

### **효과음 (SFX)**

1. **shoot.mp3** - 총 발사 소리
   - 길이: 0.1-0.3초
   - 특징: 레이저, 빔, 뿅 소리

2. **explosion.mp3** - 폭발 소리
   - 길이: 0.3-0.5초
   - 특징: 우주선 파괴, 폭발음

3. **powerup.mp3** - 파워업 획득 소리
   - 길이: 0.3-0.5초
   - 특징: 긍정적, 상승하는 톤

4. **hit.mp3** - 피격 소리
   - 길이: 0.2-0.4초
   - 특징: 충격음, 데미지 소리

5. **victory.mp3** - 승리 팡파레
   - 길이: 2-3초
   - 특징: 축하, 승리 멜로디

6. **bomb.mp3** - 폭탄 사용 소리
   - 길이: 0.5-1초
   - 특징: 큰 폭발, 강력한 임팩트

## 🌐 무료 오디오 리소스

### **배경음악**

1. **Incompetech** (https://incompetech.com/)
   - Kevin MacLeod의 로열티 프리 음악
   - 장르: Electronic, Ambient, Action
   - 라이선스: CC BY 4.0 (크레딧 표기 필요)

2. **OpenGameArt.org** (https://opengameart.org/)
   - 게임용 무료 음악 및 효과음
   - 다양한 라이선스 (CC0, CC BY 등)

3. **Purple Planet Music** (https://www.purple-planet.com/)
   - 무료 게임 음악
   - 라이선스: 개인/상업 프로젝트 무료

4. **Freesound.org** (https://freesound.org/)
   - 커뮤니티 기반 사운드 라이브러리
   - 다양한 CC 라이선스

### **효과음**

1. **Freesound.org** (https://freesound.org/)
   - 검색어: "laser shoot", "explosion", "powerup", "hit"
   - 필터: CC0 또는 CC BY

2. **Zapsplat** (https://www.zapsplat.com/)
   - 무료 효과음 라이브러리
   - 회원가입 필요 (무료)

3. **Sonniss** (https://sonniss.com/gameaudiogdc)
   - 연간 무료 GDC 사운드 팩
   - 수천 개의 고품질 효과음

## 🎮 게임 내 오디오 사용

### **자동 재생**
- 게임 시작 시 자동으로 배경음악 재생
- 오디오 파일이 없으면 Web Audio API로 생성된 사운드 사용

### **배경음악 전환**
- 메뉴 → 게임플레이 → 보스전 자동 전환
- 부드러운 페이드 인/아웃

### **효과음**
- 발사, 폭발, 아이템 획득 시 자동 재생
- 동시에 여러 효과음 재생 가능

## 📝 라이선스 표기

무료 음악을 사용할 경우, 게임 크레딧에 다음과 같이 표기하세요:

```
Music by Kevin MacLeod (incompetech.com)
Licensed under Creative Commons: By Attribution 4.0 License
http://creativecommons.org/licenses/by/4.0/

Sound Effects from Freesound.org
Licensed under Creative Commons 0 License
```

## 🔧 오디오 파일 형식

- **권장 형식**: MP3 (호환성 최고)
- **대체 형식**: OGG, WAV
- **비트레이트**: 128-192 kbps (음악), 64-128 kbps (효과음)
- **샘플레이트**: 44.1 kHz

## 🎛️ 볼륨 조절

코드에서 볼륨 조절 (game.js):

```javascript
// 배경음악 볼륨 (0.0 ~ 1.0)
audioFiles.bgm.gameplay.volume = 0.4;

// 효과음 볼륨 (0.0 ~ 1.0)
audioFiles.sfx.shoot.volume = 0.3;
```

## ⚠️ 주의사항

1. **파일 크기**: 배경음악은 2-5MB, 효과음은 50-200KB 권장
2. **브라우저 정책**: 일부 브라우저는 사용자 상호작용 전 자동 재생 차단
3. **테스트**: 다양한 브라우저에서 테스트 (Chrome, Firefox, Safari)
4. **저작권**: 반드시 무료 또는 라이선스가 있는 음악만 사용

## 🚀 빠른 시작

1. `assets/audio/bgm/` 폴더 생성
2. `assets/audio/sfx/` 폴더 생성
3. 위에서 추천한 사이트에서 오디오 다운로드
4. 파일명을 정확히 맞춰서 저장
5. 게임 실행 → 자동으로 오디오 로드!

## 💡 팁

- **루프 음악**: 시작과 끝이 자연스럽게 이어지는 음악 선택
- **효과음 믹싱**: 여러 효과음이 동시에 재생될 때 볼륨 조절
- **모바일 최적화**: 파일 크기를 작게 유지
- **테마 일관성**: 모든 오디오가 우주/SF 테마에 맞도록 선택

## 🎨 추천 검색어

- **배경음악**: "space ambient", "synthwave", "retro game music", "sci-fi soundtrack"
- **효과음**: "laser shoot", "space explosion", "powerup sound", "8bit hit"

---

**오디오 파일이 없어도 게임은 정상 작동합니다!**
Web Audio API로 생성된 사운드가 자동으로 사용됩니다.
