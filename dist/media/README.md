# 여행 사진·영상 넣는 곳

- 사진: `public/media/photos/` (jpg, png, webp)
- 영상: `public/media/videos/` (mp4 권장 — H.264 + AAC 가 대부분의 브라우저에서 재생됩니다)

파일을 넣은 뒤 `src/data/media.ts` 의 해당 항목 `src` 에 경로를 적어 주세요.

```ts
{ id: 'eiffel-01', ..., src: 'media/photos/eiffel-01.jpg', ... }
{ id: 'montmartre-video', ..., src: 'media/videos/busking.mp4', ... }
```

- 경로는 `media/...` 처럼 **앞에 `/` 없이** 적어야 GitHub Pages 하위 경로에서도 열립니다.
- 파일이 없거나 경로가 틀려도 게임은 멈추지 않고 손그림 플레이스홀더를 보여 줍니다.
- 사진은 폴라로이드 비율(약 6:5)로 가운데가 잘려 보입니다. 긴 변 1200px 정도면 충분해요.
- 이 폴더의 파일은 GitHub Pages 에 그대로 공개됩니다. 공개해도 괜찮은 사진만 넣어 주세요.
