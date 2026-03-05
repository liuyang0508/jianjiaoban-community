import { useTheme } from '../context/ThemeContext'

export default function AnimatedBackground() {
  const { theme } = useTheme()

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      <div
        className="absolute -top-1/2 -left-1/2 w-[200%] h-[200%] animated-bg"
        style={{ opacity: theme === 'dark' ? 0.08 : 0.05 }}
      />

      <div
        className="absolute top-20 right-20 w-72 h-72 rounded-full"
        style={{
          background: 'radial-gradient(circle, var(--color-primary) 0%, transparent 70%)',
          opacity: theme === 'dark' ? 0.08 : 0.04,
          animation: 'float-blob 20s ease-in-out infinite',
        }}
      />
      <div
        className="absolute bottom-20 left-20 w-96 h-96 rounded-full"
        style={{
          background: 'radial-gradient(circle, var(--color-accent) 0%, transparent 70%)',
          opacity: theme === 'dark' ? 0.06 : 0.03,
          animation: 'float-blob 25s ease-in-out infinite reverse',
        }}
      />
    </div>
  )
}
