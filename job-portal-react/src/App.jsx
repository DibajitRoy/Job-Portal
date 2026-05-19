import { useEffect, useMemo, useRef, useState } from 'react';
import Chart from 'chart.js/auto';

const DB_KEY = 'hirenest_react_db_v1';
const SESSION_KEY = 'hirenest_react_session_v1';

const todayISO = () => new Date().toISOString().slice(0, 10);
const futureDate = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};
const uid = (prefix = 'id') => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

function hashPassword(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }
  return `hash_${(hash >>> 0).toString(16)}`;
}

function createDemoDb() {
  const admin = {
    id: 'u_admin',
    name: 'Admin User',
    email: 'admin@jobportal.test',
    password_hash: hashPassword('admin123'),
    role: 'admin',
    file_path: '',
    created_at: new Date().toISOString(),
  };

  const employer = {
    id: 'u_employer',
    name: 'Nadia Rahman',
    email: 'employer@jobportal.test',
    password_hash: hashPassword('employer123'),
    role: 'employer',
    file_path: 'public/uploads/demo-company-logo.png',
    created_at: new Date().toISOString(),
  };

  const seeker = {
    id: 'u_seeker',
    name: 'Rafi Ahmed',
    email: 'seeker@jobportal.test',
    password_hash: hashPassword('seeker123'),
    role: 'seeker',
    file_path: 'public/uploads/demo-resume.pdf',
    created_at: new Date().toISOString(),
  };

  return {
    users: [admin, employer, seeker],
    employer_profiles: [
      {
        id: 'ep_1',
        user_id: employer.id,
        company_name: 'TechNova Solutions',
        industry: 'Software',
        description: 'A product-focused software company hiring web, data, and design talent.',
        website: 'https://technova.example',
      },
    ],
    seeker_profiles: [
      {
        id: 'sp_1',
        user_id: seeker.id,
        headline: 'Junior Frontend Developer',
        skills: 'React, JavaScript, CSS, REST API',
        years_experience: '1',
      },
    ],
    categories: [
      { id: 'cat_1', name: 'Engineering' },
      { id: 'cat_2', name: 'Design' },
      { id: 'cat_3', name: 'Marketing' },
      { id: 'cat_4', name: 'Data' },
    ],
    jobs: [
      {
        id: 'job_1',
        employer_id: employer.id,
        category_id: 'cat_1',
        title: 'React Frontend Developer',
        description: 'Build responsive dashboards, reusable UI components, and clean client-side workflows.',
        requirements: 'React, JavaScript, HTML, CSS, Git, API integration',
        salary_range: '৳45,000 - ৳70,000/month',
        location: 'Dhaka',
        job_type: 'Full-time',
        deadline: futureDate(21),
        status: 'active',
        created_at: new Date().toISOString(),
      },
      {
        id: 'job_2',
        employer_id: employer.id,
        category_id: 'cat_4',
        title: 'Junior Data Analyst',
        description: 'Prepare reports, clean datasets, and create business dashboards for internal teams.',
        requirements: 'Excel, SQL basics, dashboarding, communication skills',
        salary_range: '৳35,000 - ৳50,000/month',
        location: 'Remote',
        job_type: 'Remote',
        deadline: futureDate(30),
        status: 'active',
        created_at: new Date().toISOString(),
      },
      {
        id: 'job_3',
        employer_id: employer.id,
        category_id: 'cat_2',
        title: 'Product UI Designer',
        description: 'Design polished web app screens, interaction flows, and design system components.',
        requirements: 'Figma, UX research, mobile-first layouts, portfolio required',
        salary_range: '৳40,000 - ৳60,000/month',
        location: 'Chattogram',
        job_type: 'Part-time',
        deadline: futureDate(10),
        status: 'closed',
        created_at: new Date().toISOString(),
      },
    ],
    applications: [
      {
        id: 'app_1',
        job_id: 'job_1',
        seeker_id: seeker.id,
        cover_letter: 'I have hands-on React experience and would like to contribute to your dashboard projects.',
        resume_path: seeker.file_path,
        status: 'Submitted',
        created_at: new Date().toISOString(),
      },
    ],
    saved_jobs: [{ id: 'save_1', user_id: seeker.id, job_id: 'job_2', created_at: new Date().toISOString() }],
  };
}

function useLocalStorageState(key, fallback) {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : typeof fallback === 'function' ? fallback() : fallback;
    } catch {
      return typeof fallback === 'function' ? fallback() : fallback;
    }
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(state));
  }, [key, state]);

  return [state, setState];
}

function fileToPath(file) {
  if (!file) return '';
  return `public/uploads/${Date.now()}-${file.name.replace(/\s+/g, '-')}`;
}

function validateUpload(file, role) {
  if (!file) return '';
  const max = 2 * 1024 * 1024;
  if (file.size > max) return 'File must be 2 MB or smaller.';
  if (role === 'seeker' && file.type !== 'application/pdf') return 'Resume must be a PDF file.';
  if (role === 'employer' && !['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'].includes(file.type)) {
    return 'Company logo must be PNG, JPG, WEBP, or SVG.';
  }
  return '';
}

