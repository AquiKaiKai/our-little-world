/* Shared memories for Our Little Universe (Supabase) */
(() => {
  const URL_ = 'https://nkgnaemiookadxbyxfiq.supabase.co';
  const KEY = 'sb_publishable_qB9QWWwGP38DvH0je1zP-Q_0jE-AV6L';   // never the secret / service_role key
  const MAX = 10, BUCKET = 'memories';
  const U = window.OLW;
  if (!U || !window.supabase || URL_.startsWith('YOUR_')) return console.warn('Memories: add your Supabase URL and key in memories.js');
  const db = supabase.createClient(URL_, KEY);
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const check = r => { if (r.error) throw r.error; return r.data; };

  document.head.append(el('style', { textContent: `
.m-btn{font:inherit;font-size:13px;color:#e8ecff;background:#0d1426;border:1px solid #e2caa066;border-radius:99px;padding:9px 16px;cursor:pointer}
.m-add{position:fixed;right:16px;bottom:calc(6.5rem + env(safe-area-inset-bottom,0px));pointer-events:auto;z-index:40}
.m-dlg{margin:auto;width:min(420px,92vw);max-height:88vh;overflow:auto;background:#0d1426;color:#e8ecff;border:1px solid #e2caa055;border-radius:18px;padding:22px}
.m-dlg::backdrop{background:#03050ccc}
.m-dlg form{display:grid;gap:10px}
.m-dlg input,.m-dlg textarea,.m-dlg select{font:inherit;font-size:16px;width:100%;box-sizing:border-box;background:#070b18;color:inherit;border:1px solid #e8ecff33;border-radius:8px;padding:9px}
.m-thumbs{display:flex;flex-wrap:wrap;gap:6px}.m-thumbs button{padding:0;border:0;background:none;cursor:pointer}.m-thumbs img{width:64px;height:64px;object-fit:cover;border-radius:6px;display:block}
.m-strip{position:absolute;inset:0;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;z-index:1}
.m-strip img{flex:0 0 100%;width:100%;height:100%;object-fit:contain;scroll-snap-align:center;background:#05070f}
.m-nav{position:absolute;top:8px;right:8px;display:flex;gap:6px;align-items:center;z-index:2}.m-nav .m-btn{padding:3px 10px}
` }));

  const dlg = el('dialog', { className: 'm-dlg' });
  document.body.append(dlg);
  dlg.addEventListener('keydown', e => e.stopPropagation());
  const show = (...kids) => { dlg.replaceChildren(...kids); if (!dlg.open) dlg.showModal(); };
  const button = (text, onclick, type = 'button') => el('button', { className: 'm-btn', type, textContent: text, onclick });

  function login() {
    const email = el('input', { type: 'email', required: true, placeholder: 'Email' });
    const pass = el('input', { type: 'password', required: true, placeholder: 'Password' });
    const msg = el('p');
    show(el('form', { onsubmit: async e => {
      e.preventDefault();
      const { error } = await db.auth.signInWithPassword({ email: email.value, password: pass.value });
      if (error) return msg.textContent = error.message;
      await load(); addForm();
    } }, el('h2', { textContent: 'Sign in' }), email, pass, msg, button('Sign in', null, 'submit'), button('Close', () => dlg.close())));
  }

  async function shrink(file) {
    const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = el('canvas', { width: img.width * k, height: img.height * k });
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('Could not read photo')), 'image/jpeg', .82));
  }

  // Returns the photos that failed, so they can be retried
  async function upload(memoryId, items, status) {
    const failed = [];
    for (const [i, item] of items.entries()) {
      status.textContent = `Uploading ${i + 1} of ${items.length}`;
      try {
        const path = `${memoryId}/${item.position}-${crypto.randomUUID()}.jpg`;
        check(await db.storage.from(BUCKET).upload(path, await shrink(item.file), { contentType: 'image/jpeg' }));
        check(await db.from('memory_photos').insert({ memory_id: memoryId, path, position: item.position }));
      } catch (err) { console.error(err); failed.push(item); }
    }
    return failed;
  }

  function addForm() {
    let files = [];
    const title = el('input', { required: true, maxLength: 80, placeholder: 'Title' });
    const date = el('input', { type: 'date', required: true });
    const message = el('textarea', { required: true, rows: 4, placeholder: 'What happened?' });
    const joke = el('input', { placeholder: 'Inside joke (optional)' });
    const quote = el('input', { placeholder: 'A line to keep (optional)' });
    const thumbs = el('div', { className: 'm-thumbs' }), status = el('p');
    const draw = () => {
      thumbs.querySelectorAll('img').forEach(i => URL.revokeObjectURL(i.src));
      thumbs.replaceChildren(...files.map((f, i) => el('button', { type: 'button', title: 'Remove photo', onclick: () => { files.splice(i, 1); draw(); } }, el('img', { src: URL.createObjectURL(f), alt: f.name }))));
    };
    const picker = el('input', { type: 'file', accept: 'image/*', multiple: true, onchange: () => {
      files.push(...picker.files); picker.value = '';
      status.textContent = files.length > MAX ? `Only ${MAX} photos per memory` : '';
      files = files.slice(0, MAX); draw();
    } });
    const save = button('Save memory', null, 'submit');
    const finish = async (id, items) => {
      const failed = await upload(id, items, status);
      await load();
      if (!failed.length) { dlg.close(); U.UI.enterUniverse(true); return U.UI.openMemory(id); }
      status.textContent = `Memory saved, but ${failed.length} photo(s) failed.`;
      save.replaceWith(button('Retry photos', e => { e.target.disabled = true; finish(id, failed).finally(() => e.target.disabled = false); }));
    };
    show(el('form', { onsubmit: async e => {
      e.preventDefault(); save.disabled = true;
      try {
        const row = check(await db.from('memories').insert({ constellation_id: date.value.slice(0, 7), title: title.value, happened_on: date.value, message: message.value, joke: joke.value, quote: quote.value, x: 0, y: 0 }).select().single());
        await finish(row.id, files.map((file, position) => ({ file, position })));
      } catch (err) { status.textContent = `Not saved: ${err.message}`; save.disabled = false; }
    } }, el('h2', { textContent: 'Add a star' }), title, date, message, joke, quote, picker, thumbs, status, save, button('Close', () => dlg.close())));
  }

  function toStar(m) {
    return { id: m.id, shared: true, month: m.happened_on.slice(0, 7), name: m.title, title: m.title,
      designation: 'Added by us', ra: '', dec: '', spectralType: 'A', magnitude: 1.7,
      date: new Date(m.happened_on + 'T00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
      message: m.message, insideJoke: m.joke, poeticQuote: m.quote,
      photos: m.memory_photos.sort((a, b) => a.position - b.position).map(p => p.path),
      plateGradient: 'linear-gradient(145deg,#101520,#1c2433 55%,#0c1018)' };
  }

  // One constellation per month, spiralling outward from the oldest
  function arrange(stars) {
    U.StarsData.length = 0; U.StarMap.clear(); U.Constellations.length = 0; U.ConstellationMap.clear();
    const months = Map.groupBy ? Map.groupBy(stars, s => s.month) : stars.reduce((map, s) => map.set(s.month, [...(map.get(s.month) || []), s]), new Map());
    [...months].forEach(([month, list], i) => {
      const r = 420 * Math.sqrt(i), a = i * 2.4;
      const c = { id: month, center: { x: r * Math.cos(a), y: r * Math.sin(a) },
        name: new Date(month + '-01T00:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        subtitle: `${list.length} ${list.length > 1 ? 'memories' : 'memory'}`,
        edges: list.slice(1).map((s, j) => [list[j].id, s.id]) };
      U.Constellations.push(c); U.ConstellationMap.set(c.id, c);
      list.forEach((s, j) => {
        const d = 48 * Math.sqrt(j + .5), t = j * 2.4;
        Object.assign(s, { constellationId: c.id, x: c.center.x + d * Math.cos(t), y: c.center.y + d * Math.sin(t) });
        U.StarsData.push(s); U.StarMap.set(s.id, s);
      });
    });
    document.getElementById('constellation-menu-list').replaceChildren(...U.Constellations.map(c => el('button',
      { type: 'button', className: 'menu-item', onclick: () => { U.UI.closeMemory(); U.UI.toggleMenu(false); U.Camera.focusConstellation(c); } },
      el('span', { className: 'menu-item-title', textContent: c.name }), el('span', { className: 'menu-item-sub', textContent: c.subtitle }))));
  }

  async function load() {
    const rows = check(await db.from('memories').select('*, memory_photos(path, position)').order('happened_on').order('created_at'));
    arrange(rows.map(toStar));
  }

  U.UI.stepStar = dir => {
    const i = U.StarsData.findIndex(s => s.id === U.State.selectedStarId), n = U.StarsData.length;
    if (i >= 0) U.UI.openMemory(U.StarsData[(i + dir + n) % n].id);
  };
  U.StarsData.length = 0; U.StarMap.clear(); U.Constellations.length = 0; U.ConstellationMap.clear(); // hide the sample stars

  async function remove(star) {
    if (!confirm(`Delete “${star.title}” and its photos?`)) return;
    try {
      if (star.photos.length) check(await db.storage.from(BUCKET).remove(star.photos));
      check(await db.from('memories').delete().eq('id', star.id));
      U.UI.closeMemory(); await load();
    } catch (err) { alert(`Not deleted: ${err.message}`); }
  }

  const open = U.UI.openMemory.bind(U.UI);
  U.UI.openMemory = async id => {
    open(id);
    const star = U.StarMap.get(id), plate = document.getElementById('mem-plate');
    plate.querySelectorAll('.m-strip,.m-nav').forEach(n => n.remove());
    if (!star?.shared) return;
    const nav = el('div', { className: 'm-nav' });
    plate.style.position = 'relative'; plate.append(nav);
    nav.append(button('Delete', () => remove(star)));
    if (!star.photos.length) return;
    const { data, error } = await db.storage.from(BUCKET).createSignedUrls(star.photos, 3600);
    if (error || U.State.selectedStarId !== id || !nav.isConnected) return;
    const strip = el('div', { className: 'm-strip' }, ...data.map((d, i) => el('img', { src: d.signedUrl, alt: `${star.title}, photo ${i + 1}` })));
    plate.append(strip);
    if (data.length > 1) {
      const count = el('span', { textContent: `1 / ${data.length}` });
      const go = d => strip.scrollBy({ left: d * strip.clientWidth, behavior: 'smooth' });
      strip.onscroll = () => count.textContent = `${Math.round(strip.scrollLeft / strip.clientWidth) + 1} / ${data.length}`;
      nav.prepend(button('‹', () => go(-1)), count, button('›', () => go(1)));
    }
  };

  const add = button('Add a star', async () => (await db.auth.getSession()).data.session ? addForm() : login());
  add.classList.add('m-add');
  (document.getElementById('hud-layer') || document.body).append(add);
  db.auth.getSession().then(async ({ data }) => { if (data.session) { await load(); U.UI.handleDeepLink(); } }).catch(console.error);
})();
