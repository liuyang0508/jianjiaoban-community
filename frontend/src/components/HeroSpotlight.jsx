import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, RefreshCw } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

export default function HeroSpotlight({ members, onMemberClick }) {
  const { theme } = useTheme()
  const [currentIndex, setCurrentIndex] = useState(() =>
    Math.floor(Math.random() * members.length)
  )
  const [direction, setDirection] = useState(1)

  const member = members[currentIndex]

  const handleShuffle = useCallback(() => {
    setDirection(1)
    let next
    do {
      next = Math.floor(Math.random() * members.length)
    } while (next === currentIndex && members.length > 1)
    setCurrentIndex(next)
  }, [currentIndex, members.length])

  const cardBg = theme === 'dark'
    ? 'bg-[var(--color-surface-card-dark)]'
    : 'bg-[var(--color-surface-card-light)]'

  const variants = {
    enter: (d) => ({ x: d > 0 ? 200 : -200, opacity: 0, rotateY: d > 0 ? 15 : -15 }),
    center: { x: 0, opacity: 1, rotateY: 0 },
    exit: (d) => ({ x: d > 0 ? -200 : 200, opacity: 0, rotateY: d > 0 ? -15 : 15 }),
  }

  return (
    <section className="py-12 px-4">
      <div className="max-w-4xl mx-auto text-center">
        <motion.div
          className="flex items-center justify-center gap-2 mb-6"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Sparkles size={24} className="text-[var(--color-accent)]" />
          <h2 className="text-lg font-display font-semibold opacity-70">
            今日之星
          </h2>
          <Sparkles size={24} className="text-[var(--color-accent)]" />
        </motion.div>

        <div className="relative h-64 flex items-center justify-center" style={{ perspective: '1000px' }}>
          <AnimatePresence custom={direction} mode="wait">
            <motion.div
              key={member.id}
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ type: 'spring', stiffness: 200, damping: 25 }}
              className={`${cardBg} rounded-3xl shadow-xl p-8 flex items-center gap-8 max-w-md w-full cursor-pointer`}
              onClick={() => onMemberClick(member)}
              whileHover={{ scale: 1.02 }}
            >
              <div
                className="w-24 h-24 rounded-2xl overflow-hidden flex-shrink-0 shadow-lg"
                style={{
                  boxShadow: `0 8px 32px ${member.color}33`,
                }}
              >
                <img
                  src={member.avatar}
                  alt={member.name}
                  className="w-full h-full object-cover bg-white"
                />
              </div>

              <div className="text-left flex-1 min-w-0">
                <h3 className="text-xl font-display font-bold truncate">
                  {member.name}
                  {member.alias && <span className="text-base font-normal opacity-60">({member.alias})</span>}
                </h3>
                {member.nameEn && (
                  <p className="text-sm opacity-60 font-display">
                    {member.nameEn}
                  </p>
                )}
                {(member.zodiac || member.position) && (
                  <span
                    className="inline-block mt-1.5 px-3 py-0.5 rounded-full text-xs font-medium text-white"
                    style={{ backgroundColor: member.color }}
                  >
                    {member.zodiac || member.position}
                  </span>
                )}
                {member.bio && (
                  <p className="mt-2 text-xs opacity-50 line-clamp-2">
                    {member.bio}
                  </p>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <motion.button
          onClick={handleShuffle}
          className="mt-4 px-6 py-2.5 rounded-full bg-[var(--color-primary)] text-white text-sm font-medium shadow-lg cursor-pointer inline-flex items-center gap-2"
          whileHover={{ scale: 1.05, boxShadow: '0 8px 30px rgba(99,102,241,0.4)' }}
          whileTap={{ scale: 0.95 }}
        >
          <RefreshCw size={16} />
          换一位
        </motion.button>
      </div>
    </section>
  )
}
