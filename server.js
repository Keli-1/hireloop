// HireLoop — job portal: employers post jobs, candidates apply, employers move applicants through a hiring pipeline. Run: node server.js
const { createApp, openDb, USERS_SQL, mountAuth, seedUser, need, fail } = require('./lib/core');
const images = require('./images.json');

const db = openDb(__dirname, USERS_SQL + `
CREATE TABLE IF NOT EXISTS companies (id INTEGER PRIMARY KEY, owner_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE, name TEXT NOT NULL,
  logo TEXT, cover TEXT, website TEXT, location TEXT, size TEXT, industry TEXT, about TEXT);
CREATE TABLE IF NOT EXISTS jobs (id INTEGER PRIMARY KEY, company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE, title TEXT NOT NULL,
  category TEXT NOT NULL, type TEXT NOT NULL, location TEXT NOT NULL, remote INTEGER DEFAULT 0, experience TEXT, salary_min REAL, salary_max REAL,
  description TEXT NOT NULL, requirements TEXT, skills TEXT, deadline TEXT, status TEXT NOT NULL DEFAULT 'open', views INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS profiles (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, headline TEXT, location TEXT, phone TEXT,
  skills TEXT, experience TEXT, education TEXT, resume TEXT, links TEXT);
CREATE TABLE IF NOT EXISTS applications (id INTEGER PRIMARY KEY, job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, cover_letter TEXT, resume TEXT, status TEXT NOT NULL DEFAULT 'applied',
  employer_note TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')), UNIQUE(job_id, user_id));
CREATE TABLE IF NOT EXISTS saved_jobs (user_id INTEGER REFERENCES users(id) ON DELETE CASCADE, job_id INTEGER REFERENCES jobs(id) ON DELETE CASCADE, PRIMARY KEY(user_id, job_id));
`);
const app = createApp({ dir: __dirname, name: 'HireLoop', port: 3007, images });
mountAuth(app, db, { roles: ['seeker', 'employer'] });
const STAGES = ['applied', 'reviewing', 'interview', 'offered', 'hired', 'rejected'];
const JOB = `SELECT j.*, c.name company, c.logo, c.location company_location, (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) applicants FROM jobs j JOIN companies c ON c.id = j.company_id`;
const myCompany = (req) => db.get('SELECT * FROM companies WHERE owner_id = ?', req.user.id) || fail(400, 'Create your company profile first');
const ownJob = (req, id) => { const j = db.get('SELECT j.* FROM jobs j JOIN companies c ON c.id = j.company_id WHERE j.id = ? AND c.owner_id = ?', id, req.user.id); if (!j) fail(404, 'Job not found'); return j; };

// ----- public -----
app.get('/jobs', (req) => {
  const q = req.query; const w = ["j.status = 'open'", "(j.deadline IS NULL OR j.deadline = '' OR j.deadline >= date('now'))"]; const a = [];
  if (q.q) { w.push('(j.title LIKE ? OR j.skills LIKE ? OR c.name LIKE ?)'); a.push(`%${q.q}%`, `%${q.q}%`, `%${q.q}%`); }
  if (q.location) { w.push('j.location LIKE ?'); a.push(`%${q.location}%`); }
  for (const k of ['category', 'type', 'experience']) if (q[k]) { w.push(`j.${k} = ?`); a.push(q[k]); }
  if (q.remote === '1') w.push('j.remote = 1');
  if (q.salary) { w.push('j.salary_max >= ?'); a.push(Number(q.salary)); }
  if (q.company) { w.push('j.company_id = ?'); a.push(q.company); }
  return db.all(`${JOB} WHERE ${w.join(' AND ')} ORDER BY ${q.sort === 'salary' ? 'j.salary_max DESC' : 'j.id DESC'} LIMIT 100`, ...a);
});
app.get('/meta', () => ({
  categories: db.all("SELECT category name, COUNT(*) n FROM jobs WHERE status = 'open' GROUP BY category ORDER BY n DESC"),
  stats: { jobs: db.get("SELECT COUNT(*) n FROM jobs WHERE status = 'open'").n, companies: db.get('SELECT COUNT(*) n FROM companies').n, seekers: db.get("SELECT COUNT(*) n FROM users WHERE role = 'seeker'").n },
}));
app.get('/jobs/:id', (req) => {
  db.run('UPDATE jobs SET views = views + 1 WHERE id = ?', req.params.id);
  const j = db.get(`${JOB} WHERE j.id = ?`, req.params.id) || fail(404, 'Job not found');
  j.company_info = db.get('SELECT * FROM companies WHERE id = ?', j.company_id);
  j.similar = db.all(`${JOB} WHERE j.category = ? AND j.id != ? AND j.status = 'open' LIMIT 3`, j.category, j.id);
  if (req.user) { j.applied = db.get('SELECT status, created_at FROM applications WHERE job_id = ? AND user_id = ?', j.id, req.user.id) || null; j.saved = !!db.get('SELECT 1 FROM saved_jobs WHERE job_id = ? AND user_id = ?', j.id, req.user.id); }
  return j;
});
app.get('/companies', () => db.all("SELECT c.*, (SELECT COUNT(*) FROM jobs j WHERE j.company_id = c.id AND j.status = 'open') open_jobs FROM companies c ORDER BY open_jobs DESC"));
app.get('/companies/:id', (req) => { const c = db.get('SELECT * FROM companies WHERE id = ?', req.params.id) || fail(404, 'Company not found'); c.jobs = db.all(`${JOB} WHERE j.company_id = ? AND j.status = 'open' ORDER BY j.id DESC`, c.id); return c; });

