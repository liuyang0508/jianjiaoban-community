import Marquee from 'react-fast-marquee'
import MemberPill from './MemberPill'
import { useTheme } from '../context/ThemeContext'

const RIBBON_CONFIG = [
  { speed: 40, direction: 'left' },
  { speed: 55, direction: 'right' },
  { speed: 35, direction: 'left' },
  { speed: 48, direction: 'right' },
]

function shuffleArray(arr, seed) {
  const shuffled = [...arr]
  let s = seed
  for (let i = shuffled.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280
    const j = Math.floor((s / 233280) * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

export default function MarqueeRibbon({ members, onMemberClick, searchQuery, activeFilters }) {
  const { theme } = useTheme()
  const hasFilter = searchQuery || (activeFilters && activeFilters.length > 0)

  const isHighlighted = (member) => {
    if (!hasFilter) return true
    const q = (searchQuery || '').toLowerCase()
    const matchesSearch = !q ||
      member.name.toLowerCase().includes(q) ||
      (member.alias || '').toLowerCase().includes(q) ||
      (member.nameEn || '').toLowerCase().includes(q) ||
      (member.position || '').toLowerCase().includes(q)
    const matchesFilter = !activeFilters || activeFilters.length === 0 ||
      activeFilters.some(f =>
        (member.zodiac || '').includes(f) ||
        (member.location || '').includes(f)
      )
    return matchesSearch && matchesFilter
  }

  return (
    <section className="py-8 space-y-4">
      {RIBBON_CONFIG.map((config, rowIndex) => {
        const rowMembers = shuffleArray(members, rowIndex * 42 + 7)

        return (
          <Marquee
            key={rowIndex}
            speed={hasFilter ? 0 : config.speed}
            direction={config.direction}
            pauseOnHover
            gradient={false}
            className="py-1"
          >
            {rowMembers.map((member, i) => (
              <div
                key={member.id}
                style={{
                  opacity: isHighlighted(member) ? 1 : 0.2,
                  transition: 'opacity 0.3s ease',
                  pointerEvents: isHighlighted(member) ? 'auto' : 'none',
                }}
              >
                <MemberPill
                  member={member}
                  onClick={onMemberClick}
                  index={rowIndex * members.length + i}
                />
              </div>
            ))}
          </Marquee>
        )
      })}
    </section>
  )
}
