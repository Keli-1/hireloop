const { api, html, toast, modal, money, date, ago, formData, fileToDataUrl, authView, actions, shell, requireUser } = UI;
const STAGES = ['applied', 'reviewing', 'interview', 'offered', 'hired', 'rejected'];
const stageBadge = (s) => html`<span class="badge ${{ interview: 'info', offered: 'ok', hired: 'ok', rejected: 'err', reviewing: 'warn' }[s] || ''}">${s}</span>`;
const salary = (j) => (j.salary_min || j.salary_max ? `${money(j.salary_min || j.salary_max).replace('.00', '')}${j.salary_max && j.salary_min ? ' – ' + money(j.salary_max).replace('.00', '') : ''}/mo` : 'Salary not stated');
const logo = (src, name) => (src ? html`<img class="logo-img" src="${src}" alt="${name} logo">` : html`<span class="logo-img avatar ph" style="border-radius:12px;display:grid">${UI.initials(name)}</span>`);
const jobRow = (j) => html`<a class="job" href="#/job/${j.id}">${logo(j.logo, j.company)}<div><strong>${j.title}</strong><div class="muted small">${j.company} · ${j.location}${j.remote ? ' · Remote OK' : ''} · ${ago(j.created_at)}</div>
  <div class="tags mt" style="margin-top:6px"><span class="badge info">${j.type}</span><span class="badge">${j.experience}</span><span class="badge">${j.category}</span></div></div><span class="salary">${salary(j)}</span></a>`;
const askLogin = () => { toast('Log in as a job seeker first', 'err'); location.hash = '#/login'; };

