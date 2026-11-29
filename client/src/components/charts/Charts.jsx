import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

const SHORT = {
  'Food & water': 'Food',
  'Hygiene supplies': 'Hygiene',
  'Cleaning materials': 'Cleaning',
  'Medical assistance': 'Medical',
  'Temporary shelter': 'Shelter',
  Clothing: 'Clothing',
}

const STATUS_COLORS = {
  Pending: '#d92b2b',
  'In Progress': '#e5a12b',
  Resolved: '#2fa36b',
}

const AXIS_TICK = { fontSize: 11, fill: '#7a5c5e' }

const ALLOCATION_COLORS = ['#d92b2b', '#3a0a0e', '#f2a5a1', '#e5a12b', '#2fa36b', '#3b82c4']

const fullPeso = (value) => `₱${Number(value).toLocaleString('en-PH')}`

function shortPeso(value) {
  const amount = Number(value)
  if (amount >= 1000000) return `₱${Number((amount / 1000000).toFixed(1))}M`
  if (amount >= 1000) return `₱${Number((amount / 1000).toFixed(1))}K`
  return `₱${amount}`
}

export function CategoryBars({ data }) {
  const rows = data.map((item) => ({ ...item, short: SHORT[item.category] }))

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={rows} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ebdcdb" />
        <XAxis dataKey="short" tick={AXIS_TICK} tickLine={false} axisLine={false} />
        <YAxis allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} />
        <Tooltip cursor={{ fill: 'rgba(235, 220, 219, 0.4)' }} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        <Bar name="Reported" dataKey="reported" fill="#3a0a0e" radius={[6, 6, 0, 0]} />
        <Bar name="Resolved" dataKey="resolved" fill="#2fa36b" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function StatusDonut({ data, total }) {
  return (
    <div className="donut">
      <div className="donut-chart">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={58}
              outerRadius={86}
              paddingAngle={2}
              stroke="none"
            >
              {data.map((item) => (
                <Cell key={item.name} fill={STATUS_COLORS[item.name]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <b>{total}</b>
          <small>cases</small>
        </div>
      </div>

      <ul className="legend">
        {data.map((item) => (
          <li key={item.name}>
            <i style={{ background: STATUS_COLORS[item.name] }} />
            <span>{item.name}</span>
            <b>{item.value}</b>
            <em>{total ? Math.round((item.value / total) * 100) : 0}%</em>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function TrendLine({ data }) {
  const [hidden, setHidden] = useState({})
  const [pickedTitle, setPickedTitle] = useState(null)

  const toggleSeries = (entry) =>
    setHidden((current) => ({ ...current, [entry.dataKey]: !current[entry.dataKey] }))

  const pickPoint = (state) => {
    const index = Number(state?.activeTooltipIndex ?? state?.activeIndex)
    if (Number.isInteger(index) && data[index]) setPickedTitle(data[index].title)
  }

  const picked = data.find((item) => item.title === pickedTitle)

  return (
    <>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart
          data={data}
          margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
          style={{ cursor: 'pointer' }}
          onClick={pickPoint}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ebdcdb" />
          <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} />
          <Tooltip
            labelFormatter={(label, items) => items?.[0]?.payload?.title ?? label}
          />
          <Legend
            iconType="circle"
            wrapperStyle={{ fontSize: 12, cursor: 'pointer' }}
            onClick={toggleSeries}
            formatter={(value, entry) => (
              <span style={{ opacity: hidden[entry.dataKey] ? 0.4 : 1 }}>{value}</span>
            )}
          />
          <Line
            name="Reported"
            dataKey="reported"
            type="monotone"
            stroke="#3a0a0e"
            strokeWidth={2.5}
            dot={{ r: 3 }}
            activeDot={{ r: 6 }}
            hide={Boolean(hidden.reported)}
          />
          <Line
            name="Resolved"
            dataKey="resolved"
            type="monotone"
            stroke="#2fa36b"
            strokeWidth={2.5}
            dot={{ r: 3 }}
            activeDot={{ r: 6 }}
            hide={Boolean(hidden.resolved)}
          />
        </LineChart>
      </ResponsiveContainer>

      {picked ? (
        <div className="trend-pick">
          <b>{picked.title}</b>
          <span>
            <i style={{ background: '#3a0a0e' }} />
            Reported {picked.reported}
          </span>
          <span>
            <i style={{ background: '#2fa36b' }} />
            Resolved {picked.resolved}
          </span>
          <button type="button" aria-label="Clear selection" onClick={() => setPickedTitle(null)}>
            ×
          </button>
        </div>
      ) : (
        <div className="trend-hint">
          Click a point to pin its details. Click a legend item to show or hide a line.
        </div>
      )}
    </>
  )
}

export function DonationBars({ data }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ebdcdb" />
        <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} />
        <YAxis
          tickFormatter={shortPeso}
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          width={48}
        />
        <Tooltip
          cursor={{ fill: 'rgba(235, 220, 219, 0.4)' }}
          formatter={(value) => fullPeso(value)}
          labelFormatter={(label, items) => items?.[0]?.payload?.title ?? label}
        />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        <Bar name="Received" dataKey="received" fill="#d92b2b" radius={[6, 6, 0, 0]} />
        <Bar name="Distributed" dataKey="distributed" fill="#3a0a0e" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function AllocationDonut({ data }) {
  const total = data.reduce((sum, item) => sum + item.amount, 0)

  return (
    <div className="donut">
      <div className="donut-chart">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={data}
              dataKey="amount"
              nameKey="barangay"
              innerRadius={58}
              outerRadius={86}
              paddingAngle={2}
              stroke="none"
            >
              {data.map((item, index) => (
                <Cell
                  key={item.barangay}
                  fill={ALLOCATION_COLORS[index % ALLOCATION_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip formatter={(value) => fullPeso(value)} />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <b>{shortPeso(total)}</b>
          <small>distributed</small>
        </div>
      </div>

      <ul className="legend alloc">
        {data.map((item, index) => (
          <li key={item.barangay}>
            <i style={{ background: ALLOCATION_COLORS[index % ALLOCATION_COLORS.length] }} />
            <span>{item.barangay}</span>
            <b>{fullPeso(item.amount)}</b>
            <em>{total ? Math.round((item.amount / total) * 100) : 0}%</em>
          </li>
        ))}
      </ul>
    </div>
  )
}