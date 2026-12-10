import { useEffect, useRef, useState } from 'react';
import type { VisualMode } from '../data/projects';
import esdrWaveform from '../data/esdrWaveform.json';
import {
  EDGE_BOARD_EVENTS,
  NORDTRAKT_ROOMS,
  V3C_EMBEDDING_NODES,
  V3C_QUERY_ANCHORS,
  V3C_QUERY_POOL,
} from '../data/visualData';

interface VcdSignal {
  name: string;
  label: string;
  transitions: [number, number][];
}

const ESDR_SIGNALS = esdrWaveform.signals as VcdSignal[];
const ESDR_DURATION_NS = esdrWaveform.durationNs;

function valueAtTime(transitions: [number, number][], timeNs: number): number {
  let val = transitions[0]?.[1] ?? 0;
  for (let i = 0; i < transitions.length; i++) {
    if (transitions[i][0] <= timeNs) {
      val = transitions[i][1];
    } else {
      break;
    }
  }
  return val;
}

interface MountainCarState {
  x: number;
  v: number;
  phi: number;
  action: number;
}

function buildMountainCarTrajectory(): MountainCarState[] {
  const states: MountainCarState[] = [];
  let x = -0.52;
  let v = 0;
  for (let step = 0; step < 200; step++) {
    const action = v >= 0 ? 2 : 0;
    const phi = 100 * (Math.sin(3 * x) + 0.5 * v * v * 20);
    states.push({ x, v, phi, action });
    if (x >= 0.5) break;
    v = Math.max(-0.07, Math.min(0.07, v + (action - 1) * 0.001 - 0.0025 * Math.cos(3 * x)));
    x = Math.max(-1.2, Math.min(0.6, x + v));
    if (x <= -1.2 && v < 0) v = 0;
  }
  return states;
}

const MOUNTAINCAR_TRAJECTORY = buildMountainCarTrajectory();

interface ProjectVisualProps {
  mode: VisualMode;
}

interface VisualLayerProps {
  mode: VisualMode;
  phase: 'entering' | 'active' | 'exiting';
}

