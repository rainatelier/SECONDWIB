import './Pill.css'

const CLASS_BY_VALUE = {
  Reported: 'rep',
  Verified: 'ver',
  'In Progress': 'ip',
  Resolved: 'res',
  High: 'high',
  Medium: 'med',
  Low: 'low',
  Active: 'res',
  Pending: 'ip',
  Suspended: 'high',
  Accepted: 'res',
  Received: 'res',
  Rejected: 'high',
  Available: 'res',
  'Out of stock': 'high',
}

function Pill({ value }) {
  const extra = value === 'Low' ? 'low' : (CLASS_BY_VALUE[value] ?? '')
  return <span className={`pill ${extra}`}>{value}</span>
}

export default Pill