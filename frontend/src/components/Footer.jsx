import { motion } from 'framer-motion'
import { Heart } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

export default function Footer() {
  const { theme } = useTheme()
  const year = new Date().getFullYear()

  return (
    <footer className={`py-8 px-4 text-center border-t ${theme === 'dark' ? 'border-white/10' : 'border-black/5'}`}>
      <motion.p
        className="text-sm opacity-50 flex items-center justify-center gap-1"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 0.5 }}
        viewport={{ once: true }}
      >
        {year} 84期尖角班二组 &middot; 用
        <motion.span
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
        >
          <Heart size={14} className="text-[var(--color-accent)] inline" fill="currentColor" />
        </motion.span>
        构建
      </motion.p>
    </footer>
  )
}
