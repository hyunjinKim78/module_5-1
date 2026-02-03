"use client";

import { useEffect, useRef, useState, useMemo, useCallback } from "react";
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

// 시각화된 공격 데이터
interface VisualizedAttack {
  id: number;
  meshes: any[];
  meteor: any;
  trail: any[];
  points: any[];
  progress: number;
  speed: number;
  createdAt: number;
  fadeOut: boolean;
  alpha: number;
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
  // 공격 출발지 (도시 단위로 세분화)
  const attackSources = [
    // 중국 주요 도시
    { name: "Beijing, China", lat: 39.9042, lng: 116.4074, weight: 3 },
    { name: "Shanghai, China", lat: 31.2304, lng: 121.4737, weight: 3 },
    { name: "Shenzhen, China", lat: 22.5431, lng: 114.0579, weight: 2 },
    { name: "Guangzhou, China", lat: 23.1291, lng: 113.2644, weight: 2 },
    // 러시아 주요 도시
    { name: "Moscow, Russia", lat: 55.7558, lng: 37.6173, weight: 3 },
    { name: "St. Petersburg, Russia", lat: 59.9311, lng: 30.3609, weight: 2 },
    { name: "Novosibirsk, Russia", lat: 55.0084, lng: 82.9357, weight: 1 },
    // 북한
    { name: "Pyongyang, North Korea", lat: 39.0392, lng: 125.7625, weight: 2 },
    // 이란
    { name: "Tehran, Iran", lat: 35.6892, lng: 51.3890, weight: 2 },
    { name: "Isfahan, Iran", lat: 32.6546, lng: 51.6680, weight: 1 },
    // 브라질
    { name: "São Paulo, Brazil", lat: -23.5505, lng: -46.6333, weight: 2 },
    { name: "Rio de Janeiro, Brazil", lat: -22.9068, lng: -43.1729, weight: 1 },
    // 인도
    { name: "Mumbai, India", lat: 19.0760, lng: 72.8777, weight: 2 },
    { name: "Delhi, India", lat: 28.7041, lng: 77.1025, weight: 2 },
    { name: "Bangalore, India", lat: 12.9716, lng: 77.5946, weight: 1 },
    // 베트남
    { name: "Hanoi, Vietnam", lat: 21.0278, lng: 105.8342, weight: 1 },
    { name: "Ho Chi Minh, Vietnam", lat: 10.8231, lng: 106.6297, weight: 1 },
    // 인도네시아
    { name: "Jakarta, Indonesia", lat: -6.2088, lng: 106.8456, weight: 1 },
    // 터키
    { name: "Istanbul, Turkey", lat: 41.0082, lng: 28.9784, weight: 1 },
    { name: "Ankara, Turkey", lat: 39.9334, lng: 32.8597, weight: 1 },
    // 나이지리아
    { name: "Lagos, Nigeria", lat: 6.5244, lng: 3.3792, weight: 1 },
    // 우크라이나
    { name: "Kyiv, Ukraine", lat: 50.4501, lng: 30.5234, weight: 1 },
    // 파키스탄
    { name: "Karachi, Pakistan", lat: 24.8607, lng: 67.0011, weight: 1 },
    // 방글라데시
    { name: "Dhaka, Bangladesh", lat: 23.8103, lng: 90.4125, weight: 1 },
    // 태국
    { name: "Bangkok, Thailand", lat: 13.7563, lng: 100.5018, weight: 1 },
    // 필리핀
    { name: "Manila, Philippines", lat: 14.5995, lng: 120.9842, weight: 1 },
    // 아르헨티나
    { name: "Buenos Aires, Argentina", lat: -34.6037, lng: -58.3816, weight: 1 },
    // 멕시코
    { name: "Mexico City, Mexico", lat: 19.4326, lng: -99.1332, weight: 1 },
    // 이집트
    { name: "Cairo, Egypt", lat: 30.0444, lng: 31.2357, weight: 1 },
    // 남아프리카
    { name: "Johannesburg, South Africa", lat: -26.2041, lng: 28.0473, weight: 1 },
    // 루마니아
    { name: "Bucharest, Romania", lat: 44.4268, lng: 26.1025, weight: 1 },
    // 폴란드
    { name: "Warsaw, Poland", lat: 52.2297, lng: 21.0122, weight: 1 },
  ];

