'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Users, Calendar, Activity, Trophy, Plus,
  Trash2, UserCheck, RefreshCw, Edit2, Save, X, ArrowRightLeft,
  ChevronUp, ChevronDown, Instagram, Youtube, MessageCircle,
  LogIn, LogOut, Star, Clock, Bell, Download, UserPlus,
  PieChart as PieChartIcon, TrendingUp, Settings, Send, Crown, Home,
  ThumbsUp, AlertTriangle, Search, MapPin, ChevronRight, Check, Lock,
  Sun, Moon, Camera, Sparkles, Flame, CreditCard, Zap,
  Copy, ExternalLink, Megaphone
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

// 업데이트 공지 버전 및 내역
const APP_UPDATE_VERSION = '2026.12.2';
const APP_UPDATE_NOTES = [
  {
    badge: 'NEW',
    title: '전광판 팀별 로스터 연동 & 라운드 기록기',
    desc: '배정된 팀(팀1~팀4)을 선택하면 소속 선수 명단이 바로 표시되어 +골/+어시로 즉시 기록하고, 1R·2R 라운드별 스코어를 저장할 수 있어요.'
  },
  {
    badge: 'NEW',
    title: '실시간 카운트다운 · 계좌 복사 · 구장 길찾기',
    desc: '홈 화면에서 투표 마감/경기 시작 카운트다운을 확인하고, 참가비 계좌 복사와 카카오맵·네이버지도 길찾기를 원클릭으로 이용할 수 있어요.'
  },
  {
    badge: 'NEW',
    title: '지난 경기 아카이브 & 홈 긴급 공지 배너',
    desc: '팀/기록 탭에서 최근 경기 날짜 칩을 눌러 지난 팀 구성과 기록을 빠르게 조회하고, 홈 상단에서 우천·구장 변경 공지를 바로 확인할 수 있어요.'
  },
  {
    badge: 'UPGRADE',
    title: '리퀴드 글라스 UI · 다크모드 · 30종 업적 & 1:1 비교',
    desc: 'FC 홀로그램 선수 카드 PNG 저장, 30종 티어 업적, 1:1 선수 비교 레이더 기능이 모두 적용되었어요.'
  }
];

// 경기 장소 파싱/조합 (1줄: 지도 검색용 구장명, 2줄~: 상세 주소/구장 안내)
const parseMatchLocation = (raw) => {
  const text = String(raw || '').trim();
  if (!text || text === '미정') return { mapQuery: '', detail: '' };
  const lines = text.split('\n');
  return {
    mapQuery: (lines[0] || '').trim(),
    detail: lines.slice(1).join('\n').trim()
  };
};

const formatMatchLocation = (mapQuery, detail) => {
  const q = String(mapQuery || '').trim();
  const d = String(detail || '').trim();
  if (!q && !d) return '미정';
  if (!d) return q;
  if (!q) return d;
  return `${q}\n${d}`;
};

// 투표 대상 + 게스트 초청 데이 파싱/조합 (기존 vote_gender 컬럼 호환)
const parseVoteSetting = (raw) => {
  const text = String(raw || 'all');
  const isGuestDay = text.endsWith(':guest');
  const gender = isGuestDay ? (text.replace(/:guest$/, '') || 'all') : text;
  return { gender, isGuestDay };
};

const formatVoteSetting = (gender, isGuestDay) =>
  isGuestDay ? `${gender || 'all'}:guest` : (gender || 'all');


// 팀별 조끼(유니폼) 색상 팔레트
const BIB_COLORS = [
  { id: 'blue', label: '파랑', hex: '#2563EB', dot: '#3B82F6', chip: 'bg-blue-500/15 text-blue-500 border-blue-500/30' },
  { id: 'red', label: '빨강', hex: '#E11D48', dot: '#F43F5E', chip: 'bg-rose-500/15 text-rose-500 border-rose-500/30' },
  { id: 'neon', label: '형광', hex: '#65A30D', dot: '#84CC16', chip: 'bg-lime-500/15 text-lime-600 border-lime-500/30' },
  { id: 'yellow', label: '노랑', hex: '#CA8A04', dot: '#EAB308', chip: 'bg-amber-500/15 text-amber-500 border-amber-500/30' },
  { id: 'orange', label: '주황', hex: '#EA580C', dot: '#F97316', chip: 'bg-orange-500/15 text-orange-500 border-orange-500/30' },
  { id: 'black', label: '검정', hex: '#1E293B', dot: '#334155', chip: 'bg-slate-500/20 text-slate-400 border-slate-500/30' },
  { id: 'white', label: '흰색', hex: '#64748B', dot: '#E2E8F0', chip: 'bg-slate-200/70 text-slate-600 border-slate-300' },
];

const getDefaultBibId = (teamNo) => BIB_COLORS[(Math.max(1, Number(teamNo)) - 1) % BIB_COLORS.length].id;
const getBibObj = (bibId, teamNo = 1) =>
  BIB_COLORS.find(b => b.id === bibId) || BIB_COLORS[(Math.max(1, Number(teamNo)) - 1) % BIB_COLORS.length];

// 풀리그 대진표 생성 (3팀/4팀 풋살 최적 순서 + N팀 서클 방식)
const generateRoundRobinSchedule = (teams) => {
  const list = [...teams];
  if (list.length < 2) return [];
  if (list.length === 2) return [[list[0], list[1]]];
  if (list.length === 3) return [[list[0], list[1]], [list[1], list[2]], [list[2], list[0]]];
  if (list.length === 4) {
    return [
      [list[0], list[1]],
      [list[2], list[3]],
      [list[0], list[2]],
      [list[1], list[3]],
      [list[0], list[3]],
      [list[1], list[2]],
    ];
  }
  const arr = list.length % 2 === 0 ? [...list] : [...list, null];
  const n = arr.length;
  const pairs = [];
  for (let round = 0; round < n - 1; round++) {
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i];
      const b = arr[n - 1 - i];
      if (a !== null && b !== null) pairs.push([a, b]);
    }
    arr.splice(1, 0, arr.pop());
  }
  return pairs;
};

// Apple Liquid Glass × Samsung One UI 라이트/다크 테마 토큰
const getTheme = (dark) => ({
  card: dark
    ? 'bg-slate-900/70 backdrop-blur-2xl border border-white/10 shadow-[0_12px_36px_rgba(0,0,0,0.45)] ring-1 ring-white/5 rounded-[28px]'
    : 'bg-white/75 backdrop-blur-2xl border border-white/80 shadow-[0_8px_32px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/5 rounded-[28px]',
  subcard: dark
    ? 'bg-slate-800/65 backdrop-blur-md border border-white/10 rounded-2xl'
    : 'bg-slate-50/75 backdrop-blur-md border border-slate-200/70 rounded-2xl',
  input: dark
    ? 'bg-slate-800/90 border border-white/10 rounded-2xl px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 transition-all'
    : 'bg-white/90 border border-slate-200/80 rounded-2xl px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 transition-all',
  modalBackdrop:
    'fixed inset-0 bg-slate-950/50 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4',
  modalSheet: dark
    ? 'bg-slate-900/90 backdrop-blur-2xl border border-white/15 shadow-[0_24px_64px_rgba(0,0,0,0.6)] rounded-t-[32px] sm:rounded-[30px] overflow-hidden flex flex-col text-slate-100'
    : 'bg-white/90 backdrop-blur-2xl border border-white/90 shadow-[0_24px_64px_rgba(15,23,42,0.22)] rounded-t-[32px] sm:rounded-[30px] overflow-hidden flex flex-col text-slate-800',
  textTitle: dark ? 'text-slate-50' : 'text-slate-900',
  textSub: dark ? 'text-slate-400' : 'text-slate-500',
  divider: dark ? 'border-white/10' : 'border-slate-200/70',
  rowHover: dark ? 'hover:bg-white/5' : 'hover:bg-blue-50/40',
  closeBtn: dark
    ? 'w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200 transition-colors'
    : 'w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200/80 flex items-center justify-center text-slate-600 transition-colors',
});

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

// --- 과거 레벨 변화 추이 ---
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

// --- 환상의 콤비 & 라이벌 분석 ---
const getPlayerChemistryAndRival = (player, allPlayers, allRecords, schedules) => {
  if (!player) return { bestPartner: null, rival: null };

  const playerTeamMatches = allRecords.filter(r => r.player_id === player.id && Number(r.team) > 0);
  const partnerMap = {};

  playerTeamMatches.forEach(myRec => {
    const teammates = allRecords.filter(
      r => r.date === myRec.date && Number(r.team) === Number(myRec.team) && r.player_id !== player.id
    );
    teammates.forEach(tm => {
      if (!partnerMap[tm.player_id]) {
        partnerMap[tm.player_id] = { id: tm.player_id, sharedGames: 0, combinedPoints: 0 };
      }
      partnerMap[tm.player_id].sharedGames += 1;
      partnerMap[tm.player_id].combinedPoints +=
        Number(myRec.goals || 0) + Number(myRec.assists || 0) +
        Number(tm.goals || 0) + Number(tm.assists || 0);
    });
  });

  const partnerCandidates = Object.values(partnerMap)
    .map(item => {
      const p = allPlayers.find(pl => pl.id === item.id);
      if (!p || p.group === '게스트') return null;
      return {
        player: p,
        sharedGames: item.sharedGames,
        combinedPoints: item.combinedPoints,
        avgPoints: Number((item.combinedPoints / item.sharedGames).toFixed(2))
      };
    })
    .filter(Boolean)
    .sort((a, b) =>
      b.sharedGames >= 2 && a.sharedGames < 2 ? 1
      : a.sharedGames >= 2 && b.sharedGames < 2 ? -1
      : b.avgPoints !== a.avgPoints ? b.avgPoints - a.avgPoints
      : b.sharedGames - a.sharedGames
    );

  const myLevel = calculateDynamicLevel(player, allRecords, schedules, allPlayers);
  const sameGenderPool = allPlayers.filter(
    p => p.id !== player.id && p.group !== '게스트' && p.gender === player.gender
  );
  const rivalPool = sameGenderPool.length > 0
    ? sameGenderPool
    : allPlayers.filter(p => p.id !== player.id && p.group !== '게스트');

  let rival = null;
  let minDiff = Infinity;
  rivalPool.forEach(cand => {
    const candLv = calculateDynamicLevel(cand, allRecords, schedules, allPlayers);
    const diff = Math.abs(candLv - myLevel);
    if (diff < minDiff) {
      minDiff = diff;
      rival = { player: cand, level: candLv, diff: Number(diff.toFixed(2)) };
    }
  });

  return {
    bestPartner: partnerCandidates[0] || null,
    rival
  };
};

const getClubTopCombos = (allPlayers, allRecords) => {
  const pairMap = {};
  const byMatchTeam = {};

  allRecords.forEach(r => {
    if (!Number(r.team)) return;
    const key = `${r.date}__${r.team}`;
    if (!byMatchTeam[key]) byMatchTeam[key] = [];
    byMatchTeam[key].push(r);
  });

  Object.values(byMatchTeam).forEach(group => {
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i];
        const b = group[j];
        const [id1, id2] = String(a.player_id) < String(b.player_id)
          ? [a.player_id, b.player_id]
          : [b.player_id, a.player_id];
        const pairKey = `${id1}__${id2}`;
        if (!pairMap[pairKey]) {
          pairMap[pairKey] = { id1, id2, sharedGames: 0, combinedPoints: 0 };
        }
        pairMap[pairKey].sharedGames += 1;
        pairMap[pairKey].combinedPoints +=
          Number(a.goals || 0) + Number(a.assists || 0) +
          Number(b.goals || 0) + Number(b.assists || 0);
      }
    }
  });

  return Object.values(pairMap)
    .filter(item => item.sharedGames >= 2)
    .map(item => {
      const p1 = allPlayers.find(p => p.id === item.id1);
      const p2 = allPlayers.find(p => p.id === item.id2);
      if (!p1 || !p2 || p1.group === '게스트' || p2.group === '게스트') return null;
      return {
        p1,
        p2,
        sharedGames: item.sharedGames,
        combinedPoints: item.combinedPoints,
        avgPoints: Number((item.combinedPoints / item.sharedGames).toFixed(2))
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.avgPoints - a.avgPoints || b.sharedGames - a.sharedGames)
    .slice(0, 5);
};

// --- Native Canvas 2D 이미지 저장 유틸 (외부 라이브러리 불필요 · 2x 고해상도 PNG) ---
const drawRoundedRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

const triggerCanvasDownload = (canvas, filename) => {
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const downloadPlayerCardImage = ({ player, dynamicLevel, totalGoals, totalAssists, attendanceCount, topBadge }) => {
  const scale = 2;
  const W = 420;
  const H = 600;
  const canvas = document.createElement('canvas');
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  const isStar = player.group === '스타즈';
  const grad = ctx.createLinearGradient(0, 0, W, H);
  if (isStar) {
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.5, '#1e3a8a');
    grad.addColorStop(1, '#312e81');
  } else {
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.5, '#1e293b');
    grad.addColorStop(1, '#0f766e');
  }

  drawRoundedRect(ctx, 12, 12, W - 24, H - 24, 34);
  ctx.fillStyle = grad;
  ctx.fill();

  // 홀로그램 빛 반사
  const glow = ctx.createRadialGradient(W * 0.25, H * 0.2, 10, W * 0.25, H * 0.2, 240);
  glow.addColorStop(0, 'rgba(96, 165, 250, 0.38)');
  glow.addColorStop(1, 'rgba(96, 165, 250, 0)');
  ctx.fillStyle = glow;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 헤더
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('CHONGCHONG FC · PLAYER CARD', 40, 56);

  // 등급 뱃지
  drawRoundedRect(ctx, W - 126, 36, 86, 28, 14);
  ctx.fillStyle = isStar ? 'rgba(250,204,21,0.22)' : 'rgba(255,255,255,0.14)';
  ctx.fill();
  ctx.fillStyle = isStar ? '#fde047' : '#e2e8f0';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isStar ? '★ STARS' : (player.group || 'MEMBER'), W - 83, 55);

  // 오버롤
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 72px sans-serif';
  ctx.fillText(String(dynamicLevel), 38, 145);

  ctx.fillStyle = '#93c5fd';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('AUTO OVR', 42, 168);

  if (topBadge) {
    ctx.font = '46px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(topBadge.icon, W - 44, 142);
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText(topBadge.name, W - 44, 166);
  }

  // 선수 이름
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px sans-serif';
  ctx.fillText(player.name, W / 2, 232);

  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '600 13px sans-serif';
  ctx.fillText(`${player.gender} · 출석 ${attendanceCount}회 · ${totalGoals}골 ${totalAssists}도움`, W / 2, 260);

  // 구분선
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(44, 286);
  ctx.lineTo(W - 44, 286);
  ctx.stroke();

  // 6대 스탯
  const stats = [
    ['BAL', '밸런스', player.balance],
    ['PAS', '패스', player.passing],
    ['DRI', '드리블', player.dribble],
    ['SHO', '슈팅', player.shooting],
    ['TCH', '터치', player.touch],
    ['STA', '체력', player.stamina],
  ];

  stats.forEach((st, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = 42 + col * 176;
    const by = 310 + row * 72;

    drawRoundedRect(ctx, bx, by, 160, 56, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(st[0], bx + 16, by + 25);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '500 11px sans-serif';
    ctx.fillText(st[1], bx + 16, by + 43);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px sans-serif';
    ctx.fillText(String(st[2]), bx + 144, by + 37);
  });

  // 하단 푸터
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '600 11px sans-serif';
  ctx.fillText(`매너 ${player.manner_score ?? 100}점 · chong2.vercel.app`, W / 2, H - 36);

  triggerCanvasDownload(canvas, `총총FC_${player.name}_선수카드.png`);
};

const downloadMvpCardImage = ({ date, scorer, assister }) => {
  const scale = 2;
  const W = 440;
  const H = 520;
  const canvas = document.createElement('canvas');
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.55, '#1e1b4b');
  grad.addColorStop(1, '#451a03');

  drawRoundedRect(ctx, 12, 12, W - 24, H - 24, 34);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`CHONGCHONG FC · ${date}`, W / 2, 64);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px sans-serif';
  ctx.fillText('🏆 MATCH MVP', W / 2, 108);

  let y = 148;
  if (scorer) {
    drawRoundedRect(ctx, 36, y, W - 72, 130, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('🔥 오늘의 득점왕', W / 2, y + 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px sans-serif';
    ctx.fillText(scorer.name, W / 2, y + 78);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(`${scorer.goals} GOALS ⚽`, W / 2, y + 110);
    y += 150;
  }

  if (assister) {
    drawRoundedRect(ctx, 36, y, W - 72, 130, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#6ee7b7';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('👟 오늘의 도움왕', W / 2, y + 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px sans-serif';
    ctx.fillText(assister.name, W / 2, y + 78);
    ctx.fillStyle = '#6ee7b7';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(`${assister.assists} ASSISTS 🤝`, W / 2, y + 110);
  }

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '600 12px sans-serif';
  ctx.fillText('총총 FC 공식 경기 기록 · chong2.vercel.app', W / 2, H - 36);

  triggerCanvasDownload(canvas, `총총FC_${date}_MVP.png`);
};

const downloadLineupCardImage = ({ date, location, teamsData }) => {
  const scale = 2;
  const cols = Math.min(2, Math.max(1, teamsData.length));
  const rows = Math.ceil(teamsData.length / cols);
  const maxMembers = Math.max(4, ...teamsData.map(t => t.members.length));
  const cardH = 88 + maxMembers * 32;
  const W = cols === 2 ? 780 : 420;
  const H = 130 + rows * (cardH + 20) + 40;

  const canvas = document.createElement('canvas');
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#60a5fa';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`CHONGCHONG FC · MATCH LINEUP`, 32, 46);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 28px sans-serif';
  ctx.fillText(`${date} 팀 배정표`, 32, 82);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 13px sans-serif';
  ctx.fillText(`🏟️ ${location || '구장 미정'}`, 32, 108);

  const cardW = cols === 2 ? 348 : 356;
  const accentColors = ['#3b82f6', '#f43f5e', '#10b981', '#f59e0b'];

  teamsData.forEach((team, idx) => {
    const c = idx % cols;
    const r = Math.floor(idx / cols);
    const x = 32 + c * (cardW + 20);
    const y = 132 + r * (cardH + 20);
    const accent = team.bibHex || accentColors[idx % accentColors.length];

    drawRoundedRect(ctx, x, y, cardW, cardH, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = '900 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`TEAM ${team.teamNo}`, x + 22, y + 36);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 12px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${team.members.length}명 · 평균 Lv.${team.avg}`, x + cardW - 22, y + 35);

    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.moveTo(x + 20, y + 52);
    ctx.lineTo(x + cardW - 20, y + 52);
    ctx.stroke();

    team.members.forEach((m, mi) => {
      const my = y + 80 + mi * 32;
      ctx.beginPath();
      ctx.arc(x + 28, my - 4, 4, 0, Math.PI * 2);
      ctx.fillStyle = m.gender === '남성' ? '#60a5fa' : '#f472b6';
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${m.name}${m.group === '스타즈' ? ' ★' : m.group === '게스트' ? ' (G)' : ''}`, x + 42, my);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 13px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`Lv.${m.level}`, x + cardW - 22, my);
    });
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.font = '600 12px sans-serif';
  ctx.fillText('chong2.vercel.app', W / 2, H - 18);

  triggerCanvasDownload(canvas, `총총FC_${date}_팀라인업.png`);
};

// 인스타 스토리용 경기 리캡 카드 PNG 저장 (9:16 1080x1920)
const downloadInstaRecapImage = ({
  date,
  location,
  attendeeCount,
  rounds = [],
  standings = [],
  scorer,
  assister,
  instaHandle = '@yonsei_gsa.fc',
  format = 'story',
  highlightNote = '',
  teamBibColors = {}
}) => {
  const isFeed = format === 'feed';
  const W = 540;
  const H = isFeed ? 540 : 960;
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  // 배경 그라데이션 (연세 로얄 블루 × 딥 네이비 리퀴드 글라스)
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#001E42');
  bg.addColorStop(0.5, '#003876');
  bg.addColorStop(1, '#0F172A');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 은은한 앰비언트 글로우
  const g1 = ctx.createRadialGradient(90, 120, 10, 90, 120, 260);
  g1.addColorStop(0, 'rgba(59, 130, 246, 0.35)');
  g1.addColorStop(1, 'rgba(59, 130, 246, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  const g2 = ctx.createRadialGradient(460, 760, 10, 460, 760, 260);
  g2.addColorStop(0, 'rgba(139, 92, 246, 0.32)');
  g2.addColorStop(1, 'rgba(139, 92, 246, 0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);

  // 미세한 풋살장 하프라인 장식
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 110, 0, Math.PI * 2);
  ctx.stroke();

  // 상단 헤더
  ctx.fillStyle = '#60A5FA';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('YONSEI GSA · CHONGCHONG FC', W / 2, isFeed ? 44 : 66);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = isFeed ? '900 30px sans-serif' : '900 38px sans-serif';
  ctx.fillText(date || 'MATCH RECAP', W / 2, isFeed ? 82 : 114);

  const locLine = (location || '구장 미정').split('\n')[0];
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 13px sans-serif';
  ctx.fillText(`🏟️ ${locLine}  ·  👥 ${attendeeCount}명 참여`, W / 2, isFeed ? 108 : 148);

  let curY = isFeed ? 128 : 184;

  // 오늘의 MVP 카드
  drawRoundedRect(ctx, 36, curY, W - 72, 168, 28);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#FBBF24';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🏆 TODAY\'S MVP', W / 2, curY + 34);

  // 좌: 득점왕 / 우: 도움왕
  const leftX = 36 + (W - 72) * 0.26;
  const rightX = 36 + (W - 72) * 0.74;

  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('🔥 득점왕', leftX, curY + 68);
  ctx.fillStyle = '#60A5FA';
  ctx.font = '900 26px sans-serif';
  ctx.fillText(scorer ? scorer.name : '-', leftX, curY + 106);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(scorer ? `${scorer.goals} GOALS ⚽` : '기록 없음', leftX, curY + 136);

  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.moveTo(W / 2, curY + 56);
  ctx.lineTo(W / 2, curY + 144);
  ctx.stroke();

  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('👟 도움왕', rightX, curY + 68);
  ctx.fillStyle = '#34D399';
  ctx.font = '900 26px sans-serif';
  ctx.fillText(assister ? assister.name : '-', rightX, curY + 106);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(assister ? `${assister.assists} ASSISTS 🤝` : '기록 없음', rightX, curY + 136);

  curY += 192;

  // 라운드 승점 순위표 (있을 경우)
  if (standings.length > 0) {
    const boxH = 66 + Math.min(4, standings.length) * 40;
    drawRoundedRect(ctx, 36, curY, W - 72, boxH, 26);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.stroke();

    ctx.fillStyle = '#A5B4FC';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('📊 TEAM STANDINGS', 58, curY + 34);

    standings.slice(0, 4).forEach((row, idx) => {
      const ry = curY + 68 + idx * 40;
      const bib = getBibObj(teamBibColors[row.teamNo], row.teamNo);
      ctx.fillStyle = idx === 0 ? '#FBBF24' : '#94A3B8';
      ctx.font = '900 15px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${idx + 1}`, 58, ry);

      ctx.fillStyle = bib.dot;
      ctx.beginPath();
      ctx.arc(88, ry - 5, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(`TEAM ${row.teamNo} (${bib.label})`, 104, ry);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 13px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`${row.wins}승 ${row.draws}무 ${row.losses}패 · 득실 ${row.gd >= 0 ? '+' : ''}${row.gd}`, W - 115, ry);

      ctx.fillStyle = '#60A5FA';
      ctx.font = '900 16px sans-serif';
      ctx.fillText(`${row.points}pt`, W - 58, ry);
    });

    curY += boxH + 20;
  }

  // 라운드 결과 목록 (스토리 모드에서 최대 6라운드)
  if (!isFeed && rounds.length > 0) {
    const showRounds = rounds.slice(0, 6);
    const boxH = 58 + showRounds.length * 32;
    drawRoundedRect(ctx, 36, curY, W - 72, boxH, 26);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.stroke();

    ctx.fillStyle = '#93C5FD';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`🏁 ROUND RESULTS (${rounds.length}R)`, 58, curY + 32);

    showRounds.forEach((r, idx) => {
      const ry = curY + 62 + idx * 32;
      ctx.fillStyle = '#94A3B8';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${r.round}R`, 58, ry);

      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`TEAM ${r.teamA}   ${r.scoreA} : ${r.scoreB}   TEAM ${r.teamB}`, W / 2 + 12, ry);
    });

    curY += boxH + 20;
  }

  // 한 줄 코멘트 (있을 경우)
  if (!isFeed && highlightNote && highlightNote.trim()) {
    drawRoundedRect(ctx, 36, curY, W - 72, 68, 22);
    ctx.fillStyle = 'rgba(59,130,246,0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(96,165,250,0.3)';
    ctx.stroke();

    ctx.fillStyle = '#E0F2FE';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`"${highlightNote.trim().slice(0, 34)}"`, W / 2, curY + 40);
  }

  // 하단 인스타 핸들 푸터
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(instaHandle || '@yonsei_gsa.fc', W / 2, H - (isFeed ? 34 : 56));

  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.font = '600 11px sans-serif';
  ctx.fillText('YONSEI GSA FUTSAL · CHONGCHONG FC', W / 2, H - (isFeed ? 16 : 34));

  triggerCanvasDownload(canvas, `총총FC_${date}_인스타_${isFeed ? '피드' : '스토리'}.png`);
};

// 시즌/월간 어워드 결산 카드 PNG 저장 (2x Retina)
const downloadSeasonAwardImage = ({ periodLabel, matchCount, awards }) => {
  const W = 540;
  const H = 760;
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#001E42');
  bg.addColorStop(0.55, '#0F172A');
  bg.addColorStop(1, '#1E1B4B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W / 2, 110, 20, W / 2, 110, 260);
  glow.addColorStop(0, 'rgba(251, 191, 36, 0.25)');
  glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FBBF24';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('YONSEI GSA · CHONGCHONG FC AWARDS', W / 2, 54);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 32px sans-serif';
  ctx.fillText(`🏆 ${periodLabel} 어워드`, W / 2, 98);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 13px sans-serif';
  ctx.fillText(`총 ${matchCount}경기 기준 결산`, W / 2, 126);

  const items = [
    { icon: '🔥', title: '득점왕 (TOP SCORER)', name: awards.topScorer ? awards.topScorer.name : '-', stat: awards.topScorer ? `${awards.topScorer.goals}골` : '-', color: '#60A5FA' },
    { icon: '👟', title: '도움왕 (TOP ASSISTER)', name: awards.topAssister ? awards.topAssister.name : '-', stat: awards.topAssister ? `${awards.topAssister.assists}도움` : '-', color: '#34D399' },
    { icon: '🗓️', title: '개근왕 (IRON MAN)', name: awards.topAttendance ? awards.topAttendance.name : '-', stat: awards.topAttendance ? `${awards.topAttendance.attendance}회 출석` : '-', color: '#FBBF24' },
    { icon: '📈', title: '효율왕 · MIP (경기당 공포)', name: awards.mip ? awards.mip.name : '-', stat: awards.mip ? `경기당 ${awards.mip.ppg}공포` : '-', color: '#C084FC' },
    { icon: '🤝', title: '최고의 콤비 (BEST DUO)', name: awards.bestDuo ? `${awards.bestDuo.nameA} × ${awards.bestDuo.nameB}` : '-', stat: awards.bestDuo ? `같은 팀 ${awards.bestDuo.count}회` : '-', color: '#F472B6' },
  ];

  items.forEach((item, idx) => {
    const y = 156 + idx * 106;
    drawRoundedRect(ctx, 36, y, W - 72, 90, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(`${item.icon} ${item.title}`, 58, y + 30);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 22px sans-serif';
    ctx.fillText(item.name, 58, y + 66);

    ctx.textAlign = 'right';
    ctx.fillStyle = item.color;
    ctx.font = '900 18px sans-serif';
    ctx.fillText(item.stat, W - 58, y + 64);
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('@yonsei_gsa.fc · chong2.vercel.app', W / 2, H - 30);

  triggerCanvasDownload(canvas, `총총FC_${periodLabel.replace(/\s+/g, '_')}_어워드.png`);
};

// 풋살 포메이션 프리셋 좌표 (% 기준)
const FORMATION_PRESETS = {
  '1-2-1': {
    label: '1-2-1 다이아',
    coords: [
      { x: 10, y: 50 },
      { x: 32, y: 50 },
      { x: 56, y: 23 },
      { x: 56, y: 77 },
      { x: 82, y: 50 },
      { x: 44, y: 50 }
    ]
  },
  '2-2': {
    label: '2-2 박스',
    coords: [
      { x: 10, y: 50 },
      { x: 35, y: 28 },
      { x: 35, y: 72 },
      { x: 74, y: 28 },
      { x: 74, y: 72 },
      { x: 54, y: 50 }
    ]
  },
  '1-1-2': {
    label: '1-1-2 공격',
    coords: [
      { x: 10, y: 50 },
      { x: 30, y: 50 },
      { x: 52, y: 50 },
      { x: 78, y: 27 },
      { x: 78, y: 73 },
      { x: 42, y: 22 }
    ]
  }
};

// 전술판(포메이션 + 화살표) PNG 저장 (2x Retina)
const downloadFormationBoardImage = ({ date, teamNo, bibLabel, bibDot, members, positions, arrows }) => {
  const W = 680;
  const H = 430;
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  // 배경
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, W, H);

  // 헤더
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`TEAM ${teamNo} 전술판 (${bibLabel} 조끼)`, 28, 38);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 12px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${date} · CHONGCHONG FC`, W - 28, 36);

  // 잔디 피치 영역
  const px = 28, py = 56, pw = W - 56, ph = H - 84;
  drawRoundedRect(ctx, px, py, pw, ph, 20);
  ctx.save();
  ctx.clip();
  const stripeW = pw / 10;
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#16a34a';
    ctx.fillRect(px + i * stripeW, py, stripeW + 1, ph);
  }
  ctx.restore();

  // 피치 라인
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, px, py, pw, ph, 20);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(px + pw / 2, py);
  ctx.lineTo(px + pw / 2, py + ph);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(px + pw / 2, py + ph / 2, 46, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeRect(px, py + ph / 2 - 68, 52, 136);
  ctx.strokeRect(px + pw - 52, py + ph / 2 - 68, 52, 136);

  // 전술 화살표 그리기
  (arrows || []).forEach(a => {
    const x1 = px + (a.x1 / 100) * pw;
    const y1 = py + (a.y1 / 100) * ph;
    const x2 = px + (a.x2 / 100) * pw;
    const y2 = py + (a.y2 / 100) * ph;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const headLen = 12;

    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
  });

  // 선수 마커
  members.forEach(m => {
    const pos = positions?.[m.id];
    if (!pos) return;
    const cx = px + (pos.x / 100) * pw;
    const cy = py + (pos.y / 100) * ph;

    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = bibDot || '#FFFFFF';
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(m.name.slice(0, 3), cx, cy + 4);
  });

  triggerCanvasDownload(canvas, `총총FC_${date}_TEAM${teamNo}_전술판.png`);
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

// 경기 일정 .ics 캘린더 파일 다운로드 (아이폰 · 갤럭시 · 구글 캘린더 호환)
const downloadMatchICS = (match) => {
  if (!match?.date) return;
  const toICSDate = (dateStr, timeStr = '19:00') => {
    const [y, m, d] = String(dateStr).split('-');
    const [hh, mm] = String(timeStr || '19:00').split(':');
    return `${y}${m}${d}T${(hh || '19').padStart(2, '0')}${(mm || '00').padStart(2, '0')}00`;
  };
  const dtStart = toICSDate(match.date, match.start_time || '19:00');
  const dtEnd = toICSDate(match.date, match.end_time || '21:00');
  const loc = String(match.location || '미정').replace(/\n/g, ' ');
  const safeDesc = `총총 FC 풋살 경기 (${loc})\n경기 시작 10분 전 도착 권장!`;
  const uid = `chong2-${match.date}-${Date.now()}@chong2.vercel.app`;
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ChongChong FC//Match Schedule//KO',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStart}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:⚽ 총총 FC 풋살 경기`,
    `LOCATION:${loc}`,
    `DESCRIPTION:${safeDesc}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `총총FC_${match.date}_경기일정.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  alert('📅 경기 일정 파일(.ics)이 다운로드되었습니다!\n다운로드된 파일을 열면 아이폰·갤럭시 기본 캘린더에 바로 등록됩니다.');
};

// 구글 캘린더 1초 바로 등록 링크 생성
const getGoogleCalendarUrl = (match) => {
  if (!match?.date) return '#';
  const toGCal = (dateStr, timeStr = '19:00') => {
    const [y, m, d] = String(dateStr).split('-');
    const [hh, mm] = String(timeStr || '19:00').split(':');
    return `${y}${m}${d}T${(hh || '19').padStart(2, '0')}${(mm || '00').padStart(2, '0')}00`;
  };
  const dates = `${toGCal(match.date, match.start_time || '19:00')}/${toGCal(match.date, match.end_time || '21:00')}`;
  const loc = String(match.location || '미정').replace(/\n/g, ' ');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: '⚽ 총총 FC 풋살 경기',
    dates,
    location: loc,
    details: `총총 FC 풋살 경기 (${loc})\n경기 시작 10분 전 도착 권장!`,
    ctz: 'Asia/Seoul'
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

// 구장 주소에서 네이버 날씨 검색용 지역명(시/군/구/읍/면/동)만 추출
const extractWeatherQuery = (rawLocation) => {
  const text = String(rawLocation || '').replace(/[()\[\],·/]/g, ' ').trim();
  if (!text || text === '미정') return '오늘 날씨';
  const tokens = text.split(/\s+/).filter(Boolean);
  const regionTokens = tokens.filter(t => /[시군구읍면동가]$/.test(t) && t.length >= 2 && t.length <= 6);
  if (regionTokens.length > 0) {
    return `${regionTokens.slice(0, 2).join(' ')} 날씨`;
  }
  const majorAreas = [
    '서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종',
    '수원', '성남', '용인', '고양', '창원', '청주', '천안', '전주',
    '원주', '춘천', '강릉', '신촌', '홍대', '강남', '잠실', '송도', '판교', '분당', '일산'
  ];
  const matched = tokens.find(t => majorAreas.some(area => t.startsWith(area)));
  if (matched) return `${matched} 날씨`;
  return '오늘 날씨';
};

const DdayBadge = ({ dday }) => {
  if (dday === null) return null;
  if (dday < 0) {
    return (
      <span className="text-[11px] bg-rose-500/15 text-rose-500 px-2 py-0.5 rounded-full font-semibold ml-1 shrink-0">
        만료됨
      </span>
    );
  }
  if (dday <= 14) {
    return (
      <span className="text-[11px] bg-amber-500/15 text-amber-600 px-2 py-0.5 rounded-full font-semibold ml-1 shrink-0">
        D-{dday}
      </span>
    );
  }
  return null;
};

const RARITY_STYLES = {
  common: {
    label: '일반',
    chipLight: 'bg-white border-slate-200/90 hover:bg-slate-50',
    chipDark: 'bg-slate-900/80 border-white/15 hover:bg-white/10',
    tag: 'bg-slate-500/15 text-slate-500'
  },
  rare: {
    label: '희귀',
    chipLight: 'bg-blue-50/90 border-blue-300/90 hover:bg-blue-100/70',
    chipDark: 'bg-blue-500/15 border-blue-400/40 hover:bg-blue-500/25',
    tag: 'bg-blue-500/20 text-blue-500'
  },
  legendary: {
    label: '전설',
    chipLight: 'bg-gradient-to-r from-amber-50 to-orange-50 border-amber-400/90 hover:from-amber-100/80 hover:to-orange-100/80',
    chipDark: 'bg-gradient-to-r from-amber-500/20 to-orange-500/20 border-amber-400/55 hover:from-amber-500/30 hover:to-orange-500/30',
    tag: 'bg-amber-500/25 text-amber-500'
  }
};

const getConsecutiveStreak = (playerId, records, schedules) => {
  const completedDates = [...new Set(
    (schedules || []).filter(s => s.is_completed).map(s => s.date)
  )].sort();
  const dates = completedDates.length > 0
    ? completedDates
    : [...new Set((records || []).map(r => r.date))].sort();
  if (dates.length === 0) return 0;

  const playedSet = new Set(
    (records || []).filter(r => r.player_id === playerId).map(r => r.date)
  );
  let maxStreak = 0;
  let cur = 0;
  dates.forEach(d => {
    if (playedSet.has(d)) {
      cur += 1;
      if (cur > maxStreak) maxStreak = cur;
    } else {
      cur = 0;
    }
  });
  return maxStreak;
};

const getAttendanceHeatmap = (player, records, schedules, limit = 20) => {
  if (!player) return [];
  const completedDates = [...new Set(
    (schedules || []).filter(s => s.is_completed).map(s => s.date)
  )].sort();
  const fallbackDates = [...new Set((records || []).map(r => r.date))].sort();
  const allDates = (completedDates.length > 0 ? completedDates : fallbackDates).slice(-limit);

  return allDates.map(date => {
    const rec = (records || []).find(r => r.date === date && r.player_id === player.id);
    if (!rec) return { date, status: 'absent', goals: 0, assists: 0, points: 0 };
    const goals = Number(rec.goals || 0);
    const assists = Number(rec.assists || 0);
    const points = goals + assists;
    const status = points >= 2 ? 'hot' : points === 1 ? 'scored' : 'played';
    return { date, status, goals, assists, points };
  });
};

const BADGE_DEFINITIONS = [
  // 기본 · 출석
  { id: 'newbie', icon: '🌱', name: '새싹', rarity: 'common', desc: '출석 3회 이하 뉴비', check: (p, r, tg, ta, att) => att > 0 && att <= 3 },
  { id: 'regular', icon: '👼', name: '단골손님', rarity: 'common', desc: '10경기 이상 출석', check: (p, r, tg, ta, att) => att >= 10 },
  { id: 'ironman', icon: '🛡️', name: '철강왕', rarity: 'rare', desc: '20경기 이상 출석', check: (p, r, tg, ta, att) => att >= 20 },
  { id: 'halfhundred', icon: '🏛️', name: '반백경기', rarity: 'legendary', desc: '누적 50경기 이상 출석', check: (p, r, tg, ta, att) => att >= 50 },
  { id: 'streak5', icon: '📆', name: '5연속 개근', rarity: 'rare', desc: '5경기 연속 출석 달성', check: (p, r, tg, ta, att, ctx) => (ctx?.maxStreak || 0) >= 5 },
  // 경기 임팩트
  { id: 'multigoal', icon: '✌️', name: '멀티골', rarity: 'common', desc: '한 경기 2골 이상 달성', check: (p, r) => r.some(rec => Number(rec.goals) >= 2) },
  { id: 'hattrick', icon: '🔥', name: '해트트릭', rarity: 'rare', desc: '한 경기 3골 이상 달성', check: (p, r) => r.some(rec => Number(rec.goals) >= 3) },
  { id: 'fourtrick', icon: '💥', name: '포트트릭', rarity: 'legendary', desc: '한 경기 4골 이상 달성', check: (p, r) => r.some(rec => Number(rec.goals) >= 4) },
  { id: 'assist2', icon: '🎁', name: '도움 기계', rarity: 'common', desc: '한 경기 2어시 이상 달성', check: (p, r) => r.some(rec => Number(rec.assists) >= 2) },
  { id: 'delivery', icon: '🤝', name: '택배기사', rarity: 'rare', desc: '한 경기 3어시 이상 달성', check: (p, r) => r.some(rec => Number(rec.assists) >= 3) },
  { id: 'multiplay', icon: '🎭', name: '멀티플레이어', rarity: 'common', desc: '한 경기에서 골과 어시스트 동시 기록', check: (p, r) => r.some(rec => Number(rec.goals) >= 1 && Number(rec.assists) >= 1) },
  { id: 'onfire', icon: '⚡', name: '폼 미쳤다', rarity: 'rare', desc: '자동 레벨 보정치 +0.50 이상', check: (p, r, tg, ta, att, ctx) => (ctx?.levelDiff || 0) >= 0.5 },
  { id: 'dominator', icon: '🌟', name: '구장의 지배자', rarity: 'legendary', desc: '운영진 활약도 ⭐5점 3회 이상', check: (p, r) => r.filter(rec => Number(rec.performance_rating) === 5).length >= 3 },
  // 누적 기록
  { id: 'scorer', icon: '⚽', name: '골잡이', rarity: 'rare', desc: '누적 10골 달성', check: (p, r, tg) => tg >= 10 },
  { id: 'legend', icon: '👑', name: '레전드', rarity: 'legendary', desc: '누적 30골 달성', check: (p, r, tg) => tg >= 30 },
  { id: 'maestro', icon: '🎯', name: '마에스트로', rarity: 'rare', desc: '누적 15도움 달성', check: (p, r, tg, ta) => ta >= 15 },
  { id: 'club1010', icon: '💯', name: '10-10 클럽', rarity: 'rare', desc: '누적 10골 · 10도움 동시 달성', check: (p, r, tg, ta) => tg >= 10 && ta >= 10 },
  { id: 'club2020', icon: '🏆', name: '20-20 클럽', rarity: 'legendary', desc: '누적 20골 · 20도움 동시 달성', check: (p, r, tg, ta) => tg >= 20 && ta >= 20 },
  // 능력치 특화
  { id: 'cannon', icon: '🚀', name: '캐논슈터', rarity: 'common', desc: '슈팅 스탯 8 이상', check: (p) => Number(p.shooting) >= 8 },
  { id: 'cheetah', icon: '🐆', name: '치타', rarity: 'common', desc: '드리블 스탯 8 이상', check: (p) => Number(p.dribble) >= 8 },
  { id: 'passmaster', icon: '🥏', name: '패스마스터', rarity: 'common', desc: '패스 스탯 8 이상', check: (p) => Number(p.passing) >= 8 },
  { id: 'stamina', icon: '🫀', name: '두개의심장', rarity: 'common', desc: '체력 스탯 8 이상', check: (p) => Number(p.stamina) >= 8 },
  { id: 'touchmaster', icon: '🪄', name: '터치마스터', rarity: 'common', desc: '터치 스탯 8 이상', check: (p) => Number(p.touch) >= 8 },
  { id: 'balanceking', icon: '⚖️', name: '밸런스킹', rarity: 'common', desc: '밸런스 스탯 8 이상', check: (p) => Number(p.balance) >= 8 },
  { id: 'hexagon', icon: '🧱', name: '육각형 인간', rarity: 'rare', desc: '6대 능력치 모두 6 이상', check: (p) => ['balance', 'passing', 'dribble', 'shooting', 'touch', 'stamina'].every(k => Number(p[k]) >= 6) },
  // 친목 · 기여 · 매너
  { id: 'partyfairy', icon: '🍻', name: '뒷풀이 요정', rarity: 'common', desc: '뒷풀이 5회 이상 참석', check: (p, r) => r.filter(rec => rec.party_attendance).length >= 5 },
  { id: 'recruiter', icon: '🧲', name: '영업왕', rarity: 'rare', desc: '게스트 3명 이상 초대', check: (p, r, tg, ta, att, ctx) => (ctx?.invitedGuests || 0) >= 3 },
  { id: 'starsvip', icon: '💎', name: '스타즈 VIP', rarity: 'rare', desc: '총총 FC 스타즈 멤버십 회원', check: (p) => p.group === '스타즈' },
  { id: 'manner', icon: '😇', name: '매너왕', rarity: 'rare', desc: '매너점수 120점 돌파', check: (p) => (p.manner_score || 100) >= 120 },
  { id: 'warning', icon: '⚠️', name: '요주의', rarity: 'common', desc: '경고 1회 이상 누적', check: (p) => (p.yellow_cards || 0) >= 1 },
];

const getPlayerBadges = (player, records, schedules = [], allPlayers = []) => {
  if (!player) return [];
  const pRecords = (records || []).filter(r => r.player_id === player.id);
  const totalGoals = pRecords.reduce((s, r) => s + Number(r.goals || 0), 0);
  const totalAssists = pRecords.reduce((s, r) => s + Number(r.assists || 0), 0);
  const attendance = pRecords.length;
  const maxStreak = schedules.length > 0 || records.length > 0 ? getConsecutiveStreak(player.id, records, schedules) : 0;
  const invitedGuests = allPlayers.length > 0
    ? allPlayers.filter(pl => pl.group === '게스트' && pl.stars_type === player.name).length
    : 0;
  const levelDiff = allPlayers.length > 0
    ? calculateDynamicLevel(player, records, schedules, allPlayers) - calculateLevel(player)
    : 0;

  const ctx = { maxStreak, invitedGuests, levelDiff };
  return BADGE_DEFINITIONS.filter(b => b.check(player, pRecords, totalGoals, totalAssists, attendance, ctx));
};

const PlayerName = ({ player, records = [], hideBadge = false, darkMode = false }) => {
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
    <span className={`inline-flex items-center gap-1.5 font-semibold ${darkMode ? 'text-slate-100' : 'text-slate-800'}`}>
      {isStar && <Star size={14} className="fill-blue-500 text-blue-500 shrink-0" />}
      {isGuest && (
        <span className="text-[10px] bg-emerald-500/20 text-emerald-500 font-bold px-1.5 py-0.5 rounded-full shrink-0">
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
          <span className="text-[10px] text-emerald-600 font-medium ml-1.5 bg-emerald-500/15 px-1.5 py-0.5 rounded-full shrink-0">
            초대 {player.stars_type}
          </span>
        )}
      </span>
    </span>
  );
};

// One UI × Liquid Glass 섹션 카드
const Card = ({ title, subtitle, action, children, className = '', darkMode = false }) => {
  const theme = getTheme(darkMode);
  return (
    <section className={`${theme.card} overflow-hidden flex flex-col ${className}`}>
      {title && (
        <div className="px-5 sm:px-6 pt-5 pb-3 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h3 className={`${theme.textTitle} font-bold text-[17px] tracking-tight flex items-center gap-2`}>
              {title}
            </h3>
            {subtitle && <p className={`text-xs ${theme.textSub} mt-0.5`}>{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-1 flex-1">{children}</div>
    </section>
  );
};

// FC 스타일 홀로그램 리퀴드 글라스 선수 카드
const HologramPlayerCard = ({ player, dynamicLevel, totalGoals, totalAssists, attendanceCount, topBadge }) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 30, active: false });
  const isStar = player.group === '스타즈';

  const handleMove = (clientX, clientY, rect) => {
    const x = (clientX - rect.left) / rect.width;
    const y = (clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 14,
      ry: (x - 0.5) * 16,
      gx: x * 100,
      gy: y * 100,
      active: true
    });
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        onMouseMove={e => handleMove(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect())}
        onMouseLeave={() => setTilt({ rx: 0, ry: 0, gx: 50, gy: 30, active: false })}
        onTouchMove={e => {
          if (e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY, e.currentTarget.getBoundingClientRect());
        }}
        onTouchEnd={() => setTilt({ rx: 0, ry: 0, gx: 50, gy: 30, active: false })}
        className="w-full max-w-[340px] rounded-[28px] p-5 text-white relative overflow-hidden border border-white/30 shadow-[0_20px_50px_rgba(15,23,42,0.35)] select-none transition-transform duration-150 ease-out"
        style={{
          background: isStar
            ? 'linear-gradient(145deg, #0f172a 0%, #1e3a8a 48%, #312e81 100%)'
            : 'linear-gradient(145deg, #0f172a 0%, #1e293b 50%, #115e59 100%)',
          transform: `perspective(800px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
        }}
      >
        {/* 홀로그램 리퀴드 광택 오버레이 */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            opacity: tilt.active ? 0.85 : 0.45,
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(147,197,253,0.45), rgba(196,181,253,0.18) 32%, transparent 65%)`
          }}
        />
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-bold tracking-widest uppercase text-blue-200/80">
              CHONGCHONG FC
            </span>
            <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${
              isStar
                ? 'bg-amber-400/20 text-amber-300 border-amber-300/40'
                : 'bg-white/10 text-slate-200 border-white/20'
            }`}>
              {isStar ? '★ STARS' : (player.group || 'MEMBER')}
            </span>
          </div>

          <div className="flex items-end justify-between mb-4">
            <div>
              <div className="text-5xl font-black leading-none tracking-tight tabular-nums">{dynamicLevel}</div>
              <div className="text-[10px] font-bold text-sky-300 tracking-wider mt-1">AUTO OVR</div>
            </div>
            <div className="text-right">
              {topBadge && (
                <div className="inline-flex items-center gap-1 bg-white/10 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/15 mb-1">
                  <span className="text-base">{topBadge.icon}</span>
                  <span className="text-[11px] font-bold text-white">{topBadge.name}</span>
                </div>
              )}
              <div className="text-2xl font-black tracking-tight">{player.name}</div>
              <div className="text-[11px] text-slate-300">{player.gender} · 출석 {attendanceCount}회</div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 pt-3 border-t border-white/15">
            {[
              ['BAL', player.balance],
              ['PAS', player.passing],
              ['DRI', player.dribble],
              ['SHO', player.shooting],
              ['TCH', player.touch],
              ['STA', player.stamina],
            ].map(([code, val]) => (
              <div key={code} className="bg-white/10 backdrop-blur-md rounded-xl px-2.5 py-1.5 flex items-center justify-between border border-white/10">
                <span className="text-[10px] font-bold text-sky-200">{code}</span>
                <span className="text-sm font-black tabular-nums">{val}</span>
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-300/90 px-1">
            <span>⚽ {totalGoals}골 · 👟 {totalAssists}도움</span>
            <span>😇 매너 {player.manner_score ?? 100}</span>
          </div>
        </div>
      </div>

      <button
        onClick={() => downloadPlayerCardImage({ player, dynamicLevel, totalGoals, totalAssists, attendanceCount, topBadge })}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-all active:scale-95"
      >
        <Camera size={14} /> 내 FC 카드 PNG 저장
      </button>
    </div>
  );
};

const MoveTeamModal = ({ player, currentTeam, teamCount, onMove, onClose, darkMode }) => {
  if (!player) return null;
  const theme = getTheme(darkMode);
  return (
    <div className={`${theme.modalBackdrop} z-[80]`}>
      <div className={`${theme.modalSheet} w-full max-w-sm p-6`}>
        <div className="w-10 h-1 bg-slate-400/50 rounded-full mx-auto mb-4 sm:hidden" />
        <h3 className={`text-lg font-bold ${theme.textTitle} mb-1 text-center`}>{player.name} 팀 이동</h3>
        <p className={`text-xs ${theme.textSub} text-center mb-5`}>이동할 팀을 선택해주세요</p>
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
                    ? darkMode ? 'bg-white/5 text-slate-500 cursor-not-allowed' : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'bg-blue-500/15 text-blue-500 hover:bg-blue-500/25 active:scale-[0.98] border border-blue-500/25'
                }`}
              >
                {isCurrent ? `팀 ${tNo} (현재)` : `팀 ${tNo}로 이동`}
              </button>
            );
          })}
        </div>
        <button
          onClick={onClose}
          className={`mt-4 w-full py-3 rounded-2xl font-semibold text-sm transition-colors ${
            darkMode ? 'bg-white/10 hover:bg-white/15 text-slate-200' : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700'
          }`}
        >
          취소
        </button>
      </div>
    </div>
  );
};

