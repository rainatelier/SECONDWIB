import { useState } from 'react'
import './Faq.css'

const QUESTIONS = [
  {
    q: 'Is this an emergency alert or dispatch system?',
    a: 'No. For emergencies call 911. SECOND WAVE supports the recovery phase after the emergency has passed.',
  },
  {
    q: 'Who can report a need?',
    a: 'Affected community members or authorized representatives, after creating an account.',
  },
  {
    q: 'How are donations tracked?',
    a: 'Accepted items are added to the inventory, released items are deducted, and every movement is logged. Money donations are confirmed by an admin once received.',
  },
  {
    q: 'Do I need an account?',
    a: 'Yes. New accounts must verify their email, and organization accounts are also reviewed by an administrator.',
  },
  {
    q: 'Which areas are covered?',
    a: 'All 105 barangays of Batangas City.',
  },
]

function Faq() {
  // Ang listahan ng mga bukas na tanong. [1, 2] = ikalawa at ikatlo ang bukas sa simula.
  const [openItems, setOpenItems] = useState([1, 2])

  const toggle = (index) => {
    if (openItems.includes(index)) {
      setOpenItems(openItems.filter((i) => i !== index)) // isara
    } else {
      setOpenItems([...openItems, index]) // buksan
    }
  }

  return (
    <section className="faq" id="faq">
      <div className="faq-inner">
        <h2>Frequently asked questions</h2>

        {QUESTIONS.map((item, index) => {
          const isOpen = openItems.includes(index)

          return (
            <div
              className={isOpen ? 'faq-item open' : 'faq-item'}
              key={item.q}
            >
              <button aria-expanded={isOpen} onClick={() => toggle(index)}>
                <svg className="faq-chevron" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m9 18 6-6-6-6" />
                </svg>
                {item.q}
              </button>
              <p>{item.a}</p>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default Faq