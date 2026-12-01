import { useState } from 'react'
import OfferItems from './OfferItems'
import MoneyDonate from './MoneyDonate'
import './OfferTabs.css'

const TABS = [
  ['goods', 'Donate goods'],
  ['money', 'Donate money'],
]

function OfferTabs() {
  const [tab, setTab] = useState('goods')

  return (
    <>
      <h1 className="page-title">Offer Items</h1>

      <div className="tabs offer-switch" role="tablist">
        {TABS.map(([value, label]) => (
          <button
            key={value}
            role="tab"
            aria-selected={tab === value}
            className={tab === value ? 'on' : ''}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'goods' ? <OfferItems /> : <MoneyDonate />}
    </>
  )
}

export default OfferTabs