import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Sun, Moon, X, Filter, Users, MessageCircle, Image } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import MemberSelector from './MemberSelector'

const TABS = [
  { id: 'members', label: '成员展示', icon: Users },
  { id: 'topics', label: '话题圈', icon: MessageCircle },
  { id: 'albums', label: '社区相册', icon: Image },
]

export default function Header({
  members,
  searchQuery,
  onSearchChange,
  activeFilters,
  onFilterToggle,
  activeTab,
  onTabChange,
}) {
  const { theme, toggleTheme } = useTheme()
  const [showFilters, setShowFilters] = useState(false)

  const allTags = useMemo(() => {
    const positions = [...new Set(members.map((m) => m.position).filter(Boolean))]
    const zodiacSigns = [...new Set(members.map((m) => m.zodiac).filter(Boolean))]
    const locations = [
      ...new Set(
        members
          .map((m) => {
            const loc = m.location || ''
            const city = loc.split('-').slice(0, 2).join('-')
            return city
          })
          .filter(Boolean)
      ),
    ]
    return { positions, zodiacSigns, locations }
  }, [members])

  const cardBg =
    theme === 'dark'
      ? 'bg-[var(--color-surface-card-dark)]'
      : 'bg-[var(--color-surface-card-light)]'

  const inputBg =
    theme === 'dark'
      ? 'bg-[var(--color-surface-dark)] border-white/10'
      : 'bg-white border-black/10'

  return (
    <header
      className={`sticky top-0 z-40 ${cardBg} glass-card border-b ${
        theme === 'dark' ? 'border-white/10' : 'border-black/5'
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          <motion.h1
            className="text-xl font-display font-bold gradient-text whitespace-nowrap"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            尖角班二组
          </motion.h1>

          <nav className="flex items-center gap-1">
            {TABS.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => onTabChange(tab.id)}
                  className={`relative flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[var(--color-primary)]'
                      : 'opacity-60 hover:opacity-100'
                  }`}
                >
                  <Icon size={16} />
                  <span className="hidden sm:inline">{tab.label}</span>
                  {isActive && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute inset-0 rounded-lg bg-[var(--color-primary)]/10"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    />
                  )}
                </button>
              )
            })}
          </nav>

          <div className="flex items-center gap-2">
            {activeTab === 'members' && (
              <>
                <div className="hidden md:block relative">
                  <Search
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40"
                  />
                  <input
                    type="text"
                    placeholder="搜索成员..."
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    className={`w-48 pl-9 pr-8 py-2 rounded-full border text-sm outline-none transition-all focus:ring-2 focus:ring-[var(--color-primary)]/30 ${inputBg}`}
                  />
                  {searchQuery && (
                    <button
                      onClick={() => onSearchChange('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 opacity-40 hover:opacity-80 cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <motion.button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`p-2 rounded-full transition-colors cursor-pointer relative ${
                    showFilters || activeFilters.length > 0
                      ? 'bg-[var(--color-primary)] text-white'
                      : theme === 'dark'
                        ? 'bg-white/10 hover:bg-white/20'
                        : 'bg-black/5 hover:bg-black/10'
                  }`}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <Filter size={16} />
                  {activeFilters.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-[var(--color-accent)] rounded-full text-[10px] text-white flex items-center justify-center font-bold">
                      {activeFilters.length}
                    </span>
                  )}
                </motion.button>
              </>
            )}

            <MemberSelector compact />

            <motion.button
              onClick={toggleTheme}
              className={`p-2 rounded-full cursor-pointer ${
                theme === 'dark'
                  ? 'bg-white/10 hover:bg-white/20'
                  : 'bg-black/5 hover:bg-black/10'
              } transition-colors`}
              whileHover={{ scale: 1.1, rotate: 15 }}
              whileTap={{ scale: 0.9 }}
            >
              <AnimatePresence mode="wait">
                {theme === 'dark' ? (
                  <motion.div
                    key="sun"
                    initial={{ rotate: -90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 90, opacity: 0 }}
                  >
                    <Sun size={16} />
                  </motion.div>
                ) : (
                  <motion.div
                    key="moon"
                    initial={{ rotate: 90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: -90, opacity: 0 }}
                  >
                    <Moon size={16} />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </div>

        <AnimatePresence>
          {showFilters && activeTab === 'members' && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden"
            >
              <div className="pt-3 space-y-3">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider mb-2 opacity-50">
                    星座
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {allTags.zodiacSigns.map((z) => (
                      <FilterTag
                        key={z}
                        label={z}
                        active={activeFilters.includes(z)}
                        onClick={() => onFilterToggle(z)}
                        theme={theme}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider mb-2 opacity-50">
                    城市
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {allTags.locations.map((loc) => (
                      <FilterTag
                        key={loc}
                        label={loc}
                        active={activeFilters.includes(loc)}
                        onClick={() => onFilterToggle(loc)}
                        theme={theme}
                      />
                    ))}
                  </div>
                </div>
                {activeFilters.length > 0 && (
                  <button
                    onClick={() => activeFilters.forEach((f) => onFilterToggle(f))}
                    className="text-xs text-[var(--color-primary)] hover:underline cursor-pointer"
                  >
                    清除所有筛选
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  )
}

function FilterTag({ label, active, onClick, theme }) {
  return (
    <motion.button
      onClick={onClick}
      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
        active
          ? 'bg-[var(--color-primary)] text-white'
          : theme === 'dark'
            ? 'bg-white/10 hover:bg-white/20'
            : 'bg-black/5 hover:bg-black/10'
      }`}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
    >
      {label}
    </motion.button>
  )
}
