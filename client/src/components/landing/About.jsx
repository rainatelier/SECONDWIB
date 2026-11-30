import './About.css'

const CARDS = [
  {
    title: 'Why we exist',
    text: 'After the emergency passes, the hardest part begins. SECOND WAVE keeps the recovery visible: what is still missing, where, and who is helping.',
  },
  {
    title: 'What we do',
    text: 'Communities report needs by barangay. Coordinators match them with stock and offers, and every donation is recorded and traced.',
  },
  {
    title: 'Who we are',
    text: 'SECOND WAVE is built by a student team of Batangas State University (IT-BA-3101) for the people of Batangas City.',
  },
]

function About() {
  return (
    <section className="about" id="about">
      <h2>About us</h2>
      <p className="about-sub">
        A post-disaster community recovery and response coordination system.
      </p>

      <div className="about-grid">
        {CARDS.map((card) => (
          <div className="about-card" key={card.title}>
            <h3>{card.title}</h3>
            <p>{card.text}</p>
          </div>
        ))}
      </div>

      <div className="about-facts">
        <span>
          <b>105</b> barangays covered
        </span>
        <span>
          <b>Every</b> need tracked
        </span>
        <span>
          <b>Every</b> donation traced
        </span>
      </div>
    </section>
  )
}

export default About