// ----- seeker -----
const S = app.auth('seeker');
app.get('/profile', app.auth(), (req) => ({ ...(db.get('SELECT * FROM profiles WHERE user_id = ?', req.user.id) || {}), ...db.get('SELECT id, name, email, avatar FROM users WHERE id = ?', req.user.id) }));
app.put('/profile', S, (req) => {
  const b = req.body; const resume = b.resume_file ? app.saveUpload(b.resume_file) : undefined;
  const old = db.get('SELECT resume FROM profiles WHERE user_id = ?', req.user.id);
  db.run(`INSERT INTO profiles (user_id, headline, location, phone, skills, experience, education, resume, links) VALUES (?,?,?,?,?,?,?,?,?)
    ON CONFLICT(user_id) DO UPDATE SET headline=excluded.headline, location=excluded.location, phone=excluded.phone, skills=excluded.skills,
    experience=excluded.experience, education=excluded.education, resume=excluded.resume, links=excluded.links`,
    req.user.id, b.headline || '', b.location || '', b.phone || '', b.skills || '', b.experience || '', b.education || '', resume ?? old?.resume ?? null, b.links || '');
  if (b.name) db.run('UPDATE users SET name = ? WHERE id = ?', b.name, req.user.id);
  if (b.avatar) db.run('UPDATE users SET avatar = ? WHERE id = ?', app.saveUpload(b.avatar), req.user.id);
  return { ok: true };
});
app.post('/jobs/:id/apply', S, (req) => {
  const j = db.get("SELECT * FROM jobs WHERE id = ? AND status = 'open'", req.params.id) || fail(404, 'This job is no longer open');
  if (j.deadline && j.deadline < new Date().toISOString().slice(0, 10)) fail(400, 'The deadline for this job has passed');
  const resume = req.body.resume_file ? app.saveUpload(req.body.resume_file) : db.get('SELECT resume FROM profiles WHERE user_id = ?', req.user.id)?.resume;
  if (!resume) fail(400, 'Attach your CV (PDF) or add one to your profile');
  try { db.run('INSERT INTO applications (job_id, user_id, cover_letter, resume) VALUES (?,?,?,?)', j.id, req.user.id, req.body.cover_letter || '', resume); }
  catch (e) { if (String(e.message).includes('UNIQUE')) fail(409, 'You already applied for this job'); throw e; }
  return app.created({ ok: true });
});
app.get('/my/applications', S, (req) => db.all(`SELECT a.id, a.status, a.created_at, a.updated_at, j.id job_id, j.title, j.location, j.type, c.name company, c.logo
  FROM applications a JOIN jobs j ON j.id = a.job_id JOIN companies c ON c.id = j.company_id WHERE a.user_id = ? ORDER BY a.id DESC`, req.user.id));
app.del('/my/applications/:id', S, (req) => { db.run("DELETE FROM applications WHERE id = ? AND user_id = ? AND status IN ('applied','reviewing')", req.params.id, req.user.id); return { ok: true }; });
app.post('/jobs/:id/save', app.auth(), (req) => {
  const has = db.get('SELECT 1 FROM saved_jobs WHERE user_id = ? AND job_id = ?', req.user.id, req.params.id);
  has ? db.run('DELETE FROM saved_jobs WHERE user_id = ? AND job_id = ?', req.user.id, req.params.id) : db.run('INSERT INTO saved_jobs VALUES (?,?)', req.user.id, req.params.id);
  return { saved: !has };
});
app.get('/my/saved', app.auth(), (req) => db.all(`${JOB} JOIN saved_jobs s ON s.job_id = j.id WHERE s.user_id = ? ORDER BY j.id DESC`, req.user.id));