async function home(_, __, el) {
  const [meta, jobs] = await Promise.all([api('/meta'), api('/jobs')]);
  const st = meta.stats;
  el.innerHTML = String(html`<section class="rhero bleed"><div class="wrap rhero__in">
    <div class="ghostword" aria-hidden="true">HIRELOOP</div>
    <div class="fcard fcard--left"><img src="/img/office-warm.jpg?w=500" alt="Team meeting"><b>${st.jobs}+ Open Roles</b><span>Connecting the right talent with the right opportunities</span></div>
    <div class="phone"><div class="phone__screen"><small>${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</small><b class="phone__time">9:41</b>
      <div class="phone__icon">👥</div><p>Find Jobs<br>Find Talent<br>Build Futures</p>
      <div class="phone__menu"><span>🔍<br>Find jobs</span><span>＋<br>Post jobs</span><span>♡<br>Saved</span></div>
      <div class="phone__act"><small>Recent activity</small>${jobs.slice(0, 2).map((j) => html`<a href="#/job/${j.id}"><b>${j.title}</b><span>${j.company}</span></a>`)}</div></div></div>
    <div class="fcard fcard--who"><img src="/img/seeker.jpg?w=200" alt=""><div><b>@hireloop</b><span>Recruitment portal</span></div></div>
    <div class="pillcard pillcard--emp"><span class="faces"><i></i><i></i><i></i></span><div><b>${st.companies}+</b><span>Active employers</span></div></div>
    <div class="pillcard pillcard--ver"><span class="shieldic">✓</span><div><b>Verified profiles</b><span>${st.seekers} candidates</span></div></div>
    <img class="people" src="/img/office-plants.jpg?w=700" alt="Professionals at work">
    <form class="jobsearch" id="js"><input name="q" placeholder="Job title, skill or company" aria-label="Keyword"><input name="location" placeholder="City or Remote" aria-label="Location"><button class="btn primary">Get Started Now →</button></form>
  </div></section>
  <div class="featstrip">${[['👤', 'Top Talent', 'Access to the best'], ['✔', 'Verified Candidates', 'Profiles checked'], ['🏢', 'Industry Experts', 'Skilled professionals'], ['⏱', 'Fast Hiring', 'Save your time'], ['⚙', 'Custom Pipelines', 'Drag-and-drop stages'], ['₵', 'Cost Effective', 'Free to post'], ['💬', 'End-to-End Support', "We're with you"]].map(([i, b, t]) => html`<div><i>${i}</i><p><b>${b}</b><small>${t}</small></p></div>`)}</div>
  <section class="process">
    <div class="pcell pcell--wave"><h2>How our process works: a step-by-step guide</h2></div>
    <div class="pcell pcell--photo"><img src="/img/hero.jpg?w=700" alt="Recruiter at a laptop"><div class="step"><span>01</span><b>POST A JOB</b><p>Tell us what you need and we'll put your role in front of the right candidates.</p><a href="#/register">↗</a></div></div>
    <div class="pcell pcell--vert"><b>FIND THE RIGHT TALENT FOR YOUR BUSINESS</b></div>
    <div class="pcell pcell--wide"><div><span>02 · 03</span><b>REVIEW &amp; GET MATCHES</b></div>
      <div class="minphone"><b>9:41</b><div><small>New applicants</small>${st.seekers} candidates ready to review</div></div>
      <p>Move applicants through a simple board — applied, reviewing, interview, offered, hired — and hire faster.</p></div>
  </section>
  <section class="about"><div><span class="eyebrow">About us</span><h2>We connect talent with opportunities</h2>
    <p class="muted">HireLoop bridges the gap between skilled professionals and leading companies across Ghana and remote, so both sides build successful futures.</p>
    <div class="astats"><div><i>👥</i><b>${st.seekers}+</b><small>Candidates</small></div><div><i>🛡</i><b>${st.companies}</b><small>Companies</small></div><div><i>⏱</i><b>${st.jobs}</b><small>Open jobs</small></div></div></div>
    <div class="hexpic"><img src="/img/office-lounge.jpg?w=700" alt="Team reviewing candidates"></div></section>
  <section><div class="row between"><div><span class="eyebrow">Browse by category</span><h2 class="caps">Tailored roles for every career</h2></div><a class="more" href="#/jobs">Explore all jobs →</a></div>
    <div class="svc">${meta.categories.slice(0, 5).map((c) => html`<a href="#/jobs?category=${encodeURIComponent(c.name)}"><i>✦</i><b>${c.name}</b><small>${c.n} open ${c.n === 1 ? 'role' : 'roles'}</small><span>→</span></a>`)}</div></section>
  <div class="section-title"><h2 class="caps">Latest jobs</h2><a class="more" href="#/jobs">All jobs →</a></div><div class="stack">${jobs.slice(0, 5).map(jobRow)}</div>
  <section class="ctaband"><div><h2>Ready to find the right talent?</h2><p>Let's build the future of your team together.</p></div><a class="btn" href="#/register">Get Started Now →</a></section>`);
  el.querySelector('#js').onsubmit = (e) => { e.preventDefault(); location.hash = '#/jobs?' + new URLSearchParams(Object.entries(formData(e.target)).filter(([, v]) => v)); };
}

async function jobs(_, q, el) {
  const [meta, list] = await Promise.all([api('/meta'), api('/jobs?' + new URLSearchParams(q))]);
  const sel = (k, v) => (q[k] === v ? 'selected' : '');
  el.innerHTML = String(html`<div class="layout"><form class="card stack" id="f" style="align-self:start"><h3 style="margin:0">Filter jobs</h3>
    <label>Keyword<input name="q" value="${q.q || ''}"></label><label>Location<input name="location" value="${q.location || ''}"></label>
    <label>Category<select name="category"><option value="">All</option>${meta.categories.map((c) => html`<option ${sel('category', c.name)}>${c.name}</option>`)}</select></label>
    <label>Job type<select name="type"><option value="">Any</option>${['Full-time', 'Part-time', 'Contract', 'Internship'].map((t) => html`<option ${sel('type', t)}>${t}</option>`)}</select></label>
    <label>Experience<select name="experience"><option value="">Any</option>${['Entry-level', 'Mid-level', 'Senior'].map((t) => html`<option ${sel('experience', t)}>${t}</option>`)}</select></label>
    <label>Minimum pay (GHS/mo)<input name="salary" type="number" min="0" value="${q.salary || ''}"></label>
    <label class="row" style="font-weight:500"><input type="checkbox" name="remote" value="1" ${q.remote ? 'checked' : ''}> Remote OK</label>
    <button class="btn primary">Apply filters</button><a class="btn ghost" href="#/jobs">Reset</a></form>
    <section><div class="row between"><h1>${list.length} jobs</h1><select aria-label="Sort" style="width:auto" onchange="location.hash='#/jobs?'+new URLSearchParams({...Object.fromEntries(new URLSearchParams(location.hash.split('?')[1]||'')),sort:this.value})"><option value="">Newest</option><option value="salary" ${sel('sort', 'salary')}>Highest pay</option></select></div>
    ${list.length ? html`<div class="stack">${list.map(jobRow)}</div>` : html`<div class="empty"><h3>No jobs match</h3><a class="btn" href="#/jobs">Clear filters</a></div>`}</section></div>`);
  el.querySelector('#f').onsubmit = (e) => { e.preventDefault(); location.hash = '#/jobs?' + new URLSearchParams(Object.entries(formData(e.target)).filter(([, v]) => v)); };
}

