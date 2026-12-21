## 모루 스튜디오

카메라로 표정을 읽어 직접 꾸민 3D 캐릭터를 움직이는 맥북용 웹앱입니다. 카메라 영상은 브라우저 안에서만 처리합니다.

벤치마킹 rea -> https://www.onzenga.com

```bash
pnpm install
pnpm run setup   # 얼굴 인식 파일 준비, 처음 한 번
pnpm dev         # http://127.0.0.1:5190
```

- `1`-`7` 표정, `H` 캐릭터만 보기, `⌘Z` 되돌리기, `⇧⌘Z` 다시 하기
- 무대를 끌면 돌아가고, 휠로 확대하며, 두 번 누르면 원래 시점으로 돌아갑니다.
- OBS에서는 `H`를 누른 창을 창 캡처로 잡고, 배경을 초록으로 바꿔 크로마키를 적용합니다.

구조와 항목 추가 방법은 [docs/character-system.md](docs/character-system.md)에 있습니다.
