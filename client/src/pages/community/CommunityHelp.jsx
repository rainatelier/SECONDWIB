import './CommunityHelp.css'

const FAQS = [
  [
    'How do I report a need?',
    'Open Report a Need, choose the type of help, your barangay and how many people are affected, then submit. You can follow it in My Reports.',
  ],
  [
    'How long until my report is checked?',
    'An admin reviews new reports and updates the status. You will see the change in My Reports and in your notifications.',
  ],
  [
    'Can I cancel a report?',
    'Yes, while its status is still Reported. Open My Reports, choose the report, then Withdraw report.',
  ],
  [
    'How do I offer goods?',
    'Open Offer Goods, describe the items, choose how to hand them over (drop-off, pick-up or deliver to a barangay) and submit. Accepted items go to the inventory.',
  ],
  [
    'Who can see my reports?',
    'Only you and the administrators. The Barangay Map shows totals per barangay, not individual reports.',
  ],
]

function CommunityHelp() {
  return (
    <>
      <h1 className="page-title">Help</h1>
      <p className="page-sub">Answers to common questions and how to reach us.</p>

      <div className="help-layout">
        <div className="card help-card">
          <h3>Frequently asked questions</h3>
          {FAQS.map(([question, answer], index) => (
            <details className="help-faq" key={question} open={index === 0}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>

        <div className="help-side">
          <div className="card help-card">
            <h3>Contact the office</h3>
            <dl className="help-contact">
              <dt>ADDRESS</dt>
              <dd>2/F City Hall Annex, Batangas City</dd>
              <dt>PHONE</dt>
              <dd>+63 9785550100</dd>
              <dt>EMAIL</dt>
              <dd>help@secondwave.example</dd>
              <dt>HOURS</dt>
              <dd>Mon–Sat, 8:00 AM – 5:00 PM</dd>
            </dl>
          </div>

          <div className="card help-card help-emergency">
            <h3>In an emergency</h3>
            <p>
              SECOND WAVE is not an emergency alert or dispatch system. For
              emergencies, call <b>911</b>.
            </p>
          </div>
        </div>
      </div>
    </>
  )
}

export default CommunityHelp