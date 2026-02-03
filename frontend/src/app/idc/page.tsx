"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated, logout } from "@/lib/auth";

// 서버 상태 타입
interface ServerUnit {
  id: number;
  position: number;
  height: number;
  name: string;
  type: "server" | "storage" | "network" | "empty";
  status: "online" | "warning" | "error" | "offline";
  cpu?: number;
  memory?: number;
  temperature?: number;
}

// 랙 타입
interface Rack {
  id: string;
  name: string;
  units: ServerUnit[];
}

// 랜덤 서버 데이터 생성
const generateRackData = (rackId: string, rackName: string): Rack => {
  const units: ServerUnit[] = [];
  let currentU = 1;
  let serverId = 1;

  while (currentU <= 40) {
    const rand = Math.random();
    let height: number;
    let type: ServerUnit["type"];

    if (rand < 0.25) {
      height = 1;
      type = "empty";
    } else if (rand < 0.55) {
      height = 1;
      type = "server";
    } else if (rand < 0.8) {
      height = Math.min(2, 41 - currentU);
      type = Math.random() > 0.5 ? "server" : "storage";
    } else {
      height = Math.min(4, 41 - currentU);
      type = Math.random() > 0.5 ? "storage" : "network";
    }

    if (currentU + height - 1 <= 40) {
      const statusRand = Math.random();
      const status: ServerUnit["status"] =
        type === "empty" ? "offline" :
        statusRand < 0.7 ? "online" :
        statusRand < 0.85 ? "warning" :
        statusRand < 0.95 ? "error" : "offline";

      units.push({
        id: serverId++,
        position: currentU,
        height,
        name: type === "empty" ? "Empty" : `${type.toUpperCase()}-${rackId}-${serverId}`,
        type,
        status,
        cpu: type !== "empty" ? Math.floor(Math.random() * 100) : undefined,
        memory: type !== "empty" ? Math.floor(Math.random() * 100) : undefined,
        temperature: type !== "empty" ? 30 + Math.floor(Math.random() * 40) : undefined,
      });
      currentU += height;
    } else {
      break;
    }
  }

  return { id: rackId, name: rackName, units };
};

