"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated, logout } from "@/lib/auth";

// 공격 데이터 타입
interface AttackData {
  id: number;
  source: { lat: number; lng: number; country: string; ip: string };
  target: { lat: number; lng: number; country: string; ip: string };
  type: string;
  timestamp: Date;
}

// 국가명을 짧은 코드로 변환
const getShortCountryName = (fullName: string): string => {
  const countryMap: Record<string, string> = {
    "China": "CN", "Russia": "RU", "USA": "US", "North Korea": "NK",
    "Iran": "IR", "Brazil": "BR", "India": "IN", "Vietnam": "VN",
    "Indonesia": "ID", "Turkey": "TR", "Nigeria": "NG", "Ukraine": "UA",
    "Pakistan": "PK", "Bangladesh": "BD", "Thailand": "TH", "Philippines": "PH",
    "Argentina": "AR", "Mexico": "MX", "Egypt": "EG", "South Africa": "ZA",
    "Romania": "RO", "Poland": "PL", "South Korea": "KR", "Japan": "JP",
    "Germany": "DE", "UK": "UK", "France": "FR", "Netherlands": "NL",
    "Singapore": "SG", "Australia": "AU", "Canada": "CA", "Sweden": "SE",
    "Switzerland": "CH", "Ireland": "IE", "Hong Kong": "HK", "Taiwan": "TW",
  };
  const parts = fullName.split(", ");
  const country = parts[parts.length - 1] || fullName;
  return countryMap[country] || country.substring(0, 2).toUpperCase();
};

