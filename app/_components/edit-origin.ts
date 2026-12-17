// 상세에서 수정하러 온 메모. 저장 후 그 상세로 "뒤로" 돌아가기 위해 기억한다.
let origin: string | null = null;

export function rememberEditOrigin(id: string) {
  origin = id;
}

export function takeEditOrigin(id: string) {
  const same = origin === id;
  origin = null;
  return same;
}