function VisualLayer({ mode, phase }: VisualLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;

    let animId = 0;
    let width = 0;
    let height = 0;

    interface FlowParticle {
      x: number;
      y: number;
      speed: number;
      age: number;
      maxAge: number;
      rgb: string;
      pts: { x: number; y: number }[];
    }

    const FLOW_PALETTE = ['96, 165, 250', '129, 140, 248', '167, 139, 250'];
    const FLOW_MAX_TRAIL = 20;
    let flowParticles: FlowParticle[] = [];
    let lastFlowSec = 0;

    const fieldAngle = (x: number, y: number, t: number) => {
      const nx = x / Math.max(1, width);
      const ny = y / Math.max(1, height);
      const drift = reducedMotion ? 0 : t * 0.12;
      const a1 = Math.sin(nx * 3.1 + drift) * Math.cos(ny * 2.7 - drift * 0.8);
      const a2 = Math.sin((nx + ny) * 2.2 - drift * 0.6) * 0.65;
      const a3 = Math.cos(nx * 4.8 - ny * 3.9 + drift * 0.5) * 0.35;
      return (a1 + a2 + a3) * Math.PI * 1.15;
    };

    const spawnParticle = (
      w: number,
      h: number,
      idx: number,
      stagger = false
    ): FlowParticle => {
      const x = reducedMotion
        ? ((idx % 13) + 0.5) * (w / 13)
        : Math.random() * w;
      const y = reducedMotion
        ? (Math.floor(idx / 13) + 0.5) * (h / 10)
        : Math.random() * h;
      const maxAge = reducedMotion ? 6.0 : 4.2 + Math.random() * 3.4;
      const p: FlowParticle = {
        x,
        y,
        speed: reducedMotion ? 56 : 38 + Math.random() * 38,
        age: stagger && !reducedMotion ? Math.random() * maxAge * 0.75 : 0,
        maxAge,
        rgb: FLOW_PALETTE[idx % FLOW_PALETTE.length],
        pts: [{ x, y }],
      };

      const warmSteps = reducedMotion ? 24 : stagger ? 12 : 0;
      for (let s = 0; s < warmSteps; s++) {
        const ang = fieldAngle(p.x, p.y, 0);
        p.x += Math.cos(ang) * p.speed * 0.032;
        p.y += Math.sin(ang) * p.speed * 0.032;
        if (p.x < -12 || p.x > w + 12 || p.y < -12 || p.y > h + 12) break;
        p.pts.push({ x: p.x, y: p.y });
        if (p.pts.length > FLOW_MAX_TRAIL) p.pts.shift();
      }
      return p;
    };

    const rebuildFlowField = (w: number, h: number) => {
      const count = 130;
      flowParticles = Array.from({ length: count }, (_, idx) =>
        spawnParticle(w, h, idx, true)
      );
      lastFlowSec = 0;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(320, Math.floor(rect.width));
      height = Math.max(320, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rebuildFlowField(width, height);
    };

    const drawOverview = (t: number) => {
      ctx.clearRect(0, 0, width, height);

      if (!reducedMotion) {
        const dt = lastFlowSec === 0 ? 0.016 : Math.min(0.05, Math.max(0.001, t - lastFlowSec));
        lastFlowSec = t;

        for (let i = 0; i < flowParticles.length; i++) {
          const p = flowParticles[i];
          const ang = fieldAngle(p.x, p.y, t);
          p.x += Math.cos(ang) * p.speed * dt;
          p.y += Math.sin(ang) * p.speed * dt;
          p.age += dt;
          p.pts.push({ x: p.x, y: p.y });
          if (p.pts.length > FLOW_MAX_TRAIL) p.pts.shift();

          const out =
            p.x < -20 || p.x > width + 20 || p.y < -20 || p.y > height + 20;
          if (out || p.age >= p.maxAge) {
            flowParticles[i] = spawnParticle(width, height, i, false);
          }
        }
      }

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const p of flowParticles) {
        if (p.pts.length < 2) continue;
        const lifeRatio = p.age / p.maxAge;
        const lifeFade = reducedMotion
          ? 0.85
          : lifeRatio < 0.15
            ? lifeRatio / 0.15
            : lifeRatio > 0.8
              ? (1 - lifeRatio) / 0.2
              : 1;
        const headAlpha = Math.max(0, Math.min(1, lifeFade)) * 0.58;
        if (headAlpha <= 0.02) continue;

        const tail = p.pts[0];
        const head = p.pts[p.pts.length - 1];
        const grad = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
        grad.addColorStop(0, `rgba(${p.rgb}, 0)`);
        grad.addColorStop(1, `rgba(${p.rgb}, ${headAlpha.toFixed(3)})`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        for (let k = 1; k < p.pts.length; k++) {
          ctx.lineTo(p.pts[k].x, p.pts[k].y);
        }
        ctx.stroke();

        ctx.fillStyle = `rgba(${p.rgb}, ${(headAlpha * 1.15).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(167, 139, 250, 0.68)';
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillText('VECTOR_FIELD · FLOW_STREAMLINES · LIVE', 28, height - 24);
    };

    const clampNorm = (v: number) => Math.max(0.05, Math.min(0.95, v));

    const nodeSeeds = V3C_EMBEDDING_NODES.map((node) => ({
      ...node,
      baseNx: clampNorm(node.nx + (Math.random() - 0.5) * 0.064),
      baseNy: clampNorm(node.ny + (Math.random() - 0.5) * 0.064),
      ampX: 6 + Math.random() * 8,
      ampY: 6 + Math.random() * 8,
      freqX: 0.35 + Math.random() * 0.5,
      freqY: 0.35 + Math.random() * 0.5,
      phaseX: Math.random() * Math.PI * 2,
      phaseY: Math.random() * Math.PI * 2,
    }));

    const pickDifferentIndex = (cur: number, len: number) => {
      if (len <= 1) return 0;
      let next = Math.floor(Math.random() * len);
      if (next === cur) next = (cur + 1 + Math.floor(Math.random() * (len - 1))) % len;
      return next;
    };

    const initialCluster = Math.floor(Math.random() * V3C_QUERY_ANCHORS.length);
    const initialQueryIdx = Math.floor(Math.random() * V3C_QUERY_POOL.length);
    const qState = {
      curCluster: initialCluster,
      nextCluster: pickDifferentIndex(initialCluster, V3C_QUERY_ANCHORS.length),
      curNx: clampNorm(V3C_QUERY_ANCHORS[initialCluster].nx + (Math.random() - 0.5) * 0.06),
      curNy: clampNorm(V3C_QUERY_ANCHORS[initialCluster].ny + (Math.random() - 0.5) * 0.06),
      nextNx: clampNorm(V3C_QUERY_ANCHORS[initialCluster].nx),
      nextNy: clampNorm(V3C_QUERY_ANCHORS[initialCluster].ny),
      queryIdx: initialQueryIdx,
      queryCount: 1,
      phaseStartSec: 0,
      holdSec: 3.4 + Math.random() * 2.2,
      glideSec: 1.0,
      initializedNext: false,
    };

    const drawVideoRetrieval = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      const pad = 28;

      V3C_QUERY_ANCHORS.forEach((anchor, cIdx) => {
        const cx = anchor.nx * width;
        const cy = anchor.ny * height;
        const r = Math.min(width, height) * 0.24;
        const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        halo.addColorStop(
          0,
          cIdx % 2 === 0 ? 'rgba(96, 165, 250, 0.20)' : 'rgba(167, 139, 250, 0.20)'
        );
        halo.addColorStop(1, 'rgba(7, 7, 13, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      });

      const resolvedNodes = nodeSeeds.map((node) => {
        if (reducedMotion) {
          return {
            ...node,
            x: node.nx * width,
            y: node.ny * height,
          };
        }
        const dx = Math.sin(t * node.freqX + node.phaseX) * node.ampX;
        const dy = Math.cos(t * node.freqY + node.phaseY) * node.ampY;
        return {
          ...node,
          x: node.baseNx * width + dx,
          y: node.baseNy * height + dy,
        };
      });

      let qx = V3C_QUERY_ANCHORS[0].nx * width;
      let qy = V3C_QUERY_ANCHORS[0].ny * height;
      let activeCollection = V3C_QUERY_ANCHORS[0].collection;
      let activeDim = V3C_QUERY_ANCHORS[0].dim;
      let activeQueryLabel = V3C_QUERY_ANCHORS[0].queryLabel;

      if (!reducedMotion) {
        if (!qState.initializedNext) {
          const nc = qState.nextCluster;
          qState.nextNx = clampNorm(
            V3C_QUERY_ANCHORS[nc].nx + (Math.random() - 0.5) * 0.076
          );
          qState.nextNy = clampNorm(
            V3C_QUERY_ANCHORS[nc].ny + (Math.random() - 0.5) * 0.076
          );
          qState.phaseStartSec = t;
          qState.initializedNext = true;
        }

        let elapsed = t - qState.phaseStartSec;
        if (elapsed >= qState.holdSec + qState.glideSec) {
          qState.curCluster = qState.nextCluster;
          qState.curNx = qState.nextNx;
          qState.curNy = qState.nextNy;
          qState.nextCluster = pickDifferentIndex(
            qState.curCluster,
            V3C_QUERY_ANCHORS.length
          );
          const nc = qState.nextCluster;
          qState.nextNx = clampNorm(
            V3C_QUERY_ANCHORS[nc].nx + (Math.random() - 0.5) * 0.076
          );
          qState.nextNy = clampNorm(
            V3C_QUERY_ANCHORS[nc].ny + (Math.random() - 0.5) * 0.076
          );
          qState.queryIdx = pickDifferentIndex(
            qState.queryIdx,
            V3C_QUERY_POOL.length
          );
          qState.queryCount += 1;
          qState.holdSec = 3.4 + Math.random() * 2.2;
          qState.phaseStartSec = t;
          elapsed = 0;
        }

        const glide =
          elapsed <= qState.holdSec
            ? 0
            : Math.min(1, (elapsed - qState.holdSec) / qState.glideSec);
        const smooth = glide * glide * (3 - 2 * glide);

        qx = (qState.curNx + (qState.nextNx - qState.curNx) * smooth) * width;
        qy = (qState.curNy + (qState.nextNy - qState.curNy) * smooth) * height;

        const qSpec = V3C_QUERY_POOL[qState.queryIdx];
        const qNum = String(qState.queryCount).padStart(2, '0');
        activeCollection = qSpec.collection;
        activeDim = qSpec.dim;
        activeQueryLabel = `q_${qNum}: ${qSpec.text}`;
      }

      ctx.lineWidth = 1;
      for (let i = 0; i < resolvedNodes.length; i++) {
        for (let j = i + 1; j < resolvedNodes.length; j++) {
          if (resolvedNodes[i].cluster !== resolvedNodes[j].cluster) continue;
          const dist = Math.hypot(
            resolvedNodes[i].x - resolvedNodes[j].x,
            resolvedNodes[i].y - resolvedNodes[j].y
          );
          if (dist < Math.min(width, height) * 0.22) {
            ctx.strokeStyle = 'rgba(129, 140, 248, 0.22)';
            ctx.beginPath();
            ctx.moveTo(resolvedNodes[i].x, resolvedNodes[i].y);
            ctx.lineTo(resolvedNodes[j].x, resolvedNodes[j].y);
            ctx.stroke();
          }
        }
      }

      const diag = Math.hypot(width, height);
      const ranked = resolvedNodes
        .map((n) => {
          const dist = Math.hypot(n.x - qx, n.y - qy);
          const sim = Math.max(0.68, Math.min(0.98, 0.99 - (dist / diag) * 0.95));
          return { node: n, dist, sim };
        })
        .sort((a, b) => a.dist - b.dist);

      const topK = ranked.slice(0, 4);
      const topIds = new Set(topK.map((item) => item.node.id));

      const ringCount = reducedMotion ? 1 : 2;
      for (let rIdx = 0; rIdx < ringCount; rIdx++) {
        const ringPhase = reducedMotion ? 0.55 : (t * 0.45 + rIdx * 0.5) % 1;
        const maxRadius = Math.min(width, height) * 0.22;
        const radius = 14 + ringPhase * maxRadius;
        const alpha = (1 - ringPhase) * 0.65;
        ctx.strokeStyle = `rgba(167, 139, 250, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(qx, qy, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.font = '10px "JetBrains Mono", monospace';
      const drawEdgeSafeLabel = (
        text: string,
        anchorX: number,
        anchorY: number,
        color: string,
        preferInwardRightEdge = true
      ) => {
        const labelW = ctx.measureText(text).width;
        const placeLeft = preferInwardRightEdge && anchorX > width * 0.72;
        const rawX = placeLeft ? anchorX - labelW - 10 : anchorX + 10;
        const labelX = Math.max(16, Math.min(width - labelW - 16, rawX));
        const labelY = Math.max(22, Math.min(height - 42, anchorY - 6));
        ctx.fillStyle = color;
        ctx.fillText(text, labelX, labelY);
      };

      topK.forEach(({ node, sim }, rankIdx) => {
        const edgeGrad = ctx.createLinearGradient(qx, qy, node.x, node.y);
        edgeGrad.addColorStop(0, 'rgba(167, 139, 250, 0.92)');
        edgeGrad.addColorStop(1, 'rgba(96, 165, 250, 0.72)');
        ctx.strokeStyle = edgeGrad;
        ctx.lineWidth = rankIdx === 0 ? 2.4 : 1.7;
        ctx.beginPath();
        ctx.moveTo(qx, qy);
        ctx.lineTo(node.x, node.y);
        ctx.stroke();

        if (!reducedMotion) {
          const pProgress = (t * 0.68 + rankIdx * 0.21) % 1;
          const px = qx + (node.x - qx) * pProgress;
          const py = qy + (node.y - qy) * pProgress;
          ctx.fillStyle = 'rgba(221, 214, 254, 0.92)';
          ctx.beginPath();
          ctx.arc(px, py, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        drawEdgeSafeLabel(
          `${node.id} · ${sim.toFixed(2)}`,
          node.x,
          node.y,
          'rgba(238, 240, 255, 0.88)'
        );
      });

      resolvedNodes.forEach((n) => {
        const isHit = topIds.has(n.id);
        ctx.fillStyle = isHit
          ? 'rgba(167, 139, 250, 0.98)'
          : 'rgba(129, 140, 248, 0.58)';
        ctx.beginPath();
        ctx.arc(n.x, n.y, isHit ? 5 : 3, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = '#ddd6fe';
      ctx.beginPath();
      ctx.arc(qx, qy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.95)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.font = '600 11px "JetBrains Mono", monospace';
      drawEdgeSafeLabel(
        `${activeQueryLabel} · ${activeDim}d`,
        qx,
        qy + 10,
        'rgba(238, 240, 255, 0.94)'
      );

      ctx.fillStyle = 'rgba(167, 139, 250, 0.78)';
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillText(
        `QDRANT · ${activeCollection} · ${activeQueryLabel} · top-4 cosine`,
        pad,
        height - 24
      );
    };

    const drawSmartBook = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      const pad = 28;
      const bottomBand = 46;
      const cols = width >= 1100 ? 6 : width >= 720 ? 4 : 3;
      const rows = Math.ceil(NORDTRAKT_ROOMS.length / cols);
      const gap = 12;
      const cardW = (width - pad * 2 - gap * (cols - 1)) / cols;
      const cardH = Math.max(
        76,
        (height - pad - bottomBand - gap * (rows - 1)) / rows
      );

      const cycle = reducedMotion ? -1 : Math.floor(t * 0.55) % NORDTRAKT_ROOMS.length;

      NORDTRAKT_ROOMS.forEach((room, idx) => {
        const c = idx % cols;
        const r = Math.floor(idx / cols);
        const x = pad + c * (cardW + gap);
        const y = pad + r * (cardH + gap);

        let status = room.baseStatus;
        let ppl = room.peopleCount;
        if (idx === cycle) {
          status = room.baseStatus === 'OCCUPIED' ? 'RECLAIMED' : 'OCCUPIED';
          ppl = status === 'OCCUPIED' ? Math.max(2, Math.round(room.capacity * 0.45)) : 0;
        }

        const pulse = reducedMotion ? 0.68 : 0.52 + 0.38 * Math.sin(t * 2.1 + idx * 0.8);
        let stroke = 'rgba(96, 165, 250, 0.30)';
        let dotColor = `rgba(96, 165, 250, ${pulse.toFixed(2)})`;
        let statusColor = 'rgba(147, 197, 253, 0.62)';
        let statusText = `FREE · 0/${room.capacity}`;

        if (status === 'OCCUPIED') {
          stroke = 'rgba(129, 140, 248, 0.38)';
          dotColor = `rgba(129, 140, 248, ${pulse.toFixed(2)})`;
          statusColor = 'rgba(165, 180, 252, 0.68)';
          statusText = `OCCUPIED · ${ppl} ppl · ${room.noiseDb}dB`;
        } else if (status === 'BELONGINGS') {
          stroke = 'rgba(192, 132, 252, 0.40)';
          dotColor = `rgba(192, 132, 252, ${pulse.toFixed(2)})`;
          statusColor = 'rgba(216, 180, 254, 0.70)';
          statusText = `BELONGINGS · ${room.confidence.toFixed(2)}`;
        } else if (status === 'RECLAIMED') {
          stroke = 'rgba(167, 139, 250, 0.46)';
          dotColor = `rgba(167, 139, 250, ${pulse.toFixed(2)})`;
          statusColor = 'rgba(196, 181, 253, 0.76)';
          statusText = `GHOST -> RECLAIMED`;
        }

        ctx.fillStyle = 'rgba(13, 15, 27, 0.42)';
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x, y, cardW, cardH, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(x + cardW - 15, y + 17, 3.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(238, 240, 255, 0.48)';
        ctx.font = '600 12px "JetBrains Mono", monospace';
        ctx.fillText(room.id, x + 13, y + 21);

        ctx.fillStyle = 'rgba(148, 163, 184, 0.36)';
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.fillText(`${room.floor} · cap ${room.capacity}`, x + 13, y + 38);

        ctx.fillStyle = statusColor;
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.fillText(statusText, x + 13, y + cardH - 13);
      });

      const eventIdx = reducedMotion
        ? 0
        : Math.floor(t / 3.2) % EDGE_BOARD_EVENTS.length;
      const tickerText = EDGE_BOARD_EVENTS[eventIdx];
      ctx.fillStyle = 'rgba(167, 139, 250, 0.58)';
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillText(tickerText, pad, height - 18);
    };

    const drawEsdr = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      const pad = 28;
      const colors = [
        'rgba(96, 165, 250, 0.64)',
        'rgba(129, 140, 248, 0.68)',
        'rgba(167, 139, 250, 0.72)',
        'rgba(196, 181, 253, 0.66)',
        'rgba(96, 165, 250, 0.60)',
      ];

      const windowNs = 3200;
      const windowStartNs = reducedMotion ? 150 : (t * 420) % ESDR_DURATION_NS;
      const windowEndNs = windowStartNs + windowNs;

      const topY = Math.max(60, height * 0.14);
      const usableH = height - topY * 2;
      const spacing = usableH / Math.max(1, ESDR_SIGNALS.length - 1);
      const waveAmp = Math.min(46, spacing * 0.45);
      const pxPerNs = width / windowNs;

      const drawSegment = (
        transitions: [number, number][],
        segStartNs: number,
        segEndNs: number,
        xOffsetPx: number,
        hiY: number,
        loY: number
      ) => {
        let curVal = valueAtTime(transitions, segStartNs);
        let curX = xOffsetPx;
        ctx.moveTo(curX, curVal ? hiY : loY);

        for (let i = 0; i < transitions.length; i++) {
          const [ts, val] = transitions[i];
          if (ts <= segStartNs) continue;
          if (ts > segEndNs) break;
          const nextX = xOffsetPx + (ts - segStartNs) * pxPerNs;
          const prevY = curVal ? hiY : loY;
          const nextY = val ? hiY : loY;
          ctx.lineTo(nextX, prevY);
          if (nextY !== prevY) {
            ctx.lineTo(nextX, nextY);
          }
          curVal = val;
          curX = nextX;
        }
        const endX = xOffsetPx + (segEndNs - segStartNs) * pxPerNs;
        ctx.lineTo(endX, curVal ? hiY : loY);
        return curVal;
      };

      ESDR_SIGNALS.forEach((sig, sIdx) => {
        const baseY = topY + sIdx * spacing - waveAmp / 2;
        const hiY = baseY;
        const loY = baseY + waveAmp;
        const color = colors[sIdx % colors.length];

        ctx.strokeStyle = 'rgba(139, 152, 255, 0.06)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, loY + 8);
        ctx.lineTo(width, loY + 8);
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.fillText(sig.label, pad, baseY + waveAmp / 2 + 4);

        ctx.strokeStyle = color;
        ctx.lineWidth = 1.8;
        ctx.beginPath();

        if (windowEndNs <= ESDR_DURATION_NS) {
          drawSegment(sig.transitions, windowStartNs, windowEndNs, 0, hiY, loY);
        } else {
          const firstDur = ESDR_DURATION_NS - windowStartNs;
          const splitX = firstDur * pxPerNs;
          const endVal = drawSegment(
            sig.transitions,
            windowStartNs,
            ESDR_DURATION_NS,
            0,
            hiY,
            loY
          );
          const wrapStartVal = valueAtTime(sig.transitions, 0);
          if (wrapStartVal !== endVal) {
            ctx.lineTo(splitX, wrapStartVal ? hiY : loY);
          }
          drawSegment(
            sig.transitions,
            0,
            windowEndNs - ESDR_DURATION_NS,
            splitX,
            hiY,
            loY
          );
        }
        ctx.stroke();
      });

      const startLabel = Math.floor(windowStartNs);
      const endLabel = Math.floor(windowEndNs % ESDR_DURATION_NS);
      ctx.fillStyle = 'rgba(167, 139, 250, 0.56)';
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillText(
        `VHDL VCD · tb_bu_tc_i2c_link · ${startLabel}–${endLabel}ns · PASS`,
        pad,
        height - 24
      );
    };

    const drawMountainCar = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      const pad = 28;
      const traj = MOUNTAINCAR_TRAJECTORY;
      const total = traj.length;

      const stepFloat = reducedMotion
        ? Math.floor(total * 0.68)
        : ((t * 15) % (total + 18));
      const idx = Math.min(total - 1, Math.floor(stepFloat));
      const nextIdx = Math.min(total - 1, idx + 1);
      const frac = stepFloat >= total - 1 ? 0 : stepFloat - idx;
      const a = traj[idx];
      const b = traj[nextIdx];
      const curX = a.x + (b.x - a.x) * frac;
      const curV = a.v + (b.v - a.v) * frac;
      const curPhi = a.phi + (b.phi - a.phi) * frac;

      const xMin = -1.2;
      const xMax = 0.6;
      const baseY = height * 0.62;
      const amp = Math.min(height * 0.24, 185);
      const toScreenX = (xVal: number) => ((xVal - xMin) / (xMax - xMin)) * width;
      const toScreenY = (xVal: number) => baseY - Math.sin(3 * xVal) * amp;

      ctx.strokeStyle = 'rgba(129, 140, 248, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = -1.0; gx <= 0.55; gx += 0.25) {
        const sx = toScreenX(gx);
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, height);
        ctx.stroke();
      }

      const samples = 140;
      const fillGrad = ctx.createLinearGradient(0, baseY - amp, 0, height);
      fillGrad.addColorStop(0, 'rgba(99, 102, 241, 0.14)');
      fillGrad.addColorStop(1, 'rgba(7, 7, 13, 0)');
      ctx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const xv = xMin + (i / samples) * (xMax - xMin);
        const sx = toScreenX(xv);
        const sy = toScreenY(xv);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fillStyle = fillGrad;
      ctx.fill();

      ctx.strokeStyle = 'rgba(129, 140, 248, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const xv = xMin + (i / samples) * (xMax - xMin);
        const sx = toScreenX(xv);
        const sy = toScreenY(xv);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      const goalX = toScreenX(0.5);
      const goalY = toScreenY(0.5);
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.45)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(goalX, Math.max(pad, goalY - 90));
      ctx.lineTo(goalX, goalY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = 'rgba(167, 139, 250, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(goalX, goalY);
      ctx.lineTo(goalX, goalY - 36);
      ctx.stroke();

      ctx.fillStyle = curX >= 0.5 ? 'rgba(196, 181, 253, 0.92)' : 'rgba(167, 139, 250, 0.72)';
      ctx.beginPath();
      ctx.moveTo(goalX, goalY - 36);
      ctx.lineTo(goalX + 20, goalY - 29);
      ctx.lineTo(goalX, goalY - 22);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(167, 139, 250, 0.56)';
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillText('goal x=0.5', Math.min(width - 78, goalX - 24), goalY + 18);

      const trailStart = Math.max(0, idx - 26);
      for (let i = trailStart; i < idx; i++) {
        const p0 = traj[i];
        const p1 = traj[i + 1];
        const alpha = ((i - trailStart + 1) / (idx - trailStart + 1)) * 0.55;
        ctx.strokeStyle = `rgba(96, 165, 250, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(toScreenX(p0.x), toScreenY(p0.x));
        ctx.lineTo(toScreenX(p1.x), toScreenY(p1.x));
        ctx.stroke();
      }

      const carSx = toScreenX(curX);
      const carSy = toScreenY(curX);
      const slopeScreen =
        (-3 * Math.cos(3 * curX) * amp) / (width / (xMax - xMin));
      const angle = Math.atan(slopeScreen);

      const glow = ctx.createRadialGradient(carSx, carSy, 2, carSx, carSy, 32);
      glow.addColorStop(0, 'rgba(167, 139, 250, 0.5)');
      glow.addColorStop(1, 'rgba(167, 139, 250, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(carSx, carSy, 32, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(carSx, carSy);
      ctx.rotate(angle);
      ctx.fillStyle = 'rgba(96, 165, 250, 0.9)';
      ctx.strokeStyle = 'rgba(224, 231, 255, 0.85)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(-12, -13, 24, 10, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(196, 181, 253, 0.92)';
      ctx.beginPath();
      ctx.arc(-7, -2, 3.2, 0, Math.PI * 2);
      ctx.arc(7, -2, 3.2, 0, Math.PI * 2);
      ctx.fill();

      const vecLen = curV * 520;
      if (Math.abs(vecLen) > 4) {
        ctx.strokeStyle = 'rgba(196, 181, 253, 0.8)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -19);
        ctx.lineTo(vecLen, -19);
        ctx.stroke();
      }
      ctx.restore();

      const boxW = Math.min(228, Math.max(150, width * 0.22));
      const boxH = Math.min(132, Math.max(96, height * 0.18));
      const boxX = pad;
      const boxY = pad + 8;

      ctx.fillStyle = 'rgba(12, 13, 24, 0.56)';
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 8);
      ctx.fill();
      ctx.stroke();

      const px = (xv: number) => boxX + 14 + ((xv - xMin) / (xMax - xMin)) * (boxW - 28);
      const py = (vv: number) => boxY + boxH - 18 - ((vv + 0.07) / 0.14) * (boxH - 38);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.beginPath();
      ctx.moveTo(boxX + 12, py(0));
      ctx.lineTo(boxX + boxW - 12, py(0));
      ctx.stroke();

      ctx.strokeStyle = 'rgba(129, 140, 248, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      traj.forEach((pt, i) => {
        const sx = px(pt.x);
        const sy = py(pt.v);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();

      ctx.strokeStyle = 'rgba(96, 165, 250, 0.86)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i <= idx; i++) {
        const sx = px(traj[i].x);
        const sy = py(traj[i].v);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.lineTo(px(curX), py(curV));
      ctx.stroke();

      ctx.fillStyle = 'rgba(196, 181, 253, 0.96)';
      ctx.beginPath();
      ctx.arc(px(curX), py(curV), 3.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(167, 139, 250, 0.68)';
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillText('phase space (x, v)', boxX + 12, boxY + 15);

      const vLabel = `${curV >= 0 ? '+' : ''}${curV.toFixed(3)}`;
      ctx.fillStyle = 'rgba(167, 139, 250, 0.56)';
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillText(
        `GYM MountainCar-v0 · step ${idx + 1}/${total} · x=${curX.toFixed(2)} · v=${vLabel} · Φ=${curPhi.toFixed(1)} · PER α=0.8`,
        pad,
        height - 24
      );
    };

    const renderFrame = (timeMs: number) => {
      const t = timeMs / 1000;
      if (mode === 'video-retrieval') {
        drawVideoRetrieval(t);
      } else if (mode === 'smart-book') {
        drawSmartBook(t);
      } else if (mode === 'esdr') {
        drawEsdr(t);
      } else if (mode === 'mountaincar') {
        drawMountainCar(t);
      } else {
        drawOverview(t);
      }

      if (!reducedMotion) {
        animId = requestAnimationFrame(renderFrame);
      }
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (reducedMotion) {
        renderFrame(0);
      }
    });
    ro.observe(canvas);

    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      cancelAnimationFrame(animId);
      if (reducedMotion) {
        renderFrame(0);
      } else {
        animId = requestAnimationFrame(renderFrame);
      }
    };
    motionQuery.addEventListener('change', onMotionChange);

    if (reducedMotion) {
      renderFrame(0);
    } else {
      animId = requestAnimationFrame(renderFrame);
    }

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      motionQuery.removeEventListener('change', onMotionChange);
    };
  }, [mode]);

  const phaseClass =
    phase === 'active'
      ? 'opacity-100 scale-100'
      : phase === 'entering'
        ? 'opacity-0 scale-[0.985]'
        : 'opacity-0 scale-[1.015]';

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 block h-full w-full transition-[opacity,transform] duration-500 ease-out ${phaseClass}`}
    />
  );
}

interface LayerItem {
  id: number;
  mode: VisualMode;
  phase: 'entering' | 'active' | 'exiting';
}

export default function ProjectVisual({ mode }: ProjectVisualProps) {
  const nextLayerIdRef = useRef(2);
  const [layers, setLayers] = useState<LayerItem[]>([
    { id: 1, mode, phase: 'active' },
  ]);
  const activeModeRef = useRef<VisualMode>(mode);

  useEffect(() => {
    if (mode === activeModeRef.current) return;
    activeModeRef.current = mode;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      const id = nextLayerIdRef.current++;
      setLayers([{ id, mode, phase: 'active' }]);
      return;
    }

    const incomingId = nextLayerIdRef.current++;
    setLayers((prev) => [
      ...prev.map((l) => ({ ...l, phase: 'exiting' as const })),
      { id: incomingId, mode, phase: 'entering' as const },
    ]);

    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setLayers((prev) =>
          prev.map((l) =>
            l.id === incomingId ? { ...l, phase: 'active' as const } : l
          )
        );
      });
    });

    const timer = window.setTimeout(() => {
      setLayers((prev) => prev.filter((l) => l.id === incomingId));
    }, 540);

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      window.clearTimeout(timer);
    };
  }, [mode]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {layers.map((layer) => (
        <VisualLayer key={layer.id} mode={layer.mode} phase={layer.phase} />
      ))}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 52% 58% at 50% 50%, rgba(7, 7, 13, 0.58) 0%, rgba(7, 7, 13, 0.28) 58%, rgba(7, 7, 13, 0) 100%)',
        }}
      />
    </div>
  );
}
