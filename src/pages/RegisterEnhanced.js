import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  FaUser, FaCheckCircle,
  FaBuilding, FaBriefcase, FaShieldAlt, FaArrowRight, FaArrowLeft,
  FaCamera, FaEye, FaEyeSlash
} from 'react-icons/fa';
import toast from 'react-hot-toast';

const KL_BRAND = '#0095f6';
const KL_TEXT = '#262626';
const KL_BORDER = '#dbdbdb';
const KL_BG = '#fafafa';

const KENYAN_COUNTIES = [
  "Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo-Marakwet", "Embu", "Garissa", "Homa Bay", "Isiolo", "Kajiado", 
  "Kakamega", "Kericho", "Kiambu", "Kilifi", "Kirinyaga", "Kisii", "Kisumu", "Kitui", "Kwale", "Laikipia", 
  "Lamu", "Machakos", "Makueni", "Mandera", "Marsabit", "Meru", "Migori", "Mombasa", "Murang'a", "Nairobi", 
  "Nakuru", "Nandi", "Narok", "Nyamira", "Nyandarua", "Nyeri", "Samburu", "Siaya", "Taita-Taveta", "Tana River", 
  "Tharaka-Nithi", "Trans Nzoia", "Turkana", "Uasin Gishu", "Vihiga", "Wajir", "West Pokot"
];

const Field = ({ label, icon: Icon, error, children }) => (
  <div style={s.fieldWrap}>
    {label && <label style={s.label}>{label}</label>}
    <div style={{ position: 'relative' }}>
      {Icon && <Icon style={s.fieldIcon} size={15} color="#8e8e8e" />}
      {children}
    </div>
    {error && <div style={s.fieldError}>{error}</div>}
  </div>
);

const Input = ({ icon, style: extra, ...props }) => (
  <input style={{ ...s.input, paddingLeft: icon ? 38 : 14, ...extra }} {...props} />
);

const STEPS = ['Account', 'Personal', 'Professional', 'Emergency'];

