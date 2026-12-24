/* Site-wide music player. Lives in worlds/. */
(() => {
  const songs = [
    { title: 'I Love You Too Much', file: '../assets/I Love You Too Much.mp3' },
    // add more here later
  ];
  const base = document.currentScript.src;
  const get = k => { try { return JSON.parse(sessionStorage.getItem('music:' + k)); } catch { return null; } };
  const set = (k, v) => { try { sessionStorage.setItem('music:' + k, JSON.stringify(v)); } catch {} };

  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9998;display:flex;align-items:center;gap:8px;padding:6px 12px 6px 6px;background:#2a2038ee;color:#fff3e4;border:1px solid #ffd9a066;border-radius:99px;font:13px sans-serif';
  const btn = 'width:32px;height:32px;border:0;border-radius:50%;background:#ffd9a0;color:#2a2038;font-size:15px;cursor:pointer';
  box.innerHTML = `<button type="button" style="${btn}"></button><button type="button" style="${btn}" aria-label="Next song">⏭</button><span></span><input type="range" min="0" max="1" step="0.05" aria-label="Volume" style="width:70px;accent-color:#ffd9a0"><button type="button" style="${btn}" aria-label="Collapse music player">−</button>`;
  const [play, next, label, volume, frameToggle] = box.children;
  if (songs.length < 2) next.hidden = true, next.style.display = 'none';
  box.addEventListener('keydown', e => e.stopPropagation());
  document.body.append(box);

  let frameCollapsed = false;
  frameToggle.onclick = () => {
    frameCollapsed = !frameCollapsed;
    play.hidden = frameCollapsed;
    next.hidden = frameCollapsed || songs.length < 2;
    label.hidden = frameCollapsed;
    volume.hidden = frameCollapsed;
    box.style.gap = frameCollapsed ? '0' : '8px';
    box.style.padding = frameCollapsed ? '3px' : '6px 12px 6px 6px';
    box.style.background = frameCollapsed ? 'transparent' : '#2a2038ee';
    box.style.borderColor = frameCollapsed ? 'transparent' : '#ffd9a066';
    frameToggle.textContent = frameCollapsed ? '+' : '−';
    frameToggle.setAttribute('aria-label', frameCollapsed ? 'Expand music player' : 'Collapse music player');
  };

  const audio = new Audio();
  let i = (get('track') || 0) % songs.length;
  const draw = () => {
    play.textContent = audio.paused ? '▶' : '❚❚';
    play.setAttribute('aria-label', audio.paused ? 'Play music' : 'Pause music');
    label.textContent = '♪';
    label.title = songs[i].title;
  };
  const load = at => {
    audio.src = new URL(songs[i].file, base);
    if (at) audio.addEventListener('loadedmetadata', () => audio.currentTime = at, { once: true });
    set('track', i); draw();
  };
  const start = () => audio.play().then(() => set('playing', true)).catch(draw);
  const skip = () => { i = (i + 1) % songs.length; load(); };

  volume.value = audio.volume = get('volume') ?? 0.7;
  volume.oninput = () => { audio.volume = volume.value; set('volume', audio.volume); };
  play.onclick = () => { if (audio.paused) start(); else { audio.pause(); set('playing', false); } };
  next.onclick = () => { skip(); start(); };
  audio.onplay = audio.onpause = draw;
  audio.onended = () => { skip(); if (i) start(); else set('playing', false); };
  audio.onerror = () => label.textContent = 'Song not found';
  addEventListener('pagehide', () => set('time', audio.currentTime));

  load(get('time'));
  if (get('playing')) start(); // the browser may ask for a tap first
})();
