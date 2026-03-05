import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, MessageCircle, Sparkles, X, Loader2 } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useUser } from '../context/UserContext'
import { getTopics, createTopic } from '../utils/api'
import members from '../data/members.json'
import TopicDetail from './TopicDetail'

function relativeTime(dateStr) {
  const now = Date.now()
  const then = new Date(dateStr).getTime()
  const diff = Math.max(0, now - then)
  const seconds = Math.floor(diff / 1000)
  if (seconds < 60) return '刚刚'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}分钟前`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}小时前`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}天前`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months}个月前`
  return `${Math.floor(months / 12)}年前`
}

function getMember(authorId) {
  return members.find((m) => m.id === String(authorId)) || null
}

function SkeletonCard({ theme }) {
  const bg = theme === 'dark' ? 'bg-white/5' : 'bg-black/[0.03]'
  const shimmer = theme === 'dark' ? 'bg-white/10' : 'bg-black/[0.06]'
  return (
    <div className={`${bg} rounded-2xl p-5 animate-pulse`}>
      <div className="flex items-center gap-3 mb-4">
        <div className={`w-10 h-10 rounded-full ${shimmer}`} />
        <div className="flex-1">
          <div className={`h-4 w-20 rounded ${shimmer} mb-1.5`} />
          <div className={`h-3 w-14 rounded ${shimmer}`} />
        </div>
      </div>
      <div className={`h-5 w-3/4 rounded ${shimmer} mb-3`} />
      <div className={`h-4 w-full rounded ${shimmer} mb-2`} />
      <div className={`h-4 w-2/3 rounded ${shimmer}`} />
    </div>
  )
}

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.06, type: 'spring', stiffness: 260, damping: 20 },
  }),
}

