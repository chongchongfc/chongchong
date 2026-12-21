'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Users, Calendar, Activity, Trophy, Plus,
  Trash2, UserCheck, RefreshCw, Edit2, Save, X, ArrowRightLeft,
  ChevronUp, ChevronDown, Instagram, Youtube, MessageCircle,
  LogIn, LogOut, Star, Clock, Bell, Download, UserPlus,
  PieChart as PieChartIcon, TrendingUp, Settings, Send, Crown, Home,
  ThumbsUp, AlertTriangle, Search, MapPin, ChevronRight, Check, Lock
} from 'lucide-react';
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis,
  PolarRadiusAxis, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell, LineChart, Line
} from 'recharts';

// --------------------------------------------------------
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);
// --------------------------------------------------------

// Apple Liquid Glass × Samsung One UI 공통 스타일 토큰
const GLASS_CARD =
  'bg-white/75 backdrop-blur-2xl border border-white/80 shadow-[0_8px_32px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/[0.03] rounded-[28px]';
const GLASS_SUBCARD =
  'bg-slate-50/75 backdrop-blur-md border border-slate-200/70 rounded-2xl';
const GLASS_INPUT =
  'bg-white/80 border border-slate-200/80 rounded-2xl px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 transition-all';
const GLASS_MODAL_BACKDROP =
  'fixed inset-0 bg-slate-900/40 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4';
const GLASS_MODAL_SHEET =
  'bg-white/90 backdrop-blur-2xl border border-white/90 shadow-[0_24px_64px_rgba(15,23,42,0.22)] rounded-t-[32px] sm:rounded-[30px] overflow-hidden flex flex-col';

const getTodayDateString = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const calculateLevel = (stats) => {
  const { balance, passing, dribble, shooting, touch, stamina } = stats;
  const sum =
    Number(balance) +
    Number(passing) +
    Number(dribble) +
    Number(shooting) +
    Number(touch) +
    Number(stamina);
  return Number((sum / 6).toFixed(2));
};

// --- 자동 보정 레벨 ---
const calculateDynamicLevel = (player, allRecords = [], schedules = [], allPlayers = []) => {
  if (!player) return 0;

  const baseLevel = calculateLevel(player);
  const playerRecords = allRecords
    .filter(r => r.player_id === player.id)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));

  const completedScheduleDates = schedules
    .filter(s => s.is_completed)
    .map(s => s.date);

  const fallbackRecordDates = [...new Set(allRecords.map(r => r.date))];

  const completedDates = [...new Set(
    completedScheduleDates.length > 0 ? completedScheduleDates : fallbackRecordDates
  )].sort();

  if (completedDates.length === 0) return baseLevel;

  const recentDates = completedDates.slice(-4);
  const recentDateSet = new Set(recentDates);
  const recentRecords = playerRecords.filter(r => recentDateSet.has(r.date));

  const experienceAdjustment = Math.min(playerRecords.length * 0.008, 0.10);

  const recentAttendanceRate = recentDates.length > 0
    ? recentRecords.length / recentDates.length
    : 0;

  const attendanceAdjustment = Math.max(
    -0.35,
    Math.min(0.35, (recentAttendanceRate - 0.50) * 0.70)
  );

  const sameGenderPlayers = allPlayers.filter(
    p => p.gender === player.gender && p.group !== '게스트'
  );

  const sameGenderIds = new Set(sameGenderPlayers.map(p => p.id));
  const genderRecentRecords = allRecords.filter(
    r => sameGenderIds.has(r.player_id) && recentDateSet.has(r.date)
  );

  const genderGamesPlayed = genderRecentRecords.length;
  const genderAttackPoints = genderRecentRecords.reduce(
    (sum, r) => sum + Number(r.goals || 0) + Number(r.assists || 0) * 0.7,
    0
  );

  const genderAttackPerGame = genderGamesPlayed > 0
    ? genderAttackPoints / genderGamesPlayed
    : 0;

  const playerRecentGames = recentRecords.length;
  const playerRecentAttackPoints = recentRecords.reduce(
    (sum, r) => sum + Number(r.goals || 0) + Number(r.assists || 0) * 0.7,
    0
  );

  const playerRecentAttackPerGame = playerRecentGames > 0
    ? playerRecentAttackPoints / playerRecentGames
    : 0;

  let genderFormAdjustment = 0;

  if (playerRecentGames > 0 && genderGamesPlayed > 0) {
    const baseline = Math.max(genderAttackPerGame, 0.15);
    const relativePerformance = (playerRecentAttackPerGame - genderAttackPerGame) / baseline;
    const sampleWeight = Math.min(playerRecentGames / 2, 1);
    genderFormAdjustment = Math.max(
      -0.65,
      Math.min(0.65, relativePerformance * 0.38 * sampleWeight)
    );
  }

  const careerGames = playerRecords.length;
  const careerAttackPoints = playerRecords.reduce(
    (sum, r) => sum + Number(r.goals || 0) + Number(r.assists || 0) * 0.7,
    0
  );
  const careerAttackPerGame = careerGames > 0
    ? careerAttackPoints / careerGames
    : 0;

  let personalFormAdjustment = 0;
  if (playerRecentGames >= 2 && careerGames >= 3) {
    personalFormAdjustment = Math.max(
      -0.25,
      Math.min(
        0.25,
        (playerRecentAttackPerGame - careerAttackPerGame) * 0.25
      )
    );
  }

  const ratedRecentRecords = recentRecords.filter(r => {
    const rating = Number(r.performance_rating);
    return rating >= 1 && rating <= 5;
  });

  let performanceRatingAdjustment = 0;
  if (ratedRecentRecords.length > 0) {
    const averageRating = ratedRecentRecords.reduce(
      (sum, r) => sum + Number(r.performance_rating),
      0
    ) / ratedRecentRecords.length;
    const ratingSampleWeight = Math.min(ratedRecentRecords.length / 2, 1);
    performanceRatingAdjustment =
      ((averageRating - 3) / 2) * 0.30 * ratingSampleWeight;
  }

  let consecutiveMisses = 0;
  for (let i = completedDates.length - 1; i >= 0; i--) {
    const played = playerRecords.some(r => r.date === completedDates[i]);
    if (played) break;
    consecutiveMisses += 1;
  }

  let inactivityAdjustment = 0;
  if (consecutiveMisses >= 4) inactivityAdjustment = -0.35;
  else if (consecutiveMisses >= 3) inactivityAdjustment = -0.25;
  else if (consecutiveMisses >= 2) inactivityAdjustment = -0.12;

  const totalAdjustment = Math.max(
    -1.20,
    Math.min(
      1.20,
      experienceAdjustment +
      attendanceAdjustment +
      genderFormAdjustment +
      personalFormAdjustment +
      performanceRatingAdjustment +
      inactivityAdjustment
    )
  );

  return Number(
    Math.max(1, Math.min(10, baseLevel + totalAdjustment)).toFixed(2)
  );
};

// --- 과거 레벨 변화 추이를 계산하는 헬퍼 함수 ---
const getHistoricalTrend = (player, records, schedules, allPlayers) => {
  if (!player) return [];
  const playerRecords = records
    .filter(r => r.player_id === player.id)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (playerRecords.length === 0) return [];

  const targetRecords = playerRecords.slice(-15);

  return targetRecords.map(pr => {
    const pastRecords = records.filter(r => r.date <= pr.date);
    const pastSchedules = schedules.filter(s => s.date <= pr.date);
    const level = calculateDynamicLevel(player, pastRecords, pastSchedules, allPlayers);
    return {
      name: pr.date.slice(5),
      level: level
    };
  });
};