function App() {
  const [db, setDb] = useLocalStorageState(DB_KEY, createDemoDb);
  const [session, setSession] = useLocalStorageState(SESSION_KEY, null);
  const [view, setView] = useState(session?.role === 'employer' ? 'employer-dashboard' : session?.role === 'admin' ? 'admin-panel' : 'job-board');
  const [toast, setToast] = useState('');

  const currentUser = useMemo(() => db.users.find((user) => user.id === session?.user_id) || null, [db.users, session]);

  const helpers = useMemo(() => makeHelpers(db), [db]);
  const profileComplete = currentUser ? helpers.isProfileComplete(currentUser) : false;

  const updateDb = (updater) => {
    setDb((oldDb) => {
      const copy = structuredClone(oldDb);
      const next = updater(copy) || copy;
      return next;
    });
  };

  const notify = (message) => {
    setToast(message);
    window.clearTimeout(window.__hireNestToast);
    window.__hireNestToast = window.setTimeout(() => setToast(''), 2600);
  };

  const goHome = () => {
    if (!currentUser) setView('job-board');
    else if (currentUser.role === 'employer') setView('employer-dashboard');
    else if (currentUser.role === 'admin') setView('admin-panel');
    else setView('job-board');
  };

  const logout = () => {
    setSession(null);
    setView('login');
    notify('Logged out successfully.');
  };

  const login = ({ email, password }) => {
    const user = db.users.find((item) => item.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || user.password_hash !== hashPassword(password)) return 'Invalid email or password.';
    setSession({ user_id: user.id, name: user.name, role: user.role });
    const complete = helpers.isProfileComplete(user);
    if (user.role === 'employer') setView(complete ? 'employer-dashboard' : 'profile');
    else if (user.role === 'admin') setView('admin-panel');
    else setView(complete ? 'job-board' : 'profile');
    notify(`Welcome back, ${user.name}.`);
    return '';
  };

  const register = ({ name, email, password, role, file }) => {
    if (!name.trim()) return 'Name is required.';
    if (!/^\S+@\S+\.\S+$/.test(email)) return 'Valid email is required.';
    if (db.users.some((item) => item.email.toLowerCase() === email.trim().toLowerCase())) return 'Email already exists.';
    if (password.length < 8) return 'Password must be at least 8 characters.';
    const fileError = validateUpload(file, role);
    if (fileError) return fileError;

    const user = {
      id: uid('u'),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password_hash: hashPassword(password),
      role,
      file_path: fileToPath(file),
      created_at: new Date().toISOString(),
    };
    updateDb((draft) => {
      draft.users.push(user);
    });
    setView('login');
    notify('Registration complete. Please log in.');
    return '';
  };

  const resetDemo = () => {
    setDb(createDemoDb());
    setSession(null);
    setView('login');
    notify('Demo data has been reset.');
  };

  return (
    <div className="app-shell">
      <TopBar user={currentUser} view={view} setView={setView} logout={logout} goHome={goHome} />
      {toast && <div className="toast">{toast}</div>}

      <main>
        <Hero view={view} user={currentUser} />

        {currentUser && !profileComplete && currentUser.role !== 'admin' && (
          <div className="notice-card">
            <strong>Profile Incomplete</strong>
            <span>Complete your role-specific profile to unlock the full recruitment workflow.</span>
            <button className="btn small" onClick={() => setView('profile')}>Complete profile</button>
          </div>
        )}

        {view === 'login' && <LoginPage onLogin={login} setView={setView} />}
        {view === 'register' && <RegisterPage onRegister={register} setView={setView} />}
        {view === 'profile' && currentUser && (
          <ProfilePage user={currentUser} db={db} updateDb={updateDb} notify={notify} helpers={helpers} />
        )}
        {view === 'job-board' && (
          <JobBoard db={db} updateDb={updateDb} user={currentUser} setView={setView} notify={notify} helpers={helpers} />
        )}
        {view === 'saved-jobs' && currentUser?.role === 'seeker' && (
          <SavedJobs db={db} updateDb={updateDb} user={currentUser} notify={notify} helpers={helpers} />
        )}
        {view === 'my-applications' && currentUser?.role === 'seeker' && (
          <MyApplications db={db} user={currentUser} helpers={helpers} />
        )}
        {view === 'employer-dashboard' && currentUser?.role === 'employer' && (
          <EmployerDashboard db={db} updateDb={updateDb} user={currentUser} notify={notify} helpers={helpers} />
        )}
        {view === 'application-review' && currentUser?.role === 'employer' && (
          <ApplicationReview db={db} updateDb={updateDb} user={currentUser} notify={notify} helpers={helpers} />
        )}
        {view === 'admin-categories' && currentUser?.role === 'admin' && (
          <CategoryAdmin db={db} updateDb={updateDb} notify={notify} helpers={helpers} />
        )}
        {view === 'admin-panel' && currentUser?.role === 'admin' && (
          <AdminPanel db={db} updateDb={updateDb} notify={notify} helpers={helpers} />
        )}

        <DemoAccess resetDemo={resetDemo} />
      </main>
    </div>
  );
}