async function job({ id }, _, el) {
  const j = await api('/jobs/' + id); const u = UI.user; const c = j.company_info;
  el.innerHTML = String(html`<p><a href="#/jobs">← All jobs</a></p><div class="cols-2"><section>
    <div class="row">${logo(j.logo, j.company)}<div><h1 style="margin:0">${j.title}</h1><a href="#/company/${c.id}">${j.company}</a> <span class="muted">· ${j.location}${j.remote ? ' · Remote OK' : ''}</span></div></div>
    <div class="tags mt"><span class="badge info">${j.type}</span><span class="badge">${j.experience}</span><span class="badge">${j.category}</span>${j.deadline ? html`<span class="badge warn">Apply by ${date(j.deadline)}</span>` : ''}</div>
    <h3 class="mt">About the role</h3><p class="prewrap">${j.description}</p>${j.requirements ? html`<h3>Requirements</h3><ul>${j.requirements.split('\n').filter(Boolean).map((r) => html`<li>${r}</li>`)}</ul>` : ''}
    ${j.skills ? html`<h3>Skills</h3><div class="tags">${j.skills.split(',').map((s) => html`<span class="chip">${s.trim()}</span>`)}</div>` : ''}</section>
  <aside class="stack" style="align-content:start"><div class="card stack"><span class="salary" style="font-size:1.3rem">${salary(j)}</span><span class="muted small">${j.applicants} applicants · ${j.views} views · posted ${ago(j.created_at)}</span>
    ${j.applied ? html`<div class="card" style="background:var(--surface-2)">You applied ${ago(j.applied.created_at)} · ${stageBadge(j.applied.status)}</div>`
      : u?.role === 'employer' ? '' : html`<button class="btn primary block" data-act="apply">Apply now</button>`}
    ${u ? html`<button class="btn block" data-act="save">${j.saved ? '★ Saved' : '☆ Save job'}</button>` : ''}</div>
    <a class="card" href="#/company/${c.id}" style="color:inherit"><b>${c.name}</b><p class="muted small" style="margin:4px 0 0">${c.industry} · ${c.size} people · ${c.location}</p><p class="small" style="margin:8px 0 0">${c.about}</p></a></aside></div>
  ${j.similar.length ? html`<div class="section-title"><h2>Similar jobs</h2></div><div class="stack">${j.similar.map(jobRow)}</div>` : ''}`);
  actions(el, {
    save: async () => { const r = await api.post(`/jobs/${id}/save`); toast(r.saved ? 'Job saved' : 'Removed from saved'); job({ id }, _, el); },
    apply: async () => {
      if (!u || u.role !== 'seeker') return askLogin();
      const p = await api('/profile');
      modal(String(html`<form id="ap" class="stack"><h2>Apply: ${j.title}</h2><label>Cover letter<textarea name="cover_letter" rows="6" placeholder="Why are you a good fit?"></textarea></label>
        <label>CV (PDF)${p.resume ? html` — <a href="${p.resume}" target="_blank">use profile CV</a> or upload a new one` : ''}<input name="cv" type="file" accept="application/pdf" ${p.resume ? '' : 'required'}></label><button class="btn primary">Send application</button></form>`),
      { onMount: (m, close) => m.querySelector('#ap').onsubmit = async (e) => {
        e.preventDefault(); const d = formData(e.target); delete d.cv;
        try { const f = e.target.cv.files[0]; if (f) d.resume_file = await fileToDataUrl(f); await api.post(`/jobs/${id}/apply`, d); close(); toast('Application sent. Good luck!'); job({ id }, _, el); } catch (err) { toast(err.message, 'err'); }
      } });
    },
  });
}

