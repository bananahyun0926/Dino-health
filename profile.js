// 프로필 사진 추가, 테마 모드 선택 제거(라이트 고정), 수동 친구 목록 숨김
(() => {
  const hide = n => { if (n) n.style.display = 'none'; };
  hide(document.querySelector('.theme-seg')?.closest('.field'));
  applyTheme('light');

  const nameInput = document.getElementById('friend-name-input');
  if (nameInput) {
    hide(nameInput.parentElement.previousElementSibling); // '친구 목록' 제목
    hide(nameInput.parentElement);
    hide(document.getElementById('friends-list'));
  }
  const sub = document.querySelector('#sheet-profile .sheet-sub');
  if (sub) sub.textContent = '사진 · 이름 · 친구를 관리해요';

  const avatar = document.getElementById('prof-avatar-lg');
  const file = document.createElement('input');
  file.type = 'file';
  file.accept = 'image/*';
  file.hidden = true;
  avatar.after(file);
  avatar.setAttribute('role', 'button');
  avatar.setAttribute('aria-label', '프로필 사진 바꾸기');
  avatar.style.cursor = 'pointer';
  avatar.onclick = () => file.click();

  const headerButton = () => [...document.querySelectorAll('button')].find(b => (b.getAttribute('onclick') || '').includes('openProfileSheet'));
  function paint() {
    const photo = localStorage.getItem('user_photo');
    if (!photo) return;
    for (const n of [avatar, headerButton()?.querySelector('span') || headerButton()]) {
      if (!n) continue;
      n.style.backgroundImage = `url("${photo}")`;
      n.style.backgroundSize = 'cover';
      n.style.backgroundPosition = 'center';
      n.style.color = 'transparent';
    }
  }
  file.onchange = () => {
    const f = file.files[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      // 가운데를 정사각형으로 잘라 160px로 줄여 저장
      const c = document.createElement('canvas');
      c.width = c.height = 160;
      const s = Math.min(img.width, img.height);
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 160, 160);
      URL.revokeObjectURL(url);
      try { localStorage.setItem('user_photo', c.toDataURL('image/jpeg', 0.8)); } catch (e) { return showToast('사진을 저장하지 못했어요'); }
      paint();
      showToast('프로필 사진을 바꿨어요');
    };
    img.onerror = () => showToast('이 사진은 열 수 없어요');
    img.src = url;
    file.value = '';
  };
  paint();
  new MutationObserver(paint).observe(headerButton() || avatar, { childList: true, subtree: true });
})();
