import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, UserCircle } from 'lucide-react'
import { useUser } from '../context/UserContext'
import { useTheme } from '../context/ThemeContext'

export default function MemberSelector({ compact = false }) {
  const { currentUser, selectUser, members } = useUser()
  const { theme } = useTheme()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const bg = theme === 'dark' ? 'bg-white/10' : 'bg-black/5'
  const dropBg = theme === 'dark' ? 'bg-[#1e1e2e]' : 'bg-white'
  const hoverBg = theme === 'dark' ? 'hover:bg-white/10' : 'hover:bg-black/5'
  const borderColor = theme === 'dark' ? 'border-white/10' : 'border-black/10'

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-2 px-3 py-2 rounded-full ${bg} ${hoverBg} transition-colors cursor-pointer text-sm`}
      >
        {currentUser ? (
          <>
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="w-6 h-6 rounded-full object-cover"
            />
            {!compact && (
              <span className="max-w-[80px] truncate">
                {currentUser.name}
              </span>
            )}
          </>
        ) : (
          <>
            <UserCircle size={20} className="opacity-60" />
            {!compact && <span className="opacity-60">选择身份</span>}
          </>
        )}
        <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className={`absolute right-0 top-full mt-2 w-56 rounded-xl ${dropBg} border ${borderColor} shadow-xl overflow-hidden z-50`}
          >
            <div className="p-2 max-h-72 overflow-y-auto">
              {members.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    selectUser(m.id)
                    setOpen(false)
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg ${hoverBg} transition-colors cursor-pointer ${
                    currentUser?.id === m.id ? 'ring-2 ring-[var(--color-primary)]/50' : ''
                  }`}
                >
                  <img
                    src={m.avatar}
                    alt={m.name}
                    className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                  />
                  <div className="text-left min-w-0">
                    <div className="text-sm font-medium truncate">
                      {m.name}
                      {m.alias && (
                        <span className="opacity-50 ml-1">({m.alias})</span>
                      )}
                    </div>
                    {m.position && (
                      <div className="text-xs opacity-50 truncate">{m.position}</div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
