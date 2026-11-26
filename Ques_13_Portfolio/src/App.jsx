import { useState } from 'react'
import './App.css'

const projects = [
  {
    number: '01',
    name: 'AI Surveillance System',
    type: 'AI-POWERED CCTV MONITORING',
    description:
      'Detects abnormal incidents in CCTV footage and sends alerts, backed by a full-stack application architecture.',
    tags: ['React', 'Node.js', 'Express.js', 'MongoDB', 'AI'],
    visual: 'surveillance',
  },
  {
    number: '02',
    name: 'Smart Yatra',
    type: 'TRAVEL WEB APPLICATION',
    description:
      'A travel-focused web application with a Node.js and Express backend, MongoDB integration, and email OTP verification.',
    tags: ['Node.js', 'Express.js', 'MongoDB', 'Email OTP'],
    visual: 'yatra',
  },
]

const skills = [
  'HTML',
  'CSS',
  'JavaScript',
  'React',
  'Node.js',
  'Express.js',
  'MongoDB',
  'SQL',
  'Java',
  'Python',
  'C# / .NET',
  'Git & GitHub',
  'REST APIs',
  'AWS / Cloud',
  'Azure',
  'Power BI',
]

function App() {
  const [menuOpen, setMenuOpen] = useState(false)

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <>
      <header className="site-header">
        <a className="wordmark" href="#home" onClick={closeMenu} aria-label="Devesh Singh home">
          <span className="wordmark-mark">D</span>
          <span>Devesh Singh<span className="wordmark-period">.</span></span>
        </a>

        <button
          className="menu-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMenuOpen(open => !open)}
        >
          <span />
          <span />
        </button>

        <nav
          className={`primary-navigation${menuOpen ? ' is-open' : ''}`}
          id="primary-navigation"
          aria-label="Main navigation"
        >
          <a href="#work" onClick={closeMenu}>Work</a>
          <a href="#about" onClick={closeMenu}>About</a>
          <a href="#contact" onClick={closeMenu}>Contact</a>
          <a
            className="nav-cta"
            href="#contact"
            onClick={closeMenu}
          >
            Let&apos;s connect <span aria-hidden="true">↗</span>
          </a>
        </nav>
      </header>

      <main>
        <section className="hero section-shell" id="home" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="availability">
              <span className="availability-dot" />
              MCA STUDENT · FULL-STACK DEVELOPMENT
            </p>
            <h1 id="hero-title">
              Building full-stack apps.
              <br />
              <span>Growing with cloud.</span>
            </h1>
            <p className="hero-description">
              I&apos;m Devesh Singh, an MCA student at GLA University, Mathura.
              I build web applications and explore software development and cloud technologies.
            </p>
            <div className="hero-actions">
              <a className="button button-dark" href="#work">
                Explore my work <span aria-hidden="true">↓</span>
              </a>
              <a className="text-link" href="#contact">
                Get in touch <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>

          <div className="hero-art" aria-label="Abstract green and cream portfolio artwork" role="img">
            <div className="art-ring art-ring-one" />
            <div className="art-ring art-ring-two" />
            <div className="art-sun" />
            <div className="art-card">
              <span className="art-card-label">BUILD<br />WITH PURPOSE</span>
              <span className="art-card-star" aria-hidden="true">✳</span>
            </div>
            <span className="art-caption">LEARN<br />BUILD<br />GROW</span>
          </div>

          <a className="scroll-cue" href="#work">
            SCROLL TO EXPLORE <span aria-hidden="true">↓</span>
          </a>
        </section>

        <section className="work-section section-shell" id="work" aria-labelledby="work-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">PROJECTS I HAVE WORKED ON</p>
              <h2 id="work-title">Selected work<span className="accent-dot">.</span></h2>
            </div>
            <p className="section-note">
              A selection of my work across full-stack development, AI, and
              travel technology.
            </p>
          </div>

          <div className="project-grid">
            {projects.map(project => (
              <article className="project-card" key={project.number}>
                <div className={`project-visual visual-${project.visual}`} aria-hidden="true">
                  <div className="mock-window">
                    <div className="mock-topbar">
                      <span /><span /><span />
                      <i />
                    </div>
                    <div className="mock-content">
                      {project.visual === 'surveillance' && (
                        <>
                          <div className="mock-surveillance">
                            <div className="surveillance-heading">
                              <b>LIVE MONITORING</b>
                              <span><i /> SYSTEM ONLINE</span>
                            </div>
                            <div className="camera-grid">
                              <div><span>CAM 01</span><i /></div>
                              <div><span>CAM 02</span><i /></div>
                              <div><span>CAM 03</span><i /></div>
                              <div><span>CAM 04</span><i /></div>
                            </div>
                            <div className="incident-alert">! &nbsp; ABNORMAL EVENT DETECTED</div>
                          </div>
                        </>
                      )}
                      {project.visual === 'yatra' && (
                        <div className="mock-yatra">
                          <div className="yatra-topline"><b>SMART YATRA</b><span>Explore</span><span>Plan</span></div>
                          <div className="yatra-landscape">
                            <span className="yatra-sun" />
                            <span className="yatra-mountain mountain-one" />
                            <span className="yatra-mountain mountain-two" />
                            <div className="yatra-copy">
                              <small>YOUR NEXT ADVENTURE</small>
                              <strong>Find your<br />way out there.</strong>
                            </div>
                          </div>
                          <div className="yatra-bottom"><span>Popular destinations</span><i /><i /><i /></div>
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="project-number">{project.number}</span>
                </div>

                <div className="project-info">
                  <p className="eyebrow">{project.type}</p>
                  <h3>{project.name}</h3>
                  <p>{project.description}</p>
                  <ul className="tag-list" aria-label={`${project.name} skills`}>
                    {project.tags.map(tag => <li key={tag}>{tag}</li>)}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="about-section" id="about" aria-labelledby="about-title">
          <div className="section-shell about-layout">
            <div className="about-intro">
              <p className="eyebrow">ACADEMIC &amp; PROFESSIONAL FOCUS</p>
              <h2 id="about-title">Learning by building.<br /><span>Growing every day.</span></h2>
              <p>
                I&apos;m pursuing an MCA at GLA University, Mathura, and building
                practical experience across full-stack development, software
                engineering, and cloud computing.
              </p>
              <a className="text-link" href="#contact">
                Let&apos;s talk about your project <span aria-hidden="true">↗</span>
              </a>
            </div>

            <div className="about-details">
              <div className="detail-block">
                <span className="detail-index">01 / EDUCATION</span>
                <h3>MCA Student</h3>
                <p>GLA University, Mathura. Focused on computer applications and practical software development.</p>
              </div>
              <div className="detail-block">
                <span className="detail-index">02 / CAREER DIRECTION</span>
                <h3>Full-stack + cloud</h3>
                <p>Interested in building complete web applications and growing my skills in cloud platforms and data tools.</p>
              </div>
              <div className="skills-block">
                <span className="detail-index">TECHNICAL SKILLS &amp; LEARNING</span>
                <ul className="skills-list">
                  {skills.map(skill => <li key={skill}>{skill}</li>)}
                </ul>
                <p className="learning-note">
                  Learning includes Power BI coursework, Azure topics, and AWS/cloud computing.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="contact-section section-shell" id="contact" aria-labelledby="contact-title">
          <p className="eyebrow">OPEN TO LEARNING &amp; COLLABORATION</p>
          <h2 id="contact-title">Let&apos;s build<br /><span>something useful.</span></h2>
          <p className="contact-copy">
            Interested in collaborating? Add your preferred email and professional profile links here.
          </p>
          <p className="contact-placeholder">
            Add your email · GitHub · LinkedIn details here
          </p>
        </section>
      </main>

      <footer className="site-footer">
        <a className="wordmark" href="#home">
          <span className="wordmark-mark">D</span>
          <span>Devesh Singh<span className="wordmark-period">.</span></span>
        </a>
        <p>Designed with care. Built with React.</p>
        <a className="back-top" href="#home">BACK TO TOP ↑</a>
      </footer>
    </>
  )
}

export default App
