# 이미지 설정 가이드

## 필요한 이미지 파일

제공받은 "Nebula Striker" 이미지를 다음 크기로 변환하여 저장해야 합니다:

### 1. Open Graph 이미지 (소셜 미디어 공유용)
- **파일명**: `og-image.jpg`
- **크기**: 1200 x 630 픽셀
- **용도**: 페이스북, 카카오톡, 디스코드 등에서 링크 공유 시 표시

### 2. 파비콘 (브라우저 탭 아이콘)
- **파일명**: `favicon-32x32.png`
- **크기**: 32 x 32 픽셀
- **용도**: 브라우저 탭에 표시되는 작은 아이콘

- **파일명**: `favicon-16x16.png`
- **크기**: 16 x 16 픽셀
- **용도**: 북마크 등에 표시되는 더 작은 아이콘

### 3. Apple Touch Icon
- **파일명**: `apple-touch-icon.png`
- **크기**: 180 x 180 픽셀
- **용도**: iOS 기기에서 홈 화면에 추가할 때 사용

## 이미지 생성 방법

### 온라인 도구 사용 (추천)
1. **Favicon Generator**: https://realfavicongenerator.net/
   - 원본 이미지 업로드
   - 자동으로 모든 크기 생성
   - 다운로드하여 프로젝트 루트에 저장

2. **Image Resizer**: https://www.iloveimg.com/resize-image
   - 각 크기별로 수동 리사이즈

### Photoshop / GIMP 사용
1. 원본 이미지 열기
2. Image → Image Size
3. 각 크기로 리사이즈하여 저장

### 온라인 무료 도구
- **Canva**: https://www.canva.com/
- **Pixlr**: https://pixlr.com/

## 파일 배치

모든 이미지를 프로젝트 루트 폴더에 저장:
```
space-game2-main/
├── index.html
├── game.js
├── style.css
├── og-image.jpg          ← 여기
├── favicon-32x32.png     ← 여기
├── favicon-16x16.png     ← 여기
└── apple-touch-icon.png  ← 여기
```

## 배포 시 주의사항

`index.html` 파일의 다음 부분을 실제 도메인으로 변경하세요:

```html
<!-- 변경 전 -->
<meta property="og:url" content="https://yourdomain.com/">
<meta property="og:image" content="https://yourdomain.com/og-image.jpg">

<!-- 변경 후 (예시) -->
<meta property="og:url" content="https://nebula-striker.netlify.app/">
<meta property="og:image" content="https://nebula-striker.netlify.app/og-image.jpg">
```

## 테스트 방법

### 파비콘 테스트
1. 브라우저에서 게임 열기
2. 브라우저 탭에 아이콘이 표시되는지 확인

### Open Graph 테스트
1. **Facebook Sharing Debugger**: https://developers.facebook.com/tools/debug/
2. **Twitter Card Validator**: https://cards-dev.twitter.com/validator
3. 게임 URL 입력하여 미리보기 확인

## 빠른 시작

제공받은 이미지를 다음 사이트에서 한 번에 변환:
👉 https://realfavicongenerator.net/

1. 이미지 업로드
2. "Generate your Favicons and HTML code" 클릭
3. 생성된 파일 다운로드
4. 프로젝트 루트에 복사
5. 완료! 🎉
