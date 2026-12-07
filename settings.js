(() => {
const g = id => document.getElementById(id);
const pad = document.querySelector('#settings .pad');
if (!pad) return;

const st = document.createElement('style');
st.textContent = `
#settings .pad{padding-bottom:40px}
.st-sec{background:var(--card);border:1px solid var(--line);border-radius:20px;margin:12px 0;overflow:hidden}
.st-h{width:100%;display:flex;align-items:center;gap:12px;padding:14px 16px;background:none;border:0;color:var(--tx);text-align:left}
.st-h i{font-style:normal;font-size:20px;width:26px;text-align:center}
.st-h .tt{flex:1;min-width:0}
.st-h .tt b{display:block;font-size:16px}
.st-h .tt span{display:block;font-size:12px;color:var(--mut);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.st-h .ch{color:var(--mut);font-size:22px;line-height:1;transition:transform .15s}
.st-sec.open .ch{transform:rotate(90deg)}
.st-b{display:none;padding:2px 16px 16px;border-top:1px solid var(--line)}
.st-sec.open .st-b{display:block}
.st-b .btn{margin-top:10px}
.st-b .row .btn{margin-top:10px}
.st-b .note{margin-top:8px}
.st-b [hidden]{display:none!important}
.st-sub{font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--mut);margin:18px 0 0}
.st-form{margin-top:10px;padding:12px;border-radius:14px;background:rgba(0,0,0,.22)}
.st-link{background:none;border:0;color:var(--ac);font-weight:600;padding:10px 0 0;font-size:13px}
.st-status{margin:4px 4px 0;text-align:center}
.st-status:empty{display:none}
`;
document.head.appendChild(st);

function sec(key, icon, title, subId) {
 const d = document.createElement('div');
 d.className = 'st-sec';
 d.dataset.k = key;
 d.innerHTML = `<button type='button' class='st-h'><i>${icon}</i><div class='tt'><b>${title}</b><span id='${subId}'></span></div><span class='ch'>\u203a</span></button><div class='st-b'></div>`;
 return d;
}
const put = (body, ...nodes) => nodes.forEach(n => { if (n) body.appendChild(n); });
const html = (body, s) => body.insertAdjacentHTML('beforeend', s);
const body = d => d.querySelector('.st-b');

function organize() {
 if (pad.dataset.org) return;
 pad.dataset.org = '1';
 const old = Array.from(pad.querySelectorAll(':scope > .card'));
 const wrap = document.createElement('div');
 wrap.id = 'stWrap';

 const a = sec('acct', '\ud83d\udc64', 'Account', 'stSubAcct');
 const ab = body(a);
 put(ab, g('acctMsg'));
 html(ab, `<div id='stAcctTools'>
<button type='button' class='btn sec full' id='stEmailBtn'>Change Email</button>
<div class='st-form' id='stEmailForm' hidden>
<label>New Email<input id='stNewEmail' type='email' autocomplete='off' autocapitalize='off' autocorrect='off'></label>
<label>Current Password<input id='stEmailPw' type='password' autocomplete='current-password'></label>
<button type='button' class='btn full' id='stEmailGo'>Send Verification Link</button>
<button type='button' class='btn sec full' id='stEmailX'>Cancel</button>
<div class='note'>A link is sent to the new address. Your email only changes after you tap that link.</div>
</div>
<button type='button' class='btn sec full' id='stPwBtn'>Change Password</button>
<div class='st-form' id='stPwForm' hidden>
<label>Current Password<input id='stPwOld' type='password' autocomplete='current-password'></label>
<label>New Password<input id='stPwNew' type='password' autocomplete='new-password' placeholder='At least 6 characters'></label>
<label>Confirm New Password<input id='stPwNew2' type='password' autocomplete='new-password'></label>
<button type='button' class='btn full' id='stPwGo'>Update Password</button>
<button type='button' class='btn sec full' id='stPwX'>Cancel</button>
<button type='button' class='st-link' id='stPwForgot'>Forgot your current password? Email me a reset link</button>
</div>
<div id='stAcctMsg' class='note'></div>
</div>`);
 put(ab, g('acctBtn'));

 const s = sec('sync', '\ud83d\udd04', 'Sync', 'stSubSync');
 const sb = body(s);
 html(sb, `<div class='note'>Your Pops sync automatically between your devices. Use Sync Now if something looks out of date.</div>`);
 put(sb, g('syncNow'), g('syncMsg'));
 html(sb, `<div id='stLast' class='note'></div>`);

 const d = sec('data', '\ud83d\udcbe', 'Backup And Import', 'stSubData');
 const db = body(d);
 html(db, `<div class='st-sub'>Backup</div>`);
 const row = document.createElement('div');
 row.className = 'row';
 put(row, g('export'), g('import'));
 db.appendChild(row);
 put(db, g('importFile'));
 html(db, `<div class='note'>A backup saves every Pop with its photos. Restore adds back anything missing and never deletes anything.</div><div class='st-sub'>Spreadsheet</div>`);
 const lab = (g('settings').querySelector('.impX') || {}).parentNode;
 if (lab) { if (lab.firstChild && lab.firstChild.nodeType === 3) lab.firstChild.textContent = 'Import From Excel'; put(db, lab); }
 const csv = g('expCsv');
 if (csv) { csv.classList.add('full'); csv.textContent = 'Export Spreadsheet (CSV)'; put(db, csv); }
 put(db, g('impMsg'));
 html(db, `<div class='note'>Excel columns: Theme, Collection, Funko Name, Number, Type, Value, Notes.</div>`);
 if (g('export')) g('export').textContent = 'Back Up';
 if (g('import')) g('import').textContent = 'Restore';

 const p = sec('photos', '\ud83d\uddbc\ufe0f', 'Photos', 'stSubPhotos');
 const pb = body(p);
 put(pb, g('bkSize'), g('bkOpt'));
 html(pb, `<div class='st-sub'>Missing Photos</div><div class='note'>Goes through Pops with no photo, one at a time, with five choices each. Each Pop uses one search credit.</div>`);
 put(pb, g('btInfo'), g('btStart'), g('btReset'), g('btMsg'));

 put(wrap, a, s, d, p);
 const status = g('bkMsg');
 if (status) { status.classList.add('st-status'); wrap.appendChild(status); }
 pad.insertBefore(wrap, pad.firstChild);
 old.forEach(c => { c.style.display = 'none'; pad.appendChild(c); });

 wrap.addEventListener('click', e => {
  const h = e.target.closest ? e.target.closest('.st-h') : null;
  if (!h) return;
  const sc = h.parentNode;
  const open = !sc.classList.contains('open');
  wrap.querySelectorAll('.st-sec').forEach(x => x.classList.remove('open'));
  if (open) sc.classList.add('open');
 });
 wireAccount();
 refresh();
}

const say = t => { const m = g('stAcctMsg'); if (m) m.textContent = t; };
const errText = e => {
 const c = e && e.code;
 const map = {
  'auth/requires-recent-login': 'Please sign out, sign in again, then try once more.',
  'auth/missing-password': 'Enter your current password.',
  'auth/invalid-credential': 'Your current password is wrong.',
  'auth/wrong-password': 'Your current password is wrong.',
  'auth/email-already-in-use': 'That email already has an account.',
  'auth/invalid-new-email': 'That email does not look right.',
  'auth/invalid-email': 'That email does not look right.',
  'auth/weak-password': 'The new password must be at least 6 characters.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes.',
  'auth/network-request-failed': 'No connection. Try again when you are online.',
  'auth/operation-not-allowed': 'Firebase does not allow this yet. Check the sign-in settings in your Firebase console.'
 };
 return map[c] || (e && e.message) || 'Something went wrong.';
};
async function me(pw) {
 const m = await fbMods();
 const u = m.auth.currentUser;
 if (!u || !u.email) throw { code: 'auth/requires-recent-login' };
 if (pw !== undefined) {
  if (!pw) throw { code: 'auth/missing-password' };
  await m.Au.reauthenticateWithCredential(u, m.Au.EmailAuthProvider.credential(u.email, pw));
 }
 return { m, u };
}
function showForm(which) {
 const e = g('stEmailForm'), w = g('stPwForm');
 if (e) e.hidden = which !== 'email';
 if (w) w.hidden = which !== 'pw';
 say('');
}
function wireAccount() {
 g('stEmailBtn').addEventListener('click', () => { const open = g('stEmailForm').hidden; showForm(open ? 'email' : ''); });
 g('stPwBtn').addEventListener('click', () => { const open = g('stPwForm').hidden; showForm(open ? 'pw' : ''); });
 g('stEmailX').addEventListener('click', () => showForm(''));
 g('stPwX').addEventListener('click', () => showForm(''));
 g('stEmailGo').addEventListener('click', async () => {
  const ne = g('stNewEmail').value.trim(), pw = g('stEmailPw').value;
  if (!/^\S+@\S+\.\S+$/.test(ne)) { say('Enter a valid new email.'); return; }
  const btn = g('stEmailGo');
  btn.disabled = true;
  say('Checking\u2026');
  try {
   const { m, u } = await me(pw);
   if (ne.toLowerCase() === String(u.email).toLowerCase()) { say('That is already your email.'); return; }
   await m.Au.verifyBeforeUpdateEmail(u, ne);
   g('stEmailPw').value = '';
   showForm('');
   say('Verification link sent to ' + ne + '. Tap the link in that email to finish. Until then, keep signing in with ' + u.email + '. Check your spam folder too.');
  } catch (e) { say(errText(e)); }
  finally { btn.disabled = false; }
 });
 g('stPwGo').addEventListener('click', async () => {
  const o = g('stPwOld').value, n = g('stPwNew').value, n2 = g('stPwNew2').value;
  if (n.length < 6) { say('The new password must be at least 6 characters.'); return; }
  if (n !== n2) { say('The two new passwords do not match.'); return; }
  if (n === o) { say('The new password is the same as the old one.'); return; }
  const btn = g('stPwGo');
  btn.disabled = true;
  say('Updating\u2026');
  try {
   const { m, u } = await me(o);
   await m.Au.updatePassword(u, n);
   ['stPwOld', 'stPwNew', 'stPwNew2'].forEach(id => { g(id).value = ''; });
   showForm('');
   say('Password updated.');
  } catch (e) { say(errText(e)); }
  finally { btn.disabled = false; }
 });
 g('stPwForgot').addEventListener('click', async () => {
  try {
   const { m, u } = await me();
   await m.Au.sendPasswordResetEmail(m.auth, u.email);
   say('Reset link sent to ' + u.email + '. Check your inbox and spam folder.');
  } catch (e) { say(errText(e)); }
 });
}

function refresh() {
 const on = typeof cloudOn === 'function' && cloudOn();
 const set = (id, t) => { const e = g(id); if (e) e.textContent = t; };
 set('stSubAcct', on ? localStorage.getItem('funko_acct') : 'Not signed in');
 const last = +localStorage.getItem('funko_last') || 0;
 const when = last ? new Date(last).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
 set('stSubSync', on ? (when ? 'Last synced ' + when : 'Not synced yet') : 'Sign in to sync');
 set('stLast', on && when ? 'Last synced ' + when + '.' : '');
 set('stSubData', items.length + ' Pops');
 const miss = items.filter(i => !i.photo).length;
 set('stSubPhotos', miss ? miss + ' without a photo' : 'Every Pop has a photo');
 const t = g('stAcctTools');
 if (t) t.hidden = !on;
}

organize();
const gear = g('gear');
if (gear) gear.addEventListener('click', () => setTimeout(() => { organize(); refresh(); }, 120));
const sd = g('settings');
if (sd) new MutationObserver(() => { if (sd.open) setTimeout(refresh, 150); }).observe(sd, { attributes: true, attributeFilter: ['open'] });
})();
