import Icon from '../Icon'
import './StatCard.css'

function StatCard({ label, value, icon, tone }) {
  return (
    <div className={tone ? `stat-card ${tone}` : 'stat-card'}>
      <span className="stat-icon">
        <Icon name={icon} />
      </span>
      <div>
        <b>{value}</b>
        <small>{label}</small>
      </div>
    </div>
  )
}

export default StatCard