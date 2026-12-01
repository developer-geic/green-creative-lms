"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { lmsApi } from "@/lib/api";
import { summarizeByYear } from "@/lib/student-progress";
import type { StudentAssessmentItem } from "@/types/lms";

const YEAR_COLORS = ["#006948", "#3E6690", "#DDA23A", "#9333EA", "#DC2626"];

/** Compares one student's assessment results across calendar years, over all their classes. */
export function StudentProgressChart({
  studentId,
  refreshKey,
}: {
  studentId: string;
  /** Change this to reload, e.g. after an assessment is saved. */
  refreshKey?: unknown;
}) {
  const [rows, setRows] = useState<StudentAssessmentItem[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    lmsApi
      .studentDetail(studentId)
      .then((res) => {
        if (!cancelled) setRows(res.data?.assessments || []);
      })
      .catch(() => {
        if (cancelled) return;
        setRows([]);
        setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [studentId, refreshKey]);

  const summary = useMemo(() => summarizeByYear(rows), [rows]);
  // Only the most recent years that have their own colour are drawn.
  const years = summary.years.slice(-YEAR_COLORS.length);
  const color = (index: number) => YEAR_COLORS[index % YEAR_COLORS.length];

  return (
    <div className="card">
      <h2 className="text-base font-semibold text-foreground">Tiến bộ qua các năm</h2>
      <p className="mb-4 mt-1 text-xs text-on-surface-variant">
        Điểm trung bình theo năm dương lịch, gồm tất cả các lớp học viên đã học.
      </p>
      {failed ? (
        <p className="text-sm text-on-surface-variant">Không tải được dữ liệu các năm.</p>
      ) : !years.length ? (
        <p className="text-sm text-on-surface-variant">Chưa có điểm để so sánh.</p>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            {summary.averages
              .filter((a) => years.includes(a.year))
              .map((a) => (
                <span key={a.year} className="pill pill-neutral">
                  Năm {a.year}: {a.average ?? "—"}
                </span>
              ))}
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={summary.skills}>
                  <PolarGrid stroke="#E6EAE8" />
                  <PolarAngleAxis dataKey="skill" tick={{ fontSize: 12 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                  {years.map((year, i) => (
                    <Radar
                      key={year}
                      name={`Năm ${year}`}
                      dataKey={String(year)}
                      stroke={color(i)}
                      fill={color(i)}
                      fillOpacity={0.12}
                    />
                  ))}
                  <Legend />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={summary.months} margin={{ left: -20, right: 8, top: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6EAE8" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  {years.map((year, i) => (
                    <Line
                      key={year}
                      name={`Năm ${year}`}
                      dataKey={String(year)}
                      stroke={color(i)}
                      strokeWidth={2}
                      connectNulls
                    />
                  ))}
                  <Legend />
                  <Tooltip />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
