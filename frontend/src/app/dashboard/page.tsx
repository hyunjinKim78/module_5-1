"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getToken, isAuthenticated, logout } from "@/lib/auth";
import { getMe, UserResponse } from "@/lib/api/auth";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeMenu, setActiveMenu] = useState("dashboard");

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
          console.error("Failed to fetch user:", error);
          logout();
        }
      }
      setLoading(false);
    };

    checkAuth();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-100">
      {/* 상단 헤더 (파란색 배경) */}
      <header className="bg-blue-700 text-white shadow-lg">
        <div className="flex items-center justify-between px-4 py-3">
          {/* 왼쪽: 로고 */}
          <div className="flex items-center space-x-4">
            <h1 className="text-xl font-bold tracking-wide">BLUEMAX</h1>
          </div>

          {/* 중앙: Dashboard 드롭다운 */}
          <div className="flex items-center">
            <div className="relative">
              <button className="flex items-center space-x-2 bg-blue-800 px-4 py-2 rounded-md hover:bg-blue-900 transition">
                <span className="font-medium">Dashboard</span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            </div>
          </div>

          {/* 오른쪽: 검색창 및 버튼들 */}
          <div className="flex items-center space-x-3">
            {/* 검색창 */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search..."
                className="bg-blue-800 text-white placeholder-blue-300 px-4 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 w-48"
              />
              <svg className="absolute right-3 top-2.5 w-5 h-5 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {/* Combined Settings 버튼 */}
            <button className="flex items-center space-x-2 bg-blue-600 px-3 py-2 rounded-md hover:bg-blue-800 transition">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span className="text-sm">Combined Settings</span>
            </button>

            {/* Log Viewer 버튼 */}
            <button className="flex items-center space-x-2 bg-blue-600 px-3 py-2 rounded-md hover:bg-blue-800 transition">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span className="text-sm">Log Viewer</span>
            </button>

            {/* User Admin 버튼 */}
            <button className="flex items-center space-x-2 bg-blue-600 px-3 py-2 rounded-md hover:bg-blue-800 transition">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
              <span className="text-sm">User Admin</span>
            </button>

            {/* 사용자 정보 및 로그아웃 */}
            <div className="flex items-center space-x-2 ml-4 pl-4 border-l border-blue-500">
              <span className="text-sm">{user?.username || user?.email}</span>
              <button
                onClick={logout}
                className="text-sm bg-red-600 px-3 py-1 rounded hover:bg-red-700 transition"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* 왼쪽 사이드바 (어두운 파란색) */}
        <aside className="w-16 bg-blue-900 flex flex-col items-center py-4 space-y-4">
          {/* Dashboard 아이콘 */}
          <button
            onClick={() => setActiveMenu("dashboard")}
            className={`p-3 rounded-lg transition ${activeMenu === "dashboard" ? "bg-blue-700" : "hover:bg-blue-800"}`}
            title="Dashboard"
          >
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            </svg>
          </button>

          {/* Settings 아이콘 */}
          <button
            onClick={() => setActiveMenu("settings")}
            className={`p-3 rounded-lg transition ${activeMenu === "settings" ? "bg-blue-700" : "hover:bg-blue-800"}`}
            title="Settings"
          >
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>

          {/* Users 아이콘 */}
          <button
            onClick={() => setActiveMenu("users")}
            className={`p-3 rounded-lg transition ${activeMenu === "users" ? "bg-blue-700" : "hover:bg-blue-800"}`}
            title="Users"
          >
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </button>

          {/* Network 아이콘 */}
          <button
            onClick={() => setActiveMenu("network")}
            className={`p-3 rounded-lg transition ${activeMenu === "network" ? "bg-blue-700" : "hover:bg-blue-800"}`}
            title="Network"
          >
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
            </svg>
          </button>

          {/* Security 아이콘 */}
          <button
            onClick={() => setActiveMenu("security")}
            className={`p-3 rounded-lg transition ${activeMenu === "security" ? "bg-blue-700" : "hover:bg-blue-800"}`}
            title="Security"
          >
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </button>
        </aside>

        {/* 메인 콘텐츠 영역 */}
        <main className="flex-1 p-6">
          {/* Firewall Summary 섹션 */}
          <section className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-6">Firewall Summary</h2>

            {/* 트래픽 플로우 다이어그램 */}
            <div className="flex items-center justify-center space-x-4 py-8">
              {/* Inbound Traffic */}
              <div className="flex flex-col items-center">
                <div className="w-20 h-20 bg-green-100 rounded-lg flex items-center justify-center mb-2">
                  <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                  </svg>
                </div>
                <span className="text-sm font-medium text-gray-600">Inbound Traffic</span>
                <span className="text-xs text-gray-400">External Sources</span>
              </div>

              {/* 화살표 */}
              <div className="flex items-center">
                <svg className="w-8 h-8 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </div>

              {/* Block Firewall */}
              <div className="flex flex-col items-center">
                <div className="w-20 h-20 bg-red-100 rounded-lg flex items-center justify-center mb-2">
                  <svg className="w-10 h-10 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 .768.293 1.536.879 2.121z" />
                  </svg>
                </div>
                <span className="text-sm font-medium text-gray-600">Block Firewall</span>
                <span className="text-xs text-gray-400">Threat Detection</span>
              </div>

              {/* 화살표 */}
              <div className="flex items-center">
                <svg className="w-8 h-8 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </div>

              {/* Security Zone */}
              <div className="flex flex-col items-center">
                <div className="w-20 h-20 bg-blue-100 rounded-lg flex items-center justify-center mb-2">
                  <svg className="w-10 h-10 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <span className="text-sm font-medium text-gray-600">Security Zone</span>
                <span className="text-xs text-gray-400">Policy Enforcement</span>
              </div>

              {/* 화살표 */}
              <div className="flex items-center">
                <svg className="w-8 h-8 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </div>

              {/* Outbound Traffic */}
              <div className="flex flex-col items-center">
                <div className="w-20 h-20 bg-yellow-100 rounded-lg flex items-center justify-center mb-2">
                  <svg className="w-10 h-10 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                  </svg>
                </div>
                <span className="text-sm font-medium text-gray-600">Outbound Traffic</span>
                <span className="text-xs text-gray-400">Internal Network</span>
              </div>
            </div>
          </section>

          {/* 중간 테이블 섹션 - Connection 정보 */}
          <section className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Connection Information</h2>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">No</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Source</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Destination</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Protocol</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Port</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  <tr>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">1</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded">ALLOW</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">192.168.1.100</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">10.0.0.50</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">TCP</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">443</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">Active</span>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">2</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded">BLOCK</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">203.45.67.89</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">10.0.0.10</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">TCP</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">22</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded">Blocked</span>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">3</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded">ALLOW</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">192.168.1.50</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">10.0.0.100</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">UDP</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">53</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">Active</span>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">4</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded">MONITOR</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">172.16.0.25</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">10.0.0.200</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">TCP</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">8080</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded">Monitoring</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* 하단 버튼 영역 */}
          <section className="flex justify-end space-x-3">
            <button className="px-6 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition font-medium">
              Cancel
            </button>
            <button className="px-6 py-2 bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200 transition font-medium">
              Refresh
            </button>
            <button className="px-6 py-2 bg-yellow-500 text-white rounded-md hover:bg-yellow-600 transition font-medium">
              Apply Change
            </button>
            <button className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition font-medium">
              Save
            </button>
          </section>
        </main>
      </div>
    </div>
  );
}