const calculateExpireDate = (type, dateStr) => {
  if (type === '연납형') {
    const nextYear = new Date().getFullYear() + 1;
    return `${nextYear}-02-28`;
  } else if (type === '반납형' && dateStr) {
    const d = new Date(dateStr);
    d.setMonth(d.getMonth() + 4);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
  return null;
};

const getDday = (expireDateStr) => {
  if (!expireDateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(expireDateStr);
  exp.setHours(0, 0, 0, 0);
  const diffTime = exp - today;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

const formatDateUI = (dateString, timeStr) => {
  if (!dateString) return '';
  const options = { month: 'numeric', day: 'numeric', weekday: 'short' };
  const d = new Date(dateString).toLocaleDateString('ko-KR', options);
  return timeStr ? `${d} ${timeStr}` : d;
};

const formatTime = (totalSeconds) => {
  const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const s = (totalSeconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

const DdayBadge = ({ dday }) => {
  if (dday === null) return null;
  if (dday < 0) {
    return (
      <span className="text-[11px] bg-rose-500/10 text-rose-600 px-2 py-0.5 rounded-full font-semibold ml-1 shrink-0">
        만료됨
      </span>
    );
  }
  if (dday <= 14) {
    return (
      <span className="text-[11px] bg-amber-500/15 text-amber-700 px-2 py-0.5 rounded-full font-semibold ml-1 shrink-0">
        D-{dday}
      </span>
    );
  }
  return null;
};

const BADGE_DEFINITIONS = [
  { id: 'newbie', icon: '🌱', name: '새싹', desc: '출석 3회 이하 뉴비', check: (p, r, tg, ta, att) => att > 0 && att <= 3 },
  { id: 'regular', icon: '👼', name: '단골손님', desc: '10경기 이상 출석', check: (p, r, tg, ta, att) => att >= 10 },
  { id: 'ironman', icon: '🛡️', name: '철강왕', desc: '20경기 이상 출석', check: (p, r, tg, ta, att) => att >= 20 },
  { id: 'hattrick', icon: '🔥', name: '해트트릭', desc: '한 경기 3골 이상 달성', check: (p, r, tg, ta, att) => r.some(record => record.goals >= 3) },
  { id: 'delivery', icon: '🤝', name: '택배기사', desc: '한 경기 3어시 이상 달성', check: (p, r, tg, ta, att) => r.some(record => record.assists >= 3) },
  { id: 'scorer', icon: '⚽', name: '골잡이', desc: '누적 10골 달성', check: (p, r, tg, ta, att) => tg >= 10 },
  { id: 'legend', icon: '👑', name: '레전드', desc: '누적 30골 달성', check: (p, r, tg, ta, att) => tg >= 30 },
  { id: 'maestro', icon: '🎯', name: '마에스트로', desc: '누적 15도움 달성', check: (p, r, tg, ta, att) => ta >= 15 },
  { id: 'cannon', icon: '🚀', name: '캐논슈터', desc: '슈팅 스탯 8 이상', check: (p, r, tg, ta, att) => p.shooting >= 8 },
  { id: 'cheetah', icon: '🐆', name: '치타', desc: '드리블 스탯 8 이상', check: (p, r, tg, ta, att) => p.dribble >= 8 },
  { id: 'passmaster', icon: '🥏', name: '패스마스터', desc: '패스 스탯 8 이상', check: (p, r, tg, ta, att) => p.passing >= 8 },
  { id: 'stamina', icon: '🫀', name: '두개의심장', desc: '체력 스탯 8 이상', check: (p, r, tg, ta, att) => p.stamina >= 8 },
  { id: 'manner', icon: '😇', name: '매너왕', desc: '매너점수 120점 돌파', check: (p, r, tg, ta, att) => (p.manner_score || 100) >= 120 },
  { id: 'warning', icon: '⚠️', name: '요주의', desc: '경고 1회 이상 누적', check: (p, r, tg, ta, att) => (p.yellow_cards || 0) >= 1 },
];

const getPlayerBadges = (player, records) => {
  if (!player) return [];
  const pRecords = records.filter(r => r.player_id === player.id);
  const totalGoals = pRecords.reduce((s, r) => s + r.goals, 0);
  const totalAssists = pRecords.reduce((s, r) => s + r.assists, 0);
  const attendance = pRecords.length;

  return BADGE_DEFINITIONS.filter(b => b.check(player, pRecords, totalGoals, totalAssists, attendance));
};

const PlayerName = ({ player, records = [], hideBadge = false }) => {
  const isStar = player.group === '스타즈';
  const isGuest = player.group === '게스트';
  const dday = isStar ? getDday(player.expire_date) : null;
  const badges = (!hideBadge && records.length > 0) ? getPlayerBadges(player, records) : [];
  const topBadge =
    badges.find(b => b.name === '요주의') ||
    badges.find(b => b.name === '해트트릭') ||
    badges.find(b => b.name === '레전드') ||
    badges[0];

  return (
    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
      {isStar && <Star size={14} className="fill-blue-500 text-blue-500 shrink-0" />}
      {isGuest && (
        <span className="text-[10px] bg-emerald-500/15 text-emerald-700 font-bold px-1.5 py-0.5 rounded-full shrink-0">
          G
        </span>
      )}
      <span className={`whitespace-nowrap ${dday !== null && dday < 0 ? 'text-slate-400 line-through' : ''}`}>
        {player.name}
        {!hideBadge && topBadge && (
          <span className="ml-1 text-sm" title={topBadge.desc}>
            {topBadge.icon}
          </span>
        )}
        {isGuest && player.stars_type && (
          <span className="text-[10px] text-emerald-700 font-medium ml-1.5 bg-emerald-500/10 px-1.5 py-0.5 rounded-full shrink-0">
            초대 {player.stars_type}
          </span>
        )}
      </span>
    </span>
  );
};

// One UI × Liquid Glass 섹션 카드 (무거운 파란 바 대신 깔끔한 타이포 헤더 + 반투명 유리 표면)
const Card = ({ title, subtitle, action, children, className = '' }) => (
  <section className={`${GLASS_CARD} overflow-hidden flex flex-col ${className}`}>
    {title && (
      <div className="px-5 sm:px-6 pt-5 pb-3 flex items-center justify-between gap-3 shrink-0">
        <div>
          <h3 className="text-slate-900 font-bold text-[17px] tracking-tight flex items-center gap-2">
            {title}
          </h3>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    )}
    <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-1 flex-1">{children}</div>
  </section>
);

const MoveTeamModal = ({ player, currentTeam, teamCount, onMove, onClose }) => {
  if (!player) return null;
  return (
    <div className={`${GLASS_MODAL_BACKDROP} z-[80]`}>
      <div className={`${GLASS_MODAL_SHEET} w-full max-w-sm p-6`}>
        <div className="w-10 h-1 bg-slate-300/80 rounded-full mx-auto mb-4 sm:hidden" />
        <h3 className="text-lg font-bold text-slate-900 mb-1 text-center">{player.name} 팀 이동</h3>
        <p className="text-xs text-slate-500 text-center mb-5">이동할 팀을 선택해주세요</p>
        <div className="grid grid-cols-2 gap-2.5">
          {Array.from({ length: teamCount }).map((_, i) => {
            const tNo = i + 1;
            const isCurrent = tNo === currentTeam;
            return (
              <button
                key={tNo}
                onClick={() => onMove(player.id, tNo)}
                disabled={isCurrent}
                className={`py-3.5 px-3 rounded-2xl font-bold text-sm transition-all ${
                  isCurrent
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'bg-blue-500/10 text-blue-700 hover:bg-blue-500/20 active:scale-[0.98] border border-blue-200/70'
                }`}
              >
                {isCurrent ? `팀 ${tNo} (현재)` : `팀 ${tNo}로 이동`}
              </button>
            );
          })}
        </div>
        <button
          onClick={onClose}
          className="mt-4 w-full bg-slate-100 hover:bg-slate-200/80 text-slate-700 py-3 rounded-2xl font-semibold text-sm transition-colors"
        >
          취소
        </button>
      </div>
    </div>
  );
};

const PlayerDetailModal = ({ player, players, records, schedules, totalMatches, onClose }) => {
  if (!player) return null;
  const history = records
    .filter(r => r.player_id === player.id)
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  const totalGoals = history.reduce((acc, cur) => acc + cur.goals, 0);
  const totalAssists = history.reduce((acc, cur) => acc + cur.assists, 0);
  const attendanceCount = history.length;
  const attendanceRate = totalMatches > 0 ? Math.round((attendanceCount / totalMatches) * 100) : 0;

  const baseLevel = calculateLevel(player);
  const dynamicLevel = calculateDynamicLevel(player, records, schedules, players);
  const levelDiff = dynamicLevel - baseLevel;
  const dday = player.group === '스타즈' ? getDday(player.expire_date) : null;

  const trendData = useMemo(
    () => getHistoricalTrend(player, records, schedules, players),
    [player, records, schedules, players]
  );

  const chartData = [
    { subject: '밸런스', A: player.balance, fullMark: 10 },
    { subject: '패스', A: player.passing, fullMark: 10 },
    { subject: '드리블', A: player.dribble, fullMark: 10 },
    { subject: '슈팅', A: player.shooting, fullMark: 10 },
    { subject: '터치', A: player.touch, fullMark: 10 },
    { subject: '체력', A: player.stamina, fullMark: 10 },
  ];

  return (
    <div className={`${GLASS_MODAL_BACKDROP} z-[80]`}>
      <div className={`${GLASS_MODAL_SHEET} w-full max-w-3xl max-h-[90vh]`}>
        <div className="w-10 h-1 bg-slate-300/80 rounded-full mx-auto mt-3 sm:hidden" />
        <div className="px-6 py-4 border-b border-slate-200/70 flex justify-between items-center bg-white/60">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              <PlayerName player={player} hideBadge={true} />
            </h2>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
              {player.gender} · {player.group || '일반'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200/80 flex items-center justify-center text-slate-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          {/* 상단 요약 스트립 */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className={`${GLASS_SUBCARD} p-3.5 text-center`}>
              <p className="text-[11px] font-semibold text-slate-500">자동 레벨</p>
              <p className="text-2xl font-black text-blue-600 tabular-nums mt-0.5">
                {dynamicLevel}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                기본 {baseLevel}
                {Math.abs(levelDiff) >= 0.01 && (
                  <span className={`ml-1 font-bold ${levelDiff > 0 ? 'text-rose-500' : 'text-blue-500'}`}>
                    {levelDiff > 0 ? '▲' : '▼'}{Math.abs(levelDiff).toFixed(2)}
                  </span>
                )}
              </p>
            </div>
            <div className={`${GLASS_SUBCARD} p-3.5 text-center`}>
              <p className="text-[11px] font-semibold text-slate-500">출석</p>
              <p className="text-2xl font-black text-slate-900 tabular-nums mt-0.5">
                {attendanceCount}<span className="text-sm font-bold text-slate-500">회</span>
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">출석률 {attendanceRate}%</p>
            </div>
            <div className={`${GLASS_SUBCARD} p-3.5 text-center`}>
              <p className="text-[11px] font-semibold text-slate-500">공격 포인트</p>
              <p className="text-2xl font-black text-slate-900 tabular-nums mt-0.5">
                {totalGoals + totalAssists}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">{totalGoals}골 · {totalAssists}도움</p>
            </div>
            <div className={`${GLASS_SUBCARD} p-3.5 text-center`}>
              <p className="text-[11px] font-semibold text-slate-500">매너 점수</p>
              <p className="text-2xl font-black text-emerald-600 tabular-nums mt-0.5">
                {player.manner_score ?? 100}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {(player.yellow_cards || 0) > 0 ? `경고 ${player.yellow_cards}장` : '클린 플레이'}
              </p>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex-1 flex flex-col gap-4">
              {/* 업적 도감 */}
              {(() => {
                const earnedBadges = getPlayerBadges(player, records);
                const earnedIds = earnedBadges.map(b => b.id);
                const unearnedBadges = BADGE_DEFINITIONS.filter(
                  b => !earnedIds.includes(b.id) && b.id !== 'warning' && b.id !== 'newbie'
                );

                return (
                  <div className={`${GLASS_SUBCARD} p-4`}>
                    <p className="text-xs font-bold text-slate-600 mb-2.5 flex items-center justify-between">
                      <span>🎖️ 획득한 업적</span>
                      <span className="text-[11px] font-medium text-blue-600">터치해 조건 확인</span>
                    </p>
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {earnedBadges.length > 0 ? (
                        earnedBadges.map(b => (
                          <button
                            key={b.name}
                            onClick={() => alert(`[${b.icon} ${b.name}]\n\n✨ 획득 조건:\n${b.desc}`)}
                            className="flex items-center gap-1 bg-white border border-slate-200/80 px-2.5 py-1 rounded-full shadow-sm hover:bg-blue-50/70 transition-colors"
                          >
                            <span className="text-sm">{b.icon}</span>
                            <span className="text-xs font-semibold text-slate-700">{b.name}</span>
                          </button>
                        ))
                      ) : (
                        <span className="text-xs text-slate-400">아직 획득한 업적이 없습니다.</span>
                      )}
                    </div>

                    <p className="text-xs font-semibold text-slate-400 mb-2">🔒 도전 가능한 업적</p>
                    <div className="flex flex-wrap gap-1.5">
                      {unearnedBadges.map(b => (
                        <button
                          key={b.name}
                          onClick={() => alert(`[🔒 미획득 업적]\n\n${b.icon} ${b.name} 뱃지를 얻으려면?\n👉 ${b.desc}`)}
                          className="flex items-center gap-1 bg-slate-200/60 px-2.5 py-1 rounded-full opacity-60 hover:opacity-100 transition-opacity"
                        >
                          <span className="text-sm grayscale">{b.icon}</span>
                          <span className="text-xs font-medium text-slate-600">{b.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* 능력치 레이더 */}
              <div className={`${GLASS_SUBCARD} p-4`}>
                <p className="text-xs font-bold text-slate-600 mb-1">능력치 육각형</p>
                <div className="w-full h-56 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="78%" data={chartData}>
                      <PolarGrid stroke="#cbd5e1" />
                      <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} tick={false} axisLine={false} />
                      <Radar name={player.name} dataKey="A" stroke="#2563EB" fill="#3B82F6" fillOpacity={0.35} strokeWidth={2.5} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {player.group === '스타즈' && (
                <div className="bg-blue-50/75 border border-blue-200/70 p-4 rounded-2xl text-sm space-y-1 text-slate-700">
                  <p className="font-bold text-blue-800 text-xs mb-1.5">⭐ 스타즈 멤버십</p>
                  <p><span className="text-slate-500">유형:</span> <b>{player.stars_type}</b></p>
                  <p><span className="text-slate-500">가입일:</span> {player.payment_date || '미등록'}</p>
                  <p className="flex items-center gap-1">
                    <span className="text-slate-500">만료일:</span> {player.expire_date || '미등록'}
                    <DdayBadge dday={dday} />
                  </p>
                </div>
              )}
              {player.group === '게스트' && player.stars_type && (
                <div className="bg-emerald-50/75 border border-emerald-200/70 p-4 rounded-2xl text-sm text-emerald-900">
                  <b>초대자:</b> {player.stars_type}
                </div>
              )}
            </div>

            <div className="flex-1 flex flex-col gap-4">
              <div className={`${GLASS_SUBCARD} p-4`}>
                <h3 className="font-bold text-sm text-slate-700 mb-3">최근 경기 기록</h3>
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {history.length === 0 ? (
                    <p className="text-slate-400 text-sm text-center py-6">기록이 없습니다.</p>
                  ) : (
                    history.map(h => (
                      <div
                        key={h.id}
                        className="bg-white/90 px-3.5 py-2.5 rounded-xl border border-slate-200/60 flex justify-between items-center text-xs sm:text-sm"
                      >
                        <span className="font-semibold text-slate-700 tabular-nums">{h.date}</span>
                        <span className="text-slate-500">팀{h.team}</span>
                        <span className="font-bold text-blue-600">{h.goals}골</span>
                        <span className="font-bold text-emerald-600">{h.assists}어시</span>
                        <span className={`font-semibold ${h.performance_rating ? 'text-amber-600' : 'text-slate-300'}`}>
                          {h.performance_rating ? `⭐${h.performance_rating}` : '미평가'}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className={`${GLASS_SUBCARD} p-4 flex-1 flex flex-col`}>
                <h3 className="font-bold text-sm text-slate-700 mb-3">📈 레벨 변화 추이 (최근 15경기)</h3>
                <div className="w-full h-48 bg-white/80 rounded-xl p-2 border border-slate-200/60">
                  {trendData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trendData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} tickMargin={5} axisLine={false} tickLine={false} />
                        <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10, fill: '#64748b' }} width={28} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{
                            borderRadius: '14px',
                            fontSize: '12px',
                            padding: '8px 12px',
                            border: '1px solid rgba(255,255,255,0.8)',
                            backgroundColor: 'rgba(255,255,255,0.92)',
                            boxShadow: '0 8px 24px rgba(15,23,42,0.1)'
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="level"
                          stroke="#2563eb"
                          strokeWidth={3}
                          dot={{ r: 3.5, fill: '#2563eb', strokeWidth: 2, stroke: '#fff' }}
                          activeDot={{ r: 5 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="w-full h-full flex justify-center items-center text-sm text-slate-400">
                      데이터가 없습니다.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function FutsalCloudApp() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(false);

  const [players, setPlayers] = useState([]);
  const [records, setRecords] = useState([]);
  const [schedules, setSchedules] = useState([]);

  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [matchTimeStart, setMatchTimeStart] = useState('20:00');
  const [matchTimeEnd, setMatchTimeEnd] = useState('22:00');
  const [matchLocation, setMatchLocation] = useState('');
  const [voteGender, setVoteGender] = useState('all'); // all | 남성 | 여성
  const [deadlineDate, setDeadlineDate] = useState(getTodayDateString());
  const [deadlineTime, setDeadlineTime] = useState('18:00');
  const [isInitialized, setIsInitialized] = useState(false);

  const [showMvpModal, setShowMvpModal] = useState(false);
  const [todayMvps, setTodayMvps] = useState({ scorer: null, assister: null });
  const [hasParty, setHasParty] = useState(false);
  const [partyLocation, setPartyLocation] = useState('');
  const [partyGuestsText, setPartyGuestsText] = useState('');
  const [partyGuestInput, setPartyGuestInput] = useState('');
  const [showPartyListModal, setShowPartyListModal] = useState(false);
  const [teamCount, setTeamCount] = useState(2);

  // UI 편의 검색/필터 상태 (순수 클라이언트 필터)
  const [playerSearch, setPlayerSearch] = useState('');
  const [voteSearch, setVoteSearch] = useState('');
  const [rankingGenderFilter, setRankingGenderFilter] = useState('all');

  // --- 전광판 및 타이머 상태 ---
  const [scoreTeam1, setScoreTeam1] = useState(0);
  const [scoreTeam2, setScoreTeam2] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(900); // 15분
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // --- 미니 포메이션 보드 상태 ---
  const [formations, setFormations] = useState({});

  const wakeLockRef = React.useRef(null);

  useEffect(() => {
    const requestWakeLock = async () => {
      if (activeTab === 'live_board' && 'wakeLock' in navigator) {
        try {
          wakeLockRef.current = await navigator.wakeLock.request('screen');
        } catch (err) {
          console.log('화면 꺼짐 방지 미지원');
        }
      }
    };
    if (activeTab === 'live_board') requestWakeLock();
    else if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
    return () => {
      if (wakeLockRef.current) wakeLockRef.current.release().catch(() => {});
    };
  }, [activeTab]);

  useEffect(() => {
    let hiddenTime = null;
    const handleVisibilityChange = () => {
      if (document.hidden) hiddenTime = Date.now();
      else if (hiddenTime && isTimerRunning) {
        const passedSeconds = Math.floor((Date.now() - hiddenTime) / 1000);
        setTimerSeconds(prev => {
          const newTime = prev - passedSeconds;
          return newTime > 0 ? newTime : 0;
        });
        hiddenTime = null;
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isTimerRunning]);

  useEffect(() => {
    let interval = null;
    if (isTimerRunning && timerSeconds > 0) {
      interval = setInterval(() => setTimerSeconds(prev => prev - 1), 1000);
    } else if (isTimerRunning && timerSeconds === 0) {
      setIsTimerRunning(false);
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioContext();
        const playRealWhistle = (startTime, duration) => {
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gainNode = ctx.createGain();
          osc1.connect(gainNode);
          osc2.connect(gainNode);
          gainNode.connect(ctx.destination);

          const baseFreq = 2600;
          osc1.type = 'triangle';
          osc2.type = 'sine';
          osc1.frequency.setValueAtTime(baseFreq - 300, startTime);
          osc1.frequency.linearRampToValueAtTime(baseFreq, startTime + 0.05);
          osc2.frequency.setValueAtTime(baseFreq - 300, startTime);
          osc2.frequency.linearRampToValueAtTime(baseFreq + 50, startTime + 0.05);

          gainNode.gain.setValueAtTime(0, startTime);
          gainNode.gain.linearRampToValueAtTime(0.3, startTime + 0.05);
          gainNode.gain.setValueAtTime(0.3, startTime + duration - 0.05);
          gainNode.gain.linearRampToValueAtTime(0, startTime + duration);

          osc1.start(startTime);
          osc2.start(startTime);
          osc1.stop(startTime + duration);
          osc2.stop(startTime + duration);
        };

        const now = ctx.currentTime;
        playRealWhistle(now, 0.2);
        playRealWhistle(now + 0.3, 0.2);
        playRealWhistle(now + 0.6, 1.2);
      } catch (e) {
        console.error('오디오 재생 오류', e);
      }
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timerSeconds]);

  const defaultNewPlayer = {
    name: '', gender: '남성', group: '일반',
    stars_type: '연납형', payment_date: getTodayDateString(), expire_date: '',
    balance: 5, passing: 5, dribble: 5, shooting: 5, touch: 5, stamina: 5,
    manner_score: 100, yellow_cards: 0
  };
  const [newPlayer, setNewPlayer] = useState(defaultNewPlayer);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [detailPlayer, setDetailPlayer] = useState(null);
  const [movePlayerTarget, setMovePlayerTarget] = useState(null);

  const [starsModalConfig, setStarsModalConfig] = useState({ isOpen: false, target: null, previousGroup: '일반' });
  const [starsModalData, setStarsModalData] = useState({ option: '연납형', startDate: getTodayDateString() });

  const [tempAttendance, setTempAttendance] = useState([]);
  const [showVoteModal, setShowVoteModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareTemplate, setShareTemplate] = useState('기본형');
  const [customShareTitle, setCustomShareTitle] = useState('');
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [guestForm, setGuestForm] = useState({ name: '', gender: '남성', inviter: '', level: 5 });
  const [showGuestsInList, setShowGuestsInList] = useState(false);

  const [filterGender, setFilterGender] = useState('all');
  const [sortConfig, setSortConfig] = useState({ key: 'dynamic_level', direction: 'desc' });

  const [isAdmin, setIsAdmin] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const socialLinks = { instagram: 'https://www.instagram.com', youtube: '', kakao: '' };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('vote') === 'true') {
        const d = params.get('date');
        if (d) setSelectedDate(d);
        setShowVoteModal(true);
      }
    }
    const script = document.createElement('script');
    script.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.7.2/kakao.min.js';
    script.async = true;
    document.head.appendChild(script);
    script.onload = () => {
      if (!window.Kakao.isInitialized()) window.Kakao.init(process.env.NEXT_PUBLIC_KAKAO_APP_KEY);
    };

    if (!document.getElementById('sheetjs-xlsx')) {
      const xlsxScript = document.createElement('script');
      xlsxScript.id = 'sheetjs-xlsx';
      xlsxScript.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
      xlsxScript.async = true;
      document.head.appendChild(xlsxScript);
    }
  }, []);

  const formatKakaoDate = (dateStr) => {
    if (!dateStr) return { m: '', d: '', day: '' };
    const dt = new Date(dateStr);
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    return { m: dt.getMonth() + 1, d: dt.getDate(), day: days[dt.getDay()] };
  };

  const getVoteTargetLabel = (value = voteGender) => {
    if (value === '남성') return '남성 선수만';
    if (value === '여성') return '여성 선수만';
    return '전체 선수';
  };

  const isPlayerAllowedForVote = (player) => {
    const schedule = schedules.find(s => s.date === selectedDate);
    const restriction = schedule?.vote_gender || voteGender || 'all';
    return restriction === 'all' || player?.gender === restriction;
  };

  const getShareText = (type) => {
    const match = formatKakaoDate(selectedDate);
    const dead = formatKakaoDate(deadlineDate);
    const venueText = matchLocation.trim() || '미정';
    const voteTargetText = getVoteTargetLabel();
    const partyText = hasParty
      ? `\n\n🍻 뒷풀이 안내\n장소: ${partyLocation || '추후 공지'}\n* 링크에서 뒷풀이 참석 여부도 꼭 함께 체크해 주세요!`
      : '';

    if (type === '게스트용') {
      return `[🏁 총총 FC 게스트초청데이‼️]\n\n안녕하세요 총총FC 여러분~\n${match.m}월 ${match.d}일 경기는 “게스트초청데이” 입니다\n우리 주변에 축구를 사랑하는 지인들을 초대하여 (축잘알,선출 환영) 총총FC를 홍보하고, 함께 뛰며 친목할 수 있는 시간을 가지려 합니다! 타대학/대학원 상관없이 초청가능하니 많은 참여 부탁드립니다\n\n📅 일시\n${match.m}월 ${match.d}일 (${match.day}) ${matchTimeStart}~${matchTimeEnd} 경기\n* 경기 10분전 도착하시어 환복해주시면 원활한 경기진행이 됩니다.\n\n⚽️ 구장위치\n${venueText}\n\n👥 투표 대상\n${voteTargetText}\n* 게스트 초청시 투표에서 게스트 이름을 투표 명단에 추가해주세요.${partyText}\n\n💰 참가비:\n* 스타즈: 면제\n* 일반회원: 10,000원\n* 게스트: 10,000원\n\n🏦 참가비는 '79422633613 카카오뱅크'로 입금 부탁드립니다.\n\n⏰ 마감: ${dead.m}월 ${dead.d}일 ${deadlineTime}까지\n\n\n* 일반회원은 입금완료 시 참석 확정입니다!\n* 게스트 비용은 입금자명 초대자(게스트명)으로 미리 입금해주시면 감사하겠습니다!`;
    }

    if (type === '커스텀') {
      const customTitle = customShareTitle.trim() || '커스텀 제목을 입력해주세요';
      return `[🏁 ${customTitle}]\n\n안녕하세요 총총FC 여러분\n${match.m}월 ${match.d}일 경기 안내드립니다!\n\n📅 일시\n${match.m}월 ${match.d}일 (${match.day}) ${matchTimeStart}~${matchTimeEnd} 경기\n\n⚽️ 구장위치\n${venueText}\n\n👥 투표 대상\n${voteTargetText}${partyText}\n\n💰 참가비:\n* 스타즈: 면제\n* 일반회원: 10,000원\n\n🏦 참가비는 '79422633613 카카오뱅크'로 입금 부탁드립니다.\n\n⏰ 마감: ${dead.m}월 ${dead.d}일 ${deadlineTime}까지\n\n* 일반회원은 입금완료 시 참석 확정입니다!`;
    }

    return `[🏁 총총 FC 풋살 모임 투표 안내‼️]\n\n안녕하세요 총총FC 여러분\n${match.m}월 ${match.d}일 경기 안내드립니다!\n\n📅 일시\n${match.m}월 ${match.d}일 (${match.day}) ${matchTimeStart}~${matchTimeEnd} 경기\n\n⚽️ 구장위치\n${venueText}\n\n👥 투표 대상\n${voteTargetText}${partyText}\n\n💰 참가비:\n* 스타즈: 면제\n* 일반회원: 10,000원\n\n🏦 참가비는 '79422633613 카카오뱅크'로 입금 부탁드립니다.\n\n⏰ 마감: ${dead.m}월 ${dead.d}일 ${deadlineTime}까지\n\n* 일반회원은 입금완료 시 참석 확정입니다!`;
  };

  const executeKakaoShare = () => {
    if (shareTemplate === '커스텀' && !customShareTitle.trim()) {
      return alert('커스텀 공지 제목을 입력해주세요.');
    }

    if (window.Kakao && window.Kakao.isInitialized()) {
      const magicLinkUrl = `${window.location.origin}${window.location.pathname}?vote=true&date=${selectedDate}`;
      const text = getShareText(shareTemplate);
      window.Kakao.Share.sendDefault({
        objectType: 'text',
        text: text,
        link: { mobileWebUrl: magicLinkUrl, webUrl: magicLinkUrl },
        buttonTitle: '투표하러 가기 👆'
      });
      setShowShareModal(false);
    } else {
      alert('카카오톡 기능을 불러오는 중입니다. 잠시 후 시도해주세요.');
    }
  };

  const shareMatchReminder = () => {
    if (window.Kakao && window.Kakao.isInitialized()) {
      const match = formatKakaoDate(selectedDate);
      const magicLinkUrl = `${window.location.origin}${window.location.pathname}`;
      const venueText = matchLocation.trim() || '미정';
      const text = `[🏁 총총 FC 당일 경기 안내‼️]\n\n안녕하세요 총총FC 여러분\n오늘 경기 안내드립니다!\n\n📅 일시\n${match.m}월 ${match.d}일 (${match.day}) ${matchTimeStart}~${matchTimeEnd} 경기\n* 경기 10분전 도착하시어 환복해주시면 원활한 경기진행이 됩니다.\n* 경기 시작 10분 후 부터 지각으로 간주되어 지각비가 발생하니 늦지 않게 와주시면 감사하겠습니다.\n\n⚽️ 구장위치\n${venueText}\n\n👥 투표 대상\n${getVoteTargetLabel()}`;
      window.Kakao.Share.sendDefault({
        objectType: 'text',
        text: text,
        link: { mobileWebUrl: magicLinkUrl, webUrl: magicLinkUrl },
        buttonTitle: '웹사이트 확인하기'
      });
    } else {
      alert('카카오톡 기능을 불러오는 중입니다. 잠시 후 시도해주세요.');
    }
  };

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setIsAdmin(!!session);
    };
    checkUser();
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      setIsAdmin(!!session);
      if (!session && (activeTab === 'attendance' || activeTab === 'members')) {
        setActiveTab('dashboard');
      }
    });
    return () => authListener.subscription.unsubscribe();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    const { data: pData } = await supabase.from('players').select('*');
    if (pData) setPlayers(pData);
    const { data: rData } = await supabase.from('match_records').select('*');
    if (rData) setRecords(rData);
    const { data: sData } = await supabase.from('match_schedules').select('*').order('date', { ascending: true });
    if (sData) setSchedules(sData);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  useEffect(() => {
    if (isInitialized || schedules.length === 0) return;

    const todayStr = getTodayDateString();
    const upcoming = schedules.filter(s => s.date >= todayStr && !s.is_completed);

    let initialSchedule = null;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const requestedDate = params.get('vote') === 'true' ? params.get('date') : null;
      if (requestedDate) initialSchedule = schedules.find(s => s.date === requestedDate) || null;
    }

    if (!initialSchedule && upcoming.length > 0) initialSchedule = upcoming[0];

    if (initialSchedule) {
      setSelectedDate(initialSchedule.date);
      setMatchTimeStart(initialSchedule.start_time || '20:00');
      setMatchTimeEnd(initialSchedule.end_time || '22:00');
      setMatchLocation(initialSchedule.location || '');
      setVoteGender(initialSchedule.vote_gender || 'all');
      setDeadlineDate(initialSchedule.deadline_date || initialSchedule.date);
      setDeadlineTime(initialSchedule.deadline_time || '18:00');
      setHasParty(initialSchedule.has_party || false);
      setPartyLocation(initialSchedule.party_location || '');
      setPartyGuestsText(initialSchedule.party_guests || '');
      setIsInitialized(true);
    }
  }, [schedules, isInitialized]);

  useEffect(() => {
    if (!isInitialized) return;
    const schedule = schedules.find(s => s.date === selectedDate);
    if (!schedule) return;

    setMatchTimeStart(schedule.start_time || '20:00');
    setMatchTimeEnd(schedule.end_time || '22:00');
    setMatchLocation(schedule.location || '');
    setVoteGender(schedule.vote_gender || 'all');
    setDeadlineDate(schedule.deadline_date || schedule.date);
    setDeadlineTime(schedule.deadline_time || '18:00');
    setHasParty(schedule.has_party || false);
    setPartyLocation(schedule.party_location || '');
    setPartyGuestsText(schedule.party_guests || '');
  }, [selectedDate, schedules, isInitialized]);

  const handleScheduleDateChange = (newDate) => {
    setSelectedDate(newDate);
    const schedule = schedules.find(s => s.date === newDate);
    if (!schedule) {
      setMatchLocation('');
      setVoteGender('all');
      setDeadlineDate(newDate);
      setDeadlineTime('18:00');
      setHasParty(false);
      setPartyLocation('');
      setPartyGuestsText('');
    }
  };

  useEffect(() => {
    const currentDayIds = records.filter(r => r.date === selectedDate).map(r => r.player_id);
    setTempAttendance(currentDayIds);
  }, [records, selectedDate]);

  const getRankings = (playersArr, type) =>
    [...playersArr].sort((a, b) =>
      b[type] !== a[type] ? b[type] - a[type] : b.attendance - a.attendance
    );

  const handleSaveSchedule = async () => {
    if (!isAdmin) return;

    const normalizedLocation = matchLocation.trim() || '미정';

    const { error } = await supabase.from('match_schedules').upsert({
      date: selectedDate,
      start_time: matchTimeStart,
      end_time: matchTimeEnd,
      location: normalizedLocation,
      vote_gender: voteGender,
      deadline_date: deadlineDate,
      deadline_time: deadlineTime,
      has_party: hasParty,
      party_location: partyLocation,
      party_guests: partyGuestsText
    });

    if (!error) {
      setMatchLocation(normalizedLocation);
      alert(`${selectedDate} 경기 일정이 저장되었습니다!\n장소: ${normalizedLocation}\n투표 대상: ${getVoteTargetLabel(voteGender)}`);
      fetchData();
    } else {
      console.error('일정 저장 오류:', error);
      alert('일정 등록에 실패했습니다. Supabase에 location / vote_gender 컬럼이 추가되어 있는지 확인해주세요.');
    }
  };

  const playerStats = useMemo(() => {
    const stats = {};
    players.forEach(p => {
      stats[p.id] = {
        id: p.id, name: p.name, group: p.group, expire_date: p.expire_date,
        gender: p.gender, goals: 0, assists: 0, attendance: 0
      };
    });
    records.forEach(r => {
      if (stats[r.player_id]) {
        stats[r.player_id].goals += r.goals;
        stats[r.player_id].assists += r.assists;
        stats[r.player_id].attendance += 1;
      }
    });
    return stats;
  }, [players, records]);

  const allTimePlayersArray = useMemo(
    () => Object.values(playerStats).filter(p => p.group !== '게스트'),
    [playerStats]
  );

  const previousGameMVPs = useMemo(() => {
    const completedMatches = schedules
      .filter(s => s.is_completed)
      .sort((a, b) => a.date.localeCompare(b.date));
    if (completedMatches.length === 0) return null;

    const prevDate = completedMatches[completedMatches.length - 1].date;
    const prevRecords = records.filter(r => r.date === prevDate);
    const playersWithStats = prevRecords.map(r => {
      const pStat = playerStats[r.player_id] || { attendance: 0, name: 'Unknown' };
      return { ...pStat, goals: r.goals || 0, assists: r.assists || 0 };
    });

    const topScorers = getRankings(playersWithStats, 'goals');
    const topAssists = getRankings(playersWithStats, 'assists');

    if (!topScorers[0] || !topAssists[0]) return null;
    return { date: prevDate, topScorer: topScorers[0], topAssist: topAssists[0] };
  }, [records, playerStats, schedules]);

  const upcomingSchedules = useMemo(() => {
    const todayStr = getTodayDateString();
    return schedules.filter(s => s.date >= todayStr && !s.is_completed);
  }, [schedules]);

  const upcomingMatch = upcomingSchedules.length > 0 ? upcomingSchedules[0] : null;
  const nextUpcomingMatch = upcomingSchedules.length > 1 ? upcomingSchedules[1] : null;

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: loginEmail, password: loginPassword });
    setLoading(false);
    if (error) {
      alert('로그인 실패: 이메일과 비밀번호를 확인해주세요.');
    } else {
      alert('운영진으로 로그인되었습니다.');
      setShowLoginModal(false);
      setLoginEmail('');
      setLoginPassword('');
    }
  };
  const handleLogout = async () => {
    if (window.confirm('로그아웃 하시겠습니까?')) await supabase.auth.signOut();
  };

  const handleToggleAttendance = async (pid) => {
    const isVoteClosed = new Date() > new Date(`${deadlineDate}T${deadlineTime}:00`);
    if (isVoteClosed && !isAdmin) {
      return alert('⏰ 투표 시간이 마감되었습니다!\n지각이나 불참 등 변동 사항은 카톡방이나 운영진에게 문의해주세요.');
    }

    const isAttending = tempAttendance.includes(pid);
    const playerInfo = players.find(p => p.id === pid);
    const playerName = playerInfo ? playerInfo.name : '알수없음';

    if (!isAttending && playerInfo && !isPlayerAllowedForVote(playerInfo)) {
      return alert(`🚫 이번 경기는 ${getVoteTargetLabel()} 투표할 수 있습니다.`);
    }

    const confirmMsg = isAttending
      ? `[${playerName}]님, 이번 경기 참석을 '취소' 하시겠습니까?`
      : `[${playerName}]님, 이번 경기에 '참석'으로 투표하시겠습니까?`;

    if (!window.confirm(confirmMsg)) return;

    if (isAttending) {
      setTempAttendance(prev => prev.filter(id => id !== pid));
      setRecords(prev => prev.filter(r => !(r.date === selectedDate && r.player_id === pid)));
      const { error } = await supabase.from('match_records').delete().eq('date', selectedDate).eq('player_id', pid);
      if (!error) await supabase.from('vote_logs').insert([{ match_date: selectedDate, player_name: playerName, action: '투표 취소' }]);
    } else {
      setTempAttendance(prev => [...prev, pid]);
      setRecords(prev => [...prev, { date: selectedDate, player_id: pid, team: 0, goals: 0, assists: 0, party_attendance: false }]);
      const { error } = await supabase.from('match_records').insert([{ date: selectedDate, player_id: pid, party_attendance: false }]);
      if (!error) await supabase.from('vote_logs').insert([{ match_date: selectedDate, player_name: playerName, action: '경기 참석' }]);
    }
  };

  const handleToggleParty = async (pid) => {
    const isVoteClosed = new Date() > new Date(`${deadlineDate}T${deadlineTime}:00`);
    if (isVoteClosed && !isAdmin) {
      return alert('⏰ 투표 시간이 마감되었습니다!\n지각이나 불참 등 변동 사항은 카톡방이나 운영진에게 문의해주세요.');
    }

    const isMatchAttending = tempAttendance.includes(pid);
    if (!isMatchAttending) return alert('경기 투표를 먼저 완료해주세요!');

    const recordIndex = records.findIndex(r => r.date === selectedDate && r.player_id === pid);
    if (recordIndex === -1) return;

    const newStatus = !(records[recordIndex].party_attendance || false);
    const playerName = players.find(p => p.id === pid)?.name || '알수없음';

    const confirmMsg = newStatus
      ? `[${playerName}]님, 뒷풀이에 '참석' 하시겠습니까?`
      : `[${playerName}]님, 뒷풀이 참석을 '취소' 하시겠습니까?`;

    if (!window.confirm(confirmMsg)) return;

    const newRecords = [...records];
    newRecords[recordIndex].party_attendance = newStatus;
    setRecords(newRecords);

    const { error } = await supabase
      .from('match_records')
      .update({ party_attendance: newStatus })
      .eq('date', selectedDate)
      .eq('player_id', pid);
    if (!error) {
      await supabase.from('vote_logs').insert([
        { match_date: selectedDate, player_name: playerName, action: newStatus ? '뒷풀이 참석' : '뒷풀이 취소' }
      ]);
    }
  };

  const handleAddPartyGuest = async () => {
    const isVoteClosed = new Date() > new Date(`${deadlineDate}T${deadlineTime}:00`);
    if (isVoteClosed && !isAdmin) {
      return alert('⏰ 투표 시간이 마감되었습니다!\n지각이나 불참 등 변동 사항은 카톡방이나 운영진에게 문의해주세요.');
    }

    if (!partyGuestInput.trim()) return;
    const currentGuests = partyGuestsText ? partyGuestsText.split(',').filter(Boolean) : [];
    currentGuests.push(partyGuestInput.trim());
    const newGuestsText = currentGuests.join(',');

    const { error } = await supabase
      .from('match_schedules')
      .update({ party_guests: newGuestsText })
      .eq('date', selectedDate);
    if (!error) {
      setPartyGuestsText(newGuestsText);
      setPartyGuestInput('');
      await supabase.from('vote_logs').insert([
        { match_date: selectedDate, player_name: partyGuestInput.trim(), action: '뒷풀이 전용 참석' }
      ]);
      fetchData();
    }
  };

  const handleRemovePartyGuest = async (guestName) => {
    const currentGuests = partyGuestsText ? partyGuestsText.split(',').filter(Boolean) : [];
    const newGuestsText = currentGuests.filter(g => g !== guestName).join(',');

    const { error } = await supabase
      .from('match_schedules')
      .update({ party_guests: newGuestsText })
      .eq('date', selectedDate);
    if (!error) {
      setPartyGuestsText(newGuestsText);
      await supabase.from('vote_logs').insert([
        { match_date: selectedDate, player_name: guestName, action: '뒷풀이 전용 취소' }
      ]);
      fetchData();
    }
  };

  const handleAddGuest = async (e) => {
    e.preventDefault();
    const isVoteClosed = new Date() > new Date(`${deadlineDate}T${deadlineTime}:00`);
    if (isVoteClosed && !isAdmin) return alert('⏰ 투표 시간이 마감되었습니다!');
    if (!guestForm.name) return;

    const guestAllowed = voteGender === 'all' || guestForm.gender === voteGender;
    if (!guestAllowed) {
      return alert(`🚫 이번 경기는 ${getVoteTargetLabel()} 투표할 수 있습니다. 게스트 성별을 확인해주세요.`);
    }
    setLoading(true);

    const { data: existingGuests } = await supabase
      .from('players')
      .select('*')
      .eq('group', '게스트')
      .eq('name', guestForm.name);
    let guestId = null;

    if (existingGuests && existingGuests.length > 0) {
      guestId = existingGuests[0].id;
      await supabase
        .from('players')
        .update({ payment_date: selectedDate, stars_type: guestForm.inviter || existingGuests[0].stars_type })
        .eq('id', guestId);
    } else {
      const newGuestPayload = {
        name: guestForm.name,
        gender: guestForm.gender,
        group: '게스트',
        stars_type: guestForm.inviter || null,
        payment_date: selectedDate,
        level: guestForm.level,
        balance: guestForm.level,
        passing: guestForm.level,
        dribble: guestForm.level,
        shooting: guestForm.level,
        touch: guestForm.level,
        stamina: guestForm.level,
        manner_score: 100,
        yellow_cards: 0
      };
      const { data: newGuestData } = await supabase.from('players').insert([newGuestPayload]).select();
      if (newGuestData) guestId = newGuestData[0].id;
    }

    if (guestId) {
      const { error } = await supabase
        .from('match_records')
        .insert([{ date: selectedDate, player_id: guestId, team: 0, goals: 0, assists: 0, party_attendance: false }]);
      if (!error) {
        alert('게스트가 성공적으로 투표 명단에 올라갔습니다!');
        await supabase.from('vote_logs').insert([
          { match_date: selectedDate, player_name: guestForm.name, action: '게스트 투표(경기)' }
        ]);
      }
    }
    setShowGuestModal(false);
    setGuestForm({ name: '', gender: '남성', inviter: '', level: 5 });
    fetchData();
  };

  const handleClearGuests = async () => {
    if (!window.confirm('저장된 모든 [게스트] 데이터를 영구 삭제하시겠습니까?')) return;
    setLoading(true);
    const { error } = await supabase.from('players').delete().eq('group', '게스트');
    setLoading(false);
    if (!error) {
      alert('게스트가 일괄 삭제되었습니다.');
      fetchData();
    }
  };

  const handleManner = async (pid, amount) => {
    const player = players.find(p => p.id === pid);
    const newScore = (player.manner_score || 100) + amount;
    const { error } = await supabase.from('players').update({ manner_score: newScore }).eq('id', pid);
    if (!error) {
      alert(`${player.name} 선수의 매너 점수가 ${amount > 0 ? '+' + amount : amount}점 되었습니다!`);
      fetchData();
    }
  };

  const handleYellowCard = async (pid) => {
    const player = players.find(p => p.id === pid);
    if (!window.confirm(`${player.name} 선수에게 옐로카드를 부여하시겠습니까?\n(매너점수 10점이 깎이고 경고 1회가 누적됩니다.)`)) return;
    const newYc = (player.yellow_cards || 0) + 1;
    const newScore = (player.manner_score || 100) - 10;
    const { error } = await supabase.from('players').update({ yellow_cards: newYc, manner_score: newScore }).eq('id', pid);
    if (!error) {
      alert(`${player.name} 선수에게 옐로카드가 부여되었습니다!`);
      fetchData();
    }
  };

  const handleDragStart = (e, playerId, teamNo) => {
    e.dataTransfer.setData('playerId', playerId);
    e.dataTransfer.setData('teamNo', teamNo);
  };
  const handleDrop = (e, teamNo) => {
    const playerId = e.dataTransfer.getData('playerId');
    const sourceTeam = e.dataTransfer.getData('teamNo');
    if (sourceTeam != teamNo) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    setFormations(prev => ({
      ...prev,
      [teamNo]: { ...(prev[teamNo] || {}), [playerId]: { x, y } }
    }));
  };

  const openStarsModal = (target, prevGroup) => {
    setStarsModalConfig({ isOpen: true, target, previousGroup: prevGroup });
    setStarsModalData({
      option: target === 'new' ? (newPlayer.stars_type || '연납형') : (editForm.stars_type || '연납형'),
      startDate: target === 'new' ? (newPlayer.payment_date || getTodayDateString()) : (editForm.payment_date || getTodayDateString())
    });
  };

  const closeStarsModal = () => {
    if (starsModalConfig.target === 'new') {
      if (newPlayer.group === '스타즈' && !newPlayer.expire_date) {
        setNewPlayer({ ...newPlayer, group: starsModalConfig.previousGroup });
      }
    } else if (starsModalConfig.target === 'edit') {
      if (editForm.group === '스타즈' && !editForm.expire_date) {
        setEditForm({ ...editForm, group: starsModalConfig.previousGroup });
      }
    }
    setStarsModalConfig({ isOpen: false, target: null, previousGroup: '' });
  };

  const confirmStarsModal = () => {
    const { option, startDate } = starsModalData;
    if (option === '반납형' && !startDate) return alert('기준 날짜를 선택해주세요.');
    const expDate = calculateExpireDate(option, startDate || getTodayDateString());

    if (starsModalConfig.target === 'new') {
      setNewPlayer({ ...newPlayer, group: '스타즈', stars_type: option, payment_date: startDate, expire_date: expDate });
    } else if (starsModalConfig.target === 'edit') {
      setEditForm({ ...editForm, group: '스타즈', stars_type: option, payment_date: startDate, expire_date: expDate });
    }
    setStarsModalConfig({ isOpen: false, target: null, previousGroup: '' });
  };

  const handleNewPlayerChange = (field, value) => {
    if (field === 'group') {
      if (value === '스타즈') {
        openStarsModal('new', newPlayer.group);
        return;
      } else {
        setNewPlayer({ ...newPlayer, group: value, stars_type: null, payment_date: null, expire_date: null });
        return;
      }
    }
    setNewPlayer(prev => ({ ...prev, [field]: value }));
  };

  const handleAddPlayer = async () => {
    if (!isAdmin) return alert('운영진만 가능합니다.');
    if (!newPlayer.name) return;
    const level = calculateLevel(newPlayer);
    const payload = { ...newPlayer, level };
    if (payload.group === '일반') {
      payload.stars_type = null;
      payload.payment_date = null;
      payload.expire_date = null;
    }

    const { error } = await supabase.from('players').insert([payload]);
    if (!error) {
      alert('등록되었습니다.');
      fetchData();
      setNewPlayer(defaultNewPlayer);
    }
  };

  const handleDeletePlayer = async (id) => {
    if (!isAdmin) return alert('운영진만 가능합니다.');
    if (window.confirm('삭제하시겠습니까?')) {
      await supabase.from('players').delete().eq('id', id);
      fetchData();
    }
  };

  const startEditing = (player) => {
    setEditingId(player.id);
    setEditForm({ ...player, payment_date: player.payment_date || '', expire_date: player.expire_date || '' });
  };
  const cancelEditing = () => {
    setEditingId(null);
    setEditForm({});
  };

  const handleEditChange = (field, value) => {
    if (field === 'group') {
      if (value === '스타즈') {
        openStarsModal('edit', editForm.group);
        return;
      } else {
        setEditForm({ ...editForm, group: value, stars_type: null, payment_date: null, expire_date: null });
        return;
      }
    }
    setEditForm(prev => ({ ...prev, [field]: value }));
  };

  const saveEditing = async () => {
    const level = calculateLevel(editForm);
    const payload = { ...editForm, level };
    if (payload.group === '일반' || payload.group === '게스트') {
      payload.stars_type = payload.group === '게스트' ? payload.stars_type : null;
      payload.payment_date = null;
      payload.expire_date = null;
    }
    const { error } = await supabase.from('players').update(payload).eq('id', editingId);
    if (!error) {
      alert('수정 완료');
      setEditingId(null);
      fetchData();
    }
  };

  const totalMatchCount = useMemo(() => new Set(records.map(r => r.date)).size, [records]);

  const attendanceTrendData = useMemo(() => {
    const trend = {};
    records.forEach(r => {
      if (!trend[r.date]) trend[r.date] = 0;
      trend[r.date]++;
    });
    return Object.keys(trend)
      .sort()
      .slice(-10)
      .map(date => ({ date: date.slice(5), '참석 인원': trend[date] }));
  }, [records]);

  const pieColors = ['#2563EB', '#10B981', '#F59E0B', '#EF4444'];

  const groupPieData = useMemo(() => {
    let stars = 0, regular = 0, guests = 0;
    players.forEach(p => {
      if (p.group === '스타즈') stars++;
      else if (p.group === '게스트') guests++;
      else regular++;
    });
    return [
      { name: '스타즈', value: stars },
      { name: '일반 회원', value: regular },
      { name: '게스트 기록', value: guests }
    ].filter(d => d.value > 0);
  }, [players]);

  const genderPieData = useMemo(() => {
    let m = 0, f = 0;
    players.filter(p => p.group !== '게스트').forEach(p => {
      if (p.gender === '남성') m++;
      else f++;
    });
    return [{ name: '남성', value: m }, { name: '여성', value: f }].filter(d => d.value > 0);
  }, [players]);

  const starsTypePieData = useMemo(() => {
    let yearly = 0, half = 0;
    players.forEach(p => {
      if (p.group === '스타즈') {
        if (p.stars_type === '연납형') yearly++;
        else if (p.stars_type === '반납형') half++;
      }
    });
    return [{ name: '연납형', value: yearly }, { name: '반납형', value: half }].filter(d => d.value > 0);
  }, [players]);

  const exportToCSV = () => {
    const headers = ['이름', '성별', '등급', '가입유형/초대자', '기준일', '만료일', '남은기간', '총출석(회)', '출석률(%)'];
    const rows = players.filter(p => p.group !== '게스트').map(p => {
      const dday = p.group === '스타즈' ? getDday(p.expire_date) : null;
      let ddayStr = '';
      if (dday !== null) ddayStr = dday < 0 ? '만료됨' : `D-${dday}`;
      const att = playerStats[p.id]?.attendance || 0;
      const rate = totalMatchCount > 0 ? Math.round((att / totalMatchCount) * 100) : 0;
      return [p.name, p.gender, p.group || '일반', p.stars_type || '-', p.payment_date || '-', p.expire_date || '-', ddayStr, att, rate].join(',');
    });
    const csvContent = '\uFEFF' + headers.join(',') + '\n' + rows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `총총FC_회원장부_${getTodayDateString()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportPlayersToExcel = () => {
    if (!isAdmin) return alert('운영진만 가능합니다.');

    const XLSX = window.XLSX;
    if (!XLSX) {
      return alert('엑셀 기능을 불러오는 중입니다. 잠시 후 다시 눌러주세요.');
    }

    const memberPlayers = players.filter(p => p.group !== '게스트');

    const playerRows = memberPlayers
      .map(p => {
        const stat = playerStats[p.id] || { goals: 0, assists: 0, attendance: 0 };
        const attendanceRate = totalMatchCount > 0
          ? Math.round((stat.attendance / totalMatchCount) * 100)
          : 0;

        const ratedRecords = records.filter(r =>
          r.player_id === p.id &&
          Number(r.performance_rating) >= 1 &&
          Number(r.performance_rating) <= 5
        );
        const averagePerformanceRating = ratedRecords.length > 0
          ? Number((
              ratedRecords.reduce((sum, r) => sum + Number(r.performance_rating), 0) /
              ratedRecords.length
            ).toFixed(2))
          : '-';

        return {
          '이름': p.name,
          '성별': p.gender,
          '회원 구분': p.group || '일반',
          '회원 유형': p.stars_type || '-',
          '기본 레벨': calculateLevel(p),
          '자동 레벨': calculateDynamicLevel(p, records, schedules, players),
          '자동 보정치': Number((calculateDynamicLevel(p, records, schedules, players) - calculateLevel(p)).toFixed(2)),
          '밸런스': Number(p.balance || 0),
          '패스': Number(p.passing || 0),
          '드리블': Number(p.dribble || 0),
          '슈팅': Number(p.shooting || 0),
          '터치': Number(p.touch || 0),
          '체력': Number(p.stamina || 0),
          '출전 횟수': Number(stat.attendance || 0),
          '출석률(%)': attendanceRate,
          '골': Number(stat.goals || 0),
          '어시스트': Number(stat.assists || 0),
          '공격포인트': Number(stat.goals || 0) + Number(stat.assists || 0),
          '평균 활약도': averagePerformanceRating,
          '매너 점수': Number(p.manner_score ?? 100),
          '옐로카드': Number(p.yellow_cards || 0),
          '가입/기준일': p.payment_date || '-',
          '만료일': p.expire_date || '-'
        };
      })
      .sort((a, b) => b['출전 횟수'] - a['출전 횟수'] || b['자동 레벨'] - a['자동 레벨'] || a['이름'].localeCompare(b['이름']));

    const recordRows = records
      .map(r => {
        const p = players.find(pl => pl.id === r.player_id);
        if (!p) return null;
        return {
          '경기 날짜': r.date,
          '이름': p.name,
          '성별': p.gender,
          '회원 구분': p.group || '일반',
          '팀': r.team ? `TEAM ${r.team}` : '미배정',
          '골': Number(r.goals || 0),
          '어시스트': Number(r.assists || 0),
          '공격포인트': Number(r.goals || 0) + Number(r.assists || 0),
          '활약도(1~5)': r.performance_rating || '-',
          '뒷풀이 참석': r.party_attendance ? 'O' : 'X'
        };
      })
      .filter(Boolean)
      .sort((a, b) => b['경기 날짜'].localeCompare(a['경기 날짜']) || a['이름'].localeCompare(b['이름']));

    const wb = XLSX.utils.book_new();
    const wsPlayers = XLSX.utils.json_to_sheet(playerRows);
    const wsRecords = XLSX.utils.json_to_sheet(recordRows);

    wsPlayers['!cols'] = [
      { wch: 12 }, { wch: 8 }, { wch: 11 }, { wch: 14 },
      { wch: 10 }, { wch: 10 }, { wch: 11 },
      { wch: 8 }, { wch: 8 }, { wch: 8 }, { wch: 8 }, { wch: 8 }, { wch: 8 },
      { wch: 11 }, { wch: 11 }, { wch: 8 }, { wch: 10 }, { wch: 11 },
      { wch: 11 }, { wch: 11 }, { wch: 10 }, { wch: 13 }, { wch: 13 }
    ];
    wsRecords['!cols'] = [
      { wch: 13 }, { wch: 12 }, { wch: 8 }, { wch: 11 }, { wch: 10 },
      { wch: 8 }, { wch: 10 }, { wch: 11 }, { wch: 12 }, { wch: 12 }
    ];

    XLSX.utils.book_append_sheet(wb, wsPlayers, '선수 종합현황');
    XLSX.utils.book_append_sheet(wb, wsRecords, '경기별 상세기록');

    XLSX.writeFile(wb, `총총FC_선수통계_${getTodayDateString()}.xlsx`);
  };

  const generateTeams = async () => {
    const currentDayRecords = records.filter(r => r.date === selectedDate);
    if (!currentDayRecords.length) return alert('참여 인원이 없습니다.');
    if (!window.confirm('팀을 새로 배정하시겠습니까? (기존 배정 초기화)\n* 초대자와 게스트는 무조건 같은 팀으로 배정됩니다.')) return;

    const currentDayPlayerIds = currentDayRecords.map(r => r.player_id);
    const attendedPlayers = players
      .filter(p => currentDayPlayerIds.includes(p.id))
      .map(p => ({ ...p, effectiveLevel: calculateDynamicLevel(p, records, schedules, players) }));
    const noise = () => Math.random() * 0.5 - 0.25;

    const bundles = [];
    const processedIds = new Set();
    const regulars = attendedPlayers.filter(p => p.group !== '게스트');
    const guests = attendedPlayers.filter(p => p.group === '게스트');

    regulars.forEach(inviter => {
      const myGuests = guests.filter(g => g.stars_type === inviter.name);
      if (myGuests.length > 0) {
        const bundle = [inviter, ...myGuests];
        bundles.push(bundle);
        bundle.forEach(b => processedIds.add(b.id));
      }
    });

    const singles = attendedPlayers.filter(p => !processedIds.has(p.id));
    const singleFemales = singles.filter(p => p.gender === '여성').sort((a, b) => (b.effectiveLevel + noise()) - (a.effectiveLevel + noise()));
    const singleMales = singles.filter(p => p.gender === '남성').sort((a, b) => (b.effectiveLevel + noise()) - (a.effectiveLevel + noise()));

    const teams = Array.from({ length: teamCount }, () => []);
    bundles.sort((a, b) => b.reduce((s, p) => s + p.effectiveLevel, 0) - a.reduce((s, p) => s + p.effectiveLevel, 0));

    bundles.forEach(bundle => {
      let targetIdx = 0;
      let minSum = Infinity;
      const minSize = Math.min(...teams.map(t => t.length));
      const candidates = teams.map((t, i) => t.length === minSize ? i : -1).filter(i => i !== -1);
      for (let idx of (candidates.length > 0 ? candidates : [0])) {
        const sum = teams[idx].reduce((acc, curr) => acc + curr.effectiveLevel, 0);
        if (sum < minSum) {
          minSum = sum;
          targetIdx = idx;
        }
      }
      teams[targetIdx].push(...bundle);
    });

    singleFemales.forEach(p => {
      const minSize = Math.min(...teams.map(t => t.length));
      const candidates = teams.map((t, i) => t.length === minSize ? i : -1).filter(i => i !== -1);
      let targetIdx = candidates[0];
      let minSum = Infinity;
      for (let idx of candidates) {
        const sum = teams[idx].reduce((acc, curr) => acc + curr.effectiveLevel, 0);
        if (sum < minSum) {
          minSum = sum;
          targetIdx = idx;
        }
      }
      teams[targetIdx].push(p);
    });

    singleMales.forEach(p => {
      const minSize = Math.min(...teams.map(t => t.length));
      const candidates = teams.map((t, i) => t.length === minSize ? i : -1).filter(i => i !== -1);
      let targetIdx = candidates[0];
      let minSum = Infinity;
      for (let idx of candidates) {
        const sum = teams[idx].reduce((acc, curr) => acc + curr.effectiveLevel, 0);
        if (sum < minSum) {
          minSum = sum;
          targetIdx = idx;
        }
      }
      teams[targetIdx].push(p);
    });

    const updatePromises = [];
    teams.forEach((team, idx) => {
      team.forEach(p => {
        const promise = supabase
          .from('match_records')
          .update({ team: idx + 1 })
          .eq('date', selectedDate)
          .eq('player_id', p.id);
        updatePromises.push(promise);
      });
    });

    await Promise.all(updatePromises);
    setFormations({});
    alert('팀 배정 완료!');
    fetchData();
  };

  const handleCompleteMatch = async () => {
    if (!window.confirm('기록 입력을 마치고 경기를 종료하시겠습니까?\n종료 시 홈 화면 메인에 오늘의 MVP가 즉시 공개됩니다! 🏆')) return;
    const { error } = await supabase.from('match_schedules').update({ is_completed: true }).eq('date', selectedDate);
    if (!error) {
      alert('경기가 종료되었습니다! 홈 화면에서 MVP를 확인하세요.');
      fetchData();
    } else {
      alert('경기 종료 처리 중 오류가 발생했습니다.');
    }
  };

  const handleShowTodayMVP = () => {
    const currentRecords = records.filter(r => r.date === selectedDate);
    if (currentRecords.length === 0) return alert('오늘 투표/참석 인원이 없습니다.');

    const currentStats = currentRecords.map(r => {
      const p = players.find(pl => pl.id === r.player_id) || { name: '알수없음' };
      return { name: p.name, goals: r.goals || 0, assists: r.assists || 0 };
    });

    const topScorer = [...currentStats].sort((a, b) => b.goals - a.goals)[0];
    const topAssist = [...currentStats].sort((a, b) => b.assists - a.assists)[0];

    if (topScorer.goals === 0 && topAssist.assists === 0) return alert('아직 등록된 골/어시스트가 없습니다!');

    setTodayMvps({
      scorer: topScorer.goals > 0 ? topScorer : null,
      assister: topAssist.assists > 0 ? topAssist : null
    });
    setShowMvpModal(true);
  };

  const updateStat = async (pid, field, value) => {
    if (value < 0) return;
    const { error } = await supabase
      .from('match_records')
      .update({ [field]: value })
      .eq('date', selectedDate)
      .eq('player_id', pid);
    if (!error) fetchData();
  };

  const updatePerformanceRating = async (pid, rating) => {
    if (!isAdmin) return;

    const normalizedRating = rating === null
      ? null
      : Math.max(1, Math.min(5, Number(rating)));

    const { error } = await supabase
      .from('match_records')
      .update({ performance_rating: normalizedRating })
      .eq('date', selectedDate)
      .eq('player_id', pid);

    if (!error) {
      fetchData();
    } else {
      alert('활약도 저장 중 오류가 발생했습니다.');
    }
  };

  const handleMoveTeam = async (pid, newTeamNo) => {
    const { error } = await supabase
      .from('match_records')
      .update({ team: newTeamNo })
      .eq('date', selectedDate)
      .eq('player_id', pid);
    if (!error) {
      alert('이동되었습니다.');
      setMovePlayerTarget(null);
      fetchData();
    }
  };

  const sortedPlayersForVote = useMemo(() => {
    const regulars = players.filter(p => p.group !== '게스트').sort((a, b) => a.name.localeCompare(b.name));
    const guests = players.filter(
      p => p.group === '게스트' && (p.payment_date === selectedDate || records.some(r => r.player_id === p.id && r.date === selectedDate))
    );

    const result = [];
    const unassignedGuests = [...guests];

    regulars.forEach(reg => {
      result.push(reg);
      const myGuests = guests.filter(g => g.stars_type === reg.name).sort((a, b) => a.name.localeCompare(b.name));
      result.push(...myGuests);
      myGuests.forEach(mg => {
        const idx = unassignedGuests.findIndex(ug => ug.id === mg.id);
        if (idx > -1) unassignedGuests.splice(idx, 1);
      });
    });

    unassignedGuests.sort((a, b) => a.name.localeCompare(b.name));
    result.push(...unassignedGuests);
    return result;
  }, [players, selectedDate, records]);

  const processedPlayers = useMemo(() => {
    let data = [...players].map(p => ({
      ...p,
      group: (p.group === '스타즈' || p.group === '게스트') ? p.group : '일반',
      dynamic_level: calculateDynamicLevel(p, records, schedules, players)
    }));
    if (!showGuestsInList) data = data.filter(p => p.group !== '게스트');
    if (filterGender !== 'all') data = data.filter(p => p.gender === filterGender);
    if (playerSearch.trim()) {
      const q = playerSearch.trim().toLowerCase();
      data = data.filter(p => p.name.toLowerCase().includes(q));
    }

    data.sort((a, b) => {
      if (a[sortConfig.key] < b[sortConfig.key]) return sortConfig.direction === 'asc' ? -1 : 1;
      if (a[sortConfig.key] > b[sortConfig.key]) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
    return data;
  }, [players, records, schedules, filterGender, sortConfig, showGuestsInList, playerSearch]);

  const handleSort = (key) => {
    let direction = 'desc';
    if (sortConfig.key === key && sortConfig.direction === 'desc') direction = 'asc';
    setSortConfig({ key, direction });
  };

  const SortIcon = ({ colKey }) => {
    if (sortConfig.key !== colKey) return <span className="text-slate-300 ml-1">↕</span>;
    return sortConfig.direction === 'asc'
      ? <ChevronUp size={14} className="ml-0.5 inline text-blue-600" />
      : <ChevronDown size={14} className="ml-0.5 inline text-blue-600" />;
  };

  const rankingLists = useMemo(() => {
    const list = Object.values(playerStats).filter(p => p.group !== '게스트');
    return {
      maleGoals: list.filter(p => p.gender === '남성').sort((a, b) => b.goals - a.goals),
      femaleGoals: list.filter(p => p.gender === '여성').sort((a, b) => b.goals - a.goals),
      maleAssists: list.filter(p => p.gender === '남성').sort((a, b) => b.assists - a.assists),
      femaleAssists: list.filter(p => p.gender === '여성').sort((a, b) => b.assists - a.assists),
      maleAttendance: list.filter(p => p.gender === '남성').sort((a, b) => b.attendance - a.attendance),
      femaleAttendance: list.filter(p => p.gender === '여성').sort((a, b) => b.attendance - a.attendance),
    };
  }, [playerStats]);

  const RankingTable = ({ title, data, type }) => (
    <Card title={title} className="h-full">
      <div className="space-y-1.5">
        {data.slice(0, 10).map((p, i) => (
          <div
            key={p.id || i}
            className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl transition-colors ${
              i === 0
                ? 'bg-amber-50/80 border border-amber-200/70'
                : i === 1
                  ? 'bg-slate-100/80 border border-slate-200/60'
                  : i === 2
                    ? 'bg-orange-50/60 border border-orange-200/50'
                    : 'bg-white/60 hover:bg-slate-50/90 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                  i === 0
                    ? 'bg-amber-400 text-amber-950'
                    : i === 1
                      ? 'bg-slate-300 text-slate-800'
                      : i === 2
                        ? 'bg-amber-700/80 text-white'
                        : 'text-slate-400 bg-slate-100'
                }`}
              >
                {i + 1}
              </span>
              <div className="truncate flex items-center gap-1">
                <PlayerName player={p} hideBadge={true} />
                {i < 3 && (
                  <Crown
                    size={14}
                    className={`shrink-0 ${
                      i === 0
                        ? 'text-amber-500 fill-amber-400'
                        : i === 1
                          ? 'text-slate-400 fill-slate-300'
                          : 'text-amber-700 fill-amber-600'
                    }`}
                  />
                )}
              </div>
            </div>
            <span className="font-bold text-sm text-blue-600 tabular-nums shrink-0 ml-2">
              {type === 'goals' ? `${p.goals}골` : type === 'assists' ? `${p.assists}어시` : `${p.attendance}회`}
            </span>
          </div>
        ))}
        {data.length === 0 && (
          <p className="text-center text-sm text-slate-400 py-6">기록이 없습니다.</p>
        )}
      </div>
    </Card>
  );

  const navTabs = [
    { id: 'dashboard', icon: Home, label: '홈' },
    { id: 'live_board', icon: Clock, label: '전광판' },
    { id: 'players', icon: Users, label: '선수' },
    isAdmin && { id: 'members', icon: Download, label: '장부' },
    isAdmin && { id: 'attendance', icon: Calendar, label: '투표관리' },
    { id: 'teams', icon: UserCheck, label: '팀/기록' },
    { id: 'scoreboard', icon: Trophy, label: '랭킹' },
    { id: 'statistics', icon: PieChartIcon, label: '통계' },
  ].filter(Boolean);

  const isGlobalVoteClosed = new Date() > new Date(`${deadlineDate}T${deadlineTime}:00`);

  return (
    <div
      className="min-h-screen font-sans text-slate-800 relative pb-28 md:pb-16 selection:bg-blue-500/20"
      style={{
        backgroundColor: '#EFF3F9',
        backgroundImage:
          'radial-gradient(circle at 12% 0%, rgba(147, 197, 253, 0.35), transparent 42%), radial-gradient(circle at 88% 8%, rgba(196, 181, 253, 0.28), transparent 40%), radial-gradient(circle at 50% 100%, rgba(167, 243, 208, 0.22), transparent 45%)'
      }}
    >
      {/* 플로팅 Liquid Glass 투표 CTA (비운영진) */}
      {!isAdmin && (
        <button
          onClick={() => {
            if (isGlobalVoteClosed) {
              alert('투표 시간이 마감되었습니다! 늦참 및 변동 사항은 카톡방이나 운영진에게 문의해주세요.');
            } else {
              setVoteSearch('');
              setShowVoteModal(true);
            }
          }}
          className={`fixed bottom-24 right-4 md:bottom-8 md:right-8 px-5 py-3.5 rounded-full backdrop-blur-2xl border transition-all duration-200 active:scale-95 hover:scale-[1.03] z-40 flex items-center gap-2 font-bold text-sm sm:text-base ${
            isGlobalVoteClosed
              ? 'bg-slate-700/80 text-white/90 border-white/25 shadow-[0_12px_30px_rgba(15,23,42,0.22)]'
              : 'bg-gradient-to-r from-blue-600/90 to-indigo-600/90 text-white border-white/40 shadow-[0_14px_34px_rgba(37,99,235,0.38)]'
          }`}
        >
          <Calendar size={19} />
          <span>{isGlobalVoteClosed ? '투표 마감됨' : '투표하기'}</span>
        </button>
      )}

      {/* 데스크톱 플로팅 소셜 필 */}
      <div className="hidden xl:flex flex-col gap-2.5 fixed right-7 top-1/2 -translate-y-1/2 z-30 bg-white/65 backdrop-blur-2xl border border-white/80 p-2 rounded-full shadow-[0_8px_28px_rgba(15,23,42,0.08)]">
        {socialLinks.instagram && (
          <a
            href={socialLinks.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="w-10 h-10 bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 rounded-full text-white shadow-sm hover:scale-110 transition-transform flex items-center justify-center"
            title="인스타그램"
          >
            <Instagram size={19} />
          </a>
        )}
        {socialLinks.youtube && (
          <a
            href={socialLinks.youtube}
            target="_blank"
            rel="noopener noreferrer"
            className="w-10 h-10 bg-red-600 rounded-full text-white shadow-sm hover:scale-110 transition-transform flex items-center justify-center"
            title="유튜브"
          >
            <Youtube size={19} />
          </a>
        )}
        {socialLinks.kakao && (
          <a
            href={socialLinks.kakao}
            target="_blank"
            rel="noopener noreferrer"
            className="w-10 h-10 bg-[#FEE500] rounded-full text-[#191919] shadow-sm hover:scale-110 transition-transform flex items-center justify-center"
            title="카카오톡"
          >
            <MessageCircle size={19} />
          </a>
        )}
      </div>

      {/* 상단 Liquid Glass 헤더 */}
      <header className="sticky top-0 z-40 bg-white/65 backdrop-blur-2xl border-b border-white/75 shadow-[0_4px_24px_rgba(15,23,42,0.04)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex justify-between items-center gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setActiveTab('dashboard')}
              className="flex items-center gap-2.5 group"
            >
              <span className="w-9 h-9 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-[0_6px_16px_rgba(37,99,235,0.3)] group-hover:scale-105 transition-transform">
                <Activity size={18} />
              </span>
              <span className="text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap">
                총총 FC
              </span>
            </button>

            <div className="hidden sm:flex items-center gap-1.5 pl-3 border-l border-slate-200/80">
              {socialLinks.instagram && (
                <a
                  href={socialLinks.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full hover:bg-slate-200/60 flex items-center justify-center text-slate-500 hover:text-pink-600 transition-colors"
                >
                  <Instagram size={16} />
                </a>
              )}
              {socialLinks.youtube && (
                <a
                  href={socialLinks.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full hover:bg-slate-200/60 flex items-center justify-center text-slate-500 hover:text-red-600 transition-colors"
                >
                  <Youtube size={16} />
                </a>
              )}
              {socialLinks.kakao && (
                <a
                  href={socialLinks.kakao}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full hover:bg-slate-200/60 flex items-center justify-center text-slate-500 hover:text-amber-600 transition-colors"
                >
                  <MessageCircle size={16} />
                </a>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin ? (
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 px-3.5 py-2 rounded-full text-xs font-bold transition-colors whitespace-nowrap"
              >
                <LogOut size={14} />
                <span className="hidden sm:inline">운영진 </span>로그아웃
              </button>
            ) : (
              <button
                onClick={() => setShowLoginModal(true)}
                className="flex items-center gap-1.5 bg-slate-900/[0.06] hover:bg-slate-900/[0.11] text-slate-700 px-3.5 py-2 rounded-full text-xs font-bold transition-colors whitespace-nowrap"
              >
                <LogIn size={14} />
                <span className="hidden sm:inline">운영진 </span>로그인
              </button>
            )}
            <button
              onClick={fetchData}
              className="w-9 h-9 rounded-full bg-white/80 hover:bg-white border border-slate-200/70 text-slate-600 flex items-center justify-center shadow-sm transition-all active:scale-95 shrink-0"
              title="새로고침"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin text-blue-600' : ''} />
            </button>
          </div>
        </div>
      </header>

      {/* 데스크톱 플로팅 세그먼트 네비게이션 */}
      <div className="hidden md:flex justify-center sticky top-[72px] z-30 px-4 pt-3 pb-1 pointer-events-none">
        <nav className="pointer-events-auto inline-flex items-center gap-1 bg-white/75 backdrop-blur-2xl border border-white/80 shadow-[0_8px_28px_rgba(15,23,42,0.08)] ring-1 ring-slate-900/[0.03] rounded-full p-1.5">
          {navTabs.map(tab => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-900/[0.05]'
                }`}
              >
                <tab.icon size={15} />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* 모바일 One UI × Liquid Glass 하단 플로팅 독 */}
      <nav className="md:hidden fixed bottom-3.5 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-lg z-40 bg-white/80 backdrop-blur-2xl border border-white/90 shadow-[0_14px_38px_rgba(15,23,42,0.14)] ring-1 ring-slate-900/[0.04] rounded-full p-1.5 overflow-x-auto">
        <div className="flex items-center justify-between gap-0.5 min-w-max">
          {navTabs.map(tab => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex flex-col items-center justify-center px-3 py-1.5 rounded-full text-[11px] font-bold transition-all whitespace-nowrap min-w-[54px] ${
                  active
                    ? 'bg-blue-600 text-white shadow-[0_4px_12px_rgba(37,99,235,0.35)]'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <tab.icon size={17} className="mb-0.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <main className="px-4 sm:px-6 pt-5 pb-6 max-w-5xl mx-auto space-y-5">

        {/* --- 0. 홈 (대시보드) --- */}
        {activeTab === 'dashboard' && (
          <div className="space-y-5">
            {previousGameMVPs && (
              <div className="bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-purple-500/10 backdrop-blur-xl border border-white/80 rounded-[24px] px-5 py-4 shadow-[0_6px_24px_rgba(37,99,235,0.06)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs font-bold text-blue-700 flex items-center gap-1.5">
                  🎉 {formatDateUI(previousGameMVPs.date)} 경기 최고의 활약
                </span>
                <div className="flex flex-wrap gap-3 text-sm text-slate-700">
                  <span className="bg-white/75 px-3 py-1 rounded-full border border-white/80 font-medium">
                    🔥 득점왕 <strong className="text-slate-900">{previousGameMVPs.topScorer.name}</strong> ({previousGameMVPs.topScorer.goals}골)
                  </span>
                  <span className="bg-white/75 px-3 py-1 rounded-full border border-white/80 font-medium">
                    👟 도움왕 <strong className="text-slate-900">{previousGameMVPs.topAssist.name}</strong> ({previousGameMVPs.topAssist.assists}도움)
                  </span>
                </div>
              </div>
            )}

            {/* 다가오는 경기 히어로 글래스 카드 */}
            <section className={`${GLASS_CARD} p-6 sm:p-7 relative overflow-hidden`}>
              <div
                className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full opacity-40 blur-3xl"
                style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.45), transparent 70%)' }}
              />
              <div className="relative flex flex-wrap items-center justify-between gap-2 mb-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">Next Match</p>
                  <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">다가오는 경기</h2>
                </div>
                {upcomingMatch && (() => {
                  const isVoteClosed = new Date() > new Date(`${upcomingMatch.deadline_date}T${upcomingMatch.deadline_time}:00`);
                  return (
                    <span
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold ${
                        isVoteClosed
                          ? 'bg-slate-200/80 text-slate-600'
                          : 'bg-rose-500/10 text-rose-600 ring-1 ring-rose-500/20'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${isVoteClosed ? 'bg-slate-400' : 'bg-rose-500 animate-pulse'}`} />
                      {isVoteClosed ? '투표 마감됨' : '투표 진행 중'}
                    </span>
                  );
                })()}
              </div>

              {upcomingMatch ? (
                <div className="relative space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className={`${GLASS_SUBCARD} p-4 flex items-start gap-3`}>
                      <span className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
                        <Calendar size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-slate-500">경기 일시</p>
                        <p className="text-sm font-bold text-slate-900 mt-0.5">
                          {formatDateUI(upcomingMatch.date, `${upcomingMatch.start_time} ~ ${upcomingMatch.end_time}`)}
                        </p>
                      </div>
                    </div>

                    <div className={`${GLASS_SUBCARD} p-4 flex items-start gap-3`}>
                      <span className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                        <MapPin size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-slate-500">구장 위치</p>
                        <p className="text-sm font-bold text-slate-900 mt-0.5 whitespace-pre-line">
                          {upcomingMatch.location || '미정'}
                        </p>
                      </div>
                    </div>

                    <div className={`${GLASS_SUBCARD} p-4 flex items-start gap-3`}>
                      <span className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center shrink-0">
                        <Users size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-slate-500">투표 대상</p>
                        <p className="text-sm font-bold text-indigo-700 mt-0.5">
                          {getVoteTargetLabel(upcomingMatch.vote_gender || 'all')}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 현재 투표 현황 박스 */}
                  <div className="bg-gradient-to-br from-blue-50/80 to-indigo-50/70 border border-blue-200/60 rounded-2xl p-5 text-center">
                    <p className="text-sm font-semibold text-slate-600">
                      현재 <strong className="text-blue-600 text-3xl font-black mx-1 tabular-nums">{records.filter(r => r.date === upcomingMatch.date).length}</strong>명 투표 완료
                    </p>

                    {upcomingMatch.has_party && (
                      <div className="mt-4 pt-4 border-t border-blue-200/60">
                        <p className="text-sm font-bold text-purple-700 flex justify-center items-center gap-1.5">
                          🍻 뒷풀이 · {upcomingMatch.party_location || '장소 추후 공지'}
                        </p>
                        {(() => {
                          const matchPartyCount = records.filter(r => r.date === upcomingMatch.date && r.party_attendance).length;
                          const onlyPartyCount = upcomingMatch.party_guests ? upcomingMatch.party_guests.split(',').filter(Boolean).length : 0;
                          const totalPartyCount = matchPartyCount + onlyPartyCount;
                          return (
                            <div className="flex flex-col items-center mt-1.5">
                              <p className="text-xs text-slate-500">
                                현재 <span className="font-bold text-purple-600 text-sm">{totalPartyCount}</span>명 참석 예정
                                {onlyPartyCount > 0 && ` (경기 ${matchPartyCount}명 + 뒷풀이만 ${onlyPartyCount}명)`}
                              </p>
                              <button
                                onClick={() => setShowPartyListModal(true)}
                                className="mt-2.5 text-xs bg-white/90 hover:bg-white text-purple-700 border border-purple-200/80 px-4 py-1.5 rounded-full font-bold shadow-sm transition-all"
                              >
                                참석 명단 보기
                              </button>
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <p className="text-xs font-semibold text-rose-600 flex items-center gap-1.5">
                      <Clock size={14} /> 마감: {formatDateUI(upcomingMatch.deadline_date, upcomingMatch.deadline_time)} 까지
                    </p>
                    {!isAdmin && (() => {
                      const isVoteClosed = new Date() > new Date(`${upcomingMatch.deadline_date}T${upcomingMatch.deadline_time}:00`);
                      if (isVoteClosed) return null;
                      return (
                        <button
                          onClick={() => {
                            setVoteSearch('');
                            setShowVoteModal(true);
                          }}
                          className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-full text-xs font-bold shadow-sm transition-all active:scale-95"
                        >
                          지금 투표하기 <ChevronRight size={14} />
                        </button>
                      );
                    })()}
                  </div>
                </div>
              ) : (
                <div className="text-center py-10">
                  <p className="text-slate-500 font-bold text-base mb-1">아직 등록된 일정이 없습니다</p>
                  <p className="text-slate-400 text-sm">운영진이 다음 경기 일정을 조율 중입니다.</p>
                </div>
              )}
            </section>

            {/* 다음 경기 예정 */}
            <div className="bg-white/50 backdrop-blur-xl border border-white/75 rounded-[24px] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-slate-500 font-bold text-sm">
                <span>🔜 다음 경기 예정</span>
              </div>
              {nextUpcomingMatch ? (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                  <span className="font-semibold text-slate-800">📅 {formatDateUI(nextUpcomingMatch.date)}</span>
                  <span className="whitespace-pre-line">🏟️ {nextUpcomingMatch.location || '미정'}</span>
                  <span className="text-xs font-bold text-indigo-600 bg-indigo-500/10 px-2.5 py-0.5 rounded-full">
                    {getVoteTargetLabel(nextUpcomingMatch.vote_gender || 'all')}
                  </span>
                </div>
              ) : (
                <span className="text-sm text-slate-400 font-medium">일정 미정</span>
              )}
            </div>

            {/* 명예의 전당 */}
            <Card title="🏆 명예의 전당" subtitle="정식 회원 누적 TOP 3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className={`${GLASS_SUBCARD} p-4`}>
                  <h3 className="text-xs font-bold text-slate-500 mb-3">⚽ 누적 득점 순위</h3>
                  <ul className="space-y-2">
                    {getRankings(allTimePlayersArray, 'goals').slice(0, 3).map((player, index) => (
                      <li key={player.id} className="flex justify-between items-center bg-white/90 px-3.5 py-2.5 rounded-xl border border-slate-200/60">
                        <span className="flex items-center gap-2 font-bold text-slate-800 text-sm">
                          <Crown
                            size={15}
                            className={
                              index === 0
                                ? 'text-amber-500 fill-amber-400'
                                : index === 1
                                  ? 'text-slate-400 fill-slate-300'
                                  : 'text-amber-700 fill-amber-600'
                            }
                          />
                          {player.name}
                        </span>
                        <span className="font-extrabold text-blue-600 text-sm tabular-nums">{player.goals}골</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={`${GLASS_SUBCARD} p-4`}>
                  <h3 className="text-xs font-bold text-slate-500 mb-3">👟 누적 도움 순위</h3>
                  <ul className="space-y-2">
                    {getRankings(allTimePlayersArray, 'assists').slice(0, 3).map((player, index) => (
                      <li key={player.id} className="flex justify-between items-center bg-white/90 px-3.5 py-2.5 rounded-xl border border-slate-200/60">
                        <span className="flex items-center gap-2 font-bold text-slate-800 text-sm">
                          <Crown
                            size={15}
                            className={
                              index === 0
                                ? 'text-amber-500 fill-amber-400'
                                : index === 1
                                  ? 'text-slate-400 fill-slate-300'
                                  : 'text-amber-700 fill-amber-600'
                            }
                          />
                          {player.name}
                        </span>
                        <span className="font-extrabold text-emerald-600 text-sm tabular-nums">{player.assists}개</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* --- 실전 전광판 탭 --- */}
        {activeTab === 'live_board' && (
          <div className="space-y-4">
            <div
              className="text-white p-6 sm:p-10 rounded-[32px] shadow-[0_24px_60px_rgba(15,23,42,0.3)] border border-white/15 flex flex-col items-center relative overflow-hidden"
              style={{
                background: 'linear-gradient(145deg, #0f172a 0%, #111827 55%, #1e1b4b 100%)'
              }}
            >
              <span className="text-xs font-bold tracking-widest uppercase text-slate-300 bg-white/10 backdrop-blur-md px-3.5 py-1 rounded-full border border-white/15 mb-4">
                LIVE SCOREBOARD
              </span>

              <div className="text-[4.5rem] sm:text-[7rem] font-black leading-none tracking-tight tabular-nums text-amber-300 drop-shadow-[0_0_24px_rgba(252,211,77,0.35)] mb-6">
                {formatTime(timerSeconds)}
              </div>

              <div className="flex flex-wrap justify-center items-center gap-2 mb-8">
                <button
                  onClick={() => setTimerSeconds(prev => Math.max(0, prev - 60))}
                  className="px-4 py-2.5 bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/10 rounded-full text-xs font-bold transition-colors"
                >
                  -1분
                </button>
                <button
                  onClick={() => setTimerSeconds(prev => prev + 60)}
                  className="px-4 py-2.5 bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/10 rounded-full text-xs font-bold transition-colors"
                >
                  +1분
                </button>
                <button
                  onClick={() => setTimerSeconds(900)}
                  className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full text-xs font-bold text-slate-300 transition-colors"
                >
                  15분 리셋
                </button>
                <button
                  onClick={() => setIsTimerRunning(!isTimerRunning)}
                  className={`px-7 py-2.5 rounded-full font-extrabold text-sm transition-all active:scale-95 ${
                    isTimerRunning
                      ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-[0_8px_24px_rgba(244,63,94,0.4)]'
                      : 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-[0_8px_24px_rgba(52,211,153,0.35)]'
                  }`}
                >
                  {isTimerRunning ? '일시정지' : '타이머 시작'}
                </button>
              </div>

              <div className="w-full grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-8 max-w-2xl">
                <div className="bg-white/[0.06] backdrop-blur-xl border border-white/10 rounded-[28px] p-5 sm:p-6 flex flex-col items-center">
                  <span className="text-sm sm:text-base font-bold text-sky-400 mb-2">TEAM 1</span>
                  <div className="text-[4.5rem] sm:text-[7rem] font-black leading-none tabular-nums mb-5">{scoreTeam1}</div>
                  <div className="flex gap-2.5">
                    <button
                      onClick={() => setScoreTeam1(Math.max(0, scoreTeam1 - 1))}
                      className="w-11 h-11 bg-white/10 hover:bg-white/20 rounded-full font-bold text-xl transition-colors"
                    >
                      -
                    </button>
                    <button
                      onClick={() => setScoreTeam1(scoreTeam1 + 1)}
                      className="w-16 h-11 bg-blue-500 hover:bg-blue-400 rounded-full font-black text-2xl shadow-[0_6px_20px_rgba(59,130,246,0.45)] transition-all active:scale-95"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="text-2xl sm:text-3xl font-black text-slate-500">VS</div>

                <div className="bg-white/[0.06] backdrop-blur-xl border border-white/10 rounded-[28px] p-5 sm:p-6 flex flex-col items-center">
                  <span className="text-sm sm:text-base font-bold text-rose-400 mb-2">TEAM 2</span>
                  <div className="text-[4.5rem] sm:text-[7rem] font-black leading-none tabular-nums mb-5">{scoreTeam2}</div>
                  <div className="flex gap-2.5">
                    <button
                      onClick={() => setScoreTeam2(Math.max(0, scoreTeam2 - 1))}
                      className="w-11 h-11 bg-white/10 hover:bg-white/20 rounded-full font-bold text-xl transition-colors"
                    >
                      -
                    </button>
                    <button
                      onClick={() => setScoreTeam2(scoreTeam2 + 1)}
                      className="w-16 h-11 bg-rose-500 hover:bg-rose-400 rounded-full font-black text-2xl shadow-[0_6px_20px_rgba(244,63,94,0.45)] transition-all active:scale-95"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  if (window.confirm('점수를 0:0으로 초기화할까요?')) {
                    setScoreTeam1(0);
                    setScoreTeam2(0);
                  }
                }}
                className="mt-8 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
              >
                스코어 초기화
              </button>
            </div>

            <div className={`${GLASS_CARD} px-5 py-3.5 text-center text-xs sm:text-sm font-medium text-slate-600`}>
              💡 구장에서 스마트폰을 <strong className="text-slate-900">가로로 눕혀두면</strong> 화면 꺼짐 방지와 함께 깔끔한 전광판으로 쓸 수 있어요.
            </div>
          </div>
        )}

        {/* --- 1. 선수 관리 --- */}
        {activeTab === 'players' && (
          <div className="space-y-5">
            {isAdmin && (
              <Card title="회원 등록" subtitle="운영진 전용">
                <div className="flex flex-wrap gap-2.5 mb-3 items-center">
                  <input
                    placeholder="이름"
                    className={`${GLASS_INPUT} w-32`}
                    value={newPlayer.name}
                    onChange={e => handleNewPlayerChange('name', e.target.value)}
                  />
                  <select
                    className={GLASS_INPUT}
                    value={newPlayer.gender}
                    onChange={e => handleNewPlayerChange('gender', e.target.value)}
                  >
                    <option>남성</option>
                    <option>여성</option>
                  </select>
                  <select
                    className={`${GLASS_INPUT} bg-amber-50/80 text-amber-900 font-semibold`}
                    value={newPlayer.group}
                    onChange={e => handleNewPlayerChange('group', e.target.value)}
                  >
                    <option value="일반">일반 회원</option>
                    <option value="스타즈">스타즈 ⭐️</option>
                  </select>
                </div>

                {newPlayer.group === '스타즈' && (
                  <div className="flex flex-wrap items-center gap-2.5 bg-blue-50/80 p-3.5 rounded-2xl border border-blue-200/70 mb-3">
                    <span className="font-bold text-xs text-blue-800 flex items-center gap-1">
                      <Star size={14} className="fill-blue-500 text-blue-500" /> 스타즈 설정
                    </span>
                    <span className="text-xs font-bold bg-white px-2.5 py-1 rounded-full border border-blue-200">
                      {newPlayer.stars_type}
                    </span>
                    <span className="text-xs text-slate-600">만료일: {newPlayer.expire_date || '-'}</span>
                    <button
                      onClick={() => openStarsModal('new', '스타즈')}
                      className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-full ml-auto flex items-center gap-1 font-semibold"
                    >
                      <Settings size={12} /> 변경
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-4">
                  {[
                    { key: 'balance', label: '밸런스' },
                    { key: 'passing', label: '패스' },
                    { key: 'dribble', label: '드리블' },
                    { key: 'shooting', label: '슈팅' },
                    { key: 'touch', label: '터치' },
                    { key: 'stamina', label: '체력' },
                  ].map(s => (
                    <div key={s.key} className={`${GLASS_SUBCARD} p-2 text-center`}>
                      <div className="text-[11px] font-semibold text-slate-500 mb-1">{s.label}</div>
                      <input
                        type="number"
                        min="0"
                        max="10"
                        className="w-full bg-white rounded-xl border border-slate-200/80 py-1 text-center font-bold text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/25"
                        value={newPlayer[s.key]}
                        onChange={e => {
                          const val = Number(e.target.value);
                          if (val >= 0 && val <= 10) handleNewPlayerChange(s.key, e.target.value);
                        }}
                      />
                    </div>
                  ))}
                </div>
                <button
                  onClick={handleAddPlayer}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3 rounded-2xl font-bold text-sm flex justify-center items-center gap-1.5 shadow-sm transition-all active:scale-[0.99]"
                >
                  <Plus size={16} /> 명단에 추가하기
                </button>
              </Card>
            )}

            <Card
              title="선수 목록"
              subtitle="선수 이름을 누르면 상세 능력치와 레벨 추이를 볼 수 있어요"
              action={
                isAdmin && (
                  <button
                    onClick={exportPlayersToExcel}
                    className="text-xs px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full font-bold flex items-center gap-1.5 shadow-sm transition-colors"
                    title="선수 종합현황과 경기별 기록을 Excel(.xlsx)로 다운로드"
                  >
                    <Download size={14} /> 엑셀
                  </button>
                )
              }
            >
              <div className="mb-4 text-xs bg-blue-50/75 text-blue-700 border border-blue-200/60 rounded-2xl px-4 py-2.5 font-medium">
                💡 자동 Lv = 기본 능력치 + 최근 4경기 출전률 + 성별 대비 폼 + 본인 최근 폼 + 활약도(약 25%) · 변동 -1.20 ~ +1.20
              </div>

              {/* 검색 & 필터 컨트롤 */}
              <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 mb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="inline-flex bg-slate-100/90 p-1 rounded-full">
                    {['all', '남성', '여성'].map(f => (
                      <button
                        key={f}
                        onClick={() => setFilterGender(f)}
                        className={`px-3.5 py-1.5 text-xs rounded-full font-bold transition-all ${
                          filterGender === f
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {f === 'all' ? '전체' : f}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setShowGuestsInList(!showGuestsInList)}
                    className={`text-xs px-3 py-1.5 rounded-full font-semibold border transition-colors ${
                      showGuestsInList
                        ? 'bg-emerald-500/10 text-emerald-700 border-emerald-200'
                        : 'bg-white/80 text-slate-500 border-slate-200/80 hover:bg-slate-50'
                    }`}
                  >
                    {showGuestsInList ? '게스트 포함 중' : '게스트 숨김'}
                  </button>

                  {isAdmin && showGuestsInList && (
                    <button
                      onClick={handleClearGuests}
                      className="text-xs px-3 py-1.5 bg-rose-500/10 text-rose-600 rounded-full font-semibold hover:bg-rose-500/20"
                    >
                      게스트 일괄 삭제
                    </button>
                  )}
                </div>

                <div className="relative sm:w-52">
                  <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="선수 이름 검색..."
                    value={playerSearch}
                    onChange={e => setPlayerSearch(e.target.value)}
                    className={`${GLASS_INPUT} w-full pl-9 py-2 rounded-full text-xs`}
                  />
                </div>
              </div>

              <div className="overflow-x-auto -mx-2 px-2">
                <table className="w-full text-sm text-center whitespace-nowrap">
                  <thead>
                    <tr className="text-xs text-slate-500 font-semibold border-b border-slate-200/70">
                      <th className="py-3 px-2 cursor-pointer hover:text-slate-800" onClick={() => handleSort('name')}>
                        이름 <SortIcon colKey="name" />
                      </th>
                      <th className="py-3 px-2">성별</th>
                      <th className="py-3 px-2 text-blue-600 cursor-pointer hover:text-blue-800" onClick={() => handleSort('dynamic_level')}>
                        자동 Lv <SortIcon colKey="dynamic_level" />
                      </th>
                      <th className="py-3 px-2 cursor-pointer hover:text-slate-800" onClick={() => handleSort('manner_score')}>
                        매너 <SortIcon colKey="manner_score" />
                      </th>
                      {isAdmin && <th className="py-3 px-2">관리</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {processedPlayers.map(p => {
                      const isEditing = editingId === p.id;
                      const baseLv = calculateLevel(p);
                      const diff = p.dynamic_level - baseLv;
                      return (
                        <tr
                          key={p.id}
                          className={`hover:bg-blue-50/40 transition-colors cursor-pointer ${p.group === '게스트' ? 'bg-emerald-50/30' : ''}`}
                          onDoubleClick={() => !isEditing && setDetailPlayer(p)}
                        >
                          {isEditing ? (
                            <>
                              <td className="p-2 flex flex-col gap-1 items-center">
                                <input
                                  className="border border-slate-200 rounded-xl w-24 text-center text-xs py-1 bg-white"
                                  value={editForm.name}
                                  onChange={e => handleEditChange('name', e.target.value)}
                                />
                                <select
                                  className="border border-slate-200 rounded-xl text-xs bg-amber-50 px-2 py-0.5"
                                  value={editForm.group || '일반'}
                                  onChange={e => handleEditChange('group', e.target.value)}
                                >
                                  <option value="일반">일반</option>
                                  <option value="스타즈">스타즈</option>
                                  <option value="게스트">게스트</option>
                                </select>
                                {editForm.group === '스타즈' && (
                                  <button
                                    onClick={e => {
                                      e.stopPropagation();
                                      openStarsModal('edit', '스타즈');
                                    }}
                                    className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold"
                                  >
                                    {editForm.stars_type} 설정 ⚙️
                                  </button>
                                )}
                              </td>
                              <td className="p-2">
                                <select
                                  className="border border-slate-200 rounded-xl text-xs px-2 py-1 bg-white"
                                  value={editForm.gender}
                                  onChange={e => handleEditChange('gender', e.target.value)}
                                >
                                  <option>남성</option>
                                  <option>여성</option>
                                </select>
                              </td>
                              <td className="p-2">
                                <div className="flex gap-1 justify-center">
                                  {['balance', 'passing', 'dribble', 'shooting', 'touch', 'stamina'].map(s => (
                                    <input
                                      key={s}
                                      type="number"
                                      min="0"
                                      max="10"
                                      className="border border-slate-200 rounded-lg w-8 py-1 text-center text-xs bg-white"
                                      value={editForm[s]}
                                      onChange={e => handleEditChange(s, Number(e.target.value))}
                                    />
                                  ))}
                                </div>
                              </td>
                              <td className="p-2 text-slate-400">-</td>
                              {isAdmin && (
                                <td className="p-2">
                                  <div className="flex justify-center gap-1.5">
                                    <button onClick={saveEditing} className="p-1.5 rounded-full bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25">
                                      <Save size={15} />
                                    </button>
                                    <button onClick={cancelEditing} className="p-1.5 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200">
                                      <X size={15} />
                                    </button>
                                  </div>
                                </td>
                              )}
                            </>
                          ) : (
                            <>
                              <td className="py-3.5 px-2" onClick={() => setDetailPlayer(p)}>
                                <div className="inline-flex items-center gap-1 hover:underline decoration-blue-400 underline-offset-4">
                                  <PlayerName player={p} records={records} hideBadge={true} />
                                </div>
                              </td>
                              <td className="py-3.5 px-2">
                                <span
                                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                    p.gender === '남성'
                                      ? 'bg-blue-500/10 text-blue-700'
                                      : 'bg-pink-500/10 text-pink-600'
                                  }`}
                                >
                                  {p.gender}
                                </span>
                              </td>
                              <td className="py-3.5 px-2 tabular-nums">
                                <div className="flex flex-col items-center">
                                  <span
                                    className={`font-extrabold ${
                                      diff > 0 ? 'text-rose-500' : diff < 0 ? 'text-blue-600' : 'text-slate-800'
                                    }`}
                                  >
                                    {p.dynamic_level}
                                  </span>
                                  {Math.abs(diff) >= 0.01 && (
                                    <span className={`text-[10px] font-semibold ${diff > 0 ? 'text-rose-500' : 'text-blue-500'}`}>
                                      기본 {baseLv} ({diff > 0 ? '▲' : '▼'}{Math.abs(diff).toFixed(2)})
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-2 tabular-nums">
                                <div className="flex flex-col items-center">
                                  <span
                                    className={`font-bold text-xs ${
                                      (p.manner_score || 100) >= 120
                                        ? 'text-blue-600'
                                        : (p.manner_score || 100) < 90
                                          ? 'text-rose-600'
                                          : 'text-slate-700'
                                    }`}
                                  >
                                    {p.manner_score ?? 100}점
                                  </span>
                                  {(p.yellow_cards || 0) > 0 && (
                                    <span className="text-[10px] bg-rose-500/10 text-rose-600 px-1.5 py-0.5 rounded-full font-semibold mt-0.5">
                                      경고 {p.yellow_cards}
                                    </span>
                                  )}
                                </div>
                              </td>
                              {isAdmin && (
                                <td className="py-3.5 px-2">
                                  <div className="flex justify-center gap-1 items-center">
                                    <button
                                      onClick={e => {
                                        e.stopPropagation();
                                        handleManner(p.id, 5);
                                      }}
                                      className="p-1.5 rounded-full text-blue-600 bg-blue-500/10 hover:bg-blue-500/20 transition-colors"
                                      title="매너 칭찬 (+5점)"
                                    >
                                      <ThumbsUp size={13} />
                                    </button>
                                    <button
                                      onClick={e => {
                                        e.stopPropagation();
                                        handleYellowCard(p.id);
                                      }}
                                      className="p-1.5 rounded-full text-rose-600 bg-rose-500/10 hover:bg-rose-500/20 transition-colors"
                                      title="옐로카드 (매너-10점)"
                                    >
                                      <AlertTriangle size={13} />
                                    </button>
                                    <button
                                      onClick={e => {
                                        e.stopPropagation();
                                        startEditing(p);
                                      }}
                                      className="p-1.5 rounded-full text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition-colors"
                                    >
                                      <Edit2 size={14} />
                                    </button>
                                    <button
                                      onClick={e => {
                                        e.stopPropagation();
                                        handleDeletePlayer(p.id);
                                      }}
                                      className="p-1.5 rounded-full text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                </td>
                              )}
                            </>
                          )}
                        </tr>
                      );
                    })}
                    {processedPlayers.length === 0 && (
                      <tr>
                        <td colSpan={isAdmin ? 5 : 4} className="py-10 text-slate-400 text-sm">
                          조건에 맞는 선수가 없습니다.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}

        {/* --- 2. 회원 장부 관리 (운영진 전용) --- */}
        {isAdmin && activeTab === 'members' && (
          <Card
            title="회원 장부"
            subtitle="전체 회원의 멤버십 상태와 출석을 확인하고 CSV로 내보냅니다"
            action={
              <button
                onClick={exportToCSV}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <Download size={14} /> CSV 내보내기
              </button>
            }
          >
            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full text-sm text-center whitespace-nowrap">
                <thead>
                  <tr className="text-xs text-slate-500 font-semibold border-b border-slate-200/70">
                    <th className="py-3 px-2">이름</th>
                    <th className="py-3 px-2">등급</th>
                    <th className="py-3 px-2">가입유형</th>
                    <th className="py-3 px-2 text-rose-600">만료일</th>
                    <th className="py-3 px-2 text-blue-600">총 출석</th>
                    <th className="py-3 px-2">상태</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {players.filter(p => p.group !== '게스트').map(p => {
                    const isStar = p.group === '스타즈';
                    const dday = isStar ? getDday(p.expire_date) : null;
                    const att = playerStats[p.id]?.attendance || 0;

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-2">
                          <PlayerName player={p} records={records} hideBadge={true} />
                        </td>
                        <td className="py-3 px-2">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              isStar ? 'bg-amber-500/15 text-amber-800' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {p.group || '일반'}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-slate-600 text-xs">{p.stars_type || '-'}</td>
                        <td className="py-3 px-2 font-semibold text-rose-600 text-xs tabular-nums">{p.expire_date || '-'}</td>
                        <td className="py-3 px-2 font-bold text-blue-600 tabular-nums">{att}회</td>
                        <td className="py-3 px-2"><DdayBadge dday={dday} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* --- 3. 참여 관리 (운영진 전용) --- */}
        {isAdmin && activeTab === 'attendance' && (
          <div className="space-y-5">
            <Card title="이번 주 투표 · 경기 관리" subtitle="일정, 장소, 마감 시간 및 카카오톡 공지를 한 번에 관리하세요">
              <div className="space-y-4">
                <div className={`${GLASS_SUBCARD} p-4 sm:p-5 space-y-4`}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1.5">경기 날짜</label>
                      <input
                        type="date"
                        className={`${GLASS_INPUT} w-full font-bold`}
                        value={selectedDate}
                        onChange={e => handleScheduleDateChange(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1.5">경기 시간</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="time"
                          className={`${GLASS_INPUT} flex-1`}
                          value={matchTimeStart}
                          onChange={e => setMatchTimeStart(e.target.value)}
                        />
                        <span className="text-slate-400 font-bold">~</span>
                        <input
                          type="time"
                          className={`${GLASS_INPUT} flex-1`}
                          value={matchTimeEnd}
                          onChange={e => setMatchTimeEnd(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-200/70">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-slate-600 mb-1.5">경기 장소</label>
                      <textarea
                        rows={2}
                        placeholder="풋살장 이름/주소를 입력하세요. 비워두면 '미정'으로 저장됩니다."
                        className={`${GLASS_INPUT} w-full resize-none`}
                        value={matchLocation}
                        onChange={e => setMatchLocation(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1.5">투표 대상</label>
                      <select
                        className={`${GLASS_INPUT} w-full font-semibold`}
                        value={voteGender}
                        onChange={e => setVoteGender(e.target.value)}
                      >
                        <option value="all">전체 선수</option>
                        <option value="남성">남성 선수만</option>
                        <option value="여성">여성 선수만</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-200/70">
                    <div>
                      <label className="block text-xs font-bold text-rose-600 mb-1.5">투표 마감 날짜</label>
                      <input
                        type="date"
                        className={`${GLASS_INPUT} w-full`}
                        value={deadlineDate}
                        onChange={e => setDeadlineDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-rose-600 mb-1.5">투표 마감 시간</label>
                      <input
                        type="time"
                        className={`${GLASS_INPUT} w-full`}
                        value={deadlineTime}
                        onChange={e => setDeadlineTime(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-3 border-t border-slate-200/70">
                    <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        className="w-5 h-5 rounded-lg border-purple-300 text-purple-600 focus:ring-purple-500"
                        checked={hasParty}
                        onChange={e => setHasParty(e.target.checked)}
                      />
                      <span className="text-sm font-bold text-purple-800">🍻 뒷풀이 {hasParty ? '있음' : '없음'}</span>
                    </label>
                    {hasParty && (
                      <input
                        placeholder="뒷풀이 장소를 입력하세요"
                        className={`${GLASS_INPUT} flex-1`}
                        value={partyLocation}
                        onChange={e => setPartyLocation(e.target.value)}
                      />
                    )}
                  </div>
                </div>

                <button
                  onClick={handleSaveSchedule}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3.5 rounded-2xl font-bold text-sm shadow-sm flex justify-center items-center gap-2 transition-all active:scale-[0.99]"
                >
                  <Calendar size={17} /> 경기 일정 · 장소 · 투표 설정 저장하기
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={() => setShowShareModal(true)}
                    className="bg-[#FEE500] hover:bg-[#f5dc00] text-[#191919] px-4 py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.99]"
                  >
                    <MessageCircle size={18} className="fill-current" /> 1. 투표 열기 (카톡 템플릿)
                  </button>
                  <button
                    onClick={shareMatchReminder}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.99]"
                  >
                    <Bell size={18} /> 2. 당일 경기 안내 공유
                  </button>
                </div>
              </div>
            </Card>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {['남성', '여성'].map(gender => {
                const genderBlocked = voteGender !== 'all' && voteGender !== gender;
                return (
                  <Card key={gender} title={`${gender}${genderBlocked ? ' · 투표 제한' : ''}`}>
                    <div className="space-y-2">
                      {sortedPlayersForVote.filter(p => p.gender === gender).map(p => {
                        const isChecked = tempAttendance.includes(p.id);
                        const canClick = isChecked || !genderBlocked;
                        return (
                          <div
                            key={p.id}
                            onClick={() => canClick && handleToggleAttendance(p.id)}
                            className={`px-4 py-3 rounded-2xl border flex justify-between items-center transition-all ${
                              isChecked
                                ? 'bg-blue-500/10 border-blue-400/70 shadow-sm cursor-pointer'
                                : genderBlocked
                                  ? 'bg-slate-100/70 border-slate-200/60 text-slate-400 cursor-not-allowed opacity-60'
                                  : 'bg-white/80 hover:bg-white border-slate-200/70 cursor-pointer'
                            }`}
                          >
                            <PlayerName player={p} records={records} />
                            {genderBlocked && !isChecked ? (
                              <Lock size={15} className="text-slate-400" />
                            ) : (
                              <div
                                className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
                                  isChecked ? 'bg-blue-600 text-white' : 'border-2 border-slate-300'
                                }`}
                              >
                                {isChecked && <Check size={14} />}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* --- 4. 팀/기록 관리 --- */}
        {activeTab === 'teams' && (
          <div className="space-y-5">
            <div className={`${GLASS_CARD} p-4 sm:p-5 flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4`}>
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-bold text-slate-500 shrink-0">경기 날짜</span>
                <input
                  type="date"
                  className={`${GLASS_INPUT} font-bold py-2`}
                  value={selectedDate}
                  onChange={e => setSelectedDate(e.target.value)}
                />
              </div>

              {isAdmin && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-2 bg-slate-100/90 px-3 py-1.5 rounded-full">
                    <span className="text-xs font-bold text-slate-600">팀 수</span>
                    <input
                      type="number"
                      min="2"
                      value={teamCount}
                      onChange={e => setTeamCount(e.target.value)}
                      className="w-11 text-center rounded-full bg-white border border-slate-200 py-0.5 text-xs font-bold"
                    />
                  </div>
                  <button
                    onClick={generateTeams}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-full text-xs font-bold shadow-sm flex items-center gap-1.5 transition-colors"
                  >
                    <RefreshCw size={13} /> 팀 자동 배정
                  </button>
                  <button
                    onClick={handleShowTodayMVP}
                    className="bg-amber-400 hover:bg-amber-500 text-amber-950 px-4 py-2 rounded-full text-xs font-bold shadow-sm flex items-center gap-1.5 transition-colors"
                  >
                    <Trophy size={14} /> 오늘 MVP
                  </button>
                  <button
                    onClick={handleCompleteMatch}
                    className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors"
                  >
                    경기 종료
                  </button>
                </div>
              )}
            </div>

            {isAdmin && (
              <Card title="대기 명단" subtitle="선택된 날짜에 투표 완료된 인원">
                {(() => {
                  const currentDayRecords = records.filter(r => r.date === selectedDate);
                  const attendedPlayers = currentDayRecords
                    .map(r => ({ ...players.find(pl => pl.id === r.player_id), record: r }))
                    .filter(p => p.id);

                  if (attendedPlayers.length === 0) {
                    return <span className="text-slate-400 text-sm">투표한 인원이 없습니다.</span>;
                  }

                  const starsPlayers = attendedPlayers.filter(p => p.group === '스타즈');
                  const regularPlayers = attendedPlayers.filter(p => p.group !== '스타즈' && p.group !== '게스트');
                  const guestPlayers = attendedPlayers.filter(p => p.group === '게스트');
                  const totalCount = attendedPlayers.length;

                  const renderPlayerBadge = (p) => {
                    const isAssigned = p.record.team > 0;
                    return (
                      <div
                        key={p.id}
                        className={`px-3 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 ${
                          isAssigned
                            ? 'bg-slate-100/90 text-slate-500 border-slate-200/70'
                            : 'bg-blue-500/10 text-blue-800 border-blue-200/80'
                        }`}
                      >
                        <PlayerName player={p} records={records} hideBadge={true} />
                        <span className="text-[11px] bg-white/90 px-1.5 py-0.5 rounded-full text-slate-600">
                          Lv.{calculateDynamicLevel(p, records, schedules, players)}
                        </span>
                        {isAssigned && <span className="text-[11px] font-bold text-emerald-600">팀{p.record.team}</span>}
                      </div>
                    );
                  };

                  return (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center gap-2 text-xs bg-slate-100/80 px-3.5 py-2.5 rounded-2xl text-slate-600">
                        <span>스타즈 <strong>{starsPlayers.length}명</strong></span>
                        <span>·</span>
                        <span>일반 <strong>{regularPlayers.length}명</strong></span>
                        {guestPlayers.length > 0 && (
                          <>
                            <span>·</span>
                            <span>게스트 <strong>{guestPlayers.length}명</strong></span>
                          </>
                        )}
                        <span className="ml-auto font-bold text-blue-600">총 {totalCount}명</span>
                      </div>

                      <div className="space-y-3.5">
                        {starsPlayers.length > 0 && (
                          <div>
                            <h4 className="text-xs font-bold text-slate-500 mb-2 flex items-center gap-1">
                              <Star size={12} className="text-blue-500" /> 스타즈
                            </h4>
                            <div className="flex flex-wrap gap-2">{starsPlayers.map(renderPlayerBadge)}</div>
                          </div>
                        )}
                        {regularPlayers.length > 0 && (
                          <div>
                            <h4 className="text-xs font-bold text-slate-500 mb-2 flex items-center gap-1">
                              <Users size={12} /> 일반 회원
                            </h4>
                            <div className="flex flex-wrap gap-2">{regularPlayers.map(renderPlayerBadge)}</div>
                          </div>
                        )}
                        {guestPlayers.length > 0 && (
                          <div>
                            <h4 className="text-xs font-bold text-slate-500 mb-2 flex items-center gap-1">
                              <UserPlus size={12} /> 게스트
                            </h4>
                            <div className="flex flex-wrap gap-2">{guestPlayers.map(renderPlayerBadge)}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </Card>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {(() => {
                const maxTeamInDB = records
                  .filter(r => r.date === selectedDate)
                  .reduce((max, r) => Math.max(max, r.team || 0), 0);
                const displayCount = Math.max(Number(teamCount) || 2, maxTeamInDB, 2);

                return Array.from({ length: displayCount }).map((_, i) => {
                  const teamNo = i + 1;
                  const members = records.filter(r => r.date === selectedDate && r.team === teamNo);
                  const teamPlayers = members.map(r => players.find(p => p.id === r.player_id)).filter(Boolean);

                  const avg = teamPlayers.length
                    ? (teamPlayers.reduce((a, b) => a + calculateDynamicLevel(b, records, schedules, players), 0) / teamPlayers.length).toFixed(2)
                    : 0;
                  const maleCount = teamPlayers.filter(p => p.gender === '남성').length;
                  const femaleCount = teamPlayers.filter(p => p.gender === '여성').length;

                  return (
                    <Card
                      key={teamNo}
                      title={`TEAM ${teamNo}`}
                      subtitle={`총 ${teamPlayers.length}명 (남 ${maleCount} · 여 ${femaleCount})`}
                      action={
                        <span className="text-xs font-bold bg-blue-500/10 text-blue-700 px-3 py-1 rounded-full tabular-nums">
                          평균 Lv.{avg}
                        </span>
                      }
                    >
                      {members.length === 0 ? (
                        <div className="text-center text-slate-400 text-sm py-8">배정된 팀원이 없습니다.</div>
                      ) : (
                        <div className="space-y-3">
                          {members.map(record => {
                            const p = players.find(pl => pl.id === record.player_id);
                            if (!p) return null;
                            return (
                              <div key={record.id} className={`${GLASS_SUBCARD} p-3.5 flex flex-col gap-2.5`}>
                                <div className="flex justify-between items-center gap-2">
                                  <span className="font-bold flex items-center gap-2 text-sm">
                                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${p.gender === '남성' ? 'bg-blue-500' : 'bg-pink-500'}`} />
                                    <PlayerName player={p} records={records} hideBadge={true} />
                                    <span className="text-xs text-slate-400 font-medium tabular-nums">
                                      ({calculateDynamicLevel(p, records, schedules, players)})
                                    </span>
                                  </span>

                                  {isAdmin && (
                                    <button
                                      onClick={() => setMovePlayerTarget({ p, teamNo: record.team })}
                                      className="text-xs bg-white hover:bg-slate-100 border border-slate-200/80 text-slate-600 px-2.5 py-1 rounded-full flex items-center gap-1 font-semibold shrink-0 transition-colors"
                                    >
                                      <ArrowRightLeft size={11} /> 이동
                                    </button>
                                  )}
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                  <div className="flex items-center bg-white border border-slate-200/80 rounded-xl px-3 py-1.5">
                                    <span className="text-xs font-semibold text-slate-500 mr-2 shrink-0">골</span>
                                    {isAdmin ? (
                                      <input
                                        type="number"
                                        min="0"
                                        className="w-full text-center font-bold text-blue-600 outline-none tabular-nums"
                                        value={record.goals}
                                        onChange={e => updateStat(p.id, 'goals', e.target.value)}
                                      />
                                    ) : (
                                      <span className="w-full text-center font-bold text-blue-600 tabular-nums">{record.goals}</span>
                                    )}
                                  </div>
                                  <div className="flex items-center bg-white border border-slate-200/80 rounded-xl px-3 py-1.5">
                                    <span className="text-xs font-semibold text-slate-500 mr-2 shrink-0">어시</span>
                                    {isAdmin ? (
                                      <input
                                        type="number"
                                        min="0"
                                        className="w-full text-center font-bold text-emerald-600 outline-none tabular-nums"
                                        value={record.assists}
                                        onChange={e => updateStat(p.id, 'assists', e.target.value)}
                                      />
                                    ) : (
                                      <span className="w-full text-center font-bold text-emerald-600 tabular-nums">{record.assists}</span>
                                    )}
                                  </div>
                                </div>

                                {isAdmin && (
                                  <div className="bg-amber-50/75 border border-amber-200/70 rounded-xl p-2.5">
                                    <div className="flex items-center justify-between mb-1.5">
                                      <span className="text-[11px] font-bold text-amber-800">⭐ 오늘 활약도</span>
                                      <span className="text-[10px] text-amber-600">3점=중립 · 재클릭 시 취소</span>
                                    </div>
                                    <div className="flex gap-1">
                                      {[1, 2, 3, 4, 5].map(score => {
                                        const selected = Number(record.performance_rating) === score;
                                        return (
                                          <button
                                            key={score}
                                            type="button"
                                            onClick={() => updatePerformanceRating(p.id, selected ? null : score)}
                                            title={score === 1 ? '아쉬움' : score === 2 ? '조금 아쉬움' : score === 3 ? '보통' : score === 4 ? '좋음' : '매우 좋음'}
                                            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                              selected
                                                ? 'bg-amber-400 text-amber-950 shadow-sm'
                                                : 'bg-white text-slate-500 border border-slate-200/70 hover:bg-amber-100/70'
                                            }`}
                                          >
                                            {score}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* 포메이션 전술판 */}
                      <div className="mt-5 pt-4 border-t border-slate-200/70">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-xs font-bold text-slate-600">📋 포메이션 전술판</p>
                          <button
                            onClick={() => setFormations(prev => ({ ...prev, [teamNo]: {} }))}
                            className="text-[11px] font-semibold text-slate-400 hover:text-slate-700"
                          >
                            배치 초기화
                          </button>
                        </div>
                        <div
                          className="w-full h-48 sm:h-56 rounded-2xl relative overflow-hidden border border-white/80 shadow-inner"
                          onDragOver={e => e.preventDefault()}
                          onDrop={e => handleDrop(e, teamNo)}
                          style={{
                            backgroundImage: 'linear-gradient(to right, #15803d 50%, #16a34a 50%)',
                            backgroundSize: '20% 100%'
                          }}
                        >
                          <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-white/50 -translate-x-1/2 pointer-events-none" />
                          <div className="absolute top-1/2 left-1/2 w-16 h-16 sm:w-20 sm:h-20 border-2 border-white/50 rounded-full -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
                          <div className="absolute top-1/2 left-0 w-8 sm:w-10 h-20 sm:h-28 border-2 border-white/50 -translate-y-1/2 border-l-0 pointer-events-none" />
                          <div className="absolute top-1/2 right-0 w-8 sm:w-10 h-20 sm:h-28 border-2 border-white/50 -translate-y-1/2 border-r-0 pointer-events-none" />

                          {members.map(record => {
                            const p = players.find(pl => pl.id === record.player_id);
                            if (!p) return null;
                            const pos = formations[teamNo]?.[p.id];
                            if (!pos) return null;
                            return (
                              <div
                                key={p.id}
                                draggable
                                onDragStart={e => handleDragStart(e, p.id, teamNo)}
                                className="absolute w-9 h-9 bg-slate-900/90 backdrop-blur-md text-white text-[11px] font-bold rounded-full flex items-center justify-center border-2 border-white shadow-lg cursor-grab transform -translate-x-1/2 -translate-y-1/2 z-10 hover:scale-110 transition-transform"
                                style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                                title={p.name}
                              >
                                {p.name.slice(0, 2)}
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap gap-1.5 mt-2.5 min-h-[38px] p-2 bg-slate-50/90 rounded-2xl border border-dashed border-slate-300/80">
                          {members
                            .filter(record => {
                              const p = players.find(pl => pl.id === record.player_id);
                              return p && !formations[teamNo]?.[p.id];
                            })
                            .map(record => {
                              const p = players.find(pl => pl.id === record.player_id);
                              return (
                                <div
                                  key={p.id}
                                  draggable
                                  onDragStart={e => handleDragStart(e, p.id, teamNo)}
                                  className="px-2.5 py-1 bg-white border border-blue-200 rounded-full text-xs font-bold cursor-grab shadow-sm hover:bg-blue-50 text-blue-700"
                                >
                                  {p.name}
                                </div>
                              );
                            })}
                          {members.length > 0 && members.every(r => formations[teamNo]?.[r.player_id]) && (
                            <span className="text-xs text-slate-400 m-auto">모든 선수가 배치되었습니다.</span>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                });
              })()}
            </div>
          </div>
        )}

        {/* --- 5. 랭킹 --- */}
        {activeTab === 'scoreboard' && (
          <div className="space-y-4">
            <div className="flex justify-center">
              <div className="inline-flex bg-white/75 backdrop-blur-xl border border-white/80 p-1 rounded-full shadow-sm">
                {[
                  { id: 'all', label: '전체 보기' },
                  { id: '남성', label: '남성 랭킹' },
                  { id: '여성', label: '여성 랭킹' }
                ].map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => setRankingGenderFilter(opt.id)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                      rankingGenderFilter === opt.id
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
              <div className="flex flex-col gap-5">
                {(rankingGenderFilter === 'all' || rankingGenderFilter === '남성') && (
                  <RankingTable title="⚽ 득점 랭킹 (남성)" data={rankingLists.maleGoals} type="goals" />
                )}
                {(rankingGenderFilter === 'all' || rankingGenderFilter === '여성') && (
                  <RankingTable title="⚽ 득점 랭킹 (여성)" data={rankingLists.femaleGoals} type="goals" />
                )}
              </div>
              <div className="flex flex-col gap-5">
                {(rankingGenderFilter === 'all' || rankingGenderFilter === '남성') && (
                  <RankingTable title="👟 도움 랭킹 (남성)" data={rankingLists.maleAssists} type="assists" />
                )}
                {(rankingGenderFilter === 'all' || rankingGenderFilter === '여성') && (
                  <RankingTable title="👟 도움 랭킹 (여성)" data={rankingLists.femaleAssists} type="assists" />
                )}
              </div>
              <div className="flex flex-col gap-5">
                {(rankingGenderFilter === 'all' || rankingGenderFilter === '남성') && (
                  <RankingTable title="📅 출석 랭킹 (남성)" data={rankingLists.maleAttendance} type="attendance" />
                )}
                {(rankingGenderFilter === 'all' || rankingGenderFilter === '여성') && (
                  <RankingTable title="📅 출석 랭킹 (여성)" data={rankingLists.femaleAttendance} type="attendance" />
                )}
              </div>
            </div>
          </div>
        )}

        {/* --- 6. 통계 탭 --- */}
        {activeTab === 'statistics' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className={`${GLASS_CARD} p-5 flex items-center justify-between`}>
                <div>
                  <p className="text-slate-500 text-xs font-semibold">진행된 총 경기수</p>
                  <p className="text-3xl font-black text-slate-900 mt-1 tabular-nums">{totalMatchCount}<span className="text-base font-bold text-slate-500 ml-0.5">회</span></p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
                  <Calendar size={22} />
                </div>
              </div>
              <div className={`${GLASS_CARD} p-5 flex items-center justify-between`}>
                <div>
                  <p className="text-slate-500 text-xs font-semibold">정식 회원 수</p>
                  <p className="text-3xl font-black text-slate-900 mt-1 tabular-nums">{players.filter(p => p.group !== '게스트').length}<span className="text-base font-bold text-slate-500 ml-0.5">명</span></p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                  <Users size={22} />
                </div>
              </div>
              <div className={`${GLASS_CARD} p-5 flex items-center justify-between`}>
                <div>
                  <p className="text-slate-500 text-xs font-semibold">누적 총 득점</p>
                  <p className="text-3xl font-black text-slate-900 mt-1 tabular-nums">{records.reduce((acc, cur) => acc + cur.goals, 0)}<span className="text-base font-bold text-slate-500 ml-0.5">골</span></p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-600 flex items-center justify-center">
                  <Activity size={22} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <Card title={<><TrendingUp size={18} className="text-blue-600" /> 최근 경기 참석 트렌드</>} subtitle="최근 10경기 기준">
                <div className="h-[220px] md:h-[270px] w-full mt-2">
                  {attendanceTrendData.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-slate-400 text-sm">데이터가 없습니다.</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={attendanceTrendData} margin={{ top: 16, right: 8, left: -24, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} axisLine={false} tickLine={false} />
                        <Tooltip
                          cursor={{ fill: 'rgba(59,130,246,0.06)' }}
                          contentStyle={{
                            borderRadius: '14px',
                            border: '1px solid rgba(255,255,255,0.8)',
                            backgroundColor: 'rgba(255,255,255,0.92)',
                            boxShadow: '0 8px 24px rgba(15,23,42,0.1)'
                          }}
                        />
                        <Bar dataKey="참석 인원" fill="#2563EB" radius={[10, 10, 4, 4]} barSize={26} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </Card>

              <Card title={<><PieChartIcon size={18} className="text-indigo-600" /> 회원 구성 비율</>}>
                <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-4 py-2">
                  <div className="flex flex-col items-center justify-center relative h-[210px] w-full">
                    <p className="text-xs font-bold text-slate-500 mb-1">회원 등급</p>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={groupPieData} innerRadius={36} outerRadius={56} paddingAngle={5} dataKey="value" stroke="none">
                          {groupPieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend verticalAlign="bottom" height={34} iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 600 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="flex flex-col items-center justify-center relative h-[210px] w-full">
                    <p className="text-xs font-bold text-slate-500 mb-1">성비 (정식회원)</p>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={genderPieData} innerRadius={36} outerRadius={56} paddingAngle={5} dataKey="value" stroke="none">
                          <Cell fill="#2563EB" />
                          <Cell fill="#EC4899" />
                        </Pie>
                        <Tooltip />
                        <Legend verticalAlign="bottom" height={34} iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 600 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="flex flex-col items-center justify-center relative h-[210px] w-full">
                    <p className="text-xs font-bold text-slate-500 mb-1">스타즈 유형</p>
                    {starsTypePieData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={starsTypePieData} innerRadius={36} outerRadius={56} paddingAngle={5} dataKey="value" stroke="none">
                            <Cell fill="#8B5CF6" />
                            <Cell fill="#F59E0B" />
                          </Pie>
                          <Tooltip />
                          <Legend verticalAlign="bottom" height={34} iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 600 }} />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex items-center justify-center h-full text-xs text-slate-400">데이터 없음</div>
                    )}
                  </div>
                </div>
              </Card>
            </div>
          </div>
        )}
      </main>

      {/* --- 각종 모달 (One UI 바텀시트 × Liquid Glass) --- */}
      {starsModalConfig.isOpen && (
        <div className={`${GLASS_MODAL_BACKDROP} z-[100]`}>
          <div className={`${GLASS_MODAL_SHEET} w-full max-w-sm`}>
            <div className="w-10 h-1 bg-slate-300/80 rounded-full mx-auto mt-3 sm:hidden" />
            <div className="px-6 py-4 border-b border-slate-200/70 flex justify-between items-center">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Star size={18} className="fill-blue-500 text-blue-500" /> 스타즈 가입유형 설정
              </h2>
              <button onClick={closeStarsModal} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div className="flex gap-1.5 p-1 bg-slate-100 rounded-2xl">
                <label className={`flex-1 text-center py-2.5 rounded-xl cursor-pointer font-bold text-xs transition-all ${starsModalData.option === '연납형' ? 'bg-white shadow-sm text-blue-700' : 'text-slate-500'}`}>
                  <input type="radio" name="starsOption" value="연납형" className="hidden" checked={starsModalData.option === '연납형'} onChange={e => setStarsModalData({ ...starsModalData, option: e.target.value })} />
                  연납형 (12만원)
                </label>
                <label className={`flex-1 text-center py-2.5 rounded-xl cursor-pointer font-bold text-xs transition-all ${starsModalData.option === '반납형' ? 'bg-white shadow-sm text-blue-700' : 'text-slate-500'}`}>
                  <input type="radio" name="starsOption" value="반납형" className="hidden" checked={starsModalData.option === '반납형'} onChange={e => setStarsModalData({ ...starsModalData, option: e.target.value })} />
                  반납형 (6만원)
                </label>
              </div>
              {starsModalData.option === '반납형' && (
                <div className="bg-blue-50/75 p-4 rounded-2xl border border-blue-200/60">
                  <label className="block text-xs font-bold mb-2 text-blue-900">기준 날짜 선택</label>
                  <input
                    type="date"
                    className={`${GLASS_INPUT} w-full`}
                    value={starsModalData.startDate}
                    onChange={e => setStarsModalData({ ...starsModalData, startDate: e.target.value })}
                  />
                </div>
              )}
            </div>
            <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-200/60 flex gap-2.5">
              <button onClick={closeStarsModal} className="flex-1 py-3 bg-white border border-slate-200 rounded-2xl text-slate-700 font-bold text-sm">
                취소
              </button>
              <button onClick={confirmStarsModal} className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold text-sm shadow-sm">
                적용하기
              </button>
            </div>
          </div>
        </div>
      )}

      {showShareModal && (
        <div className={`${GLASS_MODAL_BACKDROP} z-[100]`}>
          <div className={`${GLASS_MODAL_SHEET} w-full max-w-md max-h-[90vh]`}>
            <div className="w-10 h-1 bg-slate-300/80 rounded-full mx-auto mt-3 sm:hidden" />
            <div className="px-6 py-4 border-b border-slate-200/70 flex justify-between items-center shrink-0">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-[#FEE500] text-[#191919] flex items-center justify-center">
                  <MessageCircle size={15} className="fill-current" />
                </span>
                투표 공유 템플릿 선택
              </h2>
              <button onClick={() => setShowShareModal(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              <div className="flex gap-1.5 p-1 bg-slate-100 rounded-2xl">
                {['기본형', '게스트용', '커스텀'].map(type => (
                  <button
                    key={type}
                    onClick={() => setShareTemplate(type)}
                    className={`flex-1 py-2 rounded-xl font-bold text-xs transition-all ${
                      shareTemplate === type ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

              {shareTemplate === '커스텀' && (
                <div className="bg-indigo-50/75 border border-indigo-200/70 p-4 rounded-2xl">
                  <label className="block text-xs font-bold text-indigo-900 mb-2">✏️ 커스텀 공지 제목</label>
                  <input
                    type="text"
                    value={customShareTitle}
                    onChange={e => setCustomShareTitle(e.target.value)}
                    placeholder="예: 총총 FC × OO대학교 친선전 안내‼️"
                    maxLength={60}
                    className={`${GLASS_INPUT} w-full font-semibold`}
                  />
                  <p className="text-[11px] text-indigo-500 mt-1.5">
                    제목만 바뀌며 날짜, 장소, 투표 대상, 참가비, 마감시간은 기본형과 동일하게 적용됩니다.
                  </p>
                </div>
              )}

              <div className={`${GLASS_SUBCARD} p-4`}>
                <span className="text-[11px] font-bold text-slate-400 mb-2 block">미리보기</span>
                <pre className="text-xs sm:text-sm text-slate-800 whitespace-pre-wrap font-sans leading-relaxed">
                  {getShareText(shareTemplate)}
                </pre>
              </div>
            </div>
            <div className="p-4 bg-slate-50/70 border-t border-slate-200/60 shrink-0">
              <button
                onClick={executeKakaoShare}
                className="w-full py-3.5 bg-[#FEE500] hover:bg-[#f5dc00] text-[#191919] rounded-2xl font-bold text-sm shadow-sm flex justify-center items-center gap-2"
              >
                <Send size={16} /> 카카오톡으로 공유하기
              </button>
            </div>
          </div>
        </div>
      )}

      {showGuestModal && (
        <div className={`${GLASS_MODAL_BACKDROP} z-[80]`}>
          <form onSubmit={handleAddGuest} className={`${GLASS_MODAL_SHEET} w-full max-w-sm`}>
            <div className="w-10 h-1 bg-slate-300/80 rounded-full mx-auto mt-3 sm:hidden" />
            <div className="px-6 py-4 border-b border-slate-200/70 flex justify-between items-center">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <UserPlus size={18} className="text-emerald-600" /> 당일 게스트 1초 추가
              </h2>
              <button type="button" onClick={() => setShowGuestModal(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1.5 text-slate-600">이름 <span className="text-rose-500">*</span></label>
                <input
                  required
                  type="text"
                  className={`${GLASS_INPUT} w-full`}
                  placeholder="예: 홍길동"
                  value={guestForm.name}
                  onChange={e => setGuestForm({ ...guestForm, name: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1.5 text-slate-600">성별</label>
                  <select
                    className={`${GLASS_INPUT} w-full`}
                    value={guestForm.gender}
                    onChange={e => setGuestForm({ ...guestForm, gender: e.target.value })}
                  >
                    <option value="남성" disabled={voteGender === '여성'}>남성{voteGender === '여성' ? ' (불가)' : ''}</option>
                    <option value="여성" disabled={voteGender === '남성'}>여성{voteGender === '남성' ? ' (불가)' : ''}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1.5 text-slate-600">기본 실력 (1~10)</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    className={`${GLASS_INPUT} w-full text-center font-bold`}
                    value={guestForm.level}
                    onChange={e => setGuestForm({ ...guestForm, level: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5 text-blue-700">누가 초대했나요?</label>
                <select
                  className={`${GLASS_INPUT} w-full font-semibold bg-blue-50/70 border-blue-200 text-blue-900`}
                  value={guestForm.inviter}
                  onChange={e => setGuestForm({ ...guestForm, inviter: e.target.value })}
                >
                  <option value="">-- 본인 이름 선택 --</option>
                  {players
                    .filter(p => p.group !== '게스트')
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map(p => (
                      <option key={p.id} value={p.name}>{p.name}</option>
                    ))}
                </select>
              </div>
            </div>
            <div className="p-4 border-t border-slate-200/60 bg-slate-50/70">
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-2xl font-bold text-sm shadow-sm"
              >
                {loading ? '추가 중...' : '추가 + 바로 투표 반영'}
              </button>
            </div>
          </form>
        </div>
      )}

      {showVoteModal && (
        <div className={`${GLASS_MODAL_BACKDROP} z-[60]`}>
          <div className={`${GLASS_MODAL_SHEET} w-full max-w-md max-h-[90vh]`}>
            <div className="w-10 h-1 bg-slate-300/80 rounded-full mx-auto mt-3 sm:hidden" />
            <div className="px-6 py-4 border-b border-slate-200/70 flex justify-between items-center shrink-0">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Calendar size={18} className="text-blue-600" /> {selectedDate} 투표
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">본인 이름을 누르면 즉시 저장됩니다</p>
              </div>
              <button
                onClick={() => setShowVoteModal(false)}
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200/80 flex items-center justify-center text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
              <div className="bg-blue-50/75 border border-blue-200/60 px-4 py-3 rounded-2xl text-xs space-y-1 text-slate-700">
                <p>🏟️ <b>장소:</b> <span className="whitespace-pre-line">{matchLocation.trim() || '미정'}</span></p>
                <p className="text-indigo-700 font-bold">👥 투표 대상: {getVoteTargetLabel()}</p>
              </div>

              {hasParty && (
                <div className="bg-purple-50/80 border border-purple-200/60 px-4 py-2.5 rounded-2xl text-center">
                  <p className="text-xs text-purple-800 font-bold">🍻 오늘 뒷풀이가 있어요! 참석 시 🍺 버튼을 눌러주세요.</p>
                </div>
              )}

              {/* 이름 빠른 검색 */}
              <div className="relative">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="내 이름 빠르게 찾기..."
                  value={voteSearch}
                  onChange={e => setVoteSearch(e.target.value)}
                  className={`${GLASS_INPUT} w-full pl-9 py-2.5 rounded-full text-xs`}
                />
              </div>

              <div className="space-y-4">
                {['남성', '여성'].map(gender => {
                  const genderBlocked = voteGender !== 'all' && voteGender !== gender;
                  const filtered = sortedPlayersForVote.filter(
                    p => p.gender === gender && (!voteSearch.trim() || p.name.toLowerCase().includes(voteSearch.trim().toLowerCase()))
                  );
                  if (voteSearch.trim() && filtered.length === 0) return null;

                  return (
                    <div key={gender} className={`space-y-2 ${genderBlocked ? 'opacity-60' : ''}`}>
                      <div className="flex items-center justify-between px-1">
                        <span className="text-xs font-bold text-slate-600">{gender}</span>
                        {genderBlocked && <span className="text-[11px] font-semibold text-slate-400">🔒 투표 제한</span>}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {filtered.map(p => {
                          const isChecked = tempAttendance.includes(p.id);
                          const isPartyChecked = records.find(r => r.player_id === p.id && r.date === selectedDate)?.party_attendance;
                          const canClick = isChecked || !genderBlocked;
                          return (
                            <div key={p.id} className="flex items-stretch h-[46px]">
                              <div
                                onClick={() => canClick && handleToggleAttendance(p.id)}
                                className={`flex-1 min-w-0 px-3 flex justify-between items-center rounded-2xl border transition-all duration-200 ${
                                  isChecked
                                    ? 'bg-blue-500/10 border-blue-400/80 shadow-sm cursor-pointer'
                                    : genderBlocked
                                      ? 'bg-slate-100 border-slate-200/70 text-slate-400 cursor-not-allowed'
                                      : 'bg-white/90 hover:bg-white border-slate-200/80 cursor-pointer'
                                }`}
                              >
                                <div className="truncate pr-1 text-sm">
                                  <PlayerName player={p} records={records} hideBadge={true} />
                                </div>
                                {genderBlocked && !isChecked ? (
                                  <Lock size={13} className="text-slate-400 shrink-0" />
                                ) : (
                                  <div
                                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                      isChecked ? 'bg-blue-600 text-white' : 'border border-slate-300'
                                    }`}
                                  >
                                    {isChecked && <Check size={12} />}
                                  </div>
                                )}
                              </div>
                              {hasParty && (
                                <div className={`overflow-hidden transition-all duration-300 ease-in-out flex items-stretch ${isChecked ? 'w-11 ml-1.5 opacity-100' : 'w-0 ml-0 opacity-0'}`}>
                                  <button
                                    onClick={e => {
                                      e.stopPropagation();
                                      handleToggleParty(p.id);
                                    }}
                                    className={`w-full flex flex-col items-center justify-center rounded-2xl border transition-colors ${
                                      isPartyChecked
                                        ? 'bg-amber-400 border-amber-500 text-amber-950 shadow-inner'
                                        : 'bg-slate-100 border-slate-200 text-slate-500 hover:bg-slate-200/70'
                                    }`}
                                  >
                                    <span className="text-[9px] font-bold leading-none mb-0.5">뒷풀이</span>
                                    <span className="text-xs leading-none">🍺</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {hasParty && (
              <div className="px-5 py-3.5 border-t border-purple-200/60 bg-purple-50/70 shrink-0">
                <p className="text-xs font-bold text-purple-800 mb-2">🍻 뒷풀이만 참석하는 인원 (경기 X)</p>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="이름 입력 (예: 홍길동)"
                    className={`${GLASS_INPUT} flex-1 py-2 text-xs`}
                    value={partyGuestInput}
                    onChange={e => setPartyGuestInput(e.target.value)}
                  />
                  <button
                    onClick={handleAddPartyGuest}
                    className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-2xl font-bold text-xs shadow-sm"
                  >
                    추가
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {partyGuestsText.split(',').filter(Boolean).map((g, idx) => (
                    <span
                      key={idx}
                      className="bg-white border border-purple-200 text-purple-700 px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1"
                    >
                      {g}
                      <button onClick={() => handleRemovePartyGuest(g)} className="text-rose-500 hover:text-rose-700">
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="p-4 border-t border-slate-200/60 bg-slate-50/80 shrink-0 space-y-2">
              <button
                onClick={() => {
                  if (voteGender === '남성' || voteGender === '여성') {
                    setGuestForm(prev => ({ ...prev, gender: voteGender }));
                  }
                  setShowGuestModal(true);
                }}
                className="w-full bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-700 border border-emerald-300/70 py-2.5 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <UserPlus size={16} /> 내 지인(게스트) 투표 명단에 추가하기
              </button>
              <button
                onClick={() => {
                  alert('투표가 안전하게 저장되었습니다.\n창을 닫고 최신 상태로 새로고침합니다.');
                  setShowVoteModal(false);
                  fetchData();
                }}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3.5 rounded-2xl font-bold text-sm shadow-sm transition-colors"
              >
                투표 완료 (창 닫기)
              </button>
            </div>
          </div>
        </div>
      )}

      {showLoginModal && (
        <div className={`${GLASS_MODAL_BACKDROP} z-[90]`}>
          <form onSubmit={handleLogin} className={`${GLASS_MODAL_SHEET} w-full max-w-sm p-6 gap-4`}>
            <div className="w-10 h-1 bg-slate-300/80 rounded-full mx-auto sm:hidden" />
            <div className="text-center">
              <h2 className="text-lg font-extrabold text-slate-900">운영진 로그인</h2>
              <p className="text-xs text-slate-500 mt-1">운영진 계정으로 로그인하세요</p>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">이메일</label>
              <input
                type="email"
                required
                className={`${GLASS_INPUT} w-full`}
                value={loginEmail}
                onChange={e => setLoginEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">비밀번호</label>
              <input
                type="password"
                required
                className={`${GLASS_INPUT} w-full`}
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
              />
            </div>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="flex-1 bg-slate-100 hover:bg-slate-200/80 text-slate-700 py-3 rounded-2xl font-bold text-sm"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-2xl font-bold text-sm shadow-sm"
              >
                로그인
              </button>
            </div>
          </form>
        </div>
      )}

      {detailPlayer && (
        <PlayerDetailModal
          player={detailPlayer}
          players={players}
          records={records}
          schedules={schedules}
          totalMatches={totalMatchCount}
          onClose={() => setDetailPlayer(null)}
        />
      )}

      {movePlayerTarget && (() => {
        const maxTeamInDB = records
          .filter(r => r.date === selectedDate)
          .reduce((max, r) => Math.max(max, r.team || 0), 0);
        const actualTeamCount = Math.max(Number(teamCount) || 2, maxTeamInDB, 2);
        return (
          <MoveTeamModal
            player={movePlayerTarget.p}
            currentTeam={movePlayerTarget.teamNo}
            teamCount={actualTeamCount}
            onMove={handleMoveTeam}
            onClose={() => setMovePlayerTarget(null)}
          />
        );
      })()}

      {showPartyListModal && upcomingMatch && (
        <div className={`${GLASS_MODAL_BACKDROP} z-[100]`}>
          <div className={`${GLASS_MODAL_SHEET} w-full max-w-sm max-h-[80vh]`}>
            <div className="w-10 h-1 bg-slate-300/80 rounded-full mx-auto mt-3 sm:hidden" />
            <div className="px-6 py-4 border-b border-slate-200/70 flex justify-between items-center shrink-0">
              <h2 className="text-base font-bold text-slate-900">🍻 뒷풀이 전체 명단</h2>
              <button onClick={() => setShowPartyListModal(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1 space-y-5">
              {(() => {
                const matchPartyRecords = records.filter(r => r.date === upcomingMatch.date && r.party_attendance);
                const matchPartyPlayers = matchPartyRecords.map(r => players.find(p => p.id === r.player_id)).filter(Boolean);
                const partyOnlyGuests = upcomingMatch.party_guests ? upcomingMatch.party_guests.split(',').filter(Boolean) : [];
                return (
                  <>
                    <div>
                      <h3 className="text-xs font-bold text-slate-500 mb-2.5">⚽ 경기 뛰고 참석 ({matchPartyPlayers.length}명)</h3>
                      <div className="flex flex-wrap gap-1.5">
                        {matchPartyPlayers.map(p => (
                          <span key={p.id} className="bg-blue-500/10 text-blue-700 px-3 py-1 rounded-full text-xs font-bold">
                            {p.name}
                          </span>
                        ))}
                        {matchPartyPlayers.length === 0 && <span className="text-xs text-slate-400">없음</span>}
                      </div>
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-slate-500 mb-2.5">🍺 경기 안 뛰고 참석 ({partyOnlyGuests.length}명)</h3>
                      <div className="flex flex-wrap gap-1.5">
                        {partyOnlyGuests.map((name, idx) => (
                          <span key={idx} className="bg-purple-500/10 text-purple-700 px-3 py-1 rounded-full text-xs font-bold">
                            {name}
                          </span>
                        ))}
                        {partyOnlyGuests.length === 0 && <span className="text-xs text-slate-400">없음</span>}
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
            <div className="p-4 bg-slate-50/70 border-t border-slate-200/60 shrink-0">
              <button
                onClick={() => setShowPartyListModal(false)}
                className="w-full bg-slate-200/80 hover:bg-slate-200 text-slate-800 py-3 rounded-2xl font-bold text-sm"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {showMvpModal && (
        <div className={`${GLASS_MODAL_BACKDROP} z-[100]`}>
          <div className={`${GLASS_MODAL_SHEET} w-full max-w-sm`}>
            <div className="w-10 h-1 bg-slate-300/80 rounded-full mx-auto mt-3 sm:hidden" />
            <div className="px-6 py-4 bg-gradient-to-r from-amber-300/80 to-yellow-300/80 border-b border-amber-200 flex justify-between items-center shrink-0">
              <h2 className="text-base font-black text-amber-950 flex items-center gap-2">
                <Trophy size={20} className="fill-current" /> {selectedDate} 오늘의 MVP
              </h2>
              <button onClick={() => setShowMvpModal(false)} className="w-8 h-8 rounded-full bg-white/60 flex items-center justify-center text-amber-950">
                <X size={18} />
              </button>
            </div>
            <div className="p-7 text-center space-y-4 bg-gradient-to-b from-amber-50/70 to-white">
              {todayMvps.scorer && (
                <div className="bg-white/90 p-5 rounded-3xl shadow-sm border border-amber-200/70">
                  <p className="text-xs font-bold text-slate-500 mb-1">🔥 오늘의 득점왕</p>
                  <p className="text-3xl font-black text-blue-600 mb-1">{todayMvps.scorer.name}</p>
                  <p className="text-base font-bold text-slate-700">{todayMvps.scorer.goals} GOALS ⚽️</p>
                </div>
              )}
              {todayMvps.assister && (
                <div className="bg-white/90 p-5 rounded-3xl shadow-sm border border-amber-200/70">
                  <p className="text-xs font-bold text-slate-500 mb-1">👟 오늘의 도움왕</p>
                  <p className="text-3xl font-black text-emerald-600 mb-1">{todayMvps.assister.name}</p>
                  <p className="text-base font-bold text-slate-700">{todayMvps.assister.assists} ASSISTS 🤝</p>
                </div>
              )}
              <p className="text-xs text-slate-400 pt-2 font-medium">이 화면을 캡처해서 단톡방에 공유해보세요! 📸</p>
            </div>
            <div className="p-4 bg-slate-50/70 border-t border-slate-200/60 shrink-0">
              <button
                onClick={() => setShowMvpModal(false)}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3.5 rounded-2xl font-bold text-sm"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
