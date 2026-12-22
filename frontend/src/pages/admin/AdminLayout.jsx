import { NavLink, Outlet } from "react-router-dom";
import { LayoutDashboard, SlidersHorizontal, HelpCircle, FolderKanban, Users } from "lucide-react";

const navItems = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/quizzes", label: "Arrange quizzes", icon: SlidersHorizontal },
  { to: "/admin/questions", label: "Questions", icon: HelpCircle },
  { to: "/admin/categories", label: "Topics", icon: FolderKanban },
  { to: "/admin/users", label: "Users", icon: Users },
];

export default function AdminLayout() {
  return (
    <div className="max-w-7xl mx-auto px-6 py-8 lg:flex lg:gap-8">
      <aside className="lg:w-60 shrink-0 mb-6 lg:mb-0">
        <div className="lg:sticky lg:top-24 rounded-xl p-2 bg-[var(--bg-deep)] border border-[var(--border-hairline)]">
          <div className="px-3 py-2 mb-1">
            <p className="text-xs font-medium text-[var(--text-muted)]">Admin workspace</p>
          </div>
          <nav className="flex lg:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `h-9 px-3 rounded-lg text-sm flex items-center gap-2.5 whitespace-nowrap transition-[background-color,color,border-color] duration-150 ease-snappy border ${
                      isActive
                        ? "bg-[var(--bg-card)] border-[var(--border-hairline)] text-[var(--text-primary)] font-medium"
                        : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]/50"
                    }`
                  }
                >
                  <Icon size={16} strokeWidth={1.5} className="shrink-0 text-[var(--text-muted)]" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
    </div>
  );
}
