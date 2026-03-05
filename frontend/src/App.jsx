import { useState, useCallback } from 'react'
import { ThemeProvider } from './context/ThemeContext'
import { UserProvider } from './context/UserContext'
import Header from './components/Header'
import HeroSpotlight from './components/HeroSpotlight'
import MarqueeRibbon from './components/MarqueeRibbon'
import TeamStats from './components/TeamStats'
import MemberModal from './components/MemberModal'
import Footer from './components/Footer'
import AnimatedBackground from './components/AnimatedBackground'
import TopicCircle from './components/TopicCircle'
import AlbumGallery from './components/AlbumGallery'
import members from './data/members.json'

function AppContent() {
  const [selectedMember, setSelectedMember] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeFilters, setActiveFilters] = useState([])
  const [activeTab, setActiveTab] = useState('members')

  const handleMemberClick = useCallback((member) => {
    setSelectedMember(member)
  }, [])

  const handleCloseModal = useCallback(() => {
    setSelectedMember(null)
  }, [])

  const handleFilterToggle = useCallback((filter) => {
    setActiveFilters((prev) =>
      prev.includes(filter) ? prev.filter((f) => f !== filter) : [...prev, filter]
    )
  }, [])

  return (
    <div className="min-h-screen relative">
      <AnimatedBackground />

      <Header
        members={members}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeFilters={activeFilters}
        onFilterToggle={handleFilterToggle}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <main className="pb-8">
        {activeTab === 'members' && (
          <>
            <HeroSpotlight members={members} onMemberClick={handleMemberClick} />

            <div className="max-w-6xl mx-auto px-4">
              <div className="text-center mb-4">
                <h2 className="text-xl font-display font-bold gradient-text inline-block">
                  84期尖角班二组
                </h2>
                <p className="text-sm opacity-50 mt-1">
                  点击名字查看详细信息 · 悬停暂停滚动
                </p>
              </div>
            </div>

            <MarqueeRibbon
              members={members}
              onMemberClick={handleMemberClick}
              searchQuery={searchQuery}
              activeFilters={activeFilters}
            />

            <TeamStats members={members} />
          </>
        )}

        {activeTab === 'topics' && <TopicCircle />}

        {activeTab === 'albums' && <AlbumGallery />}
      </main>

      <Footer />

      <MemberModal member={selectedMember} onClose={handleCloseModal} />
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <UserProvider>
        <AppContent />
      </UserProvider>
    </ThemeProvider>
  )
}