// 랜덤 IP 생성
const generateRandomIP = (): string => {
  return `${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
};

// 랜덤 공격 데이터 생성
const generateRandomAttacks = (count: number, startId: number = 0): AttackData[] => {
  const attackSources = [
    { name: "Beijing, China", lat: 39.9042, lng: 116.4074, weight: 3 },
    { name: "Shanghai, China", lat: 31.2304, lng: 121.4737, weight: 3 },
    { name: "Moscow, Russia", lat: 55.7558, lng: 37.6173, weight: 3 },
    { name: "St. Petersburg, Russia", lat: 59.9311, lng: 30.3609, weight: 2 },
    { name: "Pyongyang, North Korea", lat: 39.0392, lng: 125.7625, weight: 2 },
    { name: "Tehran, Iran", lat: 35.6892, lng: 51.3890, weight: 2 },
    { name: "São Paulo, Brazil", lat: -23.5505, lng: -46.6333, weight: 2 },
    { name: "Mumbai, India", lat: 19.0760, lng: 72.8777, weight: 2 },
    { name: "Lagos, Nigeria", lat: 6.5244, lng: 3.3792, weight: 1 },
    { name: "Jakarta, Indonesia", lat: -6.2088, lng: 106.8456, weight: 1 },
  ];

  const attackTargets = [
    { name: "New York, USA", lat: 40.7128, lng: -74.0060, weight: 3 },
    { name: "San Francisco, USA", lat: 37.7749, lng: -122.4194, weight: 3 },
    { name: "Seoul, South Korea", lat: 37.5665, lng: 126.9780, weight: 3 },
    { name: "Tokyo, Japan", lat: 35.6762, lng: 139.6503, weight: 3 },
    { name: "London, UK", lat: 51.5074, lng: -0.1278, weight: 2 },
    { name: "Berlin, Germany", lat: 52.5200, lng: 13.4050, weight: 2 },
    { name: "Sydney, Australia", lat: -33.8688, lng: 151.2093, weight: 2 },
    { name: "Singapore", lat: 1.3521, lng: 103.8198, weight: 2 },
    { name: "Toronto, Canada", lat: 43.6532, lng: -79.3832, weight: 1 },
    { name: "Paris, France", lat: 48.8566, lng: 2.3522, weight: 1 },
  ];

  const attackTypes = ["DDoS", "SQL Injection", "XSS", "Brute Force", "Malware", "Phishing", "Ransomware", "Zero-day"];

  const weightedSources: typeof attackSources = [];
  attackSources.forEach(source => {
    for (let i = 0; i < source.weight; i++) weightedSources.push(source);
  });

  const weightedTargets: typeof attackTargets = [];
  attackTargets.forEach(target => {
    for (let i = 0; i < target.weight; i++) weightedTargets.push(target);
  });

  return Array.from({ length: count }, (_, i) => {
    const source = weightedSources[Math.floor(Math.random() * weightedSources.length)];
    const target = weightedTargets[Math.floor(Math.random() * weightedTargets.length)];

    return {
      id: startId + i,
      source: {
        lat: source.lat + (Math.random() - 0.5) * 2,
        lng: source.lng + (Math.random() - 0.5) * 2,
        country: source.name,
        ip: generateRandomIP(),
      },
      target: {
        lat: target.lat + (Math.random() - 0.5) * 2,
        lng: target.lng + (Math.random() - 0.5) * 2,
        country: target.name,
        ip: generateRandomIP(),
      },
      type: attackTypes[Math.floor(Math.random() * attackTypes.length)],
      timestamp: new Date(),
    };
  });
};

export default function Attacks2Page() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const [attacks, setAttacks] = useState<AttackData[]>([]);
  const [selectedAttack, setSelectedAttack] = useState<AttackData | null>(null);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const animationRef = useRef<number>(0);
  const attackAnimationsRef = useRef<Map<number, { progress: number; speed: number }>>(new Map());
  const nextIdRef = useRef(0);

  // TOP5 공격 국가 계산
  const top5Countries = useMemo(() => {
    const countryCount: Record<string, number> = {};
    attacks.forEach((attack) => {
      countryCount[attack.source.country] = (countryCount[attack.source.country] || 0) + 1;
    });
    return Object.entries(countryCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([country, count]) => ({ country, count }));
  }, [attacks]);

  // TOP3 공격받는 타겟 계산
  const top3Targets = useMemo(() => {
    const targetCount: Record<string, { count: number; lat: number; lng: number }> = {};
    attacks.forEach((attack) => {
      const key = attack.target.country;
      if (!targetCount[key]) {
        targetCount[key] = { count: 0, lat: attack.target.lat, lng: attack.target.lng };
      }
      targetCount[key].count++;
    });
    return Object.entries(targetCount)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 3)
      .map(([country, data]) => ({ country, ...data }));
  }, [attacks]);

  // 인증 체크
  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/login");
    }
  }, [router]);

  // canvas 컨테이너에서 wheel 이벤트 시 페이지 스크롤 방지
  useEffect(() => {
    const container = canvasContainerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
    };

    container.addEventListener("wheel", handleWheel, { passive: false });

    return () => {
      container.removeEventListener("wheel", handleWheel);
    };
  }, []);

  // 초기 공격 데이터 생성
  useEffect(() => {
    const initialAttacks = generateRandomAttacks(30, 0);
    nextIdRef.current = 30;
    setAttacks(initialAttacks);

    initialAttacks.forEach(attack => {
      attackAnimationsRef.current.set(attack.id, {
        progress: Math.random(),
        speed: 0.005 + Math.random() * 0.005,
      });
    });
  }, []);

  // 새 공격 추가
  useEffect(() => {
    const interval = setInterval(() => {
      const newAttack = generateRandomAttacks(1, nextIdRef.current)[0];
      nextIdRef.current += 1;

      attackAnimationsRef.current.set(newAttack.id, {
        progress: 0,
        speed: 0.005 + Math.random() * 0.005,
      });

      setAttacks(prev => {
        const updated = [...prev, newAttack].slice(-50);
        // 오래된 공격 애니메이션 정리
        const ids = new Set(updated.map(a => a.id));
        attackAnimationsRef.current.forEach((_, key) => {
          if (!ids.has(key)) attackAnimationsRef.current.delete(key);
        });
        return updated;
      });
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  // 위도/경도를 캔버스 좌표로 변환
  const latLngToXY = (lat: number, lng: number, width: number, height: number) => {
    const x = ((lng + 180) / 360) * width;
    const y = ((90 - lat) / 180) * height;
    return { x, y };
  };

  // 캔버스 렌더링
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = "https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Equirectangular-projection.jpg/1200px-Equirectangular-projection.jpg";

    img.onload = () => {
      const render = () => {
        const width = canvas.width;
        const height = canvas.height;

        // 배경 지도 그리기
        ctx.drawImage(img, 0, 0, width, height);

        // 반투명 오버레이
        ctx.fillStyle = "rgba(0, 10, 30, 0.4)";
        ctx.fillRect(0, 0, width, height);

        // TOP3 타겟 표시 (빨강, 주황, 노랑)
        const targetColors = ["#ff0000", "#ff8800", "#ffff00"];
        top3Targets.forEach((target, index) => {
          const pos = latLngToXY(target.lat, target.lng, width, height);
          const radius = 20 - index * 4;
          const alpha = 0.3 + Math.sin(Date.now() / 300 + index) * 0.2;

          ctx.beginPath();
          ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = targetColors[index] + Math.floor(alpha * 255).toString(16).padStart(2, "0");
          ctx.fill();

          // 펄스 효과
          const pulseRadius = radius + (Date.now() / 50 + index * 20) % 30;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, pulseRadius, 0, Math.PI * 2);
          ctx.strokeStyle = targetColors[index] + "44";
          ctx.lineWidth = 2;
          ctx.stroke();
        });

        // 공격 경로 그리기
        attacks.slice(-20).forEach(attack => {
          const anim = attackAnimationsRef.current.get(attack.id);
          if (!anim) return;

          const sourcePos = latLngToXY(attack.source.lat, attack.source.lng, width, height);
          const targetPos = latLngToXY(attack.target.lat, attack.target.lng, width, height);

          // 공격 유형별 색상
          const attackColors: Record<string, string> = {
            "DDoS": "#ff0080",
            "SQL Injection": "#ff8000",
            "XSS": "#80ff00",
            "Brute Force": "#ffff00",
            "Malware": "#ff0000",
            "Phishing": "#8000ff",
            "Ransomware": "#00ffff",
            "Zero-day": "#ff00ff",
          };
          const color = attackColors[attack.type] || "#ffffff";

          // 경로 선 (곡선)
          const midX = (sourcePos.x + targetPos.x) / 2;
          const midY = Math.min(sourcePos.y, targetPos.y) - 50;

          ctx.beginPath();
          ctx.moveTo(sourcePos.x, sourcePos.y);
          ctx.quadraticCurveTo(midX, midY, targetPos.x, targetPos.y);
          ctx.strokeStyle = color + "33";
          ctx.lineWidth = 1;
          ctx.stroke();

          // 공격 진행 위치 계산
          const t = anim.progress;
          const attackX = (1 - t) * (1 - t) * sourcePos.x + 2 * (1 - t) * t * midX + t * t * targetPos.x;
          const attackY = (1 - t) * (1 - t) * sourcePos.y + 2 * (1 - t) * t * midY + t * t * targetPos.y;

          // 공격 포인트
          ctx.beginPath();
          ctx.arc(attackX, attackY, 4, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();

          // 트레일
          for (let i = 1; i <= 5; i++) {
            const trailT = Math.max(0, t - i * 0.03);
            const trailX = (1 - trailT) * (1 - trailT) * sourcePos.x + 2 * (1 - trailT) * trailT * midX + trailT * trailT * targetPos.x;
            const trailY = (1 - trailT) * (1 - trailT) * sourcePos.y + 2 * (1 - trailT) * trailT * midY + trailT * trailT * targetPos.y;
            ctx.beginPath();
            ctx.arc(trailX, trailY, 3 - i * 0.4, 0, Math.PI * 2);
            ctx.fillStyle = color + Math.floor((1 - i / 5) * 200).toString(16).padStart(2, "0");
            ctx.fill();
          }

          // 시작점 (공격 지점)
          ctx.beginPath();
          ctx.arc(sourcePos.x, sourcePos.y, 5, 0, Math.PI * 2);
          ctx.fillStyle = "#ff4444";
          ctx.fill();

          // 끝점 (타겟 지점)
          ctx.beginPath();
          ctx.arc(targetPos.x, targetPos.y, 5, 0, Math.PI * 2);
          ctx.fillStyle = "#4488ff";
          ctx.fill();

          // 라벨 그리기
          const drawLabel = (text: string, x: number, y: number, isHovered: boolean) => {
            const padding = 4;
            ctx.font = "bold 10px Arial";
            const textWidth = ctx.measureText(text).width;

            // 배경
            ctx.fillStyle = isHovered ? "#39FF14" : "rgba(0, 0, 0, 0.8)";
            ctx.beginPath();
            ctx.roundRect(x - textWidth / 2 - padding, y - 8 - padding, textWidth + padding * 2, 16 + padding, 4);
            ctx.fill();

            // 텍스트
            ctx.fillStyle = isHovered ? "#000000" : "#ffffff";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(text, x, y);
          };

          const sourceCode = getShortCountryName(attack.source.country);
          const targetCode = getShortCountryName(attack.target.country);
          drawLabel(sourceCode, sourcePos.x, sourcePos.y - 15, hoveredLabel === `src-${attack.id}`);
          drawLabel(targetCode, targetPos.x, targetPos.y - 15, hoveredLabel === `tgt-${attack.id}`);

          // 애니메이션 업데이트
          anim.progress += anim.speed;
          if (anim.progress > 1) anim.progress = 0;
        });

        animationRef.current = requestAnimationFrame(render);
      };

      render();
    };

    return () => {
      cancelAnimationFrame(animationRef.current);
    };
  }, [attacks, top3Targets, hoveredLabel]);

  // 캔버스 리사이즈
  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        const container = canvasRef.current.parentElement;
        if (container) {
          canvasRef.current.width = container.clientWidth;
          canvasRef.current.height = container.clientHeight;
        }
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-gray-900">
      {/* 상단 헤더 */}
      <header className="bg-blue-700 text-white shadow-lg">
        <div className="flex items-center justify-between px-4 py-3">
          <h1 className="text-xl font-bold">BLUEMAX</h1>
          <div className="flex items-center space-x-3">
            <span className="text-sm text-blue-200">Attack Detection (2D)</span>
            <button onClick={logout} className="text-sm bg-red-600 px-3 py-1 rounded hover:bg-red-700">
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* 사이드바 */}
        <aside className="w-28 bg-blue-900 flex flex-col py-4 space-y-2 flex-shrink-0">
          <button onClick={() => router.push("/dashboard")} className="px-4 py-3 text-left text-white text-sm font-medium hover:bg-blue-800">
            대시보드
          </button>
          <button onClick={() => router.push("/attacks")} className="px-4 py-3 text-left text-white text-sm font-medium hover:bg-blue-800">
            공격 탐지
          </button>
          <button className="px-4 py-3 text-left text-white text-sm font-medium bg-blue-700">공격 탐지2</button>
          <button onClick={() => router.push("/idc")} className="px-4 py-3 text-left text-white text-sm font-medium hover:bg-blue-800">
            Rack
          </button>
          <button onClick={() => router.push("/query")} className="px-4 py-3 text-left text-white text-sm font-medium hover:bg-blue-800">
            쿼리
          </button>
          <button className="px-4 py-3 text-left text-white text-sm font-medium hover:bg-blue-800">설정</button>
        </aside>

        {/* 메인 콘텐츠 */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* TOP 대시보드 */}
          <div className="bg-gray-800 border-b border-gray-700 p-4">
            <div className="flex gap-4">
              {/* TOP5 공격 국가 */}
              <div className="flex-1 bg-gray-900 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-gray-400 mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
                  TOP 5 Attack Sources
                </h3>
                <div className="space-y-2">
                  {top5Countries.map((item, index) => (
                    <div key={item.country} className="flex items-center gap-3">
                      <span className={`w-6 h-6 flex items-center justify-center rounded text-xs font-bold ${
                        index === 0 ? "bg-red-500 text-white" :
                        index === 1 ? "bg-orange-500 text-white" :
                        index === 2 ? "bg-yellow-500 text-black" :
                        "bg-gray-600 text-white"
                      }`}>
                        {index + 1}
                      </span>
                      <div className="flex-1">
                        <div className="flex justify-between items-center">
                          <span className="text-white text-sm font-medium truncate">{item.country}</span>
                          <span className="text-red-400 text-sm font-bold">{item.count}</span>
                        </div>
                        <div className="w-full bg-gray-700 rounded-full h-1.5 mt-1">
                          <div
                            className={`h-1.5 rounded-full transition-all duration-500 ${
                              index === 0 ? "bg-red-500" :
                              index === 1 ? "bg-orange-500" :
                              index === 2 ? "bg-yellow-500" :
                              "bg-gray-500"
                            }`}
                            style={{ width: `${(item.count / (top5Countries[0]?.count || 1)) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* TOP3 피격 지역 */}
              <div className="w-64 bg-gray-900 rounded-lg p-4 border-2 border-red-500/50">
                <h3 className="text-sm font-semibold text-gray-400 mb-3 flex items-center gap-2">
                  <span className="w-3 h-3 bg-red-500 rounded-full animate-ping"></span>
                  <span className="text-red-400">TOP 3 TARGETS</span>
                </h3>
                <div className="space-y-2">
                  {top3Targets.map((target, index) => (
                    <div key={target.country} className="flex items-center gap-2">
                      <span className={`w-4 h-4 rounded-full animate-pulse ${
                        index === 0 ? "bg-red-500" :
                        index === 1 ? "bg-orange-500" :
                        "bg-yellow-500"
                      }`}></span>
                      <div className="flex-1 truncate">
                        <span className={`text-sm font-medium ${
                          index === 0 ? "text-red-400" :
                          index === 1 ? "text-orange-400" :
                          "text-yellow-400"
                        }`}>
                          {target.country}
                        </span>
                      </div>
                      <span className={`text-sm font-bold ${
                        index === 0 ? "text-red-500" :
                        index === 1 ? "text-orange-500" :
                        "text-yellow-500"
                      }`}>
                        {target.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 통계 요약 */}
              <div className="w-40 bg-gray-900 rounded-lg p-4 flex flex-col justify-center">
                <div className="text-center mb-4">
                  <div className="text-3xl font-bold text-red-400">{attacks.length}</div>
                  <div className="text-xs text-gray-400">Total Attacks</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-yellow-400">
                    {new Set(attacks.map((a) => a.source.country)).size}
                  </div>
                  <div className="text-xs text-gray-400">Countries</div>
                </div>
              </div>
            </div>
          </div>

          {/* 2D 지도 + 공격 목록 */}
          <div className="flex-1 flex overflow-hidden">
            {/* 2D 지도 */}
            <div ref={canvasContainerRef} className="flex-1 relative bg-gray-900">
              <canvas ref={canvasRef} className="w-full h-full" />

              {/* 범례 */}
              <div className="absolute bottom-4 left-4 bg-black/70 rounded-lg p-3 text-white text-xs">
                <h3 className="font-semibold mb-2">Attack Types</h3>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                  <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-pink-500"></span> DDoS</div>
                  <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500"></span> SQL Injection</div>
                  <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-lime-500"></span> XSS</div>
                  <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-500"></span> Brute Force</div>
                  <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500"></span> Malware</div>
                  <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-purple-500"></span> Phishing</div>
                  <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-cyan-400"></span> Ransomware</div>
                  <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-fuchsia-500"></span> Zero-day</div>
                </div>
              </div>
            </div>

            {/* 공격 목록 패널 */}
            <aside className="w-72 bg-gray-800 p-3 overflow-y-auto">
              <h2 className="text-sm font-semibold text-white mb-3">Recent Attacks</h2>
              <div className="space-y-2">
                {attacks.slice(-15).reverse().map((attack) => (
                  <div
                    key={attack.id}
                    onClick={() => setSelectedAttack(attack)}
                    className={`p-2 rounded cursor-pointer transition-all duration-300 text-xs ${
                      selectedAttack?.id === attack.id ? "bg-blue-600" : "bg-gray-700 hover:bg-gray-600"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                        attack.type === "DDoS" ? "bg-pink-500" :
                        attack.type === "SQL Injection" ? "bg-orange-500" :
                        attack.type === "XSS" ? "bg-lime-500" :
                        attack.type === "Brute Force" ? "bg-yellow-500 text-black" :
                        attack.type === "Malware" ? "bg-red-500" :
                        attack.type === "Ransomware" ? "bg-cyan-400 text-black" :
                        attack.type === "Zero-day" ? "bg-fuchsia-500" :
                        "bg-purple-500"
                      } text-white`}>
                        {attack.type}
                      </span>
                      <span className="text-gray-400 text-[10px]">
                        {attack.timestamp.toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="text-white">
                      <div className="flex items-center gap-1 truncate">
                        <span className="text-red-400">From:</span>
                        <span className="font-mono text-[10px]">{attack.source.ip}</span>
                      </div>
                      <div className="text-gray-400 text-[10px] ml-8">{attack.source.country}</div>
                      <div className="flex items-center gap-1 truncate mt-1">
                        <span className="text-blue-400">To:</span>
                        <span className="font-mono text-[10px]">{attack.target.ip}</span>
                      </div>
                      <div className="text-gray-400 text-[10px] ml-8">{attack.target.country}</div>
                    </div>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </main>
      </div>
    </div>
  );
}
