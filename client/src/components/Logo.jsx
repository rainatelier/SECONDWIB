function Logo({ className }) {
  return (
    <svg className={className} viewBox="12 35 336 295" aria-hidden="true">
      <rect
        x="13"
        y="36"
        width="334"
        height="293"
        rx="78"
        fill="#FFFFFF"
        stroke="#E8E8E8"
        strokeWidth="2"
      />
      <path
        d="M42 230C75 230 82 178 112 178C142 178 150 230 170 232"
        fill="none"
        stroke="#F2A5A1"
        strokeWidth="23"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M168 232C205 232 222 150 238 105C254 150 272 232 308 230"
        fill="none"
        stroke="#D92B2B"
        strokeWidth="23"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="237" cy="197" r="13" fill="#3A0A0E" />
    </svg>
  )
}

export default Logo