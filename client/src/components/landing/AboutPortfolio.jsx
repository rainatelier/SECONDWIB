import { useEffect, useRef } from "react";
import "./AboutPortfolio.css";
import Logo from "../Logo";

const NAVIGATION = [
  { id: "story", number: "01", label: "Our story" },
  { id: "why", number: "02", label: "Why we exist" },
  { id: "what", number: "03", label: "What we do" },
  { id: "team", number: "04", label: "Who we are" },
];

const FEATURES = [
  {
    number: "01",
    title: "Community needs reporting",
    description:
      "Community members can communicate the assistance they need through a centralized reporting process.",
    tag: "REPORT",
  },
  {
    number: "02",
    title: "Verification and monitoring",
    description:
      "Submitted needs can be reviewed and monitored through clear recovery statuses, from Reported to Resolved.",
    tag: "VERIFY",
  },
  {
    number: "03",
    title: "Resource coordination",
    description:
      "The system helps make community needs and available resources more visible to the people coordinating assistance.",
    tag: "COORDINATE",
  },
  {
    number: "04",
    title: "Donations and community updates",
    description:
      "Donation records, announcements, and community activities help keep recovery efforts organized and visible.",
    tag: "CONNECT",
  },
];

const TEAM = [
  {
    name: "Summer Rain F. De Ocampo",
    position: "Project team member",
    number: "01",
  },
  {
    name: "Annika M. Dimaculangan",
    position: "Project team member",
    number: "02",
  },
  {
    name: "Alyka Denise A. Maralit",
    position: "Project team member",
    number: "03",
  },
];

