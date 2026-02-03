"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated, logout } from "@/lib/auth";

interface TableSchema {
  cid: number;
  name: string;
  type: string;
  notnull: number;
  default_value: string | null;
  pk: number;
}

interface QueryResult {
  columns: string[];
  rows: (string | number | null)[][];
  row_count: number;
}

export default function QueryPage() {
  const router = useRouter();
  const [tables, setTables] = useState<string[]>([]);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [tableSchema, setTableSchema] = useState<TableSchema[]>([]);
  const [query, setQuery] = useState<string>("");
  const [result, setResult] = useState<QueryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeMenu, setActiveMenu] = useState("query");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [tableListOpen, setTableListOpen] = useState(true);

  // 인증 체크
  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/login");
    }
  }, [router]);

  // 테이블 목록 로드
  useEffect(() => {
    fetchTables();
  }, []);

  const fetchTables = async () => {
    try {
      const res = await fetch("/api/query/tables");
      const data = await res.json();
      setTables(data.tables || []);
    } catch (err) {
      console.error("Failed to fetch tables:", err);
    }
  };

  const fetchTableSchema = async (tableName: string) => {
    try {
      const res = await fetch(`/api/query/tables/${tableName}/schema`);
      const data = await res.json();
      setTableSchema(data.columns || []);
      setSelectedTable(tableName);
      setQuery(`SELECT * FROM ${tableName} LIMIT 100`);
    } catch (err) {
      console.error("Failed to fetch schema:", err);
    }
  };

  const executeQuery = async () => {
    if (!query.trim()) {
      setError("쿼리를 입력해주세요.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/query/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: query.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.detail || "쿼리 실행 중 오류가 발생했습니다.");
      } else {
        setResult(data);
      }
    } catch (err) {
      setError("서버 연결에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-100">
      {/* 상단 헤더 */}
      <header className="bg-blue-700 text-white shadow-lg">
        <div className="flex items-center justify-between px-3 sm:px-4 py-3">
          <div className="flex items-center space-x-3">
            {/* 모바일 메뉴 버튼 */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-1 rounded hover:bg-blue-800"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <h1 className="text-lg sm:text-xl font-bold tracking-wide">BLUEMAX</h1>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-4">
            <span className="text-xs sm:text-sm hidden sm:inline">DB Query Tool</span>
            <button
              onClick={logout}
              className="text-xs sm:text-sm bg-red-600 px-2 sm:px-3 py-1 rounded hover:bg-red-700 transition"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* 왼쪽 사이드바 - 반응형 */}
        <aside
          className={`
            fixed lg:relative inset-y-0 left-0 z-40
            w-28 bg-blue-900 flex flex-col py-4 space-y-2
            transform transition-transform duration-300 ease-in-out
            ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
            lg:translate-x-0
            top-[52px] lg:top-0
          `}
        >
          <button
            onClick={() => { router.push("/dashboard"); setSidebarOpen(false); }}
            className="px-4 py-3 text-left text-white text-sm font-medium transition hover:bg-blue-800"
          >
            대시보드
          </button>
          <button
            onClick={() => { router.push("/attacks"); setSidebarOpen(false); }}
            className="px-4 py-3 text-left text-white text-sm font-medium transition hover:bg-blue-800"
          >
            공격 탐지
          </button>
          <button
            onClick={() => { router.push("/attacks2"); setSidebarOpen(false); }}
            className="px-4 py-3 text-left text-white text-sm font-medium transition hover:bg-blue-800"
          >
            공격 탐지2
          </button>
          <button
            onClick={() => { router.push("/idc"); setSidebarOpen(false); }}
            className="px-4 py-3 text-left text-white text-sm font-medium transition hover:bg-blue-800"
          >
            Rack
          </button>
          <button
            onClick={() => { setActiveMenu("query"); setSidebarOpen(false); }}
            className={`px-4 py-3 text-left text-white text-sm font-medium transition ${activeMenu === "query" ? "bg-blue-700" : "hover:bg-blue-800"}`}
          >
            쿼리
          </button>
          <button
            onClick={() => setActiveMenu("settings")}
            className={`px-4 py-3 text-left text-white text-sm font-medium transition ${activeMenu === "settings" ? "bg-blue-700" : "hover:bg-blue-800"}`}
          >
            설정
          </button>
        </aside>

        {/* 사이드바 오버레이 (모바일) */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* 메인 콘텐츠 */}
        <main className="flex-1 p-3 sm:p-4 lg:p-6 overflow-auto flex flex-col lg:flex-row gap-4 lg:gap-6">
          {/* 왼쪽: 테이블 리스트 - 반응형 */}
          <div className={`
            bg-white rounded-lg shadow-md p-3 sm:p-4
            w-full lg:w-64 xl:w-72
            ${tableListOpen ? "" : "lg:w-auto"}
            flex-shrink-0
          `}>
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <h2 className="text-base sm:text-lg font-semibold text-gray-800">테이블 목록</h2>
              <button
                onClick={() => setTableListOpen(!tableListOpen)}
                className="lg:hidden p-1 text-gray-500 hover:text-gray-700"
              >
                <svg
                  className={`w-5 h-5 transition-transform ${tableListOpen ? "rotate-180" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            </div>

            <div className={`${tableListOpen ? "" : "hidden lg:block"}`}>
              {/* 테이블 버튼들 - 모바일에서는 가로 스크롤 */}
              <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible pb-2 lg:pb-0">
                {tables.map((table) => (
                  <button
                    key={table}
                    onClick={() => fetchTableSchema(table)}
                    className={`
                      flex-shrink-0 lg:flex-shrink
                      px-3 py-2 rounded transition text-sm
                      ${selectedTable === table
                        ? "bg-blue-100 text-blue-700 font-medium"
                        : "bg-gray-50 lg:bg-transparent hover:bg-gray-100 text-gray-700"
                      }
                    `}
                  >
                    {table}
                  </button>
                ))}
                {tables.length === 0 && (
                  <span className="text-gray-500 text-sm">테이블이 없습니다.</span>
                )}
              </div>

              {/* 선택된 테이블 스키마 */}
              {selectedTable && tableSchema.length > 0 && (
                <div className="mt-4 lg:mt-6">
                  <h3 className="text-sm sm:text-md font-semibold text-gray-700 mb-2">
                    {selectedTable} 스키마
                  </h3>
                  <div className="text-xs space-y-1 max-h-40 lg:max-h-60 overflow-y-auto">
                    {tableSchema.map((col) => (
                      <div
                        key={col.cid}
                        className="flex justify-between px-2 py-1 bg-gray-50 rounded"
                      >
                        <span className={col.pk ? "font-bold text-blue-600" : ""}>
                          {col.name}
                        </span>
                        <span className="text-gray-500 ml-2">{col.type}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 오른쪽: 쿼리 입력 및 결과 */}
          <div className="flex-1 flex flex-col gap-3 sm:gap-4 min-w-0">
            {/* 쿼리 입력 영역 */}
            <div className="bg-white rounded-lg shadow-md p-3 sm:p-4">
              <h2 className="text-base sm:text-lg font-semibold text-gray-800 mb-3 sm:mb-4">SQL 쿼리</h2>
              <textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="SELECT * FROM users LIMIT 10"
                className="w-full h-24 sm:h-32 p-2 sm:p-3 border border-gray-300 rounded-md font-mono text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
              />
              <div className="flex justify-end mt-3 sm:mt-4">
                <button
                  onClick={executeQuery}
                  disabled={loading}
                  className="px-4 sm:px-6 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  {loading ? "실행 중..." : "조회"}
                </button>
              </div>
            </div>

            {/* 에러 메시지 */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-3 sm:px-4 py-2 sm:py-3 rounded-md text-sm">
                {error}
              </div>
            )}

            {/* 결과 영역 */}
            {result && (
              <div className="bg-white rounded-lg shadow-md p-3 sm:p-4 flex-1 min-h-[200px] flex flex-col">
                <div className="flex justify-between items-center mb-3 sm:mb-4">
                  <h2 className="text-base sm:text-lg font-semibold text-gray-800">결과</h2>
                  <span className="text-xs sm:text-sm text-gray-500">
                    {result.row_count}개 행
                  </span>
                </div>

                {result.rows.length > 0 ? (
                  <div className="flex-1 overflow-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50 sticky top-0">
                        <tr>
                          {result.columns.map((col, idx) => (
                            <th
                              key={idx}
                              className="px-2 sm:px-4 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap"
                            >
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {result.rows.map((row, rowIdx) => (
                          <tr key={rowIdx} className="hover:bg-gray-50">
                            {row.map((cell, cellIdx) => (
                              <td
                                key={cellIdx}
                                className="px-2 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm text-gray-700 whitespace-nowrap max-w-[200px] truncate"
                                title={cell !== null ? String(cell) : "NULL"}
                              >
                                {cell === null ? (
                                  <span className="text-gray-400 italic">NULL</span>
                                ) : (
                                  String(cell)
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8 text-sm">
                    결과가 없습니다.
                  </p>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
