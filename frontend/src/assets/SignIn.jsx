import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from './supabaseClient';
import './SignIn.css';

// أيقونة العين (إظهار كلمة السر)
const EyeIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
    <circle cx="12" cy="12" r="3"></circle>
  </svg>
);

// أيقونة العين المشطوبة (إخفاء كلمة السر)
const EyeOffIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
    <line x1="1" y1="1" x2="23" y2="23"></line>
  </svg>
);

export default function SignIn() {
  const navigate = useNavigate();

  // التبويب النشط (signin أو signup)
  const [activeTab, setActiveTab] = useState('signin');

  // حالة تسجيل الدخول
  const [signinEmail, setSigninEmail] = useState('');
  const [signinPassword, setSigninPassword] = useState('');
  const [showSigninPassword, setShowSigninPassword] = useState(false);

  // حالة إنشاء حساب
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);

  const [loading, setLoading] = useState(false);

  // معالجة تسجيل الدخول (Sign In)
  const handleSignIn = async (e) => {
    e.preventDefault();
    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: signinEmail,
      password: signinPassword,
    });

    setLoading(false);

    if (error) {
      alert(error.message || 'بيانات الدخول غير صحيحة');
    } else {
      const role = data.user?.user_metadata?.role;
      if (role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/submit-claim');
      }
    }
  };

  // معالجة إنشاء الحساب (Sign Up)
  const handleSignUp = async (e) => {
    e.preventDefault();
    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email: signupEmail,
      password: signupPassword,
      options: {
        data: {
          full_name: signupName,
        },
      },
    });

    setLoading(false);

    if (error) {
      alert(error.message || 'تعذر إنشاء الحساب');
    } else {
      alert('تم إنشاء الحساب بنجاح!');
      navigate('/submit-claim');
    }
  };

  return (
    <div className="auth-page">
      <header className="auth-header">
        <div className="auth-navrow">
          <Link to="/" className="auth-brand">
            <span className="auth-brand-mark">C</span>
            <div className="auth-brand-text">
              <span className="auth-brand-name">ClaimValidator</span>
              <span className="auth-brand-sub">AI SHIELD PORTAL</span>
            </div>
          </Link>
        </div>
      </header>

      <main className="auth-main">
        {/* TAB SWITCHER BAR */}
        <div className="auth-tabs-wrapper">
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab-btn ${activeTab === 'signin' ? 'active gold' : ''}`}
              onClick={() => setActiveTab('signin')}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab-btn ${activeTab === 'signup' ? 'active teal' : ''}`}
              onClick={() => setActiveTab('signup')}
            >
              Create Account
            </button>
            <div className={`auth-tab-slider ${activeTab}`}></div>
          </div>
        </div>

        <div className="auth-grid">
          {/* SIGN IN FORM */}
          <div 
            className={`auth-card gold-card ${activeTab === 'signin' ? 'is-active' : 'is-inactive'}`}
            onClick={() => setActiveTab('signin')}
          >
            <div className="auth-card-badge">INVESTIGATOR ACCESS</div>
            <h3>Sign In</h3>
            <p>Access your investigator dashboard.</p>
            <form onSubmit={handleSignIn}>
              <div className="form-group">
                <label htmlFor="signin-email">Email Address</label>
                <input
                  type="email"
                  id="signin-email"
                  required
                  placeholder="name@company.com"
                  value={signinEmail}
                  onChange={(e) => setSigninEmail(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="signin-password">Password</label>
                <div className="password-input-wrapper">
                  <input
                    type={showSigninPassword ? 'text' : 'password'}
                    id="signin-password"
                    required
                    placeholder="••••••••"
                    value={signinPassword}
                    onChange={(e) => setSigninPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="toggle-password-btn"
                    onClick={() => setShowSigninPassword(!showSigninPassword)}
                    tabIndex="-1"
                    aria-label="Toggle password visibility"
                  >
                    {showSigninPassword ? <EyeOffIcon /> : <EyeIcon />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="auth-btn auth-btn-solid"
              >
                {loading ? 'Processing...' : 'Sign In'}
              </button>
            </form>
          </div>

          {/* SIGN UP FORM */}
          <div 
            className={`auth-card teal-card ${activeTab === 'signup' ? 'is-active' : 'is-inactive'}`}
            onClick={() => setActiveTab('signup')}
          >
            <div className="auth-card-badge teal-badge">POLICYHOLDER PORTAL</div>
            <h3>Create Account</h3>
            <p>New policyholder? Set up your portal access.</p>
            <form onSubmit={handleSignUp}>
              <div className="form-group">
                <label htmlFor="signup-name">Full Name</label>
                <input
                  type="text"
                  id="signup-name"
                  required
                  placeholder="John Doe"
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="signup-email">Email Address</label>
                <input
                  type="email"
                  id="signup-email"
                  required
                  placeholder="name@company.com"
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="signup-password">Password</label>
                <div className="password-input-wrapper">
                  <input
                    type={showSignupPassword ? 'text' : 'password'}
                    id="signup-password"
                    required
                    placeholder="••••••••"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="toggle-password-btn"
                    onClick={() => setShowSignupPassword(!showSignupPassword)}
                    tabIndex="-1"
                    aria-label="Toggle password visibility"
                  >
                    {showSignupPassword ? <EyeOffIcon /> : <EyeIcon />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="auth-btn auth-btn-outline-teal"
              >
                {loading ? 'Processing...' : 'Sign Up'}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}