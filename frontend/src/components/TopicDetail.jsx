import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Trash2, Send, Loader2, MessageCircle } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useUser } from '../context/UserContext'
import { getTopic, deleteTopic, createComment, deleteComment } from '../utils/api'
import members from '../data/members.json'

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

function AvatarFallback({ name, color, size = 36 }) {
  return (
    <div
      className="rounded-full flex items-center justify-center text-white font-bold flex-shrink-0"
      style={{ width: size, height: size, backgroundColor: color || '#6366f1', fontSize: size * 0.4 }}
    >
      {(name || '?')[0]}
    </div>
  )
}

const backdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
}

const modalVariants = {
  hidden: { opacity: 0, scale: 0.85, y: 50 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 300, damping: 26 },
  },
  exit: {
    opacity: 0,
    scale: 0.9,
    y: 30,
    transition: { duration: 0.2 },
  },
}

const commentVariants = {
  hidden: { opacity: 0, x: -12 },
  visible: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } },
  exit: { opacity: 0, x: 12, transition: { duration: 0.15 } },
}

export default function TopicDetail({ topicId, onClose, onDeleted }) {
  const { theme } = useTheme()
  const { currentUser } = useUser()

  const [topic, setTopic] = useState(null)
  const [loading, setLoading] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [sendingComment, setSendingComment] = useState(false)
  const [deletingTopic, setDeletingTopic] = useState(false)
  const [deletingCommentId, setDeletingCommentId] = useState(null)
  const commentsEndRef = useRef(null)

  const cardBg = theme === 'dark'
    ? 'bg-[var(--color-surface-card-dark)]'
    : 'bg-[var(--color-surface-card-light)]'

  const mutedText = theme === 'dark'
    ? 'text-[var(--color-text-muted-dark)]'
    : 'text-[var(--color-text-muted-light)]'

  const subtleBg = theme === 'dark' ? 'bg-white/5' : 'bg-black/[0.02]'

  const inputBg = theme === 'dark'
    ? 'bg-white/5 border-white/10 focus:border-[var(--color-primary)] text-[var(--color-text-dark)]'
    : 'bg-black/[0.02] border-black/10 focus:border-[var(--color-primary)] text-[var(--color-text-light)]'

  const fetchDetail = useCallback(async () => {
    if (!topicId) return
    setLoading(true)
    try {
      const data = await getTopic(topicId)
      setTopic(data)
    } catch {
      setTopic(null)
    } finally {
      setLoading(false)
    }
  }, [topicId])

  useEffect(() => {
    if (topicId) {
      setTopic(null)
      fetchDetail()
    }
  }, [topicId, fetchDetail])

  const handleDeleteTopic = async () => {
    if (!topic || !currentUser) return
    if (!confirm('确定要删除这个话题吗？删除后不可恢复。')) return
    setDeletingTopic(true)
    try {
      await deleteTopic(topic.id, currentUser.id)
      onDeleted?.(topic.id)
    } catch {
      alert('删除失败，请重试')
    } finally {
      setDeletingTopic(false)
    }
  }

  const handleSendComment = async (e) => {
    e.preventDefault()
    if (!commentText.trim() || !currentUser) return
    setSendingComment(true)
    try {
      await createComment(topic.id, {
        content: commentText.trim(),
        author_id: currentUser.id,
      })
      setCommentText('')
      await fetchDetail()
      setTimeout(() => commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
    } catch {
      alert('评论失败，请重试')
    } finally {
      setSendingComment(false)
    }
  }

  const handleDeleteComment = async (commentId) => {
    if (!currentUser) return
    if (!confirm('确定要删除这条评论吗？')) return
    setDeletingCommentId(commentId)
    try {
      await deleteComment(commentId, currentUser.id)
      await fetchDetail()
    } catch {
      alert('删除评论失败')
    } finally {
      setDeletingCommentId(null)
    }
  }

  const isOpen = topicId != null

  const topicMember = topic ? getMember(topic.author_id) : null
  const accentColor = topicMember?.color || '#6366f1'
  const isTopicAuthor = currentUser && topic && String(currentUser.id) === String(topic.author_id)
  const commentsList = topic?.comments || []

  return (
    <AnimatePresence>
      {isOpen && (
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
            className={`relative ${cardBg} rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden`}
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header bar */}
            <div
              className="h-2 flex-shrink-0"
              style={{ background: `linear-gradient(90deg, ${accentColor}, ${accentColor}88)` }}
            />

            {/* Close button */}
            <button
              onClick={onClose}
              className={`absolute top-5 right-5 p-2 rounded-full cursor-pointer transition-colors z-10 ${
                theme === 'dark' ? 'hover:bg-white/10' : 'hover:bg-black/5'
              }`}
            >
              <X size={18} />
            </button>

            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 size={32} className="animate-spin" style={{ color: accentColor }} />
              </div>
            ) : topic ? (
              <div className="flex-1 overflow-y-auto">
                {/* Topic content */}
                <div className="p-6 pb-4">
                  <div className="flex items-center gap-3 mb-4">
                    <div
                      className="w-11 h-11 rounded-full overflow-hidden flex-shrink-0 border-2"
                      style={{ borderColor: `${accentColor}50` }}
                    >
                      {topicMember ? (
                        <img
                          src={topicMember.avatar}
                          alt={topicMember.name}
                          className="w-full h-full object-cover bg-white"
                          onError={(e) => {
                            e.target.style.display = 'none'
                            e.target.parentNode.innerHTML = `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:${accentColor};color:white;font-weight:bold;font-size:16px">${topicMember.name[0]}</div>`
                          }}
                        />
                      ) : (
                        <AvatarFallback name="?" color="#94a3b8" size={44} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="font-semibold text-sm block">
                        {topicMember?.name || '未知用户'}
                        {topicMember?.alias && (
                          <span className={`font-normal ${mutedText} ml-1`}>
                            ({topicMember.alias})
                          </span>
                        )}
                      </span>
                      <span className={`text-xs ${mutedText}`}>
                        {relativeTime(topic.created_at)}
                      </span>
                    </div>
                    {isTopicAuthor && (
                      <motion.button
                        className="p-2 rounded-full text-red-400 hover:bg-red-500/10 cursor-pointer transition-colors"
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={handleDeleteTopic}
                        disabled={deletingTopic}
                        title="删除话题"
                      >
                        {deletingTopic ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <Trash2 size={16} />
                        )}
                      </motion.button>
                    )}
                  </div>

                  <h2 className="text-xl font-display font-bold mb-3">{topic.title}</h2>
                  <p className={`text-sm leading-relaxed whitespace-pre-wrap ${mutedText}`}>
                    {topic.content}
                  </p>
                </div>

                {/* Divider */}
                <div className={`mx-6 border-t ${theme === 'dark' ? 'border-white/5' : 'border-black/5'}`} />

                {/* Comments section */}
                <div className="p-6 pt-4">
                  <div className="flex items-center gap-2 mb-4">
                    <MessageCircle size={16} className={mutedText} />
                    <span className={`text-sm font-medium ${mutedText}`}>
                      评论 ({commentsList.length})
                    </span>
                  </div>

                  {commentsList.length === 0 ? (
                    <p className={`text-center py-8 text-sm ${mutedText}`}>
                      暂无评论，来说两句吧~
                    </p>
                  ) : (
                    <div className="space-y-3">
                      <AnimatePresence mode="popLayout">
                        {commentsList.map((comment) => {
                          const cMember = getMember(comment.author_id)
                          const cColor = cMember?.color || '#94a3b8'
                          const isCommentAuthor =
                            currentUser && String(currentUser.id) === String(comment.author_id)
                          return (
                            <motion.div
                              key={comment.id}
                              className={`${subtleBg} rounded-xl p-3.5 group`}
                              variants={commentVariants}
                              initial="hidden"
                              animate="visible"
                              exit="exit"
                              layout
                            >
                              <div className="flex items-start gap-2.5">
                                <div
                                  className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 mt-0.5 border"
                                  style={{ borderColor: `${cColor}30` }}
                                >
                                  {cMember ? (
                                    <img
                                      src={cMember.avatar}
                                      alt={cMember.name}
                                      className="w-full h-full object-cover bg-white"
                                      onError={(e) => {
                                        e.target.style.display = 'none'
                                        e.target.parentNode.innerHTML = `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:${cColor};color:white;font-weight:bold;font-size:12px">${cMember.name[0]}</div>`
                                      }}
                                    />
                                  ) : (
                                    <AvatarFallback name="?" color="#94a3b8" size={32} />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="text-xs font-semibold" style={{ color: cColor }}>
                                      {cMember?.name || '未知用户'}
                                    </span>
                                    <span className={`text-xs ${mutedText}`}>
                                      {relativeTime(comment.created_at)}
                                    </span>
                                  </div>
                                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                                    {comment.content}
                                  </p>
                                </div>
                                {isCommentAuthor && (
                                  <motion.button
                                    className="p-1.5 rounded-full text-red-400 hover:bg-red-500/10 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                                    whileTap={{ scale: 0.85 }}
                                    onClick={() => handleDeleteComment(comment.id)}
                                    disabled={deletingCommentId === comment.id}
                                    title="删除评论"
                                  >
                                    {deletingCommentId === comment.id ? (
                                      <Loader2 size={14} className="animate-spin" />
                                    ) : (
                                      <Trash2 size={14} />
                                    )}
                                  </motion.button>
                                )}
                              </div>
                            </motion.div>
                          )
                        })}
                      </AnimatePresence>
                      <div ref={commentsEndRef} />
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className={`text-center py-20 ${mutedText}`}>话题不存在或已被删除</div>
            )}

            {/* Comment input */}
            {topic && (
              <form
                onSubmit={handleSendComment}
                className={`flex-shrink-0 p-4 border-t ${
                  theme === 'dark' ? 'border-white/5' : 'border-black/5'
                } flex items-end gap-3`}
              >
                <textarea
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={currentUser ? '写下你的评论…' : '请先选择身份后评论'}
                  disabled={!currentUser}
                  rows={1}
                  maxLength={1000}
                  className={`flex-1 px-4 py-2.5 rounded-xl border outline-none transition-colors text-sm resize-none disabled:opacity-40 ${inputBg}`}
                  onInput={(e) => {
                    e.target.style.height = 'auto'
                    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      if (commentText.trim() && currentUser && !sendingComment) {
                        handleSendComment(e)
                      }
                    }
                  }}
                />
                <motion.button
                  type="submit"
                  disabled={!currentUser || !commentText.trim() || sendingComment}
                  className="p-2.5 rounded-full bg-[var(--color-primary)] text-white cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0"
                  whileHover={{ scale: sendingComment ? 1 : 1.05 }}
                  whileTap={{ scale: sendingComment ? 1 : 0.9 }}
                >
                  {sendingComment ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Send size={18} />
                  )}
                </motion.button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
