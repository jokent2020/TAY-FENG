import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, limit, addDoc, where } from 'firebase/firestore';
import { db } from '../firebase.js';
import { History, User, Clock, Info, ShieldCheck, Activity, Send, Calendar, Filter } from 'lucide-react';

export default function ActivityLogTab({ user }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('today'); // today, week, month, all

  useEffect(() => {
    setLoading(true);
    let since = 0;
    const now = Date.now();
    
    if (range === 'today') since = now - 24 * 60 * 60 * 1000;
    else if (range === 'week') since = now - 7 * 24 * 60 * 60 * 1000;
    else if (range === 'month') since = now - 30 * 24 * 60 * 60 * 1000;

    let q;
    if (range === 'all') {
      q = query(collection(db, 'activity_logs'), orderBy('createdAt', 'desc'), limit(100));
    } else {
      q = query(
        collection(db, 'activity_logs'),
        where('createdAt', '>=', since),
        orderBy('createdAt', 'desc')
      );
    }
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLogs(snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })));
      setLoading(false);
    }, (error) => {
      console.error("Error fetching logs:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [range]);

  const getActionStyle = (action) => {
    switch (action) {
      case '刪除圖片':
      case '刪除行程':
      case '刪除地區':
      case '刪除消息':
      case '刪除諮詢':
        return 'bg-red-500/10 text-red-400 border-red-500/20';
      case '部署前端':
      case '發佈行程':
      case '發佈消息':
      case '更新狀態':
        return 'bg-green-500/10 text-green-400 border-green-500/20';
      case '批量上傳':
      case '上傳圖片':
      case '新增行程':
      case '新增地區':
      case '系統測試':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      default:
        return 'bg-neutral-500/10 text-neutral-400 border-neutral-500/20';
    }
  };

  return (
    <div className="animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-serif text-white mb-2 tracking-widest flex items-center gap-3">
            <History className="text-amber-500" /> 系統操作記錄
          </h2>
          <p className="text-neutral-500 text-xs tracking-widest">追蹤全站管理員的所有變更與更新行為</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-neutral-900 border border-neutral-800 rounded-lg p-1 mr-2">
            {[
              { id: 'today', label: '今日' },
              { id: 'week', label: '近一週' },
              { id: 'month', label: '近一月' },
              { id: 'all', label: '顯示 100 筆' },
            ].map(b => (
              <button
                key={b.id}
                onClick={() => setRange(b.id)}
                className={`px-4 py-1.5 rounded-md text-[11px] transition-all tracking-widest ${
                  range === b.id 
                    ? 'bg-amber-500 text-black font-bold' 
                    : 'text-neutral-500 hover:text-white'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-neutral-900/50 border border-neutral-800 rounded-2xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-neutral-800/50 text-neutral-500 border-b border-neutral-800">
                <th className="px-8 py-5 text-xs font-medium uppercase tracking-widest">時間</th>
                <th className="px-8 py-5 text-xs font-medium uppercase tracking-widest">操作者</th>
                <th className="px-8 py-5 text-xs font-medium uppercase tracking-widest">動作</th>
                <th className="px-8 py-5 text-xs font-medium uppercase tracking-widest">分頁</th>
                <th className="px-8 py-5 text-xs font-medium uppercase tracking-widest">詳細內容</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/50">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-neutral-800/20 transition group">
                  <td className="px-8 py-6 text-sm">
                    <div className="flex flex-col font-mono">
                      <span className="text-neutral-300">
                        {new Date(log.createdAt).toLocaleDateString('zh-TW', { month: '2-digit', day: '2-digit' })}
                      </span>
                      <span className="text-[11px] text-neutral-600">
                        {new Date(log.createdAt).toLocaleTimeString('zh-TW', { hour12: false, hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-neutral-800 border border-neutral-700 flex items-center justify-center text-amber-500 font-bold text-xs uppercase">
                        {log.userEmail?.[0]}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm text-neutral-300">{log.userEmail?.split('@')[0]}</span>
                        <span className="text-[10px] text-neutral-600 font-mono">{log.userEmail}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold border ${getActionStyle(log.action)}`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-8 py-6">
                    <span className="text-neutral-500 text-xs">{log.tab || '系統'}</span>
                  </td>
                  <td className="px-8 py-6">
                    <p className="text-neutral-400 text-sm leading-relaxed max-w-md">
                      {log.details}
                    </p>
                  </td>
                </tr>
              ))}
              
              {logs.length === 0 && !loading && (
                <tr>
                  <td colSpan="5" className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center gap-4 text-neutral-600">
                      <ShieldCheck size={48} className="opacity-20" />
                      <p className="text-sm">目前尚無操作記錄</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      
      <div className="mt-6 flex items-center gap-2 text-neutral-600 text-[10px] uppercase tracking-widest justify-end px-4">
        <Info size={12} />
        僅顯示最近 50 筆變更記錄
      </div>
    </div>
  );
}
