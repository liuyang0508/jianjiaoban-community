import { motion, AnimatePresence } from 'framer-motion'
import { X, MapPin, Calendar, Star, Briefcase, Hash, User, Users, MessageCircle } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import confetti from 'canvas-confetti'
import { useCallback } from 'react'

function openDingTalkChat(dingtalkId) {
  if (!dingtalkId) return
  window.open(`dingtalk://dingtalkclient/action/sendmsg?dingtalk_id=${dingtalkId}`, '_self')
}

const backdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
}

const modalVariants = {
  hidden: { opacity: 0, scale: 0.8, y: 40 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 300, damping: 24 },
  },
  exit: {
    opacity: 0,
    scale: 0.85,
    y: 30,
    transition: { duration: 0.2 },
  },
}

function InfoRow({ icon: Icon, label, value, color }) {
  if (!value) return null
  return (
    <div className="flex items-start gap-3 py-2">
      <Icon size={16} className="mt-0.5 flex-shrink-0 opacity-50" style={color ? { color } : {}} />
      <div className="min-w-0">
        <span className="text-xs opacity-40 block">{label}</span>
        <span className="text-sm break-all">{value}</span>
      </div>
    </div>
  )
}

export default function MemberModal({ member, onClose }) {
  const { theme } = useTheme()

  const handleAvatarClick = useCallback((e) => {
    if (!member) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = (rect.left + rect.width / 2) / window.innerWidth
    const y = (rect.top + rect.height / 2) / window.innerHeight
    confetti({
      particleCount: 80,
      spread: 60,
      origin: { x, y },
      colors: [member?.color, '#6366f1', '#f472b6', '#06b6d4', '#f59e0b'],
    })
  }, [member])

  const cardBg = theme === 'dark'
    ? 'bg-[var(--color-surface-card-dark)]'
    : 'bg-[var(--color-surface-card-light)]'

  const mutedText = theme === 'dark'
    ? 'text-[var(--color-text-muted-dark)]'
    : 'text-[var(--color-text-muted-light)]'

  return (
    <AnimatePresence>
      {member && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          variants={backdropVariants}
          initial="hidden"
          animate="visible"
          exit="hidden"
          onClick={onClose}
        >
          <div className="absolute inset-0 bg-black/50 glass-card" />

          <motion.div
            className={`relative ${cardBg} rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden max-h-[90vh] overflow-y-auto`}
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="h-28 relative"
              style={{
                background: `linear-gradient(135deg, ${member.color}, ${member.color}99, ${member.color}44)`,
              }}
            >
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/20 hover:bg-white/40 transition-colors cursor-pointer"
              >
                <X size={20} className="text-white" />
              </button>
            </div>

            <div className="px-6 pb-6 -mt-14">
              <div className="relative w-24 h-24 mx-auto">
                <motion.div
                  className="w-24 h-24 rounded-full border-4 overflow-hidden cursor-pointer relative group"
                  style={{ borderColor: member.color }}
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={(e) => {
                    handleAvatarClick(e)
                    if (member.dingtalkId) openDingTalkChat(member.dingtalkId)
                  }}
                  title={member.dingtalkId ? '点击头像发起钉钉聊天' : ''}
                >
                  <img
                    src={member.avatar}
                    alt={member.name}
                    className="w-full h-full object-cover bg-white"
                  />
                  {member.dingtalkId && (
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <MessageCircle size={28} className="text-white" />
                    </div>
                  )}
                </motion.div>
              </div>

              <div className="text-center mt-3">
                <h2 className="text-2xl font-display font-bold">
                  {member.name}
                  {member.alias && (
                    <span className="text-lg font-normal opacity-60 ml-1">
                      ({member.alias})
                    </span>
                  )}
                </h2>
                {member.nameEn && (
                  <p className={`text-sm font-display ${mutedText}`}>
                    {member.nameEn}
                  </p>
                )}
                <div className="flex items-center justify-center gap-2 mt-2">
                  {member.position && (
                    <span
                      className="inline-block px-4 py-1 rounded-full text-sm font-medium text-white"
                      style={{ backgroundColor: member.color }}
                    >
                      {member.position}
                    </span>
                  )}
                  {member.dingtalkId && (
                    <motion.button
                      onClick={() => openDingTalkChat(member.dingtalkId)}
                      className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full text-sm font-medium text-white cursor-pointer bg-[#0089FF] hover:bg-[#0070DD] transition-colors"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <MessageCircle size={14} />
                      发消息
                    </motion.button>
                  )}
                </div>
              </div>

              {member.bio && (
                <p className={`mt-3 text-sm leading-relaxed text-center ${mutedText}`}>
                  {member.bio}
                </p>
              )}

              <div className={`mt-4 rounded-2xl p-4 ${theme === 'dark' ? 'bg-white/5' : 'bg-black/[0.02]'}`}>
                <h3 className="text-xs font-semibold uppercase tracking-wider mb-2 opacity-40">
                  基础信息
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
                  <InfoRow icon={Hash} label="工号" value={member.employeeId} color={member.color} />
                  <InfoRow icon={User} label="性别" value={member.gender} color={member.color} />
                  <InfoRow icon={Calendar} label="庆生日" value={member.birthday ? `${member.birthday} (${member.zodiac})` : member.zodiac} color={member.color} />
                  <InfoRow icon={Star} label="入职时间" value={member.startDate} color={member.color} />
                  <InfoRow icon={MapPin} label="办公地点" value={member.location} color={member.color} />
                  <InfoRow icon={Briefcase} label="部门" value={member.department} color={member.color} />
                  <InfoRow icon={Users} label="师兄" value={member.mentor} color={member.color} />
                  <InfoRow icon={Users} label="HRG" value={member.hrg} color={member.color} />
                </div>
              </div>

              {member.skills && member.skills.length > 0 && (
                <div className="mt-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider mb-2 opacity-40">
                    标签
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {member.skills.map((skill) => (
                      <motion.span
                        key={skill}
                        className="px-3 py-1 rounded-full text-xs font-medium"
                        style={{
                          backgroundColor: `${member.color}18`,
                          color: member.color,
                          border: `1px solid ${member.color}33`,
                        }}
                        whileHover={{ scale: 1.1 }}
                      >
                        {skill}
                      </motion.span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
