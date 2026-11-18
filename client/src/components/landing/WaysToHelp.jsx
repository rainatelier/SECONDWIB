import { useJoin } from '../../hooks/useJoin'
import './WaysToHelp.css'

function WaysToHelp() {
  const { reportNeed, offerHelp } = useJoin()

  return (
    <section className="section ways" id="ways">
      <h2>Two ways to be part of it</h2>
      <p className="section-sub">
        Whether you need help or can give it, start here.
      </p>

      <div className="ways-grid">
        <div className="way-card">
          <h3>I Need Help</h3>
          <p>
            Affected families and community representatives can report needs
            such as food, water, hygiene supplies or shelter, and see the
            status of each request.
          </p>
          <button className="btn" onClick={reportNeed}>
            Report a Need
          </button>
        </div>

        <div className="way-card">
          <h3>I Want Help</h3>
          <p>
            Volunteers, organizations and donors can offer goods or send money.
            Every offer is reviewed, recorded and tracked.
          </p>
          <button className="btn" onClick={offerHelp}>
            Offer Help
          </button>
        </div>
      </div>
    </section>
  )
}

export default WaysToHelp