function makeHelpers(db) {
  return {
    categoryName(id) {
      return db.categories.find((cat) => cat.id === id)?.name || 'Uncategorized';
    },
    employerProfile(userId) {
      return db.employer_profiles.find((profile) => profile.user_id === userId) || null;
    },
    seekerProfile(userId) {
      return db.seeker_profiles.find((profile) => profile.user_id === userId) || null;
    },
    userName(userId) {
      return db.users.find((user) => user.id === userId)?.name || 'Unknown User';
    },
    companyName(employerId) {
      return db.employer_profiles.find((profile) => profile.user_id === employerId)?.company_name || 'Company profile pending';
    },
    applicationsForJob(jobId) {
      return db.applications.filter((app) => app.job_id === jobId);
    },
    applicationCount(jobId) {
      return db.applications.filter((app) => app.job_id === jobId).length;
    },
    hasApplied(jobId, seekerId) {
      return db.applications.some((app) => app.job_id === jobId && app.seeker_id === seekerId);
    },
    isSaved(jobId, userId) {
      return db.saved_jobs.some((save) => save.job_id === jobId && save.user_id === userId);
    },
    isProfileComplete(user) {
      if (user.role === 'admin') return true;
      if (user.role === 'employer') {
        const profile = db.employer_profiles.find((item) => item.user_id === user.id);
        return Boolean(profile?.company_name && profile?.industry && profile?.description);
      }
      const profile = db.seeker_profiles.find((item) => item.user_id === user.id);
      return Boolean(profile?.headline && profile?.skills && profile?.years_experience !== '');
    },
  };
}

function TopBar({ user, view, setView, logout, goHome }) {
  const itemClass = (target) => (view === target ? 'nav-link active' : 'nav-link');

  return (
    <header className="topbar">
      <button className="brand" onClick={goHome}>
        <span className="brand-icon">HN</span>
        <span>
          <strong>HireNest</strong>
          <small>React Job Portal</small>
        </span>
      </button>

      <nav>
        {!user && (
          <>
            <button className={itemClass('job-board')} onClick={() => setView('job-board')}>Jobs</button>
            <button className={itemClass('login')} onClick={() => setView('login')}>Login</button>
            <button className="btn small" onClick={() => setView('register')}>Register</button>
          </>
        )}

        {user?.role === 'seeker' && (
          <>
            <button className={itemClass('job-board')} onClick={() => setView('job-board')}>Job Board</button>
            <button className={itemClass('saved-jobs')} onClick={() => setView('saved-jobs')}>Saved Jobs</button>
            <button className={itemClass('my-applications')} onClick={() => setView('my-applications')}>My Applications</button>
            <button className={itemClass('profile')} onClick={() => setView('profile')}>Profile</button>
          </>
        )}

        {user?.role === 'employer' && (
          <>
            <button className={itemClass('employer-dashboard')} onClick={() => setView('employer-dashboard')}>Jobs</button>
            <button className={itemClass('application-review')} onClick={() => setView('application-review')}>Applications</button>
            <button className={itemClass('profile')} onClick={() => setView('profile')}>Profile</button>
          </>
        )}

        {user?.role === 'admin' && (
          <>
            <button className={itemClass('admin-panel')} onClick={() => setView('admin-panel')}>Admin Panel</button>
            <button className={itemClass('admin-categories')} onClick={() => setView('admin-categories')}>Categories</button>
          </>
        )}

        {user && <button className="btn ghost small" onClick={logout}>Logout</button>}
      </nav>
    </header>
  );
}

function Hero({ user }) {
  return (
    <section className="hero">
      <div>
        <p className="eyebrow">Recruitment marketplace dashboard</p>
        <h1>Post jobs, discover roles, and track every application in one React app.</h1>
        <p className="hero-copy">
          A complete role-based job portal with authentication, employer job management, seeker applications,
          saved jobs, admin controls, and live application analytics.
        </p>
      </div>
      <div className="hero-card">
        <span className="pulse"></span>
        <strong>{user ? `${user.name} · ${user.role}` : 'Guest mode'}</strong>
        <p>{user ? 'Your workspace is ready.' : 'Browse jobs or log in with demo accounts.'}</p>
      </div>
    </section>
  );
}

function LoginPage({ onLogin, setView }) {
  const [form, setForm] = useState({ email: 'seeker@jobportal.test', password: 'seeker123' });
  const [error, setError] = useState('');

  const submit = (event) => {
    event.preventDefault();
    setError(onLogin(form));
  };

  return (
    <section className="panel auth-panel">
      <div>
        <p className="eyebrow">Welcome back</p>
        <h2>Login</h2>
        <p className="muted">Use role-based login to access employer, seeker, or admin dashboards.</p>
      </div>
      <form onSubmit={submit} className="form-grid">
        <label>Email<input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        <label>Password<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
        {error && <p className="error">{error}</p>}
        <button className="btn" type="submit">Login</button>
        <button className="btn ghost" type="button" onClick={() => setView('register')}>Create new account</button>
      </form>
    </section>
  );
}

function RegisterPage({ onRegister, setView }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'seeker', file: null });
  const [error, setError] = useState('');

  const submit = (event) => {
    event.preventDefault();
    setError(onRegister(form));
  };

  return (
    <section className="panel auth-panel">
      <div>
        <p className="eyebrow">Join the portal</p>
        <h2>Registration</h2>
        <p className="muted">Select Employer for company hiring or Job Seeker for applications.</p>
      </div>
      <form onSubmit={submit} className="form-grid">
        <label>Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label>Email<input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        <label>Password<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Minimum 8 characters" /></label>
        <fieldset className="role-box">
          <legend>Role</legend>
          <label><input type="radio" checked={form.role === 'employer'} onChange={() => setForm({ ...form, role: 'employer', file: null })} /> Employer</label>
          <label><input type="radio" checked={form.role === 'seeker'} onChange={() => setForm({ ...form, role: 'seeker', file: null })} /> Job Seeker</label>
        </fieldset>
        <label>
          Optional {form.role === 'employer' ? 'company logo' : 'resume PDF'}
          <input type="file" accept={form.role === 'employer' ? 'image/*' : 'application/pdf'} onChange={(e) => setForm({ ...form, file: e.target.files?.[0] || null })} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn" type="submit">Register</button>
        <button className="btn ghost" type="button" onClick={() => setView('login')}>Back to login</button>
      </form>
    </section>
  );
}

