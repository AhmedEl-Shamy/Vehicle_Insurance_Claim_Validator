import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from './supabaseClient';
import './Home.css';

import Homeee from './assets/Homeee.jpg';
import Homeee1 from './assets/Homeee1.jpg';

export default function Home() {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const navigate = useNavigate();

  
  useEffect(() => {
    const verifyUserAndRole = (sessionUser) => {
      setUser(sessionUser ?? null);
      if (sessionUser) {
        const adminEmails = ['nataliemonged20@gmail.com'];
        const userRole = sessionUser.user_metadata?.role;
        setIsAdmin(adminEmails.includes(sessionUser.email) || userRole === 'admin');
      } else {
        setIsAdmin(false);
      }
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      verifyUserAndRole(session?.user);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      verifyUserAndRole(session?.user);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Intersection Observer (Scroll Animations)
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
          }
        });
      },
      { threshold: 0.15 }
    );

    const elements = document.querySelectorAll('.scroll-reveal');
    elements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setIsAdmin(false);
    navigate('/signin');
  };

  return (
    <div className="home-gold-root">
      {/* HEADER / NAVIGATION */}
      <header className="gold-header animate-fade-down">
        <div className="gold-wrap gold-nav-row">
          <Link to="/" className="gold-brand">
            <span className="gold-brand-mark">C</span>
            <div>
              <span className="gold-brand-title">ClaimValidator</span>
              <span className="gold-brand-sub">MULTIMODAL AI ENGINE</span>
            </div>
          </Link>

          <nav className="gold-nav-links">
            <a href="#top">Home</a>
            <a href="#architecture">Architecture</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#features">Features</a>
            <a href="#about">About</a>
          </nav>

          {/* DYNAMIC NAVIGATION ACTIONS BASED ON USER ROLE */}
          <div className="gold-nav-actions">
            {user ? (
              <>
                {isAdmin ? (
                  <Link to="/admin/users" className="gold-btn-outline">
                    Users Directory
                  </Link>
                ) : (
                  <Link to="/dashboard" className="gold-btn-outline">
                    User Portal
                  </Link>
                )}
                <button onClick={handleLogout} className="gold-btn-primary">
                  Sign Out
                </button>
              </>
            ) : (
              <Link to="/signin" className="gold-btn-primary">
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      <main id="top">
        {/* HERO SECTION */}
        <section className="gold-hero-section">
          <div className="gold-hero-bg-wrapper">
            <img src={Homeee} alt="AI Shield Protection" className="gold-hero-bg-img" />
            <div className="gold-hero-overlay"></div>
          </div>

          <div className="gold-wrap gold-hero-content">
            <div className="gold-hero-text animate-fade-up">
              <div className="gold-badge animate-pulse">
                <span className="gold-pulse-dot"></span>
                CROSS-MODAL FRAUD DETECTION
              </div>
              
              <h1 className="gold-headline">
                One claim, four sources of evidence, <span className="gold-italic">no contradictions</span> left unexamined.
              </h1>
              
              <p className="gold-subhead">
                ClaimValidator reads damage photos, driver accounts, invoices, and police reports in real time with AI shield protection.
              </p>

              <div className="gold-hero-ctas">
                <Link to="/submit-claim" className="gold-btn-primary gold-btn-lg">
                  Submit a Claim
                </Link>
                <a href="#how-it-works" className="gold-btn-outline gold-btn-lg">
                  Explore Demo
                </a>
              </div>

              <div className="gold-stats-row">
                <div className="gold-stat">
                  <b>4</b>
                  <span>EVIDENCE MODALITIES</span>
                </div>
                <div className="gold-stat">
                  <b>3</b>
                  <span>RISK TIERS</span>
                </div>
                <div className="gold-stat">
                  <b>&lt;1min</b>
                  <span>PARALLEL PROCESSING</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* OVERLAPPING FLOATING CARDS */}
        <section className="gold-overlap-section">
          <div className="gold-wrap">
            <div className="gold-overlap-grid">
              <div className="gold-float-card scroll-reveal">
                <div className="gold-card-icon">01</div>
                <h4>Vision AI Analysis</h4>
                <p>Locates and segmentates physical damage across photo evidence.</p>
              </div>
              <div className="gold-float-card scroll-reveal delay-1">
                <div className="gold-card-icon">02</div>
                <h4>Narrative Extraction</h4>
                <p>Converts free-form accident claims into structured event data.</p>
              </div>
              <div className="gold-float-card scroll-reveal delay-2">
                <div className="gold-card-icon">03</div>
                <h4>Invoice Audit</h4>
                <p>Extracts itemized repair costs and flags unverified parts.</p>
              </div>
              <div className="gold-float-card scroll-reveal delay-3">
                <div className="gold-card-icon">04</div>
                <h4>Police Report Sync</h4>
                <p>Aligns official authority reports with policyholder claims.</p>
              </div>
            </div>
          </div>
        </section>

        {/* SHOWCASE SECTION */}
        <section id="how-it-works" className="gold-showcase-section">
          <div className="gold-wrap">
            <div className="gold-section-badge-center scroll-reveal">
              <span className="gold-sub-tag">MULTIMODAL INTELLIGENCE</span>
              <h2>360° Continuous Claim Verification</h2>
            </div>

            <div className="gold-showcase-grid scroll-reveal">
              <div className="gold-showcase-img-container">
                <img src={Homeee1} alt="Continuous Route Protection" className="gold-showcase-img" />
                <div className="gold-img-overlay-card">
                  <span className="gold-live-dot"></span>
                  <span>Active Surveillance & AI Shield</span>
                </div>
              </div>

              <div className="gold-showcase-info">
                <div className="gold-feature-box">
                  <div className="gold-feature-number">A</div>
                  <div>
                    <h3>Real-Time Cross Validation</h3>
                    <p>Correlates spatial accident location with police reports and time-stamped images.</p>
                  </div>
                </div>

                <div className="gold-feature-box">
                  <div className="gold-feature-number">B</div>
                  <div>
                    <h3>Automated Discrepancy Flagging</h3>
                    <p>Detects mismatched repair invoices and unverified parts within seconds.</p>
                  </div>
                </div>

                <div className="gold-feature-box">
                  <div className="gold-feature-number">C</div>
                  <div>
                    <h3>Risk Assessment Engine</h3>
                    <p>Assigns confidence scores and risk tiers to expedite legitimate insurance payouts.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ARCHITECTURE SECTION */}
        <section id="architecture" className="gold-section">
          <div className="gold-wrap">
            <div className="gold-section-head scroll-reveal">
              <div>
                <h2>Four channels read the same claim independently.</h2>
                <p>Each modality is handled by a purpose-built model before anything is compared.</p>
              </div>
              <span className="gold-tab">INPUT ANALYSIS LAYER</span>
            </div>

            <div className="gold-mod-grid">
              <div className="gold-mod-card scroll-reveal">
                <h3>Vision Damage Detection</h3>
                <p>Locates dents, scratches, cracks, shattered glass, broken lamps, and flat tires.</p>
                <div className="gold-engine-tag">ENGINE — <b>YOLOv11</b> detection</div>
              </div>

              <div className="gold-mod-card scroll-reveal delay-1">
                <h3>Driver Narrative Parsing</h3>
                <p>Converts the free-text accident description into structured fields.</p>
                <div className="gold-engine-tag">ENGINE — <b>Qwen2.5</b> extraction</div>
              </div>

              <div className="gold-mod-card scroll-reveal delay-2">
                <h3>Repair Invoice Auditing</h3>
                <p>Reads every line item on the estimate, keeping genuine replace and repair operations.</p>
                <div className="gold-engine-tag">ENGINE — <b>Gemini Flash</b> auditing</div>
              </div>

              <div className="gold-mod-card scroll-reveal delay-3">
                <h3>Police Report Understanding</h3>
                <p>Converts scanned MV-104A and official report layouts into structured visuals.</p>
                <div className="gold-engine-tag">ENGINE — <b>Qwen2.5-VL</b> parsing</div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="gold-footer">
        <div className="gold-wrap gold-footer-flex">
          <div>
            <div className="gold-brand-title">ClaimValidator</div>
            <p className="gold-footer-desc">A multimodal AI system for vehicle insurance claim validation.</p>
          </div>
          <div className="gold-copyright">
            © 2026 ClaimValidator, Inc. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}