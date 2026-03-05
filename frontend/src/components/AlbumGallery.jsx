import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus, Image, Upload, ArrowLeft, Trash2, X, Loader2, Camera, ImagePlus, FolderOpen,
} from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useUser } from '../context/UserContext'
import {
  getAlbums, getAlbum, createAlbum, deleteAlbum, getAllPhotos, uploadPhotos,
} from '../utils/api'
import members from '../data/members.json'
import PhotoViewer from './PhotoViewer'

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

const GRADIENTS = [
  'linear-gradient(135deg, #6366f1, #a855f7)',
  'linear-gradient(135deg, #ec4899, #f97316)',
  'linear-gradient(135deg, #06b6d4, #10b981)',
  'linear-gradient(135deg, #f59e0b, #ef4444)',
  'linear-gradient(135deg, #8b5cf6, #3b82f6)',
  'linear-gradient(135deg, #14b8a6, #6366f1)',
]

const cardVariants = {
  hidden: { opacity: 0, y: 24, scale: 0.95 },
  visible: (i) => ({
    opacity: 1, y: 0, scale: 1,
    transition: { delay: i * 0.07, type: 'spring', stiffness: 260, damping: 22 },
  }),
}

const photoVariants = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: (i) => ({
    opacity: 1, scale: 1,
    transition: { delay: i * 0.04, type: 'spring', stiffness: 300, damping: 24 },
  }),
}

/* ─── Skeleton Components ─── */
function SkeletonAlbumCard({ theme }) {
  const bg = theme === 'dark' ? 'bg-white/5' : 'bg-black/[0.03]'
  const shimmer = theme === 'dark' ? 'bg-white/10' : 'bg-black/[0.06]'
  return (
    <div className={`${bg} rounded-2xl overflow-hidden animate-pulse`}>
      <div className={`aspect-[4/3] ${shimmer}`} />
      <div className="p-4">
        <div className={`h-5 w-3/4 rounded ${shimmer} mb-2`} />
        <div className={`h-4 w-1/2 rounded ${shimmer}`} />
      </div>
    </div>
  )
}

function SkeletonPhotoGrid({ theme, count = 8 }) {
  const shimmer = theme === 'dark' ? 'bg-white/10' : 'bg-black/[0.06]'
  return (
    <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={`${shimmer} rounded-xl animate-pulse break-inside-avoid`}
          style={{ height: `${150 + (i % 3) * 60}px` }}
        />
      ))}
    </div>
  )
}

/* ─── Sub-tabs ─── */
const SUB_TABS = [
  { key: 'albums', label: '相册', icon: FolderOpen },
  { key: 'all', label: '全部照片', icon: Image },
]

