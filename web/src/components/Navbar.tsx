'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bookmark, BookOpen, ChevronDown, FileCode2, LogOut, MessageSquare, PenSquare, UserCheck } from 'lucide-react';
import { useAuth } from './AuthContext';

const DEMO_AUTHORS = [
  { handle: 'yusuf_systems', label: 'Dr. Yusuf Al-Khatib (Researcher)' },
  { handle: 'claire_infra', label: 'Claire Moreau (Staff Engineer)' },
  { handle: 'kenji_ml', label: 'Prof. Kenji Sato (AI Lab)' },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, demoSwitch, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { href: '/', label: 'Feed', icon: BookOpen },
    { href: '/papers', label: 'Research Papers', icon: FileCode2 },
    { href: '/community', label: 'Community', icon: MessageSquare },
    { href: '/studio', label: 'CMS Studio', icon: PenSquare },
    { href: '/bookmarks', label: 'Bookmarks', icon: Bookmark },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-7">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-700 text-sm font-black text-white">
              SF
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight text-slate-900">ScholarForge</span>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
                Articles · Research Papers · Community
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active ? 'bg-blue-50 text-blue-800' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <UserCheck className="h-3.5 w-3.5 text-blue-700" />
              <span>{user ? user.name : 'Switch Author'}</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Demo Author Accounts
                </div>
                {DEMO_AUTHORS.map((a) => (
                  <button
                    key={a.handle}
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      demoSwitch(a.handle);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium ${
                      user?.handle === a.handle ? 'bg-blue-50 text-blue-800' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{a.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          {user && (
            <button
              type="button"
              onClick={logout}
              title="Sign out"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
