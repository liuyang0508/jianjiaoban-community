import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { Users, MapPin, Star, Calendar } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

const COLORS = ['#6366f1', '#f472b6', '#06b6d4', '#10b981', '#f59e0b', '#a855f7', '#ef4444', '#14b8a6']

export default function TeamStats({ members }) {
  const { theme } = useTheme()

  const stats = useMemo(() => {
    const zodiacCount = {}
    const genderCount = { '男': 0, '女': 0 }
    const citySet = new Set()

    members.forEach((m) => {
      if (m.zodiac) zodiacCount[m.zodiac] = (zodiacCount[m.zodiac] || 0) + 1
      if (m.gender) genderCount[m.gender] = (genderCount[m.gender] || 0) + 1
      if (m.location) {
        const city = m.location.split('-').slice(0, 2).join('-')
        if (city) citySet.add(city)
      }
    })

    const zodiacSigns = Object.entries(zodiacCount).sort((a, b) => b[1] - a[1])

    return {
      total: members.length,
      male: genderCount['男'],
      female: genderCount['女'],
      cities: citySet.size,
      zodiacSigns,
    }
  }, [members])

  const cardBg = theme === 'dark'
    ? 'bg-[var(--color-surface-card-dark)]'
    : 'bg-[var(--color-surface-card-light)]'

  const statCards = [
    { icon: Users, label: '团队成员', value: stats.total, color: '#6366f1' },
    { icon: Users, label: '男生', value: stats.male, color: '#0ea5e9' },
    { icon: Users, label: '女生', value: stats.female, color: '#ec4899' },
    { icon: MapPin, label: '城市分布', value: stats.cities, color: '#10b981' },
  ]

  return (
    <section className="py-12 px-4">
      <div className="max-w-5xl mx-auto">
        <h2 className="text-2xl font-display font-bold text-center mb-8 gradient-text">
          团队概览
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {statCards.map((card) => (
            <motion.div
              key={card.label}
              className={`${cardBg} rounded-2xl p-5 text-center shadow-md`}
              whileHover={{ y: -4, boxShadow: `0 12px 40px ${card.color}22` }}
            >
              <card.icon size={28} className="mx-auto mb-2" style={{ color: card.color }} />
              <div className="text-3xl font-display font-bold" style={{ color: card.color }}>
                {card.value}
              </div>
              <div className="text-xs opacity-50 mt-1">{card.label}</div>
            </motion.div>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <div className={`${cardBg} rounded-2xl p-6 shadow-md`}>
            <h3 className="text-sm font-semibold uppercase tracking-wider mb-4 opacity-60">
              星座分布
            </h3>
            <div className="space-y-3">
              {stats.zodiacSigns.map(([sign, count], i) => (
                <div key={sign} className="flex items-center gap-3">
                  <span className="text-sm w-20 truncate opacity-80">{sign}</span>
                  <div className={`flex-1 h-6 rounded-full overflow-hidden ${theme === 'dark' ? 'bg-white/10' : 'bg-black/5'}`}>
                    <div
                      className="h-full rounded-full transition-all duration-1000"
                      style={{
                        backgroundColor: COLORS[i % COLORS.length],
                        width: `${Math.max((count / stats.total) * 100, 12)}%`,
                      }}
                    />
                  </div>
                  <span className="text-sm font-bold w-6 text-right">{count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className={`${cardBg} rounded-2xl p-6 shadow-md`}>
            <h3 className="text-sm font-semibold uppercase tracking-wider mb-4 opacity-60">
              成员列表
            </h3>
            <div className="space-y-3">
              {members.map((m) => (
                <div key={m.id} className="flex items-center gap-3">
                  <img
                    src={m.avatar}
                    alt={m.name}
                    className="w-8 h-8 rounded-full object-cover bg-white flex-shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="text-sm font-medium truncate block">
                      {m.name}
                      {m.alias && <span className="opacity-50 ml-1 font-normal">({m.alias})</span>}
                    </span>
                  </div>
                  {m.zodiac && (
                    <span className="text-xs opacity-40 flex-shrink-0">{m.zodiac}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