function ProfilePage({ user, db, updateDb, notify, helpers }) {
  const employerProfile = helpers.employerProfile(user.id);
  const seekerProfile = helpers.seekerProfile(user.id);
  const existing = user.role === 'employer' ? employerProfile : seekerProfile;
  const [file, setFile] = useState(null);
  const [passwords, setPasswords] = useState({ current: '', next: '' });
  const [error, setError] = useState('');
  const [form, setForm] = useState(() => {
    if (user.role === 'employer') {
      return {
        company_name: existing?.company_name || '',
        industry: existing?.industry || 'Software',
        description: existing?.description || '',
        website: existing?.website || '',
      };
    }
    return {
      headline: existing?.headline || '',
      skills: existing?.skills || '',
      years_experience: existing?.years_experience || '0',
    };
  });

  const save = (event) => {
    event.preventDefault();
    const uploadError = validateUpload(file, user.role);
    if (uploadError) return setError(uploadError);
    if (passwords.next) {
      if (user.password_hash !== hashPassword(passwords.current)) return setError('Current password is incorrect.');
      if (passwords.next.length < 8) return setError('New password must be at least 8 characters.');
    }

    if (user.role === 'employer') {
      if (!form.company_name.trim() || !form.industry || !form.description.trim()) return setError('Company name, industry, and description are required.');
    } else if (!form.headline.trim() || !form.skills.trim()) {
      return setError('Headline and skills are required.');
    }

    updateDb((draft) => {
      const draftUser = draft.users.find((item) => item.id === user.id);
      if (file && draftUser) draftUser.file_path = fileToPath(file);
      if (passwords.next && draftUser) draftUser.password_hash = hashPassword(passwords.next);

      if (user.role === 'employer') {
        const profile = draft.employer_profiles.find((item) => item.user_id === user.id);
        if (profile) Object.assign(profile, form);
        else draft.employer_profiles.push({ id: uid('ep'), user_id: user.id, ...form });
      } else {
        const profile = draft.seeker_profiles.find((item) => item.user_id === user.id);
        if (profile) Object.assign(profile, form);
        else draft.seeker_profiles.push({ id: uid('sp'), user_id: user.id, ...form });
      }
    });
    setError('');
    setPasswords({ current: '', next: '' });
    notify('Profile saved successfully.');
  };

  return (
    <section className="panel two-column">
      <div>
        <p className="eyebrow">Profile</p>
        <h2>{user.role === 'employer' ? 'Employer profile' : 'Job seeker profile'}</h2>
        <p className="muted">Stored file path: {user.file_path || 'No file uploaded yet'}</p>
      </div>
      <form onSubmit={save} className="form-grid">
        {user.role === 'employer' ? (
          <>
            <label>Company name<input value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} /></label>
            <label>Industry<select value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })}><option>Software</option><option>Healthcare</option><option>Finance</option><option>Education</option><option>Marketing</option></select></label>
            <label className="span-2">Description<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows="4" /></label>
            <label>Website URL<input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://example.com" /></label>
          </>
        ) : (
          <>
            <label>Headline<input value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} /></label>
            <label>Years of experience<input type="number" min="0" value={form.years_experience} onChange={(e) => setForm({ ...form, years_experience: e.target.value })} /></label>
            <label className="span-2">Skills<textarea value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="React, PHP, MySQL" rows="3" /></label>
          </>
        )}
        <label>Re-upload {user.role === 'employer' ? 'logo' : 'resume PDF'}<input type="file" accept={user.role === 'employer' ? 'image/*' : 'application/pdf'} onChange={(e) => setFile(e.target.files?.[0] || null)} /></label>
        <label>Current password<input type="password" value={passwords.current} onChange={(e) => setPasswords({ ...passwords, current: e.target.value })} /></label>
        <label>New password<input type="password" value={passwords.next} onChange={(e) => setPasswords({ ...passwords, next: e.target.value })} /></label>
        {error && <p className="error">{error}</p>}
        <button className="btn" type="submit">Save profile</button>
      </form>
    </section>
  );
}