// ----- employer -----
const E = app.auth('employer');
app.get('/employer/company', E, (req) => db.get('SELECT * FROM companies WHERE owner_id = ?', req.user.id) || null);
app.put('/employer/company', E, (req) => {
  const b = req.body; need(b, ['name']); const old = db.get('SELECT * FROM companies WHERE owner_id = ?', req.user.id) || {};
  const logo = b.logo ? app.saveUpload(b.logo) : old.logo; const cover = b.cover ? app.saveUpload(b.cover) : old.cover;
  db.run(`INSERT INTO companies (owner_id, name, logo, cover, website, location, size, industry, about) VALUES (?,?,?,?,?,?,?,?,?)
    ON CONFLICT(owner_id) DO UPDATE SET name=excluded.name, logo=excluded.logo, cover=excluded.cover, website=excluded.website, location=excluded.location,
    size=excluded.size, industry=excluded.industry, about=excluded.about`, req.user.id, b.name, logo || null, cover || null, b.website || '', b.location || '', b.size || '', b.industry || '', b.about || '');
  return db.get('SELECT * FROM companies WHERE owner_id = ?', req.user.id);
});
app.get('/employer/jobs', E, (req) => db.all(`${JOB} WHERE c.owner_id = ? ORDER BY j.id DESC`, req.user.id).map((j) => ({ ...j,
  pipeline: Object.fromEntries(db.all('SELECT status, COUNT(*) n FROM applications WHERE job_id = ? GROUP BY status', j.id).map((r) => [r.status, r.n])) })));
function jobFields(b) {
  need(b, ['title', 'category', 'type', 'location', 'description']);
  const min = b.salary_min ? Number(b.salary_min) : null, max = b.salary_max ? Number(b.salary_max) : null;
  if (min && max && min > max) fail(400, 'Minimum salary is higher than maximum');
  return [b.title, b.category, b.type, b.location, b.remote ? 1 : 0, b.experience || '', min, max, b.description, b.requirements || '', b.skills || '', b.deadline || null];
}
app.post('/employer/jobs', E, (req) => {
  const c = myCompany(req);
  const r = db.run('INSERT INTO jobs (company_id, title, category, type, location, remote, experience, salary_min, salary_max, description, requirements, skills, deadline) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)', c.id, ...jobFields(req.body));
  return app.created({ id: Number(r.lastInsertRowid) });
});
app.put('/employer/jobs/:id', E, (req) => {
  const j = ownJob(req, req.params.id);
  if (req.body.status && Object.keys(req.body).length === 1) { db.run('UPDATE jobs SET status = ? WHERE id = ?', req.body.status === 'closed' ? 'closed' : 'open', j.id); return { ok: true }; }
  db.run('UPDATE jobs SET title=?, category=?, type=?, location=?, remote=?, experience=?, salary_min=?, salary_max=?, description=?, requirements=?, skills=?, deadline=? WHERE id=?', ...jobFields(req.body), j.id);
  return { ok: true };
});
app.del('/employer/jobs/:id', E, (req) => { ownJob(req, req.params.id); db.run('DELETE FROM jobs WHERE id = ?', req.params.id); return { ok: true }; });
app.get('/employer/jobs/:id/applicants', E, (req) => {
  const j = ownJob(req, req.params.id);
  return { job: j, applicants: db.all(`SELECT a.*, u.name, u.email, u.avatar, p.headline, p.location, p.phone, p.skills, p.experience, p.education, p.links
    FROM applications a JOIN users u ON u.id = a.user_id LEFT JOIN profiles p ON p.user_id = a.user_id WHERE a.job_id = ? ORDER BY a.id`, j.id) };
});
app.put('/employer/applications/:id', E, (req) => {
  const a = db.get('SELECT a.* FROM applications a JOIN jobs j ON j.id = a.job_id JOIN companies c ON c.id = j.company_id WHERE a.id = ? AND c.owner_id = ?', req.params.id, req.user.id) || fail(404, 'Application not found');
  if (req.body.status && !STAGES.includes(req.body.status)) fail(400, 'Unknown stage');
  db.run("UPDATE applications SET status = COALESCE(?, status), employer_note = COALESCE(?, employer_note), updated_at = datetime('now') WHERE id = ?", req.body.status || null, req.body.note ?? null, a.id);
  return { ok: true };
});
app.get('/employer/stats', E, (req) => {
  const c = db.get('SELECT id FROM companies WHERE owner_id = ?', req.user.id); if (!c) return null;
  return { open: db.get("SELECT COUNT(*) n FROM jobs WHERE company_id = ? AND status = 'open'", c.id).n,
    applicants: db.get('SELECT COUNT(*) n FROM applications a JOIN jobs j ON j.id = a.job_id WHERE j.company_id = ?', c.id).n,
    newWeek: db.get("SELECT COUNT(*) n FROM applications a JOIN jobs j ON j.id = a.job_id WHERE j.company_id = ? AND a.created_at >= datetime('now','-7 days')", c.id).n,
    views: db.get('SELECT COALESCE(SUM(views),0) n FROM jobs WHERE company_id = ?', c.id).n };
});