// Babylon.js 3D 랙 씬 컴포넌트
const RackScene = ({
  racks,
  onSelectUnit,
  selectedUnit,
  leakLocation
}: {
  racks: Rack[];
  onSelectUnit: (unit: ServerUnit | null, rackId: string | null) => void;
  selectedUnit: ServerUnit | null;
  leakLocation: string | null;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<any>(null);
  const sceneRef = useRef<any>(null);
  const babylonRef = useRef<any>(null);
  const rackMeshesRef = useRef<Map<string, any>>(new Map());
  const unitMeshesRef = useRef<Map<string, any>>(new Map());
  const pulledOutUnitRef = useRef<string | null>(null); // rackId-unitId 형식
  const animatingRef = useRef<boolean>(false);
  const leakParticleRef = useRef<any>(null);
  const racksDataRef = useRef<Rack[]>(racks);

  // racks 데이터 업데이트
  useEffect(() => {
    racksDataRef.current = racks;
  }, [racks]);

  // 상태에 따른 LED 색상
  const getStatusColor = useCallback((status: ServerUnit["status"], BABYLON: any) => {
    switch (status) {
      case "online": return new BABYLON.Color3(0.22, 1, 0.08); // 녹색
      case "warning": return new BABYLON.Color3(1, 0.84, 0); // 노란색
      case "error": return new BABYLON.Color3(1, 0.27, 0.27); // 빨간색
      case "offline": return new BABYLON.Color3(0.27, 0.27, 0.27); // 회색
    }
  }, []);

  // 타입에 따른 색상
  const getTypeColor = useCallback((type: ServerUnit["type"], BABYLON: any) => {
    switch (type) {
      case "server": return new BABYLON.Color3(0.1, 0.29, 0.43); // 파란색 계열
      case "storage": return new BABYLON.Color3(0.29, 0.23, 0.43); // 보라색 계열
      case "network": return new BABYLON.Color3(0.43, 0.23, 0.23); // 빨간색 계열
      case "empty": return new BABYLON.Color3(0.1, 0.1, 0.1); // 어두운 회색
    }
  }, []);

  // Babylon.js 초기화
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
      scene.clearColor = new BABYLON.Color4(0.02, 0.05, 0.08, 1);

      // 카메라 설정
      const camera = new BABYLON.ArcRotateCamera(
        "camera",
        Math.PI / 4,
        Math.PI / 3,
        15,
        new BABYLON.Vector3(0, 2, 0),
        scene
      );
      camera.attachControl(canvasRef.current, true);
      camera.lowerRadiusLimit = 5;
      camera.upperRadiusLimit = 50;
      camera.wheelPrecision = 20;
      camera.panningSensibility = 100;

      // 조명
      const light1 = new BABYLON.HemisphericLight("light1", new BABYLON.Vector3(0, 1, 0), scene);
      light1.intensity = 0.8;

      const light2 = new BABYLON.DirectionalLight("light2", new BABYLON.Vector3(-1, -2, -1), scene);
      light2.intensity = 0.5;

      // 글로우 레이어 (먼저 정의)
      const glowLayer = new BABYLON.GlowLayer("glow", scene);
      glowLayer.intensity = 0.5;

      // 천장 조명 (PointLight 배열)
      const ceilingHeight = 12;
      const ceilingLightPositions = [
        { x: -4, z: -2 },
        { x: 0, z: -2 },
        { x: 4, z: -2 },
        { x: -4, z: 2 },
        { x: 0, z: 2 },
        { x: 4, z: 2 },
      ];

      ceilingLightPositions.forEach((pos, i) => {
        // 스팟라이트 (아래를 향함)
        const spotLight = new BABYLON.SpotLight(
          `ceilingLight${i}`,
          new BABYLON.Vector3(pos.x, ceilingHeight, pos.z), // 위치
          new BABYLON.Vector3(0, -1, 0), // 방향 (아래)
          Math.PI / 3, // 각도 (60도)
          2, // 감쇠
          scene
        );
        spotLight.intensity = 1.2;
        spotLight.diffuse = new BABYLON.Color3(1, 0.95, 0.9); // 약간 따뜻한 백색
        spotLight.range = 20;

        // 천장 조명 박스 (시각적 표현)
        const lightBox = BABYLON.MeshBuilder.CreateBox(`lightBox${i}`, {
          width: 1.2,
          height: 0.15,
          depth: 0.4
        }, scene);
        lightBox.position = new BABYLON.Vector3(pos.x, ceilingHeight - 0.08, pos.z);

        const lightBoxMat = new BABYLON.StandardMaterial(`lightBoxMat${i}`, scene);
        lightBoxMat.diffuseColor = new BABYLON.Color3(0.3, 0.3, 0.3);
        lightBoxMat.emissiveColor = new BABYLON.Color3(1, 0.98, 0.9);
        lightBox.material = lightBoxMat;
        glowLayer.addIncludedOnlyMesh(lightBox);
      });

      // 천장 패널 (어두운 색상)
      const ceiling = BABYLON.MeshBuilder.CreateGround("ceiling", { width: 20, height: 12 }, scene);
      ceiling.position.y = ceilingHeight + 0.1;
      ceiling.rotation.x = Math.PI; // 뒤집어서 아래를 향하게
      const ceilingMat = new BABYLON.StandardMaterial("ceilingMat", scene);
      ceilingMat.diffuseColor = new BABYLON.Color3(0.15, 0.15, 0.18);
      ceilingMat.backFaceCulling = false;
      ceiling.material = ceilingMat;

      // 바닥
      const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 20, height: 12 }, scene);
      const groundMat = new BABYLON.StandardMaterial("groundMat", scene);
      groundMat.diffuseColor = new BABYLON.Color3(0.05, 0.08, 0.1);
      groundMat.specularColor = new BABYLON.Color3(0.1, 0.1, 0.1);
      ground.material = groundMat;

      // 그리드 라인
      const gridSize = 20;
      const gridLines = 40;
      for (let i = 0; i <= gridLines; i++) {
        const pos = -gridSize / 2 + (i / gridLines) * gridSize;

        // X 방향 라인
        const lineX = BABYLON.MeshBuilder.CreateLines(`gridX${i}`, {
          points: [new BABYLON.Vector3(-gridSize / 2, 0.01, pos), new BABYLON.Vector3(gridSize / 2, 0.01, pos)]
        }, scene);
        lineX.color = new BABYLON.Color3(0.22, 1, 0.08);
        lineX.alpha = 0.1;

        // Z 방향 라인
        const lineZ = BABYLON.MeshBuilder.CreateLines(`gridZ${i}`, {
          points: [new BABYLON.Vector3(pos, 0.01, -6), new BABYLON.Vector3(pos, 0.01, 6)]
        }, scene);
        lineZ.color = new BABYLON.Color3(0.22, 1, 0.08);
        lineZ.alpha = 0.1;
      }

      // 랙 생성 함수
      const createRack = (rack: Rack, posX: number, posZ: number) => {
        const rackWidth = 1.4;
        const rackHeight = 6;
        const rackDepth = 0.8;
        const unitHeight = rackHeight / 42; // 42U 랙 기준

        // 랙 컨테이너
        const rackContainer = new BABYLON.TransformNode(`rack-${rack.id}`, scene);
        rackContainer.position = new BABYLON.Vector3(posX, 0, posZ);

        // 랙 프레임 (뒷면)
        const backPanel = BABYLON.MeshBuilder.CreateBox(`back-${rack.id}`, {
          width: rackWidth,
          height: rackHeight,
          depth: 0.05
        }, scene);
        backPanel.position = new BABYLON.Vector3(0, rackHeight / 2, -rackDepth / 2);
        backPanel.parent = rackContainer;
        const backMat = new BABYLON.StandardMaterial(`backMat-${rack.id}`, scene);
        backMat.diffuseColor = new BABYLON.Color3(0.04, 0.1, 0.04);
        backMat.emissiveColor = new BABYLON.Color3(0.02, 0.05, 0.02);
        backPanel.material = backMat;

        // 랙 프레임 (좌측)
        const leftPanel = BABYLON.MeshBuilder.CreateBox(`left-${rack.id}`, {
          width: 0.05,
          height: rackHeight,
          depth: rackDepth
        }, scene);
        leftPanel.position = new BABYLON.Vector3(-rackWidth / 2, rackHeight / 2, 0);
        leftPanel.parent = rackContainer;
        const frameMat = new BABYLON.StandardMaterial(`frameMat-${rack.id}`, scene);
        frameMat.diffuseColor = new BABYLON.Color3(0.1, 0.1, 0.1);
        frameMat.emissiveColor = new BABYLON.Color3(0.22, 1, 0.08);
        frameMat.emissiveColor = frameMat.emissiveColor.scale(0.1);
        leftPanel.material = frameMat;

        // 랙 프레임 (우측)
        const rightPanel = BABYLON.MeshBuilder.CreateBox(`right-${rack.id}`, {
          width: 0.05,
          height: rackHeight,
          depth: rackDepth
        }, scene);
        rightPanel.position = new BABYLON.Vector3(rackWidth / 2, rackHeight / 2, 0);
        rightPanel.parent = rackContainer;
        rightPanel.material = frameMat;

        // 랙 프레임 (상단)
        const topPanel = BABYLON.MeshBuilder.CreateBox(`top-${rack.id}`, {
          width: rackWidth,
          height: 0.1,
          depth: rackDepth
        }, scene);
        topPanel.position = new BABYLON.Vector3(0, rackHeight + 0.05, 0);
        topPanel.parent = rackContainer;
        topPanel.material = frameMat;

        // 랙 프레임 (하단)
        const bottomPanel = BABYLON.MeshBuilder.CreateBox(`bottom-${rack.id}`, {
          width: rackWidth,
          height: 0.1,
          depth: rackDepth
        }, scene);
        bottomPanel.position = new BABYLON.Vector3(0, -0.05, 0);
        bottomPanel.parent = rackContainer;
        bottomPanel.material = frameMat;

        // 서버 유닛들
        rack.units.forEach(unit => {
          if (unit.type === "empty") return;

          const unitHeightSize = unit.height * unitHeight;
          const unitY = (unit.position - 1) * unitHeight + unitHeightSize / 2;

          // 유닛 컨테이너 (애니메이션용)
          const unitContainer = new BABYLON.TransformNode(`unitContainer-${rack.id}-${unit.id}`, scene);
          unitContainer.position = new BABYLON.Vector3(0, unitY, 0.02);
          unitContainer.parent = rackContainer;
          unitContainer.metadata = { rackId: rack.id, unit: unit, originalZ: 0.02 };

          // unitMeshesRef에 저장
          unitMeshesRef.current.set(`${rack.id}-${unit.id}`, unitContainer);

          // 유닛 박스
          const unitBox = BABYLON.MeshBuilder.CreateBox(`unit-${rack.id}-${unit.id}`, {
            width: rackWidth - 0.15,
            height: unitHeightSize - 0.02,
            depth: rackDepth - 0.1
          }, scene);
          unitBox.position = new BABYLON.Vector3(0, 0, 0);
          unitBox.parent = unitContainer;

          const unitMat = new BABYLON.StandardMaterial(`unitMat-${rack.id}-${unit.id}`, scene);
          unitMat.diffuseColor = getTypeColor(unit.type, BABYLON);
          unitMat.specularColor = new BABYLON.Color3(0.2, 0.2, 0.2);
          unitBox.material = unitMat;

          // LED 표시등
          const ledSize = 0.04;
          const led = BABYLON.MeshBuilder.CreateSphere(`led-${rack.id}-${unit.id}`, {
            diameter: ledSize
          }, scene);
          led.position = new BABYLON.Vector3(-rackWidth / 2 + 0.15, unitHeightSize / 2 - 0.06, rackDepth / 2 - 0.04);
          led.parent = unitContainer;

          const ledMat = new BABYLON.StandardMaterial(`ledMat-${rack.id}-${unit.id}`, scene);
          ledMat.emissiveColor = getStatusColor(unit.status, BABYLON);
          ledMat.disableLighting = true;
          led.material = ledMat;
          glowLayer.addIncludedOnlyMesh(led);

          // 두 번째 LED (online 상태일 때만)
          if (unit.status === "online") {
            const led2 = BABYLON.MeshBuilder.CreateSphere(`led2-${rack.id}-${unit.id}`, {
              diameter: ledSize
            }, scene);
            led2.position = new BABYLON.Vector3(-rackWidth / 2 + 0.25, unitHeightSize / 2 - 0.06, rackDepth / 2 - 0.04);
            led2.parent = unitContainer;

            const led2Mat = new BABYLON.StandardMaterial(`led2Mat-${rack.id}-${unit.id}`, scene);
            led2Mat.emissiveColor = new BABYLON.Color3(0, 1, 0);
            led2Mat.disableLighting = true;
            led2.material = led2Mat;
            glowLayer.addIncludedOnlyMesh(led2);
          }

          // 벤트 구멍 (라인으로 표현)
          const ventCount = Math.min(unit.height * 2, 5);
          for (let v = 0; v < ventCount; v++) {
            const ventY = -unitHeightSize / 2 + 0.05 + (v + 0.5) * (unitHeightSize - 0.1) / ventCount;
            const vent = BABYLON.MeshBuilder.CreateLines(`vent-${rack.id}-${unit.id}-${v}`, {
              points: [
                new BABYLON.Vector3(rackWidth / 2 - 0.25, ventY, rackDepth / 2 - 0.02),
                new BABYLON.Vector3(rackWidth / 2 - 0.1, ventY, rackDepth / 2 - 0.02)
              ]
            }, scene);
            vent.parent = unitContainer;
            vent.color = new BABYLON.Color3(0.3, 0.3, 0.3);
          }

          // 유닛에 메타데이터 추가 (클릭 감지용)
          unitBox.metadata = { rackId: rack.id, unit: unit };
        });

        // 실장된 유닛의 총 U 수 계산 (empty 제외)
        const installedU = rack.units
          .filter(u => u.type !== "empty")
          .reduce((sum, u) => sum + u.height, 0);
        const totalU = 40; // 전체 슬롯 수

        // 랙 이름 라벨 (상단에 표시)
        const labelPlane = BABYLON.MeshBuilder.CreatePlane(`label-${rack.id}`, {
          width: 1.2,
          height: 0.3
        }, scene);
        labelPlane.position = new BABYLON.Vector3(0, rackHeight + 0.4, 0);
        labelPlane.parent = rackContainer;
        labelPlane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_Y;

        const labelTexture = new BABYLON.DynamicTexture(`labelTex-${rack.id}`, { width: 384, height: 96 }, scene, false);
        labelTexture.hasAlpha = true;
        const ctx = labelTexture.getContext();
        ctx.fillStyle = "rgba(0, 20, 10, 0.9)";
        ctx.fillRect(0, 0, 384, 96);
        ctx.strokeStyle = "#39FF14";
        ctx.lineWidth = 3;
        ctx.strokeRect(2, 2, 380, 92);
        ctx.font = "bold 36px Arial";
        ctx.fillStyle = "#39FF14";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`${rack.name} (${installedU}U/${totalU}U)`, 192, 48);
        labelTexture.update();

        const labelMat = new BABYLON.StandardMaterial(`labelMat-${rack.id}`, scene);
        labelMat.diffuseTexture = labelTexture;
        labelMat.emissiveTexture = labelTexture;
        labelMat.opacityTexture = labelTexture;
        labelMat.disableLighting = true;
        labelMat.backFaceCulling = false;
        labelPlane.material = labelMat;

        // 랙 컨테이너에 메타데이터 추가
        rackContainer.metadata = { rackId: rack.id, originalZ: posZ };

        return rackContainer;
      };

      // 6개 랙 생성 (2행 3열)
      const rackPositions = [
        { id: "A1", x: -3.5, z: -2 },
        { id: "A2", x: 0, z: -2 },
        { id: "A3", x: 3.5, z: -2 },
        { id: "B1", x: -3.5, z: 2 },
        { id: "B2", x: 0, z: 2 },
        { id: "B3", x: 3.5, z: 2 },
      ];

      rackPositions.forEach(pos => {
        const rackData = racksDataRef.current.find(r => r.id === pos.id);
        if (rackData) {
          const rackMesh = createRack(rackData, pos.x, pos.z);
          rackMeshesRef.current.set(pos.id, rackMesh);
        }
      });

      // 누수선 생성 (벽면을 따라 한 바퀴 연결)
      const leakLineY = ceilingHeight / 2; // 바닥과 천장 중간 높이
      const leakLineThickness = 0.06;
      const wallOffset = 0.05; // 벽에서 약간 띄움

      // 4개 벽면 (뒤쪽 -> 오른쪽 -> 앞쪽 -> 왼쪽)
      const leakWalls = [
        { id: "A1", type: "back", x1: -10, x2: 10, z: -6 + wallOffset, labelX: 0, labelZ: -6 + 0.1, rotY: 0 },
        { id: "A2", type: "right", z1: -6, z2: 6, x: 10 - wallOffset, labelX: 10 - 0.1, labelZ: 0, rotY: Math.PI / 2 },
        { id: "A3", type: "front", x1: 10, x2: -10, z: 6 - wallOffset, labelX: 0, labelZ: 6 - 0.1, rotY: Math.PI },
        { id: "A4", type: "left", z1: 6, z2: -6, x: -10 + wallOffset, labelX: -10 + 0.1, labelZ: 0, rotY: -Math.PI / 2 },
      ];

      // 누수선 재질 (노란색, 발광)
      const leakLineMat = new BABYLON.StandardMaterial("leakLineMat", scene);
      leakLineMat.diffuseColor = new BABYLON.Color3(1, 0.85, 0);
      leakLineMat.emissiveColor = new BABYLON.Color3(0.6, 0.5, 0);

      leakWalls.forEach(wall => {
        let leakLine;

        if (wall.type === "back" || wall.type === "front") {
          // 가로 벽 (x 방향)
          const length = Math.abs(wall.x2 - wall.x1);
          leakLine = BABYLON.MeshBuilder.CreateBox(`leakLine-${wall.id}`, {
            width: length,
            height: leakLineThickness,
            depth: leakLineThickness,
          }, scene);
          leakLine.position = new BABYLON.Vector3((wall.x1 + wall.x2) / 2, leakLineY, wall.z);
        } else {
          // 세로 벽 (z 방향)
          const length = Math.abs(wall.z2 - wall.z1);
          leakLine = BABYLON.MeshBuilder.CreateBox(`leakLine-${wall.id}`, {
            width: leakLineThickness,
            height: leakLineThickness,
            depth: length,
          }, scene);
          leakLine.position = new BABYLON.Vector3(wall.x, leakLineY, (wall.z1 + wall.z2) / 2);
        }

        leakLine.material = leakLineMat;
        glowLayer.addIncludedOnlyMesh(leakLine);

        // 라벨 (각 선 중앙 위, 항상 카메라를 바라봄)
        const labelPlane = BABYLON.MeshBuilder.CreatePlane(`leakLabel-${wall.id}`, {
          width: 0.6,
          height: 0.3,
        }, scene);
        labelPlane.position = new BABYLON.Vector3(wall.labelX, leakLineY + 0.3, wall.labelZ);
        labelPlane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;

        const labelTexture = new BABYLON.DynamicTexture(`leakLabelTex-${wall.id}`, { width: 128, height: 64 }, scene, false);
        labelTexture.hasAlpha = true;
        const ctx = labelTexture.getContext();
        ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
        ctx.fillRect(0, 0, 128, 64);
        ctx.strokeStyle = "#FFD700";
        ctx.lineWidth = 3;
        ctx.strokeRect(2, 2, 124, 60);
        ctx.font = "bold 36px Arial";
        ctx.fillStyle = "#FFD700";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(wall.id, 64, 32);
        labelTexture.update();

        const labelMat = new BABYLON.StandardMaterial(`leakLabelMat-${wall.id}`, scene);
        labelMat.diffuseTexture = labelTexture;
        labelMat.emissiveTexture = labelTexture;
        labelMat.opacityTexture = labelTexture;
        labelMat.disableLighting = true;
        labelMat.backFaceCulling = false;
        labelPlane.material = labelMat;
      });

      // 코너 연결부 (4개 모서리)
      const corners = [
        { x: -10 + wallOffset, z: -6 + wallOffset },
        { x: 10 - wallOffset, z: -6 + wallOffset },
        { x: 10 - wallOffset, z: 6 - wallOffset },
        { x: -10 + wallOffset, z: 6 - wallOffset },
      ];

      corners.forEach((corner, i) => {
        const cornerBox = BABYLON.MeshBuilder.CreateBox(`leakCorner-${i}`, {
          width: leakLineThickness * 2,
          height: leakLineThickness * 2,
          depth: leakLineThickness * 2,
        }, scene);
        cornerBox.position = new BABYLON.Vector3(corner.x, leakLineY, corner.z);
        cornerBox.material = leakLineMat;
        glowLayer.addIncludedOnlyMesh(cornerBox);
      });

      // 유닛 클릭 애니메이션
      const animateUnit = (unitKey: string, pullOut: boolean) => {
        if (animatingRef.current) return;
        animatingRef.current = true;

        const unitContainer = unitMeshesRef.current.get(unitKey);
        if (!unitContainer) {
          animatingRef.current = false;
          return;
        }

        const targetZ = pullOut ? 0.8 : 0; // 로컬 좌표 기준
        const startZ = unitContainer.position.z - 0.02; // 원래 위치 기준으로 계산
        const duration = 300; // ms
        const startTime = Date.now();

        const animate = () => {
          const elapsed = Date.now() - startTime;
          const progress = Math.min(elapsed / duration, 1);

          // easeOutCubic
          const eased = 1 - Math.pow(1 - progress, 3);

          unitContainer.position.z = 0.02 + startZ + (targetZ - startZ) * eased;

          if (progress < 1) {
            requestAnimationFrame(animate);
          } else {
            animatingRef.current = false;
          }
        };

        animate();
      };

      // 클릭 이벤트 처리
      scene.onPointerDown = (evt, pickResult) => {
        if (pickResult.hit && pickResult.pickedMesh) {
          let clickedMesh = pickResult.pickedMesh;

          // 유닛 클릭 확인 (부모 컨테이너 탐색)
          let targetMesh: any = clickedMesh;
          let foundUnit = false;
          let rackId: string | null = null;
          let unit: ServerUnit | null = null;

          // 클릭된 메시 또는 부모에서 유닛 메타데이터 찾기
          while (targetMesh) {
            if (targetMesh.metadata && targetMesh.metadata.unit) {
              rackId = targetMesh.metadata.rackId;
              unit = targetMesh.metadata.unit;
              foundUnit = true;
              break;
            }
            targetMesh = targetMesh.parent;
          }

          if (foundUnit && rackId && unit) {
            const unitKey = `${rackId}-${unit.id}`;

            // 현재 튀어나온 유닛이 있으면 들여보냄
            if (pulledOutUnitRef.current && pulledOutUnitRef.current !== unitKey) {
              animateUnit(pulledOutUnitRef.current, false);
            }

            // 같은 유닛 재클릭 시 들어감
            if (pulledOutUnitRef.current === unitKey) {
              animateUnit(unitKey, false);
              pulledOutUnitRef.current = null;
              onSelectUnit(null, null);
            } else {
              // 새 유닛 튀어나옴
              animateUnit(unitKey, true);
              pulledOutUnitRef.current = unitKey;
              onSelectUnit(unit, rackId);
            }
            return;
          }

          // 랙 프레임 클릭 확인 (부모 탐색) - 랙 프레임 클릭 시 아무것도 하지 않음
          // (유닛 클릭만 처리)
        }
      };

      // LED 깜빡임 애니메이션
      let animTime = 0;
      scene.registerBeforeRender(() => {
        animTime += 0.03;

        // LED 펄스 효과
        rackMeshesRef.current.forEach((rackMesh, rackId) => {
          const rackData = racksDataRef.current.find(r => r.id === rackId);
          if (!rackData) return;

          rackData.units.forEach(unit => {
            if (unit.type === "empty" || unit.status === "offline") return;

            const ledMesh = scene.getMeshByName(`led-${rackId}-${unit.id}`);
            if (ledMesh && ledMesh.material) {
              const pulse = 0.7 + Math.sin(animTime * 2 + unit.id * 0.5) * 0.3;
              const baseColor = getStatusColor(unit.status, BABYLON);
              (ledMesh.material as any).emissiveColor = baseColor.scale(pulse);
            }

            // 두 번째 LED
            const led2Mesh = scene.getMeshByName(`led2-${rackId}-${unit.id}`);
            if (led2Mesh && led2Mesh.material) {
              const pulse = 0.7 + Math.sin(animTime * 2 + unit.id * 0.5 + 0.5) * 0.3;
              (led2Mesh.material as any).emissiveColor = new BABYLON.Color3(0, pulse, 0);
            }
          });
        });
      });

      engine.runRenderLoop(() => scene.render());

      const handleResize = () => engine.resize();
      window.addEventListener("resize", handleResize);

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
      rackMeshesRef.current.clear();
      unitMeshesRef.current.clear();
    };
  }, [getStatusColor, getTypeColor, onSelectUnit]);

  return (
    <canvas ref={canvasRef} className="w-full h-full" />
  );
};

