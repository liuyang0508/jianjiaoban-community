import { createContext, useContext, useState } from 'react'
import members from '../data/members.json'

const UserContext = createContext()

export function UserProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('currentUserId')
    return members.find((m) => m.id === saved) || null
  })

  const selectUser = (memberId) => {
    const member = members.find((m) => m.id === memberId)
    setCurrentUser(member || null)
    if (member) localStorage.setItem('currentUserId', member.id)
    else localStorage.removeItem('currentUserId')
  }

  return (
    <UserContext.Provider value={{ currentUser, selectUser, members }}>
      {children}
    </UserContext.Provider>
  )
}

export const useUser = () => useContext(UserContext)
