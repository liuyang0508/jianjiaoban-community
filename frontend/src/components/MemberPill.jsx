import { motion } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

const PILL_GRADIENTS = [
  'linear-gradient(135deg, #6366f1, #8b5cf6)',
  'linear-gradient(135deg, #f472b6, #ec4899)',
  'linear-gradient(135deg, #06b6d4, #0ea5e9)',
  'linear-gradient(135deg, #10b981, #059669)',
  'linear-gradient(135deg, #f59e0b, #f97316)',
  'linear-gradient(135deg, #a855f7, #7c3aed)',
  'linear-gradient(135deg, #ef4444, #dc2626)',
  'linear-gradient(135deg, #14b8a6, #06b6d4)',
]

export default function MemberPill({ member, onClick, index = 0 }) {
  const { theme } = useTheme()
  const gradient = PILL_GRADIENTS[index % PILL_GRADIENTS.length]

  return (
    <motion.button
      className="relative mx-3 my-2 cursor-pointer select-none"
      whileHover={{ scale: 1.12, y: -4 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 400, damping: 17 }}
      onClick={() => onClick(member)}
    >
      <div
        className="px-6 py-3 rounded-full font-display font-semibold text-white text-lg tracking-wide shadow-lg"
        style={{
          background: member.color
            ? `linear-gradient(135deg, ${member.color}, ${member.color}dd)`
            : gradient,
          boxShadow: `0 4px 20px ${member.color || '#6366f1'}44`,
        }}
      >
        <span className="relative z-10 whitespace-nowrap">
          {member.name}{member.alias ? `(${member.alias})` : ''}
        </span>
      </div>

      <motion.div
        className="absolute inset-0 rounded-full opacity-0"
        style={{
          background: member.color
            ? `linear-gradient(135deg, ${member.color}, ${member.color}dd)`
            : gradient,
          filter: 'blur(12px)',
        }}
        whileHover={{ opacity: 0.5 }}
        transition={{ duration: 0.3 }}
      />
    </motion.button>
  )
}
