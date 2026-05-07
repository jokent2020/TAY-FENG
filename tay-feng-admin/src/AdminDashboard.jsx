import React, { useState } from 'react';
import { Image, ClipboardList, Plane, Mountain, Newspaper, LogOut, ChevronRight, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import ConsultationsTab from './tabs/ConsultationsTab.jsx';
import HomeSettingsTab from './tabs/HomeSettingsTab.jsx';
import B2BSettingsTab from './tabs/B2BSettingsTab.jsx';
import ToursTab from './tabs/ToursTab.jsx';
import MainlandTab from './tabs/MainlandTab.jsx';
import DprkNewsTab from './tabs/DprkNewsTab.jsx';
import ImagesTab from './tabs/ImagesTab.jsx';
import FooterSettingsTab from './tabs/FooterSettingsTab.jsx';
import ActivityLogTab from './tabs/ActivityLogTab.jsx';
import { History, Layout, ShieldCheck, Info } from 'lucide-react';

const TABS = [
  { id: 'consult', label: '諮訊管理', icon: ClipboardList },
  { id: 'home', label: '首頁管理', icon: Layout },
  { id: 'b2b', label: '集團介紹', icon: ShieldCheck },
  { id: 'tours', label: '國外旅遊', icon: Plane },
  { id: 'mainland', label: '國內旅遊', icon: Mountain },
  { id: 'dprk', label: '朝鮮情報', icon: Newspaper },
  { id: 'images', label: '封面管理', icon: Image },
  { id: 'footer', label: '底部資訊', icon: Info },
  { id: 'logs', label: '操作紀錄', icon: History },
];

export default function AdminDashboard({ user, onLogout }) {
  const [tab, setTab] = useState('consult');
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-[#111] flex">
      {/* Sidebar */}
      <aside className={`${collapsed ? 'w-20' : 'w-64'} bg-[#0a0a0a] border-r border-neutral-800 flex flex-col transition-all duration-300 sticky top-0 h-screen group`}>
        <div className="p-5 border-b border-neutral-800 flex items-center justify-between overflow-hidden">
          {!collapsed && (
            <div className="animate-in fade-in duration-300">
              <h1 className="text-lg font-serif text-white tracking-widest truncate">太豐 T/S</h1>
              <p className="text-[10px] text-amber-500 tracking-widest mt-1">ADMIN CONSOLE</p>
            </div>
          )}
          <button onClick={() => setCollapsed(!collapsed)} 
            className={`p-2 rounded-lg hover:bg-neutral-800 text-neutral-500 transition-colors ${collapsed ? 'mx-auto' : ''}`}>
            {collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
          </button>
        </div>
        
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto scrollbar-hide">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} title={collapsed ? t.label : ''}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition relative
                ${tab === t.id ? 'bg-amber-500/10 text-amber-400' : 'text-neutral-500 hover:text-neutral-300 hover:bg-neutral-800/50'}`}>
              <t.icon size={18} className="shrink-0" />
              {!collapsed && <span className="truncate animate-in slide-in-from-left-2 duration-300">{t.label}</span>}
              {!collapsed && tab === t.id && <ChevronRight size={14} className="ml-auto" />}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-neutral-800 overflow-hidden">
          {!collapsed ? (
            <p className="text-[11px] text-neutral-600 truncate mb-2">{user.email}</p>
          ) : (
            <div className="w-8 h-8 rounded-full bg-neutral-800 flex items-center justify-center text-[10px] text-neutral-400 mx-auto mb-2">
              {user.email?.[0]?.toUpperCase()}
            </div>
          )}
          <button onClick={onLogout}
            className="flex items-center gap-2 text-neutral-500 hover:text-red-400 text-xs transition">
            <LogOut size={14} /> 登出
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8">
        {tab === 'consult' && <ConsultationsTab user={user} />}
        {tab === 'home' && <HomeSettingsTab user={user} />}
        {tab === 'b2b' && <B2BSettingsTab user={user} />}
        {tab === 'tours' && <ToursTab user={user} />}
        {tab === 'mainland' && <MainlandTab user={user} />}
        {tab === 'dprk' && <DprkNewsTab user={user} />}
        {tab === 'images' && <ImagesTab user={user} />}
        {tab === 'footer' && <FooterSettingsTab user={user} />}
        {tab === 'logs' && <ActivityLogTab />}
      </main>
    </div>
  );
}
