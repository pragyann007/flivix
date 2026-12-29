"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

export type WorkflowStationId =
  | "briefing"
  | "research"
  | "blueprint"
  | "proofing"
  | "pressroom";

export interface WorkflowStation {
  id: WorkflowStationId;
  order: number;
  label: string;
  shortLabel: string;
  role: string;
  x: number;
  y: number;
}

export const WORKFLOW_STATIONS: WorkflowStation[] = [
  {
    id: "briefing",
    order: 1,
    label: "Briefing Desk",
    shortLabel: "Briefing",
    role: "Book Idea & Queue",
    x: 92,
    y: 168,
  },
  {
    id: "research",
    order: 2,
    label: "Research Archive",
    shortLabel: "Voice & Notes",
    role: "Voice & Notes Sync",
    x: 266,
    y: 78,
  },
  {
    id: "blueprint",
    order: 3,
    label: "Editorial Blueprint Room",
    shortLabel: "Blueprint",
    role: "Chapter Outline",
    x: 440,
    y: 168,
  },
  {
    id: "proofing",
    order: 4,
    label: "Proofing & Approval Desk",
    shortLabel: "Approval",
    role: "Your Sign-Off",
    x: 614,
    y: 78,
  },
  {
    id: "pressroom",
    order: 5,
    label: "Typesetting & Pressroom",
    shortLabel: "Pressroom",
    role: "Chapter Drafting",
    x: 788,
    y: 168,
  },
];

const STATION_BY_ID: Record<WorkflowStationId, WorkflowStation> =
  WORKFLOW_STATIONS.reduce(
    (acc, s) => {
      acc[s.id] = s;
      return acc;
    },
    {} as Record<WorkflowStationId, WorkflowStation>
  );

/**
 * Maps internal backend node/event identifiers to real-life station IDs.
 */
export function mapBackendNodeToStation(nodeName?: string): WorkflowStationId {
  switch (nodeName) {
    case "context_generate_node":
      return "research";
    case "outline_generate_node":
      return "blueprint";
    case "human_feedback_node":
      return "proofing";
    case "generate_theme":
    case "chapter_node":
      return "pressroom";
    default:
      return "briefing";
  }
}

