import { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Home,
  Newspaper,
  Calendar,
  Trophy,
  Table,
  MessageCircle,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";

interface LayoutProps {
  children: ReactNode;
}

const navigation = [
  { name: "Dashboard", href: "/", icon: Home },
  { name: "Articles", href: "/articles", icon: Newspaper },
  { name: "Fixtures", href: "/fixtures", icon: Calendar },
  { name: "Results", href: "/results", icon: Trophy },
  { name: "League Tables", href: "/tables", icon: Table },
  { name: "Chat", href: "/chat", icon: MessageCircle },
];

export default function Layout({ children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="min-h-screen bg-gradient-to-br from-dark-900 via-dark-800 to-dark-900 overflow-x-hidden">
      {/* Mobile sidebar */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${
          sidebarOpen ? "block" : "hidden"
        }`}
      >
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
        <div className="fixed inset-y-0 left-0 flex w-72 flex-col bg-dark-800/95 backdrop-blur-xl border-r border-dark-700/50">
          <div className="flex h-16 items-center justify-between px-6">
            <h1 className="text-xl font-bold text-gradient">
              ⚽ Football Scout
            </h1>
            <button
              onClick={() => setSidebarOpen(false)}
              className="text-gray-400 hover:text-gray-200 transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
          <nav className="flex-1 space-y-2 px-4 py-6">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`nav-item group ${isActive ? "active" : ""}`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <item.icon className="nav-icon" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Static sidebar for desktop */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-72 lg:flex-col">
        <div className="flex flex-col flex-grow bg-dark-800/95 backdrop-blur-xl border-r border-dark-700/50">
          <div className="flex h-16 items-center px-6">
            <h1 className="text-xl font-bold text-gradient">
              ⚽ Football Scout
            </h1>
          </div>
          <nav className="flex-1 space-y-2 px-4 py-6">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`nav-item group ${isActive ? "active" : ""}`}
                >
                  <item.icon className="nav-icon" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="lg:pl-72 flex flex-col">
        {/* Top Navigation */}
        <div className="sticky top-0 z-10 flex h-16 flex-shrink-0 bg-dark-800/80 backdrop-blur-xl border-b border-dark-700/50 lg:hidden">
          <button
            type="button"
            className="px-4 text-gray-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500 lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <span className="sr-only">Open sidebar</span>
            <Menu className="h-6 w-6" aria-hidden="true" />
          </button>

          <div className="flex-1 flex items-center justify-center px-4">
            <h1 className="text-lg font-semibold text-gray-200">
              ⚽ Football Scout
            </h1>
          </div>
        </div>

        {/* Main Content */}
        <main className="flex-1 overflow-x-hidden">
          <div className="py-6">
            <div className="container-safe content-wrapper">{children}</div>
          </div>
        </main>
      </div>
    </div>
  );
}
