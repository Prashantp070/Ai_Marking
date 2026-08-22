import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { LogOut, LayoutDashboard, ClipboardList, GraduationCap, FileText, Cpu, CheckCircle, BarChart3, Settings, Bell, Search, Moon, ChevronDown, Sparkles, User, HelpCircle, BookOpen } from 'lucide-react';

/**
 * GlassSidebar – a reusable glass‑styled navigation sidebar with magnetic hover effect.
 */
export const GlassSidebar: React.FC = () => {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([
    { id: 1, text: 'AI evaluation completed for CS Mid-Term', time: '10m ago', unread: true },
    { id: 2, text: 'Elena Rostova’s marks updated', time: '2h ago', unread: true },
    { id: 3, text: 'New paper "Physics Final" uploaded', time: '1d ago', unread: false },
  ]);

  const isAdmin = user?.role === 'admin';
  const isStudent = user?.role === 'student';
  const isParent = user?.role === 'parent';

  const features = {
    peer_evaluation: true,
    gamified_quizzes: true,
    parent_portal: true,
    audio_notes: true,
    blueprint_generator: true,
    remedial_planner: true,
  };

  const getNavItems = () => {
    if (isAdmin) {
      return [
        { to: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
        { to: '/admin/teachers', icon: ClipboardList, label: 'Teachers' },
        { to: '/admin/classes', icon: GraduationCap, label: 'Classes & Rosters' },
        { to: '/admin/reports', icon: BarChart3, label: 'Reports' },
      ];
    }
    if (isStudent) {
      const items = [
        { to: '/student/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
        { to: '/student/assignments', icon: ClipboardList, label: 'Assignments' },
        { to: '/student/report-card', icon: FileText, label: 'Report Card' },
      ];
      if (features.gamified_quizzes) items.push({ to: '/student/quizzes', icon: BookOpen, label: 'Revision Quizzes' });
      return items;
    }
    if (isParent) {
      return [{ to: '/parent/dashboard', icon: LayoutDashboard, label: 'Dashboard' }];
    }
    // Teacher navigation
    return [
      { to: '/teacher', icon: LayoutDashboard, label: 'Dashboard' },
      { to: '/teacher/class-roster', icon: GraduationCap, label: 'Class Roster' },
      { to: '/teacher/question-papers', icon: FileText, label: 'Question Papers' },
      { to: '/teacher/question-bank', icon: BookOpen, label: 'Question Bank' },
      { to: '/teacher/batch-upload', icon: Cpu, label: 'AI Evaluation Engine' },
      { to: '/teacher/results', icon: CheckCircle, label: 'Results' },
      { to: '/teacher/assignments', icon: ClipboardList, label: 'Assignments' },
      { to: '/teacher/term-results', icon: CheckCircle, label: 'Term Results' },
      { to: '/teacher/plagiarism-dashboard', icon: ClipboardList, label: 'Plagiarism Audit' },
      { to: '/teacher/analytics-dashboard', icon: BarChart3, label: 'Analytics Dashboard' },
      { to: '/teacher/settings', icon: Settings, label: 'Settings' },
    ];
  };

  const navItems = getNavItems();

  const isActive = (path: string) => {
    if (['/admin', '/teacher', '/student', '/parent'].includes(path)) {
      return location.pathname === path || location.pathname.startsWith(path + '/');
    }
    return location.pathname.startsWith(path);
  };

  // Magnetic hover effect
  const magneticRefs = useRef<Record<string, HTMLAnchorElement>>({});
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      Object.values(magneticRefs.current).forEach((el) => {
        const rect = el.getBoundingClientRect();
        const mx = (e.clientX - (rect.left + rect.width / 2)) * 0.05;
        const my = (e.clientY - (rect.top + rect.height / 2)) * 0.05;
        el.style.setProperty('--mag-x', `${mx}px`);
        el.style.setProperty('--mag-y', `${my}px`);
      });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <motion.aside
      initial={{ x: -60, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="w-64 glass-panel m-4 mr-0 flex flex-col border border-white/[0.08] rounded-[18px] bg-brand-surface/40 backdrop-blur-2xl shadow-2xl relative"
    >
      {/* LOGO */}
      <div className="p-6 border-b border-white/[0.06] flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-primary-600 to-amber-500 flex items-center justify-center shadow-lg shadow-primary-500/25">
          <Sparkles size={18} className="text-white animate-pulse" />
        </div>
        <div>
          <h1 className="font-semibold text-[15px] tracking-tight bg-gradient-to-r from-white via-sand-200 to-sand-400 bg-clip-text text-transparent">
            AI Evaluation
          </h1>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <p className="text-[10px] text-sand-400 font-medium uppercase tracking-wider">
              {user?.role || 'Teacher'} Portal
            </p>
          </div>
        </div>
      </div>

      {/* NAVIGATION ITEMS */}
      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon as any;
          const active = isActive(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              ref={(el) => (magneticRefs.current[item.to] = el!)}
              className={`relative flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 ${
                active ? 'text-foreground-300' : 'text-sand-400 hover:text-sand-100 hover:translate-x-0.5'
              }`}
              data-cursor="hover"
              style={{ transform: 'translate(var(--mag-x,0), var(--mag-y,0))' }}
            >
              {active && (
                <motion.div
                  layoutId="activeNavIndicator"
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-primary-500/15 to-amber-500/5 border border-primary/20 shadow-lg shadow-primary-500/5 -z-10"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <span className={`transition-transform duration-300 ${active ? 'scale-110' : ''}`}>
                <Icon size={18} />
              </span>
              {t(item.label)}
            </Link>
          );
        })}
      </nav>

      {/* USER PROFILE & LOGOUT */}
      <div className="p-4 border-t border-white/[0.06] space-y-3">
        <div className="flex items-center gap-3 px-2 py-1.5 rounded-lg bg-white/[0.02] border border-white/[0.04]">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-600 to-amber-500 flex items-center justify-center text-white font-bold text-sm shadow">
            {user?.name ? user.name.charAt(0) : 'T'}
          </div>
          <div className="truncate">
            <p className="text-xs font-semibold text-sand-200 truncate">{user?.name || 'Dr. Clara Oswald'}</p>
            <p className="text-[10px] text-sand-500 truncate">{user?.email || 'clara@university.edu'}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium w-full text-sand-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all duration-300"
          data-cursor="hover"
        >
          <LogOut size={18} />
          {t('Logout')}
        </button>
      </div>
    </motion.aside>
  );
};