async function companies() {
  const list = await api('/companies');
  return html`<h1>Companies hiring</h1><div class="grid" style="--min:280px">${list.map((c) => html`<a class="tile" href="#/company/${c.id}"><div class="media" style="aspect-ratio:16/8"><img loading="lazy" src="${c.cover || '/img/hero.jpg'}" alt=""></div>
    <div class="body"><div class="row">${logo(c.logo, c.name)}<div><strong>${c.name}</strong><div class="muted small">${c.industry} · ${c.location}</div></div></div><span class="small">${c.open_jobs} open jobs</span></div></a>`)}</div>`;
}
async function company({ id }) {
  const c = await api('/companies/' + id);
  return html`<div class="cover mb"><img src="${c.cover || '/img/hero.jpg'}" alt=""></div><div class="row mb">${logo(c.logo, c.name)}<div><h1 style="margin:0">${c.name}</h1><span class="muted">${c.industry} · ${c.size} people · ${c.location}</span> ${c.website ? html`· <a href="${c.website}" target="_blank" rel="noopener">Website</a>` : ''}</div></div>
  <p>${c.about}</p><h2>Open jobs (${c.jobs.length})</h2><div class="stack">${c.jobs.map(jobRow)}</div>`;
}

async function applications(_, __, el) {
  requireUser('seeker'); const list = await api('/my/applications');
  el.innerHTML = String(html`<h1>My applications</h1>${list.length ? html`<div class="card flush table-wrap"><table><thead><tr><th>Job</th><th>Applied</th><th>Stage</th><th></th></tr></thead><tbody>
    ${list.map((a) => html`<tr><td><div class="row">${logo(a.logo, a.company)}<div><a href="#/job/${a.job_id}">${a.title}</a><div class="muted small">${a.company} · ${a.location}</div></div></div></td><td>${date(a.created_at)}</td><td>${stageBadge(a.status)}<div class="muted small">updated ${ago(a.updated_at)}</div></td>
    <td class="right">${['applied', 'reviewing'].includes(a.status) ? html`<button class="btn sm ghost danger" data-act="withdraw" data-id="${a.id}">Withdraw</button>` : ''}</td></tr>`)}</tbody></table></div>`
    : html`<div class="empty"><h3>No applications yet</h3><a class="btn primary" href="#/jobs">Find jobs</a></div>`}`);
  actions(el, { withdraw: async (b) => { if (!confirm('Withdraw this application?')) return; await api.del('/my/applications/' + b.dataset.id); toast('Application withdrawn'); applications(_, __, el); } });
}
async function saved() { requireUser(); const list = await api('/my/saved'); return html`<h1>Saved jobs</h1>${list.length ? html`<div class="stack">${list.map(jobRow)}</div>` : html`<div class="empty">No saved jobs yet.</div>`}`; }

