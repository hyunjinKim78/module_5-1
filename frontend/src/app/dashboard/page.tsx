"use client";

import { useState, useEffect, DragEvent } from "react";
import { useRouter } from "next/navigation";
import { getToken, isAuthenticated, logout } from "@/lib/auth";
import { getMe, UserResponse } from "@/lib/api/auth";

// 위젯 타입 정의
interface Widget {
  id: string;
  type: string;
  title: string;
  size: "small" | "medium" | "large";
}

// 사용 가능한 위젯 목록
const AVAILABLE_WIDGETS: Widget[] = [
  { id: "firewall", type: "firewall", title: "Firewall Summary", size: "large" },
  { id: "connections", type: "connections", title: "Connection Info", size: "large" },
  { id: "traffic", type: "traffic", title: "Traffic Stats", size: "medium" },
  { id: "system", type: "system", title: "System Status", size: "small" },
  { id: "users", type: "users", title: "Active Users", size: "small" },
  { id: "alerts", type: "alerts", title: "Recent Alerts", size: "medium" },
];

// 위젯 컴포넌트들
const FirewallWidget = () => (
  <div className="flex items-center justify-center space-x-2 py-4">
    <div className="flex flex-col items-center">
      <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
        <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
        </svg>
      </div>
      <span className="text-xs mt-1">Inbound</span>
    </div>
    <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
    </svg>
    <div className="flex flex-col items-center">
      <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
        <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
        </svg>
      </div>
      <span className="text-xs mt-1">Firewall</span>
    </div>
    <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
    </svg>
    <div className="flex flex-col items-center">
      <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
        <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      </div>
      <span className="text-xs mt-1">Security</span>
    </div>
    <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
    </svg>
    <div className="flex flex-col items-center">
      <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
        <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
        </svg>
      </div>
      <span className="text-xs mt-1">Outbound</span>
    </div>
  </div>
);

const ConnectionsWidget = () => (
  <div className="overflow-x-auto">
    <table className="min-w-full text-sm">
      <thead className="bg-gray-50">
        <tr>
          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Action</th>
          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Source</th>
          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Port</th>
          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Status</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-200">
        <tr><td className="px-3 py-2"><span className="px-2 py-0.5 text-xs bg-green-100 text-green-800 rounded">ALLOW</span></td><td className="px-3 py-2 text-gray-600">192.168.1.100</td><td className="px-3 py-2 text-gray-600">443</td><td className="px-3 py-2"><span className="px-2 py-0.5 text-xs bg-blue-100 text-blue-800 rounded">Active</span></td></tr>
        <tr><td className="px-3 py-2"><span className="px-2 py-0.5 text-xs bg-red-100 text-red-800 rounded">BLOCK</span></td><td className="px-3 py-2 text-gray-600">203.45.67.89</td><td className="px-3 py-2 text-gray-600">22</td><td className="px-3 py-2"><span className="px-2 py-0.5 text-xs bg-gray-100 text-gray-800 rounded">Blocked</span></td></tr>
      </tbody>
    </table>
  </div>
);

const TrafficWidget = () => (
  <div className="space-y-3">
    <div className="flex justify-between items-center">
      <span className="text-sm text-gray-600">Inbound</span>
      <span className="text-sm font-medium">1.2 GB/s</span>
    </div>
    <div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-green-500 h-2 rounded-full" style={{width: "65%"}}></div></div>
    <div className="flex justify-between items-center">
      <span className="text-sm text-gray-600">Outbound</span>
      <span className="text-sm font-medium">0.8 GB/s</span>
    </div>
    <div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-blue-500 h-2 rounded-full" style={{width: "45%"}}></div></div>
  </div>
);

const SystemWidget = () => (
  <div className="space-y-2">
    <div className="flex justify-between"><span className="text-sm text-gray-600">CPU</span><span className="text-sm font-medium text-green-600">32%</span></div>
    <div className="flex justify-between"><span className="text-sm text-gray-600">Memory</span><span className="text-sm font-medium text-yellow-600">68%</span></div>
    <div className="flex justify-between"><span className="text-sm text-gray-600">Disk</span><span className="text-sm font-medium text-green-600">45%</span></div>
  </div>
);