function JobBoard({ db, updateDb, user, setView, notify, helpers }) {
  const [filters, setFilters] = useState({ q: '', category_id: '', location: '', job_type: '', salary: '' });
  const [selectedJob, setSelectedJob] = useState(null);

  const activeJobs = useMemo(() => {
    return db.jobs.filter((job) => job.status === 'active' && job.deadline >= todayISO()).filter((job) => {
      const company = helpers.companyName(job.employer_id).toLowerCase();
      const text = `${job.title} ${job.description} ${job.requirements} ${company}`.toLowerCase();
      const qMatch = !filters.q || text.includes(filters.q.toLowerCase());
      const catMatch = !filters.category_id || job.category_id === filters.category_id;
      const typeMatch = !filters.job_type || job.job_type === filters.job_type;
      const locMatch = !filters.location || job.location.toLowerCase().includes(filters.location.toLowerCase());
      const salaryMatch = !filters.salary || job.salary_range.toLowerCase().includes(filters.salary.toLowerCase());
      return qMatch && catMatch && typeMatch && locMatch && salaryMatch;
    });
  }, [db.jobs, filters, helpers]);

  const toggleSave = (jobId) => {
    if (!user) {
      notify('Please log in as a job seeker to save jobs.');
      setView('login');
      return;
    }
    if (user.role !== 'seeker') return notify('Only job seekers can save jobs.');
    updateDb((draft) => {
      const index = draft.saved_jobs.findIndex((save) => save.user_id === user.id && save.job_id === jobId);
      if (index >= 0) draft.saved_jobs.splice(index, 1);
      else draft.saved_jobs.push({ id: uid('save'), user_id: user.id, job_id: jobId, created_at: new Date().toISOString() });
    });
    notify('Saved jobs updated.');
  };

  return (
    <section className="content-stack">
      <div className="panel">
        <div className="section-title">
          <div>
            <p className="eyebrow">Seeker workspace</p>
            <h2>Active Job Board</h2>
          </div>
          <span className="badge">{activeJobs.length} active jobs</span>
        </div>
        <div className="filters">
          <input placeholder="AJAX-style keyword search" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
          <select value={filters.category_id} onChange={(e) => setFilters({ ...filters, category_id: e.target.value })}>
            <option value="">All categories</option>
            {db.categories.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
          </select>
          <input placeholder="Location" value={filters.location} onChange={(e) => setFilters({ ...filters, location: e.target.value })} />
          <select value={filters.job_type} onChange={(e) => setFilters({ ...filters, job_type: e.target.value })}>
            <option value="">Any type</option>
            <option>Full-time</option>
            <option>Part-time</option>
            <option>Remote</option>
          </select>
          <input placeholder="Salary keyword" value={filters.salary} onChange={(e) => setFilters({ ...filters, salary: e.target.value })} />
        </div>
      </div>

      <div className="job-grid">
        {activeJobs.map((job) => (
          <article className="job-card" key={job.id}>
            <div className="job-topline">
              <span className="badge soft">{helpers.categoryName(job.category_id)}</span>
              <button className={`heart ${user && helpers.isSaved(job.id, user.id) ? 'saved' : ''}`} onClick={() => toggleSave(job.id)} aria-label="Save job">♥</button>
            </div>
            <h3>{job.title}</h3>
            <p className="muted">{helpers.companyName(job.employer_id)}</p>
            <p>{job.description}</p>
            <div className="meta-row">
              <span>{job.location}</span><span>{job.job_type}</span><span>{job.salary_range}</span><span>Deadline {job.deadline}</span>
            </div>
            <button className="btn full" onClick={() => setSelectedJob(job)}>View details</button>
          </article>
        ))}
      </div>

      {selectedJob && (
        <JobDetailModal job={selectedJob} user={user} db={db} updateDb={updateDb} helpers={helpers} notify={notify} close={() => setSelectedJob(null)} setView={setView} />
      )}
    </section>
  );
}

function JobDetailModal({ job, user, db, updateDb, helpers, notify, close, setView }) {
  const [coverLetter, setCoverLetter] = useState('');
  const [resumeMode, setResumeMode] = useState('profile');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const employerProfile = helpers.employerProfile(job.employer_id);
  const alreadyApplied = user?.role === 'seeker' && helpers.hasApplied(job.id, user.id);

  const apply = (event) => {
    event.preventDefault();
    if (!user) {
      notify('Please log in as a job seeker to apply.');
      setView('login');
      return;
    }
    if (user.role !== 'seeker') return setError('Only job seekers can apply.');
    if (alreadyApplied) return setError('You have already applied for this job.');
    if (!coverLetter.trim()) return setError('Cover letter is required.');
    let resumePath = user.file_path;
    if (resumeMode === 'upload') {
      const uploadError = validateUpload(file, 'seeker');
      if (uploadError) return setError(uploadError);
      resumePath = fileToPath(file);
    }
    if (!resumePath) return setError('Please upload a resume or add one to your profile.');

    updateDb((draft) => {
      if (draft.applications.some((app) => app.job_id === job.id && app.seeker_id === user.id)) return;
      draft.applications.push({
        id: uid('app'),
        job_id: job.id,
        seeker_id: user.id,
        cover_letter: coverLetter.trim(),
        resume_path: resumePath,
        status: 'Submitted',
        created_at: new Date().toISOString(),
      });
    });
    notify('Application submitted successfully.');
    close();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <button className="modal-close" onClick={close}>×</button>
        <p className="eyebrow">Job detail</p>
        <h2>{job.title}</h2>
        <p className="muted">{helpers.companyName(job.employer_id)} · {helpers.categoryName(job.category_id)}</p>
        <div className="meta-row spacious"><span>{job.location}</span><span>{job.job_type}</span><span>{job.salary_range}</span><span>{job.deadline}</span></div>
        <h4>Description</h4>
        <p>{job.description}</p>
        <h4>Requirements</h4>
        <p>{job.requirements}</p>
        {employerProfile && (
          <div className="company-box">
            <strong>{employerProfile.company_name}</strong>
            <p>{employerProfile.description}</p>
            {employerProfile.website && <small>{employerProfile.website}</small>}
          </div>
        )}

        {alreadyApplied ? (
          <div className="success-box">Applied ✓ You already submitted an application.</div>
        ) : (
          <form onSubmit={apply} className="form-grid application-form">
            <label className="span-2">Cover letter<textarea rows="4" value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} /></label>
            <fieldset className="role-box span-2">
              <legend>Resume</legend>
              <label><input type="radio" checked={resumeMode === 'profile'} onChange={() => setResumeMode('profile')} /> Use profile resume</label>
              <label><input type="radio" checked={resumeMode === 'upload'} onChange={() => setResumeMode('upload')} /> Upload new PDF</label>
            </fieldset>
            {resumeMode === 'upload' && <label className="span-2">Resume PDF<input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} /></label>}
            {error && <p className="error">{error}</p>}
            <button className="btn" type="submit">Apply Now</button>
          </form>
        )}
      </div>
    </div>
  );
}