export default function TopicCircle() {
  const { theme } = useTheme()
  const { currentUser } = useUser()

  const [topics, setTopics] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)

  const [showCreate, setShowCreate] = useState(false)
  const [createTitle, setCreateTitle] = useState('')
  const [createContent, setCreateContent] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [selectedTopicId, setSelectedTopicId] = useState(null)

  const cardBg = theme === 'dark'
    ? 'bg-[var(--color-surface-card-dark)]/80'
    : 'bg-[var(--color-surface-card-light)]/80'

  const mutedText = theme === 'dark'
    ? 'text-[var(--color-text-muted-dark)]'
    : 'text-[var(--color-text-muted-light)]'

  const inputBg = theme === 'dark'
    ? 'bg-white/5 border-white/10 focus:border-[var(--color-primary)] text-[var(--color-text-dark)]'
    : 'bg-black/[0.02] border-black/10 focus:border-[var(--color-primary)] text-[var(--color-text-light)]'

  const fetchTopics = useCallback(async (pageNum = 1, append = false) => {
    try {
      const data = await getTopics(pageNum)
      const list = data.topics || data.items || data
      if (Array.isArray(list)) {
        setTopics((prev) => (append ? [...prev, ...list] : list))
        setHasMore(list.length >= 10)
      }
    } catch {
      // silently handle — empty state will show
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [])

  useEffect(() => {
    fetchTopics(1)
  }, [fetchTopics])

  const handleLoadMore = async () => {
    const next = page + 1
    setPage(next)
    setLoadingMore(true)
    await fetchTopics(next, true)
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!createTitle.trim() || !createContent.trim()) return
    setSubmitting(true)
    try {
      await createTopic({
        title: createTitle.trim(),
        content: createContent.trim(),
        author_id: currentUser.id,
      })
      setCreateTitle('')
      setCreateContent('')
      setShowCreate(false)
      setPage(1)
      setLoading(true)
      fetchTopics(1)
    } catch {
      alert('发布失败，请重试')
    } finally {
      setSubmitting(false)
    }
  }

  const handleOpenCreate = () => {
    if (!currentUser) {
      alert('请先选择身份')
      return
    }
    setShowCreate(true)
  }

  const handleTopicDeleted = (topicId) => {
    setTopics((prev) => prev.filter((t) => t.id !== topicId))
    setSelectedTopicId(null)
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 relative">
      <motion.div
        className="text-center mb-8"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h2 className="text-2xl font-display font-bold gradient-text inline-block mb-1">
          话题圈
        </h2>
        <p className={`text-sm ${mutedText}`}>畅所欲言，分享你的想法</p>
      </motion.div>

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <SkeletonCard key={i} theme={theme} />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && topics.length === 0 && (
        <motion.div
          className="text-center py-20"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <Sparkles size={48} className={`mx-auto mb-4 ${mutedText}`} />
          <p className={`text-lg mb-6 ${mutedText}`}>
            还没有话题，来发第一个吧 ✨
          </p>
          <motion.button
            className="px-6 py-3 rounded-full bg-[var(--color-primary)] text-white font-medium cursor-pointer"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleOpenCreate}
          >
            发布话题
          </motion.button>
        </motion.div>
      )}

      {/* Topic cards */}
      {!loading && topics.length > 0 && (
        <div className="space-y-4">
          <AnimatePresence mode="popLayout">
            {topics.map((topic, i) => {
              const member = getMember(topic.author_id)
              const accentColor = member?.color || '#6366f1'
              return (
                <motion.div
                  key={topic.id}
                  className={`${cardBg} glass-card rounded-2xl p-5 cursor-pointer border border-transparent transition-colors`}
                  style={{ borderColor: `${accentColor}15` }}
                  variants={cardVariants}
                  custom={i}
                  initial="hidden"
                  animate="visible"
                  exit={{ opacity: 0, y: -10 }}
                  whileHover={{
                    scale: 1.01,
                    boxShadow: `0 8px 30px ${accentColor}18`,
                    borderColor: `${accentColor}30`,
                  }}
                  whileTap={{ scale: 0.995 }}
                  onClick={() => setSelectedTopicId(topic.id)}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div
                      className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 border-2"
                      style={{ borderColor: `${accentColor}40` }}
                    >
                      <img
                        src={member?.avatar || '/avatars/default.png'}
                        alt={member?.name || '未知用户'}
                        className="w-full h-full object-cover bg-white"
                        onError={(e) => {
                          e.target.src = `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect fill="${encodeURIComponent(accentColor)}" width="40" height="40" rx="20"/><text x="20" y="26" text-anchor="middle" fill="white" font-size="16">${encodeURIComponent((member?.name || '?')[0])}</text></svg>`
                        }}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-sm font-semibold block truncate">
                        {member?.name || '未知用户'}
                        {member?.alias && (
                          <span className={`font-normal ${mutedText} ml-1`}>
                            ({member.alias})
                          </span>
                        )}
                      </span>
                      <span className={`text-xs ${mutedText}`}>
                        {relativeTime(topic.created_at)}
                      </span>
                    </div>
                  </div>

                  <h3 className="font-bold text-base mb-2 line-clamp-1">{topic.title}</h3>
                  <p className={`text-sm ${mutedText} line-clamp-2 leading-relaxed`}>
                    {topic.content}
                  </p>

                  <div className="flex items-center gap-1.5 mt-3">
                    <MessageCircle size={14} className={mutedText} />
                    <span className={`text-xs ${mutedText}`}>
                      {topic.comment_count || 0}
                    </span>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>

          {hasMore && (
            <div className="text-center pt-4">
              <motion.button
                className={`px-5 py-2.5 rounded-full text-sm font-medium cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-white/10 hover:bg-white/15'
                    : 'bg-black/5 hover:bg-black/10'
                } transition-colors`}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleLoadMore}
                disabled={loadingMore}
              >
                {loadingMore ? (
                  <span className="flex items-center gap-2">
                    <Loader2 size={14} className="animate-spin" /> 加载中…
                  </span>
                ) : (
                  '加载更多'
                )}
              </motion.button>
            </div>
          )}
        </div>
      )}

      {/* Floating create button */}
      <motion.button
        className="fixed bottom-8 right-8 w-14 h-14 rounded-full bg-[var(--color-primary)] text-white shadow-lg shadow-[var(--color-primary)]/30 flex items-center justify-center cursor-pointer z-40"
        whileHover={{ scale: 1.1, boxShadow: '0 12px 40px rgba(99,102,241,0.4)' }}
        whileTap={{ scale: 0.9 }}
        onClick={handleOpenCreate}
        title="发布话题"
      >
        <Plus size={24} />
      </motion.button>

      {/* Create topic modal */}
      <AnimatePresence>
        {showCreate && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowCreate(false)}
          >
            <div className="absolute inset-0 bg-black/50 glass-card" />
            <motion.div
              className={`relative w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden ${
                theme === 'dark'
                  ? 'bg-[var(--color-surface-card-dark)]'
                  : 'bg-[var(--color-surface-card-light)]'
              }`}
              initial={{ opacity: 0, scale: 0.8, y: 40 }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
                transition: { type: 'spring', stiffness: 300, damping: 24 },
              }}
              exit={{ opacity: 0, scale: 0.85, y: 30, transition: { duration: 0.2 } }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-5 border-b border-black/5 dark:border-white/5">
                <h3 className="text-lg font-display font-bold gradient-text">发布新话题</h3>
                <button
                  onClick={() => setShowCreate(false)}
                  className={`p-2 rounded-full cursor-pointer transition-colors ${
                    theme === 'dark' ? 'hover:bg-white/10' : 'hover:bg-black/5'
                  }`}
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleCreate} className="p-5 space-y-4">
                <div>
                  <input
                    type="text"
                    placeholder="话题标题"
                    value={createTitle}
                    onChange={(e) => setCreateTitle(e.target.value)}
                    maxLength={100}
                    className={`w-full px-4 py-3 rounded-xl border outline-none transition-colors text-sm ${inputBg}`}
                  />
                </div>
                <div>
                  <textarea
                    placeholder="说点什么吧…"
                    value={createContent}
                    onChange={(e) => setCreateContent(e.target.value)}
                    rows={5}
                    maxLength={2000}
                    className={`w-full px-4 py-3 rounded-xl border outline-none transition-colors text-sm resize-none ${inputBg}`}
                  />
                </div>
                <div className="flex justify-end">
                  <motion.button
                    type="submit"
                    disabled={submitting || !createTitle.trim() || !createContent.trim()}
                    className="px-6 py-2.5 rounded-full bg-[var(--color-primary)] text-white text-sm font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    whileHover={{ scale: submitting ? 1 : 1.03 }}
                    whileTap={{ scale: submitting ? 1 : 0.97 }}
                  >
                    {submitting ? (
                      <span className="flex items-center gap-2">
                        <Loader2 size={14} className="animate-spin" /> 发布中…
                      </span>
                    ) : (
                      '发布'
                    )}
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Topic detail modal */}
      <TopicDetail
        topicId={selectedTopicId}
        onClose={() => setSelectedTopicId(null)}
        onDeleted={handleTopicDeleted}
      />
    </div>
  )
}
