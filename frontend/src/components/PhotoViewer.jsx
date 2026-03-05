import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, ChevronLeft, ChevronRight, Download, Trash2, Loader2, User } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useUser } from '../context/UserContext'
import { deletePhoto } from '../utils/api'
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

const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
}

const imageVariants = {
  enter: (dir) => ({ opacity: 0, x: dir > 0 ? 120 : -120, scale: 0.92 }),
  center: { opacity: 1, x: 0, scale: 1, transition: { type: 'spring', stiffness: 280, damping: 28 } },
  exit: (dir) => ({ opacity: 0, x: dir > 0 ? -120 : 120, scale: 0.92, transition: { duration: 0.2 } }),
}

export default function PhotoViewer({ photos, initialIndex = 0, onClose, onDeleted }) {
  const { theme } = useTheme()
  const { currentUser } = useUser()
  const [index, setIndex] = useState(initialIndex)
  const [direction, setDirection] = useState(0)
  const [deleting, setDeleting] = useState(false)
  const [imageLoaded, setImageLoaded] = useState(false)

  const photo = photos?.[index]

  const canGoPrev = index > 0
  const canGoNext = photos && index < photos.length - 1

  const goTo = useCallback((newIndex, dir) => {
    if (!photos || newIndex < 0 || newIndex >= photos.length) return
    setDirection(dir)
    setImageLoaded(false)
    setIndex(newIndex)
  }, [photos])

  const goPrev = useCallback(() => { if (canGoPrev) goTo(index - 1, -1) }, [canGoPrev, index, goTo])
  const goNext = useCallback(() => { if (canGoNext) goTo(index + 1, 1) }, [canGoNext, index, goTo])

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.()
      else if (e.key === 'ArrowLeft') goPrev()
      else if (e.key === 'ArrowRight') goNext()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose, goPrev, goNext])

  useEffect(() => {
    setIndex(initialIndex)
    setImageLoaded(false)
  }, [initialIndex])

  const handleDelete = async () => {
    if (!photo || !currentUser) return
    if (!confirm('确定要删除这张照片吗？')) return
    setDeleting(true)
    try {
      await deletePhoto(photo.id, currentUser.id)
      onDeleted?.(photo.id)
    } catch {
      alert('删除失败，请重试')
    } finally {
      setDeleting(false)
    }
  }

  if (!photos || photos.length === 0) return null

  const member = getMember(photo?.uploaded_by)
  const accentColor = member?.color || '#6366f1'
  const isUploader = currentUser && photo && String(currentUser.id) === String(photo.uploaded_by)

  const infoBg = theme === 'dark' ? 'bg-black/60' : 'bg-black/50'

  return (
    <AnimatePresence>
      {photo && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center"
          variants={overlayVariants}
          initial="hidden"
          animate="visible"
          exit="hidden"
        >
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
            onClick={onClose}
          />

          {/* Close */}
          <motion.button
            className="absolute top-4 right-4 z-10 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={onClose}
          >
            <X size={20} />
          </motion.button>

          {/* Counter */}
          <div className="absolute top-5 left-1/2 -translate-x-1/2 z-10 text-white/60 text-sm font-medium">
            {index + 1} / {photos.length}
          </div>

          {/* Nav: Prev */}
          {canGoPrev && (
            <motion.button
              className="absolute left-3 top-1/2 -translate-y-1/2 z-10 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={goPrev}
            >
              <ChevronLeft size={24} />
            </motion.button>
          )}

          {/* Nav: Next */}
          {canGoNext && (
            <motion.button
              className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={goNext}
            >
              <ChevronRight size={24} />
            </motion.button>
          )}

          {/* Main image */}
          <div className="relative w-full h-full flex items-center justify-center p-16 pointer-events-none">
            <AnimatePresence mode="popLayout" custom={direction}>
              <motion.img
                key={photo.id}
                src={`/uploads/${photo.filename}`}
                alt={photo.description || photo.original_name}
                className="max-w-full max-h-full object-contain rounded-lg shadow-2xl pointer-events-auto"
                custom={direction}
                variants={imageVariants}
                initial="enter"
                animate="center"
                exit="exit"
                onLoad={() => setImageLoaded(true)}
                draggable={false}
              />
            </AnimatePresence>

            {!imageLoaded && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 size={36} className="animate-spin text-white/50" />
              </div>
            )}
          </div>

          {/* Bottom info bar */}
          <motion.div
            className={`absolute bottom-0 left-0 right-0 ${infoBg} backdrop-blur-md px-6 py-4 flex items-center gap-4`}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1, transition: { delay: 0.15 } }}
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div
                className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0 border-2"
                style={{ borderColor: `${accentColor}60` }}
              >
                {member ? (
                  <img
                    src={member.avatar}
                    alt={member.name}
                    className="w-full h-full object-cover bg-white"
                    onError={(e) => {
                      e.target.style.display = 'none'
                      e.target.parentNode.innerHTML = `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:${accentColor};color:white;font-weight:bold;font-size:14px">${member.name[0]}</div>`
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gray-600">
                    <User size={16} className="text-white/70" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-white text-sm font-medium truncate">
                  {member?.name || '未知用户'}
                  {photo.description && (
                    <span className="text-white/60 font-normal ml-2">{photo.description}</span>
                  )}
                </p>
                <p className="text-white/40 text-xs">{relativeTime(photo.created_at)}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <motion.a
                href={`/api/photos/${photo.id}/download`}
                download
                className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                title="下载原图"
              >
                <Download size={18} />
              </motion.a>

              {isUploader && (
                <motion.button
                  className="p-2.5 rounded-full bg-red-500/20 hover:bg-red-500/30 text-red-300 cursor-pointer transition-colors"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handleDelete}
                  disabled={deleting}
                  title="删除照片"
                >
                  {deleting ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}
                </motion.button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
