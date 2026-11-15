import './HowItWorks.css'

const STEPS = [
  {
    title: 'Need',
    text: 'A community member reports what is still missing.',
  },
  {
    title: 'Record',
    text: 'The system organizes the report by barangay.',
  },
  {
    title: 'Match',
    text: 'Coordinators match needs with stock and offers.',
  },
  {
    title: 'Recovery',
    text: 'The request is followed until it is marked Resolved.',
  },
]

function HowItWorks() {
  return (
    <section className="section how" id="how">
      <h2>How it works</h2>
      <p className="section-sub">
        From a reported need to a resolved one, in four steps.
      </p>

      <div className="how-grid">
        {STEPS.map((step, index) => (
          <div className="how-card" key={step.title}>
            <div className="how-number">{index + 1}</div>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

export default HowItWorks