const PlayerDetailModal = ({ player, players, records, schedules, totalMatches, onClose, darkMode }) => {
  if (!player) return null;
  const theme = getTheme(darkMode);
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

  const earnedBadges = getPlayerBadges(player, records, schedules, players);
  const topBadge =
    earnedBadges.find(b => b.rarity === 'legendary') ||
    earnedBadges.find(b => b.name === '해트트릭') ||
    earnedBadges.find(b => b.name === '레전드') ||
    earnedBadges[0];
  const heatmapData = useMemo(
    () => getAttendanceHeatmap(player, records, schedules, 20),
    [player, records, schedules]
  );

  const trendData = useMemo(
    () => getHistoricalTrend(player, records, schedules, players),
    [player, records, schedules, players]
  );

  const { bestPartner, rival } = useMemo(
    () => getPlayerChemistryAndRival(player, players, records, schedules),
    [player, players, records, schedules]
  );

  // 월간 출석 캘린더 월 상태 (YYYY-MM)
  const [calMonth, setCalMonth] = useState(() => {
    const latest = history[0]?.date;
    if (latest && latest.length >= 7) return latest.slice(0, 7);
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  const shiftCalMonth = (delta) => {
    const [y, m] = calMonth.split('-').map(Number);
    const dt = new Date(y, m - 1 + delta, 1);
    setCalMonth(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
  };

  // 최근 5경기 컨디션 폼 분석
  const recentFormInfo = useMemo(() => {
    const recent5 = history.slice(0, 5).reverse();
    if (recent5.length === 0) return { recent5: [], label: '기록 대기', tone: 'slate', avgPts: 0 };
    const totalPts = recent5.reduce((s, r) => s + Number(r.goals || 0) + Number(r.assists || 0), 0);
    const avgPts = totalPts / recent5.length;
    const careerAvg = attendanceCount > 0 ? (totalGoals + totalAssists) / attendanceCount : 0;
    let label = '⚡ 안정적 폼';
    let tone = 'blue';
    if (avgPts >= 1.4 || (avgPts > careerAvg + 0.35 && totalPts >= 2)) {
      label = '🔥 최상 폼 (상승세)';
      tone = 'rose';
    } else if (totalPts === 0 && recent5.length >= 2) {
      label = '❄️ 예열 중';
      tone = 'slate';
    }
    return { recent5, label, tone, avgPts: Number(avgPts.toFixed(2)) };
  }, [history, attendanceCount, totalGoals, totalAssists]);

  // 월간 출석 캘린더 셀 데이터
  const monthlyCalendar = useMemo(() => {
    const [y, m] = calMonth.split('-').map(Number);
    const firstDay = new Date(y, m - 1, 1).getDay();
    const daysInMonth = new Date(y, m, 0).getDate();
    const clubMatchDates = new Set(
      [...schedules.map(s => s.date), ...records.map(r => r.date)]
        .filter(d => d && String(d).startsWith(calMonth))
    );
    const myMonthRecs = {};
    records
      .filter(r => r.player_id === player.id && r.date && String(r.date).startsWith(calMonth))
      .forEach(r => { myMonthRecs[r.date] = r; });

    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push({ empty: true, key: `e-${i}` });
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${calMonth}-${String(day).padStart(2, '0')}`;
      const rec = myMonthRecs[dateStr];
      const hasClubMatch = clubMatchDates.has(dateStr);
      cells.push({
        empty: false,
        key: dateStr,
        day,
        dateStr,
        attended: !!rec,
        hasClubMatch,
        goals: rec ? Number(rec.goals || 0) : 0,
        assists: rec ? Number(rec.assists || 0) : 0
      });
    }
    const attendedList = Object.values(myMonthRecs);
    return {
      year: y,
      month: m,
      cells,
      clubCount: clubMatchDates.size,
      attendedCount: attendedList.length,
      goals: attendedList.reduce((s, r) => s + Number(r.goals || 0), 0),
      assists: attendedList.reduce((s, r) => s + Number(r.assists || 0), 0)
    };
  }, [calMonth, schedules, records, player.id]);

  const chartData = [
    { subject: '밸런스', A: player.balance, fullMark: 10 },
    { subject: '패스', A: player.passing, fullMark: 10 },
    { subject: '드리블', A: player.dribble, fullMark: 10 },
    { subject: '슈팅', A: player.shooting, fullMark: 10 },
    { subject: '터치', A: player.touch, fullMark: 10 },
    { subject: '체력', A: player.stamina, fullMark: 10 },
  ];

  return (
    <div className={`${theme.modalBackdrop} z-[80]`}>
      <div className={`${theme.modalSheet} w-full max-w-3xl max-h-[92vh]`}>
        <div className="w-10 h-1 bg-slate-400/50 rounded-full mx-auto mt-3 sm:hidden" />
        <div className={`px-6 py-4 border-b ${theme.divider} flex justify-between items-center`}>
          <div className="flex items-center gap-2.5">
            <h2 className={`text-lg sm:text-xl font-bold ${theme.textTitle}`}>
              <PlayerName player={player} hideBadge={true} darkMode={darkMode} />
            </h2>
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${darkMode ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
              {player.gender} · {player.group || '일반'}
            </span>
          </div>
          <button onClick={onClose} className={theme.closeBtn}>
            <X size={18} />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          {/* FC 스타일 홀로그램 카드 + 케미/라이벌 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
            <HologramPlayerCard
              player={player}
              dynamicLevel={dynamicLevel}
              totalGoals={totalGoals}
              totalAssists={totalAssists}
              attendanceCount={attendanceCount}
              topBadge={topBadge}
            />

            <div className="space-y-3">
              {/* 핵심 지표 4칸 */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className={`${theme.subcard} p-3.5 text-center`}>
                  <p className={`text-[11px] font-semibold ${theme.textSub}`}>자동 레벨</p>
                  <p className="text-2xl font-black text-blue-500 tabular-nums mt-0.5">{dynamicLevel}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    기본 {baseLevel}
                    {Math.abs(levelDiff) >= 0.01 && (
                      <span className={`ml-1 font-bold ${levelDiff > 0 ? 'text-rose-500' : 'text-blue-400'}`}>
                        {levelDiff > 0 ? '▲' : '▼'}{Math.abs(levelDiff).toFixed(2)}
                      </span>
                    )}
                  </p>
                </div>
                <div className={`${theme.subcard} p-3.5 text-center`}>
                  <p className={`text-[11px] font-semibold ${theme.textSub}`}>출석률</p>
                  <p className={`text-2xl font-black ${theme.textTitle} tabular-nums mt-0.5`}>
                    {attendanceRate}<span className="text-sm font-bold text-slate-400">%</span>
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">총 {attendanceCount}경기 출전</p>
                </div>
              </div>

              {/* 환상의 콤비 */}
              <div className={`${theme.subcard} p-4`}>
                <p className="text-xs font-bold text-blue-500 flex items-center gap-1.5 mb-1.5">
                  <Sparkles size={14} /> 환상의 콤비
                </p>
                {bestPartner ? (
                  <div className="flex items-center justify-between">
                    <div>
                      <p className={`font-extrabold text-base ${theme.textTitle}`}>{bestPartner.player.name}</p>
                      <p className={`text-xs ${theme.textSub}`}>
                        같은 팀 {bestPartner.sharedGames}경기 · 합작 {bestPartner.combinedPoints}공포
                      </p>
                    </div>
                    <span className="text-xs font-bold bg-blue-500/15 text-blue-500 px-2.5 py-1 rounded-full tabular-nums">
                      경기당 {bestPartner.avgPoints}
                    </span>
                  </div>
                ) : (
                  <p className={`text-xs ${theme.textSub}`}>팀 배정 경기 데이터가 쌓이면 자동 분석됩니다.</p>
                )}
              </div>

              {/* 내 라이벌 */}
              <div className={`${theme.subcard} p-4`}>
                <p className="text-xs font-bold text-rose-500 flex items-center gap-1.5 mb-1.5">
                  <Flame size={14} /> 레벨 라이벌
                </p>
                {rival ? (
                  <div className="flex items-center justify-between">
                    <div>
                      <p className={`font-extrabold text-base ${theme.textTitle}`}>{rival.player.name}</p>
                      <p className={`text-xs ${theme.textSub}`}>자동 Lv.{rival.level}</p>
                    </div>
                    <span className="text-xs font-bold bg-rose-500/15 text-rose-500 px-2.5 py-1 rounded-full tabular-nums">
                      격차 ±{rival.diff}
                    </span>
                  </div>
                ) : (
                  <p className={`text-xs ${theme.textSub}`}>비교할 선수가 아직 없습니다.</p>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-5">
            <div className="flex-1 flex flex-col gap-4">
              {/* 업적 도감 (희귀도 + 수집률 프로그레스 바) */}
              {(() => {
                const collectibleBadges = BADGE_DEFINITIONS.filter(b => b.id !== 'warning' && b.id !== 'newbie');
                const earnedIds = earnedBadges.map(b => b.id);
                const collectibleEarned = collectibleBadges.filter(b => earnedIds.includes(b.id));
                const unearnedBadges = collectibleBadges.filter(b => !earnedIds.includes(b.id));
                const progressPct = collectibleBadges.length > 0
                  ? Math.round((collectibleEarned.length / collectibleBadges.length) * 100)
                  : 0;

                return (
                  <div className={`${theme.subcard} p-4`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-xs font-bold ${theme.textTitle}`}>
                        🎖️ 업적 도감 ({collectibleEarned.length}/{collectibleBadges.length})
                      </span>
                      <span className="text-[11px] font-bold text-blue-500 tabular-nums">달성률 {progressPct}%</span>
                    </div>
                    <div className={`w-full h-2 rounded-full overflow-hidden mb-3 ${darkMode ? 'bg-white/10' : 'bg-slate-200/80'}`}>
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-400 transition-all duration-500"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <div className="flex items-center gap-2 text-[10px] mb-3">
                      <span className="px-1.5 py-0.5 rounded-full bg-slate-500/15 text-slate-500 font-bold">일반</span>
                      <span className="px-1.5 py-0.5 rounded-full bg-blue-500/15 text-blue-500 font-bold">희귀</span>
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-500 font-bold">전설</span>
                      <span className={`ml-auto ${theme.textSub}`}>터치해 조건 확인</span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {earnedBadges.length > 0 ? (
                        earnedBadges.map(b => {
                          const rStyle = RARITY_STYLES[b.rarity || 'common'];
                          return (
                            <button
                              key={b.name}
                              onClick={() => alert(`[${b.icon} ${b.name} · ${rStyle.label}]\n\n✨ 획득 조건:\n${b.desc}`)}
                              className={`flex items-center gap-1 px-2.5 py-1 rounded-full shadow-sm border transition-colors ${
                                darkMode ? rStyle.chipDark : rStyle.chipLight
                              }`}
                            >
                              <span className="text-sm">{b.icon}</span>
                              <span className={`text-xs font-semibold ${theme.textTitle}`}>{b.name}</span>
                            </button>
                          );
                        })
                      ) : (
                        <span className="text-xs text-slate-400">아직 획득한 업적이 없습니다.</span>
                      )}
                    </div>

                    <p className="text-xs font-semibold text-slate-400 mb-2">🔒 도전 가능한 업적 ({unearnedBadges.length})</p>
                    <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
                      {unearnedBadges.map(b => {
                        const rStyle = RARITY_STYLES[b.rarity || 'common'];
                        return (
                          <button
                            key={b.name}
                            onClick={() => alert(`[🔒 미획득 · ${rStyle.label}]\n\n${b.icon} ${b.name} 뱃지를 얻으려면?\n👉 ${b.desc}`)}
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-full opacity-55 hover:opacity-100 transition-opacity ${
                              darkMode ? 'bg-white/10 text-slate-300' : 'bg-slate-200/60 text-slate-600'
                            }`}
                          >
                            <span className="text-sm grayscale">{b.icon}</span>
                            <span className="text-xs font-medium">{b.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* 능력치 레이더 */}
              <div className={`${theme.subcard} p-4`}>
                <p className={`text-xs font-bold ${theme.textSub} mb-1`}>능력치 육각형</p>
                <div className="w-full h-56 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="78%" data={chartData}>
                      <PolarGrid stroke={darkMode ? '#334155' : '#cbd5e1'} />
                      <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12, fill: darkMode ? '#cbd5e1' : '#475569', fontWeight: 600 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} tick={false} axisLine={false} />
                      <Radar name={player.name} dataKey="A" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.35} strokeWidth={2.5} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {player.group === '스타즈' && (
                <div className="bg-blue-500/10 border border-blue-500/25 p-4 rounded-2xl text-sm space-y-1">
                  <p className="font-bold text-blue-500 text-xs mb-1.5">⭐ 스타즈 멤버십</p>
                  <p><span className={theme.textSub}>유형:</span> <b>{player.stars_type}</b></p>
                  <p><span className={theme.textSub}>가입일:</span> {player.payment_date || '미등록'}</p>
                  <p className="flex items-center gap-1">
                    <span className={theme.textSub}>만료일:</span> {player.expire_date || '미등록'}
                    <DdayBadge dday={dday} />
                  </p>
                </div>
              )}
              {player.group === '게스트' && player.stars_type && (
                <div className="bg-emerald-500/10 border border-emerald-500/25 p-4 rounded-2xl text-sm text-emerald-500">
                  <b>초대자:</b> {player.stars_type}
                </div>
              )}
            </div>

            <div className="flex-1 flex flex-col gap-4">
              {/* 개인 출석 잔디 (히트맵) */}
              <div className={`${theme.subcard} p-4`}>
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className={`font-bold text-sm ${theme.textTitle}`}>🟩 출석 잔디 (최근 {heatmapData.length}경기)</h3>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                    <span className="inline-flex items-center gap-1"><span className={`w-2.5 h-2.5 rounded-sm ${darkMode ? 'bg-white/10' : 'bg-slate-200'}`} />결석</span>
                    <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-300" />출석</span>
                    <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />1공포</span>
                    <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-blue-500" />2+</span>
                  </div>
                </div>
                {heatmapData.length > 0 ? (
                  <div className="grid grid-cols-10 gap-1.5">
                    {heatmapData.map(cell => {
                      const cls = cell.status === 'hot'
                        ? 'bg-blue-500 shadow-sm'
                        : cell.status === 'scored'
                          ? 'bg-emerald-500'
                          : cell.status === 'played'
                            ? 'bg-emerald-300/90'
                            : darkMode ? 'bg-white/10' : 'bg-slate-200/80';
                      const label = cell.status === 'absent'
                        ? `${cell.date}: 결석`
                        : `${cell.date}: 출석 (${cell.goals}골 ${cell.assists}도움)`;
                      return (
                        <div
                          key={cell.date}
                          onClick={() => alert(label)}
                          title={label}
                          className={`aspect-square rounded-md cursor-pointer transition-transform hover:scale-110 ${cls}`}
                        />
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 py-3 text-center">경기 기록이 없습니다.</p>
                )}
              </div>

              {/* 최근 5경기 컨디션 폼 그래프 */}
              <div className={`${theme.subcard} p-4`}>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className={`font-bold text-sm ${theme.textTitle}`}>📈 최근 5경기 컨디션 폼</h3>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      recentFormInfo.tone === 'rose'
                        ? 'bg-rose-500/15 text-rose-500'
                        : recentFormInfo.tone === 'blue'
                          ? 'bg-blue-500/15 text-blue-500'
                          : darkMode ? 'bg-white/10 text-slate-300' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {recentFormInfo.label} · 평균 {recentFormInfo.avgPts}공포
                  </span>
                </div>
                {recentFormInfo.recent5.length > 0 ? (
                  <div className="grid grid-cols-5 gap-2 items-end pt-2">
                    {recentFormInfo.recent5.map(r => {
                      const pts = Number(r.goals || 0) + Number(r.assists || 0);
                      const maxPts = Math.max(2, ...recentFormInfo.recent5.map(x => Number(x.goals || 0) + Number(x.assists || 0)));
                      const barH = Math.max(16, Math.round((pts / maxPts) * 64));
                      return (
                        <div key={r.id || r.date} className="flex flex-col items-center gap-1">
                          <span className="text-[10px] font-bold text-blue-500 tabular-nums">
                            {pts > 0 ? `${r.goals || 0}G ${r.assists || 0}A` : '출전'}
                          </span>
                          <div className="w-full h-16 flex items-end justify-center">
                            <div
                              style={{ height: `${barH}px` }}
                              className={`w-7 rounded-t-xl transition-all ${
                                pts >= 2
                                  ? 'bg-gradient-to-t from-blue-600 to-indigo-400'
                                  : pts === 1
                                    ? 'bg-emerald-500'
                                    : darkMode ? 'bg-white/20' : 'bg-slate-300'
                              }`}
                            />
                          </div>
                          <span className="text-[10px] text-slate-400 tabular-nums">{String(r.date).slice(5)}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 py-3 text-center">최근 출전 기록이 없습니다.</p>
                )}
              </div>

              {/* 월간 출석 캘린더 */}
              <div className={`${theme.subcard} p-4`}>
                <div className="flex items-center justify-between mb-3">
                  <h3 className={`font-bold text-sm ${theme.textTitle}`}>📅 월간 출석 캘린더</h3>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => shiftCalMonth(-1)}
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${darkMode ? 'bg-white/10 hover:bg-white/15 text-slate-200' : 'bg-white hover:bg-slate-100 border border-slate-200 text-slate-700'}`}
                    >
                      ◀
                    </button>
                    <span className={`text-xs font-extrabold px-2 tabular-nums ${theme.textTitle}`}>
                      {monthlyCalendar.year}.{String(monthlyCalendar.month).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={() => shiftCalMonth(1)}
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${darkMode ? 'bg-white/10 hover:bg-white/15 text-slate-200' : 'bg-white hover:bg-slate-100 border border-slate-200 text-slate-700'}`}
                    >
                      ▶
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 mb-1">
                  {['일', '월', '화', '수', '목', '금', '토'].map(d => (
                    <div key={d} className={d === '일' ? 'text-rose-400' : d === '토' ? 'text-blue-400' : ''}>{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1 text-center">
                  {monthlyCalendar.cells.map(c => {
                    if (c.empty) return <div key={c.key} className="h-8" />;
                    const hasPts = c.goals + c.assists > 0;
                    return (
                      <div
                        key={c.key}
                        title={
                          c.attended
                            ? `${c.dateStr} 출석 (${c.goals}골 ${c.assists}도움)`
                            : c.hasClubMatch
                              ? `${c.dateStr} 경기 결석`
                              : c.dateStr
                        }
                        className={`h-8 rounded-xl flex flex-col items-center justify-center text-[11px] font-bold relative tabular-nums ${
                          c.attended
                            ? hasPts
                              ? 'bg-blue-600 text-white shadow-sm ring-2 ring-amber-400/70'
                              : 'bg-emerald-500 text-white shadow-sm'
                            : c.hasClubMatch
                              ? darkMode ? 'bg-white/10 text-slate-400 border border-dashed border-white/20' : 'bg-slate-200/70 text-slate-500 border border-dashed border-slate-300'
                              : darkMode ? 'text-slate-500' : 'text-slate-400'
                        }`}
                      >
                        <span>{c.day}</span>
                        {c.attended && hasPts && (
                          <span className="w-1 h-1 rounded-full bg-amber-300 absolute bottom-1" />
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className={`mt-3 pt-2.5 border-t ${theme.divider} flex flex-wrap items-center justify-between gap-2 text-[11px]`}>
                  <span className={`font-bold ${theme.textTitle}`}>
                    {monthlyCalendar.month}월 출석 {monthlyCalendar.attendedCount}/{monthlyCalendar.clubCount}경기
                  </span>
                  <span className="font-bold text-blue-500">
                    ⚽ {monthlyCalendar.goals}골 · 👟 {monthlyCalendar.assists}도움
                  </span>
                </div>
              </div>

              <div className={`${theme.subcard} p-4`}>
                <h3 className={`font-bold text-sm ${theme.textTitle} mb-3`}>최근 경기 기록</h3>
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {history.length === 0 ? (
                    <p className="text-slate-400 text-sm text-center py-6">기록이 없습니다.</p>
                  ) : (
                    history.map(h => (
                      <div
                        key={h.id}
                        className={`px-3.5 py-2.5 rounded-xl border flex justify-between items-center text-xs sm:text-sm ${
                          darkMode ? 'bg-slate-900/70 border-white/10' : 'bg-white/90 border-slate-200/60'
                        }`}
                      >
                        <span className={`font-semibold ${theme.textTitle} tabular-nums`}>{h.date}</span>
                        <span className={theme.textSub}>팀{h.team}</span>
                        <span className="font-bold text-blue-500">{h.goals}골</span>
                        <span className="font-bold text-emerald-500">{h.assists}어시</span>
                        <span className={`font-semibold ${h.performance_rating ? 'text-amber-500' : 'text-slate-400'}`}>
                          {h.performance_rating ? `⭐${h.performance_rating}` : '미평가'}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className={`${theme.subcard} p-4 flex-1 flex flex-col`}>
                <h3 className={`font-bold text-sm ${theme.textTitle} mb-3`}>📈 레벨 변화 추이 (최근 15경기)</h3>
                <div className={`w-full h-48 rounded-xl p-2 border ${darkMode ? 'bg-slate-900/70 border-white/10' : 'bg-white/80 border-slate-200/60'}`}>
                  {trendData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trendData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={darkMode ? '#334155' : '#e2e8f0'} />
                        <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} tickMargin={5} axisLine={false} tickLine={false} />
                        <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10, fill: '#94a3b8' }} width={28} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{
                            borderRadius: '14px',
                            fontSize: '12px',
                            padding: '8px 12px',
                            border: '1px solid rgba(255,255,255,0.2)',
                            backgroundColor: darkMode ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.95)',
                            color: darkMode ? '#f8fafc' : '#0f172a'
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="level"
                          stroke="#3b82f6"
                          strokeWidth={3}
                          dot={{ r: 3.5, fill: '#3b82f6', strokeWidth: 2, stroke: '#fff' }}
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

const PlayerCompareModal = ({ players, records, schedules, onClose, darkMode }) => {
  const theme = getTheme(darkMode);
  const memberList = useMemo(
    () => players.filter(p => p.group !== '게스트').sort((a, b) => a.name.localeCompare(b.name)),
    [players]
  );
  const [leftId, setLeftId] = useState(memberList[0]?.id || '');
  const [rightId, setRightId] = useState(memberList[1]?.id || memberList[0]?.id || '');

  const pA = memberList.find(p => String(p.id) === String(leftId));
  const pB = memberList.find(p => String(p.id) === String(rightId));

  const getSummary = (p) => {
    if (!p) return null;
    const pRecs = records.filter(r => r.player_id === p.id);
    const totalMatches = new Set(records.map(r => r.date)).size;
    return {
      lv: calculateDynamicLevel(p, records, schedules, players),
      baseLv: calculateLevel(p),
      goals: pRecs.reduce((s, r) => s + Number(r.goals || 0), 0),
      assists: pRecs.reduce((s, r) => s + Number(r.assists || 0), 0),
      att: pRecs.length,
      attRate: totalMatches > 0 ? Math.round((pRecs.length / totalMatches) * 100) : 0,
      manner: p.manner_score ?? 100,
      badges: getPlayerBadges(p, records, schedules, players).length
    };
  };

  const sA = getSummary(pA);
  const sB = getSummary(pB);

  const radarData = pA && pB ? [
    { subject: '밸런스', A: Number(pA.balance || 0), B: Number(pB.balance || 0) },
    { subject: '패스', A: Number(pA.passing || 0), B: Number(pB.passing || 0) },
    { subject: '드리블', A: Number(pA.dribble || 0), B: Number(pB.dribble || 0) },
    { subject: '슈팅', A: Number(pA.shooting || 0), B: Number(pB.shooting || 0) },
    { subject: '터치', A: Number(pA.touch || 0), B: Number(pB.touch || 0) },
    { subject: '체력', A: Number(pA.stamina || 0), B: Number(pB.stamina || 0) },
  ] : [];

  return (
    <div className={`${theme.modalBackdrop} z-[90]`}>
      <div className={`${theme.modalSheet} w-full max-w-2xl max-h-[90vh]`}>
        <div className="w-10 h-1 bg-slate-400/50 rounded-full mx-auto mt-3 sm:hidden" />
        <div className={`px-6 py-4 border-b ${theme.divider} flex justify-between items-center`}>
          <div>
            <h2 className={`text-lg font-extrabold ${theme.textTitle}`}>⚔️ 선수 1:1 VS 비교</h2>
            <p className={`text-xs ${theme.textSub}`}>두 선수의 능력치와 통계를 겹쳐 비교해보세요</p>
          </div>
          <button onClick={onClose} className={theme.closeBtn}>
            <X size={18} />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
            <select
              value={leftId}
              onChange={e => setLeftId(e.target.value)}
              className={`${theme.input} w-full font-bold text-blue-500`}
            >
              {memberList.map(p => (
                <option key={p.id} value={p.id}>{p.name} ({p.gender})</option>
              ))}
            </select>
            <span className="text-xs font-black text-slate-400 px-1">VS</span>
            <select
              value={rightId}
              onChange={e => setRightId(e.target.value)}
              className={`${theme.input} w-full font-bold text-rose-500`}
            >
              {memberList.map(p => (
                <option key={p.id} value={p.id}>{p.name} ({p.gender})</option>
              ))}
            </select>
          </div>

          {pA && pB && sA && sB && (
            <>
              <div className={`${theme.subcard} p-3 h-64`}>
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="78%" data={radarData}>
                    <PolarGrid stroke={darkMode ? '#334155' : '#cbd5e1'} />
                    <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12, fill: darkMode ? '#cbd5e1' : '#475569', fontWeight: 700 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 10]} tick={false} axisLine={false} />
                    <Radar name={pA.name} dataKey="A" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.3} strokeWidth={2.5} />
                    <Radar name={pB.name} dataKey="B" stroke="#F43F5E" fill="#F43F5E" fillOpacity={0.25} strokeWidth={2.5} />
                    <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 700 }} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2">
                {[
                  { label: '자동 레벨', a: sA.lv, b: sB.lv },
                  { label: '기본 레벨', a: sA.baseLv, b: sB.baseLv },
                  { label: '누적 골', a: sA.goals, b: sB.goals },
                  { label: '누적 도움', a: sA.assists, b: sB.assists },
                  { label: '출석 횟수', a: sA.att, b: sB.att },
                  { label: '출석률 (%)', a: sA.attRate, b: sB.attRate },
                  { label: '매너 점수', a: sA.manner, b: sB.manner },
                  { label: '보유 업적', a: sA.badges, b: sB.badges },
                ].map(row => {
                  const aWin = Number(row.a) > Number(row.b);
                  const bWin = Number(row.b) > Number(row.a);
                  return (
                    <div key={row.label} className={`${theme.subcard} px-4 py-2.5 grid grid-cols-[1fr_auto_1fr] items-center text-sm`}>
                      <span className={`font-extrabold tabular-nums ${aWin ? 'text-blue-500' : theme.textTitle}`}>
                        {row.a} {aWin && '◀'}
                      </span>
                      <span className={`text-xs font-semibold ${theme.textSub} px-3`}>{row.label}</span>
                      <span className={`font-extrabold tabular-nums text-right ${bWin ? 'text-rose-500' : theme.textTitle}`}>
                        {bWin && '▶'} {row.b}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default function FutsalCloudApp() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(false);

  // 다크 리퀴드 글라스 모드
  const [darkMode, setDarkMode] = useState(false);
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('chong2_dark_mode');
      if (saved === 'true') setDarkMode(true);
    }
  }, []);
  const toggleDarkMode = () => {
    setDarkMode(prev => {
      const next = !prev;
      if (typeof window !== 'undefined') localStorage.setItem('chong2_dark_mode', String(next));
      return next;
    });
  };
  const theme = getTheme(darkMode);

  const [players, setPlayers] = useState([]);
  const [records, setRecords] = useState([]);
  const [schedules, setSchedules] = useState([]);

  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [matchTimeStart, setMatchTimeStart] = useState('20:00');
  const [matchTimeEnd, setMatchTimeEnd] = useState('22:00');
  const [matchLocation, setMatchLocation] = useState('');
  const [matchLocationQuery, setMatchLocationQuery] = useState('');
  const [matchLocationDetail, setMatchLocationDetail] = useState('');
  const [voteGender, setVoteGender] = useState('all'); // all | 남성 | 여성
  const [isGuestDay, setIsGuestDay] = useState(false);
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

  // UI 편의 검색/필터 상태
  const [playerSearch, setPlayerSearch] = useState('');
  const [voteSearch, setVoteSearch] = useState('');
  const [rankingGenderFilter, setRankingGenderFilter] = useState('all');
  const [rankingPeriodFilter, setRankingPeriodFilter] = useState('all'); // all | year | month
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [swapSource, setSwapSource] = useState(null); // { player, teamNo }

  // 참가비 입금 확인 · 지각 체크 (날짜별 로컬 캐시 + DB 선택 동기화)
  const [checkStatusMap, setCheckStatusMap] = useState({});
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(`chong2_check_${selectedDate}`);
      const parsed = raw ? JSON.parse(raw) : {};
      // DB에 is_paid / is_late 컬럼이 있으면 병합
      const dayRecords = records.filter(r => r.date === selectedDate);
      const merged = { ...parsed };
      dayRecords.forEach(r => {
        if (typeof r.is_paid === 'boolean' || typeof r.is_late === 'boolean') {
          merged[r.player_id] = {
            paid: typeof r.is_paid === 'boolean' ? r.is_paid : (merged[r.player_id]?.paid || false),
            late: typeof r.is_late === 'boolean' ? r.is_late : (merged[r.player_id]?.late || false),
          };
        }
      });
      setCheckStatusMap(merged);
    } catch {
      setCheckStatusMap({});
    }
  }, [selectedDate, records]);

  const toggleCheckStatus = async (pid, field) => {
    const current = checkStatusMap[pid] || { paid: false, late: false };
    const updated = { ...current, [field]: !current[field] };
    const nextMap = { ...checkStatusMap, [pid]: updated };
    setCheckStatusMap(nextMap);

    if (typeof window !== 'undefined') {
      localStorage.setItem(`chong2_check_${selectedDate}`, JSON.stringify(nextMap));
    }

    // Supabase에 is_paid / is_late 컬럼이 있는 경우 자동 동기화 (없어도 오류 무시)
    const dbField = field === 'paid' ? 'is_paid' : 'is_late';
    try {
      await supabase
        .from('match_records')
        .update({ [dbField]: updated[field] })
        .eq('date', selectedDate)
        .eq('player_id', pid);
    } catch {
      // optional columns
    }
  };

  // --- 전광판 및 타이머 상태 + 실시간 득점자 연동 ---
  const [scoreTeam1, setScoreTeam1] = useState(0);
  const [scoreTeam2, setScoreTeam2] = useState(0);
  const [liveTeamA, setLiveTeamA] = useState(1);
  const [liveTeamB, setLiveTeamB] = useState(2);
  const [linkLiveToDB, setLinkLiveToDB] = useState(true);
  const [liveGoalModal, setLiveGoalModal] = useState({ open: false, slot: 1, teamNo: 1 });
  const [liveScorerId, setLiveScorerId] = useState('');
  const [liveAssisterId, setLiveAssisterId] = useState('');
  const [liveGoalEvents, setLiveGoalEvents] = useState([]);
  const [liveRounds, setLiveRounds] = useState([]);
  const [localRosterStats, setLocalRosterStats] = useState({});
  const [liveToast, setLiveToast] = useState('');
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [urgentNotice, setUrgentNotice] = useState({ text: '', type: 'info', updatedAt: '' });
  const [showNoticeEditor, setShowNoticeEditor] = useState(false);
  const [noticeDraft, setNoticeDraft] = useState({ text: '', type: 'info' });
  const [liveSchedule, setLiveSchedule] = useState([]);
  const [teamBibColors, setTeamBibColors] = useState({});
  const [myPlayerId, setMyPlayerId] = useState('');
  const [editingMyProfile, setEditingMyProfile] = useState(false);
  const [venuePresets, setVenuePresets] = useState([]);
  const [showRecapModal, setShowRecapModal] = useState(false);
  const [recapInstaHandle, setRecapInstaHandle] = useState('@yonsei_gsa.fc');
  const [recapCardFormat, setRecapCardFormat] = useState('story');
  const [recapHighlightNote, setRecapHighlightNote] = useState('');
  const [copiedRecapText, setCopiedRecapText] = useState(false);

  // 운영진 참가비·뒤풀이 N빵 정산 계산기 상태
  const [showSettlementCalc, setShowSettlementCalc] = useState(false);
  const [settleFieldCost, setSettleFieldCost] = useState('120000');
  const [settleDrinkCost, setSettleDrinkCost] = useState('0');
  const [settleLateFee, setSettleLateFee] = useState('2000');
  const [settlePartyTotal, setSettlePartyTotal] = useState('0');
  const [settleRoundUp100, setSettleRoundUp100] = useState(true);
  const [copiedSettleText, setCopiedSettleText] = useState(false);

  // 시즌(1월~12월) / 월간 어워드 결산 보드 상태
  const [awardMode, setAwardMode] = useState('season'); // 'season' | 'month'
  const [awardYear, setAwardYear] = useState(() => String(new Date().getFullYear()));
  const [awardMonth, setAwardMonth] = useState(() => String(new Date().getMonth() + 1).padStart(2, '0'));
  const [timerSeconds, setTimerSeconds] = useState(900); // 15분
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // --- 미니 포메이션 보드 상태 ---
  const [formations, setFormations] = useState({});
  const [tacticalArrows, setTacticalArrows] = useState({});
  const [arrowDrawModeTeam, setArrowDrawModeTeam] = useState(null);
  const [drawingArrow, setDrawingArrow] = useState(null);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [guideChecklist, setGuideChecklist] = useState({ shoes: false, water: false, uniform: false });
  const [showCalMenu, setShowCalMenu] = useState(false);
  const [expiringStarsOnly, setExpiringStarsOnly] = useState(false);
  const [showTradeSim, setShowTradeSim] = useState(false);
  const [tradePlayerA, setTradePlayerA] = useState('');
  const [tradePlayerB, setTradePlayerB] = useState('');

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
  const [customShareMessage, setCustomShareMessage] = useState('안녕하세요 총총FC 여러분!\n이번 경기 안내드립니다 ⚽');
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [guestForm, setGuestForm] = useState({ name: '', gender: '남성', inviter: '', level: 5 });
  const [showGuestsInList, setShowGuestsInList] = useState(false);

  const [filterGender, setFilterGender] = useState('all');
  const [sortConfig, setSortConfig] = useState({ key: 'dynamic_level', direction: 'desc' });

  const [isAdmin, setIsAdmin] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const socialLinks = { instagram: 'https://www.instagram.com/yonsei_gsa.fc?fqnt=MXBrM290ejZwcDNnZA==', youtube: '', kakao: '' };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const d = params.get('date');
      if (d) {
        setSelectedDate(d);
        setActiveTab('dashboard');
      }
      try {
        const dismissedVer = localStorage.getItem('chong2_update_dismissed');
        if (dismissedVer !== APP_UPDATE_VERSION) {
          setShowUpdateModal(true);
        }
        const savedNotice = localStorage.getItem('chong2_urgent_notice');
        if (savedNotice) {
          const parsed = JSON.parse(savedNotice);
          if (parsed && typeof parsed.text === 'string') setUrgentNotice(parsed);
        }
        const savedMyId = localStorage.getItem('chong2_my_player_id');
        if (savedMyId) setMyPlayerId(savedMyId);
        const savedPresets = localStorage.getItem('chong2_venue_presets');
        if (savedPresets) setVenuePresets(JSON.parse(savedPresets));
        const savedInsta = localStorage.getItem('chong2_insta_handle');
        if (savedInsta) setRecapInstaHandle(savedInsta);
      } catch (e) {}
    }
    const tickId = setInterval(() => setNowTick(Date.now()), 30000);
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
    return () => clearInterval(tickId);
  }, []);

  // 날짜별 전광판 라운드 기록 로드
  useEffect(() => {
    if (typeof window === 'undefined' || !selectedDate) return;
    try {
      const savedRounds = localStorage.getItem(`chong2_rounds_${selectedDate}`);
      setLiveRounds(savedRounds ? JSON.parse(savedRounds) : []);
      const savedBibs = localStorage.getItem(`chong2_bibs_${selectedDate}`);
      setTeamBibColors(savedBibs ? JSON.parse(savedBibs) : {});
      const savedSched = localStorage.getItem(`chong2_schedule_${selectedDate}`);
      setLiveSchedule(savedSched ? JSON.parse(savedSched) : []);
    } catch (e) {
      setLiveRounds([]);
      setTeamBibColors({});
      setLiveSchedule([]);
    }
    setLocalRosterStats({});
  }, [selectedDate]);

  const formatKakaoDate = (dateStr) => {
    if (!dateStr) return { m: '', d: '', day: '' };
    const dt = new Date(dateStr);
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    return { m: dt.getMonth() + 1, d: dt.getDate(), day: days[dt.getDay()] };
  };

  const getVoteTargetLabel = (value = voteGender) => {
    const { gender } = parseVoteSetting(value);
    if (gender === '남성') return '남성 선수만';
    if (gender === '여성') return '여성 선수만';
    return '전체 선수';
  };

  const isPlayerAllowedForVote = (player) => {
    const schedule = schedules.find(s => s.date === selectedDate);
    const { gender: restriction } = parseVoteSetting(schedule?.vote_gender || voteGender || 'all');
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
      const customIntro = customShareMessage.trim() || `안녕하세요 총총FC 여러분\n${match.m}월 ${match.d}일 경기 안내드립니다!`;
      return `[🏁 ${customTitle}]\n\n${customIntro}\n\n📅 일시\n${match.m}월 ${match.d}일 (${match.day}) ${matchTimeStart}~${matchTimeEnd} 경기\n\n⚽️ 구장위치\n${venueText}\n\n👥 투표 대상\n${voteTargetText}${partyText}\n\n💰 참가비:\n* 스타즈: 면제\n* 일반회원: 10,000원\n\n🏦 참가비는 '79422633613 카카오뱅크'로 입금 부탁드립니다.\n\n⏰ 마감: ${dead.m}월 ${dead.d}일 ${deadlineTime}까지\n\n* 일반회원은 입금완료 시 참석 확정입니다!`;
    }

    return `[🏁 총총 FC 풋살 모임 투표 안내‼️]\n\n안녕하세요 총총FC 여러분\n${match.m}월 ${match.d}일 경기 안내드립니다!\n\n📅 일시\n${match.m}월 ${match.d}일 (${match.day}) ${matchTimeStart}~${matchTimeEnd} 경기\n\n⚽️ 구장위치\n${venueText}\n\n👥 투표 대상\n${voteTargetText}${partyText}\n\n💰 참가비:\n* 스타즈: 면제\n* 일반회원: 10,000원\n\n🏦 참가비는 '79422633613 카카오뱅크'로 입금 부탁드립니다.\n\n⏰ 마감: ${dead.m}월 ${dead.d}일 ${deadlineTime}까지\n\n* 일반회원은 입금완료 시 참석 확정입니다!`;
  };

  const executeKakaoShare = () => {
    if (shareTemplate === '커스텀' && !customShareTitle.trim()) {
      return alert('커스텀 공지 제목을 입력해주세요.');
    }

    if (window.Kakao && window.Kakao.isInitialized()) {
      const magicLinkUrl = `${window.location.origin}${window.location.pathname}?date=${selectedDate}`;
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
      const parsedInit = parseMatchLocation(initialSchedule.location);
      setMatchLocationQuery(parsedInit.mapQuery);
      setMatchLocationDetail(parsedInit.detail);
      const parsedInitVote = parseVoteSetting(initialSchedule.vote_gender);
      setVoteGender(parsedInitVote.gender);
      setIsGuestDay(parsedInitVote.isGuestDay);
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
    const parsedSched = parseMatchLocation(schedule.location);
    setMatchLocationQuery(parsedSched.mapQuery);
    setMatchLocationDetail(parsedSched.detail);
    const parsedVote = parseVoteSetting(schedule.vote_gender);
    setVoteGender(parsedVote.gender);
    setIsGuestDay(parsedVote.isGuestDay);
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
      setMatchLocationQuery('');
      setMatchLocationDetail('');
      setVoteGender('all');
      setIsGuestDay(false);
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

    const normalizedLocation = formatMatchLocation(matchLocationQuery, matchLocationDetail);

    const { error } = await supabase.from('match_schedules').upsert({
      date: selectedDate,
      start_time: matchTimeStart,
      end_time: matchTimeEnd,
      location: normalizedLocation,
      vote_gender: formatVoteSetting(voteGender, isGuestDay),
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

  const clubTopCombos = useMemo(() => getClubTopCombos(players, records), [players, records]);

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
  useEffect(() => {
    if (!confirmLogout) return;
    const timer = setTimeout(() => setConfirmLogout(false), 3500);
    return () => clearTimeout(timer);
  }, [confirmLogout]);

  const handleLogout = async () => {
    if (!confirmLogout) {
      setConfirmLogout(true);
      return;
    }
    setConfirmLogout(false);
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch (e) {
      console.error('로그아웃 오류:', e);
    }
    try {
      [localStorage, sessionStorage].forEach(storage => {
        Object.keys(storage).forEach(k => {
          if (k.startsWith('sb-') && k.endsWith('-auth-token')) {
            storage.removeItem(k);
          }
        });
      });
    } catch (e) {}
    setIsAdmin(false);
    if (activeTab === 'attendance' || activeTab === 'members') {
      setActiveTab('dashboard');
    }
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
    const isRegularOrGuest = editForm.group === '일반' || editForm.group === '게스트';
    const payload = {
      name: (editForm.name || '').trim(),
      group: editForm.group,
      gender: editForm.gender,
      balance: Number(editForm.balance) || 0,
      passing: Number(editForm.passing) || 0,
      dribble: Number(editForm.dribble) || 0,
      shooting: Number(editForm.shooting) || 0,
      touch: Number(editForm.touch) || 0,
      stamina: Number(editForm.stamina) || 0,
      level,
      stars_type: isRegularOrGuest
        ? (editForm.group === '게스트' ? (editForm.stars_type || null) : null)
        : (editForm.stars_type || null),
      payment_date: isRegularOrGuest ? null : (editForm.payment_date || null),
      expire_date: isRegularOrGuest ? null : (editForm.expire_date || null)
    };
    if (!payload.name) return alert('이름을 입력해주세요.');
    const { error } = await supabase.from('players').update(payload).eq('id', editingId);
    if (error) {
      console.error('선수 수정 오류:', error);
      alert('저장에 실패했습니다: ' + (error.message || '오류가 발생했습니다.'));
      return;
    }
    alert('수정 완료');
    setEditingId(null);
    fetchData();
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

  const handleDownloadLineupImage = () => {
    const maxTeamInDB = records
      .filter(r => r.date === selectedDate)
      .reduce((max, r) => Math.max(max, r.team || 0), 0);
    const displayCount = Math.max(Number(teamCount) || 2, maxTeamInDB, 2);

    const teamsData = Array.from({ length: displayCount }).map((_, i) => {
      const teamNo = i + 1;
      const members = records
        .filter(r => r.date === selectedDate && r.team === teamNo)
        .map(r => {
          const p = players.find(pl => pl.id === r.player_id);
          if (!p) return null;
          return {
            name: p.name,
            gender: p.gender,
            group: p.group,
            level: calculateDynamicLevel(p, records, schedules, players)
          };
        })
        .filter(Boolean);
      const avg = members.length
        ? (members.reduce((acc, cur) => acc + cur.level, 0) / members.length).toFixed(2)
        : '0.00';
      const bib = getBibObj(teamBibColors[teamNo], teamNo);
      return { teamNo, members, avg, bibHex: bib.hex, bibLabel: bib.label };
    });

    if (teamsData.every(t => t.members.length === 0)) {
      return alert('팀 배정 완료 후 라인업 이미지를 저장할 수 있습니다.');
    }

    downloadLineupCardImage({
      date: selectedDate,
      location: matchLocation.trim() || '구장 미정',
      teamsData
    });
  };

  // 참가비 계좌 복사
  const handleCopyAccount = async () => {
    const accountText = '79422633613 카카오뱅크';
    try {
      await navigator.clipboard.writeText(accountText);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = accountText;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '0';
      ta.style.opacity = '0';
      ta.style.pointerEvents = 'none';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 2000);
  };

  // 긴급 공지 저장/삭제
  const handleSaveUrgentNotice = () => {
    const next = {
      text: noticeDraft.text.trim(),
      type: noticeDraft.type || 'info',
      updatedAt: new Date().toLocaleDateString('ko-KR')
    };
    setUrgentNotice(next);
    try {
      if (next.text) localStorage.setItem('chong2_urgent_notice', JSON.stringify(next));
      else localStorage.removeItem('chong2_urgent_notice');
    } catch (e) {}
    setShowNoticeEditor(false);
  };

  const handleClearUrgentNotice = () => {
    setUrgentNotice({ text: '', type: 'info', updatedAt: '' });
    try { localStorage.removeItem('chong2_urgent_notice'); } catch (e) {}
    setShowNoticeEditor(false);
  };

  // 실시간 카운트다운 포맷터
  const getCountdownInfo = (dateStr, timeStr) => {
    if (!dateStr || !timeStr) return null;
    const target = new Date(`${dateStr}T${timeStr}:00`).getTime();
    if (Number.isNaN(target)) return null;
    const diffMs = target - nowTick;
    if (diffMs <= 0) return { passed: true, label: '마감/시작됨', urgent: false };
    const totalMins = Math.floor(diffMs / 60000);
    const days = Math.floor(totalMins / (60 * 24));
    const hours = Math.floor((totalMins % (60 * 24)) / 60);
    const mins = totalMins % 60;
    const urgent = totalMins <= 180;
    if (days > 0) return { passed: false, label: `${days}일 ${hours}시간 남음`, urgent };
    if (hours > 0) return { passed: false, label: `${hours}시간 ${mins}분 남음`, urgent };
    return { passed: false, label: `${Math.max(1, mins)}분 남음`, urgent: true };
  };

  // 전광판 팀 로스터에서 선수별 +골 / +어시 즉시 기록
  const handleQuickRosterRecord = async (slot, teamNo, player, type) => {
    if (type === 'goal') {
      if (slot === 1) setScoreTeam1(prev => prev + 1);
      else setScoreTeam2(prev => prev + 1);
    }

    const rec = records.find(r => r.date === selectedDate && String(r.player_id) === String(player.id));
    if (isAdmin && linkLiveToDB && rec) {
      const payload = type === 'goal'
        ? { goals: Number(rec.goals || 0) + 1 }
        : { assists: Number(rec.assists || 0) + 1 };
      await supabase
        .from('match_records')
        .update(payload)
        .eq('date', selectedDate)
        .eq('player_id', rec.player_id);
      fetchData();
    } else {
      setLocalRosterStats(prev => {
        const cur = prev[player.id] || { goals: 0, assists: 0 };
        return {
          ...prev,
          [player.id]: {
            goals: cur.goals + (type === 'goal' ? 1 : 0),
            assists: cur.assists + (type === 'assist' ? 1 : 0)
          }
        };
      });
    }

    setLiveGoalEvents(prev => [
      {
        id: Date.now() + Math.random(),
        time: formatTime(timerSeconds),
        teamNo,
        type,
        scorerName: type === 'goal' ? player.name : null,
        assisterName: type === 'assist' ? player.name : null
      },
      ...prev
    ]);

    setLiveToast(
      type === 'goal'
        ? `⚽ TEAM ${teamNo} ${player.name} 득점 기록!`
        : `👟 TEAM ${teamNo} ${player.name} 어시스트 기록!`
    );
    setTimeout(() => setLiveToast(''), 2200);
  };

  // 전광판 현재 라운드 저장
  const handleSaveLiveRound = () => {
    const nextRoundNo = liveRounds.length + 1;
    const roundEntry = {
      id: Date.now(),
      round: nextRoundNo,
      teamA: liveTeamA,
      teamB: liveTeamB,
      scoreA: scoreTeam1,
      scoreB: scoreTeam2,
      events: liveGoalEvents.slice(0, 12),
      savedAt: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
    };
    const updated = [...liveRounds, roundEntry];
    setLiveRounds(updated);
    try {
      localStorage.setItem(`chong2_rounds_${selectedDate}`, JSON.stringify(updated));
    } catch (e) {}
    setScoreTeam1(0);
    setScoreTeam2(0);
    setLiveGoalEvents([]);
    if (liveSchedule.length > 0 && updated.length < liveSchedule.length) {
      const nextPair = liveSchedule[updated.length];
      if (nextPair && nextPair.length === 2) {
        setLiveTeamA(nextPair[0]);
        setLiveTeamB(nextPair[1]);
      }
    }
    setLiveToast(`🏁 ${nextRoundNo}R (TEAM ${liveTeamA} ${roundEntry.scoreA}:${roundEntry.scoreB} TEAM ${liveTeamB}) 저장 완료!`);
    setTimeout(() => setLiveToast(''), 2500);
  };

  // 풀리그 대진표 자동 생성
  const handleGenerateRoundRobin = () => {
    const pairs = generateRoundRobinSchedule(availableTeamsToday);
    setLiveSchedule(pairs);
    if (pairs.length > 0) {
      setLiveTeamA(pairs[0][0]);
      setLiveTeamB(pairs[0][1]);
    }
    try {
      localStorage.setItem(`chong2_schedule_${selectedDate}`, JSON.stringify(pairs));
    } catch (e) {}
    setLiveToast(`📋 ${availableTeamsToday.length}팀 풀리그 대진표 (${pairs.length}경기) 생성 완료!`);
    setTimeout(() => setLiveToast(''), 2500);
  };

  // 팀 조끼 색상 순환 변경
  const handleCycleTeamBib = (teamNo) => {
    const curId = teamBibColors[teamNo] || getDefaultBibId(teamNo);
    const curIdx = BIB_COLORS.findIndex(b => b.id === curId);
    const nextId = BIB_COLORS[(curIdx + 1) % BIB_COLORS.length].id;
    const updated = { ...teamBibColors, [teamNo]: nextId };
    setTeamBibColors(updated);
    try {
      localStorage.setItem(`chong2_bibs_${selectedDate}`, JSON.stringify(updated));
    } catch (e) {}
  };

  // 내 프로필 고정 저장
  const handleSelectMyPlayer = (pid) => {
    setMyPlayerId(pid);
    setEditingMyProfile(false);
    try {
      if (pid) localStorage.setItem('chong2_my_player_id', pid);
      else localStorage.removeItem('chong2_my_player_id');
    } catch (e) {}
  };

  // 구장 프리셋 저장/삭제
  const handleSaveVenuePreset = () => {
    const q = matchLocationQuery.trim();
    if (!q) return alert('먼저 지도 검색용 구장명/주소를 입력해주세요.');
    const d = matchLocationDetail.trim();
    const exists = venuePresets.some(v => v.mapQuery === q && v.detail === d);
    if (exists) return alert('이미 저장된 구장 프리셋입니다.');
    const updated = [{ id: Date.now(), mapQuery: q, detail: d }, ...venuePresets].slice(0, 8);
    setVenuePresets(updated);
    try {
      localStorage.setItem('chong2_venue_presets', JSON.stringify(updated));
    } catch (e) {}
  };

  const handleDeleteVenuePreset = (id) => {
    const updated = venuePresets.filter(v => v.id !== id);
    setVenuePresets(updated);
    try {
      localStorage.setItem('chong2_venue_presets', JSON.stringify(updated));
    } catch (e) {}
  };

  // 경기 종료 리캡 데이터 계산
  const getTodayRecapSummary = () => {
    const dayRecords = records.filter(r => r.date === selectedDate);
    let topScorer = null;
    let topAssister = null;
    dayRecords.forEach(r => {
      const p = players.find(pl => pl.id === r.player_id);
      if (!p) return;
      const g = Number(r.goals || 0);
      const a = Number(r.assists || 0);
      if (g > 0 && (!topScorer || g > topScorer.goals)) topScorer = { name: p.name, goals: g };
      if (a > 0 && (!topAssister || a > topAssister.assists)) topAssister = { name: p.name, assists: a };
    });
    const sched = schedules.find(s => s.date === selectedDate);
    return {
      date: selectedDate,
      location: sched?.location || matchLocation || '구장 미정',
      attendeeCount: dayRecords.length,
      scorer: topScorer,
      assister: topAssister
    };
  };

  const getRecapKakaoText = () => {
    const info = getTodayRecapSummary();
    const locLine = (info.location || '구장 미정').split('\n')[0];
    const lines = [
      `[🏁 총총 FC ${info.date} 경기 리캡]`,
      `🏟️ 구장: ${locLine} · 👥 총 ${info.attendeeCount}명 참석`,
      '',
      '🏆 오늘의 MVP',
      `🔥 득점왕: ${info.scorer ? `${info.scorer.name} (${info.scorer.goals}골)` : '기록 없음'}`,
      `👟 도움왕: ${info.assister ? `${info.assister.name} (${info.assister.assists}도움)` : '기록 없음'}`,
    ];
    if (liveStandings.length > 0) {
      lines.push('', '📊 팀 순위표');
      liveStandings.forEach((row, idx) => {
        const bib = getBibObj(teamBibColors[row.teamNo], row.teamNo);
        lines.push(`${idx + 1}위 TEAM ${row.teamNo}(${bib.label}) · ${row.wins}승 ${row.draws}무 ${row.losses}패 (${row.points}점)`);
      });
    }
    if (liveRounds.length > 0) {
      lines.push('', '⚽ 라운드별 스코어');
      liveRounds.forEach(r => {
        lines.push(`${r.round}R: TEAM ${r.teamA} ${r.scoreA} : ${r.scoreB} TEAM ${r.teamB}`);
      });
    }
    if (recapHighlightNote.trim()) {
      lines.push('', `💬 ${recapHighlightNote.trim()}`);
    }
    lines.push('', '오늘도 수고 많으셨습니다 총총 FC! 🔥');
    return lines.join('\n');
  };

  const handleCopyRecapText = async () => {
    const txt = getRecapKakaoText();
    try {
      await navigator.clipboard.writeText(txt);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedRecapText(true);
    setTimeout(() => setCopiedRecapText(false), 2000);
  };

  const handleDeleteLiveRound = (roundId) => {
    const updated = liveRounds.filter(r => r.id !== roundId).map((r, i) => ({ ...r, round: i + 1 }));
    setLiveRounds(updated);
    try {
      localStorage.setItem(`chong2_rounds_${selectedDate}`, JSON.stringify(updated));
    } catch (e) {}
  };

  // 전광판 '+' 클릭 → 실시간 득점/어시스트 기록 연동
  const handleLiveScorePlus = (slot) => {
    const teamNo = slot === 1 ? liveTeamA : liveTeamB;
    const teamMembers = records.filter(r => r.date === selectedDate && Number(r.team) === Number(teamNo));

    if (isAdmin && linkLiveToDB && teamMembers.length > 0) {
      setLiveScorerId('');
      setLiveAssisterId('');
      setLiveGoalModal({ open: true, slot, teamNo });
    } else {
      if (slot === 1) setScoreTeam1(prev => prev + 1);
      else setScoreTeam2(prev => prev + 1);
    }
  };

  const handleConfirmLiveGoal = async (scoreOnly = false) => {
    const { slot, teamNo } = liveGoalModal;
    if (slot === 1) setScoreTeam1(prev => prev + 1);
    else setScoreTeam2(prev => prev + 1);

    if (!scoreOnly && liveScorerId) {
      const scorerRec = records.find(r => r.date === selectedDate && String(r.player_id) === String(liveScorerId));
      const assisterRec = liveAssisterId
        ? records.find(r => r.date === selectedDate && String(r.player_id) === String(liveAssisterId))
        : null;

      const ops = [];
      if (scorerRec) {
        ops.push(
          supabase
            .from('match_records')
            .update({ goals: Number(scorerRec.goals || 0) + 1 })
            .eq('date', selectedDate)
            .eq('player_id', scorerRec.player_id)
        );
      }
      if (assisterRec && String(assisterRec.player_id) !== String(liveScorerId)) {
        ops.push(
          supabase
            .from('match_records')
            .update({ assists: Number(assisterRec.assists || 0) + 1 })
            .eq('date', selectedDate)
            .eq('player_id', assisterRec.player_id)
        );
      }
      if (ops.length > 0) {
        await Promise.all(ops);
        fetchData();
      }

      const scorerName = players.find(p => String(p.id) === String(liveScorerId))?.name || '선수';
      const assisterName = liveAssisterId
        ? players.find(p => String(p.id) === String(liveAssisterId))?.name
        : null;
      setLiveGoalEvents(prev => [
        {
          id: Date.now(),
          time: formatTime(timerSeconds),
          teamNo,
          scorerName,
          assisterName
        },
        ...prev
      ]);
    }

    setLiveGoalModal({ open: false, slot: 1, teamNo: 1 });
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

  const handleSwapTeamClick = async (player, teamNo) => {
    if (!isAdmin) return;
    if (!swapSource) {
      setSwapSource({ player, teamNo });
      return;
    }
    if (String(swapSource.player.id) === String(player.id)) {
      setSwapSource(null);
      return;
    }
    if (Number(swapSource.teamNo) === Number(teamNo)) {
      setSwapSource({ player, teamNo });
      return;
    }

    const [p1, t1] = [swapSource.player, swapSource.teamNo];
    const [p2, t2] = [player, teamNo];
    await Promise.all([
      supabase.from('match_records').update({ team: t2 }).eq('date', selectedDate).eq('player_id', p1.id),
      supabase.from('match_records').update({ team: t1 }).eq('date', selectedDate).eq('player_id', p2.id),
    ]);
    setSwapSource(null);
    fetchData();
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
    if (sortConfig.key !== colKey) return <span className="text-slate-400 ml-1">↕</span>;
    return sortConfig.direction === 'asc'
      ? <ChevronUp size={14} className="ml-0.5 inline text-blue-500" />
      : <ChevronDown size={14} className="ml-0.5 inline text-blue-500" />;
  };

  const rankingLists = useMemo(() => {
    const todayStr = getTodayDateString();
    const curYear = todayStr.slice(0, 4);
    const curMonth = todayStr.slice(0, 7);

    const filteredRecords = rankingPeriodFilter === 'year'
      ? records.filter(r => String(r.date).startsWith(curYear))
      : rankingPeriodFilter === 'month'
        ? records.filter(r => String(r.date).startsWith(curMonth))
        : records;

    const map = {};
    players.forEach(p => {
      if (p.group === '게스트') return;
      map[p.id] = {
        id: p.id, name: p.name, group: p.group, expire_date: p.expire_date,
        gender: p.gender, goals: 0, assists: 0, attendance: 0
      };
    });
    filteredRecords.forEach(r => {
      if (map[r.player_id]) {
        map[r.player_id].goals += Number(r.goals || 0);
        map[r.player_id].assists += Number(r.assists || 0);
        map[r.player_id].attendance += 1;
      }
    });

    const list = Object.values(map);
    return {
      maleGoals: list.filter(p => p.gender === '남성').sort((a, b) => b.goals - a.goals || b.attendance - a.attendance),
      femaleGoals: list.filter(p => p.gender === '여성').sort((a, b) => b.goals - a.goals || b.attendance - a.attendance),
      maleAssists: list.filter(p => p.gender === '남성').sort((a, b) => b.assists - a.assists || b.attendance - a.attendance),
      femaleAssists: list.filter(p => p.gender === '여성').sort((a, b) => b.assists - a.assists || b.attendance - a.attendance),
      maleAttendance: list.filter(p => p.gender === '남성').sort((a, b) => b.attendance - a.attendance || b.goals - a.goals),
      femaleAttendance: list.filter(p => p.gender === '여성').sort((a, b) => b.attendance - a.attendance || b.goals - a.goals),
    };
  }, [players, records, rankingPeriodFilter]);

  const RankingTable = ({ title, data, type }) => (
    <Card title={title} className="h-full" darkMode={darkMode}>
      <div className="space-y-1.5">
        {data.slice(0, 10).map((p, i) => (
          <div
            key={p.id || i}
            className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl transition-colors ${
              i === 0
                ? darkMode ? 'bg-amber-500/15 border border-amber-400/30' : 'bg-amber-50/80 border border-amber-200/70'
                : i === 1
                  ? darkMode ? 'bg-white/10 border border-white/15' : 'bg-slate-100/80 border border-slate-200/60'
                  : i === 2
                    ? darkMode ? 'bg-orange-500/10 border border-orange-400/25' : 'bg-orange-50/60 border border-orange-200/50'
                    : darkMode ? 'bg-white/5 hover:bg-white/10 border border-transparent' : 'bg-white/60 hover:bg-slate-50/90 border border-transparent'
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
                        : darkMode ? 'text-slate-400 bg-white/10' : 'text-slate-400 bg-slate-100'
                }`}
              >
                {i + 1}
              </span>
              <div className="truncate flex items-center gap-1">
                <PlayerName player={p} hideBadge={true} darkMode={darkMode} />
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
            <span className="font-bold text-sm text-blue-500 tabular-nums shrink-0 ml-2">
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

  const maxTeamsToday = Math.max(
    Number(teamCount) || 2,
    records.filter(r => r.date === selectedDate).reduce((max, r) => Math.max(max, r.team || 0), 0),
    2
  );

  // 선택된 날짜에 실제 배정된 팀 목록 (예: 4팀이면 [1, 2, 3, 4])
  const availableTeamsToday = useMemo(() => {
    const assigned = Array.from(
      new Set(
        records
          .filter(r => r.date === selectedDate && Number(r.team) > 0)
          .map(r => Number(r.team))
      )
    ).sort((a, b) => a - b);
    if (assigned.length >= 2) return assigned;
    return Array.from({ length: maxTeamsToday }, (_, i) => i + 1);
  }, [records, selectedDate, maxTeamsToday]);

  // 전광판 라운드 기반 실시간 승점표 집계
  const liveStandings = useMemo(() => {
    if (liveRounds.length === 0) return [];
    const table = {};
    const ensure = (tNo) => {
      if (!table[tNo]) {
        table[tNo] = { teamNo: tNo, played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, gd: 0, points: 0 };
      }
      return table[tNo];
    };
    liveRounds.forEach(r => {
      const a = ensure(Number(r.teamA));
      const b = ensure(Number(r.teamB));
      const sa = Number(r.scoreA || 0);
      const sb = Number(r.scoreB || 0);
      a.played += 1; b.played += 1;
      a.gf += sa; a.ga += sb;
      b.gf += sb; b.ga += sa;
      if (sa > sb) { a.wins += 1; a.points += 3; b.losses += 1; }
      else if (sb > sa) { b.wins += 1; b.points += 3; a.losses += 1; }
      else { a.draws += 1; b.draws += 1; a.points += 1; b.points += 1; }
    });
    return Object.values(table)
      .map(row => ({ ...row, gd: row.gf - row.ga }))
      .sort((a, b) => b.points - a.points || b.gd - a.gd || b.gf - a.gf);
  }, [liveRounds]);

  // 지난 경기 아카이브용 최근 날짜 목록
  const pastMatchDates = useMemo(() => {
    const todayStr = getTodayDateString();
    const dateSet = new Set();
    schedules.forEach(s => {
      if (s.is_completed || s.date < todayStr) dateSet.add(s.date);
    });
    records.forEach(r => {
      if (r.date && r.date < todayStr) dateSet.add(r.date);
    });
    return Array.from(dateSet).sort((a, b) => (a < b ? 1 : -1)).slice(0, 12);
  }, [schedules, records]);

  // 운영진 투표 관리 상단 입금/지각 요약
  const attendanceFeeSummary = useMemo(() => {
    const attendedPlayers = players.filter(p => tempAttendance.includes(p.id));
    const feeTargets = attendedPlayers.filter(p => p.group !== '스타즈');
    const paidCount = feeTargets.filter(p => checkStatusMap[p.id]?.paid).length;
    const lateCount = attendedPlayers.filter(p => checkStatusMap[p.id]?.late).length;
    return { total: attendedPlayers.length, feeTargets: feeTargets.length, paidCount, lateCount };
  }, [players, tempAttendance, checkStatusMap]);

  // 운영진 참가비·뒤풀이 N빵 정산 요약 계산
  const settlementSummary = useMemo(() => {
    const attendedPlayers = players.filter(p => tempAttendance.includes(p.id));
    const starsCount = attendedPlayers.filter(p => p.group === '스타즈').length;
    const regularCount = attendedPlayers.filter(p => p.group !== '스타즈' && p.group !== '게스트').length;
    const guestCount = attendedPlayers.filter(p => p.group === '게스트').length;
    const lateCount = attendedPlayers.filter(p => checkStatusMap[p.id]?.late).length;

    const matchFeeIncome = (regularCount + guestCount) * 10000;
    const lateFeeIncome = lateCount * (Number(settleLateFee) || 0);
    const totalIncome = matchFeeIncome + lateFeeIncome;
    const totalExpense = (Number(settleFieldCost) || 0) + (Number(settleDrinkCost) || 0);
    const netBalance = totalIncome - totalExpense;

    const sched = schedules.find(s => s.date === selectedDate);
    const matchPartyCount = records.filter(r => r.date === selectedDate && r.party_attendance).length;
    const onlyPartyCount = sched?.party_guests ? sched.party_guests.split(',').filter(Boolean).length : 0;
    const totalPartyCount = matchPartyCount + onlyPartyCount;
    const partyTotalNum = Number(settlePartyTotal) || 0;
    const rawPerPerson = totalPartyCount > 0 ? partyTotalNum / totalPartyCount : 0;
    const partyPerPerson = settleRoundUp100
      ? Math.ceil(rawPerPerson / 100) * 100
      : Math.round(rawPerPerson);

    return {
      totalAttendees: attendedPlayers.length,
      starsCount,
      regularCount,
      guestCount,
      lateCount,
      matchFeeIncome,
      lateFeeIncome,
      totalIncome,
      totalExpense,
      netBalance,
      totalPartyCount,
      partyTotalNum,
      partyPerPerson
    };
  }, [players, tempAttendance, checkStatusMap, settleFieldCost, settleDrinkCost, settleLateFee, settlePartyTotal, settleRoundUp100, schedules, selectedDate, records]);

  const handleCopySettlementText = async () => {
    const s = settlementSummary;
    const lines = [
      `[💰 총총 FC ${selectedDate} 정산 안내]`,
      `👥 참석: 총 ${s.totalAttendees}명 (스타즈 ${s.starsCount} · 일반 ${s.regularCount} · 게스트 ${s.guestCount}${s.lateCount > 0 ? ` · 지각 ${s.lateCount}` : ''})`,
      '',
      `📥 참가비 수입: ${s.totalIncome.toLocaleString()}원`,
      `📤 구장·음료 지출: ${s.totalExpense.toLocaleString()}원`,
      `📊 회비 차액: ${s.netBalance >= 0 ? '+' : ''}${s.netBalance.toLocaleString()}원`,
    ];
    if (s.partyTotalNum > 0 && s.totalPartyCount > 0) {
      lines.push(
        '',
        `🍻 뒷풀이 정산 (${s.totalPartyCount}명 N빵)`,
        `• 총액: ${s.partyTotalNum.toLocaleString()}원`,
        `• 1인당: ${s.partyPerPerson.toLocaleString()}원`
      );
    }
    lines.push('', "🏦 입금 계좌: '79422633613 카카오뱅크'");
    const txt = lines.join('\n');
    try {
      await navigator.clipboard.writeText(txt);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedSettleText(true);
    setTimeout(() => setCopiedSettleText(false), 2000);
  };

  // 포메이션 프리셋 1초 적용
  const applyFormationPreset = (teamNo, teamMembers, presetKey) => {
    const preset = FORMATION_PRESETS[presetKey];
    if (!preset) return;
    const nextPos = {};
    teamMembers.forEach((m, idx) => {
      const coord = preset.coords[idx] || { x: 20 + (idx % 4) * 18, y: 18 + Math.floor(idx / 4) * 20 };
      nextPos[m.id] = { x: coord.x, y: coord.y };
    });
    setFormations(prev => ({ ...prev, [teamNo]: nextPos }));
  };

  // 전술판 화살표 그리기 포인터 핸들러
  const getRelativePitchPct = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(2, Math.min(98, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(4, Math.min(96, ((e.clientY - rect.top) / rect.height) * 100));
    return { x, y };
  };

  const handlePitchPointerDown = (e, teamNo) => {
    if (arrowDrawModeTeam !== teamNo) return;
    const pt = getRelativePitchPct(e);
    setDrawingArrow({ teamNo, x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
  };

  const handlePitchPointerMove = (e, teamNo) => {
    if (!drawingArrow || drawingArrow.teamNo !== teamNo) return;
    const pt = getRelativePitchPct(e);
    setDrawingArrow(prev => (prev ? { ...prev, x2: pt.x, y2: pt.y } : null));
  };

  const handlePitchPointerUp = (teamNo) => {
    if (!drawingArrow || drawingArrow.teamNo !== teamNo) return;
    const dist = Math.hypot(drawingArrow.x2 - drawingArrow.x1, drawingArrow.y2 - drawingArrow.y1);
    if (dist >= 5) {
      const newArrow = { id: Date.now(), x1: drawingArrow.x1, y1: drawingArrow.y1, x2: drawingArrow.x2, y2: drawingArrow.y2 };
      setTacticalArrows(prev => ({
        ...prev,
        [teamNo]: [...(prev[teamNo] || []), newArrow]
      }));
    }
    setDrawingArrow(null);
  };

  // 총총 FC 클럽 레코드 (명예의 기네스북) 자동 집계
  const clubRecords = useMemo(() => {
    let maxSingleGoals = null;
    let maxSingleAssists = null;
    let maxSinglePoints = null;
    const dateCounts = {};
    const careerPts = {};

    records.forEach(r => {
      const p = players.find(pl => pl.id === r.player_id);
      if (r.date) dateCounts[r.date] = (dateCounts[r.date] || 0) + 1;
      if (!p || p.group === '게스트') return;

      const g = Number(r.goals || 0);
      const a = Number(r.assists || 0);
      const pts = g + a;

      if (g > 0 && (!maxSingleGoals || g > maxSingleGoals.value)) {
        maxSingleGoals = { name: p.name, value: g, date: r.date };
      }
      if (a > 0 && (!maxSingleAssists || a > maxSingleAssists.value)) {
        maxSingleAssists = { name: p.name, value: a, date: r.date };
      }
      if (pts > 0 && (!maxSinglePoints || pts > maxSinglePoints.value)) {
        maxSinglePoints = { name: p.name, value: pts, goals: g, assists: a, date: r.date };
      }

      if (!careerPts[p.id]) careerPts[p.id] = { name: p.name, goals: 0, assists: 0, value: 0 };
      careerPts[p.id].goals += g;
      careerPts[p.id].assists += a;
      careerPts[p.id].value += pts;
    });

    let biggestMatch = null;
    Object.entries(dateCounts).forEach(([date, count]) => {
      if (!biggestMatch || count > biggestMatch.value) biggestMatch = { date, value: count };
    });

    let allTimeTopPoints = null;
    Object.values(careerPts).forEach(item => {
      if (item.value > 0 && (!allTimeTopPoints || item.value > allTimeTopPoints.value)) {
        allTimeTopPoints = item;
      }
    });

    // 역대 최장 연속 출석 기록
    const allDatesSorted = Array.from(new Set(records.map(r => r.date).filter(Boolean))).sort();
    let longestStreak = null;
    players
      .filter(p => p.group !== '게스트')
      .forEach(p => {
        const attendedSet = new Set(records.filter(r => r.player_id === p.id).map(r => r.date));
        let cur = 0;
        let best = 0;
        allDatesSorted.forEach(d => {
          if (attendedSet.has(d)) {
            cur += 1;
            if (cur > best) best = cur;
          } else {
            cur = 0;
          }
        });
        if (best > 0 && (!longestStreak || best > longestStreak.value)) {
          longestStreak = { name: p.name, value: best };
        }
      });

    return {
      maxSingleGoals,
      maxSingleAssists,
      maxSinglePoints,
      longestStreak,
      biggestMatch,
      allTimeTopPoints
    };
  }, [records, players]);

  // 시즌(1월~12월) 연도 목록 & 어워드 결산 집계
  const availableSeasonYears = useMemo(() => {
    const set = new Set([String(new Date().getFullYear())]);
    records.forEach(r => { if (r.date && r.date.length >= 4) set.add(r.date.slice(0, 4)); });
    schedules.forEach(s => { if (s.date && s.date.length >= 4) set.add(s.date.slice(0, 4)); });
    return Array.from(set).sort((a, b) => (a < b ? 1 : -1));
  }, [records, schedules]);

  const seasonAwardData = useMemo(() => {
    const prefix = awardMode === 'season' ? `${awardYear}-` : `${awardYear}-${awardMonth}`;
    const periodLabel = awardMode === 'season' ? `${awardYear} 시즌` : `${awardYear}년 ${Number(awardMonth)}월`;
    const filtered = records.filter(r => r.date && String(r.date).startsWith(prefix));
    const matchDates = new Set(filtered.map(r => r.date));

    const stats = {};
    players.forEach(p => {
      if (p.group === '게스트') return;
      stats[p.id] = { id: p.id, name: p.name, goals: 0, assists: 0, attendance: 0 };
    });

    const teamGroups = {};
    filtered.forEach(r => {
      if (stats[r.player_id]) {
        stats[r.player_id].goals += Number(r.goals || 0);
        stats[r.player_id].assists += Number(r.assists || 0);
        stats[r.player_id].attendance += 1;
      }
      if (Number(r.team) > 0) {
        const key = `${r.date}_${r.team}`;
        if (!teamGroups[key]) teamGroups[key] = [];
        teamGroups[key].push(r.player_id);
      }
    });

    const arr = Object.values(stats).filter(p => p.attendance > 0);
    const topScorer = [...arr].sort((a, b) => b.goals - a.goals || b.attendance - a.attendance)[0];
    const topAssister = [...arr].sort((a, b) => b.assists - a.assists || b.attendance - a.attendance)[0];
    const topAttendance = [...arr].sort((a, b) => b.attendance - a.attendance || (b.goals + b.assists) - (a.goals + a.assists))[0];

    const minAttForMip = awardMode === 'season' ? 3 : 2;
    const mipCandidates = arr
      .filter(p => p.attendance >= Math.min(minAttForMip, Math.max(1, matchDates.size)))
      .map(p => ({ ...p, ppg: ((p.goals + p.assists) / p.attendance).toFixed(2) }))
      .sort((a, b) => Number(b.ppg) - Number(a.ppg) || (b.goals + b.assists) - (a.goals + a.assists));
    const mip = mipCandidates[0] && Number(mipCandidates[0].ppg) > 0 ? mipCandidates[0] : null;

    const duoCounts = {};
    Object.values(teamGroups).forEach(ids => {
      const uniq = Array.from(new Set(ids)).filter(id => stats[id]);
      for (let i = 0; i < uniq.length; i++) {
        for (let j = i + 1; j < uniq.length; j++) {
          const [a, b] = [uniq[i], uniq[j]].sort();
          const k = `${a}__${b}`;
          duoCounts[k] = (duoCounts[k] || 0) + 1;
        }
      }
    });
    let bestDuo = null;
    Object.entries(duoCounts).forEach(([k, count]) => {
      if (!bestDuo || count > bestDuo.count) {
        const [a, b] = k.split('__');
        if (stats[a] && stats[b]) {
          bestDuo = { nameA: stats[a].name, nameB: stats[b].name, count };
        }
      }
    });

    return {
      periodLabel,
      matchCount: matchDates.size,
      awards: {
        topScorer: topScorer && topScorer.goals > 0 ? topScorer : null,
        topAssister: topAssister && topAssister.assists > 0 ? topAssister : null,
        topAttendance: topAttendance || null,
        mip,
        bestDuo
      }
    };
  }, [records, players, awardMode, awardYear, awardMonth]);

  return (
    <div
      className={`min-h-screen font-sans relative pb-28 md:pb-16 transition-colors duration-300 selection:bg-blue-500/20 ${
        darkMode ? 'text-slate-100' : 'text-slate-800'
      }`}
      style={
        darkMode
          ? {
              backgroundColor: '#070B14',
              backgroundImage:
                'radial-gradient(circle at 15% 0%, rgba(37, 99, 235, 0.25), transparent 42%), radial-gradient(circle at 88% 10%, rgba(124, 58, 237, 0.22), transparent 40%), radial-gradient(circle at 50% 100%, rgba(16, 185, 129, 0.14), transparent 45%)'
            }
          : {
              backgroundColor: '#EFF3F9',
              backgroundImage:
                'radial-gradient(circle at 12% 0%, rgba(147, 197, 253, 0.35), transparent 42%), radial-gradient(circle at 88% 8%, rgba(196, 181, 253, 0.28), transparent 40%), radial-gradient(circle at 50% 100%, rgba(167, 243, 208, 0.22), transparent 45%)'
            }
      }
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
      <div
        className={`hidden xl:flex flex-col gap-2.5 fixed right-7 top-1/2 -translate-y-1/2 z-30 backdrop-blur-2xl border p-2 rounded-full ${
          darkMode
            ? 'bg-slate-900/70 border-white/15 shadow-[0_8px_28px_rgba(0,0,0,0.4)]'
            : 'bg-white/65 border-white/80 shadow-[0_8px_28px_rgba(15,23,42,0.08)]'
        }`}
      >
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
      <header
        className={`sticky top-0 z-40 backdrop-blur-2xl border-b transition-colors ${
          darkMode
            ? 'bg-slate-950/70 border-white/10 shadow-[0_4px_24px_rgba(0,0,0,0.35)]'
            : 'bg-white/65 border-white/75 shadow-[0_4px_24px_rgba(15,23,42,0.04)]'
        }`}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex justify-between items-center gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setActiveTab('dashboard')} className="flex items-center gap-2.5 group">
              <span className="w-9 h-9 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-[0_6px_16px_rgba(37,99,235,0.3)] group-hover:scale-105 transition-transform">
                <Activity size={18} />
              </span>
              <span className={`text-lg font-extrabold tracking-tight whitespace-nowrap ${theme.textTitle}`}>
                총총 FC
              </span>
            </button>

            <div className={`hidden sm:flex items-center gap-1.5 pl-3 border-l ${theme.divider}`}>
              {socialLinks.instagram && (
                <a
                  href={socialLinks.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full hover:bg-slate-500/15 flex items-center justify-center text-slate-400 hover:text-pink-500 transition-colors"
                >
                  <Instagram size={16} />
                </a>
              )}
              {socialLinks.youtube && (
                <a
                  href={socialLinks.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full hover:bg-slate-500/15 flex items-center justify-center text-slate-400 hover:text-red-500 transition-colors"
                >
                  <Youtube size={16} />
                </a>
              )}
              {socialLinks.kakao && (
                <a
                  href={socialLinks.kakao}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full hover:bg-slate-500/15 flex items-center justify-center text-slate-400 hover:text-amber-500 transition-colors"
                >
                  <MessageCircle size={16} />
                </a>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowUpdateModal(true)}
              className={`w-9 h-9 rounded-full border flex items-center justify-center shadow-sm transition-all active:scale-95 shrink-0 ${
                darkMode
                  ? 'bg-slate-800/80 border-white/15 text-blue-400 hover:bg-slate-800'
                  : 'bg-white/80 border-slate-200/70 text-blue-600 hover:bg-white'
              }`}
              title="업데이트 공지 보기"
            >
              <Sparkles size={15} />
            </button>

            <button
              onClick={toggleDarkMode}
              className={`w-9 h-9 rounded-full border flex items-center justify-center shadow-sm transition-all active:scale-95 shrink-0 ${
                darkMode
                  ? 'bg-slate-800/80 border-white/15 text-amber-300 hover:bg-slate-800'
                  : 'bg-white/80 border-slate-200/70 text-slate-600 hover:bg-white'
              }`}
              title={darkMode ? '라이트 모드로 전환' : '다크 리퀴드 글라스 모드로 전환'}
            >
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {isAdmin ? (
              <button
                type="button"
                onClick={handleLogout}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                  confirmLogout
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-rose-500/15 text-rose-500 hover:bg-rose-500/25'
                }`}
              >
                <LogOut size={14} />
                {confirmLogout ? '한 번 더 탭' : (<><span className="hidden sm:inline">운영진 </span>로그아웃</>)}
              </button>
            ) : (
              <button
                onClick={() => setShowLoginModal(true)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                  darkMode
                    ? 'bg-white/10 hover:bg-white/15 text-slate-100'
                    : 'bg-slate-900/5 hover:bg-slate-900/10 text-slate-700'
                }`}
              >
                <LogIn size={14} />
                <span className="hidden sm:inline">운영진 </span>로그인
              </button>
            )}
            <button
              onClick={fetchData}
              className={`w-9 h-9 rounded-full border flex items-center justify-center shadow-sm transition-all active:scale-95 shrink-0 ${
                darkMode
                  ? 'bg-slate-800/80 border-white/15 text-slate-200 hover:bg-slate-800'
                  : 'bg-white/80 border-slate-200/70 text-slate-600 hover:bg-white'
              }`}
              title="새로고침"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin text-blue-500' : ''} />
            </button>
          </div>
        </div>
      </header>

      {/* 데스크톱 플로팅 세그먼트 네비게이션 */}
      <div className="hidden md:flex justify-center sticky top-[72px] z-30 px-4 pt-3 pb-1 pointer-events-none">
        <nav
          className={`pointer-events-auto inline-flex items-center gap-1 backdrop-blur-2xl border rounded-full p-1.5 ${
            darkMode
              ? 'bg-slate-900/80 border-white/15 shadow-[0_10px_30px_rgba(0,0,0,0.45)]'
              : 'bg-white/75 border-white/80 shadow-[0_8px_28px_rgba(15,23,42,0.08)] ring-1 ring-slate-900/5'
          }`}
        >
          {navTabs.map(tab => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                  active
                    ? darkMode ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-900 text-white shadow-sm'
                    : darkMode ? 'text-slate-300 hover:text-white hover:bg-white/10' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-900/5'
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
      <nav
        className={`md:hidden fixed bottom-3.5 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-lg z-40 backdrop-blur-2xl border rounded-full p-1.5 overflow-x-auto ${
          darkMode
            ? 'bg-slate-900/90 border-white/15 shadow-[0_14px_38px_rgba(0,0,0,0.55)]'
            : 'bg-white/80 border-white/90 shadow-[0_14px_38px_rgba(15,23,42,0.14)] ring-1 ring-slate-900/5'
        }`}
      >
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
                    : darkMode ? 'text-slate-400 hover:text-slate-100' : 'text-slate-500 hover:text-slate-800'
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
            {/* 홈 상단 긴급 공지 배너 */}
            {(urgentNotice.text || isAdmin) && (
              <div>
                {urgentNotice.text ? (
                  <div
                    className={`backdrop-blur-xl border rounded-[22px] px-4 py-3.5 flex items-start justify-between gap-3 ${
                      urgentNotice.type === 'urgent'
                        ? darkMode
                          ? 'bg-rose-500/15 border-rose-400/35 text-rose-200'
                          : 'bg-rose-50/90 border-rose-200 text-rose-800'
                        : urgentNotice.type === 'warning'
                          ? darkMode
                            ? 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                            : 'bg-amber-50/90 border-amber-200 text-amber-900'
                          : darkMode
                            ? 'bg-blue-500/15 border-blue-400/35 text-blue-200'
                            : 'bg-blue-50/90 border-blue-200 text-blue-900'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="mt-0.5 shrink-0">
                        <Megaphone size={17} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/10">
                            {urgentNotice.type === 'urgent' ? '긴급 공지' : urgentNotice.type === 'warning' ? '안내 주의' : '클럽 공지'}
                          </span>
                          {urgentNotice.updatedAt && (
                            <span className="text-[11px] opacity-70">{urgentNotice.updatedAt}</span>
                          )}
                        </div>
                        <p className="text-sm font-bold mt-1 whitespace-pre-line break-words">{urgentNotice.text}</p>
                      </div>
                    </div>
                    {isAdmin && (
                      <button
                        onClick={() => {
                          setNoticeDraft({ text: urgentNotice.text, type: urgentNotice.type });
                          setShowNoticeEditor(prev => !prev);
                        }}
                        className="shrink-0 text-xs font-bold px-2.5 py-1 rounded-full bg-black/10 hover:bg-black/20 transition-colors"
                      >
                        수정
                      </button>
                    )}
                  </div>
                ) : (
                  isAdmin && !showNoticeEditor && (
                    <div className="flex justify-end">
                      <button
                        onClick={() => {
                          setNoticeDraft({ text: '', type: 'info' });
                          setShowNoticeEditor(true);
                        }}
                        className={`inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-full border transition-colors ${
                          darkMode
                            ? 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                            : 'bg-white/75 border-slate-200/80 text-slate-600 hover:bg-white'
                        }`}
                      >
                        <Megaphone size={13} /> 홈 긴급 공지 등록
                      </button>
                    </div>
                  )
                )}

                {isAdmin && showNoticeEditor && (
                  <div className={`${theme.card} p-4 mt-2.5 space-y-3`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-extrabold ${theme.textTitle} flex items-center gap-1.5`}>
                        <Megaphone size={14} className="text-blue-500" /> 홈 상단 공지 배너 설정
                      </span>
                      <div className="flex gap-1">
                        {[
                          { id: 'info', label: '일반' },
                          { id: 'warning', label: '주의' },
                          { id: 'urgent', label: '긴급' }
                        ].map(opt => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setNoticeDraft(prev => ({ ...prev, type: opt.id }))}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                              noticeDraft.type === opt.id
                                ? opt.id === 'urgent'
                                  ? 'bg-rose-500 text-white'
                                  : opt.id === 'warning'
                                    ? 'bg-amber-500 text-white'
                                    : 'bg-blue-600 text-white'
                                : darkMode ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      value={noticeDraft.text}
                      onChange={e => setNoticeDraft(prev => ({ ...prev, text: e.target.value }))}
                      placeholder="예: 우천으로 인해 오늘 경기는 실내 B구장으로 변경되었습니다!"
                      className={`${theme.input} w-full`}
                    />
                    <div className="flex justify-end gap-2">
                      {urgentNotice.text && (
                        <button
                          type="button"
                          onClick={handleClearUrgentNotice}
                          className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-rose-500/15 text-rose-500 hover:bg-rose-500/25"
                        >
                          배너 삭제
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowNoticeEditor(false)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${darkMode ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'}`}
                      >
                        취소
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveUrgentNotice}
                        className="px-4 py-1.5 rounded-full text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        공지 게시
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
            {previousGameMVPs && (
              <div
                className={`backdrop-blur-xl border rounded-[24px] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  darkMode
                    ? 'bg-blue-500/10 border-blue-400/20'
                    : 'bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-purple-500/10 border-white/80 shadow-[0_6px_24px_rgba(37,99,235,0.06)]'
                }`}
              >
                <span className="text-xs font-bold text-blue-500 flex items-center gap-1.5">
                  🎉 {formatDateUI(previousGameMVPs.date)} 경기 최고의 활약
                </span>
                <div className="flex flex-wrap gap-2.5 text-sm">
                  <span className={`px-3 py-1 rounded-full border font-medium ${darkMode ? 'bg-slate-900/70 border-white/10 text-slate-200' : 'bg-white/75 border-white/80 text-slate-700'}`}>
                    🔥 득점왕 <strong className={theme.textTitle}>{previousGameMVPs.topScorer.name}</strong> ({previousGameMVPs.topScorer.goals}골)
                  </span>
                  <span className={`px-3 py-1 rounded-full border font-medium ${darkMode ? 'bg-slate-900/70 border-white/10 text-slate-200' : 'bg-white/75 border-white/80 text-slate-700'}`}>
                    👟 도움왕 <strong className={theme.textTitle}>{previousGameMVPs.topAssist.name}</strong> ({previousGameMVPs.topAssist.assists}도움)
                  </span>
                </div>
              </div>
            )}

            {/* 내 프로필 고정 마이 위젯 */}
            {(() => {
              const myPlayer = players.find(p => String(p.id) === String(myPlayerId));
              if (!myPlayer || editingMyProfile) {
                return (
                  <div className={`${theme.card} px-4 py-3.5 flex flex-wrap items-center justify-between gap-2.5`}>
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-8 rounded-full bg-indigo-500/15 text-indigo-500 flex items-center justify-center shrink-0">
                        <UserCheck size={15} />
                      </span>
                      <div>
                        <p className={`text-xs font-extrabold ${theme.textTitle}`}>내 프로필 고정하기</p>
                        <p className={`text-[11px] ${theme.textSub}`}>홈에서 내 기록을 바로 보고, 투표 창 맨 위에 고정돼요</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={myPlayerId}
                        onChange={e => handleSelectMyPlayer(e.target.value)}
                        className={`${theme.input} py-1.5 text-xs font-bold`}
                      >
                        <option value="">선수 선택...</option>
                        {players
                          .filter(p => p.group !== '게스트')
                          .sort((a, b) => a.name.localeCompare(b.name, 'ko'))
                          .map(p => (
                            <option key={p.id} value={p.id}>{p.name} ({p.gender})</option>
                          ))}
                      </select>
                      {editingMyProfile && (
                        <button
                          type="button"
                          onClick={() => setEditingMyProfile(false)}
                          className={`px-2.5 py-1.5 rounded-full text-xs font-bold ${darkMode ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'}`}
                        >
                          닫기
                        </button>
                      )}
                    </div>
                  </div>
                );
              }

              const myRecs = records.filter(r => r.player_id === myPlayer.id);
              const myAtt = myRecs.length;
              const myGoals = myRecs.reduce((s, r) => s + Number(r.goals || 0), 0);
              const myAssists = myRecs.reduce((s, r) => s + Number(r.assists || 0), 0);
              const myStreak = typeof getConsecutiveStreak === 'function' ? getConsecutiveStreak(myPlayer.id, records, schedules) : 0;
              const myDynLv = calculateDynamicLevel(myPlayer, records, schedules, players);
              const nextGoalMilestone = [1, 5, 10, 20, 30, 50].find(m => m > myGoals);
              const nextAttMilestone = [5, 10, 20, 30, 50].find(m => m > myAtt);
              const nextHint = nextGoalMilestone && (nextGoalMilestone - myGoals) <= 3
                ? `다음 득점 업적(${nextGoalMilestone}골)까지 ${nextGoalMilestone - myGoals}골!`
                : nextAttMilestone
                  ? `다음 출석 업적(${nextAttMilestone}회)까지 ${nextAttMilestone - myAtt}경기!`
                  : '레전드 기록 달성 중 🏆';

              return (
                <div className={`${theme.card} p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-black text-base flex items-center justify-center shrink-0 shadow-sm">
                      {myPlayer.name.slice(0, 1)}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-sm sm:text-base font-extrabold ${theme.textTitle}`}>{myPlayer.name}</span>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-500 tabular-nums">
                          Lv.{myDynLv}
                        </span>
                        {myStreak >= 2 && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500">
                            🔥 {myStreak}연속 출석
                          </span>
                        )}
                        {(() => {
                          if (myPlayer.group !== '스타즈') return null;
                          const myDday = getDday(myPlayer.expire_date);
                          if (myDday === null || myDday > 14) return null;
                          return (
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-500 animate-pulse">
                              ⚠️ {myDday < 0 ? '스타즈 만료됨' : myDday === 0 ? '스타즈 오늘 만료' : `스타즈 만료 D-${myDday}`}
                            </span>
                          );
                        })()}
                      </div>
                      <p className={`text-xs ${theme.textSub} mt-0.5`}>
                        출석 <strong className={theme.textTitle}>{myAtt}</strong>회 · ⚽ <strong className={theme.textTitle}>{myGoals}</strong>골 · 👟 <strong className={theme.textTitle}>{myAssists}</strong>도움 · <span className="text-indigo-500 font-semibold">{nextHint}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDetailPlayer(myPlayer)}
                      className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all active:scale-95"
                    >
                      내 카드 보기
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingMyProfile(true)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold ${darkMode ? 'bg-white/10 hover:bg-white/15 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'}`}
                    >
                      변경
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* 다가오는 경기 히어로 글래스 카드 */}
            <section className={`${theme.card} p-6 sm:p-7 relative overflow-hidden`}>
              <div
                className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full opacity-35 blur-3xl"
                style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.5), transparent 70%)' }}
              />
              <div className="relative flex flex-wrap items-center justify-between gap-2 mb-5">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-blue-500">Next Match</p>
                    <button
                      type="button"
                      onClick={() => setShowGuideModal(true)}
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border transition-colors ${
                        darkMode
                          ? 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-200'
                          : 'bg-white/80 hover:bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      📘 신입·게스트 가이드
                    </button>
                  </div>
                  <h2 className={`text-2xl font-extrabold tracking-tight ${theme.textTitle}`}>다가오는 경기</h2>
                </div>
                {upcomingMatch && (() => {
                  const isVoteClosed = new Date() > new Date(`${upcomingMatch.deadline_date}T${upcomingMatch.deadline_time}:00`);
                  return (
                    <span
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold ${
                        isVoteClosed
                          ? darkMode ? 'bg-white/10 text-slate-300' : 'bg-slate-200/80 text-slate-600'
                          : 'bg-rose-500/15 text-rose-500 ring-1 ring-rose-500/25'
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
                    <div className={`${theme.subcard} p-4 flex items-start gap-3`}>
                      <span className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center shrink-0">
                        <Calendar size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className={`text-[11px] font-semibold ${theme.textSub}`}>경기 일시</p>
                        <p className={`text-sm font-bold ${theme.textTitle} mt-0.5`}>
                          {formatDateUI(upcomingMatch.date, `${upcomingMatch.start_time} ~ ${upcomingMatch.end_time}`)}
                        </p>
                      </div>
                    </div>

                    <div className={`${theme.subcard} p-4 flex items-start gap-3`}>
                      <span className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                        <MapPin size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={`text-[11px] font-semibold ${theme.textSub}`}>구장 위치</p>
                        {(() => {
                          const { mapQuery, detail } = parseMatchLocation(upcomingMatch.location);
                          return (
                            <>
                              <p className={`text-sm font-bold ${theme.textTitle} mt-0.5`}>
                                {mapQuery || '미정'}
                              </p>
                              {detail && (
                                <p className={`text-xs ${theme.textSub} mt-0.5 whitespace-pre-line`}>
                                  {detail}
                                </p>
                              )}
                              {mapQuery && (
                                <div className="flex flex-wrap gap-1.5 mt-2">
                                  <a
                                    href={`https://map.kakao.com/link/search/${encodeURIComponent(mapQuery)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FEE500]/90 hover:bg-[#FEE500] text-[#191919] transition-colors"
                                  >
                                    카카오맵 <ExternalLink size={10} />
                                  </a>
                                  <a
                                    href={`https://map.naver.com/p/search/${encodeURIComponent(mapQuery)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white transition-colors"
                                  >
                                    네이버지도 <ExternalLink size={10} />
                                  </a>
                                  <a
                                    href={`https://search.naver.com/search.naver?query=${encodeURIComponent(extractWeatherQuery(upcomingMatch.location))}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-sky-500/15 hover:bg-sky-500/25 text-sky-500 transition-colors"
                                  >
                                    🌤️ 날씨 <ExternalLink size={10} />
                                  </a>
                                </div>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </div>

                    <div className={`${theme.subcard} p-4 flex items-start gap-3`}>
                      <span className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center shrink-0">
                        <Users size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className={`text-[11px] font-semibold ${theme.textSub}`}>투표 대상</p>
                        <p className="text-sm font-bold text-indigo-500 mt-0.5">
                          {getVoteTargetLabel(upcomingMatch.vote_gender || 'all')}
                        </p>
                        {parseVoteSetting(upcomingMatch.vote_gender).isGuestDay && (
                          <span className="inline-block mt-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500">
                            🎉 게스트 초청 데이
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 현재 투표 현황 박스 */}
                  <div className={`rounded-2xl p-5 text-center border ${
                    darkMode
                      ? 'bg-blue-500/10 border-blue-400/20'
                      : 'bg-gradient-to-br from-blue-50/80 to-indigo-50/70 border-blue-200/60'
                  }`}>
                    <p className={`text-sm font-semibold ${theme.textSub}`}>
                      현재 <strong className="text-blue-500 text-3xl font-black mx-1 tabular-nums">{records.filter(r => r.date === upcomingMatch.date).length}</strong>명 투표 완료
                    </p>

                    {upcomingMatch.has_party && (
                      <div className={`mt-4 pt-4 border-t ${darkMode ? 'border-white/10' : 'border-blue-200/60'}`}>
                        <p className="text-sm font-bold text-purple-500 flex justify-center items-center gap-1.5">
                          🍻 뒷풀이 · {upcomingMatch.party_location || '장소 추후 공지'}
                        </p>
                        {(() => {
                          const matchPartyCount = records.filter(r => r.date === upcomingMatch.date && r.party_attendance).length;
                          const onlyPartyCount = upcomingMatch.party_guests ? upcomingMatch.party_guests.split(',').filter(Boolean).length : 0;
                          const totalPartyCount = matchPartyCount + onlyPartyCount;
                          return (
                            <div className="flex flex-col items-center mt-1.5">
                              <p className={`text-xs ${theme.textSub}`}>
                                현재 <span className="font-bold text-purple-500 text-sm">{totalPartyCount}</span>명 참석 예정
                                {onlyPartyCount > 0 && ` (경기 ${matchPartyCount}명 + 뒷풀이만 ${onlyPartyCount}명)`}
                              </p>
                              <button
                                onClick={() => setShowPartyListModal(true)}
                                className={`mt-2.5 text-xs px-4 py-1.5 rounded-full font-bold shadow-sm border transition-all ${
                                  darkMode
                                    ? 'bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border-purple-400/30'
                                    : 'bg-white/90 hover:bg-white text-purple-700 border-purple-200/80'
                                }`}
                              >
                                참석 명단 보기
                              </button>
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>

                  {/* 실시간 카운트다운 + 참가비 계좌 복사 원클릭 바 */}
                  {(() => {
                    const voteCd = getCountdownInfo(upcomingMatch.deadline_date, upcomingMatch.deadline_time);
                    const matchCd = getCountdownInfo(upcomingMatch.date, upcomingMatch.start_time);
                    return (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {voteCd && (
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1 rounded-full ${
                                voteCd.passed
                                  ? darkMode ? 'bg-white/10 text-slate-400' : 'bg-slate-200/80 text-slate-600'
                                  : voteCd.urgent
                                    ? 'bg-rose-500/15 text-rose-500 ring-1 ring-rose-500/30'
                                    : 'bg-blue-500/15 text-blue-500'
                              }`}
                            >
                              <Clock size={12} /> {voteCd.passed ? '투표 마감됨' : `투표 마감 ${voteCd.label}`}
                            </span>
                          )}
                          {matchCd && !matchCd.passed && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-500">
                              ⚽ 경기 시작 {matchCd.label}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={handleCopyAccount}
                            className={`inline-flex items-center justify-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-full border min-w-[196px] whitespace-nowrap transition-colors ${
                              copiedAccount
                                ? 'bg-emerald-500 text-white border-emerald-500'
                                : darkMode
                                  ? 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-200'
                                  : 'bg-white/90 hover:bg-white border-slate-200 text-slate-700 shadow-sm'
                            }`}
                          >
                            {copiedAccount ? <Check size={13} className="shrink-0" /> : <Copy size={13} className="shrink-0" />}
                            <span>{copiedAccount ? '계좌 복사 완료!' : '참가비 계좌 복사 (카카오뱅크)'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setShowCalMenu(prev => !prev)}
                            className={`inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-full border whitespace-nowrap transition-colors ${
                              showCalMenu
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : darkMode
                                  ? 'bg-indigo-500/20 hover:bg-indigo-500/30 border-indigo-400/30 text-indigo-300'
                                  : 'bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-700'
                            }`}
                          >
                            <Calendar size={13} /> 캘린더 등록 {showCalMenu ? '▲' : '▼'}
                          </button>
                        </div>

                        {showCalMenu && (
                          <div className={`w-full mt-1 p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2 ${
                            darkMode ? 'bg-white/5 border-white/10' : 'bg-indigo-50/60 border-indigo-200/70'
                          }`}>
                            <span className={`text-[11px] font-semibold ${theme.textSub}`}>
                              사용 중인 캘린더 앱을 선택하세요
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              <a
                                href={getGoogleCalendarUrl(upcomingMatch)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
                              >
                                구글 캘린더 바로 등록 <ExternalLink size={11} />
                              </a>
                              <button
                                type="button"
                                onClick={() => downloadMatchICS(upcomingMatch)}
                                className={`inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-full border ${
                                  darkMode
                                    ? 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-200'
                                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                                }`}
                              >
                                아이폰·기본 캘린더 (.ics 저장)
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <p className="text-xs font-semibold text-rose-500 flex items-center gap-1.5">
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
                  <p className={`${theme.textSub} font-bold text-base mb-1`}>아직 등록된 일정이 없습니다</p>
                  <p className="text-slate-400 text-sm">운영진이 다음 경기 일정을 조율 중입니다.</p>
                </div>
              )}
            </section>

            {/* 다음 경기 예정 */}
            <div className={`backdrop-blur-xl border rounded-[24px] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
              darkMode ? 'bg-slate-900/45 border-white/10' : 'bg-white/50 border-white/75'
            }`}>
              <div className={`flex items-center gap-2 ${theme.textSub} font-bold text-sm`}>
                <span>🔜 다음 경기 예정</span>
              </div>
              {nextUpcomingMatch ? (
                <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-sm ${theme.textSub}`}>
                  <span className={`font-semibold ${theme.textTitle}`}>📅 {formatDateUI(nextUpcomingMatch.date)}</span>
                  <span className="whitespace-pre-line">🏟️ {nextUpcomingMatch.location || '미정'}</span>
                  <span className="text-xs font-bold text-indigo-500 bg-indigo-500/15 px-2.5 py-0.5 rounded-full">
                    {getVoteTargetLabel(nextUpcomingMatch.vote_gender || 'all')}
                  </span>
                </div>
              ) : (
                <span className="text-sm text-slate-400 font-medium">일정 미정</span>
              )}
            </div>

            {/* 명예의 전당 */}
            <Card title="🏆 명예의 전당" subtitle="정식 회원 누적 TOP 3" darkMode={darkMode}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className={`${theme.subcard} p-4`}>
                  <h3 className={`text-xs font-bold ${theme.textSub} mb-3`}>⚽ 누적 득점 순위</h3>
                  <ul className="space-y-2">
                    {getRankings(allTimePlayersArray, 'goals').slice(0, 3).map((player, index) => (
                      <li key={player.id} className={`flex justify-between items-center px-3.5 py-2.5 rounded-xl border ${
                        darkMode ? 'bg-slate-900/70 border-white/10' : 'bg-white/90 border-slate-200/60'
                      }`}>
                        <span className={`flex items-center gap-2 font-bold ${theme.textTitle} text-sm`}>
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
                        <span className="font-extrabold text-blue-500 text-sm tabular-nums">{player.goals}골</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={`${theme.subcard} p-4`}>
                  <h3 className={`text-xs font-bold ${theme.textSub} mb-3`}>👟 누적 도움 순위</h3>
                  <ul className="space-y-2">
                    {getRankings(allTimePlayersArray, 'assists').slice(0, 3).map((player, index) => (
                      <li key={player.id} className={`flex justify-between items-center px-3.5 py-2.5 rounded-xl border ${
                        darkMode ? 'bg-slate-900/70 border-white/10' : 'bg-white/90 border-slate-200/60'
                      }`}>
                        <span className={`flex items-center gap-2 font-bold ${theme.textTitle} text-sm`}>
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
                        <span className="font-extrabold text-emerald-500 text-sm tabular-nums">{player.assists}개</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* --- 실전 전광판 탭 (모바일 최적화 + 팀별 로스터 득점/어시 + 라운드 기록기) --- */}
        {activeTab === 'live_board' && (() => {
          const teamARoster = records
            .filter(r => r.date === selectedDate && Number(r.team) === Number(liveTeamA))
            .map(r => {
              const p = players.find(pl => pl.id === r.player_id);
              return p ? { ...p, recGoals: Number(r.goals || 0), recAssists: Number(r.assists || 0) } : null;
            })
            .filter(Boolean);

          const teamBRoster = records
            .filter(r => r.date === selectedDate && Number(r.team) === Number(liveTeamB))
            .map(r => {
              const p = players.find(pl => pl.id === r.player_id);
              return p ? { ...p, recGoals: Number(r.goals || 0), recAssists: Number(r.assists || 0) } : null;
            })
            .filter(Boolean);

          return (
            <div className="space-y-4">
              <div
                className="text-white p-4 sm:p-8 rounded-[28px] sm:rounded-[32px] shadow-[0_24px_60px_rgba(15,23,42,0.35)] border border-white/15 flex flex-col items-center relative overflow-hidden"
                style={{
                  background: 'linear-gradient(145deg, #0f172a 0%, #111827 55%, #1e1b4b 100%)'
                }}
              >
                <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-4">
                  <span className="text-[11px] sm:text-xs font-bold tracking-wider uppercase text-slate-300 bg-white/10 backdrop-blur-md px-3 py-1 rounded-full border border-white/15">
                    LIVE · {selectedDate} · {liveRounds.length + 1}R
                  </span>
                  {isAdmin && (
                    <button
                      onClick={() => setLinkLiveToDB(prev => !prev)}
                      className={`inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold px-3 py-1.5 rounded-full border transition-all ${
                        linkLiveToDB
                          ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                          : 'bg-white/10 border-white/15 text-slate-400'
                      }`}
                    >
                      <Zap size={13} /> {linkLiveToDB ? 'DB 자동 반영 ON' : 'DB 반영 OFF'}
                    </button>
                  )}
                </div>

                {liveToast && (
                  <div className="mb-3 px-4 py-1.5 rounded-full bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-xs font-bold">
                    {liveToast}
                  </div>
                )}

                <div className="text-5xl sm:text-[6.5rem] font-black leading-none tracking-tight tabular-nums text-amber-300 drop-shadow-[0_0_24px_rgba(252,211,77,0.35)] mb-5">
                  {formatTime(timerSeconds)}
                </div>

                <div className="flex flex-wrap justify-center items-center gap-1.5 sm:gap-2 mb-6">
                  <button
                    onClick={() => setTimerSeconds(prev => Math.max(0, prev - 60))}
                    className="px-3.5 py-2 bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/10 rounded-full text-xs font-bold transition-colors"
                  >
                    -1분
                  </button>
                  <button
                    onClick={() => setTimerSeconds(prev => prev + 60)}
                    className="px-3.5 py-2 bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/10 rounded-full text-xs font-bold transition-colors"
                  >
                    +1분
                  </button>
                  <button
                    onClick={() => setTimerSeconds(900)}
                    className="px-3.5 py-2 bg-white/5 hover:bg-white/15 border border-white/10 rounded-full text-xs font-bold text-slate-300 transition-colors"
                  >
                    15분 리셋
                  </button>
                  <button
                    onClick={() => setIsTimerRunning(!isTimerRunning)}
                    className={`px-6 py-2 rounded-full font-extrabold text-xs sm:text-sm transition-all active:scale-95 ${
                      isTimerRunning
                        ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-[0_8px_24px_rgba(244,63,94,0.4)]'
                        : 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-[0_8px_24px_rgba(52,211,153,0.35)]'
                    }`}
                  >
                    {isTimerRunning ? '일시정지' : '타이머 시작'}
                  </button>
                </div>

                {/* 반응형 스코어보드 (모바일 2열 균등 배치로 TEAM 2 잘림 완전 방지) */}
                <div className="w-full grid grid-cols-2 sm:grid-cols-[1fr_auto_1fr] items-stretch gap-2.5 sm:gap-6 max-w-3xl">
                  {/* TEAM A */}
                  <div className="min-w-0 bg-white/5 backdrop-blur-xl border border-white/10 rounded-[22px] sm:rounded-[28px] p-3 sm:p-6 flex flex-col items-center">
                    <div className="flex flex-wrap justify-center gap-1 mb-2.5">
                      {availableTeamsToday.map(tNo => (
                        <button
                          key={`a-${tNo}`}
                          type="button"
                          onClick={() => setLiveTeamA(tNo)}
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-all ${
                            liveTeamA === tNo
                              ? 'bg-sky-500 text-white shadow-sm'
                              : 'bg-white/10 text-slate-300 hover:bg-white/20'
                          }`}
                        >
                          팀{tNo}
                        </button>
                      ))}
                    </div>
                    {(() => {
                      const bibA = getBibObj(teamBibColors[liveTeamA], liveTeamA);
                      return (
                        <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-sky-300 mb-1">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: bibA.dot }} />
                          <span>TEAM {liveTeamA}</span>
                          <span className="text-[10px] font-bold opacity-80">({bibA.label})</span>
                        </div>
                      );
                    })()}
                    <div className="text-5xl sm:text-[6.5rem] font-black leading-none tabular-nums mb-4">{scoreTeam1}</div>
                    <div className="flex items-center justify-center gap-2 w-full">
                      <button
                        onClick={() => setScoreTeam1(Math.max(0, scoreTeam1 - 1))}
                        className="w-9 h-9 sm:w-11 sm:h-11 bg-white/10 hover:bg-white/20 rounded-full font-bold text-lg sm:text-xl transition-colors shrink-0"
                      >
                        -
                      </button>
                      <button
                        onClick={() => handleLiveScorePlus(1)}
                        className="w-14 h-9 sm:w-16 sm:h-11 bg-blue-500 hover:bg-blue-400 rounded-full font-black text-xl sm:text-2xl shadow-[0_6px_20px_rgba(59,130,246,0.45)] transition-all active:scale-95 shrink-0"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="hidden sm:flex items-center justify-center text-2xl sm:text-3xl font-black text-slate-500">
                    VS
                  </div>

                  {/* TEAM B */}
                  <div className="min-w-0 bg-white/5 backdrop-blur-xl border border-white/10 rounded-[22px] sm:rounded-[28px] p-3 sm:p-6 flex flex-col items-center">
                    <div className="flex flex-wrap justify-center gap-1 mb-2.5">
                      {availableTeamsToday.map(tNo => (
                        <button
                          key={`b-${tNo}`}
                          type="button"
                          onClick={() => setLiveTeamB(tNo)}
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-all ${
                            liveTeamB === tNo
                              ? 'bg-rose-500 text-white shadow-sm'
                              : 'bg-white/10 text-slate-300 hover:bg-white/20'
                          }`}
                        >
                          팀{tNo}
                        </button>
                      ))}
                    </div>
                    {(() => {
                      const bibB = getBibObj(teamBibColors[liveTeamB], liveTeamB);
                      return (
                        <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-rose-300 mb-1">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: bibB.dot }} />
                          <span>TEAM {liveTeamB}</span>
                          <span className="text-[10px] font-bold opacity-80">({bibB.label})</span>
                        </div>
                      );
                    })()}
                    <div className="text-5xl sm:text-[6.5rem] font-black leading-none tabular-nums mb-4">{scoreTeam2}</div>
                    <div className="flex items-center justify-center gap-2 w-full">
                      <button
                        onClick={() => setScoreTeam2(Math.max(0, scoreTeam2 - 1))}
                        className="w-9 h-9 sm:w-11 sm:h-11 bg-white/10 hover:bg-white/20 rounded-full font-bold text-lg sm:text-xl transition-colors shrink-0"
                      >
                        -
                      </button>
                      <button
                        onClick={() => handleLiveScorePlus(2)}
                        className="w-14 h-9 sm:w-16 sm:h-11 bg-rose-500 hover:bg-rose-400 rounded-full font-black text-xl sm:text-2xl shadow-[0_6px_20px_rgba(244,63,94,0.45)] transition-all active:scale-95 shrink-0"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* 풀리그 대진표 스트립 */}
                {liveSchedule.length > 0 && (
                  <div className="w-full max-w-3xl mt-5 pt-4 border-t border-white/10 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-300">📋 풀리그 대진표 ({liveSchedule.length}경기)</span>
                      <button
                        type="button"
                        onClick={() => {
                          setLiveSchedule([]);
                          try { localStorage.removeItem(`chong2_schedule_${selectedDate}`); } catch (e) {}
                          setLiveToast('대진표가 삭제되었습니다.');
                          setTimeout(() => setLiveToast(''), 2000);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-rose-200 text-[11px] font-bold transition-colors"
                      >
                        <X size={11} /> 대진표 삭제
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                      {liveSchedule.map((pair, idx) => {
                        const isDone = idx < liveRounds.length;
                        const isCurrent = idx === liveRounds.length;
                        return (
                          <button
                            key={`sched-${idx}`}
                            type="button"
                            onClick={() => {
                              setLiveTeamA(pair[0]);
                              setLiveTeamB(pair[1]);
                            }}
                            className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 border transition-all ${
                              isCurrent
                                ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm'
                                : isDone
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                                  : 'bg-white/10 text-slate-300 border-white/15 hover:bg-white/20'
                            }`}
                          >
                            {idx + 1}R · 팀{pair[0]} vs 팀{pair[1]} {isDone ? '✓' : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 라운드 저장 & 풀리그 대진표 & 초기화 컨트롤 */}
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleGenerateRoundRobin}
                    className="px-3.5 py-2 rounded-full bg-sky-500/25 hover:bg-sky-500/35 border border-sky-400/35 text-sky-100 text-xs font-bold transition-all active:scale-95"
                  >
                    📋 풀리그 대진표 생성
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveLiveRound}
                    className="px-4 py-2 rounded-full bg-indigo-500/35 hover:bg-indigo-500/50 border border-indigo-400/40 text-indigo-100 text-xs font-bold transition-all active:scale-95"
                  >
                    🏁 {liveRounds.length + 1}R 결과 저장 & 다음 라운드
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('현재 라운드 점수와 라이브 득점 로그를 초기화할까요?')) {
                        setScoreTeam1(0);
                        setScoreTeam2(0);
                        setLiveGoalEvents([]);
                      }
                    }}
                    className="px-3.5 py-2 rounded-full bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-300 transition-colors"
                  >
                    스코어 초기화
                  </button>
                </div>
              </div>

              {/* 팀별 출전 선수 명단 (선수 옆 +골 / +어시 버튼으로 즉시 기록) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { slot: 1, teamNo: liveTeamA, roster: teamARoster, accent: 'sky' },
                  { slot: 2, teamNo: liveTeamB, roster: teamBRoster, accent: 'rose' }
                ].map(({ slot, teamNo, roster, accent }) => (
                  <Card
                    key={`roster-${slot}`}
                    title={`TEAM ${teamNo} 선수 명단 (${roster.length}명)`}
                    subtitle={isAdmin && linkLiveToDB ? '+골 / +어시 클릭 시 스코어와 DB에 즉시 반영' : '선수별 +골 / +어시 간편 기록'}
                    darkMode={darkMode}
                  >
                    {roster.length === 0 ? (
                      <p className={`text-xs ${theme.textSub} text-center py-5`}>
                        팀/기록 탭에서 {selectedDate} 팀 배정을 완료하면 선수 명단이 자동으로 표시됩니다.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {roster.map(p => {
                          const localDelta = localRosterStats[p.id] || { goals: 0, assists: 0 };
                          const totalG = p.recGoals + localDelta.goals;
                          const totalA = p.recAssists + localDelta.assists;
                          return (
                            <div
                              key={p.id}
                              className={`${theme.subcard} px-3.5 py-2.5 flex items-center justify-between gap-2`}
                            >
                              <div className="min-w-0 flex items-center gap-2">
                                <span
                                  className={`w-2 h-2 rounded-full shrink-0 ${
                                    accent === 'sky' ? 'bg-sky-500' : 'bg-rose-500'
                                  }`}
                                />
                                <span className={`font-bold text-sm truncate ${theme.textTitle}`}>{p.name}</span>
                                {(totalG > 0 || totalA > 0) && (
                                  <span className="text-[11px] font-bold text-blue-500 tabular-nums shrink-0">
                                    {totalG > 0 ? `⚽${totalG}` : ''} {totalA > 0 ? `👟${totalA}` : ''}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleQuickRosterRecord(slot, teamNo, p, 'goal')}
                                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold text-white transition-all active:scale-95 ${
                                    accent === 'sky'
                                      ? 'bg-blue-600 hover:bg-blue-700'
                                      : 'bg-rose-500 hover:bg-rose-600'
                                  }`}
                                >
                                  +골
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleQuickRosterRecord(slot, teamNo, p, 'assist')}
                                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 hover:bg-emerald-500/25 transition-all active:scale-95 ${darkMode ? 'text-emerald-400' : 'text-emerald-600'}`}
                                >
                                  +어시
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </Card>
                ))}
              </div>

              {/* 실시간 팀 승점표 */}
              {liveStandings.length > 0 && (
                <Card title="📊 실시간 팀 승점표" subtitle="저장된 라운드 기준 자동 집계 (승3 · 무1 · 패0)" darkMode={darkMode}>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm text-center">
                      <thead>
                        <tr className={`border-b ${theme.divider} ${theme.textSub} text-[11px]`}>
                          <th className="py-2 text-left pl-2">순위 / 팀</th>
                          <th className="py-2">경기</th>
                          <th className="py-2">승</th>
                          <th className="py-2">무</th>
                          <th className="py-2">패</th>
                          <th className="py-2">득실</th>
                          <th className="py-2 font-black text-blue-500">승점</th>
                        </tr>
                      </thead>
                      <tbody>
                        {liveStandings.map((row, idx) => {
                          const bib = getBibObj(teamBibColors[row.teamNo], row.teamNo);
                          return (
                            <tr key={row.teamNo} className={`border-b last:border-b-0 ${theme.divider}`}>
                              <td className="py-2.5 text-left pl-2">
                                <div className="flex items-center gap-2 font-bold">
                                  <span className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center ${idx === 0 ? 'bg-amber-400 text-amber-950' : darkMode ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                                    {idx + 1}
                                  </span>
                                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: bib.dot }} />
                                  <span className={theme.textTitle}>TEAM {row.teamNo}</span>
                                  <span className={`text-[10px] ${theme.textSub}`}>({bib.label})</span>
                                </div>
                              </td>
                              <td className={`py-2.5 tabular-nums ${theme.textSub}`}>{row.played}</td>
                              <td className="py-2.5 tabular-nums font-bold text-blue-500">{row.wins}</td>
                              <td className={`py-2.5 tabular-nums ${theme.textSub}`}>{row.draws}</td>
                              <td className="py-2.5 tabular-nums text-rose-500">{row.losses}</td>
                              <td className={`py-2.5 tabular-nums font-semibold ${row.gd > 0 ? 'text-emerald-500' : row.gd < 0 ? 'text-rose-500' : theme.textSub}`}>
                                {row.gd > 0 ? `+${row.gd}` : row.gd}
                              </td>
                              <td className="py-2.5 tabular-nums font-black text-blue-500">{row.points}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}

              {/* 라운드별 스코어 히스토리 */}
              {liveRounds.length > 0 && (
                <Card title={`🏁 ${selectedDate} 라운드 기록 (${liveRounds.length}R)`} subtitle="저장된 쿼터/라운드별 스코어" darkMode={darkMode}>
                  <div className="space-y-2">
                    {liveRounds.map(r => (
                      <div key={r.id} className={`${theme.subcard} px-4 py-3 flex items-center justify-between gap-2`}>
                        <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
                          <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-500">
                            {r.round}R
                          </span>
                          <span className={`text-sm font-extrabold ${theme.textTitle} tabular-nums`}>
                            TEAM {r.teamA} <span className="text-blue-500 mx-1">{r.scoreA}</span> : <span className="text-rose-500 mx-1">{r.scoreB}</span> TEAM {r.teamB}
                          </span>
                          <span className="text-[11px] text-slate-400">{r.savedAt}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteLiveRound(r.id)}
                          className="text-slate-400 hover:text-rose-500 p-1 rounded-full transition-colors shrink-0"
                          title="라운드 삭제"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {liveGoalEvents.length > 0 && (
                <Card title="⚡ 현재 라운드 득점·어시 타임라인" subtitle="전광판에서 바로 반영된 기록" darkMode={darkMode}>
                  <div className="space-y-2">
                    {liveGoalEvents.map(ev => (
                      <div key={ev.id} className={`${theme.subcard} px-4 py-2.5 flex items-center justify-between text-xs sm:text-sm`}>
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs text-slate-400">{ev.time}</span>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-500">
                            TEAM {ev.teamNo}
                          </span>
                          {ev.scorerName ? (
                            <span className={`font-bold ${theme.textTitle}`}>⚽ {ev.scorerName}</span>
                          ) : (
                            <span className={`font-bold text-emerald-500`}>👟 {ev.assisterName} (어시스트)</span>
                          )}
                        </div>
                        {ev.scorerName && ev.assisterName && (
                          <span className={`text-xs ${theme.textSub}`}>👟 도움: {ev.assisterName}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          );
        })()}

        {/* --- 1. 선수 관리 --- */}
        {activeTab === 'players' && (
          <div className="space-y-5">
            {isAdmin && (
              <Card title="회원 등록" subtitle="운영진 전용" darkMode={darkMode}>
                <div className="flex flex-wrap gap-2.5 mb-3 items-center">
                  <input
                    placeholder="이름"
                    className={`${theme.input} w-32`}
                    value={newPlayer.name}
                    onChange={e => handleNewPlayerChange('name', e.target.value)}
                  />
                  <select
                    className={theme.input}
                    value={newPlayer.gender}
                    onChange={e => handleNewPlayerChange('gender', e.target.value)}
                  >
                    <option>남성</option>
                    <option>여성</option>
                  </select>
                  <select
                    className={`${theme.input} font-semibold`}
                    value={newPlayer.group}
                    onChange={e => handleNewPlayerChange('group', e.target.value)}
                  >
                    <option value="일반">일반 회원</option>
                    <option value="스타즈">스타즈 ⭐️</option>
                  </select>
                </div>

                {newPlayer.group === '스타즈' && (
                  <div className="flex flex-wrap items-center gap-2.5 bg-blue-500/10 p-3.5 rounded-2xl border border-blue-500/20 mb-3">
                    <span className="font-bold text-xs text-blue-500 flex items-center gap-1">
                      <Star size={14} className="fill-blue-500 text-blue-500" /> 스타즈 설정
                    </span>
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${darkMode ? 'bg-slate-900 border-white/15' : 'bg-white border-blue-200'}`}>
                      {newPlayer.stars_type}
                    </span>
                    <span className={`text-xs ${theme.textSub}`}>만료일: {newPlayer.expire_date || '-'}</span>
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
                    <div key={s.key} className={`${theme.subcard} p-2 text-center`}>
                      <div className={`text-[11px] font-semibold ${theme.textSub} mb-1`}>{s.label}</div>
                      <input
                        type="number"
                        min="0"
                        max="10"
                        className={`w-full rounded-xl border py-1 text-center font-bold text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/25 ${
                          darkMode ? 'bg-slate-900 border-white/10 text-white' : 'bg-white border-slate-200/80 text-slate-900'
                        }`}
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
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-2xl font-bold text-sm flex justify-center items-center gap-1.5 shadow-sm transition-all active:scale-[0.99]"
                >
                  <Plus size={16} /> 명단에 추가하기
                </button>
              </Card>
            )}

            <Card
              title="선수 목록"
              subtitle="선수 이름을 누르면 FC 홀로그램 카드·콤비·레벨 추이를 볼 수 있어요"
              darkMode={darkMode}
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
              <div className="mb-4 text-xs bg-blue-500/10 text-blue-500 border border-blue-500/20 rounded-2xl px-4 py-2.5 font-medium">
                💡 자동 Lv = 기본 능력치 + 최근 4경기 출전률 + 성별 대비 폼 + 본인 최근 폼 + 활약도(약 25%) · 변동 -1.20 ~ +1.20
              </div>

              <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 mb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className={`inline-flex p-1 rounded-full ${darkMode ? 'bg-white/10' : 'bg-slate-100/90'}`}>
                    {['all', '남성', '여성'].map(f => (
                      <button
                        key={f}
                        onClick={() => setFilterGender(f)}
                        className={`px-3.5 py-1.5 text-xs rounded-full font-bold transition-all ${
                          filterGender === f
                            ? darkMode ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-slate-900 shadow-sm'
                            : theme.textSub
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
                        ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                        : darkMode ? 'bg-white/5 text-slate-400 border-white/10' : 'bg-white/80 text-slate-500 border-slate-200/80'
                    }`}
                  >
                    {showGuestsInList ? '게스트 포함 중' : '게스트 숨김'}
                  </button>

                  {isAdmin && showGuestsInList && (
                    <button
                      onClick={handleClearGuests}
                      className="text-xs px-3 py-1.5 bg-rose-500/15 text-rose-500 rounded-full font-semibold hover:bg-rose-500/25"
                    >
                      게스트 일괄 삭제
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowCompareModal(true)}
                    className="px-3.5 py-2 rounded-full text-xs font-bold bg-indigo-500/15 text-indigo-500 hover:bg-indigo-500/25 border border-indigo-500/25 whitespace-nowrap transition-colors"
                  >
                    ⚔️ 1:1 비교
                  </button>
                  <div className="relative flex-1 sm:w-48">
                    <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="선수 이름 검색..."
                      value={playerSearch}
                      onChange={e => setPlayerSearch(e.target.value)}
                      className={`${theme.input} w-full pl-9 py-2 rounded-full text-xs`}
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto -mx-2 px-2">
                <table className="w-full text-sm text-center whitespace-nowrap">
                  <thead>
                    <tr className={`text-xs ${theme.textSub} font-semibold border-b ${theme.divider}`}>
                      <th className="py-3 px-2 cursor-pointer" onClick={() => handleSort('name')}>
                        이름 <SortIcon colKey="name" />
                      </th>
                      <th className="py-3 px-2">성별</th>
                      <th className="py-3 px-2 text-blue-500 cursor-pointer" onClick={() => handleSort('dynamic_level')}>
                        자동 Lv <SortIcon colKey="dynamic_level" />
                      </th>
                      <th className="py-3 px-2 cursor-pointer" onClick={() => handleSort('manner_score')}>
                        매너 <SortIcon colKey="manner_score" />
                      </th>
                      {isAdmin && <th className="py-3 px-2">관리</th>}
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${darkMode ? 'divide-white/5' : 'divide-slate-100'}`}>
                    {processedPlayers.map(p => {
                      const isEditing = editingId === p.id;
                      const baseLv = calculateLevel(p);
                      const diff = p.dynamic_level - baseLv;
                      return (
                        <tr
                          key={p.id}
                          className={`${theme.rowHover} transition-colors cursor-pointer ${p.group === '게스트' ? 'bg-emerald-500/5' : ''}`}
                          onDoubleClick={() => !isEditing && setDetailPlayer(p)}
                        >
                          {isEditing ? (
                            <>
                              <td className="p-2 flex flex-col gap-1 items-center">
                                <input
                                  className={`border rounded-xl w-24 text-center text-xs py-1 ${darkMode ? 'bg-slate-800 border-white/15 text-white' : 'bg-white border-slate-200'}`}
                                  value={editForm.name}
                                  onChange={e => handleEditChange('name', e.target.value)}
                                />
                                <select
                                  className={`border rounded-xl text-xs px-2 py-0.5 ${darkMode ? 'bg-slate-800 border-white/15 text-amber-300' : 'bg-amber-50 border-slate-200'}`}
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
                                    className="text-[10px] bg-blue-500/20 text-blue-500 px-2 py-0.5 rounded-full font-semibold"
                                  >
                                    {editForm.stars_type} 설정 ⚙️
                                  </button>
                                )}
                              </td>
                              <td className="p-2">
                                <select
                                  className={`border rounded-xl text-xs px-2 py-1 ${darkMode ? 'bg-slate-800 border-white/15 text-white' : 'bg-white border-slate-200'}`}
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
                                      className={`border rounded-lg w-8 py-1 text-center text-xs ${darkMode ? 'bg-slate-800 border-white/15 text-white' : 'bg-white border-slate-200'}`}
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
                                    <button
                                      type="button"
                                      onClick={e => {
                                        e.stopPropagation();
                                        saveEditing();
                                      }}
                                      title="저장"
                                      className="p-2 rounded-full bg-emerald-500/20 text-emerald-500 hover:bg-emerald-500/30 transition-colors"
                                    >
                                      <Save size={15} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={e => {
                                        e.stopPropagation();
                                        cancelEditing();
                                      }}
                                      title="취소"
                                      className="p-2 rounded-full bg-slate-500/15 text-slate-400 hover:bg-slate-500/25 transition-colors"
                                    >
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
                                  <PlayerName player={p} records={records} hideBadge={true} darkMode={darkMode} />
                                </div>
                              </td>
                              <td className="py-3.5 px-2">
                                <span
                                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                    p.gender === '남성'
                                      ? 'bg-blue-500/15 text-blue-500'
                                      : 'bg-pink-500/15 text-pink-500'
                                  }`}
                                >
                                  {p.gender}
                                </span>
                              </td>
                              <td className="py-3.5 px-2 tabular-nums">
                                <div className="flex flex-col items-center">
                                  <span
                                    className={`font-extrabold ${
                                      diff > 0 ? 'text-rose-500' : diff < 0 ? 'text-blue-500' : theme.textTitle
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
                                        ? 'text-blue-500'
                                        : (p.manner_score || 100) < 90
                                          ? 'text-rose-500'
                                          : theme.textSub
                                    }`}
                                  >
                                    {p.manner_score ?? 100}점
                                  </span>
                                  {(p.yellow_cards || 0) > 0 && (
                                    <span className="text-[10px] bg-rose-500/15 text-rose-500 px-1.5 py-0.5 rounded-full font-semibold mt-0.5">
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
                                      className="p-1.5 rounded-full text-blue-500 bg-blue-500/15 hover:bg-blue-500/25 transition-colors"
                                      title="매너 칭찬 (+5점)"
                                    >
                                      <ThumbsUp size={13} />
                                    </button>
                                    <button
                                      onClick={e => {
                                        e.stopPropagation();
                                        handleYellowCard(p.id);
                                      }}
                                      className="p-1.5 rounded-full text-rose-500 bg-rose-500/15 hover:bg-rose-500/25 transition-colors"
                                      title="옐로카드 (매너-10점)"
                                    >
                                      <AlertTriangle size={13} />
                                    </button>
                                    <button
                                      onClick={e => {
                                        e.stopPropagation();
                                        startEditing(p);
                                      }}
                                      className="p-1.5 rounded-full text-slate-400 hover:bg-slate-500/15 hover:text-blue-500 transition-colors"
                                    >
                                      <Edit2 size={14} />
                                    </button>
                                    <button
                                      onClick={e => {
                                        e.stopPropagation();
                                        handleDeletePlayer(p.id);
                                      }}
                                      className="p-1.5 rounded-full text-slate-400 hover:bg-rose-500/15 hover:text-rose-500 transition-colors"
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
        {isAdmin && activeTab === 'members' && (() => {
          const allNonGuests = players.filter(p => p.group !== '게스트');
          const expiringStars = allNonGuests.filter(p => {
            if (p.group !== '스타즈') return false;
            const d = getDday(p.expire_date);
            return d !== null && d <= 14;
          });
          const displayedMembers = expiringStarsOnly ? expiringStars : allNonGuests;

          return (
            <div className="space-y-4">
              {expiringStars.length > 0 && (
                <div className={`backdrop-blur-xl border rounded-[22px] px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 ${
                  darkMode ? 'bg-rose-500/15 border-rose-400/30 text-rose-200' : 'bg-rose-50/90 border-rose-200 text-rose-800'
                }`}>
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
                    <AlertTriangle size={16} className="text-rose-500 shrink-0" />
                    <span>스타즈 만료 임박(14일 이내)·만료 회원 <strong>{expiringStars.length}명</strong>이 있습니다.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpiringStarsOnly(prev => !prev)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                      expiringStarsOnly
                        ? 'bg-rose-600 text-white shadow-sm'
                        : 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-600'
                    }`}
                  >
                    {expiringStarsOnly ? '전체 회원 보기' : '만료 임박만 모아보기'}
                  </button>
                </div>
              )}

              <Card
                title={expiringStarsOnly ? `회원 장부 · 스타즈 만료 임박 (${displayedMembers.length}명)` : '회원 장부'}
                subtitle="전체 회원의 멤버십 상태와 출석을 확인하고 CSV로 내보냅니다"
                darkMode={darkMode}
                action={
                  <div className="flex items-center gap-2">
                    {expiringStarsOnly && (
                      <button
                        type="button"
                        onClick={() => setExpiringStarsOnly(false)}
                        className={`px-3 py-2 rounded-full text-xs font-bold ${darkMode ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'}`}
                      >
                        필터 해제
                      </button>
                    )}
                    <button
                      onClick={exportToCSV}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors"
                    >
                      <Download size={14} /> CSV 내보내기
                    </button>
                  </div>
                }
              >
                <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full text-sm text-center whitespace-nowrap">
                <thead>
                  <tr className={`text-xs ${theme.textSub} font-semibold border-b ${theme.divider}`}>
                    <th className="py-3 px-2">이름</th>
                    <th className="py-3 px-2">등급</th>
                    <th className="py-3 px-2">가입유형</th>
                    <th className="py-3 px-2 text-rose-500">만료일</th>
                    <th className="py-3 px-2 text-blue-500">총 출석</th>
                    <th className="py-3 px-2">상태</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${darkMode ? 'divide-white/5' : 'divide-slate-100'}`}>
                  {displayedMembers.map(p => {
                    const isStar = p.group === '스타즈';
                    const dday = isStar ? getDday(p.expire_date) : null;
                    const att = playerStats[p.id]?.attendance || 0;

                    return (
                      <tr key={p.id} className={`${theme.rowHover} transition-colors`}>
                        <td className="py-3 px-2">
                          <PlayerName player={p} records={records} hideBadge={true} darkMode={darkMode} />
                        </td>
                        <td className="py-3 px-2">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              isStar ? 'bg-amber-500/15 text-amber-500' : darkMode ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {p.group || '일반'}
                          </span>
                        </td>
                        <td className={`py-3 px-2 ${theme.textSub} text-xs`}>{p.stars_type || '-'}</td>
                        <td className="py-3 px-2 font-semibold text-rose-500 text-xs tabular-nums">{p.expire_date || '-'}</td>
                        <td className="py-3 px-2 font-bold text-blue-500 tabular-nums">{att}회</td>
                        <td className="py-3 px-2"><DdayBadge dday={dday} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
            </div>
          );
        })()}

        {/* --- 3. 참여 관리 (운영진 전용 + 입금/지각 토글) --- */}
        {isAdmin && activeTab === 'attendance' && (
          <div className="space-y-5">
            <Card title="이번 주 투표 · 경기 관리" subtitle="일정, 장소, 마감 시간 및 카카오톡 공지를 한 번에 관리하세요" darkMode={darkMode}>
              <div className="space-y-4">
                <div className={`${theme.subcard} p-3.5 sm:p-5 space-y-4 overflow-hidden`}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="min-w-0 overflow-hidden">
                      <label className={`block text-xs font-bold ${theme.textSub} mb-1.5`}>경기 날짜</label>
                      <input
                        type="date"
                        className={`${theme.input} block w-full min-w-0 max-w-full box-border appearance-none font-bold`}
                        value={selectedDate}
                        onChange={e => handleScheduleDateChange(e.target.value)}
                      />
                    </div>
                    <div className="min-w-0 overflow-hidden">
                      <label className={`block text-xs font-bold ${theme.textSub} mb-1.5`}>경기 시간</label>
                      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 sm:gap-2">
                        <input
                          type="time"
                          className={`${theme.input} block w-full min-w-0 max-w-full box-border appearance-none px-2 sm:px-3`}
                          value={matchTimeStart}
                          onChange={e => setMatchTimeStart(e.target.value)}
                        />
                        <span className="text-slate-400 font-bold text-xs">~</span>
                        <input
                          type="time"
                          className={`${theme.input} block w-full min-w-0 max-w-full box-border appearance-none px-2 sm:px-3`}
                          value={matchTimeEnd}
                          onChange={e => setMatchTimeEnd(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t ${theme.divider}`}>
                    <div className="md:col-span-2 min-w-0 space-y-2.5">
                      {/* 자주 가는 구장 원클릭 프리셋 */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`text-[11px] font-bold ${theme.textSub}`}>📍 구장 프리셋:</span>
                        {venuePresets.map(vp => (
                          <span
                            key={vp.id}
                            className={`inline-flex items-center gap-1 text-[11px] font-bold pl-2.5 pr-1.5 py-1 rounded-full border ${
                              darkMode ? 'bg-white/10 border-white/15 text-slate-200' : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setMatchLocationQuery(vp.mapQuery);
                                setMatchLocationDetail(vp.detail);
                                setMatchLocation(formatMatchLocation(vp.mapQuery, vp.detail));
                              }}
                              className="hover:text-blue-500 transition-colors"
                            >
                              {vp.mapQuery}{vp.detail ? ` (${vp.detail})` : ''}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteVenuePreset(vp.id)}
                              className="text-slate-400 hover:text-rose-500 p-0.5"
                              title="프리셋 삭제"
                            >
                              <X size={11} />
                            </button>
                          </span>
                        ))}
                        <button
                          type="button"
                          onClick={handleSaveVenuePreset}
                          className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-500/15 hover:bg-blue-500/25 text-blue-500 transition-colors"
                        >
                          + 현재 구장 저장
                        </button>
                      </div>

                      <div>
                        <label className={`block text-xs font-bold ${theme.textSub} mb-1.5`}>
                          경기 장소 · 지도 검색용 구장명 / 주소
                        </label>
                        <input
                          type="text"
                          placeholder="예: 원주 풋살파크 (지도 검색용)"
                          className={`${theme.input} w-full min-w-0 max-w-full`}
                          value={matchLocationQuery}
                          onChange={e => {
                            const val = e.target.value;
                            setMatchLocationQuery(val);
                            setMatchLocation(formatMatchLocation(val, matchLocationDetail));
                          }}
                        />
                      </div>
                      <div>
                        <label className={`block text-xs font-bold ${theme.textSub} mb-1.5`}>
                          상세 주소 / 구장 안내 (선택 · 지도 검색어에 포함 안 됨)
                        </label>
                        <input
                          type="text"
                          placeholder="예: B구장 / 옥상 주차장 입구 옆"
                          className={`${theme.input} w-full min-w-0 max-w-full`}
                          value={matchLocationDetail}
                          onChange={e => {
                            const val = e.target.value;
                            setMatchLocationDetail(val);
                            setMatchLocation(formatMatchLocation(matchLocationQuery, val));
                          }}
                        />
                      </div>
                    </div>
                    <div className="min-w-0 space-y-2.5">
                      <div>
                        <label className={`block text-xs font-bold ${theme.textSub} mb-1.5`}>투표 대상</label>
                        <select
                          className={`${theme.input} w-full font-semibold`}
                          value={voteGender}
                          onChange={e => setVoteGender(e.target.value)}
                        >
                          <option value="all">전체 선수</option>
                          <option value="남성">남성 선수만</option>
                          <option value="여성">여성 선수만</option>
                        </select>
                      </div>
                      <label
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-2xl border cursor-pointer select-none transition-all ${
                          isGuestDay
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600'
                            : darkMode ? 'bg-white/5 border-white/10 text-slate-300' : 'bg-white/80 border-slate-200 text-slate-600'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isGuestDay}
                          onChange={e => setIsGuestDay(e.target.checked)}
                          className="w-4 h-4 rounded accent-emerald-600 shrink-0"
                        />
                        <span className="text-xs font-bold">🎉 게스트 초청 데이</span>
                      </label>
                    </div>
                  </div>

                  <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t ${theme.divider}`}>
                    <div className="min-w-0 overflow-hidden">
                      <label className="block text-xs font-bold text-rose-500 mb-1.5">투표 마감 날짜</label>
                      <input
                        type="date"
                        className={`${theme.input} block w-full min-w-0 max-w-full box-border appearance-none`}
                        value={deadlineDate}
                        onChange={e => setDeadlineDate(e.target.value)}
                      />
                    </div>
                    <div className="min-w-0 overflow-hidden">
                      <label className="block text-xs font-bold text-rose-500 mb-1.5">투표 마감 시간</label>
                      <input
                        type="time"
                        className={`${theme.input} block w-full min-w-0 max-w-full box-border appearance-none`}
                        value={deadlineTime}
                        onChange={e => setDeadlineTime(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className={`flex flex-col sm:flex-row sm:items-center gap-4 pt-3 border-t ${theme.divider}`}>
                    <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        className="w-5 h-5 rounded-lg border-purple-300 text-purple-600 focus:ring-purple-500"
                        checked={hasParty}
                        onChange={e => setHasParty(e.target.checked)}
                      />
                      <span className="text-sm font-bold text-purple-500">🍻 뒷풀이 {hasParty ? '있음' : '없음'}</span>
                    </label>
                    {hasParty && (
                      <input
                        placeholder="뒷풀이 장소를 입력하세요"
                        className={`${theme.input} flex-1`}
                        value={partyLocation}
                        onChange={e => setPartyLocation(e.target.value)}
                      />
                    )}
                  </div>
                </div>

                <button
                  onClick={handleSaveSchedule}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3.5 rounded-2xl font-bold text-sm shadow-sm flex justify-center items-center gap-2 transition-all active:scale-[0.99]"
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
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.99]"
                  >
                    <Bell size={18} /> 2. 당일 경기 안내 공유
                  </button>
                </div>
              </div>
            </Card>

            {/* 입금 · 지각 요약 바 */}
            <div className={`${theme.card} px-5 py-4 flex flex-wrap items-center justify-between gap-3`}>
              <div className="flex items-center gap-2 text-sm font-bold">
                <CreditCard size={17} className="text-emerald-500" />
                <span className={theme.textTitle}>{selectedDate} 정산 · 지각 현황</span>
              </div>
              <div className="flex flex-wrap gap-2 text-xs font-bold">
                <span className="px-3 py-1 rounded-full bg-blue-500/15 text-blue-500">
                  참석 {attendanceFeeSummary.total}명
                </span>
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-500">
                  입금 완료 {attendanceFeeSummary.paidCount}/{attendanceFeeSummary.feeTargets}명
                </span>
                <span className="px-3 py-1 rounded-full bg-rose-500/15 text-rose-500">
                  지각 {attendanceFeeSummary.lateCount}명
                </span>
                <button
                  type="button"
                  onClick={() => setShowSettlementCalc(prev => !prev)}
                  className="px-3.5 py-1 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
                >
                  {showSettlementCalc ? '정산 계산기 닫기 ▲' : '🧮 N빵 정산 계산기 ▼'}
                </button>
              </div>
            </div>

            {/* 운영진 전용 참가비 · 뒤풀이 N빵 정산 계산기 */}
            {showSettlementCalc && (
              <Card
                title={`🧮 ${selectedDate} 참가비 · 뒤풀이 N빵 정산 계산기`}
                subtitle={`스타즈 ${settlementSummary.starsCount}명(면제) · 일반 ${settlementSummary.regularCount}명 · 게스트 ${settlementSummary.guestCount}명 · 지각 ${settlementSummary.lateCount}명 · 뒷풀이 ${settlementSummary.totalPartyCount}명`}
                darkMode={darkMode}
                action={
                  <button
                    type="button"
                    onClick={handleCopySettlementText}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                      copiedSettleText
                        ? 'bg-emerald-500 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm'
                    }`}
                  >
                    {copiedSettleText ? <Check size={13} /> : <Copy size={13} />}
                    {copiedSettleText ? '정산 공지 복사됨!' : '카톡 정산 공지 복사'}
                  </button>
                }
              >
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className={`block text-[11px] font-bold ${theme.textSub} mb-1`}>구장 대관료 (원)</label>
                      <input
                        type="number"
                        step="1000"
                        value={settleFieldCost}
                        onChange={e => setSettleFieldCost(e.target.value)}
                        className={`${theme.input} w-full font-bold tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className={`block text-[11px] font-bold ${theme.textSub} mb-1`}>음료·기타 비용 (원)</label>
                      <input
                        type="number"
                        step="1000"
                        value={settleDrinkCost}
                        onChange={e => setSettleDrinkCost(e.target.value)}
                        className={`${theme.input} w-full font-bold tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className={`block text-[11px] font-bold ${theme.textSub} mb-1`}>지각비 단가 (원)</label>
                      <input
                        type="number"
                        step="500"
                        value={settleLateFee}
                        onChange={e => setSettleLateFee(e.target.value)}
                        className={`${theme.input} w-full font-bold tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className={`block text-[11px] font-bold ${theme.textSub} mb-1`}>뒷풀이 총액 (원)</label>
                      <input
                        type="number"
                        step="1000"
                        value={settlePartyTotal}
                        onChange={e => setSettlePartyTotal(e.target.value)}
                        className={`${theme.input} w-full font-bold tabular-nums`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className={`${theme.subcard} p-3.5`}>
                      <p className={`text-[11px] font-bold ${theme.textSub}`}>참가비·지각비 총 수입</p>
                      <p className="text-xl font-black text-blue-500 tabular-nums mt-0.5">
                        {settlementSummary.totalIncome.toLocaleString()}원
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        참가비 {settlementSummary.matchFeeIncome.toLocaleString()} + 지각비 {settlementSummary.lateFeeIncome.toLocaleString()}
                      </p>
                    </div>

                    <div className={`${theme.subcard} p-3.5`}>
                      <p className={`text-[11px] font-bold ${theme.textSub}`}>구장·음료 차액 (회비 잔액)</p>
                      <p className={`text-xl font-black tabular-nums mt-0.5 ${settlementSummary.netBalance >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {settlementSummary.netBalance >= 0 ? '+' : ''}{settlementSummary.netBalance.toLocaleString()}원
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        총 지출 {settlementSummary.totalExpense.toLocaleString()}원 기준
                      </p>
                    </div>

                    <div className={`${theme.subcard} p-3.5`}>
                      <div className="flex items-center justify-between">
                        <p className={`text-[11px] font-bold ${theme.textSub}`}>🍻 뒷풀이 1인당 N빵</p>
                        <label className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={settleRoundUp100}
                            onChange={e => setSettleRoundUp100(e.target.checked)}
                            className="rounded accent-blue-600"
                          />
                          100원 올림
                        </label>
                      </div>
                      <p className="text-xl font-black text-purple-500 tabular-nums mt-0.5">
                        {settlementSummary.totalPartyCount > 0
                          ? `${settlementSummary.partyPerPerson.toLocaleString()}원`
                          : '인원 없음'}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        뒷풀이 참석 {settlementSummary.totalPartyCount}명 기준
                      </p>
                    </div>
                  </div>
                </div>
              </Card>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {['남성', '여성'].map(gender => {
                const genderBlocked = voteGender !== 'all' && voteGender !== gender;
                return (
                  <Card key={gender} title={`${gender}${genderBlocked ? ' · 투표 제한' : ''}`} darkMode={darkMode}>
                    <div className="space-y-2">
                      {sortedPlayersForVote.filter(p => p.gender === gender).map(p => {
                        const isChecked = tempAttendance.includes(p.id);
                        const canClick = isChecked || !genderBlocked;
                        const status = checkStatusMap[p.id] || { paid: false, late: false };
                        const isStar = p.group === '스타즈';

                        return (
                          <div
                            key={p.id}
                            className={`px-3.5 py-2.5 rounded-2xl border transition-all ${
                              isChecked
                                ? 'bg-blue-500/10 border-blue-500/40 shadow-sm'
                                : genderBlocked
                                  ? darkMode ? 'bg-white/5 border-white/5 opacity-50' : 'bg-slate-100/70 border-slate-200/60 opacity-60'
                                  : darkMode ? 'bg-white/5 hover:bg-white/10 border-white/10' : 'bg-white/80 hover:bg-white border-slate-200/70'
                            }`}
                          >
                            <div
                              onClick={() => canClick && handleToggleAttendance(p.id)}
                              className={`flex justify-between items-center ${canClick ? 'cursor-pointer' : 'cursor-not-allowed'}`}
                            >
                              <PlayerName player={p} records={records} darkMode={darkMode} />
                              {genderBlocked && !isChecked ? (
                                <Lock size={15} className="text-slate-400" />
                              ) : (
                                <div
                                  className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
                                    isChecked ? 'bg-blue-600 text-white' : 'border-2 border-slate-400/50'
                                  }`}
                                >
                                  {isChecked && <Check size={14} />}
                                </div>
                              )}
                            </div>

                            {/* 참석 확정 인원: 입금 완료 · 지각 체크 칩 */}
                            {isChecked && (
                              <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-blue-500/15">
                                {isStar ? (
                                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-500/15 text-blue-500">
                                    ★ 스타즈 면제
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => toggleCheckStatus(p.id, 'paid')}
                                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full transition-colors ${
                                      status.paid
                                        ? 'bg-emerald-500 text-white shadow-sm'
                                        : darkMode ? 'bg-white/10 text-slate-300 hover:bg-white/15' : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-50'
                                    }`}
                                  >
                                    {status.paid ? '₩ 입금 완료' : '₩ 미입금'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => toggleCheckStatus(p.id, 'late')}
                                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full transition-colors ${
                                    status.late
                                      ? 'bg-rose-500 text-white shadow-sm'
                                      : darkMode ? 'bg-white/10 text-slate-300 hover:bg-white/15' : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-50'
                                  }`}
                                >
                                  {status.late ? '⏰ 지각 체크됨' : '정상 출석'}
                                </button>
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
            <div className={`${theme.card} p-4 sm:p-5 flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4`}>
              <div className="flex items-center gap-2.5">
                <span className={`text-xs font-bold ${theme.textSub} shrink-0`}>경기 날짜</span>
                <input
                  type="date"
                  className={`${theme.input} font-bold py-2`}
                  value={selectedDate}
                  onChange={e => setSelectedDate(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleDownloadLineupImage}
                  className={`px-4 py-2 rounded-full text-xs font-bold shadow-sm flex items-center gap-1.5 transition-colors ${
                    darkMode ? 'bg-white/10 hover:bg-white/15 text-white' : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  <Camera size={14} /> 라인업 이미지 저장
                </button>
                <button
                  onClick={() => setShowRecapModal(true)}
                  className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white px-4 py-2 rounded-full text-xs font-bold shadow-sm flex items-center gap-1.5 transition-all"
                >
                  <Sparkles size={14} /> 경기 리캡·인스타 카드
                </button>

                {isAdmin && (
                  <>
                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${darkMode ? 'bg-white/10' : 'bg-slate-100/90'}`}>
                      <span className={`text-xs font-bold ${theme.textSub}`}>팀 수</span>
                      <input
                        type="number"
                        min="2"
                        value={teamCount}
                        onChange={e => setTeamCount(e.target.value)}
                        className={`w-11 text-center rounded-full border py-0.5 text-xs font-bold ${
                          darkMode ? 'bg-slate-900 border-white/15 text-white' : 'bg-white border-slate-200 text-slate-900'
                        }`}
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
                      className="bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      경기 종료
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* 지난 경기 아카이브 빠른 조회 칩 */}
            {pastMatchDates.length > 0 && (
              <div className={`${theme.card} px-4 py-3 flex items-center gap-2 overflow-x-auto`}>
                <span className={`text-xs font-extrabold ${theme.textSub} shrink-0 whitespace-nowrap`}>
                  🗂️ 지난 경기
                </span>
                {upcomingMatch && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate(upcomingMatch.date)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all shrink-0 ${
                      selectedDate === upcomingMatch.date
                        ? 'bg-blue-600 text-white shadow-sm'
                        : darkMode ? 'bg-blue-500/15 text-blue-300 hover:bg-blue-500/25' : 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                    }`}
                  >
                    🔜 예정 ({upcomingMatch.date.slice(5)})
                  </button>
                )}
                {pastMatchDates.map(d => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedDate(d)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all shrink-0 tabular-nums ${
                      selectedDate === d
                        ? darkMode ? 'bg-white text-slate-900 shadow-sm' : 'bg-slate-900 text-white shadow-sm'
                        : darkMode ? 'bg-white/10 text-slate-300 hover:bg-white/15' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {d.slice(5)}
                  </button>
                ))}
              </div>
            )}

            {/* 실시간 팀 밸런스 격차 & 1초 스왑 안내 바 */}
            {(() => {
              const avgs = Array.from({ length: maxTeamsToday }).map((_, i) => {
                const tPlayers = records
                  .filter(r => r.date === selectedDate && Number(r.team) === i + 1)
                  .map(r => players.find(p => p.id === r.player_id))
                  .filter(Boolean);
                if (tPlayers.length === 0) return null;
                return tPlayers.reduce((a, b) => a + calculateDynamicLevel(b, records, schedules, players), 0) / tPlayers.length;
              }).filter(v => v !== null);
              if (avgs.length < 2) return null;
              const gap = (Math.max(...avgs) - Math.min(...avgs)).toFixed(2);
              const isBalanced = Number(gap) <= 0.25;
              return (
                <div className={`${theme.card} px-5 py-3.5 flex flex-wrap items-center justify-between gap-2`}>
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
                    <span className={theme.textTitle}>⚖️ 팀 평균 레벨 격차</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold tabular-nums ${
                      isBalanced ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'
                    }`}>
                      ±{gap}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowTradeSim(prev => !prev)}
                      className={`ml-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                        showTradeSim
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : darkMode ? 'bg-white/10 hover:bg-white/15 text-indigo-300' : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-600'
                      }`}
                    >
                      {showTradeSim ? '시뮬레이터 닫기 ▲' : '🔄 가상 트레이드'}
                    </button>
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-2 text-xs">
                      {swapSource ? (
                        <>
                          <span className="font-bold text-blue-500">
                            🔄 <strong>{swapSource.player.name}</strong> 선택됨 — 다른 팀의 바꿀 선수를 눌러주세요
                          </span>
                          <button
                            onClick={() => setSwapSource(null)}
                            className="px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-500 font-bold"
                          >
                            취소
                          </button>
                        </>
                      ) : (
                        <span className={theme.textSub}>각 선수의 <strong>맞바꾸기</strong> 버튼으로 1초 스왑 가능</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* 팀 밸런스 시뮬레이터 (가상 트레이드 미리보기) */}
            {showTradeSim && (() => {
              const assignedList = records
                .filter(r => r.date === selectedDate && Number(r.team) > 0)
                .map(r => {
                  const p = players.find(pl => pl.id === r.player_id);
                  if (!p) return null;
                  return {
                    id: String(p.id),
                    name: p.name,
                    team: Number(r.team),
                    level: calculateDynamicLevel(p, records, schedules, players),
                    player: p
                  };
                })
                .filter(Boolean)
                .sort((a, b) => a.team - b.team || b.level - a.level);

              const pA = assignedList.find(x => x.id === String(tradePlayerA));
              const pB = assignedList.find(x => x.id === String(tradePlayerB));
              const canCompare = pA && pB && pA.id !== pB.id && pA.team !== pB.team;

              const computeAvgs = (list) => {
                const map = {};
                list.forEach(x => {
                  if (!map[x.team]) map[x.team] = [];
                  map[x.team].push(x.level);
                });
                const vals = Object.entries(map).map(([t, arr]) => ({
                  team: Number(t),
                  avg: arr.reduce((a, b) => a + b, 0) / arr.length
                }));
                const gap = vals.length >= 2 ? Math.max(...vals.map(v => v.avg)) - Math.min(...vals.map(v => v.avg)) : 0;
                return { map, vals, gap };
              };

              const before = computeAvgs(assignedList);
              const afterList = canCompare
                ? assignedList.map(x => {
                    if (x.id === pA.id) return { ...x, team: pB.team };
                    if (x.id === pB.id) return { ...x, team: pA.team };
                    return x;
                  })
                : assignedList;
              const after = computeAvgs(afterList);

              const teamAvg = (obj, t) => {
                const f = obj.vals.find(v => v.team === t);
                return f ? f.avg.toFixed(2) : '0.00';
              };

              const handleApplyTrade = async () => {
                if (!isAdmin || !canCompare) return;
                await Promise.all([
                  supabase.from('match_records').update({ team: pB.team }).eq('date', selectedDate).eq('player_id', pA.player.id),
                  supabase.from('match_records').update({ team: pA.team }).eq('date', selectedDate).eq('player_id', pB.player.id),
                ]);
                setTradePlayerA('');
                setTradePlayerB('');
                fetchData();
              };

              return (
                <Card
                  title="🔄 팀 밸런스 시뮬레이터 (가상 트레이드)"
                  subtitle="실제로 바꾸기 전에 두 선수를 맞바꿨을 때의 팀 평균 레벨 변화를 미리 확인하세요"
                  darkMode={darkMode}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-2.5 items-center">
                    <select
                      value={tradePlayerA}
                      onChange={e => setTradePlayerA(e.target.value)}
                      className={`${theme.input} w-full font-bold text-xs`}
                    >
                      <option value="">선수 A 선택...</option>
                      {assignedList.map(x => (
                        <option key={`ta-${x.id}`} value={x.id}>
                          [팀{x.team}] {x.name} (Lv.{x.level})
                        </option>
                      ))}
                    </select>

                    <span className="text-center text-sm font-black text-indigo-500">⇄</span>

                    <select
                      value={tradePlayerB}
                      onChange={e => setTradePlayerB(e.target.value)}
                      className={`${theme.input} w-full font-bold text-xs`}
                    >
                      <option value="">선수 B 선택...</option>
                      {assignedList
                        .filter(x => !pA || x.team !== pA.team)
                        .map(x => (
                          <option key={`tb-${x.id}`} value={x.id}>
                            [팀{x.team}] {x.name} (Lv.{x.level})
                          </option>
                        ))}
                    </select>
                  </div>

                  {canCompare && (
                    <div className="mt-4 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-center">
                        <div className={`${theme.subcard} p-3`}>
                          <p className={`text-[11px] font-bold ${theme.textSub}`}>TEAM {pA.team} 평균</p>
                          <p className="text-sm font-black mt-1 tabular-nums">
                            <span className={theme.textSub}>{teamAvg(before, pA.team)}</span>
                            <span className="mx-1.5 text-indigo-500">→</span>
                            <span className={theme.textTitle}>{teamAvg(after, pA.team)}</span>
                          </p>
                        </div>
                        <div className={`${theme.subcard} p-3`}>
                          <p className={`text-[11px] font-bold ${theme.textSub}`}>TEAM {pB.team} 평균</p>
                          <p className="text-sm font-black mt-1 tabular-nums">
                            <span className={theme.textSub}>{teamAvg(before, pB.team)}</span>
                            <span className="mx-1.5 text-indigo-500">→</span>
                            <span className={theme.textTitle}>{teamAvg(after, pB.team)}</span>
                          </p>
                        </div>
                        <div className={`${theme.subcard} p-3`}>
                          <p className={`text-[11px] font-bold ${theme.textSub}`}>전체 팀 격차</p>
                          <p className="text-sm font-black mt-1 tabular-nums">
                            <span className={theme.textSub}>±{before.gap.toFixed(2)}</span>
                            <span className="mx-1.5 text-indigo-500">→</span>
                            <span className={after.gap <= before.gap ? 'text-emerald-500' : 'text-rose-500'}>
                              ±{after.gap.toFixed(2)}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className={`text-xs font-bold ${after.gap < before.gap ? 'text-emerald-500' : after.gap > before.gap ? 'text-rose-500' : theme.textSub}`}>
                          {after.gap < before.gap
                            ? `✅ 밸런스가 ${(before.gap - after.gap).toFixed(2)} 더 좋아집니다!`
                            : after.gap > before.gap
                              ? `⚠️ 격차가 ${(after.gap - before.gap).toFixed(2)} 벌어집니다.`
                              : '➖ 전체 팀 격차 변화가 없습니다.'}
                        </p>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={handleApplyTrade}
                            className="px-4 py-2 rounded-full text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all active:scale-95"
                          >
                            실제 교체 적용하기
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </Card>
              );
            })()}

            {isAdmin && (
              <Card title="대기 명단" subtitle="선택된 날짜에 투표 완료된 인원" darkMode={darkMode}>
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
                    const st = checkStatusMap[p.id];
                    return (
                      <div
                        key={p.id}
                        className={`px-3 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 ${
                          isAssigned
                            ? darkMode ? 'bg-white/5 text-slate-400 border-white/10' : 'bg-slate-100/90 text-slate-500 border-slate-200/70'
                            : 'bg-blue-500/10 text-blue-500 border-blue-500/25'
                        }`}
                      >
                        <PlayerName player={p} records={records} hideBadge={true} darkMode={darkMode} />
                        <span className={`text-[11px] px-1.5 py-0.5 rounded-full ${darkMode ? 'bg-slate-900 text-slate-300' : 'bg-white/90 text-slate-600'}`}>
                          Lv.{calculateDynamicLevel(p, records, schedules, players)}
                        </span>
                        {isAssigned && <span className="text-[11px] font-bold text-emerald-500">팀{p.record.team}</span>}
                        {st?.late && <span className="text-[10px] font-bold text-rose-500">⏰</span>}
                      </div>
                    );
                  };

                  return (
                    <div className="space-y-4">
                      <div className={`flex flex-wrap items-center gap-2 text-xs px-3.5 py-2.5 rounded-2xl ${darkMode ? 'bg-white/5 text-slate-300' : 'bg-slate-100/80 text-slate-600'}`}>
                        <span>스타즈 <strong>{starsPlayers.length}명</strong></span>
                        <span>·</span>
                        <span>일반 <strong>{regularPlayers.length}명</strong></span>
                        {guestPlayers.length > 0 && (
                          <>
                            <span>·</span>
                            <span>게스트 <strong>{guestPlayers.length}명</strong></span>
                          </>
                        )}
                        <span className="ml-auto font-bold text-blue-500">총 {totalCount}명</span>
                      </div>

                      <div className="space-y-3.5">
                        {starsPlayers.length > 0 && (
                          <div>
                            <h4 className={`text-xs font-bold ${theme.textSub} mb-2 flex items-center gap-1`}>
                              <Star size={12} className="text-blue-500" /> 스타즈
                            </h4>
                            <div className="flex flex-wrap gap-2">{starsPlayers.map(renderPlayerBadge)}</div>
                          </div>
                        )}
                        {regularPlayers.length > 0 && (
                          <div>
                            <h4 className={`text-xs font-bold ${theme.textSub} mb-2 flex items-center gap-1`}>
                              <Users size={12} /> 일반 회원
                            </h4>
                            <div className="flex flex-wrap gap-2">{regularPlayers.map(renderPlayerBadge)}</div>
                          </div>
                        )}
                        {guestPlayers.length > 0 && (
                          <div>
                            <h4 className={`text-xs font-bold ${theme.textSub} mb-2 flex items-center gap-1`}>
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
              {Array.from({ length: maxTeamsToday }).map((_, i) => {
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
                    darkMode={darkMode}
                    action={
                      <div className="flex items-center gap-1.5">
                        {(() => {
                          const bib = getBibObj(teamBibColors[teamNo], teamNo);
                          return (
                            <button
                              type="button"
                              onClick={() => handleCycleTeamBib(teamNo)}
                              className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border transition-all active:scale-95 ${bib.chip}`}
                              title="클릭하여 조끼 색상 변경"
                            >
                              <span className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15" style={{ backgroundColor: bib.dot }} />
                              {bib.label} 조끼
                            </button>
                          );
                        })()}
                        <span className="text-xs font-bold bg-blue-500/15 text-blue-500 px-3 py-1 rounded-full tabular-nums">
                          평균 Lv.{avg}
                        </span>
                      </div>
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
                            <div key={record.id} className={`${theme.subcard} p-3.5 flex flex-col gap-2.5`}>
                              <div className="flex justify-between items-center gap-2">
                                <span className="font-bold flex items-center gap-2 text-sm">
                                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${p.gender === '남성' ? 'bg-blue-500' : 'bg-pink-500'}`} />
                                  <PlayerName player={p} records={records} hideBadge={true} darkMode={darkMode} />
                                  <span className="text-xs text-slate-400 font-medium tabular-nums">
                                    ({calculateDynamicLevel(p, records, schedules, players)})
                                  </span>
                                </span>

                                {isAdmin && (
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      onClick={() => handleSwapTeamClick(p, record.team)}
                                      className={`text-[11px] border px-2.5 py-1 rounded-full flex items-center gap-1 font-bold transition-all ${
                                        swapSource && String(swapSource.player.id) === String(p.id)
                                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                                          : swapSource && Number(swapSource.teamNo) !== Number(record.team)
                                            ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/40 animate-pulse'
                                            : darkMode
                                              ? 'bg-slate-900 border-white/15 text-blue-400 hover:bg-white/10'
                                              : 'bg-blue-50 border-blue-200 text-blue-600 hover:bg-blue-100'
                                      }`}
                                      title="다른 팀 선수와 1초 맞바꾸기"
                                    >
                                      {swapSource && String(swapSource.player.id) === String(p.id)
                                        ? '선택됨'
                                        : swapSource && Number(swapSource.teamNo) !== Number(record.team)
                                          ? '⇄ 여기로 교환'
                                          : '맞바꾸기'}
                                    </button>
                                    <button
                                      onClick={() => setMovePlayerTarget({ p, teamNo: record.team })}
                                      className={`text-[11px] border px-2 py-1 rounded-full flex items-center gap-1 font-semibold transition-colors ${
                                        darkMode
                                          ? 'bg-slate-900 border-white/15 text-slate-300 hover:bg-white/10'
                                          : 'bg-white border-slate-200/80 text-slate-600 hover:bg-slate-100'
                                      }`}
                                    >
                                      <ArrowRightLeft size={10} /> 이동
                                    </button>
                                  </div>
                                )}
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <div className={`flex items-center border rounded-xl px-3 py-1.5 ${
                                  darkMode ? 'bg-slate-900/80 border-white/10' : 'bg-white border-slate-200/80'
                                }`}>
                                  <span className={`text-xs font-semibold ${theme.textSub} mr-2 shrink-0`}>골</span>
                                  {isAdmin ? (
                                    <input
                                      type="number"
                                      min="0"
                                      className="w-full text-center font-bold text-blue-500 bg-transparent outline-none tabular-nums"
                                      value={record.goals}
                                      onChange={e => updateStat(p.id, 'goals', e.target.value)}
                                    />
                                  ) : (
                                    <span className="w-full text-center font-bold text-blue-500 tabular-nums">{record.goals}</span>
                                  )}
                                </div>
                                <div className={`flex items-center border rounded-xl px-3 py-1.5 ${
                                  darkMode ? 'bg-slate-900/80 border-white/10' : 'bg-white border-slate-200/80'
                                }`}>
                                  <span className={`text-xs font-semibold ${theme.textSub} mr-2 shrink-0`}>어시</span>
                                  {isAdmin ? (
                                    <input
                                      type="number"
                                      min="0"
                                      className="w-full text-center font-bold text-emerald-500 bg-transparent outline-none tabular-nums"
                                      value={record.assists}
                                      onChange={e => updateStat(p.id, 'assists', e.target.value)}
                                    />
                                  ) : (
                                    <span className="w-full text-center font-bold text-emerald-500 tabular-nums">{record.assists}</span>
                                  )}
                                </div>
                              </div>

                              {isAdmin && (
                                <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-2.5">
                                  <div className="flex items-center justify-between mb-1.5">
                                    <span className="text-[11px] font-bold text-amber-500">⭐ 오늘 활약도</span>
                                    <span className="text-[10px] text-amber-500/80">3점=중립 · 재클릭 시 취소</span>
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
                                              : darkMode
                                                ? 'bg-slate-900/80 text-slate-300 border border-white/10 hover:bg-amber-500/20'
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

                    {/* 포메이션 전술판 (프리셋 + 화살표 그리기 + PNG 저장) */}
                    <div className={`mt-5 pt-4 border-t ${theme.divider}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <p className={`text-xs font-bold ${theme.textSub}`}>📋 포메이션 전술판</p>
                        <div className="flex flex-wrap items-center gap-1">
                          {Object.entries(FORMATION_PRESETS).map(([key, preset]) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => applyFormationPreset(teamNo, teamPlayers, key)}
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border transition-colors ${
                                darkMode
                                  ? 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-200'
                                  : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-600'
                              }`}
                            >
                              {preset.label}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setArrowDrawModeTeam(prev => (prev === teamNo ? null : teamNo))}
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border transition-all ${
                              arrowDrawModeTeam === teamNo
                                ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-sm'
                                : darkMode ? 'bg-white/10 border-white/15 text-slate-300' : 'bg-white border-slate-200 text-slate-600'
                            }`}
                          >
                            ✏️ 화살표 {arrowDrawModeTeam === teamNo ? 'ON' : ''}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const bib = getBibObj(teamBibColors[teamNo], teamNo);
                              downloadFormationBoardImage({
                                date: selectedDate,
                                teamNo,
                                bibLabel: bib.label,
                                bibDot: bib.dot,
                                members: teamPlayers,
                                positions: formations[teamNo] || {},
                                arrows: tacticalArrows[teamNo] || []
                              });
                            }}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white"
                          >
                            📸 PNG
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFormations(prev => ({ ...prev, [teamNo]: {} }));
                              setTacticalArrows(prev => ({ ...prev, [teamNo]: [] }));
                            }}
                            className="text-[10px] font-semibold text-slate-400 hover:text-rose-500 px-1"
                          >
                            초기화
                          </button>
                        </div>
                      </div>

                      {arrowDrawModeTeam === teamNo && (
                        <p className="text-[11px] font-bold text-amber-500 mb-1.5">
                          ✏️ 전술판 위를 드래그해 패스·침투 화살표를 그려보세요!
                        </p>
                      )}

                      <div
                        className={`w-full h-48 sm:h-56 rounded-2xl relative overflow-hidden border border-white/40 shadow-inner select-none ${
                          arrowDrawModeTeam === teamNo ? 'cursor-crosshair touch-none' : ''
                        }`}
                        onDragOver={e => e.preventDefault()}
                        onDrop={e => handleDrop(e, teamNo)}
                        onPointerDown={e => handlePitchPointerDown(e, teamNo)}
                        onPointerMove={e => handlePitchPointerMove(e, teamNo)}
                        onPointerUp={() => handlePitchPointerUp(teamNo)}
                        onPointerLeave={() => handlePitchPointerUp(teamNo)}
                        style={{
                          backgroundImage: 'linear-gradient(to right, #15803d 50%, #16a34a 50%)',
                          backgroundSize: '20% 100%'
                        }}
                      >
                        <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-white/50 -translate-x-1/2 pointer-events-none" />
                        <div className="absolute top-1/2 left-1/2 w-16 h-16 sm:w-20 sm:h-20 border-2 border-white/50 rounded-full -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
                        <div className="absolute top-1/2 left-0 w-8 sm:w-10 h-20 sm:h-28 border-2 border-white/50 -translate-y-1/2 border-l-0 pointer-events-none" />
                        <div className="absolute top-1/2 right-0 w-8 sm:w-10 h-20 sm:h-28 border-2 border-white/50 -translate-y-1/2 border-r-0 pointer-events-none" />

                        {/* 전술 화살표 SVG 오버레이 */}
                        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none z-10">
                          <defs>
                            <marker id={`arrowhead-${teamNo}`} markerWidth="5" markerHeight="5" refX="3.5" refY="2.5" orient="auto">
                              <polygon points="0 0, 5 2.5, 0 5" fill="#facc15" />
                            </marker>
                          </defs>
                          {(tacticalArrows[teamNo] || []).map(a => (
                            <line
                              key={a.id}
                              x1={a.x1}
                              y1={a.y1}
                              x2={a.x2}
                              y2={a.y2}
                              stroke="#facc15"
                              strokeWidth="1.2"
                              strokeDasharray="2.2,1.4"
                              markerEnd={`url(#arrowhead-${teamNo})`}
                            />
                          ))}
                          {drawingArrow && drawingArrow.teamNo === teamNo && (
                            <line
                              x1={drawingArrow.x1}
                              y1={drawingArrow.y1}
                              x2={drawingArrow.x2}
                              y2={drawingArrow.y2}
                              stroke="#fde047"
                              strokeWidth="1.2"
                              strokeDasharray="2.2,1.4"
                              markerEnd={`url(#arrowhead-${teamNo})`}
                            />
                          )}
                        </svg>

                        {members.map(record => {
                          const p = players.find(pl => pl.id === record.player_id);
                          if (!p) return null;
                          const pos = formations[teamNo]?.[p.id];
                          if (!pos) return null;
                          return (
                            <div
                              key={p.id}
                              draggable={arrowDrawModeTeam !== teamNo}
                              onDragStart={e => handleDragStart(e, p.id, teamNo)}
                              className="absolute w-9 h-9 bg-slate-900/90 backdrop-blur-md text-white text-[11px] font-bold rounded-full flex items-center justify-center border-2 border-white shadow-lg cursor-grab transform -translate-x-1/2 -translate-y-1/2 z-20 hover:scale-110 transition-transform"
                              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                              title={p.name}
                            >
                              {p.name.slice(0, 2)}
                            </div>
                          );
                        })}
                      </div>

                      <div className={`flex flex-wrap gap-1.5 mt-2.5 min-h-[38px] p-2 rounded-2xl border border-dashed ${
                        darkMode ? 'bg-white/5 border-white/15' : 'bg-slate-50/90 border-slate-300/80'
                      }`}>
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
                                className={`px-2.5 py-1 border rounded-full text-xs font-bold cursor-grab shadow-sm ${
                                  darkMode
                                    ? 'bg-slate-900 border-blue-400/40 text-blue-300'
                                    : 'bg-white border-blue-200 text-blue-700 hover:bg-blue-50'
                                }`}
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
              })}
            </div>
          </div>
        )}

        {/* --- 5. 랭킹 --- */}
        {activeTab === 'scoreboard' && (
          <div className="space-y-4">
            {/* 시즌(1~12월) · 월간 어워드 결산 보드 */}
            <Card
              title={`🏆 ${seasonAwardData.periodLabel} 어워드`}
              subtitle={`1월~12월 정규 시즌 기준 · 총 ${seasonAwardData.matchCount}경기 결산`}
              darkMode={darkMode}
              action={
                <button
                  type="button"
                  onClick={() => downloadSeasonAwardImage(seasonAwardData)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-amber-950 shadow-sm transition-all active:scale-95"
                >
                  <Camera size={13} /> 어워드 PNG 저장
                </button>
              }
            >
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <div className={`inline-flex p-1 rounded-full ${darkMode ? 'bg-white/10' : 'bg-slate-100'}`}>
                  {[
                    { id: 'season', label: '연간 시즌 (1~12월)' },
                    { id: 'month', label: '월간 결산' }
                  ].map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAwardMode(opt.id)}
                      className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
                        awardMode === opt.id
                          ? 'bg-blue-600 text-white shadow-sm'
                          : theme.textSub
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <select
                  value={awardYear}
                  onChange={e => setAwardYear(e.target.value)}
                  className={`${theme.input} py-1.5 text-xs font-bold`}
                >
                  {availableSeasonYears.map(y => (
                    <option key={y} value={y}>{y}년</option>
                  ))}
                </select>

                {awardMode === 'month' && (
                  <select
                    value={awardMonth}
                    onChange={e => setAwardMonth(e.target.value)}
                    className={`${theme.input} py-1.5 text-xs font-bold`}
                  >
                    {Array.from({ length: 12 }).map((_, idx) => {
                      const mm = String(idx + 1).padStart(2, '0');
                      return <option key={mm} value={mm}>{idx + 1}월</option>;
                    })}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {[
                  {
                    icon: '🔥', label: '득점왕',
                    name: seasonAwardData.awards.topScorer?.name || '-',
                    stat: seasonAwardData.awards.topScorer ? `${seasonAwardData.awards.topScorer.goals}골` : '기록 없음',
                    accent: 'text-blue-500'
                  },
                  {
                    icon: '👟', label: '도움왕',
                    name: seasonAwardData.awards.topAssister?.name || '-',
                    stat: seasonAwardData.awards.topAssister ? `${seasonAwardData.awards.topAssister.assists}도움` : '기록 없음',
                    accent: 'text-emerald-500'
                  },
                  {
                    icon: '🗓️', label: '개근왕',
                    name: seasonAwardData.awards.topAttendance?.name || '-',
                    stat: seasonAwardData.awards.topAttendance ? `${seasonAwardData.awards.topAttendance.attendance}회 출석` : '기록 없음',
                    accent: 'text-amber-500'
                  },
                  {
                    icon: '📈', label: '효율왕 (MIP)',
                    name: seasonAwardData.awards.mip?.name || '-',
                    stat: seasonAwardData.awards.mip ? `경기당 ${seasonAwardData.awards.mip.ppg}공포` : '기록 없음',
                    accent: 'text-purple-500'
                  },
                  {
                    icon: '🤝', label: '최고의 콤비',
                    name: seasonAwardData.awards.bestDuo ? `${seasonAwardData.awards.bestDuo.nameA} × ${seasonAwardData.awards.bestDuo.nameB}` : '-',
                    stat: seasonAwardData.awards.bestDuo ? `같은 팀 ${seasonAwardData.awards.bestDuo.count}회` : '기록 없음',
                    accent: 'text-pink-500'
                  },
                ].map(item => (
                  <div key={item.label} className={`${theme.subcard} p-3.5 text-center flex flex-col justify-between`}>
                    <p className={`text-[11px] font-bold ${theme.textSub}`}>{item.icon} {item.label}</p>
                    <p className={`text-sm sm:text-base font-black ${theme.textTitle} mt-1.5 truncate`}>{item.name}</p>
                    <p className={`text-xs font-extrabold ${item.accent} mt-1 tabular-nums`}>{item.stat}</p>
                  </div>
                ))}
              </div>
            </Card>
            <div className="flex flex-wrap justify-center gap-2.5">
              <div className={`inline-flex backdrop-blur-xl border p-1 rounded-full shadow-sm ${
                darkMode ? 'bg-slate-900/75 border-white/15' : 'bg-white/75 border-white/80'
              }`}>
                {[
                  { id: 'all', label: '전체 기간' },
                  { id: 'year', label: '올해 시즌' },
                  { id: 'month', label: '이번 달' }
                ].map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => setRankingPeriodFilter(opt.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                      rankingPeriodFilter === opt.id
                        ? 'bg-blue-600 text-white shadow-sm'
                        : theme.textSub
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className={`inline-flex backdrop-blur-xl border p-1 rounded-full shadow-sm ${
                darkMode ? 'bg-slate-900/75 border-white/15' : 'bg-white/75 border-white/80'
              }`}>
                {[
                  { id: 'all', label: '전체 보기' },
                  { id: '남성', label: '남성' },
                  { id: '여성', label: '여성' }
                ].map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => setRankingGenderFilter(opt.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                      rankingGenderFilter === opt.id
                        ? darkMode ? 'bg-white/20 text-white shadow-sm' : 'bg-slate-900 text-white shadow-sm'
                        : theme.textSub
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

        {/* --- 6. 통계 탭 (베스트 콤비 TOP 5 포함) --- */}
        {activeTab === 'statistics' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className={`${theme.card} p-5 flex items-center justify-between`}>
                <div>
                  <p className={`${theme.textSub} text-xs font-semibold`}>진행된 총 경기수</p>
                  <p className={`text-3xl font-black ${theme.textTitle} mt-1 tabular-nums`}>{totalMatchCount}<span className="text-base font-bold text-slate-400 ml-0.5">회</span></p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-blue-500/15 text-blue-500 flex items-center justify-center">
                  <Calendar size={22} />
                </div>
              </div>
              <div className={`${theme.card} p-5 flex items-center justify-between`}>
                <div>
                  <p className={`${theme.textSub} text-xs font-semibold`}>정식 회원 수</p>
                  <p className={`text-3xl font-black ${theme.textTitle} mt-1 tabular-nums`}>{players.filter(p => p.group !== '게스트').length}<span className="text-base font-bold text-slate-400 ml-0.5">명</span></p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                  <Users size={22} />
                </div>
              </div>
              <div className={`${theme.card} p-5 flex items-center justify-between`}>
                <div>
                  <p className={`${theme.textSub} text-xs font-semibold`}>누적 총 득점</p>
                  <p className={`text-3xl font-black ${theme.textTitle} mt-1 tabular-nums`}>{records.reduce((acc, cur) => acc + cur.goals, 0)}<span className="text-base font-bold text-slate-400 ml-0.5">골</span></p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                  <Activity size={22} />
                </div>
              </div>
            </div>

            {/* 총총 FC 클럽 레코드 (명예의 기네스북) */}
            <Card title="🏅 총총 FC 클럽 레코드 (기네스북)" subtitle="역대 전체 경기 데이터 자동 집계 최고 기록" darkMode={darkMode}>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  {
                    icon: '⚽',
                    label: '한 경기 최다 득점',
                    name: clubRecords.maxSingleGoals?.name || '-',
                    stat: clubRecords.maxSingleGoals ? `${clubRecords.maxSingleGoals.value}골` : '기록 없음',
                    sub: clubRecords.maxSingleGoals?.date || '',
                    color: 'text-blue-500'
                  },
                  {
                    icon: '👟',
                    label: '한 경기 최다 도움',
                    name: clubRecords.maxSingleAssists?.name || '-',
                    stat: clubRecords.maxSingleAssists ? `${clubRecords.maxSingleAssists.value}도움` : '기록 없음',
                    sub: clubRecords.maxSingleAssists?.date || '',
                    color: 'text-emerald-500'
                  },
                  {
                    icon: '🔥',
                    label: '한 경기 최다 공포',
                    name: clubRecords.maxSinglePoints?.name || '-',
                    stat: clubRecords.maxSinglePoints ? `${clubRecords.maxSinglePoints.value}공포 (${clubRecords.maxSinglePoints.goals}G ${clubRecords.maxSinglePoints.assists}A)` : '기록 없음',
                    sub: clubRecords.maxSinglePoints?.date || '',
                    color: 'text-rose-500'
                  },
                  {
                    icon: '🗓️',
                    label: '최장 연속 출석',
                    name: clubRecords.longestStreak?.name || '-',
                    stat: clubRecords.longestStreak ? `${clubRecords.longestStreak.value}경기 연속` : '기록 없음',
                    sub: '철강왕 레코드',
                    color: 'text-amber-500'
                  },
                  {
                    icon: '👑',
                    label: '역대 통산 최다 공포',
                    name: clubRecords.allTimeTopPoints?.name || '-',
                    stat: clubRecords.allTimeTopPoints ? `${clubRecords.allTimeTopPoints.value}공포 (${clubRecords.allTimeTopPoints.goals}G ${clubRecords.allTimeTopPoints.assists}A)` : '기록 없음',
                    sub: '클럽 레전드',
                    color: 'text-purple-500'
                  },
                  {
                    icon: '🏟️',
                    label: '최다 인원 참석 경기',
                    name: clubRecords.biggestMatch?.date || '-',
                    stat: clubRecords.biggestMatch ? `총 ${clubRecords.biggestMatch.value}명 참석` : '기록 없음',
                    sub: '역대 최고 열기',
                    color: 'text-indigo-500'
                  },
                ].map(rec => (
                  <div key={rec.label} className={`${theme.subcard} p-3.5 flex flex-col justify-between`}>
                    <p className={`text-[11px] font-bold ${theme.textSub}`}>{rec.icon} {rec.label}</p>
                    <p className={`text-sm sm:text-base font-black ${theme.textTitle} mt-1.5 truncate`}>{rec.name}</p>
                    <p className={`text-xs font-extrabold ${rec.color} mt-0.5 tabular-nums`}>{rec.stat}</p>
                    {rec.sub && <p className="text-[10px] text-slate-400 mt-0.5 tabular-nums">{rec.sub}</p>}
                  </div>
                ))}
              </div>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <Card title={<><TrendingUp size={18} className="text-blue-500" /> 최근 경기 참석 트렌드</>} subtitle="최근 10경기 기준" darkMode={darkMode}>
                <div className="h-[220px] md:h-[270px] w-full mt-2">
                  {attendanceTrendData.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-slate-400 text-sm">데이터가 없습니다.</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={attendanceTrendData} margin={{ top: 16, right: 8, left: -24, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={darkMode ? '#334155' : '#e2e8f0'} />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} allowDecimals={false} axisLine={false} tickLine={false} />
                        <Tooltip
                          cursor={{ fill: 'rgba(59,130,246,0.08)' }}
                          contentStyle={{
                            borderRadius: '14px',
                            border: '1px solid rgba(255,255,255,0.2)',
                            backgroundColor: darkMode ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.95)',
                            color: darkMode ? '#f8fafc' : '#0f172a'
                          }}
                        />
                        <Bar dataKey="참석 인원" fill="#3B82F6" radius={[10, 10, 4, 4]} barSize={26} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </Card>

              <Card title={<><PieChartIcon size={18} className="text-indigo-500" /> 회원 구성 비율</>} darkMode={darkMode}>
                <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-4 py-2">
                  <div className="flex flex-col items-center justify-center relative h-[210px] w-full">
                    <p className={`text-xs font-bold ${theme.textSub} mb-1`}>회원 등급</p>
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
                    <p className={`text-xs font-bold ${theme.textSub} mb-1`}>성비 (정식회원)</p>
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
                    <p className={`text-xs font-bold ${theme.textSub} mb-1`}>스타즈 유형</p>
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

            {/* 환상의 콤비 TOP 5 */}
            <Card title={<><Sparkles size={18} className="text-amber-500" /> 총총 FC 환상의 콤비 TOP 5</>} subtitle="같은 팀 2경기 이상 출전 조합의 경기당 합작 공격포인트 순위" darkMode={darkMode}>
              {clubTopCombos.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {clubTopCombos.map((combo, idx) => (
                    <div key={`${combo.p1.id}-${combo.p2.id}`} className={`${theme.subcard} p-4 flex items-center justify-between gap-3`}>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className={`w-5 h-5 rounded-full text-[11px] font-black flex items-center justify-center ${
                            idx === 0 ? 'bg-amber-400 text-amber-950' : 'bg-blue-500/15 text-blue-500'
                          }`}>
                            {idx + 1}
                          </span>
                          <span className={`font-extrabold text-sm ${theme.textTitle} truncate`}>
                            {combo.p1.name} 🤝 {combo.p2.name}
                          </span>
                        </div>
                        <p className={`text-xs ${theme.textSub}`}>
                          같은 팀 {combo.sharedGames}경기 · 합작 {combo.combinedPoints}공포
                        </p>
                      </div>
                      <span className="text-xs font-extrabold bg-blue-500/15 text-blue-500 px-2.5 py-1 rounded-full shrink-0 tabular-nums">
                        {combo.avgPoints}/경기
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-sm text-slate-400 py-6">같은 팀 2경기 이상 함께 뛴 조합이 쌓이면 자동으로 표시됩니다.</p>
              )}
            </Card>
          </div>
        )}
      </main>

      {/* --- 전광판 실시간 득점자 선택 바텀시트 --- */}
      {liveGoalModal.open && (() => {
        const teamMembers = records
          .filter(r => r.date === selectedDate && Number(r.team) === Number(liveGoalModal.teamNo))
          .map(r => players.find(p => p.id === r.player_id))
          .filter(Boolean);

        return (
          <div className={`${theme.modalBackdrop} z-[95]`}>
            <div className={`${theme.modalSheet} w-full max-w-md max-h-[85vh]`}>
              <div className="w-10 h-1 bg-slate-400/50 rounded-full mx-auto mt-3 sm:hidden" />
              <div className={`px-6 py-4 border-b ${theme.divider} flex justify-between items-center`}>
                <div>
                  <h2 className={`text-base font-extrabold ${theme.textTitle}`}>
                    ⚽ TEAM {liveGoalModal.teamNo} 득점 기록
                  </h2>
                  <p className={`text-xs ${theme.textSub}`}>득점자와 도움자를 선택하면 DB에 즉시 반영됩니다</p>
                </div>
                <button
                  onClick={() => setLiveGoalModal({ open: false, slot: 1, teamNo: 1 })}
                  className={theme.closeBtn}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-5">
                <div>
                  <p className="text-xs font-bold text-blue-500 mb-2">1. 득점자 선택 (필수)</p>
                  <div className="flex flex-wrap gap-2">
                    {teamMembers.map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setLiveScorerId(p.id);
                          if (liveAssisterId === p.id) setLiveAssisterId('');
                        }}
                        className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-all ${
                          liveScorerId === p.id
                            ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                            : darkMode ? 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-emerald-500 mb-2">2. 어시스트 선택 (선택사항)</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setLiveAssisterId('')}
                      className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-all ${
                        liveAssisterId === ''
                          ? 'bg-slate-600 text-white border-slate-600'
                          : darkMode ? 'bg-white/5 border-white/15 text-slate-300' : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      어시 없음
                    </button>
                    {teamMembers
                      .filter(p => p.id !== liveScorerId)
                      .map(p => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setLiveAssisterId(p.id)}
                          className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-all ${
                            liveAssisterId === p.id
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                              : darkMode ? 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {p.name}
                        </button>
                      ))}
                  </div>
                </div>
              </div>

              <div className={`p-4 border-t ${theme.divider} flex gap-2`}>
                <button
                  type="button"
                  onClick={() => handleConfirmLiveGoal(true)}
                  className={`flex-1 py-3 rounded-2xl text-xs font-bold ${
                    darkMode ? 'bg-white/10 text-slate-200 hover:bg-white/15' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  점수만 +1
                </button>
                <button
                  type="button"
                  disabled={!liveScorerId}
                  onClick={() => handleConfirmLiveGoal(false)}
                  className={`flex-[2] py-3 rounded-2xl text-xs font-bold text-white shadow-sm transition-all ${
                    liveScorerId ? 'bg-blue-600 hover:bg-blue-700' : 'bg-blue-400/50 cursor-not-allowed'
                  }`}
                >
                  득점 기록 반영 (+1)
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* --- 각종 모달 (One UI 바텀시트 × Liquid Glass) --- */}
      {starsModalConfig.isOpen && (
        <div className={`${theme.modalBackdrop} z-[100]`}>
          <div className={`${theme.modalSheet} w-full max-w-sm`}>
            <div className="w-10 h-1 bg-slate-400/50 rounded-full mx-auto mt-3 sm:hidden" />
            <div className={`px-6 py-4 border-b ${theme.divider} flex justify-between items-center`}>
              <h2 className={`text-base font-bold ${theme.textTitle} flex items-center gap-2`}>
                <Star size={18} className="fill-blue-500 text-blue-500" /> 스타즈 가입유형 설정
              </h2>
              <button onClick={closeStarsModal} className={theme.closeBtn}>
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div className={`flex gap-1.5 p-1 rounded-2xl ${darkMode ? 'bg-white/10' : 'bg-slate-100'}`}>
                <label className={`flex-1 text-center py-2.5 rounded-xl cursor-pointer font-bold text-xs transition-all ${starsModalData.option === '연납형' ? (darkMode ? 'bg-blue-600 text-white' : 'bg-white shadow-sm text-blue-700') : theme.textSub}`}>
                  <input type="radio" name="starsOption" value="연납형" className="hidden" checked={starsModalData.option === '연납형'} onChange={e => setStarsModalData({ ...starsModalData, option: e.target.value })} />
                  연납형 (12만원)
                </label>
                <label className={`flex-1 text-center py-2.5 rounded-xl cursor-pointer font-bold text-xs transition-all ${starsModalData.option === '반납형' ? (darkMode ? 'bg-blue-600 text-white' : 'bg-white shadow-sm text-blue-700') : theme.textSub}`}>
                  <input type="radio" name="starsOption" value="반납형" className="hidden" checked={starsModalData.option === '반납형'} onChange={e => setStarsModalData({ ...starsModalData, option: e.target.value })} />
                  반납형 (6만원)
                </label>
              </div>
              {starsModalData.option === '반납형' && (
                <div className="bg-blue-500/10 p-4 rounded-2xl border border-blue-500/20">
                  <label className="block text-xs font-bold mb-2 text-blue-500">기준 날짜 선택</label>
                  <input
                    type="date"
                    className={`${theme.input} w-full`}
                    value={starsModalData.startDate}
                    onChange={e => setStarsModalData({ ...starsModalData, startDate: e.target.value })}
                  />
                </div>
              )}
            </div>
            <div className={`px-6 py-4 border-t ${theme.divider} flex gap-2.5`}>
              <button onClick={closeStarsModal} className={`flex-1 py-3 border rounded-2xl font-bold text-sm ${darkMode ? 'bg-white/10 border-white/10 text-slate-200' : 'bg-white border-slate-200 text-slate-700'}`}>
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
        <div className={`${theme.modalBackdrop} z-[100]`}>
          <div className={`${theme.modalSheet} w-full max-w-md max-h-[90vh]`}>
            <div className="w-10 h-1 bg-slate-400/50 rounded-full mx-auto mt-3 sm:hidden" />
            <div className={`px-6 py-4 border-b ${theme.divider} flex justify-between items-center shrink-0`}>
              <h2 className={`text-base font-bold ${theme.textTitle} flex items-center gap-2`}>
                <span className="w-7 h-7 rounded-full bg-[#FEE500] text-[#191919] flex items-center justify-center">
                  <MessageCircle size={15} className="fill-current" />
                </span>
                투표 공유 템플릿 선택
              </h2>
              <button onClick={() => setShowShareModal(false)} className={theme.closeBtn}>
                <X size={18} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              <div className={`flex gap-1.5 p-1 rounded-2xl ${darkMode ? 'bg-white/10' : 'bg-slate-100'}`}>
                {['기본형', '게스트용', '커스텀'].map(type => (
                  <button
                    key={type}
                    onClick={() => setShareTemplate(type)}
                    className={`flex-1 py-2 rounded-xl font-bold text-xs transition-all ${
                      shareTemplate === type ? (darkMode ? 'bg-blue-600 text-white' : 'bg-white text-blue-700 shadow-sm') : theme.textSub
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

              {shareTemplate === '커스텀' && (
                <div className="bg-indigo-500/10 border border-indigo-500/20 p-4 rounded-2xl space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-indigo-500 mb-1.5">✏️ 커스텀 공지 제목</label>
                    <input
                      type="text"
                      value={customShareTitle}
                      onChange={e => setCustomShareTitle(e.target.value)}
                      placeholder="예: 총총 FC × OO대학교 친선전 안내‼️"
                      maxLength={60}
                      className={`${theme.input} w-full font-semibold`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-indigo-500 mb-1.5">💬 안내 멘트 (직접 작성)</label>
                    <textarea
                      rows={3}
                      value={customShareMessage}
                      onChange={e => setCustomShareMessage(e.target.value)}
                      placeholder="예: 안녕하세요 총총FC 여러분! 이번 경기는 특별 친선전으로 진행됩니다 ⚽"
                      maxLength={300}
                      className={`${theme.input} w-full leading-relaxed`}
                    />
                  </div>
                  <p className="text-[11px] text-indigo-400">
                    제목과 안내 멘트만 자유롭게 작성되며, 날짜·장소·투표 대상·참가비·계좌·마감시간은 자동으로 고정 입력됩니다.
                  </p>
                </div>
              )}

              <div className={`${theme.subcard} p-4`}>
                <span className="text-[11px] font-bold text-slate-400 mb-2 block">미리보기</span>
                <pre className={`text-xs sm:text-sm ${theme.textTitle} whitespace-pre-wrap font-sans leading-relaxed`}>
                  {getShareText(shareTemplate)}
                </pre>
              </div>
            </div>
            <div className={`p-4 border-t ${theme.divider} shrink-0`}>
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
        <div className={`${theme.modalBackdrop} z-[80]`}>
          <form onSubmit={handleAddGuest} className={`${theme.modalSheet} w-full max-w-sm`}>
            <div className="w-10 h-1 bg-slate-400/50 rounded-full mx-auto mt-3 sm:hidden" />
            <div className={`px-6 py-4 border-b ${theme.divider} flex justify-between items-center`}>
              <h2 className={`text-base font-bold ${theme.textTitle} flex items-center gap-2`}>
                <UserPlus size={18} className="text-emerald-500" /> 당일 게스트 1초 추가
              </h2>
              <button type="button" onClick={() => setShowGuestModal(false)} className={theme.closeBtn}>
                <X size={18} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className={`block text-xs font-bold mb-1.5 ${theme.textSub}`}>이름 <span className="text-rose-500">*</span></label>
                <input
                  required
                  type="text"
                  className={`${theme.input} w-full`}
                  placeholder="예: 홍길동"
                  value={guestForm.name}
                  onChange={e => setGuestForm({ ...guestForm, name: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-bold mb-1.5 ${theme.textSub}`}>성별</label>
                  <select
                    className={`${theme.input} w-full`}
                    value={guestForm.gender}
                    onChange={e => setGuestForm({ ...guestForm, gender: e.target.value })}
                  >
                    <option value="남성" disabled={voteGender === '여성'}>남성{voteGender === '여성' ? ' (불가)' : ''}</option>
                    <option value="여성" disabled={voteGender === '남성'}>여성{voteGender === '남성' ? ' (불가)' : ''}</option>
                  </select>
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-1.5 ${theme.textSub}`}>기본 실력 (1~10)</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    className={`${theme.input} w-full text-center font-bold`}
                    value={guestForm.level}
                    onChange={e => setGuestForm({ ...guestForm, level: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5 text-blue-500">누가 초대했나요?</label>
                <select
                  className={`${theme.input} w-full font-semibold`}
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
            <div className={`p-4 border-t ${theme.divider}`}>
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
        <div className={`${theme.modalBackdrop} z-[60]`}>
          <div className={`${theme.modalSheet} w-full max-w-md max-h-[90vh]`}>
            <div className="w-10 h-1 bg-slate-400/50 rounded-full mx-auto mt-3 sm:hidden" />
            <div className={`px-6 py-4 border-b ${theme.divider} flex justify-between items-center shrink-0`}>
              <div>
                <h2 className={`text-lg font-extrabold ${theme.textTitle} flex items-center gap-2`}>
                  <Calendar size={18} className="text-blue-500" /> {selectedDate} 투표
                </h2>
                <p className={`text-[11px] ${theme.textSub} mt-0.5`}>본인 이름을 누르면 즉시 저장됩니다</p>
              </div>
              <button onClick={() => setShowVoteModal(false)} className={theme.closeBtn}>
                <X size={18} />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
              <div className="bg-blue-500/10 border border-blue-500/20 px-4 py-3 rounded-2xl text-xs space-y-1">
                <p>🏟️ <b>장소:</b> <span className="whitespace-pre-line">{matchLocation.trim() || '미정'}</span></p>
                <p className="text-indigo-500 font-bold">👥 투표 대상: {getVoteTargetLabel()}</p>
              </div>

              {hasParty && (
                <div className="bg-purple-500/10 border border-purple-500/20 px-4 py-2.5 rounded-2xl text-center">
                  <p className="text-xs text-purple-500 font-bold">🍻 오늘 뒷풀이가 있어요! 참석 시 🍺 버튼을 눌러주세요.</p>
                </div>
              )}

              <div className="relative">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="내 이름 빠르게 찾기..."
                  value={voteSearch}
                  onChange={e => setVoteSearch(e.target.value)}
                  className={`${theme.input} w-full pl-9 py-2.5 rounded-full text-xs`}
                />
              </div>

              {/* 고정된 내 프로필 최상단 1초 투표 카드 */}
              {(() => {
                const pinnedMe = players.find(p => String(p.id) === String(myPlayerId));
                if (!pinnedMe) return null;
                if (voteSearch.trim() && !pinnedMe.name.toLowerCase().includes(voteSearch.trim().toLowerCase())) return null;
                const isChecked = tempAttendance.includes(pinnedMe.id);
                const isPartyChecked = records.find(r => r.player_id === pinnedMe.id && r.date === selectedDate)?.party_attendance;
                const blocked = voteGender !== 'all' && voteGender !== pinnedMe.gender;
                const canClick = isChecked || !blocked;
                return (
                  <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-2xl p-3 space-y-2">
                    <span className="text-[11px] font-extrabold text-indigo-500 flex items-center gap-1">
                      ⭐ 고정된 내 프로필 (원터치 투표)
                    </span>
                    <div className="flex items-stretch h-[46px]">
                      <div
                        onClick={() => canClick && handleToggleAttendance(pinnedMe.id)}
                        className={`flex-1 min-w-0 px-3.5 flex justify-between items-center rounded-2xl border transition-all ${
                          isChecked
                            ? 'bg-blue-600 text-white border-blue-600 shadow-sm cursor-pointer'
                            : blocked
                              ? 'bg-slate-200/60 text-slate-400 border-slate-200 cursor-not-allowed'
                              : darkMode ? 'bg-slate-900/80 hover:bg-slate-900 border-white/15 cursor-pointer' : 'bg-white hover:bg-slate-50 border-indigo-200 cursor-pointer'
                        }`}
                      >
                        <span className="font-extrabold text-sm truncate">{pinnedMe.name}</span>
                        <span className="text-xs font-bold shrink-0">
                          {isChecked ? '✓ 참석 완료' : blocked ? '🔒 제한' : '눌러서 참석'}
                        </span>
                      </div>
                      {hasParty && isChecked && (
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            handleToggleParty(pinnedMe.id);
                          }}
                          className={`w-12 ml-1.5 rounded-2xl border flex items-center justify-center font-bold text-sm transition-colors ${
                            isPartyChecked
                              ? 'bg-amber-400 border-amber-500 text-amber-950'
                              : darkMode ? 'bg-white/10 border-white/15 text-slate-200' : 'bg-white border-slate-200 text-slate-600'
                          }`}
                          title="뒷풀이 참석 토글"
                        >
                          🍺
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}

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
                        <span className={`text-xs font-bold ${theme.textSub}`}>{gender}</span>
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
                                    ? 'bg-blue-500/15 border-blue-500/60 shadow-sm cursor-pointer'
                                    : genderBlocked
                                      ? darkMode ? 'bg-white/5 border-white/5 text-slate-500 cursor-not-allowed' : 'bg-slate-100 border-slate-200/70 text-slate-400 cursor-not-allowed'
                                      : darkMode ? 'bg-white/5 hover:bg-white/10 border-white/10 cursor-pointer' : 'bg-white/90 hover:bg-white border-slate-200/80 cursor-pointer'
                                }`}
                              >
                                <div className="truncate pr-1 text-sm">
                                  <PlayerName player={p} records={records} hideBadge={true} darkMode={darkMode} />
                                </div>
                                {genderBlocked && !isChecked ? (
                                  <Lock size={13} className="text-slate-400 shrink-0" />
                                ) : (
                                  <div
                                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                      isChecked ? 'bg-blue-600 text-white' : 'border border-slate-400/60'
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
                                        : darkMode ? 'bg-white/10 border-white/15 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-500'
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
              <div className="px-5 py-3.5 border-t border-purple-500/20 bg-purple-500/10 shrink-0">
                <p className="text-xs font-bold text-purple-500 mb-2">🍻 뒷풀이만 참석하는 인원 (경기 X)</p>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="이름 입력 (예: 홍길동)"
                    className={`${theme.input} flex-1 py-2 text-xs`}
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
                      className={`border px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 ${
                        darkMode ? 'bg-slate-900 border-purple-400/30 text-purple-300' : 'bg-white border-purple-200 text-purple-700'
                      }`}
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

            <div className={`p-4 border-t ${theme.divider} shrink-0 space-y-2`}>
              {isGuestDay && (
                <button
                  onClick={() => {
                    if (voteGender === '남성' || voteGender === '여성') {
                      setGuestForm(prev => ({ ...prev, gender: voteGender }));
                    }
                    setShowGuestModal(true);
                  }}
                  className="w-full bg-emerald-500/15 hover:bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 py-2.5 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <UserPlus size={16} /> 내 지인(게스트) 투표 명단에 추가하기
                </button>
              )}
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
        <div className={`${theme.modalBackdrop} z-[90]`}>
          <form onSubmit={handleLogin} className={`${theme.modalSheet} w-full max-w-sm p-6 gap-4`}>
            <div className="w-10 h-1 bg-slate-400/50 rounded-full mx-auto sm:hidden" />
            <div className="text-center">
              <h2 className={`text-lg font-extrabold ${theme.textTitle}`}>운영진 로그인</h2>
              <p className={`text-xs ${theme.textSub} mt-1`}>운영진 계정으로 로그인하세요</p>
            </div>
            <div>
              <label className={`block text-xs font-bold ${theme.textSub} mb-1.5`}>이메일</label>
              <input
                type="email"
                required
                className={`${theme.input} w-full`}
                value={loginEmail}
                onChange={e => setLoginEmail(e.target.value)}
              />
            </div>
            <div>
              <label className={`block text-xs font-bold ${theme.textSub} mb-1.5`}>비밀번호</label>
              <input
                type="password"
                required
                className={`${theme.input} w-full`}
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
              />
            </div>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className={`flex-1 py-3 rounded-2xl font-bold text-sm ${darkMode ? 'bg-white/10 text-slate-200' : 'bg-slate-100 text-slate-700'}`}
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

      {showCompareModal && (
        <PlayerCompareModal
          players={players}
          records={records}
          schedules={schedules}
          onClose={() => setShowCompareModal(false)}
          darkMode={darkMode}
        />
      )}

      {detailPlayer && (
        <PlayerDetailModal
          player={detailPlayer}
          players={players}
          records={records}
          schedules={schedules}
          totalMatches={totalMatchCount}
          onClose={() => setDetailPlayer(null)}
          darkMode={darkMode}
        />
      )}

      {movePlayerTarget && (
        <MoveTeamModal
          player={movePlayerTarget.p}
          currentTeam={movePlayerTarget.teamNo}
          teamCount={maxTeamsToday}
          onMove={handleMoveTeam}
          onClose={() => setMovePlayerTarget(null)}
          darkMode={darkMode}
        />
      )}

      {showPartyListModal && upcomingMatch && (
        <div className={`${theme.modalBackdrop} z-[100]`}>
          <div className={`${theme.modalSheet} w-full max-w-sm max-h-[80vh]`}>
            <div className="w-10 h-1 bg-slate-400/50 rounded-full mx-auto mt-3 sm:hidden" />
            <div className={`px-6 py-4 border-b ${theme.divider} flex justify-between items-center shrink-0`}>
              <h2 className={`text-base font-bold ${theme.textTitle}`}>🍻 뒷풀이 전체 명단</h2>
              <button onClick={() => setShowPartyListModal(false)} className={theme.closeBtn}>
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
                      <h3 className={`text-xs font-bold ${theme.textSub} mb-2.5`}>⚽ 경기 뛰고 참석 ({matchPartyPlayers.length}명)</h3>
                      <div className="flex flex-wrap gap-1.5">
                        {matchPartyPlayers.map(p => (
                          <span key={p.id} className="bg-blue-500/15 text-blue-500 px-3 py-1 rounded-full text-xs font-bold">
                            {p.name}
                          </span>
                        ))}
                        {matchPartyPlayers.length === 0 && <span className="text-xs text-slate-400">없음</span>}
                      </div>
                    </div>
                    <div>
                      <h3 className={`text-xs font-bold ${theme.textSub} mb-2.5`}>🍺 경기 안 뛰고 참석 ({partyOnlyGuests.length}명)</h3>
                      <div className="flex flex-wrap gap-1.5">
                        {partyOnlyGuests.map((name, idx) => (
                          <span key={idx} className="bg-purple-500/15 text-purple-500 px-3 py-1 rounded-full text-xs font-bold">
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
            <div className={`p-4 border-t ${theme.divider} shrink-0`}>
              <button
                onClick={() => setShowPartyListModal(false)}
                className={`w-full py-3 rounded-2xl font-bold text-sm ${darkMode ? 'bg-white/10 text-slate-200' : 'bg-slate-200/80 text-slate-800'}`}
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- 신입 · 게스트용 총총 FC 웰컴 가이드 모달 --- */}
      {showGuideModal && (
        <div className={`${theme.modalBackdrop} z-[108]`}>
          <div className={`${theme.modalSheet} w-full max-w-md max-h-[88vh]`}>
            <div className="w-10 h-1 bg-slate-400/50 rounded-full mx-auto mt-3 sm:hidden" />
            <div className={`px-6 py-4 border-b ${theme.divider} flex justify-between items-center shrink-0`}>
              <div>
                <h2 className={`text-base font-extrabold ${theme.textTitle}`}>📘 총총 FC 웰컴 가이드</h2>
                <p className={`text-[11px] ${theme.textSub}`}>신입 회원 & 게스트 필수 안내 (@yonsei_gsa.fc)</p>
              </div>
              <button onClick={() => setShowGuideModal(false)} className={theme.closeBtn}>
                <X size={18} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-3.5 text-xs sm:text-sm">
              <div className={`${theme.subcard} p-4 space-y-1.5`}>
                <h3 className={`font-extrabold ${theme.textTitle}`}>💰 참가비 & 스타즈 혜택</h3>
                <p className={theme.textSub}>• 스타즈 회원: <strong className="text-blue-500">참가비 면제</strong> (연납 12만원 / 반납 6만원)</p>
                <p className={theme.textSub}>• 일반 회원 & 게스트: <strong className={theme.textTitle}>10,000원</strong> (입금 완료 시 참석 확정)</p>
                <p className={theme.textSub}>• 게스트 입금자명: <strong className={theme.textTitle}>초대자(게스트명)</strong> 형식으로 입금</p>
                <button
                  type="button"
                  onClick={handleCopyAccount}
                  className={`mt-2 inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full transition-colors ${
                    copiedAccount
                      ? 'bg-emerald-500 text-white'
                      : 'bg-blue-500/15 hover:bg-blue-500/25 text-blue-500'
                  }`}
                >
                  {copiedAccount ? <Check size={12} /> : <Copy size={12} />}
                  {copiedAccount ? '계좌 복사 완료!' : '79422633613 카카오뱅크 복사'}
                </button>
              </div>

              <div className={`${theme.subcard} p-4 space-y-1.5`}>
                <h3 className={`font-extrabold ${theme.textTitle}`}>⏰ 경기 시간 & 매너 규정</h3>
                <p className={theme.textSub}>• 경기 시작 <strong className={theme.textTitle}>10분 전 도착 및 환복</strong>을 권장합니다.</p>
                <p className={theme.textSub}>• 경기 시작 <strong className="text-rose-500">10분 이후 도착 시 지각비</strong>가 발생합니다.</p>
                <p className={theme.textSub}>• 부상 방지를 위해 무리한 태클을 지양하고 서로 배려하는 매너 풋살을 지향합니다.</p>
              </div>

              <div className={`${theme.subcard} p-4 space-y-2`}>
                <h3 className={`font-extrabold ${theme.textTitle}`}>🎒 경기 전 준비물 체크리스트</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { key: 'shoes', label: '풋살화' },
                    { key: 'water', label: '개인 물 · 수건' },
                    { key: 'uniform', label: '편한 운동복' }
                  ].map(item => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setGuideChecklist(prev => ({ ...prev, [item.key]: !prev[item.key] }))}
                      className={`px-3 py-2 rounded-xl border text-left text-xs font-bold flex items-center gap-2 transition-all ${
                        guideChecklist[item.key]
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                          : darkMode ? 'bg-white/5 border-white/10 text-slate-300' : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      <span>{guideChecklist[item.key] ? '✅' : '⬜'}</span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className={`p-4 border-t ${theme.divider} shrink-0`}>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-full py-3 rounded-2xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
              >
                확인했어요
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- 업데이트 공지 팝업 (What's New) --- */}
      {showUpdateModal && (
        <div className={`${theme.modalBackdrop} z-[110]`}>
          <div className={`${theme.modalSheet} w-full max-w-md max-h-[88vh]`}>
            <div className="w-10 h-1 bg-slate-400/50 rounded-full mx-auto mt-3 sm:hidden" />
            <div className={`px-6 py-4 border-b ${theme.divider} flex justify-between items-center shrink-0`}>
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm">
                  <Sparkles size={16} />
                </span>
                <div>
                  <h2 className={`text-base font-extrabold ${theme.textTitle}`}>총총 FC 업데이트 안내</h2>
                  <p className={`text-[11px] font-semibold ${theme.textSub}`}>v{APP_UPDATE_VERSION} · 새로운 기능이 추가되었어요</p>
                </div>
              </div>
              <button onClick={() => setShowUpdateModal(false)} className={theme.closeBtn}>
                <X size={18} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-3">
              {APP_UPDATE_NOTES.map((item, idx) => (
                <div key={idx} className={`${theme.subcard} p-4`}>
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                        item.badge === 'NEW'
                          ? 'bg-blue-600 text-white'
                          : 'bg-indigo-500/15 text-indigo-500'
                      }`}
                    >
                      {item.badge}
                    </span>
                    <h3 className={`text-sm font-extrabold ${theme.textTitle}`}>{item.title}</h3>
                  </div>
                  <p className={`text-xs leading-relaxed ${theme.textSub}`}>{item.desc}</p>
                </div>
              ))}
            </div>

            <div className={`p-4 border-t ${theme.divider} flex gap-2 shrink-0`}>
              <button
                type="button"
                onClick={() => {
                  try { localStorage.setItem('chong2_update_dismissed', APP_UPDATE_VERSION); } catch (e) {}
                  setShowUpdateModal(false);
                }}
                className={`flex-1 py-3 rounded-2xl text-xs font-bold transition-colors ${
                  darkMode ? 'bg-white/10 hover:bg-white/15 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                다시 보지 않기
              </button>
              <button
                type="button"
                onClick={() => setShowUpdateModal(false)}
                className="flex-[1.5] py-3 rounded-2xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors"
              >
                확인했어요
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- 경기 종료 원클릭 리캡 (카톡 텍스트 + 인스타 스토리 9:16 PNG) --- */}
      {showRecapModal && (() => {
        const recapInfo = getTodayRecapSummary();
        const recapText = getRecapKakaoText();
        return (
          <div className={`${theme.modalBackdrop} z-[105]`}>
            <div className={`${theme.modalSheet} w-full max-w-md max-h-[90vh]`}>
              <div className="w-10 h-1 bg-slate-400/50 rounded-full mx-auto mt-3 sm:hidden" />
              <div className={`px-6 py-4 border-b ${theme.divider} flex justify-between items-center shrink-0`}>
                <div>
                  <h2 className={`text-base font-extrabold ${theme.textTitle} flex items-center gap-2`}>
                    <Sparkles size={17} className="text-indigo-500" /> {selectedDate} 경기 리캡
                  </h2>
                  <p className={`text-[11px] ${theme.textSub}`}>카톡 요약 복사 & 인스타 스토리 카드 PNG 저장</p>
                </div>
                <button onClick={() => setShowRecapModal(false)} className={theme.closeBtn}>
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 overflow-y-auto flex-1 space-y-4">
                <div className={`flex gap-1.5 p-1 rounded-2xl ${darkMode ? 'bg-white/10' : 'bg-slate-100'}`}>
                  {[
                    { id: 'story', label: '📱 스토리용 (9:16)' },
                    { id: 'feed', label: '🖼️ 피드용 (1:1)' }
                  ].map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRecapCardFormat(opt.id)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                        recapCardFormat === opt.id
                          ? darkMode ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-blue-700 shadow-sm'
                          : theme.textSub
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className={`block text-[11px] font-bold ${theme.textSub} mb-1`}>인스타 계정 표기</label>
                    <input
                      type="text"
                      value={recapInstaHandle}
                      onChange={e => {
                        setRecapInstaHandle(e.target.value);
                        try { localStorage.setItem('chong2_insta_handle', e.target.value); } catch (err) {}
                      }}
                      placeholder="@yonsei_gsa.fc"
                      className={`${theme.input} w-full text-xs font-bold`}
                    />
                  </div>
                  <div>
                    <label className={`block text-[11px] font-bold ${theme.textSub} mb-1`}>카드 한 줄 코멘트 (선택)</label>
                    <input
                      type="text"
                      value={recapHighlightNote}
                      onChange={e => setRecapHighlightNote(e.target.value)}
                      placeholder="예: 오늘도 불태웠다 총총 FC 🔥"
                      maxLength={34}
                      className={`${theme.input} w-full text-xs`}
                    />
                  </div>
                </div>

                <div className={`${theme.subcard} p-4`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold text-slate-400">카톡 공유용 요약 미리보기</span>
                    <button
                      type="button"
                      onClick={handleCopyRecapText}
                      className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full transition-colors ${
                        copiedRecapText
                          ? 'bg-emerald-500 text-white'
                          : 'bg-blue-500/15 text-blue-500 hover:bg-blue-500/25'
                      }`}
                    >
                      {copiedRecapText ? <Check size={11} /> : <Copy size={11} />}
                      {copiedRecapText ? '복사 완료!' : '텍스트 복사'}
                    </button>
                  </div>
                  <pre className={`text-xs ${theme.textTitle} whitespace-pre-wrap font-sans leading-relaxed`}>
                    {recapText}
                  </pre>
                </div>
              </div>

              <div className={`p-4 border-t ${theme.divider} flex gap-2 shrink-0`}>
                <button
                  type="button"
                  onClick={handleCopyRecapText}
                  className={`flex-1 py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                    darkMode ? 'bg-white/10 hover:bg-white/15 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  <Copy size={14} /> 카톡 요약 복사
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadInstaRecapImage({
                      date: recapInfo.date,
                      location: recapInfo.location,
                      attendeeCount: recapInfo.attendeeCount,
                      rounds: liveRounds,
                      standings: liveStandings,
                      scorer: recapInfo.scorer,
                      assister: recapInfo.assister,
                      instaHandle: recapInstaHandle,
                      format: recapCardFormat,
                      highlightNote: recapHighlightNote,
                      teamBibColors
                    })
                  }
                  className="flex-[1.5] py-3 rounded-2xl text-xs font-bold bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-sm flex items-center justify-center gap-1.5"
                >
                  <Instagram size={15} /> 인스타 카드 저장 ({recapCardFormat === 'feed' ? '1:1' : '9:16'})
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {showMvpModal && (
        <div className={`${theme.modalBackdrop} z-[100]`}>
          <div className={`${theme.modalSheet} w-full max-w-sm`}>
            <div className="w-10 h-1 bg-slate-400/50 rounded-full mx-auto mt-3 sm:hidden" />
            <div className="px-6 py-4 bg-gradient-to-r from-amber-300/90 to-yellow-300/90 border-b border-amber-200 flex justify-between items-center shrink-0">
              <h2 className="text-base font-black text-amber-950 flex items-center gap-2">
                <Trophy size={20} className="fill-current" /> {selectedDate} 오늘의 MVP
              </h2>
              <button onClick={() => setShowMvpModal(false)} className="w-8 h-8 rounded-full bg-white/60 flex items-center justify-center text-amber-950">
                <X size={18} />
              </button>
            </div>
            <div className={`p-7 text-center space-y-4 ${darkMode ? 'bg-slate-900' : 'bg-gradient-to-b from-amber-50/70 to-white'}`}>
              {todayMvps.scorer && (
                <div className={`${theme.subcard} p-5`}>
                  <p className={`text-xs font-bold ${theme.textSub} mb-1`}>🔥 오늘의 득점왕</p>
                  <p className="text-3xl font-black text-blue-500 mb-1">{todayMvps.scorer.name}</p>
                  <p className={`text-base font-bold ${theme.textTitle}`}>{todayMvps.scorer.goals} GOALS ⚽️</p>
                </div>
              )}
              {todayMvps.assister && (
                <div className={`${theme.subcard} p-5`}>
                  <p className={`text-xs font-bold ${theme.textSub} mb-1`}>👟 오늘의 도움왕</p>
                  <p className="text-3xl font-black text-emerald-500 mb-1">{todayMvps.assister.name}</p>
                  <p className={`text-base font-bold ${theme.textTitle}`}>{todayMvps.assister.assists} ASSISTS 🤝</p>
                </div>
              )}
            </div>
            <div className={`p-4 border-t ${theme.divider} flex gap-2 shrink-0`}>
              <button
                onClick={() => downloadMvpCardImage({ date: selectedDate, scorer: todayMvps.scorer, assister: todayMvps.assister })}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3.5 rounded-2xl font-bold text-sm shadow-sm flex items-center justify-center gap-1.5"
              >
                <Camera size={16} /> PNG 저장
              </button>
              <button
                onClick={() => setShowMvpModal(false)}
                className={`flex-1 py-3.5 rounded-2xl font-bold text-sm ${darkMode ? 'bg-white/10 text-slate-200' : 'bg-slate-900 text-white'}`}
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