// ----- seed -----
if (db.fresh) db.tx(() => {
  const e1 = seedUser(db, 'Esi Nyarko', 'employer@hireloop.test', 'password', 'employer');
  const e2 = seedUser(db, 'Kwabena Osei', 'kwabena@hireloop.test', 'password', 'employer');
  const e3 = seedUser(db, 'Adjoa Amoah', 'adjoa@hireloop.test', 'password', 'employer');
  const sk = seedUser(db, 'Yayra Dzah', 'seeker@hireloop.test', 'password', 'seeker', { avatar: '/img/seeker.jpg' });
  const comp = [[e1, 'Volta Digital', 'Software studio building web and mobile products for African businesses.', 'Accra', '11–50', 'Software', 'co-volta', 'office-warm'],
    [e2, 'SecureNet Ghana', 'Managed security services: SOC, penetration testing and ISO 27001 consulting.', 'Accra', '51–200', 'Cybersecurity', 'co-secure', 'office-plants'],
    [e3, 'Kente Health', 'Digital health platform connecting patients, clinics and pharmacies.', 'Kumasi', '11–50', 'Health tech', 'co-kente', 'office-lounge']]
    .map(([o, n, about, loc, size, ind, logo, cover]) => db.run('INSERT INTO companies (owner_id, name, about, location, size, industry, logo, cover, website) VALUES (?,?,?,?,?,?,?,?,?)', o, n, about, loc, size, ind, `/img/${logo}.jpg`, `/img/${cover}.jpg`, 'https://example.com').lastInsertRowid);
  const dl = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  const J = [[0, 'Frontend Developer (React)', 'Engineering', 'Full-time', 'Accra', 1, 'Mid-level', 6000, 9000, 'Build fast, accessible interfaces for our clients\' products.', 'Two or more years with React\nGood eye for UI detail\nExperience with REST APIs', 'React, TypeScript, CSS, Figma'],
    [0, 'UI/UX Designer', 'Design', 'Contract', 'Remote', 1, 'Mid-level', 5000, 7500, 'Own the design of two mobile apps from research to handoff.', 'Strong Figma portfolio\nUser research experience', 'Figma, Prototyping, User research'],
    [1, 'SOC Analyst (Tier 1)', 'Security', 'Full-time', 'Accra', 0, 'Entry-level', 4500, 6500, 'Monitor alerts in our SIEM, triage incidents and escalate to Tier 2.', 'Security+ or similar\nKnows Linux and Windows logs\nShift work', 'SIEM, Wazuh, Linux, Incident response'],
    [1, 'ISO 27001 Consultant', 'Security', 'Full-time', 'Accra', 0, 'Senior', 12000, 18000, 'Lead ISMS implementations and audit readiness for clients.', 'ISO 27001 Lead Implementer or Lead Auditor\n5+ years in information security', 'ISO 27001, Risk assessment, Auditing'],
    [1, 'Penetration Tester', 'Security', 'Full-time', 'Accra', 1, 'Mid-level', 9000, 14000, 'Test web apps, networks and cloud environments and write clear reports.', 'OSCP or equivalent experience', 'Burp Suite, Nmap, Python, OWASP'],
    [2, 'Backend Engineer (Node.js)', 'Engineering', 'Full-time', 'Kumasi', 1, 'Mid-level', 7000, 11000, 'Design APIs that connect clinics, pharmacies and patients.', 'Node.js and SQL\nSecurity-minded', 'Node.js, PostgreSQL, Docker'],
    [2, 'IT Support Intern', 'IT Support', 'Internship', 'Kumasi', 0, 'Entry-level', 1500, 2000, 'Support staff with hardware, accounts and networking.', 'Studying IT or related field', 'Networking, Windows, Helpdesk'],
    [0, 'Product Manager', 'Product', 'Full-time', 'Accra', 0, 'Senior', 11000, 16000, 'Turn client goals into a clear roadmap and ship.', '4+ years in product', 'Roadmapping, Agile, Analytics']];
  const ids = J.map(([c, ...r]) => db.run('INSERT INTO jobs (company_id, title, category, type, location, remote, experience, salary_min, salary_max, description, requirements, skills, deadline, views) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)', comp[c], ...r, dl, Math.floor(Math.random() * 300)).lastInsertRowid);
  db.run('INSERT INTO profiles (user_id, headline, location, phone, skills, experience, education) VALUES (?,?,?,?,?,?,?)', sk, 'Junior security analyst', 'Ho', '020 000 0000', 'Linux, Wazuh, Python, Networking', 'IT intern, 1 year — helpdesk and network monitoring', 'HND Information Technology');
  db.run("INSERT INTO applications (job_id, user_id, cover_letter, resume, status) VALUES (?,?,?,?, 'interview')", ids[2], sk, 'I run a home lab with Wazuh and would love to join your SOC.', null);
});

app.listen();
