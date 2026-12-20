'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Kanban,
  MessageSquare,
  Users,
  Settings,
  LogOut,
  ShieldCheck,
  Menu,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { cn, CURRENCY_LABELS } from '@/lib/utils';
import type { Workspace } from '@/lib/types';
import { Badge, Button } from './ui';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'لوحة القيادة', icon: LayoutDashboard },
  { href: '/pipeline', label: 'طلبات ودرع COD', icon: Kanban },
  { href: '/inbox', label: 'صندوق الوارد', icon: MessageSquare },
  { href: '/contacts', label: 'دليل العملاء', icon: Users },
  { href: '/settings', label: 'الإعدادات والربط', icon: Settings },
];

export function AppShell({
  workspace,
  userEmail,
  children,
}: {
  workspace: Workspace;
  userEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden flex items-center justify-between bg-white border-b border-slate-200 px-4 py-3 sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <span className="font-bold text-slate-900">وصلة CRM</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="القائمة"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 right-0 z-40 w-64 bg-white border-l border-slate-200 flex flex-col transition-transform lg:static lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : 'translate-x-full'
        )}
      >
        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-extrabold text-slate-900 leading-tight">وصلة CRM</h1>
              <p className="text-xs text-slate-500">درع التجارة والمحادثات</p>
            </div>
          </div>

          <div className="mt-4 rounded-lg bg-slate-50 border border-slate-200/80 p-3">
            <p className="text-xs text-slate-500">مساحة العمل النشطة</p>
            <p className="font-bold text-sm text-slate-900 truncate mt-0.5">
              {workspace.name}
            </p>
            <div className="mt-2 flex items-center gap-1.5">
              <Badge variant="success">{CURRENCY_LABELS[workspace.currency]}</Badge>
              <Badge variant="secondary">
                {workspace.plan === 'free'
                  ? 'باقة البداية'
                  : workspace.plan === 'growth'
                  ? 'باقة النمو'
                  : 'باقة الاحتراف'}
              </Badge>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors',
                  active
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-3">
          <div className="text-xs text-slate-500 truncate" title={userEmail}>
            {userEmail}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-center"
            onClick={handleSignOut}
          >
            <LogOut className="h-4 w-4" />
            تسجيل الخروج
          </Button>
        </div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/30 z-30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 md:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
        {children}
      </main>
    </div>
  );
}
