import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  ListTodo,
  Timer,
  Grid2x2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Settings,
  User,
} from "lucide-react";
import type { FocusView } from "../../types/focus.types";

interface FocusSidebarProps {
  currentView: FocusView;
  onViewChange: (view: FocusView) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

interface NavItem {
  id: FocusView;
  label: string;
  icon: React.ElementType;
}

const mainNavItems: NavItem[] = [
  { id: "tasks", label: "Tarefas", icon: ListTodo },
  { id: "pomodoro", label: "Pomodoro", icon: Timer },
  { id: "eisenhower", label: "Matriz", icon: Grid2x2 },
  { id: "calendar", label: "Calendário", icon: Calendar },
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
];

const bottomNavItems: NavItem[] = [
  { id: "settings", label: "Configurações", icon: Settings },
  { id: "profile", label: "Perfil", icon: User },
];

export default function FocusSidebar({
  currentView,
  onViewChange,
  isCollapsed,
  onToggleCollapse,
}: FocusSidebarProps) {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);

      // Auto-collapse sidebar on mobile
      if (mobile && !isCollapsed) {
        onToggleCollapse();
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isCollapsed, onToggleCollapse]);

  return (
    <motion.aside
      initial={false}
      animate={{
        width: isCollapsed ? 72 : 240,
        x: 0,
      }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="relative flex h-screen flex-col border-r border-gray-200 bg-white dark:border-slate-700 dark:bg-slate-900 lg:relative"
      style={{
        // Em telas pequenas, esconde a sidebar quando colapsada
        display: isMobile && isCollapsed ? "none" : "flex",
      }}
    >
      {/* Logo Section */}
      <div className="border-b border-gray-100 p-6 dark:border-slate-700">
        <motion.div
          animate={{
            justifyContent: isCollapsed ? "center" : "flex-start",
          }}
          className="flex items-center gap-4"
        >
          <img
            src="/logo.png"
            alt="Janus Logo"
            className="w-14 h-14 rounded-xl object-contain shadow-md"
          />
          {!isCollapsed && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <h1 className="text-xl font-bold text-gray-900 dark:text-slate-100">Janus</h1>
              <p className="text-sm text-gray-500 dark:text-slate-400">Modo Foco</p>
            </motion.div>
          )}
        </motion.div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 py-4 px-2 overflow-y-auto">
        <div className="space-y-1">
          {mainNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;

            return (
              <button
                key={item.id}
                onClick={() => onViewChange(item.id)}
                className={`
                  w-full flex items-center gap-3 px-3 py-2.5 rounded-lg
                  transition-all duration-200 group
                  ${isActive ? "bg-blue-50 text-blue-600 dark:bg-sky-900/35 dark:text-sky-200" : "text-gray-700 hover:bg-gray-50 dark:text-slate-300 dark:hover:bg-slate-800"}
                  ${isCollapsed ? "justify-center" : "justify-start"}
                `}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 ${isActive ? "text-blue-600 dark:text-sky-200" : "text-gray-500 group-hover:text-gray-700 dark:text-slate-500 dark:group-hover:text-slate-300"}`}
                />
                {!isCollapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="text-sm font-medium"
                  >
                    {item.label}
                  </motion.span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Bottom Navigation */}
      <div className="border-t border-gray-100 p-2 dark:border-slate-700">
        <div className="space-y-1">
          {bottomNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;

            return (
              <button
                key={item.id}
                onClick={() => onViewChange(item.id)}
                className={`
                  w-full flex items-center gap-3 px-3 py-2.5 rounded-lg
                  transition-all duration-200 group
                  ${isActive ? "bg-blue-50 text-blue-600 dark:bg-sky-900/35 dark:text-sky-200" : "text-gray-700 hover:bg-gray-50 dark:text-slate-300 dark:hover:bg-slate-800"}
                  ${isCollapsed ? "justify-center" : "justify-start"}
                `}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 ${isActive ? "text-blue-600 dark:text-sky-200" : "text-gray-500 group-hover:text-gray-700 dark:text-slate-500 dark:group-hover:text-slate-300"}`}
                />
                {!isCollapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="text-sm font-medium"
                  >
                    {item.label}
                  </motion.span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Collapse Toggle */}
      <button
        onClick={onToggleCollapse}
        className="absolute -right-3 top-20 rounded-full border border-gray-200 bg-white p-1.5 text-gray-600 shadow-md transition-colors hover:bg-gray-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>
    </motion.aside>
  );
}
