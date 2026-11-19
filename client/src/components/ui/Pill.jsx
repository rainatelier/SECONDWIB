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
}

function Pill({ value }) {
  return <span className={`pill ${CLASS_BY_VALUE[value] ?? ''}`}>{value}</span>
}

export default Pill