  // 공격 타겟 (도시 단위로 세분화)
  const attackTargets = [
    // 미국 주요 도시
    { name: "New York, USA", lat: 40.7128, lng: -74.0060, weight: 3 },
    { name: "Los Angeles, USA", lat: 34.0522, lng: -118.2437, weight: 2 },
    { name: "San Francisco, USA", lat: 37.7749, lng: -122.4194, weight: 3 },
    { name: "Washington D.C., USA", lat: 38.9072, lng: -77.0369, weight: 2 },
    { name: "Chicago, USA", lat: 41.8781, lng: -87.6298, weight: 1 },
    { name: "Dallas, USA", lat: 32.7767, lng: -96.7970, weight: 1 },
    // 한국
    { name: "Seoul, South Korea", lat: 37.5665, lng: 126.9780, weight: 3 },
    { name: "Busan, South Korea", lat: 35.1796, lng: 129.0756, weight: 1 },
    { name: "Daejeon, South Korea", lat: 36.3504, lng: 127.3845, weight: 1 },
    // 일본
    { name: "Tokyo, Japan", lat: 35.6762, lng: 139.6503, weight: 3 },
    { name: "Osaka, Japan", lat: 34.6937, lng: 135.5023, weight: 1 },
    { name: "Nagoya, Japan", lat: 35.1815, lng: 136.9066, weight: 1 },
    // 독일
    { name: "Berlin, Germany", lat: 52.5200, lng: 13.4050, weight: 2 },
    { name: "Frankfurt, Germany", lat: 50.1109, lng: 8.6821, weight: 2 },
    { name: "Munich, Germany", lat: 48.1351, lng: 11.5820, weight: 1 },
    // 영국
    { name: "London, UK", lat: 51.5074, lng: -0.1278, weight: 3 },
    { name: "Manchester, UK", lat: 53.4808, lng: -2.2426, weight: 1 },
    // 프랑스
    { name: "Paris, France", lat: 48.8566, lng: 2.3522, weight: 2 },
    // 네덜란드
    { name: "Amsterdam, Netherlands", lat: 52.3676, lng: 4.9041, weight: 2 },
    // 싱가포르
    { name: "Singapore", lat: 1.3521, lng: 103.8198, weight: 2 },
    // 호주
    { name: "Sydney, Australia", lat: -33.8688, lng: 151.2093, weight: 2 },
    { name: "Melbourne, Australia", lat: -37.8136, lng: 144.9631, weight: 1 },
    // 캐나다
    { name: "Toronto, Canada", lat: 43.6532, lng: -79.3832, weight: 2 },
    { name: "Vancouver, Canada", lat: 49.2827, lng: -123.1207, weight: 1 },
    // 스웨덴
    { name: "Stockholm, Sweden", lat: 59.3293, lng: 18.0686, weight: 1 },
    // 스위스
    { name: "Zurich, Switzerland", lat: 47.3769, lng: 8.5417, weight: 1 },
    // 아일랜드
    { name: "Dublin, Ireland", lat: 53.3498, lng: -6.2603, weight: 1 },
    // 홍콩
    { name: "Hong Kong", lat: 22.3193, lng: 114.1694, weight: 2 },
    // 대만
    { name: "Taipei, Taiwan", lat: 25.0330, lng: 121.5654, weight: 2 },
  ];

  const attackTypes = ["DDoS", "SQL Injection", "XSS", "Brute Force", "Malware", "Phishing", "Ransomware", "Zero-day"];

  // 가중치 기반 배열 생성
  const weightedSources: typeof attackSources = [];
  attackSources.forEach(source => {
    for (let i = 0; i < source.weight; i++) {
      weightedSources.push(source);
    }
  });

  const weightedTargets: typeof attackTargets = [];
  attackTargets.forEach(target => {
    for (let i = 0; i < target.weight; i++) {
      weightedTargets.push(target);
    }
  });

  return Array.from({ length: count }, (_, i) => {
    const source = weightedSources[Math.floor(Math.random() * weightedSources.length)];
    const target = weightedTargets[Math.floor(Math.random() * weightedTargets.length)];

    // 도시 내 랜덤 위치 (더 작은 반경)
    const sourceOffset = 2;
    const targetOffset = 2;

    return {
      id: startId + i,
      source: {
        lat: source.lat + (Math.random() - 0.5) * sourceOffset,
        lng: source.lng + (Math.random() - 0.5) * sourceOffset,
        country: source.name,
        ip: generateRandomIP(),
      },
      target: {
        lat: target.lat + (Math.random() - 0.5) * targetOffset,
        lng: target.lng + (Math.random() - 0.5) * targetOffset,
        country: target.name,
        ip: generateRandomIP(),
      },
      type: attackTypes[Math.floor(Math.random() * attackTypes.length)],
      timestamp: new Date(),
    };
  });
};