export default function IDCPage() {
  const router = useRouter();
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const [racks, setRacks] = useState<Rack[]>([]);
  const [selectedUnit, setSelectedUnit] = useState<ServerUnit | null>(null);
  const [selectedRackId, setSelectedRackId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/login");
      return;
    }
    setLoading(false);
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

  useEffect(() => {
    const rackData = [
      generateRackData("A1", "RACK-A1"),
      generateRackData("A2", "RACK-A2"),
      generateRackData("A3", "RACK-A3"),
      generateRackData("B1", "RACK-B1"),
      generateRackData("B2", "RACK-B2"),
      generateRackData("B3", "RACK-B3"),
    ];
    setRacks(rackData);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setRacks(prev => prev.map(rack => ({
        ...rack,
        units: rack.units.map(unit => {
          if (unit.type === "empty") return unit;
          return {
            ...unit,
            cpu: Math.min(100, Math.max(0, (unit.cpu || 50) + (Math.random() - 0.5) * 10)),
            memory: Math.min(100, Math.max(0, (unit.memory || 50) + (Math.random() - 0.5) * 5)),
            temperature: Math.min(80, Math.max(30, (unit.temperature || 45) + (Math.random() - 0.5) * 3)),
          };
        })
      })));
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const handleSelectUnit = useCallback((unit: ServerUnit | null, rackId: string | null) => {
    setSelectedUnit(unit);
    setSelectedRackId(rackId);
  }, []);

  const stats = {
    totalUnits: racks.reduce((sum, r) => sum + r.units.filter(u => u.type !== "empty").length, 0),
    onlineUnits: racks.reduce((sum, r) => sum + r.units.filter(u => u.status === "online").length, 0),
    warningUnits: racks.reduce((sum, r) => sum + r.units.filter(u => u.status === "warning").length, 0),
    errorUnits: racks.reduce((sum, r) => sum + r.units.filter(u => u.status === "error").length, 0),
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-400"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-900">
      <header className="bg-blue-700 text-white shadow-lg">
        <div className="flex items-center justify-between px-4 py-3">
          <h1 className="text-xl font-bold">BLUEMAX</h1>
          <div className="flex items-center space-x-3">
            <span className="text-sm text-blue-200">Rack</span>
            <button onClick={logout} className="text-sm bg-red-600 px-3 py-1 rounded hover:bg-red-700">
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-28 bg-blue-900 flex flex-col py-4 space-y-2 flex-shrink-0">
          <button onClick={() => router.push("/dashboard")} className="px-4 py-3 text-left text-white text-sm font-medium hover:bg-blue-800">
            대시보드
          </button>
          <button onClick={() => router.push("/attacks")} className="px-4 py-3 text-left text-white text-sm font-medium hover:bg-blue-800">
            공격 탐지
          </button>
          <button onClick={() => router.push("/attacks2")} className="px-4 py-3 text-left text-white text-sm font-medium hover:bg-blue-800">
            공격 탐지2
          </button>
          <button className="px-4 py-3 text-left text-white text-sm font-medium bg-blue-700">
            Rack
          </button>
          <button onClick={() => router.push("/query")} className="px-4 py-3 text-left text-white text-sm font-medium hover:bg-blue-800">
            쿼리
          </button>
          <button className="px-4 py-3 text-left text-white text-sm font-medium hover:bg-blue-800">
            설정
          </button>
        </aside>

        <main className="flex-1 flex flex-col overflow-hidden">
          <div className="bg-gray-800 border-b border-gray-700 p-4">
            <div className="flex gap-4">
              <div className="flex-1 bg-gray-900 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-gray-400 mb-3">Server Status</h3>
                <div className="grid grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-cyan-400">{stats.totalUnits}</div>
                    <div className="text-xs text-gray-400">Total</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-400">{stats.onlineUnits}</div>
                    <div className="text-xs text-gray-400">Online</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-yellow-400">{stats.warningUnits}</div>
                    <div className="text-xs text-gray-400">Warning</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-400">{stats.errorUnits}</div>
                    <div className="text-xs text-gray-400">Error</div>
                  </div>
                </div>
              </div>

              <div className="w-64 bg-gray-900 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-gray-400 mb-3">Legend</h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded" style={{ background: "linear-gradient(180deg, #1a4a6e 0%, #0d2840 100%)" }}></span>
                    <span className="text-gray-300">Server</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded" style={{ background: "linear-gradient(180deg, #4a3a6e 0%, #2d1f4a 100%)" }}></span>
                    <span className="text-gray-300">Storage</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded" style={{ background: "linear-gradient(180deg, #6e3a3a 0%, #4a1f1f 100%)" }}></span>
                    <span className="text-gray-300">Network</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: "#39FF14", boxShadow: "0 0 5px #39FF14" }}></span>
                    <span className="text-gray-300">Online</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: "#FFD700", boxShadow: "0 0 5px #FFD700" }}></span>
                    <span className="text-gray-300">Warning</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: "#FF4444", boxShadow: "0 0 5px #FF4444" }}></span>
                    <span className="text-gray-300">Error</span>
                  </div>
                </div>
              </div>

              <div className="w-48 bg-gray-900 rounded-lg p-4 border border-cyan-500/30">
                <h3 className="text-sm font-semibold text-cyan-400 mb-2">Instructions</h3>
                <p className="text-xs text-gray-400">Click on a rack or unit to pull it out. Click again or another rack to push it back.</p>
                <p className="text-xs text-gray-400 mt-2">Use mouse to rotate and zoom the 3D view.</p>
              </div>
            </div>
          </div>

          <div
            ref={canvasContainerRef}
            className="flex-1 overflow-hidden relative"
            style={{ background: "radial-gradient(ellipse at center, #0a1520 0%, #050a0f 100%)" }}
          >
            {racks.length > 0 ? (
              <RackScene
                racks={racks}
                onSelectUnit={handleSelectUnit}
                selectedUnit={selectedUnit}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-400"></div>
              </div>
            )}

            {/* 우측 상단 상태 아이콘 */}
            <div className="absolute top-4 right-4 flex gap-3">
              {/* 누수 */}
              <div className="flex flex-col items-center bg-black/70 rounded-lg p-2 min-w-[60px]">
                <svg className="w-6 h-6 text-cyan-400" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2c-5.33 4.55-8 8.48-8 11.8 0 4.98 3.8 8.2 8 8.2s8-3.22 8-8.2c0-3.32-2.67-7.25-8-11.8zm0 18c-3.35 0-6-2.57-6-6.2 0-2.34 1.95-5.44 6-9.14 4.05 3.7 6 6.79 6 9.14 0 3.63-2.65 6.2-6 6.2z"/>
                </svg>
                <span className="text-[10px] text-gray-300 mt-1">누수</span>
                <span className="text-xs font-bold text-green-400">정상</span>
              </div>

              {/* 화재 */}
              <div className="flex flex-col items-center bg-black/70 rounded-lg p-2 min-w-[60px]">
                <svg className="w-6 h-6 text-orange-500" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 12.9l-2.13 2.09c-.56.56-.87 1.29-.87 2.07C9 18.68 10.35 20 12 20s3-1.32 3-2.94c0-.78-.31-1.52-.87-2.07L12 12.9zm0-10.9l-3.41 5.42c-.78 1.24-1.26 2.65-1.42 4.09-.14 1.28.1 2.59.71 3.75l.14.27 2.13-2.09c.56-.56.87-1.29.87-2.07 0-.78-.31-1.52-.87-2.07L12 7.2l2.13 2.09c-.56.56-.87 1.29-.87 2.07 0 .78.31 1.52.87 2.07l2.13 2.09.14-.27c.61-1.16.85-2.47.71-3.75-.16-1.44-.64-2.85-1.42-4.09L12 2z"/>
                </svg>
                <span className="text-[10px] text-gray-300 mt-1">화재</span>
                <span className="text-xs font-bold text-green-400">정상</span>
              </div>

              {/* 온도 */}
              <div className="flex flex-col items-center bg-black/70 rounded-lg p-2 min-w-[60px]">
                <svg className="w-6 h-6 text-red-400" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M15 13V5c0-1.66-1.34-3-3-3S9 3.34 9 5v8c-1.21.91-2 2.37-2 4 0 2.76 2.24 5 5 5s5-2.24 5-5c0-1.63-.79-3.09-2-4zm-4-8c0-.55.45-1 1-1s1 .45 1 1h-1v1h1v2h-1v1h1v2h-2V5z"/>
                </svg>
                <span className="text-[10px] text-gray-300 mt-1">온도</span>
                <span className="text-xs font-bold text-yellow-400">24°C</span>
              </div>
            </div>
          </div>
        </main>

        <aside className="w-72 bg-gray-800 p-4 overflow-y-auto border-l border-gray-700">
          <h2 className="text-sm font-semibold text-white mb-4">Unit Details</h2>

          {selectedUnit ? (
            <div className="space-y-4">
              <div className="bg-gray-900 rounded-lg p-3">
                <h3 className="text-xs text-gray-400 mb-2">Basic Info</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Rack:</span>
                    <span className="text-cyan-400 font-bold">{selectedRackId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Name:</span>
                    <span className="text-white font-mono text-xs">{selectedUnit.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Type:</span>
                    <span className="text-cyan-400 capitalize">{selectedUnit.type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Position:</span>
                    <span className="text-white">{selectedUnit.position}U - {selectedUnit.position + selectedUnit.height - 1}U</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Height:</span>
                    <span className="text-white">{selectedUnit.height}U</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Status:</span>
                    <span className={`px-2 py-0.5 rounded text-xs ${
                      selectedUnit.status === "online" ? "bg-green-500/20 text-green-400" :
                      selectedUnit.status === "warning" ? "bg-yellow-500/20 text-yellow-400" :
                      selectedUnit.status === "error" ? "bg-red-500/20 text-red-400" :
                      "bg-gray-500/20 text-gray-400"
                    }`}>
                      {selectedUnit.status.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>

              {selectedUnit.cpu !== undefined && (
                <div className="bg-gray-900 rounded-lg p-3">
                  <h3 className="text-xs text-gray-400 mb-2">Resource Usage</h3>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-400">CPU</span>
                        <span className="text-white">{selectedUnit.cpu?.toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-gray-700 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all duration-500 ${
                            (selectedUnit.cpu || 0) > 80 ? "bg-red-500" :
                            (selectedUnit.cpu || 0) > 60 ? "bg-yellow-500" :
                            "bg-green-500"
                          }`}
                          style={{ width: `${selectedUnit.cpu}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-400">Memory</span>
                        <span className="text-white">{selectedUnit.memory?.toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-gray-700 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all duration-500 ${
                            (selectedUnit.memory || 0) > 80 ? "bg-red-500" :
                            (selectedUnit.memory || 0) > 60 ? "bg-yellow-500" :
                            "bg-cyan-500"
                          }`}
                          style={{ width: `${selectedUnit.memory}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-400">Temperature</span>
                        <span className="text-white">{selectedUnit.temperature?.toFixed(1)}C</span>
                      </div>
                      <div className="w-full bg-gray-700 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all duration-500 ${
                            (selectedUnit.temperature || 0) > 70 ? "bg-red-500" :
                            (selectedUnit.temperature || 0) > 55 ? "bg-yellow-500" :
                            "bg-blue-500"
                          }`}
                          style={{ width: `${((selectedUnit.temperature || 30) - 30) / 50 * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-gray-500 text-sm text-center py-8">
              <div className="mb-2">Click on a rack or unit to view details</div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
