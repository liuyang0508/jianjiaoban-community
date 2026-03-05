const API_BASE = '/api'

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || `请求失败 (${res.status})`)
  }
  return res.json()
}

export const getMembers = () => request('/members')

export const getTopics = (page = 1) => request(`/topics?page=${page}`)
export const getTopic = (id) => request(`/topics/${id}`)
export const createTopic = (data) =>
  request('/topics', { method: 'POST', body: JSON.stringify(data) })
export const deleteTopic = (id, authorId) =>
  request(`/topics/${id}?author_id=${authorId}`, { method: 'DELETE' })
export const createComment = (topicId, data) =>
  request(`/topics/${topicId}/comments`, { method: 'POST', body: JSON.stringify(data) })
export const deleteComment = (id, authorId) =>
  request(`/comments/${id}?author_id=${authorId}`, { method: 'DELETE' })

export const getAlbums = () => request('/albums')
export const getAlbum = (id) => request(`/albums/${id}`)
export const createAlbum = (data) =>
  request('/albums', { method: 'POST', body: JSON.stringify(data) })
export const deleteAlbum = (id, authorId) =>
  request(`/albums/${id}?author_id=${authorId}`, { method: 'DELETE' })

export const getAllPhotos = (page = 1) => request(`/photos?page=${page}`)
export const uploadPhotos = async (albumId, files, uploadedBy, description = '') => {
  const formData = new FormData()
  formData.append('uploaded_by', uploadedBy)
  formData.append('description', description)
  files.forEach((f) => formData.append('files', f))
  const res = await fetch(`${API_BASE}/albums/${albumId}/photos`, {
    method: 'POST',
    body: formData,
  })
  if (!res.ok) throw new Error('上传失败')
  return res.json()
}
export const deletePhoto = (id, authorId) =>
  request(`/photos/${id}?author_id=${authorId}`, { method: 'DELETE' })
