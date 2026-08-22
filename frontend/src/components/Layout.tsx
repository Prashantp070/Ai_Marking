import { ReactNode, useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import { api } from '../services/api'
import OnboardingTour from './ui/OnboardingTour'
import { GlassSidebar } from './GlassSidebar';
import {
  LogOut,
  LayoutDashboard,
  FileText,
  ClipboardList,
  Cpu,
  CheckCircle,
  BarChart3,
  Settings,
  Bell,
  Search,
  Moon,
  ChevronDown,
  Sparkles,
  User,
  GraduationCap,
  BookOpen,
  HelpCircle
} from 'lucide-react'

interface LayoutProps {
  children: ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const { user, logout } = useAuth()
  const { language, setLanguage, t } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()

  const [searchFocused, setSearchFocused] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [notifications, setNotifications] = useState([
    { id: 1, text: 'AI evaluation completed for CS Mid-Term', time: '10m ago', unread: true },
    { id: 2, text: 'Elena Rostova’s marks updated', time: '2h ago', unread: true },
    { id: 3, text: 'New paper "Physics Final" uploaded', time: '1d ago', unread: false }
  ])

  // Active module configuration state
  const [features, setFeatures] = useState({
    peer_evaluation: true,
    gamified_quizzes: true,
    parent_portal: true,
    audio_notes: true,
    blueprint_generator: true,
    remedial_planner: true
  })

  const [showTour, setShowTour] = useState(false)

  useEffect(() => {
    const fetchFeatures = async () => {
      try {
        const res = await api.get('/api/auth/features')
        setFeatures(res.data)
      } catch (err) {
        console.error('Failed to load active modules toggles:', err)
      }
    }
    fetchFeatures()
  }, [])

  useEffect(() => {
    if (user && user.role) {
      const tourDone = localStorage.getItem(`tour_completed_${user.role}`)
      if (!tourDone) {
        setShowTour(true)
      }
    }
  }, [user])

  const handleCloseTour = () => {
    setShowTour(false)
    if (user && user.role) {
      localStorage.setItem(`tour_completed_${user.role}`, 'true')
    }
  }

  // Connect to live WebSocket alerts
  useEffect(() => {
    if (!user?.id) return
    
    let socketUrl = `ws://localhost:8000/ws/alerts/${user.id}`
    const apiBase = import.meta.env.VITE_API_URL || ''
    if (apiBase) {
      try {
        const urlObj = new URL(apiBase)
        const wsProto = urlObj.protocol === 'https:' ? 'wss:' : 'ws:'
        socketUrl = `${wsProto}//${urlObj.host}/ws/alerts/${user.id}`
      } catch (e) {
        // Fallback if URL is invalid path
        const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
        socketUrl = `${wsProto}//${window.location.host}/ws/alerts/${user.id}`
      }
    } else {
      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      socketUrl = `${wsProto}//${window.location.host}/ws/alerts/${user.id}`
    }

    const ws = new WebSocket(socketUrl)
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.type === 'notification') {
          setNotifications(prev => [
            { id: Date.now(), text: `${data.title}: ${data.message}`, time: 'Just now', unread: true },
            ...prev
          ])
          alert(`🔔 ${data.title}\n${data.message}`)
        }
      } catch (err) {
        console.error('Failed to parse websocket message', err)
      }
    }

    return () => {
      ws.close()
    }
  }, [user])

  // Handle Ctrl+K/Cmd+K global search shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        const searchInput = document.getElementById('global-search')
        searchInput?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const isAdmin = user?.role === 'admin'
  const isStudent = user?.role === 'student'
  const isParent = user?.role === 'parent'

  const isActive = (path: string) => {
    if (path === '/admin' || path === '/teacher' || path === '/student' || path === '/parent') {
      return location.pathname === path || location.pathname === path + '/' || location.pathname.startsWith(path + '/')
    }
    return location.pathname.startsWith(path)
  }

  const getBreadcrumbs = () => {
    const parts = location.pathname.split('/').filter(Boolean)
    return parts.map((part, i) => {
      const url = `/${parts.slice(0, i + 1).join('/')}`
      const label = part
        .replace(/-/g, ' ')
        .split(' ')
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ')
      
      return { url, label }
    })
  }

  const breadcrumbs = getBreadcrumbs()

  // Generate sidebar navigation links dynamically based on enabled features
  const getNavItems = () => {
    if (isAdmin) {
      return [
        { to: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
        { to: '/admin/teachers', icon: ClipboardList, label: 'Teachers' },
        { to: '/admin/classes', icon: GraduationCap, label: 'Classes & Rosters' },
        { to: '/admin/reports', icon: BarChart3, label: 'Reports' }
      ]
    }
    
    if (isStudent) {
      const items = [
        { to: '/student/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
        { to: '/student/assignments', icon: ClipboardList, label: 'Assignments' },
        { to: '/student/report-card', icon: FileText, label: 'Report Card' }
      ]
      if (features.gamified_quizzes) {
        items.push({ to: '/student/quizzes', icon: BookOpen, label: 'Revision Quizzes' })
      }
      return items
    }

    if (isParent) {
      return [
        { to: '/parent/dashboard', icon: LayoutDashboard, label: 'Dashboard' }
      ]
    }

    // Teacher navigation
    const items = [
      { to: '/teacher', icon: LayoutDashboard, label: 'Dashboard' },
      { to: '/teacher/class-roster', icon: GraduationCap, label: 'Class Roster' },
      { to: '/teacher/question-papers', icon: FileText, label: 'Question Papers' },
      { to: '/teacher/question-bank', icon: BookOpen, label: 'Question Bank' },
      { to: '/teacher/batch-upload', icon: Cpu, label: 'AI Evaluation Engine' },
      { to: '/teacher/results', icon: CheckCircle, label: 'Results' }
    ]

    items.push({ to: '/teacher/assignments', icon: ClipboardList, label: 'Assignments' })
    items.push({ to: '/teacher/term-results', icon: CheckCircle, label: 'Term Results' })

    items.push({ to: '/teacher/plagiarism-dashboard', icon: ClipboardList, label: 'Plagiarism Audit' })
    items.push({ to: '/teacher/analytics-dashboard', icon: BarChart3, label: 'Analytics Dashboard' })
    items.push({ to: '/teacher/settings', icon: Settings, label: 'Settings' })
    return items
  }

  const navItems = getNavItems()

  return (
    <div className="min-h-screen flex bg-background text-sand-100 overflow-hidden font-sans">
      {/* BACKGROUND DECORATIONS */}
      <div className="absolute top-[20%] left-[10%] w-[350px] h-[350px] rounded-full bg-primary-dark/10 blur-[100px] pointer-events-none -z-10 animate-pulse-soft" />
      <div className="absolute bottom-[20%] right-[10%] w-[300px] h-[300px] rounded-full bg-amber-500/5 blur-[90px] pointer-events-none -z-10" />

      <GlassSidebar />

      {/* MAIN CONTAINER */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* TOP NAVIGATION BAR */}
        <motion.header
          initial={{ y: -30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="h-16 border-b border-white/[0.06] px-8 flex items-center justify-between bg-background/60 backdrop-blur-md z-40"
        >
          {/* BREADCRUMBS */}
          <div className="flex items-center gap-2 text-xs font-medium text-sand-400">
            <span className="hover:text-sand-100 transition cursor-pointer" onClick={() => navigate(isAdmin ? '/admin' : '/teacher')}>
              Console
            </span>
            {breadcrumbs.map((crumb, idx) => (
              <div key={crumb.url} className="flex items-center gap-2">
                <span className="text-white/20">/</span>
                <span
                  onClick={() => idx < breadcrumbs.length - 1 && navigate(crumb.url)}
                  className={`${idx === breadcrumbs.length - 1 ? 'text-foreground-300 font-semibold' : 'hover:text-sand-100 transition cursor-pointer'}`}
                >
                  {crumb.label}
                </span>
              </div>
            ))}
          </div>

          {/* RIGHT SIDE ACTIONS */}
          <div className="flex items-center gap-4">
            {/* SEARCH BAR */}
            <div className={`relative flex items-center rounded-xl bg-white/[0.03] border transition-all duration-300 ${
              searchFocused ? 'border-primary/50 w-64 ring-2 ring-primary-500/10' : 'border-white/[0.06] w-48'
            }`}>
              <Search size={16} className="absolute left-3 text-sand-500" />
              <input
                id="global-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                className="w-full pl-9 pr-12 py-2 bg-transparent text-xs text-sand-100 placeholder-sand-500/70 outline-none"
              />
              <span className="absolute right-3 px-1.5 py-0.5 rounded bg-white/10 text-[9px] text-sand-400 border border-white/5 font-mono">
                Ctrl K
              </span>
            </div>

            {/* DARK MODE ONLY TOGGLE DISPLAY */}
            <button
              className="p-2 rounded-xl bg-white/[0.03] border border-white/[0.06] text-sand-400 hover:text-white transition"
              title="Locked to Dark Mode"
              data-cursor="hover"
            >
              <Moon size={16} className="text-foreground-400 animate-pulse" />
            </button>

            {/* LANGUAGE DROPDOWN */}
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as 'EN' | 'HI')}
              className="p-1 rounded-xl bg-[#0B0F17] border border-white/[0.06] text-sand-400 hover:text-white transition outline-none cursor-pointer"
            >
              <option value="EN">EN</option>
              <option value="HI">HI</option>
            </select>

            {/* INTERACTIVE HELP GUIDE TOUR */}
            <button
              onClick={() => setShowTour(true)}
              className="p-2 rounded-xl bg-white/[0.03] border border-white/[0.06] text-sand-450 hover:text-white transition"
              title="Start Onboarding Guided Tour"
              aria-label="Start Onboarding Guided Tour"
              data-cursor="hover"
            >
              <HelpCircle size={16} className="text-foreground-400" />
            </button>

            {/* NOTIFICATION DROP-DOWN */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowNotifications(!showNotifications)
                  setShowProfileMenu(false)
                }}
                className={`p-2 rounded-xl bg-white/[0.03] border border-white/[0.06] text-sand-400 hover:text-white transition relative ${showNotifications ? 'bg-white/10 text-white' : ''}`}
                data-cursor="hover"
              >
                <Bell size={16} />
                {notifications.some(n => n.unread) && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-primary-dark ring-2 ring-[#0B0F17]" />
                )}
              </button>

              <AnimatePresence>
                {showNotifications && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="absolute right-0 mt-2 w-80 rounded-xl bg-brand-card border border-white/[0.08] p-2 shadow-2xl z-50 backdrop-blur-xl"
                  >
                    <div className="px-3 py-2 border-b border-white/[0.06] flex justify-between items-center">
                      <span className="text-xs font-semibold text-sand-200">Notifications</span>
                      <button
                        onClick={() => setNotifications(n => n.map(x => ({ ...x, unread: false })))}
                        className="text-[10px] text-foreground-300 hover:underline"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-64 overflow-y-auto mt-1 space-y-0.5">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-2.5 rounded-lg text-left transition flex gap-2.5 items-start ${
                            n.unread ? 'bg-primary-dark/5' : 'hover:bg-white/[0.02]'
                          }`}
                        >
                          <div className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${n.unread ? 'bg-primary-dark' : 'bg-transparent'}`} />
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] text-sand-200 leading-normal">{n.text}</p>
                            <span className="text-[9px] text-sand-500 block mt-0.5">{n.time}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* PROFILE MENU */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowProfileMenu(!showProfileMenu)
                  setShowNotifications(false)
                }}
                className="flex items-center gap-2 p-1.5 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] transition"
                data-cursor="hover"
              >
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold">
                  {user?.name ? user.name.charAt(0) : 'T'}
                </div>
                <span className="text-xs text-sand-300 font-medium hidden md:inline">{user?.name || 'Dr. Oswald'}</span>
                <ChevronDown size={14} className="text-sand-400" />
              </button>

              <AnimatePresence>
                {showProfileMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="absolute right-0 mt-2 w-48 rounded-xl bg-brand-card border border-white/[0.08] p-1.5 shadow-2xl z-50 backdrop-blur-xl"
                  >
                    <div className="px-3 py-2 border-b border-white/[0.06]">
                      <p className="text-xs text-sand-400">Signed in as</p>
                      <p className="text-xs font-semibold text-sand-200 truncate">{user?.email || 'teacher@demo.com'}</p>
                    </div>
                    <div className="mt-1">
                      <button
                        onClick={() => navigate('/teacher/settings')}
                        className="flex items-center gap-2 px-3 py-2 w-full text-left rounded-lg text-xs text-sand-400 hover:text-white hover:bg-white/[0.04] transition"
                      >
                        <User size={14} /> Profile Settings
                      </button>
                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 px-3 py-2 w-full text-left rounded-lg text-xs text-rose-400 hover:bg-rose-500/10 transition"
                      >
                        <LogOut size={14} /> Sign out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.header>

        {/* WORKSPACE AREA */}
        <main className="flex-1 overflow-y-auto relative p-8">
          <div className="max-w-7xl mx-auto space-y-8">
            {children}
          </div>
        </main>
      </div>

      {showTour && user && (
        <OnboardingTour role={user.role as any} onClose={handleCloseTour} />
      )}
    </div>
  )
}