const UsersWidget = () => (
  <div className="text-center">
    <div className="text-3xl font-bold text-blue-600">24</div>
    <div className="text-sm text-gray-500">Active Users</div>
    <div className="text-xs text-green-500 mt-1">+3 from yesterday</div>
  </div>
);

const AlertsWidget = () => (
  <div className="space-y-2">
    <div className="flex items-center space-x-2 p-2 bg-red-50 rounded">
      <span className="w-2 h-2 bg-red-500 rounded-full"></span>
      <span className="text-sm text-red-700">High CPU usage detected</span>
    </div>
    <div className="flex items-center space-x-2 p-2 bg-yellow-50 rounded">
      <span className="w-2 h-2 bg-yellow-500 rounded-full"></span>
      <span className="text-sm text-yellow-700">5 failed login attempts</span>
    </div>
  </div>
);

const widgetComponents: Record<string, React.FC> = {
  firewall: FirewallWidget,
  connections: ConnectionsWidget,
  traffic: TrafficWidget,
  system: SystemWidget,
  users: UsersWidget,
  alerts: AlertsWidget,
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [dashboardWidgets, setDashboardWidgets] = useState<Widget[]>([]);
  const [draggedWidget, setDraggedWidget] = useState<Widget | null>(null);

  // 인증 체크 및 사용자 정보 로드
  useEffect(() => {
    const checkAuth = async () => {
      if (!isAuthenticated()) {
        router.push("/login");
        return;
      }
      const token = getToken();
      if (token) {
        try {
          const userData = await getMe(token);
          setUser(userData);
        } catch (error) {
          logout();
        }
      }
      setLoading(false);
    };
    checkAuth();
  }, [router]);

  // localStorage에서 위젯 레이아웃 로드
  useEffect(() => {
    const saved = localStorage.getItem("dashboard_widgets");
    if (saved) {
      setDashboardWidgets(JSON.parse(saved));
    } else {
      // 기본 위젯
      setDashboardWidgets([
        { id: "firewall-1", type: "firewall", title: "Firewall Summary", size: "large" },
        { id: "connections-1", type: "connections", title: "Connection Info", size: "large" },
      ]);
    }
  }, []);

  // 위젯 레이아웃 저장
  const saveLayout = (widgets: Widget[]) => {
    setDashboardWidgets(widgets);
    localStorage.setItem("dashboard_widgets", JSON.stringify(widgets));
  };

  // 드래그 시작
  const handleDragStart = (e: DragEvent, widget: Widget) => {
    setDraggedWidget(widget);
    e.dataTransfer.effectAllowed = "copy";
  };

  // 드롭 영역에 드래그 오버
  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  };

  // 드롭
  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    if (draggedWidget) {
      const newWidget = {
        ...draggedWidget,
        id: `${draggedWidget.type}-${Date.now()}`,
      };
      saveLayout([...dashboardWidgets, newWidget]);
    }
    setDraggedWidget(null);
  };

  // 위젯 삭제
  const removeWidget = (widgetId: string) => {
    saveLayout(dashboardWidgets.filter((w) => w.id !== widgetId));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-100">
      {/* 상단 헤더 */}
      <header className="bg-blue-700 text-white shadow-lg">
        <div className="flex items-center justify-between px-4 py-3">
          <h1 className="text-xl font-bold">BLUEMAX</h1>
          <div className="flex items-center space-x-3">
            {/* 편집 모드 토글 */}
            <button
              onClick={() => setEditMode(!editMode)}
              className={`px-4 py-2 rounded-md font-medium transition ${
                editMode
                  ? "bg-yellow-500 hover:bg-yellow-600"
                  : "bg-blue-600 hover:bg-blue-800"
              }`}
            >
              {editMode ? "편집 완료" : "편집 모드"}
            </button>
            <span className="text-sm">{user?.username || user?.email}</span>
            <button
              onClick={logout}
              className="text-sm bg-red-600 px-3 py-1 rounded hover:bg-red-700"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* 사이드바 */}
        <aside className="w-28 bg-blue-900 flex flex-col py-4 space-y-2 flex-shrink-0">
          <button className="px-4 py-3 text-left text-white text-sm font-medium bg-blue-700">
            대시보드
          </button>
          <button
            onClick={() => router.push("/attacks")}
            className="px-4 py-3 text-left text-white text-sm font-medium hover:bg-blue-800"
          >
            공격 탐지
          </button>
          <button
            onClick={() => router.push("/attacks2")}
            className="px-4 py-3 text-left text-white text-sm font-medium hover:bg-blue-800"
          >
            공격 탐지2
          </button>
          <button
            onClick={() => router.push("/idc")}
            className="px-4 py-3 text-left text-white text-sm font-medium hover:bg-blue-800"
          >
            Rack
          </button>
          <button
            onClick={() => router.push("/query")}
            className="px-4 py-3 text-left text-white text-sm font-medium hover:bg-blue-800"
          >
            쿼리
          </button>
          <button className="px-4 py-3 text-left text-white text-sm font-medium hover:bg-blue-800">
            설정
          </button>
        </aside>

        {/* 편집 모드: 위젯 목록 패널 */}
        {editMode && (
          <aside className="w-64 bg-white border-r shadow-lg p-4 flex-shrink-0 overflow-y-auto">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">위젯 목록</h2>
            <p className="text-xs text-gray-500 mb-4">드래그하여 대시보드에 추가하세요</p>
            <div className="space-y-3">
              {AVAILABLE_WIDGETS.map((widget) => (
                <div
                  key={widget.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, widget)}
                  className="p-3 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300 cursor-move hover:border-blue-400 hover:bg-blue-50 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-700">{widget.title}</span>
                    <span className={`text-xs px-2 py-0.5 rounded ${
                      widget.size === "small" ? "bg-green-100 text-green-700" :
                      widget.size === "medium" ? "bg-yellow-100 text-yellow-700" :
                      "bg-blue-100 text-blue-700"
                    }`}>
                      {widget.size}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        )}

        {/* 메인 대시보드 영역 */}
        <main
          className={`flex-1 p-6 overflow-auto ${editMode ? "bg-gray-200" : ""}`}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          {editMode && dashboardWidgets.length === 0 && (
            <div className="h-full flex items-center justify-center border-4 border-dashed border-gray-400 rounded-xl">
              <div className="text-center text-gray-500">
                <svg className="w-16 h-16 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                <p className="text-lg font-medium">위젯을 드래그하여 여기에 놓으세요</p>
              </div>
            </div>
          )}

          {/* 위젯 그리드 */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {dashboardWidgets.map((widget) => {
              const WidgetComponent = widgetComponents[widget.type];
              return (
                <div
                  key={widget.id}
                  className={`bg-white rounded-lg shadow-md p-4 relative ${
                    widget.size === "large" ? "md:col-span-2 xl:col-span-2" :
                    widget.size === "medium" ? "md:col-span-1" : ""
                  } ${editMode ? "ring-2 ring-blue-300" : ""}`}
                >
                  {/* 위젯 헤더 */}
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-gray-800">{widget.title}</h3>
                    {editMode && (
                      <button
                        onClick={() => removeWidget(widget.id)}
                        className="p-1 text-red-500 hover:bg-red-100 rounded"
                        title="위젯 삭제"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>
                  {/* 위젯 콘텐츠 */}
                  {WidgetComponent && <WidgetComponent />}
                </div>
              );
            })}
          </div>

          {/* 편집 모드 드롭 힌트 */}
          {editMode && dashboardWidgets.length > 0 && (
            <div className="mt-4 p-4 border-4 border-dashed border-gray-300 rounded-xl text-center text-gray-400">
              <p>여기에 위젯을 드롭하여 추가</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