function AboutPortfolio({ open, target = "story", onClose }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;

    const frame = requestAnimationFrame(() => {
      const container = scrollRef.current;
      const section = container?.querySelector(`#about-${target}`);

      if (container && section) {
        container.scrollTo({
          top: section.offsetTop,
          behavior: "smooth",
        });
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [open, target]);

  const goToSection = (id) => {
    const container = scrollRef.current;
    const section = container?.querySelector(`#about-${id}`);

    if (container && section) {
      container.scrollTo({
        top: section.offsetTop,
        behavior: "smooth",
      });
    }
  };

  return (
    <div
      className={`about-portfolio ${open ? "is-open" : ""}`}
      aria-hidden={!open}
    >
      <div className="about-portfolio__surface">
        <header className="about-portfolio__header">
          <button
            className="about-portfolio__brand"
            onClick={() => goToSection("story")}
            type="button"
          >
            <Logo className="about-portfolio__brand-mark" />
            <span>
              <strong className="about-portfolio__brand-name">
                <span>SECOND</span> <span>WAVE</span>
              </strong>
              <small>THE STORY BEHIND THE SYSTEM</small>
            </span>
          </button>

          <nav className="about-portfolio__nav" aria-label="About navigation">
            {NAVIGATION.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => goToSection(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            className="about-portfolio__close"
            type="button"
            onClick={onClose}
            aria-label="Close About Us"
          >
            <span>Close</span>
            <b>×</b>
          </button>
        </header>

        <main className="about-portfolio__scroll" ref={scrollRef}>
          {/* OPENING */}
          <section className="about-panel about-opening" id="about-story">
            <div className="about-opening__eyebrow">
              <span className="about-dot" />
              GET TO KNOW SECOND WAVE
            </div>

            <div className="about-opening__content">
              <div className="about-opening__copy">
                <p className="about-kicker">A STORY ABOUT RECOVERY</p>

                <h1>
                  Recovery
                  <br />
                  doesn't end
                  <br />
                  <em>when emergency does.</em>
                </h1>

                <p className="about-opening__description">
                  When the immediate danger has passed, communities still have
                  needs to meet, resources to coordinate, and lives to rebuild.
                  SECOND WAVE was created with that continuing journey in mind.
                </p>

                <button
                  className="about-primary-button"
                  type="button"
                  onClick={() => goToSection("why")}
                >
                  Discover our purpose <span>↗</span>
                </button>
              </div>

              <div className="about-opening__visual">
                <svg
                  className="about-opening__wave"
                  viewBox="12 35 336 295"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M42 230C75 230 82 178 112 178C142 178 150 230 170 232"
                    stroke="#F2A5A1"
                    strokeWidth="23"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  <path
                    d="M168 232C205 232 222 150 238 105C254 150 272 232 308 230"
                    stroke="#D92B2B"
                    strokeWidth="23"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  <circle cx="237" cy="197" r="13" fill="#3A0A0E" />
                </svg>
              </div>
            </div>

            <div className="about-opening__bottom">
              <span>BATANGAS CITY, PHILIPPINES</span>
              <span>SCROLL TO EXPLORE ↓</span>
            </div>
          </section>

          {/* WHY WE EXIST */}
          <section className="about-panel about-why" id="about-why">
            <div className="about-section-heading">
              <span className="about-kicker">02 / WHY WE EXIST</span>
              <span className="about-section-index">OUR PURPOSE</span>
            </div>

            <div className="about-why__layout">
              <h2>
                The aftermath
                <br />
                deserves
                <br />
                <em>attention, too.</em>
              </h2>

              <div className="about-why__text">
                <p className="about-lead">
                  A disaster may pass in hours. Recovery can take much longer.
                </p>

                <p>
                  After an emergency, communities may continue to face
                  shortages, damaged resources, and different needs across their
                  barangays. Responding to those needs requires more than
                  immediate assistance. It also requires coordination,
                  visibility, and continued monitoring.
                </p>

                <p>
                  SECOND WAVE was conceptualized to support that process by
                  bringing community needs, resource coordination, and recovery
                  progress into one organized platform.
                </p>
              </div>
            </div>

            <div className="about-purpose-strip">
              <div>
                <span>OUR FOCUS</span>
                <strong>Community-centered recovery</strong>
              </div>
              <div>
                <span>OUR APPROACH</span>
                <strong>Organized coordination</strong>
              </div>
              <div>
                <span>OUR COMMITMENT</span>
                <strong>Visible recovery progress</strong>
              </div>
            </div>
          </section>

          {/* WHAT WE DO */}
          <section className="about-panel about-what" id="about-what">
            <div className="about-section-heading">
              <span className="about-kicker">03 / WHAT WE DO</span>
              <span className="about-section-index">THE PLATFORM</span>
            </div>

            <div className="about-what__intro">
              <h2>
                One platform.
                <br />
                <em>A more connected recovery.</em>
              </h2>

              <p>
                SECOND WAVE brings together the essential activities involved in
                community recovery—from reporting a need to monitoring its
                progress.
              </p>
            </div>

            <div className="about-feature-list">
              {FEATURES.map((feature) => (
                <article className="about-feature" key={feature.number}>
                  <span className="about-feature__number">
                    {feature.number}
                  </span>

                  <div className="about-feature__main">
                    <span className="about-feature__tag">{feature.tag}</span>
                    <h3>{feature.title}</h3>
                    <p>{feature.description}</p>
                  </div>

                  <span className="about-feature__arrow">↗</span>
                </article>
              ))}
            </div>

            <div className="about-status">
              <div>
                <span className="about-kicker">A CLEARER VIEW OF PROGRESS</span>
                <h3>Every report has a journey.</h3>
              </div>

              <div className="about-status__steps">
                {["Reported", "Verified", "In Progress", "Resolved"].map(
                  (status, index) => (
                    <div className="about-status__step" key={status}>
                      <span>{String(index + 1).padStart(2, "0")}</span>
                      <strong>{status}</strong>
                    </div>
                  ),
                )}
              </div>
            </div>
          </section>

          {/* WHO WE ARE */}
          <section className="about-panel about-team" id="about-team">
            <div className="about-team__wordmark" aria-hidden="true">
              SECOND
            </div>

            <div className="about-section-heading">
              <span className="about-kicker">04 / WHO WE ARE</span>
              <span className="about-section-index">THE PEOPLE BEHIND IT</span>
            </div>

            <div className="about-team__content">
              <div className="about-team__title">
                <h2>
                  Built with purpose.
                  <br />
                  <em>Created by a team.</em>
                </h2>
              </div>

              <div className="about-team__description">
                <p>
                  SECOND WAVE is more than a name given to a project. It is an
                  idea brought to life by a team of students who saw an
                  opportunity to put technology to meaningful use.
                </p>

                <p>
                  Developed by students of Batangas State University, SECOND
                  WAVE represents a shared vision shaped by collaboration,
                  dedication, and the desire to create something that serves a
                  greater purpose. It reflects the belief that technology is not
                  only about building systems, but also about creating solutions
                  that respond to real needs and make a meaningful difference in
                  the communities they are built for.
                </p>
              </div>

              <div className="about-team__credit">
                DEVELOPED BY
                <span>BATANGAS STATE UNIVERSITY · ALANGILAN CAMPUS</span>
              </div>
            </div>
          </section>

          {/* CLOSING */}
          <section className="about-panel about-closing" id="about-closing">
            <div className="about-closing__decoration">WAVE</div>

            <span className="about-kicker">THE PURPOSE BEHIND SECOND WAVE</span>

            <h2>
              Because recovery
              <br />
              is never just
              <br />
              <em>one moment.</em>
            </h2>

            <p>Together, we can make room for every community to recover.</p>

            <button
              className="about-closing__button"
              type="button"
              onClick={onClose}
            >
              Return to SECOND WAVE <span>↗</span>
            </button>

            <div className="about-closing__footer">
              <span>SECOND WAVE</span>
              <span>REPORT. REBUILD. RECOVER.</span>
              <span>BATANGAS CITY, PHILIPPINES</span>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

export default AboutPortfolio;