async function profile(_, __, el) {
  const u = requireUser(); const p = await api('/profile');
  if (u.role !== 'seeker') return html`<section class="auth-card card row">${UI.avatar(p, 56)}<div><h2 style="margin:0">${p.name}</h2><span class="muted">${p.email}</span></div></section>`;
  el.innerHTML = String(html`<form class="card stack" id="pf" style="max-width:720px;margin:auto"><div class="row">${UI.avatar(p, 64)}<div><h1 style="margin:0">Candidate profile</h1><span class="muted">Employers see this when you apply.</span></div></div>
    <div class="row"><label class="grow">Full name<input name="name" value="${p.name}"></label><label class="grow">Headline<input name="headline" value="${p.headline || ''}" placeholder="e.g. Junior SOC analyst"></label></div>
    <div class="row"><label class="grow">Location<input name="location" value="${p.location || ''}"></label><label class="grow">Phone<input name="phone" value="${p.phone || ''}"></label></div>
    <label>Skills (comma separated)<input name="skills" value="${p.skills || ''}"></label><label>Experience<textarea name="experience">${p.experience || ''}</textarea></label><label>Education<textarea name="education">${p.education || ''}</textarea></label>
    <label>Links (LinkedIn, GitHub, portfolio)<input name="links" value="${p.links || ''}"></label>
    <div class="row"><label class="grow">Photo<input name="photo" type="file" accept="image/*"></label><label class="grow">CV (PDF) ${p.resume ? html`— <a href="${p.resume}" target="_blank">current CV</a>` : ''}<input name="cv" type="file" accept="application/pdf"></label></div>
    <button class="btn primary">Save profile</button></form>`);
  el.querySelector('#pf').onsubmit = async (e) => {
    e.preventDefault(); const d = formData(e.target); delete d.photo; delete d.cv;
    try { const ph = e.target.photo.files[0], cv = e.target.cv.files[0]; if (ph) d.avatar = await fileToDataUrl(ph); if (cv) d.resume_file = await fileToDataUrl(cv); await api.put('/profile', d); toast('Profile saved'); profile(_, __, el); } catch (err) { toast(err.message, 'err'); }
  };
}

// ---------- employer ----------
const jobForm = (j = {}) => html`<form id="jf" class="stack"><h2>${j.id ? 'Edit job' : 'Post a job'}</h2><label>Job title<input name="title" required value="${j.title || ''}"></label>
  <div class="row"><label class="grow">Category<select name="category">${['Engineering', 'Security', 'Design', 'Product', 'IT Support', 'Data', 'Sales', 'Operations'].map((x) => html`<option ${j.category === x ? 'selected' : ''}>${x}</option>`)}</select></label>
    <label class="grow">Type<select name="type">${['Full-time', 'Part-time', 'Contract', 'Internship'].map((x) => html`<option ${j.type === x ? 'selected' : ''}>${x}</option>`)}</select></label>
    <label class="grow">Experience<select name="experience">${['Entry-level', 'Mid-level', 'Senior'].map((x) => html`<option ${j.experience === x ? 'selected' : ''}>${x}</option>`)}</select></label></div>
  <div class="row"><label class="grow">Location<input name="location" required value="${j.location || ''}"></label><label class="row" style="font-weight:500"><input type="checkbox" name="remote" ${j.remote ? 'checked' : ''}> Remote OK</label></div>
  <div class="row"><label class="grow">Salary from (GHS/mo)<input name="salary_min" type="number" min="0" value="${j.salary_min || ''}"></label><label class="grow">Salary to<input name="salary_max" type="number" min="0" value="${j.salary_max || ''}"></label><label class="grow">Deadline<input name="deadline" type="date" value="${j.deadline || ''}"></label></div>
  <label>Description<textarea name="description" required rows="5">${j.description || ''}</textarea></label><label>Requirements (one per line)<textarea name="requirements">${j.requirements || ''}</textarea></label>
  <label>Skills (comma separated)<input name="skills" value="${j.skills || ''}"></label><button class="btn primary">${j.id ? 'Save changes' : 'Publish job'}</button></form>`;