const RegisterEnhanced = () => {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showPass2, setShowPass2] = useState(false);

  const [profilePictureFile, setProfilePictureFile] = useState(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState(null);

  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', password: '', confirmPassword: '',
    role: 'worker',
    countryOfOrigin: 'Kenya', currentCountry: 'Kenya', currentCity: 'Nairobi', bio: '',
    skills: [], experience: '', languages: [],
    nextOfKin: { name: '', phone: '', relationship: '' },
  });

  const [skillInput, setSkillInput] = useState('');
  const [languageInput, setLanguageInput] = useState('');
  const [languageProficiency, setLanguageProficiency] = useState('fluent');

  const roleOptions = [
    { value: 'worker', label: 'Job Seeker', icon: FaBriefcase, desc: 'Find employment', color: '#31a24c' },
    { value: 'employer', label: 'Employer', icon: FaBuilding, desc: 'Hire workers', color: '#1877f2' },
    { value: 'embassy', label: 'Embassy Staff', icon: FaShieldAlt, desc: 'Government / Embassy', color: '#e41e3f' },
  ];

  const set = (field, val) => setFormData(prev => ({ ...prev, [field]: val }));
  const handleChange = e => set(e.target.name, e.target.value);

  const handleProfilePic = e => {
    const file = e.target.files[0];
    if (file?.type.startsWith('image/')) {
      setProfilePictureFile(file);
      setProfilePicturePreview(URL.createObjectURL(file));
    }
  };

  const addSkill = () => {
    const v = skillInput.trim();
    if (v && !formData.skills.includes(v)) {
      set('skills', [...formData.skills, v]);
      setSkillInput('');
    }
  };
  const removeSkill = skill => set('skills', formData.skills.filter(s => s !== skill));

  const addLanguage = () => {
    if (languageInput.trim()) {
      set('languages', [...formData.languages, { name: languageInput.trim(), proficiency: languageProficiency }]);
      setLanguageInput('');
      setLanguageProficiency('fluent');
    }
  };
  const removeLang = i => set('languages', formData.languages.filter((_, idx) => idx !== i));

  const handleNext = () => {
    if (step === 1) {
      if (!formData.name || !formData.email || !formData.phone || !formData.password) {
        setError('Please fill in all required fields'); return;
      }
      if (formData.password !== formData.confirmPassword) {
        setError('Passwords do not match'); return;
      }
      if (formData.password.length < 6) {
        setError('Password must be at least 6 characters'); return;
      }
    }
    setError('');
    setStep(s => s + 1);
  };
  const handleBack = () => { setStep(s => s - 1); setError(''); };

  const uploadProfilePicture = async (file, token) => {
    if (!file) return null;
    const fd = new FormData();
    fd.append('file', file);
    fd.append('upload_preset', 'kazi_linda_uploads');
    try {
      const res = await fetch('https://api.cloudinary.com/v1_1/denczbmin/image/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (data.secure_url) {
        await fetch('https://kazi-linda.onrender.com/api/profile/me', {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ profilePicture: data.secure_url }),
        });
        return data.secure_url;
      }
    } catch (err) { console.error('Upload error:', err); }
    return null;
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await register({ name: formData.name, email: formData.email, phone: formData.phone, password: formData.password, role: formData.role });
      const token = localStorage.getItem('token');
      
      if (profilePictureFile) await uploadProfilePicture(profilePictureFile, token);
      
      await fetch('https://kazi-linda.onrender.com/api/profile/me', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          bio: formData.bio, 
          countryOfOrigin: formData.countryOfOrigin, 
          currentCountry: formData.currentCountry, 
          currentCity: formData.currentCity, 
          skills: formData.skills, 
          experience: formData.experience, 
          nextOfKin: formData.nextOfKin 
        }),
      });
      
      for (const lang of formData.languages) {
        await fetch('https://kazi-linda.onrender.com/api/profile/language', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(lang),
        });
      }
      
      toast.success('Account created successfully!');
      setStep(5); 
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
      toast.error('Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const progress = ((step - 1) / (STEPS.length - 1)) * 100;

  return (
    <div style={s.page}>
      <div style={s.formBox}>
        
        <div style={s.formHeader}>
          <Link to="/" style={s.logo}>KL</Link>
          <h2 style={s.formTitle}>Create your account</h2>
          <p style={s.formSub}>Join KaziLinda today — it's free!</p>
        </div>

        {step < 5 && (
          <div style={s.progressWrap}>
            <div style={s.progressTrack}>
              <div style={{ ...s.progressFill, width: `${progress}%` }} />
            </div>
            <div style={s.stepLabels}>
              {STEPS.map((label, i) => (
                <span key={label} style={{ ...s.stepLabel, color: step >= i + 1 ? KL_TEXT : '#8e8e8e', fontWeight: step === i + 1 ? 700 : 400 }}>
                  {label}
                </span>
              ))}
            </div>
          </div>
        )}

        {error && <div style={s.errorBanner}>⚠️ {error}</div>}

        {step === 1 && (
          <div>
            <div style={s.avatarCenter}>
              <div style={s.avatarWrap}>
                {profilePicturePreview
                  ? <img src={profilePicturePreview} alt="preview" style={s.avatarImg} />
                  : <div style={s.avatarPlaceholder}><FaUser size={40} color="#bcc0c4" /></div>
                }
                <label style={s.avatarCamBtn}>
                  <FaCamera size={14} color="#fff" />
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleProfilePic} />
                </label>
              </div>
            </div>

            <Field label="Full Name *">
              <Input name="name" value={formData.name} onChange={handleChange} placeholder="Full Name" required />
            </Field>
            <Field label="Email Address *">
              <Input name="email" type="email" value={formData.email} onChange={handleChange} placeholder="Email address" required />
            </Field>
            <Field label="Phone Number *">
              <Input name="phone" value={formData.phone} onChange={handleChange} placeholder="Phone number" required />
            </Field>
            <Field label="Password *">
              <Input name="password" type={showPass ? 'text' : 'password'} value={formData.password} onChange={handleChange} placeholder="Password" required />
              <button type="button" style={s.eyeBtn} onClick={() => setShowPass(v => !v)}>
                {showPass ? <FaEyeSlash size={16} color="#8e8e8e" /> : <FaEye size={16} color="#8e8e8e" />}
              </button>
            </Field>
            <Field label="Confirm Password *">
              <Input name="confirmPassword" type={showPass2 ? 'text' : 'password'} value={formData.confirmPassword} onChange={handleChange} placeholder="Confirm Password" required />
            </Field>

            <div style={s.fieldWrap}>
              <label style={s.label}>I am a: *</label>
              <div style={s.roleGrid}>
                {roleOptions.map(role => {
                  const active = formData.role === role.value;
                  return (
                    <button
                      key={role.value}
                      type="button"
                      style={{ ...s.roleCard, ...(active ? { ...s.roleCardActive, borderColor: KL_TEXT } : {}) }}
                      onClick={() => set('role', role.value)}
                    >
                      <role.icon size={22} color={active ? KL_TEXT : '#8e8e8e'} />
                      <div style={s.roleCardLabel}>{role.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <Field label="Bio / About You">
              <textarea name="bio" rows={3} value={formData.bio} onChange={handleChange} placeholder="Tell us about yourself…" style={{ ...s.input, paddingLeft: 14, resize: 'vertical', height: 80 }} />
            </Field>
            <div style={s.row2}>
              <Field label="Country">
                <Input name="countryOfOrigin" value={formData.countryOfOrigin} readOnly style={{ backgroundColor: '#f0f2f5' }} />
              </Field>
              <Field label="County">
                <select name="currentCity" value={formData.currentCity} onChange={handleChange} style={s.input}>
                  {KENYAN_COUNTIES.map(county => (
                    <option key={county} value={county}>{county}</option>
                  ))}
                </select>
              </Field>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <Field label="Skills">
              <div style={{ display: 'flex', gap: 8 }}>
                <Input style={{ flex: 1 }} value={skillInput} onChange={e => setSkillInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill())} placeholder="Add a skill" />
                <button type="button" style={s.addBtn} onClick={addSkill}>Add</button>
              </div>
              <div style={s.tagRow}>
                {formData.skills.map(skill => (
                  <span key={skill} style={s.tag}>{skill}<button type="button" style={s.tagX} onClick={() => removeSkill(skill)}>✕</button></span>
                ))}
              </div>
            </Field>

            <Field label="Work Experience">
              <textarea name="experience" rows={3} value={formData.experience} onChange={handleChange} placeholder="e.g. 5 years in construction…" style={{ ...s.input, paddingLeft: 14, resize: 'vertical', height: 80 }} />
            </Field>

            <Field label="Languages">
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Input style={{ flex: 2 }} value={languageInput} onChange={e => setLanguageInput(e.target.value)} placeholder="Language name" />
                <select style={{ ...s.input, flex: 1 }} value={languageProficiency} onChange={e => setLanguageProficiency(e.target.value)}>
                  {['basic', 'intermediate', 'fluent', 'native'].map(p => <option key={p} value={p}>{p}</option>)}
                </select>
                <button type="button" style={s.addBtn} onClick={addLanguage}>Add</button>
              </div>
              <div style={s.tagRow}>
                {formData.languages.map((lang, i) => (
                  <span key={i} style={{ ...s.tag, background: '#e0f2fe', borderColor: '#bae6fd', color: '#0369a1' }}>
                    {lang.name} ({lang.proficiency})<button type="button" style={{ ...s.tagX, color: '#0369a1' }} onClick={() => removeLang(i)}>✕</button>
                  </span>
                ))}
              </div>
            </Field>
          </div>
        )}

        {step === 4 && (
          <div>
            <p style={{ fontSize: 14, color: '#8e8e8e', marginBottom: 20 }}>This info is only used in case of emergency and kept private.</p>
            <Field label="Contact Full Name">
              <Input value={formData.nextOfKin.name} onChange={e => setFormData({ ...formData, nextOfKin: { ...formData.nextOfKin, name: e.target.value } })} placeholder="Full name" />
            </Field>
            <Field label="Contact Phone">
              <Input value={formData.nextOfKin.phone} onChange={e => setFormData({ ...formData, nextOfKin: { ...formData.nextOfKin, phone: e.target.value } })} placeholder="Phone number" />
            </Field>
            <Field label="Relationship">
              <Input value={formData.nextOfKin.relationship} onChange={e => setFormData({ ...formData, nextOfKin: { ...formData.nextOfKin, relationship: e.target.value } })} placeholder="e.g. Parent, Spouse" />
            </Field>
          </div>
        )}

        {step === 5 && (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <FaCheckCircle size={64} color={KL_BRAND} style={{ marginBottom: 20 }} />
            <h2 style={{ fontWeight: 700, marginBottom: 10 }}>Welcome to KaziLinda!</h2>
            <p style={{ color: '#8e8e8e', fontSize: 15, marginBottom: 24 }}>
              Your account has been created successfully. Let's get you started.
            </p>
            <button onClick={() => navigate('/profile/edit')} style={s.nextBtn}>
              Set Up Profile
            </button>
            <button onClick={() => navigate('/news')} style={{ ...s.nextBtn, background: 'transparent', color: KL_BRAND, marginTop: 10 }}>
              Skip for now
            </button>
          </div>
        )}

        {step < 5 && (
          <div style={s.navBtns}>
            {step > 1 && (
              <button type="button" style={s.backBtn} onClick={handleBack}>
                <FaArrowLeft size={14} style={{ marginRight: 6 }} /> Back
              </button>
            )}
            {step < 4 ? (
              <button type="button" style={{ ...s.nextBtn, marginLeft: step === 1 ? 'auto' : undefined }} onClick={handleNext}>
                Next <FaArrowRight size={14} style={{ marginLeft: 6 }} />
              </button>
            ) : (
              <button type="button" style={{ ...s.nextBtn, flex: 1, justifyContent: 'center', opacity: loading ? .7 : 1 }} onClick={handleSubmit} disabled={loading}>
                {loading ? 'Creating Account…' : 'Create Account ✨'}
              </button>
            )}
          </div>
        )}

        {step < 5 && (
          <div style={s.loginLink}>
            Already have an account? <Link to="/login" style={{ color: KL_BRAND, fontWeight: 700, textDecoration: 'none' }}>Log in</Link>
          </div>
        )}
      </div>
    </div>
  );
};

const s = {
  page: {
    display: 'flex', minHeight: '100vh',
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    background: KL_BG,
    padding: '40px 20px',
    justifyContent: 'center'
  },
  formBox: {
    background: '#fff', borderRadius: 4,
    border: `1px solid ${KL_BORDER}`,
    padding: '40px', width: '100%', maxWidth: 400,
    alignSelf: 'flex-start'
  },
  formHeader: { textAlign: 'center', marginBottom: 24 },
  logo: {
    display: 'inline-flex', width: 48, height: 48, borderRadius: '50%', background: KL_BRAND,
    alignItems: 'center', justifyContent: 'center',
    color: '#fff', fontWeight: 900, fontSize: 18, textDecoration: 'none', marginBottom: 12,
  },
  formTitle: { fontSize: 24, fontWeight: 700, color: KL_TEXT, margin: '0 0 8px' },
  formSub: { fontSize: 15, color: '#8e8e8e', margin: 0, lineHeight: 1.4, fontWeight: 500 },
  
  progressWrap: { marginBottom: 24 },
  progressTrack: { height: 4, background: '#efefef', borderRadius: 2, overflow: 'hidden', marginBottom: 10 },
  progressFill: { height: '100%', background: KL_BRAND, borderRadius: 2, transition: 'width .4s ease' },
  stepLabels: { display: 'flex', justifyContent: 'space-between' },
  stepLabel: { fontSize: 11, transition: 'color .2s', textTransform: 'uppercase', letterSpacing: 0.5 },

  errorBanner: { background: '#fff0f0', color: '#c0392b', border: '1px solid #f5c6cb', borderRadius: 4, padding: '10px 14px', fontSize: 13, marginBottom: 18 },

  avatarCenter: { display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 20 },
  avatarWrap: { position: 'relative', width: 80, height: 80 },
  avatarImg: { width: 80, height: 80, borderRadius: '50%', objectFit: 'cover', border: `1px solid ${KL_BORDER}` },
  avatarPlaceholder: { width: 80, height: 80, borderRadius: '50%', background: '#fafafa', display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${KL_BORDER}` },
  avatarCamBtn: { position: 'absolute', bottom: 0, right: 0, width: 28, height: 28, borderRadius: '50%', background: KL_BRAND, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: '2px solid #fff' },

  fieldWrap: { marginBottom: 14 },
  label: { display: 'block', fontSize: 12, fontWeight: 600, color: '#8e8e8e', marginBottom: 6 },
  input: { width: '100%', height: 38, background: '#fafafa', border: `1px solid ${KL_BORDER}`, borderRadius: 3, padding: '0 10px', fontSize: 14, color: KL_TEXT, outline: 'none', boxSizing: 'border-box' },
  fieldIcon: { position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' },
  fieldError: { fontSize: 12, color: '#ed4956', marginTop: 4 },
  eyeBtn: { position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 },

  row2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 },

  roleGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 },
  roleCard: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '12px 6px', border: `1px solid ${KL_BORDER}`, borderRadius: 8, background: '#fff', cursor: 'pointer', textAlign: 'center' },
  roleCardActive: { background: '#fafafa' },
  roleCardLabel: { fontSize: 11, fontWeight: 600, color: KL_TEXT },

  tagRow: { display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  tag: { display: 'inline-flex', alignItems: 'center', gap: 6, background: '#efefef', color: '#262626', borderRadius: 12, padding: '4px 10px', fontSize: 12, fontWeight: 500 },
  tagX: { background: 'none', border: 'none', cursor: 'pointer', color: '#8e8e8e', fontSize: 10, padding: 0 },
  addBtn: { height: 38, padding: '0 14px', background: '#efefef', color: '#262626', border: 'none', borderRadius: 4, fontWeight: 600, fontSize: 13, cursor: 'pointer' },

  navBtns: { display: 'flex', gap: 10, marginTop: 24 },
  backBtn: { display: 'inline-flex', alignItems: 'center', background: '#efefef', color: '#262626', border: 'none', borderRadius: 8, padding: '10px 18px', fontWeight: 600, fontSize: 14, cursor: 'pointer' },
  nextBtn: { display: 'inline-flex', alignItems: 'center', background: KL_BRAND, color: '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', fontWeight: 600, fontSize: 14, cursor: 'pointer' },

  loginLink: { textAlign: 'center', fontSize: 14, color: KL_TEXT, marginTop: 20, padding: 16, border: `1px solid ${KL_BORDER}`, background: '#fff' },
};

export default RegisterEnhanced;