/* ─── Main Component ─── */
export default function AlbumGallery() {
  const { theme } = useTheme()
  const { currentUser } = useUser()

  const [subTab, setSubTab] = useState('albums')
  const [albums, setAlbums] = useState([])
  const [loadingAlbums, setLoadingAlbums] = useState(true)
  const [selectedAlbumId, setSelectedAlbumId] = useState(null)
  const [albumDetail, setAlbumDetail] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)

  const [allPhotos, setAllPhotos] = useState([])
  const [photosPage, setPhotosPage] = useState(1)
  const [loadingPhotos, setLoadingPhotos] = useState(false)
  const [hasMorePhotos, setHasMorePhotos] = useState(true)
  const [initialPhotosLoad, setInitialPhotosLoad] = useState(true)

  const [showCreate, setShowCreate] = useState(false)
  const [albumName, setAlbumName] = useState('')
  const [albumDesc, setAlbumDesc] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [uploadFiles, setUploadFiles] = useState([])
  const [uploadDesc, setUploadDesc] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [isDragOver, setIsDragOver] = useState(false)
  const fileInputRef = useRef(null)

  const [viewerPhotos, setViewerPhotos] = useState(null)
  const [viewerIndex, setViewerIndex] = useState(0)

  const [deletingAlbumId, setDeletingAlbumId] = useState(null)

  const cardBg = theme === 'dark'
    ? 'bg-[var(--color-surface-card-dark)]/80'
    : 'bg-[var(--color-surface-card-light)]/80'

  const mutedText = theme === 'dark'
    ? 'text-[var(--color-text-muted-dark)]'
    : 'text-[var(--color-text-muted-light)]'

  const inputBg = theme === 'dark'
    ? 'bg-white/5 border-white/10 focus:border-[var(--color-primary)] text-[var(--color-text-dark)]'
    : 'bg-black/[0.02] border-black/10 focus:border-[var(--color-primary)] text-[var(--color-text-light)]'

  const subtleBg = theme === 'dark' ? 'bg-white/5' : 'bg-black/[0.03]'

  /* ─── Fetch albums list ─── */
  const fetchAlbums = useCallback(async () => {
    setLoadingAlbums(true)
    try {
      const data = await getAlbums()
      setAlbums(Array.isArray(data) ? data : data.albums || [])
    } catch {
      setAlbums([])
    } finally {
      setLoadingAlbums(false)
    }
  }, [])

  useEffect(() => { fetchAlbums() }, [fetchAlbums])

  /* ─── Fetch album detail ─── */
  const fetchDetail = useCallback(async (id) => {
    setLoadingDetail(true)
    try {
      const data = await getAlbum(id)
      setAlbumDetail(data)
    } catch {
      setAlbumDetail(null)
    } finally {
      setLoadingDetail(false)
    }
  }, [])

  useEffect(() => {
    if (selectedAlbumId) {
      setAlbumDetail(null)
      fetchDetail(selectedAlbumId)
    }
  }, [selectedAlbumId, fetchDetail])

  /* ─── Fetch all photos ─── */
  const fetchAllPhotos = useCallback(async (page = 1, append = false) => {
    setLoadingPhotos(true)
    try {
      const data = await getAllPhotos(page)
      const list = data.photos || data.items || data
      if (Array.isArray(list)) {
        setAllPhotos((prev) => append ? [...prev, ...list] : list)
        setHasMorePhotos(list.length >= 20)
      }
    } catch {
      if (!append) setAllPhotos([])
    } finally {
      setLoadingPhotos(false)
      setInitialPhotosLoad(false)
    }
  }, [])

  useEffect(() => {
    if (subTab === 'all') {
      setPhotosPage(1)
      setInitialPhotosLoad(true)
      fetchAllPhotos(1)
    }
  }, [subTab, fetchAllPhotos])

  const handleLoadMorePhotos = async () => {
    const next = photosPage + 1
    setPhotosPage(next)
    await fetchAllPhotos(next, true)
  }

  /* ─── Create album ─── */
  const handleCreateAlbum = async (e) => {
    e.preventDefault()
    if (!albumName.trim()) return
    setSubmitting(true)
    try {
      await createAlbum({
        name: albumName.trim(),
        description: albumDesc.trim(),
        created_by: currentUser.id,
      })
      setAlbumName('')
      setAlbumDesc('')
      setShowCreate(false)
      fetchAlbums()
    } catch {
      alert('创建失败，请重试')
    } finally {
      setSubmitting(false)
    }
  }

  /* ─── Delete album ─── */
  const handleDeleteAlbum = async (e, albumId, createdBy) => {
    e.stopPropagation()
    if (!currentUser || String(currentUser.id) !== String(createdBy)) return
    if (!confirm('确定要删除这个相册吗？相册中的照片也会被删除。')) return
    setDeletingAlbumId(albumId)
    try {
      await deleteAlbum(albumId, currentUser.id)
      setAlbums((prev) => prev.filter((a) => a.id !== albumId))
      if (selectedAlbumId === albumId) {
        setSelectedAlbumId(null)
        setAlbumDetail(null)
      }
    } catch {
      alert('删除失败，请重试')
    } finally {
      setDeletingAlbumId(null)
    }
  }

  /* ─── Upload photos ─── */
  const handleFileChange = (fileList) => {
    const imageFiles = Array.from(fileList).filter((f) => f.type.startsWith('image/'))
    if (imageFiles.length === 0) {
      alert('请选择图片文件')
      return
    }
    setUploadFiles((prev) => [...prev, ...imageFiles])
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragOver(false)
    handleFileChange(e.dataTransfer.files)
  }

  const handleUpload = async () => {
    if (!uploadFiles.length || !currentUser || !selectedAlbumId) return
    setUploading(true)
    setUploadProgress(0)

    const batchSize = 3
    const total = uploadFiles.length
    let done = 0

    try {
      for (let i = 0; i < total; i += batchSize) {
        const batch = uploadFiles.slice(i, i + batchSize)
        await uploadPhotos(selectedAlbumId, batch, currentUser.id, uploadDesc.trim())
        done += batch.length
        setUploadProgress(Math.round((done / total) * 100))
      }
      setUploadFiles([])
      setUploadDesc('')
      fetchDetail(selectedAlbumId)
      fetchAlbums()
    } catch {
      alert('上传失败，请重试')
    } finally {
      setUploading(false)
      setUploadProgress(0)
    }
  }

  const removeFile = (idx) => {
    setUploadFiles((prev) => prev.filter((_, i) => i !== idx))
  }

  /* ─── Open photo viewer ─── */
  const openViewer = (photoList, idx) => {
    setViewerPhotos(photoList)
    setViewerIndex(idx)
  }

  const handlePhotoDeleted = (photoId) => {
    setViewerPhotos((prev) => {
      const next = prev.filter((p) => p.id !== photoId)
      if (next.length === 0) {
        setViewerPhotos(null)
        return prev
      }
      return next
    })
    setAllPhotos((prev) => prev.filter((p) => p.id !== photoId))
    if (albumDetail) {
      setAlbumDetail((prev) => ({
        ...prev,
        photos: (prev.photos || []).filter((p) => p.id !== photoId),
      }))
    }
    fetchAlbums()
  }

  const handleOpenCreate = () => {
    if (!currentUser) { alert('请先选择身份'); return }
    setShowCreate(true)
  }

  /* ─── Render: Album Detail View ─── */
  if (selectedAlbumId) {
    const detailPhotos = albumDetail?.photos || []
    const creator = getMember(albumDetail?.created_by)
    const creatorColor = creator?.color || '#6366f1'

    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Back button */}
        <motion.button
          className={`flex items-center gap-2 mb-6 px-4 py-2 rounded-full text-sm font-medium cursor-pointer transition-colors ${
            theme === 'dark' ? 'bg-white/10 hover:bg-white/15' : 'bg-black/5 hover:bg-black/10'
          }`}
          whileHover={{ x: -4 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => { setSelectedAlbumId(null); setAlbumDetail(null); setUploadFiles([]) }}
        >
          <ArrowLeft size={16} /> 返回相册列表
        </motion.button>

        {loadingDetail ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={32} className="animate-spin text-[var(--color-primary)]" />
          </div>
        ) : albumDetail ? (
          <>
            {/* Album header */}
            <motion.div
              className={`${cardBg} glass-card rounded-2xl p-6 mb-6 border border-transparent`}
              style={{ borderColor: `${creatorColor}20` }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="flex-1 min-w-0">
                  <h2 className="text-2xl font-display font-bold mb-2">{albumDetail.name}</h2>
                  {albumDetail.description && (
                    <p className={`text-sm ${mutedText} mb-3`}>{albumDetail.description}</p>
                  )}
                  <div className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 border-2"
                      style={{ borderColor: `${creatorColor}40` }}
                    >
                      {creator ? (
                        <img
                          src={creator.avatar}
                          alt={creator.name}
                          className="w-full h-full object-cover bg-white"
                          onError={(e) => {
                            e.target.style.display = 'none'
                            e.target.parentNode.innerHTML = `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:${creatorColor};color:white;font-weight:bold;font-size:12px">${creator.name[0]}</div>`
                          }}
                        />
                      ) : (
                        <div className="w-full h-full bg-gray-500 flex items-center justify-center text-white text-xs font-bold">?</div>
                      )}
                    </div>
                    <span className={`text-sm ${mutedText}`}>
                      {creator?.name || '未知用户'} · {detailPhotos.length} 张照片
                    </span>
                  </div>
                </div>
                {currentUser && (
                  <motion.button
                    className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--color-primary)] text-white text-sm font-medium cursor-pointer shadow-lg shadow-[var(--color-primary)]/20"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={16} /> 上传照片
                  </motion.button>
                )}
              </div>
            </motion.div>

            {/* Upload area */}
            <AnimatePresence>
              {(uploadFiles.length > 0 || isDragOver) && (
                <motion.div
                  className={`${cardBg} glass-card rounded-2xl p-5 mb-6`}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  {/* Previews */}
                  {uploadFiles.length > 0 && (
                    <div className="flex flex-wrap gap-3 mb-4">
                      {uploadFiles.map((f, i) => (
                        <div key={i} className="relative group w-20 h-20 rounded-xl overflow-hidden">
                          <img
                            src={URL.createObjectURL(f)}
                            alt={f.name}
                            className="w-full h-full object-cover"
                          />
                          <button
                            onClick={() => removeFile(i)}
                            className="absolute top-1 right-1 p-0.5 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className={`w-20 h-20 rounded-xl border-2 border-dashed flex items-center justify-center cursor-pointer transition-colors ${
                          theme === 'dark' ? 'border-white/20 hover:border-white/40' : 'border-black/10 hover:border-black/30'
                        }`}
                      >
                        <Plus size={20} className={mutedText} />
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      placeholder="添加描述（可选）"
                      value={uploadDesc}
                      onChange={(e) => setUploadDesc(e.target.value)}
                      className={`flex-1 px-4 py-2.5 rounded-xl border outline-none transition-colors text-sm ${inputBg}`}
                    />
                    <motion.button
                      onClick={handleUpload}
                      disabled={uploading || !uploadFiles.length}
                      className="px-5 py-2.5 rounded-full bg-[var(--color-primary)] text-white text-sm font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      whileHover={{ scale: uploading ? 1 : 1.03 }}
                      whileTap={{ scale: uploading ? 1 : 0.97 }}
                    >
                      {uploading ? (
                        <span className="flex items-center gap-2">
                          <Loader2 size={14} className="animate-spin" /> {uploadProgress}%
                        </span>
                      ) : (
                        '上传'
                      )}
                    </motion.button>
                  </div>

                  {uploading && (
                    <div className={`mt-3 h-1.5 rounded-full overflow-hidden ${subtleBg}`}>
                      <motion.div
                        className="h-full rounded-full bg-[var(--color-primary)]"
                        initial={{ width: 0 }}
                        animate={{ width: `${uploadProgress}%` }}
                        transition={{ duration: 0.3 }}
                      />
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Drop zone overlay */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={(e) => { handleFileChange(e.target.files); e.target.value = '' }}
            />

            <div
              className={`relative rounded-2xl transition-colors ${
                isDragOver
                  ? `border-2 border-dashed border-[var(--color-primary)] ${
                      theme === 'dark' ? 'bg-[var(--color-primary)]/10' : 'bg-[var(--color-primary)]/5'
                    }`
                  : ''
              }`}
              onDragOver={(e) => { e.preventDefault(); setIsDragOver(true) }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
            >
              {isDragOver && (
                <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                  <div className="text-center">
                    <Upload size={40} className="mx-auto mb-2 text-[var(--color-primary)]" />
                    <p className="text-[var(--color-primary)] font-medium">松开以添加照片</p>
                  </div>
                </div>
              )}

              {/* Photo grid */}
              {detailPhotos.length === 0 ? (
                <motion.div
                  className="text-center py-20"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <Camera size={48} className={`mx-auto mb-4 ${mutedText}`} />
                  <p className={`text-lg mb-2 ${mutedText}`}>这个相册还没有照片</p>
                  <p className={`text-sm mb-6 ${mutedText}`}>拖拽图片到此处，或点击上传按钮</p>
                  {currentUser && (
                    <motion.button
                      className="px-6 py-3 rounded-full bg-[var(--color-primary)] text-white font-medium cursor-pointer"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      上传第一张照片
                    </motion.button>
                  )}
                </motion.div>
              ) : (
                <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 space-y-3">
                  <AnimatePresence>
                    {detailPhotos.map((photo, i) => {
                      const uploader = getMember(photo.uploaded_by)
                      return (
                        <motion.div
                          key={photo.id}
                          className="break-inside-avoid group relative cursor-pointer rounded-xl overflow-hidden"
                          variants={photoVariants}
                          custom={i}
                          initial="hidden"
                          animate="visible"
                          exit={{ opacity: 0, scale: 0.8 }}
                          whileHover={{ scale: 1.02 }}
                          onClick={() => openViewer(detailPhotos, i)}
                        >
                          <img
                            src={`/uploads/${photo.filename}`}
                            alt={photo.description || photo.original_name}
                            className="w-full object-cover rounded-xl"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-xl">
                            <div className="absolute bottom-0 left-0 right-0 p-3">
                              <p className="text-white text-xs font-medium truncate">
                                {uploader?.name || '未知用户'}
                              </p>
                              {photo.description && (
                                <p className="text-white/70 text-xs truncate">{photo.description}</p>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      )
                    })}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className={`text-center py-20 ${mutedText}`}>相册不存在或已被删除</div>
        )}

        {/* PhotoViewer */}
        {viewerPhotos && (
          <PhotoViewer
            photos={viewerPhotos}
            initialIndex={viewerIndex}
            onClose={() => setViewerPhotos(null)}
            onDeleted={handlePhotoDeleted}
          />
        )}
      </div>
    )
  }

  /* ─── Render: Main Tabs View ─── */
  return (
    <div className="max-w-5xl mx-auto px-4 py-8 relative">
      <motion.div
        className="text-center mb-6"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h2 className="text-2xl font-display font-bold gradient-text inline-block mb-1">
          社区相册
        </h2>
        <p className={`text-sm ${mutedText}`}>记录美好瞬间，共享团队回忆</p>
      </motion.div>

      {/* Sub-tabs */}
      <div className="flex justify-center mb-8">
        <div className={`inline-flex rounded-full p-1 ${subtleBg}`}>
          {SUB_TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = subTab === tab.key
            return (
              <button
                key={tab.key}
                onClick={() => setSubTab(tab.key)}
                className={`flex items-center gap-1.5 px-5 py-2 rounded-full text-sm font-medium cursor-pointer transition-all ${
                  isActive
                    ? 'bg-[var(--color-primary)] text-white shadow-md'
                    : `${mutedText} hover:opacity-80`
                }`}
              >
                <Icon size={15} />
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* ─── Tab: Albums ─── */}
      {subTab === 'albums' && (
        <>
          {loadingAlbums ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {[0, 1, 2, 3, 4, 5].map((i) => <SkeletonAlbumCard key={i} theme={theme} />)}
            </div>
          ) : albums.length === 0 ? (
            <motion.div
              className="text-center py-20"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <ImagePlus size={48} className={`mx-auto mb-4 ${mutedText}`} />
              <p className={`text-lg mb-6 ${mutedText}`}>还没有相册，创建第一个吧</p>
              <motion.button
                className="px-6 py-3 rounded-full bg-[var(--color-primary)] text-white font-medium cursor-pointer"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleOpenCreate}
              >
                创建相册
              </motion.button>
            </motion.div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <AnimatePresence mode="popLayout">
                {albums.map((album, i) => {
                  const creator = getMember(album.created_by)
                  const accentColor = creator?.color || '#6366f1'
                  const coverPhoto = album.cover_photo || album.photos?.[0]
                  const isOwner = currentUser && String(currentUser.id) === String(album.created_by)

                  return (
                    <motion.div
                      key={album.id}
                      className={`${cardBg} glass-card rounded-2xl overflow-hidden cursor-pointer border border-transparent group`}
                      style={{ borderColor: `${accentColor}12` }}
                      variants={cardVariants}
                      custom={i}
                      initial="hidden"
                      animate="visible"
                      exit={{ opacity: 0, scale: 0.9 }}
                      whileHover={{
                        y: -4,
                        boxShadow: `0 12px 40px ${accentColor}15`,
                        borderColor: `${accentColor}30`,
                      }}
                      onClick={() => setSelectedAlbumId(album.id)}
                    >
                      <div className="aspect-[4/3] overflow-hidden relative">
                        {coverPhoto ? (
                          <img
                            src={`/uploads/${coverPhoto.filename || coverPhoto}`}
                            alt={album.name}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                          />
                        ) : (
                          <div
                            className="w-full h-full flex items-center justify-center"
                            style={{ background: GRADIENTS[i % GRADIENTS.length] }}
                          >
                            <Image size={36} className="text-white/50" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="absolute top-2.5 right-2.5 bg-black/40 backdrop-blur-sm text-white text-xs px-2.5 py-1 rounded-full font-medium">
                          {album.photo_count ?? album.photos?.length ?? 0} 张
                        </div>
                        {isOwner && (
                          <motion.button
                            className="absolute top-2.5 left-2.5 p-1.5 rounded-full bg-red-500/70 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            whileHover={{ scale: 1.15 }}
                            whileTap={{ scale: 0.85 }}
                            onClick={(e) => handleDeleteAlbum(e, album.id, album.created_by)}
                            disabled={deletingAlbumId === album.id}
                          >
                            {deletingAlbumId === album.id
                              ? <Loader2 size={14} className="animate-spin" />
                              : <Trash2 size={14} />
                            }
                          </motion.button>
                        )}
                      </div>
                      <div className="p-4">
                        <h3 className="font-bold text-sm mb-2 truncate">{album.name}</h3>
                        <div className="flex items-center gap-2">
                          <div
                            className="w-6 h-6 rounded-full overflow-hidden flex-shrink-0 border"
                            style={{ borderColor: `${accentColor}30` }}
                          >
                            {creator ? (
                              <img
                                src={creator.avatar}
                                alt={creator.name}
                                className="w-full h-full object-cover bg-white"
                                onError={(e) => {
                                  e.target.style.display = 'none'
                                  e.target.parentNode.innerHTML = `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:${accentColor};color:white;font-weight:bold;font-size:10px">${creator.name[0]}</div>`
                                }}
                              />
                            ) : (
                              <div className="w-full h-full bg-gray-500 flex items-center justify-center text-white text-[8px] font-bold">?</div>
                            )}
                          </div>
                          <span className={`text-xs ${mutedText} truncate`}>{creator?.name || '未知用户'}</span>
                        </div>
                      </div>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
          )}
        </>
      )}

      {/* ─── Tab: All Photos ─── */}
      {subTab === 'all' && (
        <>
          {initialPhotosLoad && loadingPhotos ? (
            <SkeletonPhotoGrid theme={theme} />
          ) : allPhotos.length === 0 ? (
            <motion.div
              className="text-center py-20"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <Camera size={48} className={`mx-auto mb-4 ${mutedText}`} />
              <p className={`text-lg ${mutedText}`}>还没有照片</p>
            </motion.div>
          ) : (
            <>
              <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 space-y-3">
                <AnimatePresence>
                  {allPhotos.map((photo, i) => {
                    const uploader = getMember(photo.uploaded_by)
                    return (
                      <motion.div
                        key={photo.id}
                        className="break-inside-avoid group relative cursor-pointer rounded-xl overflow-hidden"
                        variants={photoVariants}
                        custom={i % 20}
                        initial="hidden"
                        animate="visible"
                        exit={{ opacity: 0, scale: 0.8 }}
                        whileHover={{ scale: 1.02 }}
                        onClick={() => openViewer(allPhotos, i)}
                      >
                        <img
                          src={`/uploads/${photo.filename}`}
                          alt={photo.description || photo.original_name}
                          className="w-full object-cover rounded-xl"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-xl">
                          <div className="absolute bottom-0 left-0 right-0 p-3">
                            <p className="text-white text-xs font-medium truncate">
                              {uploader?.name || '未知用户'}
                            </p>
                            {photo.description && (
                              <p className="text-white/70 text-xs truncate">{photo.description}</p>
                            )}
                            <p className="text-white/40 text-[10px] mt-0.5">
                              {relativeTime(photo.created_at)}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    )
                  })}
                </AnimatePresence>
              </div>

              {hasMorePhotos && (
                <div className="text-center pt-6">
                  <motion.button
                    className={`px-5 py-2.5 rounded-full text-sm font-medium cursor-pointer ${
                      theme === 'dark'
                        ? 'bg-white/10 hover:bg-white/15'
                        : 'bg-black/5 hover:bg-black/10'
                    } transition-colors`}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={handleLoadMorePhotos}
                    disabled={loadingPhotos}
                  >
                    {loadingPhotos ? (
                      <span className="flex items-center gap-2">
                        <Loader2 size={14} className="animate-spin" /> 加载中…
                      </span>
                    ) : (
                      '加载更多'
                    )}
                  </motion.button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Floating create button */}
      <motion.button
        className="fixed bottom-8 right-8 w-14 h-14 rounded-full bg-[var(--color-primary)] text-white shadow-lg shadow-[var(--color-primary)]/30 flex items-center justify-center cursor-pointer z-40"
        whileHover={{ scale: 1.1, boxShadow: '0 12px 40px rgba(99,102,241,0.4)' }}
        whileTap={{ scale: 0.9 }}
        onClick={handleOpenCreate}
        title="创建相册"
      >
        <Plus size={24} />
      </motion.button>

      {/* Create album modal */}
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
              className={`relative w-full max-w-md rounded-3xl shadow-2xl overflow-hidden ${
                theme === 'dark'
                  ? 'bg-[var(--color-surface-card-dark)]'
                  : 'bg-[var(--color-surface-card-light)]'
              }`}
              initial={{ opacity: 0, scale: 0.8, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }}
              exit={{ opacity: 0, scale: 0.85, y: 30, transition: { duration: 0.2 } }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-5 border-b border-black/5 dark:border-white/5">
                <h3 className="text-lg font-display font-bold gradient-text">创建相册</h3>
                <button
                  onClick={() => setShowCreate(false)}
                  className={`p-2 rounded-full cursor-pointer transition-colors ${
                    theme === 'dark' ? 'hover:bg-white/10' : 'hover:bg-black/5'
                  }`}
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleCreateAlbum} className="p-5 space-y-4">
                <div>
                  <input
                    type="text"
                    placeholder="相册名称"
                    value={albumName}
                    onChange={(e) => setAlbumName(e.target.value)}
                    maxLength={50}
                    className={`w-full px-4 py-3 rounded-xl border outline-none transition-colors text-sm ${inputBg}`}
                  />
                </div>
                <div>
                  <textarea
                    placeholder="相册描述（可选）"
                    value={albumDesc}
                    onChange={(e) => setAlbumDesc(e.target.value)}
                    rows={3}
                    maxLength={200}
                    className={`w-full px-4 py-3 rounded-xl border outline-none transition-colors text-sm resize-none ${inputBg}`}
                  />
                </div>
                <div className="flex justify-end">
                  <motion.button
                    type="submit"
                    disabled={submitting || !albumName.trim()}
                    className="px-6 py-2.5 rounded-full bg-[var(--color-primary)] text-white text-sm font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    whileHover={{ scale: submitting ? 1 : 1.03 }}
                    whileTap={{ scale: submitting ? 1 : 0.97 }}
                  >
                    {submitting ? (
                      <span className="flex items-center gap-2">
                        <Loader2 size={14} className="animate-spin" /> 创建中…
                      </span>
                    ) : (
                      '创建'
                    )}
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PhotoViewer for all-photos tab */}
      {viewerPhotos && (
        <PhotoViewer
          photos={viewerPhotos}
          initialIndex={viewerIndex}
          onClose={() => setViewerPhotos(null)}
          onDeleted={handlePhotoDeleted}
        />
      )}
    </div>
  )
}
