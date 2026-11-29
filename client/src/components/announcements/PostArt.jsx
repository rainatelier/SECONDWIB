// Little illustrations shown on a post when the admin did not upload a photo.
// Same drawings as the design.
const SIZE = { viewBox: '0 0 242 132', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' }

function Boxes() {
  return (
    <svg {...SIZE}>
      <rect width="242" height="132" fill="#F8D9CE" />
      <circle cx="198" cy="36" r="19" fill="#FBEAD1" />
      <rect y="92" width="242" height="40" fill="#E5A9A1" />
      <rect x="48" y="64" width="34" height="34" fill="#D9A25E" />
      <rect x="48" y="64" width="34" height="7" fill="#C98B45" />
      <rect x="62" y="64" width="6" height="34" fill="#EFCB8E" />
      <rect x="54" y="40" width="22" height="24" fill="#D9A25E" />
      <rect x="62" y="40" width="5" height="24" fill="#EFCB8E" />
      <rect x="88" y="72" width="34" height="26" fill="#D4A15F" />
      <rect x="88" y="72" width="34" height="6" fill="#C98B45" />
      <rect x="100" y="72" width="6" height="26" fill="#EFCB8E" />
      <rect x="132" y="76" width="22" height="22" fill="#D9A25E" />
      <rect x="158" y="66" width="30" height="32" fill="#D4A15F" />
      <rect x="170" y="66" width="6" height="32" fill="#EFCB8E" />
    </svg>
  )
}

function Water() {
  return (
    <svg {...SIZE}>
      <rect width="242" height="132" fill="#D5E6F6" />
      <path d="M0 98 Q30 84 60 98 T120 98 T180 98 T242 98 V132 H0Z" fill="#6FA2D6" />
      {[28, 72, 114, 158, 200].map((x, i) => (
        <g key={x}>
          <rect x={x - 3} y={14 + (i % 2) * 6} width="12" height="7" rx="2" fill="#2B5A9A" />
          <rect
            x={x - 12}
            y={22 + (i % 2) * 6}
            width="30"
            height={60 - (i % 2) * 6}
            rx="9"
            fill={i % 2 ? '#7FAEDD' : '#EAF3FC'}
            opacity=".95"
          />
          <rect
            x={x - 9}
            y={46 + (i % 2) * 6}
            width="24"
            height={34 - (i % 2) * 6}
            rx="7"
            fill="#7FAEDD"
          />
        </g>
      ))}
    </svg>
  )
}

function People() {
  return (
    <svg {...SIZE}>
      <rect width="242" height="132" fill="#F8D9D5" />
      <rect x="14" y="92" width="34" height="22" rx="3" fill="#D4A15F" />
      <rect x="54" y="60" width="38" height="56" rx="12" fill="#D92B2B" />
      <circle cx="73" cy="44" r="15" fill="#EDB58D" />
      <rect x="104" y="48" width="40" height="68" rx="12" fill="#3A0A0E" />
      <circle cx="124" cy="30" r="15" fill="#C98A62" />
      <rect x="158" y="62" width="38" height="54" rx="12" fill="#D92B2B" />
      <circle cx="177" cy="46" r="15" fill="#EDB58D" />
      <rect x="204" y="94" width="26" height="20" rx="3" fill="#D4A15F" />
    </svg>
  )
}

function Houses() {
  return (
    <svg {...SIZE}>
      <rect width="242" height="132" fill="#DCE6F2" />
      <rect y="92" width="242" height="40" fill="#8FB1D6" />
      <path d="M0 100 Q30 90 60 100 T120 100 T180 100 T242 100" fill="none" stroke="#B9D0E8" strokeWidth="3" />
      <rect x="26" y="64" width="52" height="34" fill="#F5E1D6" />
      <path d="M18 66 L52 40 L86 66Z" fill="#B3122B" />
      <rect x="46" y="80" width="12" height="18" fill="#C98F8A" />
      <rect x="92" y="52" width="60" height="46" fill="#F5E1D6" />
      <path d="M84 54 L122 24 L160 54Z" fill="#A8202A" />
      <rect x="116" y="76" width="14" height="22" fill="#C98F8A" />
      <rect x="170" y="68" width="52" height="30" fill="#F5E1D6" />
      <path d="M164 70 L196 48 L228 70Z" fill="#D92B2B" />
    </svg>
  )
}

function PostArt({ post }) {
  if (/Libjo|shelter/i.test(post.title)) return <Houses />
  if (post.category === 'Update') return <Water />
  if (post.category === 'Volunteers') return <People />
  return <Boxes />
}

export default PostArt