async function employer(_, __, el) {
  requireUser('employer');
  const [co, list, stats] = await Promise.all([api('/employer/company'), api('/employer/jobs'), api('/employer/stats')]);
  const coForm = (c = {}) => html`<form id="cf" class="stack"><h2>Company profile</h2><label>Company name<input name="name" required value="${c.name || ''}"></label>
    <div class="row"><label class="grow">Industry<input name="industry" value="${c.industry || ''}"></label><label class="grow">Size<select name="size">${['1–10', '11–50', '51–200', '201–1000', '1000+'].map((s) => html`<option ${c.size === s ? 'selected' : ''}>${s}</option>`)}</select></label></div>
    <div class="row"><label class="grow">Location<input name="location" value="${c.location || ''}"></label><label class="grow">Website<input name="website" type="url" value="${c.website || ''}"></label></div>
    <label>About<textarea name="about">${c.about || ''}</textarea></label><div class="row"><label class="grow">Logo<input name="logoFile" type="file" accept="image/*"></label><label class="grow">Cover photo<input name="coverFile" type="file" accept="image/*"></label></div><button class="btn primary">Save company</button></form>`;
  if (!co) {
    el.innerHTML = String(html`<div class="card" style="max-width:680px;margin:auto">${coForm()}</div>`);
    return bindCo(el.querySelector('#cf'), () => employer(_, __, el));
  }
  el.innerHTML = String(html`<div class="row between mb"><div class="row">${logo(co.logo, co.name)}<div><h1 style="margin:0">${co.name}</h1><a href="#/company/${co.id}">Public page</a> · <a href="#" data-act="editCo">Edit company</a></div></div><button class="btn primary" data-act="post">+ Post a job</button></div>
  <div class="grid mb" style="--min:170px">${[['Open jobs', stats.open], ['Applicants', stats.applicants], ['New this week', stats.newWeek], ['Job views', stats.views]].map(([k, v]) => html`<div class="card stat"><span>${k}</span><b>${v}</b></div>`)}</div>
  <div class="card flush table-wrap"><table><thead><tr><th>Job</th><th>Pipeline</th><th>Status</th><th></th></tr></thead><tbody>
  ${list.map((j) => html`<tr><td><a href="#/job/${j.id}">${j.title}</a><div class="muted small">${j.type} · ${j.location} · ${j.views} views</div></td>
    <td class="small">${STAGES.filter((s) => j.pipeline[s]).map((s) => html`${stageBadge(s)} ${j.pipeline[s]} `)}${j.applicants ? '' : html`<span class="muted">No applicants yet</span>`}</td>
    <td>${j.status === 'open' ? html`<span class="badge ok">Open</span>` : html`<span class="badge">Closed</span>`}</td>
    <td class="right"><a class="btn sm primary" href="#/employer/job/${j.id}">Applicants (${j.applicants})</a> <button class="btn sm" data-act="edit" data-id="${j.id}">Edit</button>
      <button class="btn sm" data-act="toggle" data-id="${j.id}" data-s="${j.status === 'open' ? 'closed' : 'open'}">${j.status === 'open' ? 'Close' : 'Reopen'}</button> <button class="btn sm ghost danger" data-act="del" data-id="${j.id}">Delete</button></td></tr>`)}</tbody></table>
  ${list.length ? '' : html`<div class="empty">No jobs yet. Post your first one.</div>`}</div>`);
  const reload = () => employer(_, __, el);
  const bindJob = (submit) => (m, close) => m.querySelector('#jf').onsubmit = async (e) => { e.preventDefault(); const d = formData(e.target); d.remote = !!d.remote; try { await submit(d); close(); reload(); } catch (err) { toast(err.message, 'err'); } };
  actions(el, {
    editCo: () => modal(String(coForm(co)), { onMount: (m, close) => bindCo(m.querySelector('#cf'), () => { close(); reload(); }) }),
    post: () => modal(String(jobForm()), { onMount: bindJob(async (d) => { await api.post('/employer/jobs', d); toast('Job published'); }) }),
    edit: (b) => { const j = list.find((x) => x.id === +b.dataset.id); modal(String(jobForm(j)), { onMount: bindJob(async (d) => { await api.put('/employer/jobs/' + j.id, d); toast('Job updated'); }) }); },
    toggle: async (b) => { await api.put('/employer/jobs/' + b.dataset.id, { status: b.dataset.s }); reload(); },
    del: async (b) => { if (!confirm('Delete this job and its applications?')) return; await api.del('/employer/jobs/' + b.dataset.id); reload(); },
  });
}
function bindCo(form, done) {
  form.onsubmit = async (e) => {
    e.preventDefault(); const d = formData(form); delete d.logoFile; delete d.coverFile;
    try { const l = form.logoFile.files[0], c = form.coverFile.files[0]; if (l) d.logo = await fileToDataUrl(l); if (c) d.cover = await fileToDataUrl(c); await api.put('/employer/company', d); toast('Company saved'); done(); } catch (err) { toast(err.message, 'err'); }
  };
}