interface WorkflowMapProps {
  activeStation: WorkflowStationId;
  completedStations: WorkflowStationId[];
  isWaitingHitl: boolean;
  isCompleted: boolean;
  compact?: boolean;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function WorkflowMap({
  activeStation,
  completedStations,
  isWaitingHitl,
  isCompleted,
  compact = false,
}: WorkflowMapProps) {
  const target = STATION_BY_ID[activeStation] ?? STATION_BY_ID.briefing;

  const [charPos, setCharPos] = useState<{ x: number; y: number }>({
    x: target.x,
    y: target.y,
  });
  const [isMoving, setIsMoving] = useState(false);
  const [facingLeft, setFacingLeft] = useState(false);
  const [walkPhase, setWalkPhase] = useState(0);

  const currentPosRef = useRef<{ x: number; y: number }>({
    x: target.x,
    y: target.y,
  });
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const startX = currentPosRef.current.x;
    const startY = currentPosRef.current.y;
    const endX = target.x;
    const endY = target.y;

    const dx = endX - startX;
    const dy = endY - startY;
    const distance = Math.hypot(dx, dy);

    if (distance < 1) {
      return;
    }

    const durationMs = Math.max(480, Math.min(1350, Math.round(distance * 3.2)));
    setFacingLeft(dx < -2);
    setIsMoving(true);

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }

    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / durationMs);
      const eased = easeInOutCubic(rawT);

      const nextX = startX + dx * eased;
      const nextY = startY + dy * eased;
      currentPosRef.current = { x: nextX, y: nextY };
      setCharPos({ x: nextX, y: nextY });
      setWalkPhase(rawT * Math.PI * 6);

      if (rawT < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setIsMoving(false);
        setWalkPhase(0);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(step);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [target.x, target.y]);

  const completedSet = useMemo(
    () => new Set(completedStations),
    [completedStations]
  );

  const bobY = isMoving ? -Math.abs(Math.sin(walkPhase)) * 5 : 0;

  return (
    <section
      aria-label="Live Pressroom Minimap"
      className={`border-2 border-[#1B1C19] bg-[#FFFFFF] ${
        compact ? "p-3 shadow-[3px_3px_0px_#1B1C19]" : "p-4 shadow-[4px_4px_0px_#1B1C19]"
      }`}
    >
      {/* Header Telemetry Bar */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#E4E2DD] pb-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex h-2 w-2 rounded-full ${
              isMoving ? "animate-ping bg-[#93000B]" : "bg-[#166534]"
            }`}
          />
          <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#1B1C19]">
            Pressroom Map
          </h2>
        </div>

        <span className="border border-[#1B1C19] bg-[#F5F3EE] px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#474743]">
          {isCompleted
            ? "Finished"
            : isWaitingHitl
              ? "Needs Review"
              : isMoving
                ? `-> ${target.shortLabel}`
                : target.shortLabel}
        </span>
      </div>

      {/* Coordinate-Based SVG Map */}
      <div className="relative w-full overflow-hidden border-2 border-[#1B1C19] bg-[#FBF9F4] bg-press-grid">
        <svg
          viewBox="0 0 880 245"
          className="h-auto w-full select-none"
          role="img"
          aria-label={`Press Manager currently at ${target.label}`}
        >
          <defs>
            {WORKFLOW_STATIONS.map((station) => (
              <clipPath key={`clip-${station.id}`} id={`station-clip-${station.id}`}>
                <rect x={-72} y={-32} width={144} height={64} rx={2} />
              </clipPath>
            ))}
          </defs>

          {/* Main forward tracks */}
          {WORKFLOW_STATIONS.slice(0, -1).map((station, idx) => {
            const next = WORKFLOW_STATIONS[idx + 1];
            const isSegmentDone =
              completedSet.has(station.id) &&
              (completedSet.has(next.id) || activeStation === next.id);

            return (
              <line
                key={`${station.id}-${next.id}`}
                x1={station.x}
                y1={station.y}
                x2={next.x}
                y2={next.y}
                stroke={isSegmentDone ? "#166534" : "#C8C6C2"}
                strokeWidth={isSegmentDone ? 4 : 3}
                strokeDasharray={isSegmentDone ? undefined : "6 6"}
              />
            );
          })}

          {/* Revision Loop Arc (Proofing Desk -> Editorial Blueprint Room) */}
          <path
            d="M 614 112 Q 527 216 440 198"
            fill="none"
            stroke="#00497F"
            strokeWidth={2}
            strokeDasharray="5 5"
            opacity={0.75}
          />
          <text
            x="527"
            y="224"
            textAnchor="middle"
            className="fill-[#00497F] font-mono text-[9px] font-semibold uppercase tracking-wider"
          >
            REVISION LOOP
          </text>

          {/* Rooms / Stations */}
          {WORKFLOW_STATIONS.map((station) => {
            const isActive = activeStation === station.id;
            const isDone = completedSet.has(station.id) && !isActive;

            const boxFill = isActive
              ? isWaitingHitl && station.id === "proofing"
                ? "#FEF3C7"
                : "#FFFFFF"
              : isDone
                ? "#DCFCE7"
                : "#F5F3EE";

            const borderStroke = isActive
              ? isWaitingHitl && station.id === "proofing"
                ? "#904D00"
                : "#93000B"
              : isDone
                ? "#166534"
                : "#1B1C19";

            // Split long names cleanly across 2 lines when needed so text never touches borders
            const words = station.label.split(" ");
            const hasTwoLines = station.label.length > 16 && words.length >= 3;
            const line1 = hasTwoLines ? words.slice(0, 2).join(" ") : station.label;
            const line2 = hasTwoLines ? words.slice(2).join(" ") : "";

            return (
              <g key={station.id} transform={`translate(${station.x}, ${station.y})`}>
                {/* Hard shadow */}
                <rect
                  x={-72}
                  y={-32}
                  width={144}
                  height={64}
                  fill="#1B1C19"
                  transform="translate(3, 3)"
                  opacity={isActive ? 1 : 0.22}
                />
                {/* Station Card */}
                <rect
                  x={-72}
                  y={-32}
                  width={144}
                  height={64}
                  fill={boxFill}
                  stroke={borderStroke}
                  strokeWidth={isActive ? 2.5 : 2}
                />
                <g clipPath={`url(#station-clip-${station.id})`}>
                  {/* Top badge */}
                  <rect x={-72} y={-32} width={24} height={17} fill={borderStroke} />
                  <text
                    x={-60}
                    y={-20}
                    textAnchor="middle"
                    className="fill-white font-mono text-[9px] font-bold"
                  >
                    0{station.order}
                  </text>

                  {/* Status pill */}
                  <text
                    x={63}
                    y={-20}
                    textAnchor="end"
                    className="font-mono text-[8.5px] font-semibold uppercase"
                    fill={borderStroke}
                  >
                    {isActive
                      ? isWaitingHitl
                        ? "REVIEW"
                        : "ACTIVE"
                      : isDone
                        ? "DONE"
                        : "IDLE"}
                  </text>

                  {/* Station label with safe padding */}
                  {hasTwoLines ? (
                    <>
                      <text
                        x={0}
                        y={-1}
                        textAnchor="middle"
                        className="fill-[#1B1C19] font-sans text-[9.5px] font-bold"
                      >
                        {line1}
                      </text>
                      <text
                        x={0}
                        y={11}
                        textAnchor="middle"
                        className="fill-[#1B1C19] font-sans text-[9.5px] font-bold"
                      >
                        {line2}
                      </text>
                      <text
                        x={0}
                        y={24}
                        textAnchor="middle"
                        className="fill-[#474743] font-mono text-[8px]"
                      >
                        {station.role}
                      </text>
                    </>
                  ) : (
                    <>
                      <text
                        x={0}
                        y={4}
                        textAnchor="middle"
                        className="fill-[#1B1C19] font-sans text-[10px] font-bold"
                      >
                        {station.label}
                      </text>
                      <text
                        x={0}
                        y={20}
                        textAnchor="middle"
                        className="fill-[#474743] font-mono text-[8px]"
                      >
                        {station.role}
                      </text>
                    </>
                  )}
                </g>
              </g>
            );
          })}

          {/* Animated Press Manager Character */}
          <g
            transform={`translate(${charPos.x}, ${charPos.y - 42 + bobY}) scale(${facingLeft ? -1 : 1}, 1)`}
          >
            <ellipse
              cx={0}
              cy={16 - bobY}
              rx={12}
              ry={4}
              fill="#1B1C19"
              opacity={0.22}
            />
            <rect
              x={-10}
              y={-4}
              width={20}
              height={16}
              rx={2}
              fill="#93000B"
              stroke="#1B1C19"
              strokeWidth={2}
            />
            <circle
              cx={0}
              cy={-13}
              r={9}
              fill="#FBF9F4"
              stroke="#1B1C19"
              strokeWidth={2}
            />
            <path d="M -9 -16 L 11 -16 L 7 -23 L -7 -23 Z" fill="#1B1C19" />
            <circle cx={3} cy={-12} r={1.6} fill="#1B1C19" />
            <rect
              x={8}
              y={0}
              width={7}
              height={9}
              fill="#FEF3C7"
              stroke="#1B1C19"
              strokeWidth={1.5}
            />
          </g>
        </svg>
      </div>

      {/* Compact step readout */}
      <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[#474743]">
        <span>
          Step {target.order}/{WORKFLOW_STATIONS.length}
        </span>
        <span className="truncate pl-2 font-semibold text-[#1B1C19]">
          {target.role}
        </span>
      </div>
    </section>
  );
}