export default function AttacksPage() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const [attacks, setAttacks] = useState<AttackData[]>([]);
  const [selectedAttack, setSelectedAttack] = useState<AttackData | null>(null);
  const engineRef = useRef<any>(null);
  const sceneRef = useRef<any>(null);
  const babylonRef = useRef<any>(null);
  const earthContainerRef = useRef<any>(null);
  const glowLayerRef = useRef<any>(null);
  const visualizedAttacksRef = useRef<VisualizedAttack[]>([]);
  const attackQueueRef = useRef<AttackData[]>([]);
  const sceneReadyRef = useRef(false);
  const nextIdRef = useRef(0);
  const targetMarkersRef = useRef<any[]>([]);

  // TOP5 공격 출발 국가 계산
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

  // TOP3 공격받는 타겟 계산 (폭격 효과용)
  const top3Targets = useMemo(() => {
    const targetCount: Record<string, { count: number; lat: number; lng: number }> = {};
    attacks.forEach((attack) => {
      const key = attack.target.country;
      if (!targetCount[key]) {
        targetCount[key] = { count: 0, lat: attack.target.lat, lng: attack.target.lng };
      }
      targetCount[key].count++;
      // 평균 좌표 갱신
      targetCount[key].lat = (targetCount[key].lat + attack.target.lat) / 2;
      targetCount[key].lng = (targetCount[key].lng + attack.target.lng) / 2;
    });
    const sorted = Object.entries(targetCount).sort((a, b) => b[1].count - a[1].count);
    return sorted.slice(0, 3).map(([country, data]) => ({
      country,
      ...data,
    }));
  }, [attacks]);

  // TOP5 IP 계산
  const top5IPs = useMemo(() => {
    const ipCount: Record<string, { count: number; country: string }> = {};
    attacks.forEach((attack) => {
      if (!ipCount[attack.source.ip]) {
        ipCount[attack.source.ip] = { count: 0, country: attack.source.country };
      }
      ipCount[attack.source.ip].count++;
    });
    return Object.entries(ipCount)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5)
      .map(([ip, data]) => ({ ip, count: data.count, country: data.country }));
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

  // 공격 시각화 추가 함수
  const addAttackVisualization = useCallback((attack: AttackData) => {
    if (!sceneReadyRef.current || !babylonRef.current || !earthContainerRef.current || !glowLayerRef.current) {
      attackQueueRef.current.push(attack);
      return;
    }

    const BABYLON = babylonRef.current;
    const scene = sceneRef.current;
    const earthContainer = earthContainerRef.current;
    const glowLayer = glowLayerRef.current;

    const latLngToVector3 = (lat: number, lng: number, radius: number): any => {
      const phi = (90 - lat) * (Math.PI / 180);
      const theta = (lng + 180) * (Math.PI / 180);
      const x = -(radius * Math.sin(phi) * Math.cos(theta));
      const z = radius * Math.sin(phi) * Math.sin(theta);
      const y = radius * Math.cos(phi);
      return new BABYLON.Vector3(x, y, z);
    };

    // 텍스트 라벨 생성 함수
    const createLabel = (text: string, position: any): any => {
      // 위치용 노드 (지구와 함께 회전)
      const labelNode = new BABYLON.TransformNode(`labelNode-${text}-${Date.now()}`, scene);
      labelNode.parent = earthContainer;
      labelNode.position = position.scale(1.06);

      // 라벨 평면 (항상 카메라를 향함)
      const planeWidth = 0.12;
      const planeHeight = 0.06;
      const plane = BABYLON.MeshBuilder.CreatePlane(`label-${text}-${Date.now()}`, { width: planeWidth, height: planeHeight }, scene);
      plane.parent = labelNode;
      plane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;

      const texture = new BABYLON.DynamicTexture(`labelTex-${text}`, { width: 128, height: 64 }, scene, false);
      texture.hasAlpha = true;
      const ctx = texture.getContext();

      // 검은색 배경 (둥근 사각형)
      ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
      ctx.beginPath();
      ctx.roundRect(4, 4, 120, 56, 8);
      ctx.fill();

      // 흰색 글자
      ctx.font = "bold 32px Arial";
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 64, 32);
      texture.update();

      const mat = new BABYLON.StandardMaterial(`labelMat-${text}`, scene);
      mat.diffuseTexture = texture;
      mat.emissiveTexture = texture;
      mat.opacityTexture = texture;
      mat.disableLighting = true;
      mat.backFaceCulling = false;
      plane.material = mat;

      // 기본 렌더링 그룹
      plane.renderingGroupId = 1;

      // 텍스처 다시 그리는 함수
      const drawLabel = (bgColor: string, textColor: string) => {
        const ctx = texture.getContext();
        ctx.clearRect(0, 0, 128, 64);
        ctx.fillStyle = bgColor;
        ctx.beginPath();
        ctx.roundRect(4, 4, 120, 56, 8);
        ctx.fill();
        ctx.font = "bold 32px Arial";
        ctx.fillStyle = textColor;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, 64, 32);
        texture.update();
      };

      // 마우스 오버/아웃 이벤트
      plane.actionManager = new BABYLON.ActionManager(scene);

      // 마우스 오버: 최상단 + 형광색 배경
      plane.actionManager.registerAction(
        new BABYLON.ExecuteCodeAction(
          BABYLON.ActionManager.OnPointerOverTrigger,
          () => {
            plane.renderingGroupId = 3;
            plane.scaling = new BABYLON.Vector3(1.3, 1.3, 1.3);
            drawLabel("#39FF14", "#000000"); // 형광 녹색 배경, 검은 글자
          }
        )
      );

      // 마우스 아웃: 원래대로
      plane.actionManager.registerAction(
        new BABYLON.ExecuteCodeAction(
          BABYLON.ActionManager.OnPointerOutTrigger,
          () => {
            plane.renderingGroupId = 1;
            plane.scaling = new BABYLON.Vector3(1, 1, 1);
            drawLabel("rgba(0, 0, 0, 0.85)", "#ffffff"); // 검은 배경, 흰 글자
          }
        )
      );

      // labelNode 반환 (dispose 시 plane도 함께 제거됨)
      return labelNode;
    };

    const createArcPoints = (start: any, end: any, segments: number = 60): any[] => {
      const points: any[] = [];
      const midPoint = BABYLON.Vector3.Lerp(start, end, 0.5);
      const distance = BABYLON.Vector3.Distance(start, end);
      midPoint.normalize();
      midPoint.scaleInPlace(1 + distance * 0.35);

      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const p1 = BABYLON.Vector3.Lerp(start, midPoint, t);
        const p2 = BABYLON.Vector3.Lerp(midPoint, end, t);
        const point = BABYLON.Vector3.Lerp(p1, p2, t);
        points.push(point);
      }
      return points;
    };

    const attackColors: Record<string, any> = {
      "DDoS": new BABYLON.Color3(1, 0, 0.5),
      "SQL Injection": new BABYLON.Color3(1, 0.5, 0),
      "XSS": new BABYLON.Color3(0.5, 1, 0),
      "Brute Force": new BABYLON.Color3(1, 1, 0),
      "Malware": new BABYLON.Color3(1, 0, 0),
      "Phishing": new BABYLON.Color3(0.5, 0, 1),
      "Ransomware": new BABYLON.Color3(0, 1, 1),
      "Zero-day": new BABYLON.Color3(1, 0.2, 0.8),
    };

    const uniqueId = `${attack.id}-${Date.now()}`;
    const startPos = latLngToVector3(attack.source.lat, attack.source.lng, 1.01);
    const endPos = latLngToVector3(attack.target.lat, attack.target.lng, 1.01);
    const color = attackColors[attack.type] || new BABYLON.Color3(1, 0, 1);

    const meshes: any[] = [];

    // 시작점 (공격지점)
    const startPoint = BABYLON.MeshBuilder.CreateSphere(`start-${uniqueId}`, { diameter: 0.04 }, scene);
    startPoint.position = startPos;
    startPoint.parent = earthContainer;
    const startMat = new BABYLON.StandardMaterial(`startMat-${uniqueId}`, scene);
    startMat.emissiveColor = new BABYLON.Color3(1, 0.3, 0.3);
    startMat.disableLighting = true;
    startPoint.material = startMat;
    glowLayer.addIncludedOnlyMesh(startPoint);
    meshes.push(startPoint);

    // 시작점 라벨 (공격 국가)
    const sourceLabel = createLabel(getShortCountryName(attack.source.country), startPos);
    meshes.push(sourceLabel);

    // 끝점 (피격지점)
    const endPoint = BABYLON.MeshBuilder.CreateSphere(`end-${uniqueId}`, { diameter: 0.04 }, scene);
    endPoint.position = endPos;
    endPoint.parent = earthContainer;
    const endMat = new BABYLON.StandardMaterial(`endMat-${uniqueId}`, scene);
    endMat.emissiveColor = new BABYLON.Color3(0.3, 0.5, 1);
    endMat.disableLighting = true;
    endPoint.material = endMat;
    glowLayer.addIncludedOnlyMesh(endPoint);
    meshes.push(endPoint);

    // 끝점 라벨 (피격 국가)
    const targetLabel = createLabel(getShortCountryName(attack.target.country), endPos);
    meshes.push(targetLabel);

    // 경로
    const arcPoints = createArcPoints(startPos, endPos);
    const pathLine = BABYLON.MeshBuilder.CreateLines(`path-${uniqueId}`, { points: arcPoints }, scene);
    pathLine.parent = earthContainer;
    pathLine.color = new BABYLON.Color3(color.r * 0.3, color.g * 0.3, color.b * 0.3);
    pathLine.alpha = 0.4;
    meshes.push(pathLine);

    // 유성
    const meteor = BABYLON.MeshBuilder.CreateSphere(`meteor-${uniqueId}`, { diameter: 0.025 }, scene);
    meteor.parent = earthContainer;
    const meteorMat = new BABYLON.StandardMaterial(`meteorMat-${uniqueId}`, scene);
    meteorMat.emissiveColor = color;
    meteorMat.disableLighting = true;
    meteor.material = meteorMat;
    glowLayer.addIncludedOnlyMesh(meteor);

    // 트레일
    const trailCount = 8;
    const trail: any[] = [];
    for (let t = 0; t < trailCount; t++) {
      const trailSphere = BABYLON.MeshBuilder.CreateSphere(`trail-${uniqueId}-${t}`, { diameter: 0.015 - t * 0.0015 }, scene);
      trailSphere.parent = earthContainer;
      const trailMat = new BABYLON.StandardMaterial(`trailMat-${uniqueId}-${t}`, scene);
      trailMat.emissiveColor = color;
      trailMat.alpha = 1 - (t / trailCount) * 0.8;
      trailMat.disableLighting = true;
      trailSphere.material = trailMat;
      trail.push(trailSphere);
    }

    const visualizedAttack: VisualizedAttack = {
      id: attack.id,
      meshes,
      meteor,
      trail,
      points: arcPoints,
      progress: 0,
      speed: 0.004 + Math.random() * 0.003,
      createdAt: Date.now(),
      fadeOut: false,
      alpha: 1,
    };

    visualizedAttacksRef.current.push(visualizedAttack);

    // 20개 초과 시 가장 오래된 것 페이드아웃 시작
    if (visualizedAttacksRef.current.length > 20) {
      const oldest = visualizedAttacksRef.current.find(v => !v.fadeOut);
      if (oldest) {
        oldest.fadeOut = true;
      }
    }
  }, []);

  // Babylon.js 초기화 (한 번만 실행)
  useEffect(() => {
    if (!canvasRef.current) return;

    let mounted = true;

    const initBabylon = async () => {
      const BABYLON = await import("@babylonjs/core");
      babylonRef.current = BABYLON;

      if (!mounted || !canvasRef.current) return;

      const engine = new BABYLON.Engine(canvasRef.current, true);
      engineRef.current = engine;

      const scene = new BABYLON.Scene(engine);
      sceneRef.current = scene;
      scene.clearColor = new BABYLON.Color4(0.02, 0.05, 0.1, 1);

      const camera = new BABYLON.ArcRotateCamera(
        "camera",
        Math.PI / 2,
        Math.PI / 2.5,
        5,
        BABYLON.Vector3.Zero(),
        scene
      );
      camera.attachControl(canvasRef.current, true);
      camera.lowerRadiusLimit = 2.5;
      camera.upperRadiusLimit = 10;
      camera.wheelPrecision = 50;

      const light = new BABYLON.HemisphericLight("light", new BABYLON.Vector3(1, 1, 0), scene);
      light.intensity = 0.7;

      // 별 배경 생성
      const starCount = 500;
      const starPositions: number[] = [];
      const starColors: number[] = [];
      const starSizes: number[] = [];

      for (let i = 0; i < starCount; i++) {
        // 구 표면에 랜덤하게 배치 (반지름 15-25)
        const radius = 15 + Math.random() * 10;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);

        const x = radius * Math.sin(phi) * Math.cos(theta);
        const y = radius * Math.sin(phi) * Math.sin(theta);
        const z = radius * Math.cos(phi);

        starPositions.push(x, y, z);

        // 별 색상 (흰색 ~ 약간 파란색/노란색)
        const colorVariation = Math.random();
        if (colorVariation < 0.7) {
          // 흰색 별
          starColors.push(1, 1, 1, 1);
        } else if (colorVariation < 0.85) {
          // 파란 별
          starColors.push(0.8, 0.9, 1, 1);
        } else {
          // 노란 별
          starColors.push(1, 1, 0.8, 1);
        }

        // 별 크기
        starSizes.push(0.5 + Math.random() * 1.5);
      }

      // 포인트 클라우드 시스템으로 별 생성
      const starSystem = new BABYLON.PointsCloudSystem("stars", 1, scene);
      starSystem.addPoints(starCount, (particle: any, i: number) => {
        particle.position = new BABYLON.Vector3(
          starPositions[i * 3],
          starPositions[i * 3 + 1],
          starPositions[i * 3 + 2]
        );
        particle.color = new BABYLON.Color4(
          starColors[i * 4],
          starColors[i * 4 + 1],
          starColors[i * 4 + 2],
          starColors[i * 4 + 3]
        );
      });
      starSystem.buildMeshAsync().then(() => {
        if (starSystem.mesh) {
          const starMat = new BABYLON.StandardMaterial("starMat", scene);
          starMat.emissiveColor = new BABYLON.Color3(1, 1, 1);
          starMat.disableLighting = true;
          starMat.pointsCloud = true;
          starMat.pointSize = 2;
          starSystem.mesh.material = starMat;
        }
      });

      const earthContainer = new BABYLON.TransformNode("earthContainer", scene);
      earthContainerRef.current = earthContainer;

      const earth = BABYLON.MeshBuilder.CreateSphere("earth", { diameter: 2, segments: 64 }, scene);
      earth.parent = earthContainer;
      const earthMaterial = new BABYLON.StandardMaterial("earthMat", scene);
      // NASA Blue Marble 고해상도 텍스처
      earthMaterial.diffuseTexture = new BABYLON.Texture(
        "https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Blue_Marble_2002.png/1200px-Blue_Marble_2002.png",
        scene
      );
      earthMaterial.specularColor = new BABYLON.Color3(0.1, 0.1, 0.1);
      earthMaterial.emissiveColor = new BABYLON.Color3(0.03, 0.03, 0.08);
      earth.material = earthMaterial;

      // 대기 효과
      const atmosphere = BABYLON.MeshBuilder.CreateSphere("atmosphere", { diameter: 2.08, segments: 64 }, scene);
      atmosphere.parent = earthContainer;
      const atmosphereMaterial = new BABYLON.StandardMaterial("atmosphereMat", scene);
      atmosphereMaterial.emissiveColor = new BABYLON.Color3(0.1, 0.3, 0.6);
      atmosphereMaterial.alpha = 0.12;
      atmosphereMaterial.backFaceCulling = false;
      atmosphere.material = atmosphereMaterial;

      const glowLayer = new BABYLON.GlowLayer("glow", scene);
      glowLayer.intensity = 0.8;
      glowLayerRef.current = glowLayer;

      // TOP3 타겟 마커 생성 (1위: 빨강, 2위: 주황, 3위: 노랑)
      const markerColors = [
        new BABYLON.Color3(1, 0, 0),      // 1위: 빨강
        new BABYLON.Color3(1, 0.5, 0),    // 2위: 주황
        new BABYLON.Color3(1, 1, 0),      // 3위: 노랑
      ];
      const markerSizes = [0.15, 0.12, 0.10];  // 순위별 크기

      const targetMarkers: any[] = [];
      for (let i = 0; i < 3; i++) {
        const marker = BABYLON.MeshBuilder.CreateSphere(`targetMarker-${i}`, { diameter: markerSizes[i] }, scene);
        marker.parent = earthContainer;
        marker.isVisible = false;

        const markerMat = new BABYLON.StandardMaterial(`targetMarkerMat-${i}`, scene);
        markerMat.emissiveColor = markerColors[i];
        markerMat.disableLighting = true;
        markerMat.alpha = 0.9;
        marker.material = markerMat;
        glowLayer.addIncludedOnlyMesh(marker);

        targetMarkers.push({
          mesh: marker,
          color: markerColors[i],
          baseSize: markerSizes[i],
          phase: i * 0.3,
        });
      }
      targetMarkersRef.current = targetMarkers;

      // 렌더 루프 내 애니메이션 변수
      let animTime = 0;
      scene.registerBeforeRender(() => {
        earthContainer.rotation.y += 0.002;
        animTime += 0.05;

        // TOP3 타겟 마커 펄스 애니메이션
        targetMarkers.forEach((marker, index) => {
          if (marker.mesh.isVisible) {
            const pulse = 0.8 + Math.sin(animTime * 3 + marker.phase) * 0.2;
            const scale = 1 + Math.sin(animTime * 4 + marker.phase) * 0.3;
            marker.mesh.scaling = new BABYLON.Vector3(scale, scale, scale);
            marker.mesh.material.alpha = pulse;
          }
        });

        // 시각화된 공격들 업데이트
        const toRemove: number[] = [];

        visualizedAttacksRef.current.forEach((attackData, index) => {
          // 페이드아웃 처리
          if (attackData.fadeOut) {
            attackData.alpha -= 0.02;
            if (attackData.alpha <= 0) {
              toRemove.push(index);
              return;
            }
            // 모든 메쉬의 알파값 업데이트
            attackData.meshes.forEach(mesh => {
              if (mesh.material) mesh.material.alpha = attackData.alpha;
              else mesh.alpha = attackData.alpha;
            });
            if (attackData.meteor.material) attackData.meteor.material.alpha = attackData.alpha;
            attackData.trail.forEach(t => {
              if (t.material) t.material.alpha *= attackData.alpha;
            });
          }

          // 유성 이동
          attackData.progress += attackData.speed;
          if (attackData.progress > 1) attackData.progress = 0;

          const currentIndex = Math.floor(attackData.progress * (attackData.points.length - 1));
          const nextIndex = Math.min(currentIndex + 1, attackData.points.length - 1);
          const localT = (attackData.progress * (attackData.points.length - 1)) - currentIndex;

          const currentPos = BABYLON.Vector3.Lerp(attackData.points[currentIndex], attackData.points[nextIndex], localT);
          attackData.meteor.position = currentPos;

          // 트레일 업데이트
          attackData.trail.forEach((trailMesh: any, trailIndex: number) => {
            const trailProgress = attackData.progress - (trailIndex + 1) * 0.015;
            if (trailProgress >= 0 && trailProgress < 1) {
              const ti = Math.floor(trailProgress * (attackData.points.length - 1));
              const tni = Math.min(ti + 1, attackData.points.length - 1);
              const tlt = (trailProgress * (attackData.points.length - 1)) - ti;
              trailMesh.position = BABYLON.Vector3.Lerp(attackData.points[ti], attackData.points[tni], tlt);
              trailMesh.isVisible = true;
            } else {
              trailMesh.isVisible = false;
            }
          });
        });

        // 제거할 공격들 처리
        toRemove.reverse().forEach(index => {
          const attack = visualizedAttacksRef.current[index];
          attack.meshes.forEach(mesh => mesh.dispose());
          attack.meteor.dispose();
          attack.trail.forEach(t => t.dispose());
          visualizedAttacksRef.current.splice(index, 1);
        });
      });

      engine.runRenderLoop(() => scene.render());

      const handleResize = () => engine.resize();
      window.addEventListener("resize", handleResize);

      // 씬 준비 완료
      sceneReadyRef.current = true;

      // 대기 중인 공격들 처리
      attackQueueRef.current.forEach(attack => {
        addAttackVisualization(attack);
      });
      attackQueueRef.current = [];

      return () => {
        window.removeEventListener("resize", handleResize);
      };
    };

    initBabylon();

    return () => {
      mounted = false;
      if (engineRef.current) {
        engineRef.current.dispose();
        engineRef.current = null;
      }
      sceneReadyRef.current = false;
      visualizedAttacksRef.current = [];
    };
  }, [addAttackVisualization]);

  // 초기 공격 데이터 생성 및 시각화
  useEffect(() => {
    const initialAttacks = generateRandomAttacks(50, 0);
    nextIdRef.current = 50;
    setAttacks(initialAttacks);

    // 초기 공격 중 마지막 20개만 시각화
    const displayAttacks = initialAttacks.slice(-20);
    displayAttacks.forEach(attack => {
      addAttackVisualization(attack);
    });
  }, [addAttackVisualization]);

  // 새 공격 추가 (주기적)
  useEffect(() => {
    const interval = setInterval(() => {
      const newAttacks = generateRandomAttacks(1, nextIdRef.current);
      nextIdRef.current += 1;

      setAttacks(prev => {
        const updated = [...prev, ...newAttacks].slice(-50);
        return updated;
      });

      // 새 공격 시각화
      newAttacks.forEach(attack => {
        addAttackVisualization(attack);
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [addAttackVisualization]);

  // TOP3 타겟 마커 업데이트
  useEffect(() => {
    if (!sceneReadyRef.current || !babylonRef.current || !earthContainerRef.current) return;
    if (top3Targets.length === 0) return;

    const BABYLON = babylonRef.current;

    // 위도/경도를 3D 좌표로 변환
    const latLngToVector3 = (lat: number, lng: number, radius: number): any => {
      const phi = (90 - lat) * (Math.PI / 180);
      const theta = (lng + 180) * (Math.PI / 180);
      const x = -(radius * Math.sin(phi) * Math.cos(theta));
      const z = radius * Math.sin(phi) * Math.sin(theta);
      const y = radius * Math.cos(phi);
      return new BABYLON.Vector3(x, y, z);
    };

    // TOP3 타겟 마커 위치 설정
    targetMarkersRef.current.forEach((marker, index) => {
      if (index < top3Targets.length) {
        const target = top3Targets[index];
        const targetPos = latLngToVector3(target.lat, target.lng, 1.03);
        marker.mesh.position = targetPos;
        marker.mesh.isVisible = true;
      } else {
        marker.mesh.isVisible = false;
      }
    });
  }, [top3Targets]);

  return (
    <div className="min-h-screen flex flex-col bg-gray-900">
      {/* 상단 헤더 */}
      <header className="bg-blue-700 text-white shadow-lg">
        <div className="flex items-center justify-between px-4 py-3">
          <h1 className="text-xl font-bold">BLUEMAX</h1>
          <div className="flex items-center space-x-3">
            <span className="text-sm text-blue-200">Attack Detection</span>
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
          <button className="px-4 py-3 text-left text-white text-sm font-medium bg-blue-700">공격 탐지</button>
          <button onClick={() => router.push("/attacks2")} className="px-4 py-3 text-left text-white text-sm font-medium hover:bg-blue-800">
            공격 탐지2
          </button>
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
          {/* TOP5 대시보드 */}
          <div className="bg-gray-800 border-b border-gray-700 p-4">
            <div className="flex gap-4">
              {/* TOP5 공격 국가 */}
              <div className="flex-1 bg-gray-900 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-gray-400 mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
                  TOP 5 Attack Countries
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
                          <span className="text-white text-sm font-medium">{item.country}</span>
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

              {/* TOP5 공격 IP */}
              <div className="flex-1 bg-gray-900 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-gray-400 mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></span>
                  TOP 5 Attack IPs
                </h3>
                <div className="space-y-2">
                  {top5IPs.map((item, index) => (
                    <div key={item.ip} className="flex items-center gap-3">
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
                          <div>
                            <span className="text-white text-sm font-mono">{item.ip}</span>
                            <span className="text-gray-500 text-xs ml-2">({item.country})</span>
                          </div>
                          <span className="text-yellow-400 text-sm font-bold">{item.count}</span>
                        </div>
                        <div className="w-full bg-gray-700 rounded-full h-1.5 mt-1">
                          <div
                            className={`h-1.5 rounded-full transition-all duration-500 ${
                              index === 0 ? "bg-red-500" :
                              index === 1 ? "bg-orange-500" :
                              index === 2 ? "bg-yellow-500" :
                              "bg-gray-500"
                            }`}
                            style={{ width: `${(item.count / (top5IPs[0]?.count || 1)) * 100}%` }}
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

          {/* 3D 지구본 + 공격 목록 */}
          <div className="flex-1 flex overflow-hidden">
            {/* 3D 지구본 */}
            <div ref={canvasContainerRef} className="flex-1 relative">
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