function SavedJobs({ db, updateDb, user, notify, helpers }) {
  const saved = db.saved_jobs
    .filter((item) => item.user_id === user.id)
    .map((item) => db.jobs.find((job) => job.id === item.job_id))
    .filter((job) => job && job.status === 'active' && job.deadline >= todayISO());

  const remove = (jobId) => {
    updateDb((draft) => {
      draft.saved_jobs = draft.saved_jobs.filter((item) => !(item.user_id === user.id && item.job_id === jobId));
    });
    notify('Saved job removed.');
  };

  return (
    <section className="panel">
      <div className="section-title"><div><p className="eyebrow">Bookmarks</p><h2>Saved Jobs</h2></div><span className="badge">{saved.length}</span></div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Job</th><th>Company</th><th>Type</th><th>Deadline</th><th>Action</th></tr></thead>
          <tbody>
            {saved.map((job) => <tr key={job.id}><td>{job.title}</td><td>{helpers.companyName(job.employer_id)}</td><td>{job.job_type}</td><td>{job.deadline}</td><td><button className="btn danger small" onClick={() => remove(job.id)}>Remove</button></td></tr>)}
            {!saved.length && <tr><td colSpan="5">No saved active jobs yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function MyApplications({ db, user, helpers }) {
  const applications = db.applications.filter((app) => app.seeker_id === user.id);
  return (
    <section className="panel">
      <div className="section-title"><div><p className="eyebrow">Application status</p><h2>My Applications</h2></div><span className="badge">{applications.length}</span></div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Job title</th><th>Company</th><th>Date applied</th><th>Status</th></tr></thead>
          <tbody>
            {applications.map((app) => {
              const job = db.jobs.find((item) => item.id === app.job_id);
              return <tr key={app.id}><td>{job?.title || 'Deleted job'}</td><td>{job ? helpers.companyName(job.employer_id) : '-'}</td><td>{new Date(app.created_at).toLocaleDateString()}</td><td><StatusBadge status={app.status} /></td></tr>;
            })}
            {!applications.length && <tr><td colSpan="4">No applications submitted yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function EmployerDashboard({ db, updateDb, user, notify, helpers }) {
  const emptyForm = { title: '', category_id: db.categories[0]?.id || '', description: '', requirements: '', salary_range: '', location: '', job_type: 'Full-time', deadline: futureDate(14), status: 'active' };
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState('');
  const [error, setError] = useState('');
  const jobs = db.jobs.filter((job) => job.employer_id === user.id);

  const submit = (event) => {
    event.preventDefault();
    if (!form.title.trim() || !form.category_id || !form.description.trim() || !form.requirements.trim() || !form.deadline) return setError('Title, category, description, requirements, and deadline are required.');
    updateDb((draft) => {
      if (editingId) {
        const job = draft.jobs.find((item) => item.id === editingId && item.employer_id === user.id);
        if (job) Object.assign(job, form);
      } else {
        draft.jobs.push({ id: uid('job'), employer_id: user.id, ...form, created_at: new Date().toISOString() });
      }
    });
    setForm(emptyForm);
    setEditingId('');
    setError('');
    notify(editingId ? 'Job updated.' : 'Job created.');
  };

  const edit = (job) => {
    setEditingId(job.id);
    setForm({ title: job.title, category_id: job.category_id, description: job.description, requirements: job.requirements, salary_range: job.salary_range, location: job.location, job_type: job.job_type, deadline: job.deadline, status: job.status });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = (jobId) => {
    updateDb((draft) => {
      draft.jobs = draft.jobs.filter((job) => !(job.id === jobId && job.employer_id === user.id));
      draft.saved_jobs = draft.saved_jobs.filter((save) => save.job_id !== jobId);
      draft.applications = draft.applications.filter((app) => app.job_id !== jobId);
    });
    notify('Job deleted.');
  };

  const toggleStatus = (jobId) => {
    updateDb((draft) => {
      const job = draft.jobs.find((item) => item.id === jobId && item.employer_id === user.id);
      if (job) job.status = job.status === 'active' ? 'closed' : 'active';
    });
    notify('Job status updated.');
  };

  return (
    <section className="content-stack">
      <div className="panel two-column">
        <div><p className="eyebrow">Employer panel</p><h2>{editingId ? 'Edit job listing' : 'Create job listing'}</h2><p className="muted">Closed jobs are hidden from the public job board.</p></div>
        <form onSubmit={submit} className="form-grid">
          <label>Title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
          <label>Category<select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>{db.categories.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}</select></label>
          <label className="span-2">Description<textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <label className="span-2">Requirements<textarea rows="3" value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} /></label>
          <label>Salary range<input value={form.salary_range} onChange={(e) => setForm({ ...form, salary_range: e.target.value })} placeholder="৳50,000/month" /></label>
          <label>Location<input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label>
          <label>Job type<select value={form.job_type} onChange={(e) => setForm({ ...form, job_type: e.target.value })}><option>Full-time</option><option>Part-time</option><option>Remote</option></select></label>
          <label>Deadline<input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></label>
          {error && <p className="error">{error}</p>}
          <button className="btn" type="submit">{editingId ? 'Update job' : 'Create job'}</button>
          {editingId && <button className="btn ghost" type="button" onClick={() => { setEditingId(''); setForm(emptyForm); }}>Cancel edit</button>}
        </form>
      </div>

      <div className="panel">
        <div className="section-title"><div><p className="eyebrow">Live dashboard</p><h2>My Job Listings</h2></div><span className="badge">{jobs.length} jobs</span></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Title</th><th>Category</th><th>Deadline</th><th>Applications</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {jobs.map((job) => <tr key={job.id}><td>{job.title}</td><td>{helpers.categoryName(job.category_id)}</td><td>{job.deadline}</td><td>{helpers.applicationCount(job.id)}</td><td><button className={`status-toggle ${job.status}`} onClick={() => toggleStatus(job.id)}>{job.status}</button></td><td className="action-cell"><button className="btn ghost small" onClick={() => edit(job)}>Edit</button><button className="btn danger small" onClick={() => remove(job.id)}>Delete</button></td></tr>)}
              {!jobs.length && <tr><td colSpan="6">No jobs yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function ApplicationReview({ db, updateDb, user, notify, helpers }) {
  const employerJobs = db.jobs.filter((job) => job.employer_id === user.id);
  const [jobId, setJobId] = useState(employerJobs[0]?.id || '');
  const selectedJob = db.jobs.find((job) => job.id === jobId);
  const applications = db.applications.filter((app) => app.job_id === jobId);

  useEffect(() => {
    if (!jobId && employerJobs[0]) setJobId(employerJobs[0].id);
  }, [jobId, employerJobs]);

  const updateStatus = (applicationId, status) => {
    updateDb((draft) => {
      const app = draft.applications.find((item) => item.id === applicationId);
      if (app) app.status = status;
    });
    notify('Application status updated.');
  };

  return (
    <section className="content-stack">
      <div className="panel">
        <div className="section-title"><div><p className="eyebrow">Application tracking</p><h2>Employer Review Panel</h2></div><span className="badge">{applications.length} applications</span></div>
        <label className="inline-label">Select job<select value={jobId} onChange={(e) => setJobId(e.target.value)}>{employerJobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}</select></label>
      </div>

      {selectedJob ? (
        <>
          <div className="panel">
            <div className="table-wrap">
              <table>
                <thead><tr><th>Seeker</th><th>Headline</th><th>Date</th><th>Cover letter</th><th>Resume</th><th>Status</th></tr></thead>
                <tbody>
                  {applications.map((app) => {
                    const seeker = db.users.find((item) => item.id === app.seeker_id);
                    const profile = helpers.seekerProfile(app.seeker_id);
                    return <tr key={app.id}><td>{seeker?.name || 'Unknown'}</td><td>{profile?.headline || '-'}</td><td>{new Date(app.created_at).toLocaleDateString()}</td><td className="letter-cell">{app.cover_letter}</td><td><a href="#resume" onClick={(e) => e.preventDefault()}>{app.resume_path?.split('/').pop() || 'resume.pdf'}</a></td><td><select value={app.status} onChange={(e) => updateStatus(app.id, e.target.value)}><option>Submitted</option><option>Reviewed</option><option>Shortlisted</option><option>Rejected</option></select></td></tr>;
                  })}
                  {!applications.length && <tr><td colSpan="6">No applications for this job yet.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
          <div className="panel"><FunnelChart applications={applications} /></div>
        </>
      ) : <div className="panel">Create a job first to review applications.</div>}
    </section>
  );
}

function FunnelChart({ applications }) {
  const canvasRef = useRef(null);
  const counts = ['Submitted', 'Reviewed', 'Shortlisted', 'Rejected'].map((status) => applications.filter((app) => app.status === status).length);

  useEffect(() => {
    if (!canvasRef.current) return undefined;
    const chart = new Chart(canvasRef.current, {
      type: 'bar',
      data: {
        labels: ['Submitted', 'Reviewed', 'Shortlisted', 'Rejected'],
        datasets: [{ label: 'Applications', data: counts, borderWidth: 1, borderRadius: 8 }],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        plugins: { legend: { display: false } },
        scales: { x: { beginAtZero: true, ticks: { precision: 0 } } },
      },
    });
    return () => chart.destroy();
  }, [applications.length, counts.join('|')]);

  return (
    <div>
      <div className="section-title"><div><p className="eyebrow">Chart.js</p><h2>Application Funnel</h2></div></div>
      <canvas ref={canvasRef} height="130" />
    </div>
  );
}

function CategoryAdmin({ db, updateDb, notify, helpers }) {
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const submit = (event) => {
    event.preventDefault();
    if (!name.trim()) return setError('Category name is required.');
    if (db.categories.some((cat) => cat.name.toLowerCase() === name.trim().toLowerCase() && cat.id !== editing)) return setError('Category already exists.');
    updateDb((draft) => {
      if (editing) {
        const cat = draft.categories.find((item) => item.id === editing);
        if (cat) cat.name = name.trim();
      } else draft.categories.push({ id: uid('cat'), name: name.trim() });
    });
    setName('');
    setEditing(null);
    setError('');
    notify(editing ? 'Category updated.' : 'Category created.');
  };

  const remove = (catId) => {
    if (db.jobs.some((job) => job.category_id === catId)) {
      setError('Cannot delete this category because jobs reference it.');
      return;
    }
    updateDb((draft) => { draft.categories = draft.categories.filter((cat) => cat.id !== catId); });
    notify('Category deleted.');
  };

  return (
    <section className="panel two-column">
      <div><p className="eyebrow">Admin only</p><h2>Category CRUD</h2><p className="muted">Deletion is blocked when any job uses the category.</p></div>
      <div>
        <form className="inline-form" onSubmit={submit}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Category name" />
          <button className="btn" type="submit">{editing ? 'Update' : 'Create'}</button>
        </form>
        {error && <p className="error">{error}</p>}
        <div className="table-wrap mini-table">
          <table><thead><tr><th>Name</th><th>Jobs</th><th>Actions</th></tr></thead><tbody>{db.categories.map((cat) => <tr key={cat.id}><td>{cat.name}</td><td>{db.jobs.filter((job) => job.category_id === cat.id).length}</td><td className="action-cell"><button className="btn ghost small" onClick={() => { setEditing(cat.id); setName(cat.name); }}>Edit</button><button className="btn danger small" onClick={() => remove(cat.id)}>Delete</button></td></tr>)}</tbody></table>
        </div>
      </div>
    </section>
  );
}

function AdminPanel({ db, updateDb, notify, helpers }) {
  const [filters, setFilters] = useState({ category_id: '', status: '' });
  const filteredJobs = db.jobs.filter((job) => (!filters.category_id || job.category_id === filters.category_id) && (!filters.status || job.status === filters.status));
  const totalJobs = db.jobs.length;
  const totalApplications = db.applications.length;
  const breakdown = db.categories.map((cat) => ({
    category: cat.name,
    applications: db.applications.filter((app) => db.jobs.find((job) => job.id === app.job_id)?.category_id === cat.id).length,
  }));

  const softDelete = (jobId) => {
    updateDb((draft) => {
      const job = draft.jobs.find((item) => item.id === jobId);
      if (job) job.status = 'closed';
    });
    notify('Job listing closed by admin.');
  };

  return (
    <section className="content-stack">
      <div className="stats-grid">
        <div className="stat-card"><span>Total jobs</span><strong>{totalJobs}</strong></div>
        <div className="stat-card"><span>Total applications</span><strong>{totalApplications}</strong></div>
        <div className="stat-card"><span>Active jobs</span><strong>{db.jobs.filter((job) => job.status === 'active').length}</strong></div>
      </div>
      <div className="panel">
        <div className="section-title"><div><p className="eyebrow">Admin only</p><h2>All Job Listings</h2></div></div>
        <div className="filters compact">
          <select value={filters.category_id} onChange={(e) => setFilters({ ...filters, category_id: e.target.value })}><option value="">All categories</option>{db.categories.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}</select>
          <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}><option value="">Any status</option><option value="active">Active</option><option value="closed">Closed</option></select>
        </div>
        <div className="table-wrap">
          <table><thead><tr><th>Title</th><th>Employer</th><th>Category</th><th>Status</th><th>Applications</th><th>Action</th></tr></thead><tbody>{filteredJobs.map((job) => <tr key={job.id}><td>{job.title}</td><td>{helpers.companyName(job.employer_id)}</td><td>{helpers.categoryName(job.category_id)}</td><td><StatusBadge status={job.status} /></td><td>{helpers.applicationCount(job.id)}</td><td><button className="btn danger small" onClick={() => softDelete(job.id)}>Soft delete</button></td></tr>)}{!filteredJobs.length && <tr><td colSpan="6">No jobs found.</td></tr>}</tbody></table>
        </div>
      </div>
      <div className="panel">
        <div className="section-title"><div><p className="eyebrow">Summary</p><h2>Applications per Category</h2></div></div>
        <div className="table-wrap mini-table"><table><thead><tr><th>Category</th><th>Applications</th></tr></thead><tbody>{breakdown.map((item) => <tr key={item.category}><td>{item.category}</td><td>{item.applications}</td></tr>)}</tbody></table></div>
      </div>
    </section>
  );
}

function StatusBadge({ status }) {
  const normalized = String(status || '').toLowerCase();
  return <span className={`status-badge ${normalized}`}>{status}</span>;
}

function DemoAccess({ resetDemo }) {
  return (
    <section className="demo-box">
      <div>
        <strong>Demo login</strong>
        <span>Admin: admin@jobportal.test / admin123</span>
        <span>Employer: employer@jobportal.test / employer123</span>
        <span>Seeker: seeker@jobportal.test / seeker123</span>
      </div>
      <button className="btn ghost small" onClick={resetDemo}>Reset demo data</button>
    </section>
  );
}

export default App;