async function pipeline({ id }, _, el) {
  requireUser('employer'); const { job: j, applicants } = await api(`/employer/jobs/${id}/applicants`);
  el.innerHTML = String(html`<p><a href="#/employer">← Employer dashboard</a></p><h1>${j.title}</h1><p class="muted">Drag candidates between stages, or open a card to read their application.</p>
  <div class="board">${STAGES.map((s) => html`<div class="col" data-stage="${s}"><h4>${s} <span class="muted">${applicants.filter((a) => a.status === s).length}</span></h4>
    ${applicants.filter((a) => a.status === s).map((a) => html`<div class="applicant" draggable="true" data-id="${a.id}" data-act="open"><div class="row" style="gap:8px">${UI.avatar(a, 30)}<b class="small">${a.name}</b></div><span class="muted small">${a.headline || a.email}</span><span class="muted small">Applied ${ago(a.created_at)}</span></div>`)}</div>`)}</div>`);
  const move = async (appId, status) => { await api.put('/employer/applications/' + appId, { status }); toast(`Moved to ${status}`); pipeline({ id }, _, el); };
  el.querySelectorAll('.applicant').forEach((c) => c.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', c.dataset.id)));
  el.querySelectorAll('.col').forEach((col) => {
    col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('drop'); });
    col.addEventListener('dragleave', () => col.classList.remove('drop'));
    col.addEventListener('drop', (e) => { e.preventDefault(); col.classList.remove('drop'); move(e.dataTransfer.getData('text/plain'), col.dataset.stage); });
  });
  actions(el, { open: (card) => {
    const a = applicants.find((x) => x.id === +card.dataset.id);
    modal(String(html`<div class="row">${UI.avatar(a, 56)}<div><h2 style="margin:0">${a.name}</h2><span class="muted">${a.headline || ''}</span></div></div>
      <p class="small mt"><a href="mailto:${a.email}">${a.email}</a>${a.phone ? ' · ' + a.phone : ''}${a.location ? ' · ' + a.location : ''}${a.links ? html` · ${a.links}` : ''}</p>
      ${a.resume ? html`<a class="btn sm" href="${a.resume}" target="_blank">📄 Open CV</a>` : html`<span class="muted small">No CV attached</span>`}
      <h3 class="mt">Cover letter</h3><p class="prewrap">${a.cover_letter || '—'}</p>${a.skills ? html`<h3>Skills</h3><div class="tags">${a.skills.split(',').map((s) => html`<span class="chip">${s.trim()}</span>`)}</div>` : ''}
      ${a.experience ? html`<h3>Experience</h3><p class="prewrap">${a.experience}</p>` : ''}
      <form id="nf" class="stack mt"><label>Stage<select name="status">${STAGES.map((s) => html`<option ${a.status === s ? 'selected' : ''}>${s}</option>`)}</select></label><label>Private note<textarea name="note">${a.employer_note || ''}</textarea></label><button class="btn primary">Save</button></form>`),
    { onMount: (m, close) => m.querySelector('#nf').onsubmit = async (e) => { e.preventDefault(); await api.put('/employer/applications/' + a.id, formData(e.target)); close(); toast('Saved'); pipeline({ id }, _, el); } });
  } });
}

UI.router({
  '/': home, '/jobs': jobs, '/job/:id': job, '/companies': companies, '/company/:id': company, '/applications': applications, '/saved': saved, '/profile': profile, '/employer': employer, '/employer/job/:id': pipeline,
  '/login': () => authView({ title: 'Welcome back', demo: [{ label: 'Job seeker', email: 'seeker@hireloop.test' }, { label: 'Employer', email: 'employer@hireloop.test' }], onDone: () => (location.hash = UI.user.role === 'employer' ? '#/employer' : '#/jobs') }),
  '/register': () => authView({ mode: 'register', roles: [{ value: 'seeker', label: 'Looking for a job' }, { value: 'employer', label: 'Hiring (employer)' }], onDone: () => (location.hash = UI.user.role === 'employer' ? '#/employer' : '#/profile') }),
}, { before: shell });
