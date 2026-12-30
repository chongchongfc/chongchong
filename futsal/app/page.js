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
const APP_UPDATE_VERSION = '2026.12.30-duo';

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
  const completedDates = [...new Set(schedules.filter(s=>ccEligible(s,player)).map(s=>s.date))].sort();
  if (!completedDates.length) return baseLevel;
  const dates = new Set(completedDates);
  const playerRecords = allRecords.filter(r=>r.player_id===player.id && dates.has(r.date) && (!r.cc_status || ccPresent(r)));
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
    r => sameGenderIds.has(r.player_id) && recentDateSet.has(r.date) && (!r.cc_status || ccPresent(r))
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

// 합작 골은 같은 득점 이벤트의 두 ID로만 판정합니다. 출전 횟수나 총점으로 조합을 추정하지 않습니다.
function ccDuoEvents(entries,players,completed){
  const members=new Map(players.filter(p=>p.group!=='게스트').map(p=>[String(p.id),p]));
  const played=new Map();
  for(const r of completed){
    if(!played.has(r.date))played.set(r.date,new Set());
    played.get(r.date).add(String(r.player_id));
  }
  const names=new Map();
  for(const p of members.values())names.set(p.name,(names.get(p.name)||0)+1);
  const label=id=>{const name=members.get(id).name;return name+(names.get(name)>1?' #'+id:'');};
  const result=[];
  for(const {kind,key:date,body} of entries){
    const present=played.get(date);
    if(kind!=='board'||!present||!Array.isArray(body?.rounds))continue;
    const seen=new Set();
    for(const r of body.rounds){
      if(!r||r.legacy||!Array.isArray(r.events)||!Array.isArray(r.roster))continue;
      const teams=new Map(r.roster.filter(Boolean).map(p=>[String(p.id),Number(p.team)]));
      for(const e of r.events){
        if(!e?.id||e.type!=='goal'||e.linked!==true||seen.has(e.id))continue;
        const from=String(e.assisterId||''),to=String(e.scorerId||''),team=Number(e.teamNo);
        if(!from||!to||from===to||!members.has(from)||!members.has(to)||!present.has(from)||!present.has(to))continue;
        if(!(team>0)||teams.get(from)!==team||teams.get(to)!==team)continue;
        seen.add(e.id);
        result.push({date,from,to,fromName:label(from),toName:label(to)});
      }
    }
  }
  return result;
}
function ccRankDuos(events,prefix=''){
  const pairs=new Map();
  for(const ev of events){
    if(prefix&&!ev.date.startsWith(prefix))continue;
    const forward=ev.from<ev.to;
    const [a,b]=forward?[ev.from,ev.to]:[ev.to,ev.from];
    const key=JSON.stringify([a,b]);
    if(!pairs.has(key))pairs.set(key,{key,a,b,nameA:forward?ev.fromName:ev.toName,nameB:forward?ev.toName:ev.fromName,
      count:0,ab:0,ba:0,days:new Set()});
    const pair=pairs.get(key);
    pair.count++;pair[forward?'ab':'ba']++;
    pair.days.add(ev.date);
  }
  return Array.from(pairs.values()).sort((a,b)=>b.count-a.count||b.days.size-a.days.size||a.key.localeCompare(b.key,'ko',{numeric:true}));
}
function CCDuoStats({events,darkMode}){
  const theme=getTheme(darkMode);
  const [selected,setSelected]=useState('');
  const years=Array.from(new Set(events.map(e=>e.date.slice(0,4)))).sort().reverse();
  const months=Array.from(new Set(events.map(e=>e.date.slice(0,7)))).sort().reverse();
  const period=years.includes(selected)||months.includes(selected)?selected:'';
  const best=ccRankDuos(events,period).slice(0,5);
  return <Card title={<><Sparkles size={18} className="text-amber-500"/> 최고의 듀오 TOP 5</>} subtitle="두 선수가 서로 도와 만든 골을 합산해요. 화살표는 도움 → 득점 순서예요." darkMode={darkMode}>
    <div className="cc-row justify-between mb-3">
      <span className="cc-note">종료 경기 · 정식 회원 간 합작 골</span>
      <select className="cc-input" style={{width:'auto',maxWidth:'100%'}} aria-label="듀오 집계 기간" value={period} onChange={e=>setSelected(e.target.value)}>
        <option value="">전체 기간</option>
        {years.map(yr=><optgroup key={yr} label={yr+'년'}>
          <option value={yr}>{yr}년 전체</option>
          {months.filter(m=>m.startsWith(yr)).map(m=><option key={m} value={m}>{yr}년 {Number(m.slice(5))}월</option>)}
        </optgroup>)}
      </select>
    </div>
    {best.length>0?<ol className="space-y-2" data-cc-duos="">
      {best.map((item,i)=><li key={item.key} className={theme.subcard+' p-3.5 flex gap-3 items-start'}>
        <b className={'w-6 h-6 rounded-full shrink-0 inline-flex items-center justify-center text-xs '+(i===0?'bg-amber-300 text-amber-950':'bg-blue-500/15 '+theme.textTitle)}>{i+1}</b>
        <div style={{minWidth:0,flex:1,overflowWrap:'anywhere'}}>
          <div className="cc-row justify-between">
            <strong className={theme.textTitle+' text-sm'}>{item.nameA} × {item.nameB}</strong>
            <b className={theme.textTitle+' text-sm tabular-nums'}>합작 {item.count}골</b>
          </div>
          <div className="cc-row mt-1 text-xs">
            <span className={theme.textSub}>{item.nameA} → {item.nameB} <b className={theme.textTitle}>{item.ab}골</b></span>
            <span className={theme.textSub}>{item.nameB} → {item.nameA} <b className={theme.textTitle}>{item.ba}골</b></span>
          </div>
        </div>
      </li>)}
    </ol>:<p className={theme.textSub+' py-4 text-sm'}>아직 함께 만든 골이 없어요. 득점자와 도움 선수가 한 골에 기록되면 여기에 표시돼요.</p>}
    <details className="mt-3 text-xs">
      <summary className={theme.textSub+' cursor-pointer py-1'}>집계 기준 보기</summary>
      <p className={theme.textSub+' leading-relaxed mt-1'}>공유 전광판에서 개인 기록에 반영한 골 중 두 선수의 출석과 같은 팀이 확인된 라운드만 집계해요. 동률이면 합작 골을 기록한 경기일이 많은 순서예요. 점수만 올린 골과 따로 입력한 개인 기록은 제외돼요.</p>
    </details>
  </Card>;
}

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

// 한 가지 발 모양을 화면(SVG)과 카드 다운로드(Canvas)에 공통으로 사용합니다.
// 엄지발가락이 서로 마주 보도록 오른발 윤곽만 뒤집고 숫자는 정방향으로 둡니다.
const ccFootprint = {
  shape: 'M5 21 C5 15 14 11 22 12 C29 12.5 32 18 28.5 25 C26.3 29.3 22 31.2 25.8 36.5 C30.5 43.8 25.7 48 19.7 47.4 C14 46.8 13.3 41 11.7 36 C10.1 30.5 5 27 5 21 Z '+
    'M19.4 5.3 a4.45 5.3 0 1 0 8.9 0 a4.45 5.3 0 1 0 -8.9 0 Z '+
    'M11.9 5.6 a3.15 4.1 0 1 0 6.3 0 a3.15 4.1 0 1 0 -6.3 0 Z '+
    'M5.7 8.6 a2.65 3.45 0 1 0 5.3 0 a2.65 3.45 0 1 0 -5.3 0 Z '+
    'M1.8 13.6 a2.35 2.95 0 1 0 4.7 0 a2.35 2.95 0 1 0 -4.7 0 Z '+
    'M0 19.6 a1.95 2.4 0 1 0 3.9 0 a1.95 2.4 0 1 0 -3.9 0 Z',
  width:32, height:48, digitX:17.6, baseline:28.5, fontSize:17, ink:'#0b1d38'
};

function ccPaintCardFeet(ctx,feet,cx,cy){
  const {shape,width,height,digitX,baseline,fontSize,ink}=ccFootprint;
  const sole=new window.Path2D(shape);
  ctx.save();
  ctx.translate(cx,cy);
  ctx.textBaseline='alphabetic';
  feet.forEach(({score,fill,label},i)=>{
    const direction=i?1:-1;
    ctx.fillStyle='#d0eaff';
    ctx.font='bold 13px sans-serif';
    ctx.textAlign=i?'left':'right';
    ctx.fillText(label,direction*43,5);
    ctx.save();
    ctx.translate(direction*18-width/2,-height/2);
    ctx.save();
    if(i){ctx.translate(width,0);ctx.scale(-1,1);}
    ctx.fillStyle=fill;
    ctx.fill(sole);
    ctx.restore();
    ctx.fillStyle=ink;
    ctx.font='900 '+fontSize+'px Arial, sans-serif';
    ctx.textAlign='center';
    ctx.fillText(String(score),i?width-digitX:digitX,baseline);
    ctx.restore();
  });
  ctx.restore();
}


const downloadPlayerCardImage = ({ player, dynamicLevel, totalGoals, totalAssists, attendanceCount, topBadge, cardFacts = [] }) => {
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
  ctx.fillText(String(dynamicLevel), 38, 134);

  ctx.fillStyle = '#93c5fd';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('AUTO OVR', 42, 156);

  if (topBadge) {
    ctx.font = '46px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(topBadge.icon, W - 44, 130);
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText(topBadge.name, W - 44, 154);
  }

  // 이름과 출석 정보를 상단에 두고 공격 기록은 하단에서 한 번만 보여줍니다.
  ctx.textAlign='center';
  ctx.fillStyle='#fff';
  ctx.font='900 32px sans-serif';
  ctx.fillText(player.name,W/2,204,W-84);
  ctx.fillStyle='#c6dcf3';
  ctx.font='600 13px sans-serif';
  ctx.fillText(player.gender+' · 출석 '+attendanceCount+'회',W/2,229);

  if(cardFacts.length){
    const scoredFeet=cardFacts.some(f=>f.feet);
    const x=42, y=250, width=W-84, height=70, split=width*(scoredFeet?0.4:0.5);
    drawRoundedRect(ctx,x,y,width,height,14);
    ctx.fillStyle='rgba(3,12,32,.23)';
    ctx.fill();
    ctx.lineWidth=1;
    ctx.strokeStyle='rgba(186,230,253,.21)';
    ctx.stroke();
    ctx.save();
    cardFacts.forEach(({label,value,feet,secondary},i)=>{
      const start=i?x+split:x;
      const slot=cardFacts.length===1?width:i?width-split:split;
      const cx=start+slot/2, cy=y+height/2;
      if(i){
        ctx.beginPath();
        ctx.moveTo(start,y+13);
        ctx.lineTo(start,y+height-13);
        ctx.stroke();
      }
      if(feet){
        ccPaintCardFeet(ctx,feet,cx,cy);
      } else if(secondary){
        // 짧은 구분어를 써서 긴 포지션도 각 한 줄에 담습니다.
        [value,secondary].forEach((role,j)=>{
          const roleY=cy+(j?12:-11);
          ctx.font=j?'600 14px sans-serif':'bold 19px sans-serif';
          const roleWidth=ctx.measureText(role).width;
          ctx.textBaseline='middle';
          ctx.fillStyle=j?'#d4e6fa':'#fff';
          ctx.fillText(role,cx+10,roleY+1);
          ctx.font='bold 12px sans-serif';
          ctx.fillStyle='#b7dcff';
          ctx.fillText(j?'부':'주',cx-roleWidth/2-4,roleY+1);
        });
      } else {
        ctx.fillStyle='#b7dcff';
        ctx.font='600 12px sans-serif';
        ctx.fillText(label,cx,cy-7);
        ctx.fillStyle='#fff';
        ctx.font='bold 19px sans-serif';
        ctx.fillText(value,cx,cy+17);
      }
    });
    ctx.restore();
  } else {
    ctx.strokeStyle='rgba(255,255,255,.18)';
    ctx.lineWidth=1;
    ctx.beginPath();
    ctx.moveTo(42,264);
    ctx.lineTo(W-42,264);
    ctx.stroke();
  }

  // 화면과 동일한 3열 배치로 골과 어시스트를 위한 공간을 확보합니다.
  const stats=[
    ['BAL','밸런스',player.balance], ['PAS','패스',player.passing],
    ['DRI','드리블',player.dribble], ['SHO','슈팅',player.shooting],
    ['TCH','터치',player.touch], ['STA','체력',player.stamina]
  ];
  const hasProfile=cardFacts.length>0;
  const top=hasProfile?339:296, boxHeight=hasProfile?54:64;
  stats.forEach(([code,name,score],idx)=>{
    const bx=42+(idx%3)*116, by=top+Math.floor(idx/3)*(boxHeight+10);
    drawRoundedRect(ctx,bx,by,104,boxHeight,12);
    ctx.fillStyle='rgba(255,255,255,.085)';
    ctx.fill();
    ctx.textAlign='left';
    ctx.fillStyle='#b7dcff';
    ctx.font='bold 12px sans-serif';
    ctx.fillText(code,bx+12,by+boxHeight/2-2);
    ctx.fillStyle='#c3d8ee';
    ctx.font='500 11px sans-serif';
    ctx.fillText(name,bx+12,by+boxHeight/2+14);
    ctx.textAlign='right';
    ctx.fillStyle='#fff';
    ctx.font='bold 20px sans-serif';
    ctx.fillText(String(score),bx+92,by+boxHeight/2+7,37);
  });

  const baseline=hasProfile?508:496;
  ctx.textAlign='center';
  [['골',totalGoals??0],['어시스트',totalAssists??0]].forEach(([label,amount],i)=>{
    const cx=W/2+(i?84:-84);
    ctx.fillStyle='#fff';
    ctx.font='900 30px sans-serif';
    ctx.fillText(String(amount),cx,baseline,100);
    ctx.fillStyle='#c5def7';
    ctx.font='600 13px sans-serif';
    ctx.fillText(label,cx,baseline+22);
  });
  ctx.fillStyle='rgba(255,255,255,.56)';
  ctx.font='600 11px sans-serif';
  ctx.fillText('chong2.vercel.app',W/2,H-34);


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
    { icon: '🤝', title: '최고의 듀오 (BEST DUO)', name: awards.bestDuo ? `${awards.bestDuo.nameA} × ${awards.bestDuo.nameB}` : '-', stat: awards.bestDuo ? `합작 ${awards.bestDuo.count}골` : '-', color: '#F472B6' },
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
    ctx.fillText(item.name, 58, y + 66, W - 246);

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

const getConsecutiveStreak = (playerId, records, schedules, player) => {
  const completedDates = [...new Set(
    (schedules || []).filter(s => player?ccEligible(s,player):s.is_completed).map(s => s.date)
  )].sort();
  const dates = schedules.length ? completedDates : [...new Set((records||[]).map(r=>r.date))].sort();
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
    (schedules || []).filter(s => ccEligible(s,player)).map(s => s.date)
  )].sort();
  const fallbackDates = [...new Set((records || []).map(r => r.date))].sort();
  const allDates = (schedules.length ? completedDates : fallbackDates).slice(-limit);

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
  const maxStreak = schedules.length > 0 || records.length > 0 ? getConsecutiveStreak(player.id, records, schedules, player) : 0;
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

// 개별 양발 점수가 없는 이전 프로필은 저장된 주발을 사용합니다.
function ccPlayerCardFacts(player){
  const p=player?.ccProfile||{};
  const position=ccPreferencePositions.find(([value])=>value===p.position)?.[0];
  const preferred=ccPreferredFoot(p);
  const foot=preferred||(['왼발','오른발','양발'].includes(p.foot)?p.foot:'');
  const feet=preferred?ccFootSides.map(([key,label])=>({
    key,label,score:p[key],fill:p[key]===Math.max(p.leftFoot,p.rightFoot)?'#ffe18b':'#b9e5ff'
  })):null;
  return [
    {key:'position',label:'주 포지션',value:position,secondary:ccSecondaryPosition(p)},
    {key:'foot',label:feet?'양발 점수':'주발',value:foot,feet}
  ].filter(item=>item.value);
}

function CCPlayerFootScores({feet}){
  const {shape,width,height,digitX,baseline,fontSize,ink}=ccFootprint;
  return (
    <dd data-card-foot="" style={{margin:0,display:'flex',alignItems:'center',justifyContent:'center',gap:3,
      fontSize:11,fontWeight:700,color:'#d0eaff',lineHeight:1.3,whiteSpace:'nowrap'}}>
      <span aria-hidden="true">왼발</span>
      {feet.map(({key,label,score,fill},i)=>(
        <svg key={key} data-card-side={key} viewBox={'0 0 '+width+' '+height} width="28" height="42"
          style={{display:'block',flexShrink:0}} role="img" aria-label={label+' 5점 만점에 '+score+'점'}>
          <path d={shape} fill={fill} transform={i?'translate('+width+' 0) scale(-1 1)':undefined}/>
          <text x={i?width-digitX:digitX} y={baseline} textAnchor="middle" fill={ink}
            style={{fontFamily:'Arial, sans-serif',fontWeight:900,fontSize,letterSpacing:0}}>{score}</text>
        </svg>
      ))}
      <span aria-hidden="true">오른발</span>
    </dd>
  );
}


// FC 스타일 홀로그램 리퀴드 글라스 선수 카드
const HologramPlayerCard = ({ player, dynamicLevel, totalGoals, totalAssists, attendanceCount, topBadge, editAction, notice }) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 30, active: false });
  const isStar = player.group === '스타즈';
  const cardFacts = ccPlayerCardFacts(player);
  const scoredFeet = cardFacts.some(f=>f.feet);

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
        data-cc-fc-card=""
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

          <div className="flex items-end justify-between mb-5">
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

          {cardFacts.length>0&&(
            <div data-cc-card-facts="" style={{
              display:'grid',gridTemplateColumns:scoredFeet&&cardFacts.length===2?'2fr 3fr':'repeat('+cardFacts.length+',minmax(0,1fr))',
              padding:'9px 0',margin:'0 0 16px',border:'1px solid rgba(186,230,253,.20)',
              borderRadius:13,background:'rgba(3,12,32,.23)',letterSpacing:'-.025em'
            }}>
              {cardFacts.map(({key,label,value,feet,secondary},i)=>(
                <dl key={key} style={{display:'flex',alignItems:'center',justifyContent:'center',margin:0,
                  flexDirection:'column',gap:secondary?5:3,lineHeight:1.2,whiteSpace:'nowrap',
                  borderLeft:i?'1px solid rgba(186,230,253,.21)':'none'}}>
                  {secondary?(
                    <>
                      <div style={{display:'flex',alignItems:'center',gap:6}}>
                        <dt aria-label="주 포지션" style={{fontWeight:700,fontSize:11,color:'#b7dcff'}}>주</dt>
                        <dd data-card-position="" style={{margin:0,fontWeight:800,fontSize:16,color:'#fff'}}>{value}</dd>
                      </div>
                      <div style={{display:'flex',alignItems:'center',gap:6}}>
                        <dt aria-label="부 포지션" style={{fontWeight:600,fontSize:11,color:'#b7dcff'}}>부</dt>
                        <dd data-card-secondary="" style={{margin:0,fontWeight:550,fontSize:12,color:'#d4e6fa'}}>{secondary}</dd>
                      </div>
                    </>
                  ):(
                    <>
                      <dt style={feet?{position:'absolute',width:1,height:1,clipPath:'inset(50%)',overflow:'hidden'}:
                          {color:'#b7dcff',fontWeight:600,fontSize:11}}>{label}</dt>
                      {feet?<CCPlayerFootScores feet={feet}/>:(
                        <dd data-card-position={key==='position'?'':undefined} data-card-foot={key==='foot'?'':undefined}
                          style={{margin:0,color:'#fff',fontWeight:800,fontSize:16}}>{value}</dd>
                      )}
                    </>
                  )}
                </dl>
              ))}
            </div>
          )}


          <div className={cardFacts.length?'grid grid-cols-3 gap-1.5':'grid grid-cols-3 gap-1.5 pt-3 border-t border-white/15'}>
            {[
              ['BAL', player.balance],
              ['PAS', player.passing],
              ['DRI', player.dribble],
              ['SHO', player.shooting],
              ['TCH', player.touch],
              ['STA', player.stamina],
            ].map(([code, val]) => (
              <div key={code} className="bg-white/[0.08] rounded-[10px] px-2.5 py-1.5 flex items-center justify-between">
                <span className="text-[10px] font-bold text-sky-200">{code}</span>
                <span className="text-sm font-black tabular-nums">{val}</span>
              </div>
            ))}
          </div>

          <dl data-card-results="" style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',
            gap:6,margin:'19px 0 0',textAlign:'center',fontVariantNumeric:'tabular-nums'}}>
            {[
              ['골',totalGoals??0],
              ['어시스트',totalAssists??0]
            ].map(([label,amount],i)=>(
              <div key={label} style={{display:'flex',flexDirection:'column-reverse',alignItems:'center',gap:4}}>
                <dt style={{color:'#c5def7',fontSize:12,lineHeight:1.3,fontWeight:600}}>{label}</dt>
                <dd data-card-goals={i===0?'':undefined} data-card-assists={i===1?'':undefined}
                  style={{margin:0,fontSize:String(amount).length>6?18:24,lineHeight:'26px',
                    color:'white',fontWeight:850,letterSpacing:'-.025em'}}>
                  {amount}
                </dd>
              </div>
            ))}
          </dl>

        </div>
      </div>

      <div data-cc-card-actions="" style={{display:'flex',justifyContent:'center',alignItems:'center',
        width:'100%',maxWidth:340,gap:8,flexWrap:'wrap'}}>
        {editAction}
        <button type="button" data-card-download=""
          onClick={() => downloadPlayerCardImage({ player, dynamicLevel, totalGoals, totalAssists, attendanceCount, topBadge, cardFacts })}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-sm transition-all active:scale-95"
          style={{minHeight:42,padding:'9px 14px',fontSize:13,whiteSpace:'nowrap'}}>
          <Camera size={15} aria-hidden="true"/>{editAction?'PNG 저장':'FC 카드 PNG 저장'}
        </button>
      </div>
      {notice}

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

const PlayerDetailModal = ({ ctx, duos=[], player, players, records, schedules, totalMatches, onClose, darkMode }) => {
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

  const bestPair=duos.find(x=>x.a===String(player.id)||x.b===String(player.id));
  const ownA=bestPair?.a===String(player.id);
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
      [...schedules.filter(s=>ccEligible(s,player)).map(s => s.date)]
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
  }, [calMonth, schedules, records, player]);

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
          <button type="button" aria-label="선수 상세 닫기" onClick={onClose} className={theme.closeBtn}>
            <X size={18} />
          </button>
        </div>

        <div data-cc-player-scroll="" className="p-5 sm:p-6 overflow-y-auto space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
            <CCPlayerPreferences key={String(player.id)+'/'+(ccCanSetProfile(ctx,player)?'self':'view')} ctx={ctx} player={player}>
              {({editAction,notice})=>(
                <HologramPlayerCard
                  player={player} dynamicLevel={dynamicLevel} totalGoals={totalGoals}
                  totalAssists={totalAssists} attendanceCount={attendanceCount} topBadge={topBadge}
                  editAction={editAction} notice={notice}
                />
              )}
            </CCPlayerPreferences>

            <div className="space-y-3">
              <CCMedals ctx={ctx} player={player}/>
              <div className="cc-note my-2">{['style','keeper','intensity'].map(k=>player.ccProfile?.[k] && (k==='keeper'?'키퍼 ':'')+player.ccProfile[k]).filter(Boolean).join(' · ')}</div>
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

              {bestPair&&<div className={theme.subcard+' p-4'} data-cc-player-duo="">
                <p className="text-xs font-bold text-blue-500 flex items-center gap-1.5 mb-1.5"><Sparkles size={14}/> 나의 최고의 듀오</p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className={theme.textTitle+' break-words'}>{ownA?bestPair.nameB:bestPair.nameA}</strong>
                  <b className="text-sm tabular-nums">합작 {bestPair.count}골</b>
                </div>
                <p className={theme.textSub+' text-xs mt-1'}>내가 도운 골 {ownA?bestPair.ab:bestPair.ba}개 · 내가 넣은 골 {ownA?bestPair.ba:bestPair.ab}개</p>
              </div>}
              {/* 동반 출전 시 두 선수의 합산 성적 */}
              <div className={`${theme.subcard} p-4`}>
                <p className="text-xs font-bold text-blue-500 flex items-center gap-1.5 mb-1.5">
                  <Sparkles size={14} /> 같은 팀일 때 공격포인트
                </p>
                {bestPartner ? (
                  <div className="flex items-center justify-between">
                    <div>
                      <p className={`font-extrabold text-base ${theme.textTitle}`}>{bestPartner.player.name}</p>
                      <p className={`text-xs ${theme.textSub}`}>
                        같은 팀 {bestPartner.sharedGames}경기 · 합계 {bestPartner.combinedPoints}공포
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
              {(() => {
                const { recent5, tone, avgPts, label } = recentFormInfo;
                const matches = recent5.map(r => ({
                  id: r.id, date: String(r.date), goals: Number(r.goals || 0), assists: Number(r.assists || 0)
                }));
                const peak = Math.max(2, ...matches.map(m => m.goals + m.assists));
                const goalColor = darkMode ? '#82b8ff' : '#215dc2';
                const assistColor = darkMode ? '#60dec3' : '#08735f';
                const subtle = darkMode ? '#b3c2da' : '#51637b';
                const track = darkMode ? '#35475f' : '#e2e9f2';
                const trend = !matches.length ? '기록 대기' : tone === 'rose' ? '상승세' : tone === 'blue' ? '안정적' : '예열 중';
                const accent = tone === 'rose' ? (darkMode ? '#ffa3b4' : '#ae2044') : tone === 'blue' ? goalColor : subtle;
                const line = { display:'flex', alignItems:'center', justifyContent:'space-between', gap:6, whiteSpace:'nowrap' };
                return (
                  <section data-cc-recent-form="" aria-label="최근 5경기 컨디션"
                    className={theme.subcard + ' ' + theme.textTitle}
                    style={{minWidth:0,padding:'14px 15px',fontVariantNumeric:'tabular-nums'}}>
                    <div style={line}>
                      <h3 data-cc-form-title="" style={{fontSize:15,fontWeight:800,letterSpacing:'-.03em',lineHeight:1.4,whiteSpace:'nowrap'}}>최근 5경기 컨디션</h3>
                      <span data-cc-form-trend="" title={label} aria-label={label}
                        style={{color:accent,background:accent+'15',fontSize:12,fontWeight:750,borderRadius:20,padding:'3px 9px'}}>
                        {trend}
                      </span>
                    </div>
                    {!matches.length ? (
                      <p style={{fontSize:13,color:subtle,marginTop:12}}>아직 출전 기록이 없어요.</p>
                    ) : <>
                      <div data-cc-form-avg="" style={{...line,marginTop:8,paddingBottom:10,borderBottom:'1px solid '+track}}>
                        <span style={{fontSize:13,color:subtle,fontWeight:550}}>경기당 평균 공격포인트</span>
                        <strong style={{fontSize:19,fontWeight:800,letterSpacing:'-.02em'}}>{avgPts}</strong>
                      </div>
                      <ol aria-label="경기별 골과 도움" style={{margin:'12px 0 0',padding:0,listStyle:'none',display:'grid',gap:10}}>
                        {matches.map(({id,date,goals,assists}) => (
                          <li key={id ?? date} data-cc-form-game=""
                            style={{display:'grid',gridTemplateColumns:'3em minmax(0,1fr) 3.2em 4.2em',alignItems:'center',gap:6,fontSize:12,lineHeight:1.45,whiteSpace:'nowrap'}}>
                            <time dateTime={date} title={date} style={{color:subtle,fontWeight:600}}>{date.slice(5,10).replace('-','.')}</time>
                            <span aria-hidden="true" style={{display:'flex',height:8,borderRadius:8,overflow:'hidden',background:track}}>
                              <span style={{width:(goals/peak*100)+'%',background:darkMode?'#76afff':'#3675e2'}}/>
                              <span style={{width:(assists/peak*100)+'%',background:darkMode?'#52d1b6':'#129b84'}}/>
                            </span>
                            <span style={{color:goals?goalColor:subtle,fontWeight:goals?750:500,textAlign:'right'}}>{goals}골</span>
                            <span style={{color:assists?assistColor:subtle,fontWeight:assists?750:500,textAlign:'right'}}>{assists}도움</span>
                          </li>
                        ))}
                      </ol>
                    </>}
                  </section>
                );
              })()}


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
    const totalMatches = ccDenom(schedules,p);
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
      try { if(localStorage.getItem('chong2_dark_mode')==='true') setDarkMode(true); } catch {}
    }
  }, []);
  const toggleDarkMode = () => {
    setDarkMode(prev => {
      const next = !prev;
      try { if (typeof window !== 'undefined') localStorage.setItem('chong2_dark_mode', String(next)); } catch {}
      return next;
    });
  };
  const theme = getTheme(darkMode);

  const shared = useCCStore(activeTab);
  const {players,pool:records,schedules,completed,isAdmin}=shared;
  const [ccRules,setCCRules]=useState({});
  const [ccMode,setCCMode]=useState('밸런스');
  const [ccPins,setCCPins]=useState({});
  const [ccProposal,setCCProposal]=useState(null);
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

  const checkStatusMap=useMemo(()=>Object.fromEntries(records.filter(r=>r.date===selectedDate).map(r=>[r.player_id,{paid:r.is_paid,late:r.is_late}])),[records,selectedDate]);
  const toggleCheckStatus=(pid,field)=>field==='paid'?shared.setPaid(pid,selectedDate,!checkStatusMap[pid]?.paid):shared.run('check',{pid,date:selectedDate,value:checkStatusMap[pid]?.late?'present':'late'});
  // --- 전광판 및 타이머 상태 + 실시간 득점자 연동 ---
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const urgentNotice = shared.get('notice','global',{ text: '', type:'info', updatedAt:'' });
  const [showNoticeEditor, setShowNoticeEditor] = useState(false);
  const [noticeDraft, setNoticeDraft] = useState({ text: '', type: 'info' });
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


  const [confirmLogout, setConfirmLogout] = useState(false);
  const [showEasy,setShowEasy]=useState(false);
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
        if (dismissedVer !== APP_UPDATE_VERSION && params.get('vote') !== 'true') {
          setShowUpdateModal(true);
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

  const fetchData = async () => {
    setLoading(true);try {await shared.refresh();} finally {setLoading(false);}
  };
  const cc={...shared,openEasy:()=>setShowEasy(true),openNotes:()=>setShowUpdateModal(true),selectedDate,setSelectedDate,darkMode,navigate:setActiveTab,
    openSchedule:(d,start,end)=>{
      handleScheduleDateChange(d); setMatchTimeStart(start);setMatchTimeEnd(end);
      setDeadlineTime(start>'18:00'?'18:00':start);
      setActiveTab('attendance');
    },
    openVote:d=>{ setSelectedDate(d);setShowVoteModal(true); },
    finish:()=>handleCompleteMatch()
  };
  const ruleText=JSON.stringify(schedules.find(s=>s.date===selectedDate)?.cc_rules||{});
  useEffect(()=>{setCCRules(JSON.parse(ruleText));},[ruleText,selectedDate]);
  useEffect(()=>{setCCPins({});setSwapSource(null);setTradePlayerA('');setTradePlayerB('');setFormations({});setTacticalArrows({});},[selectedDate]);
  useEffect(()=>{if(cc.me){setEditingMyProfile(false);setShowEasy(false);}},[cc.me?.id]);
  useEffect(()=>{if(cc.user)setShowEasy(false);},[cc.user]);
  useEffect(()=>{if(!isAdmin && (activeTab==='attendance'||activeTab==='members'))setActiveTab('dashboard');},[isAdmin,activeTab]);
  const ccRow = id => shared.records.find(r=>ccSame(r.player_id,id)&&r.date===selectedDate);
  useEffect(() => {
    if(!isInitialized && schedules.length && new URLSearchParams(window.location.search).get('vote')==='true'){
      const requested=new URLSearchParams(window.location.search).get('date');
      if(schedules.some(s=>s.date===requested&&!s.is_completed))setShowVoteModal(true);
    }
  },[isInitialized,schedules]);
  useEffect(() => {
    if (isInitialized || schedules.length === 0) return;

    const todayStr = getTodayDateString();
    const upcoming = schedules.filter(s => s.date >= todayStr && !s.is_completed);

    let initialSchedule = null;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const requestedDate = params.get('date');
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
    if(!selectedDate||!matchTimeStart||!matchTimeEnd||!deadlineDate||!deadlineTime)return alert('경기 날짜와 시간을 모두 입력하세요.');
    const minimum=ccMinimum(ccRules.minimum);
    if(minimum===null)return alert('최소 시작 인원은 0부터 999 사이의 정수로 설정하세요.');
    const rulesToSave={...ccRules,minimum};
    for(const key of ['cap','men','women','guests','queue']) delete rulesToSave[key];
    if(ccRules.priority&&ccRules.priority>=deadlineDate+'T'+deadlineTime)return alert('우선 신청 종료를 투표 마감 전으로 설정하세요.');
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
      party_guests: partyGuestsText, cc_rules:rulesToSave
    },{onConflict:"date"});

    if (!error) {
      setMatchLocation(normalizedLocation);
      alert(`${selectedDate} 경기 일정이 저장되었습니다!\n장소: ${normalizedLocation}\n투표 대상: ${getVoteTargetLabel(voteGender)}`);
      fetchData();
    } else {
      console.error('일정 저장 오류:', error);
      alert('일정 등록 실패 · '+error.message);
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
    completed.forEach(r => {
      if (stats[r.player_id]) {
        stats[r.player_id].goals += r.goals;
        stats[r.player_id].assists += r.assists;
        stats[r.player_id].attendance += 1;
      }
    });
    return stats;
  }, [players, completed]);

  const allTimePlayersArray = useMemo(
    () => Object.values(playerStats).filter(p => p.group !== '게스트'),
    [playerStats]
  );

  const duoEvents = useMemo(()=>ccDuoEvents(shared.entries,players,completed),[shared.entries,players,completed]);
  const allDuos = useMemo(()=>ccRankDuos(duoEvents),[duoEvents]);
  const clubTopCombos = useMemo(() => getClubTopCombos(players, completed), [players, completed]);

  const previousGameMVPs = useMemo(() => {
    const completedMatches = schedules
      .filter(s => s.is_completed)
      .sort((a, b) => a.date.localeCompare(b.date));
    if (completedMatches.length === 0) return null;

    const prevDate = completedMatches[completedMatches.length - 1].date;
    const prevRecords = completed.filter(r => r.date === prevDate);
    const playersWithStats = prevRecords.map(r => {
      const pStat = playerStats[r.player_id] || { attendance: 0, name: 'Unknown' };
      return { ...pStat, goals: r.goals || 0, assists: r.assists || 0 };
    });

    const topScorers = getRankings(playersWithStats, 'goals');
    const topAssists = getRankings(playersWithStats, 'assists');

    if (!topScorers[0] || !topAssists[0]) return null;
    return { date: prevDate, topScorer: topScorers[0], topAssist: topAssists[0] };
  }, [completed, playerStats, schedules]);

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

      await shared.refresh(); setShowLoginModal(false);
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
    setActiveTab("dashboard"); setDetailPlayer(null);setShowVoteModal(false);
    if (activeTab === 'attendance' || activeTab === 'members') {
      setActiveTab('dashboard');
    }
  };

  const handleToggleAttendance = async pid=>{
    const row=ccRow(pid), p=players.find(p=>p.id===pid);
    const cancelling=row && row.cc_status!=='expired';
    if(!p || !window.confirm(p.name+' · '+(cancelling?'현재 신청을 취소할까요?':'참가를 신청할까요?')))return;
    const result=await cc.run(cancelling?'cancel':'join',{date:selectedDate,pid});
    if(result==='offered')alert('참가 신청을 접수했어요. 기한 내 입금 후 운영진 확인을 받아 주세요.');
  };
  const handleToggleParty=async pid=>{
    const value=!ccRow(pid)?.party_attendance;
    if(confirm(value?'뒤풀이에 참석할까요?':'뒤풀이 참석을 취소할까요?'))await cc.run('party',{date:selectedDate,pid,value});
  };
  const handleAddPartyGuest=async()=>{
    if(partyGuestInput.trim()&&await cc.run('partyadd',{date:selectedDate,value:partyGuestInput.trim()}))setPartyGuestInput('');
  };
  const handleRemovePartyGuest=async value=>{if(confirm(value+' 님을 뒤풀이에서 제외할까요?'))await cc.run('partyremove',{date:selectedDate,value})};
  const handleAddGuest=async e=>{
    e.preventDefault();setLoading(true);
    const st=await cc.run('guest',{date:selectedDate,body:guestForm});setLoading(false);
    if(st){alert('게스트 · '+ccStatusName[st]);setShowGuestModal(false);setGuestForm({name:'',gender:'남성',inviter:'',level:5});}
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

    const { data:added, error } = await supabase.from('players').insert([payload]).select('id').single();
    if(error)return alert(error.message);
    if(added)await cc.put('profile',added.id,{join:getTodayDateString()});
    if (!error) {
      alert('등록되었습니다.');
      fetchData();
      setNewPlayer(defaultNewPlayer);
    }
  };

  const handleDeletePlayer = async (id) => {
    if (!isAdmin) return alert('운영진만 가능합니다.');
    if (window.confirm('삭제하시겠습니까?')) {
      const {error}=await supabase.from('players').delete().eq('id',id); if(error)return alert(error.message);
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

  const totalMatchCount = schedules.filter(s=>s.is_completed).length;

  const attendanceTrendData = useMemo(() => {
    const trend = {};
    completed.forEach(r => {
      if (!trend[r.date]) trend[r.date] = 0;
      trend[r.date]++;
    });
    return Object.keys(trend)
      .sort()
      .slice(-10)
      .map(date => ({ date: date.slice(5), '참석 인원': trend[date] }));
  }, [completed]);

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
      const rate = ccDenom(schedules,p) > 0 ? Math.round((att / ccDenom(schedules,p)) * 100) : 0;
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
        const attendanceRate = ccDenom(schedules,p) > 0
          ? Math.round((stat.attendance / ccDenom(schedules,p)) * 100)
          : 0;

        const ratedRecords = completed.filter(r =>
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
          '자동 레벨': calculateDynamicLevel(p, completed, schedules, players),
          '자동 보정치': Number((calculateDynamicLevel(p, completed, schedules, players) - calculateLevel(p)).toFixed(2)),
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

    const recordRows = completed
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

  const generateTeams=()=>{
    if(!cc.canRecord)return;
    try{
      const teams=ccBuildTeams(cc,Number(teamCount),ccMode,ccPins);
      setCCProposal({teams,date:selectedDate,mode:ccMode,snapshot:ccLineupSnapshot(cc)});
    }catch(e){alert(e.message);}
  };
  const applyTeamProposal=async({teams,date,snapshot})=>{
    if(!cc.canRecord||date!==selectedDate||snapshot!==ccLineupSnapshot(cc))return;
    const body=Object.fromEntries(teams.flatMap((t,i)=>t.map(p=>[p.id,i+1])));
    if(await cc.run('lineup',{date,body})){setFormations({});setCCProposal(null);}
  };
  const handleCompleteMatch=async()=>{
    const a=records.filter(r=>r.date===selectedDate);
    if(a.some(r=>!ccPresent(r))){alert('운영실에서 미확인 선수를 먼저 출석 처리해 주세요.');setActiveTab('hub');return;}
    const live=cc.get('board',selectedDate,{})?.live;
    if(live?.started||live?.elapsed||live?.events?.length){alert('전광판에서 라운드를 저장한 후 경기 종료를 눌러주세요.');setActiveTab('live_board');return;}
    if(confirm('실제 출석 '+a.length+'명으로 경기를 마치고 24시간 시상 투표를 열까요?')&&await cc.run('finish',{date:selectedDate}))setActiveTab('awards');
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
  const handleSaveUrgentNotice = async()=>{
    const next={text:noticeDraft.text.trim(),type:noticeDraft.type||'info',updatedAt:new Date().toISOString()};
    if(await cc.put('notice','global',next))setShowNoticeEditor(false);
  };
  const handleClearUrgentNotice=async()=>{if(confirm('긴급 공지를 전체 화면에서 내릴까요?'))await cc.del('notice','global');};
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

  const ccBoard = useCCBoard(cc);
  const liveRounds = ccBoard.state.rounds;
  const teamBibColors = ccBoard.state.bibs;
  const handleCycleTeamBib = teamNo => ccBoard.cycle(teamNo);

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

  const updateStat=(pid,kind,value)=>cc.run('stat',{pid,kind,date:selectedDate,previous:ccRow(pid)?.[kind],value:value===''?0:Number(value)});
  const updatePerformanceRating=(pid,value)=>cc.run('stat',{pid,kind:'performance_rating',date:selectedDate,previous:ccRow(pid)?.performance_rating,value});
  const handleMoveTeam=async(pid,team)=>{if(await cc.run('lineup',{date:selectedDate,body:{[pid]:team}}))setMovePlayerTarget(null)};
  const handleSwapTeamClick = async (player, teamNo) => {
    if (!cc.canRecord) return;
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
    if(!await cc.run('lineup',{date:selectedDate,body:{[p1.id]:t2,[p2.id]:t1}}))return;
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
      ? completed.filter(r => String(r.date).startsWith(curYear))
      : rankingPeriodFilter === 'month'
        ? completed.filter(r => String(r.date).startsWith(curMonth))
        : completed;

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
  }, [players, completed, rankingPeriodFilter]);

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

  const isGlobalVoteClosed = !upcomingMatch || nowTick>=Date.parse(upcomingMatch.date+'T'+String(upcomingMatch.start_time||'20:00').slice(0,5)+':00+09:00') || nowTick>=Date.parse((upcomingMatch.deadline_date||upcomingMatch.date)+'T'+String(upcomingMatch.deadline_time||'18:00').slice(0,5)+':00+09:00');

  const maxTeamsToday = Math.max(
    Math.min(24,Number(teamCount)) || 2,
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

    const cost=cc.get('cost',selectedDate,{});
    const matchFeeIncome = regularCount * Number(cost.fee??10000)+guestCount*Number(cost.guest??10000);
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
  }, [players, tempAttendance, checkStatusMap, shared.entries, settleFieldCost, settleDrinkCost, settleLateFee, settlePartyTotal, settleRoundUp100, schedules, selectedDate, records]);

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

    completed.forEach(r => {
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
    const allDatesSorted = schedules.filter(s=>s.is_completed).sort((a,b)=>a.date.localeCompare(b.date));
    let longestStreak = null;
    players
      .filter(p => p.group !== '게스트')
      .forEach(p => {
        const attendedSet = new Set(completed.filter(r => r.player_id === p.id).map(r => r.date));
        let cur = 0;
        let best = 0;
        allDatesSorted.filter(s=>ccEligible(s,p)).forEach(({date:d}) => {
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
  }, [completed, players, schedules]);

  // 시즌(1월~12월) 연도 목록 & 어워드 결산 집계
  const availableSeasonYears = useMemo(() => {
    const set = new Set([String(new Date().getFullYear())]);
    completed.forEach(r => { if (r.date && r.date.length >= 4) set.add(r.date.slice(0, 4)); });
    schedules.forEach(s => { if (s.date && s.date.length >= 4) set.add(s.date.slice(0, 4)); });
    return Array.from(set).sort((a, b) => (a < b ? 1 : -1));
  }, [completed, schedules]);

  const seasonAwardData = useMemo(() => {
    const prefix = awardMode === 'season' ? `${awardYear}-` : `${awardYear}-${awardMonth}`;
    const periodLabel = awardMode === 'season' ? `${awardYear} 시즌` : `${awardYear}년 ${Number(awardMonth)}월`;
    const filtered = completed.filter(r => r.date && String(r.date).startsWith(prefix));
    const matchDates = new Set(filtered.map(r => r.date));

    const stats = {};
    players.forEach(p => {
      if (p.group === '게스트') return;
      stats[p.id] = { id: p.id, name: p.name, goals: 0, assists: 0, attendance: 0 };
    });

    filtered.forEach(r => {
      if (stats[r.player_id]) {
        stats[r.player_id].goals += Number(r.goals || 0);
        stats[r.player_id].assists += Number(r.assists || 0);
        stats[r.player_id].attendance += 1;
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

    const bestDuo=ccRankDuos(duoEvents,prefix)[0]||null;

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
  }, [completed, players, awardMode, awardYear, awardMonth, duoEvents]);

  useEffect(()=>{window.scrollTo(0,0);},[activeTab]);
  const clubTabs=ccClubTabs(cc);
  const inClub=activeTab==='club'||activeTab.startsWith('club:');
  const visibleTab=inClub&&!clubTabs.some(([key])=>key===activeTab)?'club':activeTab;
  useEffect(()=>{setCCProposal(null);},[selectedDate,cc.canRecord,activeTab]);
  if(!cc.ready)return <CCFirstLoad error={cc.err} onRetry={fetchData} dark={darkMode}/>;
  return (
    <div
      className={`cc-app min-h-screen font-sans relative pb-28 md:pb-16 transition-colors duration-300 selection:bg-blue-500/20 ${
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
      <CCStyles dark={darkMode}/>
      {/* 플로팅 Liquid Glass 투표 CTA (비운영진) */}
      {!isAdmin && activeTab==='dashboard' && upcomingMatch && (
        <button
          onClick={() => {
            if (isGlobalVoteClosed) {
              alert('투표 시간이 마감되었습니다! 늦참 및 변동 사항은 카톡방이나 운영진에게 문의해주세요.');
            } else {
              setVoteSearch(''); cc.openVote(upcomingMatch.date);
            }
          }}
          className={`cc-home-cta fixed bottom-24 right-4 md:bottom-8 md:right-8 px-5 py-3.5 rounded-full backdrop-blur-2xl border transition-all duration-200 active:scale-95 hover:scale-[1.03] z-40 flex items-center gap-2 font-bold text-sm sm:text-base ${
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
            <button onClick={() => setActiveTab('dashboard')} className="cc-brand flex items-center gap-2.5 group">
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

          <div className="cc-top-controls flex items-center gap-1 sm:gap-2">
            <button
              onClick={() => setShowUpdateModal(true)}
              className={`w-9 h-9 rounded-full border flex items-center justify-center shadow-sm transition-all active:scale-95 shrink-0 ${
                darkMode
                  ? 'bg-slate-800/80 border-white/15 text-blue-400 hover:bg-slate-800'
                  : 'bg-white/80 border-slate-200/70 text-blue-600 hover:bg-white'
              }`}
              title="업데이트 공지 보기" aria-label="업데이트 공지 보기"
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

            {!cc.user && !cc.easy && (
              <button type="button" className="font-bold rounded-full whitespace-nowrap bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-2.5" onClick={cc.openEasy}>간편 인증</button>
            )}
            {cc.user ? (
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
                {confirmLogout ? '한 번 더 탭' : (<><span className="hidden sm:inline">{ccRoleText[cc.role]||"회원"} </span>로그아웃</>)}
              </button>
            ) : (
              <button
                title="운영진 로그인" aria-label="운영진 로그인" onClick={() => setShowLoginModal(true)}
                className={`flex items-center gap-1.5 px-2 sm:px-3.5 py-2 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                  darkMode
                    ? 'bg-white/10 hover:bg-white/15 text-slate-100'
                    : 'bg-slate-900/5 hover:bg-slate-900/10 text-slate-700'
                }`}
              >
                <LogIn size={14} />
                <span className="hidden sm:inline">운영진 로그인</span><span className="sm:hidden">운영진</span>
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

      <CCNavigation active={visibleTab} dark={darkMode} isAdmin={isAdmin} clubTabs={clubTabs} onChange={setActiveTab}/>

      <main className="px-4 sm:px-6 pt-5 pb-6 max-w-5xl mx-auto space-y-5">

        {cc.err&&<div className="cc-box" role="alert">최신 정보를 불러오지 못해 마지막으로 확인한 내용을 표시하고 있어요. 신청이나 취소 전 다시 불러오세요. <p className="cc-note">{cc.err}</p><button className="cc-btn2" onClick={fetchData}>다시 불러오기</button></div>}
        {activeTab === 'live_board' && (
          <CCLiveBoard key={selectedDate} ctx={cc} pool={cc.pool || records} teams={availableTeamsToday} board={ccBoard} standings={liveStandings} />
        )}

        <CCAlertStrip ctx={cc}/>
        {(activeTab==='dashboard'||(activeTab!=='hub' && (cc.request?.status==='pending'||cc.easyNote))) && <CCEasyStatus ctx={cc}/>}
        {activeTab!=='hub' && <CCApprovalsNotice ctx={cc}/>}
        {activeTab==='hub'&&<CCHub ctx={cc}/>}
        {activeTab==='pitch'&&<CCPitch ctx={cc}/>}
        {activeTab==='awards'&&<CCAwards ctx={cc}/>}
        {inClub&&<CCClub ctx={cc} active={visibleTab}/>}
        {/* --- 0. 홈 (대시보드) --- */}
        {activeTab === 'dashboard' && (
          <div className="space-y-5">
            {urgentNotice.text && cc.me && cc.get('seen','global:'+cc.me.id,{})?.updatedAt!==urgentNotice.updatedAt&&<button className="cc-btn2" onClick={()=>cc.put('seen','global:'+cc.me.id,{updatedAt:urgentNotice.updatedAt})}>아래 긴급 공지를 확인했어요</button>}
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
                            <span className="text-[11px] opacity-70">{new Date(urgentNotice.updatedAt).toLocaleDateString('ko-KR')}</span>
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
              const myPlayer = cc.me || players.find(p => String(p.id) === String(myPlayerId));
              if (!myPlayer || (!cc.me && editingMyProfile)) {
                return (
                  <div className={`${theme.card} px-4 py-3.5 flex flex-wrap items-center justify-between gap-2.5`}>
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-8 rounded-full bg-indigo-500/15 text-indigo-500 flex items-center justify-center shrink-0">
                        <UserCheck size={15} />
                      </span>
                      <div>
                        <p className={`text-xs font-extrabold ${theme.textTitle}`}>내 프로필 고정하기</p>
                        <p className={`text-[11px] ${theme.textSub}`}>이 기기에서만 즐겨찾기로 표시돼요. 본인 인증은 상단에서 할 수 있어요.</p>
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

              const myRecs = completed.filter(r => r.player_id === myPlayer.id);
              const myAtt = myRecs.length;
              const myGoals = myRecs.reduce((s, r) => s + Number(r.goals || 0), 0);
              const myAssists = myRecs.reduce((s, r) => s + Number(r.assists || 0), 0);
              const myStreak = typeof getConsecutiveStreak === 'function' ? getConsecutiveStreak(myPlayer.id, completed, schedules,myPlayer) : 0;
              const myDynLv = calculateDynamicLevel(myPlayer, completed, schedules, players);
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
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDetailPlayer(myPlayer)}
                      className="px-3.5 py-2.5 rounded-full text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all active:scale-95">
                      내 카드 보기
                    </button>
                    <button
                      type="button"
                      hidden={!!cc.me} onClick={() => setEditingMyProfile(true)}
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
                  const isVoteClosed = isGlobalVoteClosed;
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

                  <CCSeats ctx={cc} date={upcomingMatch.date} home/>
                  {cc.get('friendly',upcomingMatch.date,null)?.name&&<button className="cc-btn2" onClick={()=>{setSelectedDate(upcomingMatch.date);setActiveTab('pitch')}}>친선전 · vs {cc.get('friendly',upcomingMatch.date,{}).name}</button>}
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
                      const isVoteClosed = isGlobalVoteClosed;
                      if (isVoteClosed) return null;
                      return (
                        <button
                          onClick={() => {
                            setVoteSearch('');
                            cc.openVote(upcomingMatch.date);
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

            {cc.isAdmin && <div className="cc-box cc-row justify-between">
              <div><h3 className="font-bold">간편 인증 관리</h3><p className="cc-note">브라우저별 승인 · 연결 관리 · 예비 코드</p></div>
              <button type="button" className="cc-btn" onClick={()=>{setActiveTab('hub');ccScrollAdmin();}}>인증 요청 관리</button>
              <button type="button" className="cc-btn2" onClick={()=>{setActiveTab('hub');ccScrollAdmin('cc-easy-admin');}}>예비 코드 · 엑셀</button>
            </div>}
            <Card
              title="선수 목록"
              subtitle="선수 이름을 누르면 FC 홀로그램 카드·듀오·레벨 추이를 볼 수 있어요"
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
                                <button type="button" aria-label={p.name+' 선수 상세'} onClick={e=>{e.stopPropagation();setDetailPlayer(p);}} className="inline-flex items-center gap-1 hover:underline decoration-blue-400 underline-offset-4">
                                  <PlayerName player={p} records={completed} hideBadge={true} darkMode={darkMode} />
                                </button>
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
                          <PlayerName player={p} records={completed} hideBadge={true} darkMode={darkMode} />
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
                    <div className="cc-match-times">
                      <label className="block min-w-0">
                        <span className={`block text-xs font-bold ${theme.textSub} mb-1.5`}>경기 시작 시간</span>
                        <input type="time" className={`${theme.input} px-2`} value={matchTimeStart}
                          onChange={e => setMatchTimeStart(e.target.value)}/>
                      </label>
                      <label className="block min-w-0">
                        <span className={`block text-xs font-bold ${theme.textSub} mb-1.5`}>경기 종료 시간</span>
                        <input type="time" className={`${theme.input} px-2`} value={matchTimeEnd}
                          onChange={e => setMatchTimeEnd(e.target.value)}/>
                      </label>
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

                <CCAutoFinish ctx={cc} draft={{start_time:matchTimeStart,end_time:matchTimeEnd,cc_rules:ccRules}}
                  onChange={autoFinish=>setCCRules(old=>({...old,autoFinish}))}/>
                <CCPolicy rules={ccRules} setRules={setCCRules} ctx={cc} date={selectedDate}/>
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
                  <div className="cc-row"><button className="cc-btn2" onClick={async()=>{
                    if(!confirm('이 날짜의 장부에 구장비·음료비·지각비 기준을 반영할까요?'))return;
                    if(await cc.put('cost',selectedDate,{...cc.get('cost',selectedDate,{}),field:+settleFieldCost,drink:+settleDrinkCost,late:+settleLateFee}))alert('동아리 → 회계 장부에 반영했습니다.');
                  }}>장부에 비용 반영</button><span className="cc-note">아래 계산은 예정액입니다. 실제 수납은 동아리 → 회계 장부에서 확인하세요.</span></div>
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
                              <PlayerName player={p} records={completed} darkMode={darkMode} />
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
              <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                <label htmlFor="cc-team-date" className={`text-xs font-bold ${theme.textSub} shrink-0`}>경기 날짜</label>
                <input
                  id="cc-team-date" type="date"
                  className={`${theme.input} flex-[1_1_178px] font-bold py-2`}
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

                {cc.canRecord && (
                  <>
                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${darkMode ? 'bg-white/10' : 'bg-slate-100/90'}`}>
                      <span className={`text-xs font-bold ${theme.textSub}`}>팀 수</span>
                      <input
                        type="number"
                        min="2" max="24"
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
                      disabled={!!schedules.find(s=>s.date===selectedDate)?.is_completed}
                      className="disabled:opacity-60 disabled:cursor-default bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      {schedules.find(s=>s.date===selectedDate)?.is_completed?'종료된 경기':'경기 종료'}
                    </button>
                  </>
                )}
              </div>
            </div>

            {cc.canRecord&&<CCAutoFinish ctx={cc}/>}
            {cc.canRecord&&ccProposal&&<CCLineupPreview ctx={cc} proposal={ccProposal} onCancel={()=>setCCProposal(null)} onApply={applyTeamProposal}/>}
            {cc.canRecord&&<CCLineup ctx={cc} count={teamCount} mode={ccMode} setMode={setCCMode} pins={ccPins} setPins={setCCPins}/>}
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
                  {cc.canRecord && (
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
                if (!cc.canRecord || !canCompare) return;
                if(!await cc.run('lineup',{date:selectedDate,body:{[pA.player.id]:pB.team,[pB.player.id]:pA.team}}))return;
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
                        {cc.canRecord && (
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

            {cc.canRecord && (
              <Card title="참가 명단" subtitle="경기에 참가하는 선수와 게스트" darkMode={darkMode}>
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
                        <PlayerName player={p} records={completed} hideBadge={true} darkMode={darkMode} />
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
                              disabled={!cc.canRecord || ccBoard.busy} onClick={() => handleCycleTeamBib(teamNo)}
                              className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border transition-all active:scale-95 ${bib.chip}`}
                              title={cc.canRecord ? "클릭하여 조끼 색상 변경" : "팀 조끼 색상"}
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
                                  <PlayerName player={p} records={completed} hideBadge={true} darkMode={darkMode} />
                                  <span className="text-xs text-slate-400 font-medium tabular-nums">
                                    ({calculateDynamicLevel(p, records, schedules, players)})
                                  </span>
                                </span>

                                {cc.canRecord && (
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
                                  {cc.canRecord ? (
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
                                  {cc.canRecord ? (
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

                              {cc.canRecord && (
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
                    icon: '🤝', label: '최고의 듀오',
                    name: seasonAwardData.awards.bestDuo ? `${seasonAwardData.awards.bestDuo.nameA} × ${seasonAwardData.awards.bestDuo.nameB}` : '-',
                    stat: seasonAwardData.awards.bestDuo ? `합작 ${seasonAwardData.awards.bestDuo.count}골` : '기록 없음',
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
                  <p className={`text-3xl font-black ${theme.textTitle} mt-1 tabular-nums`}>{completed.reduce((acc, cur) => acc + cur.goals, 0)}<span className="text-base font-bold text-slate-400 ml-0.5">골</span></p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                  <Activity size={22} />
                </div>
              </div>
            </div>

            <CCDuoStats events={duoEvents} darkMode={darkMode}/>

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
            <Card title={<><Sparkles size={18} className="text-amber-500" /> 한 팀일 때 공격포인트 TOP 5</>} subtitle="같은 팀으로 2경기 이상 출전한 두 선수의 골과 도움을 합산한 경기당 평균이에요." darkMode={darkMode}>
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
                          같은 팀 {combo.sharedGames}경기 · 합계 {combo.combinedPoints}공포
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
                <p className={`text-[11px] ${theme.textSub} mt-0.5`}>{ccRules.verified?'이 경기는 본인 인증이 필요해요.':'로그인 없이 이름을 눌러 신청하거나 취소하세요.'}</p>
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

              <CCSeats ctx={cc} date={selectedDate}/>
              {cc.request?.status==='pending'&&<CCPendingStatus ctx={cc}/>}
              {!cc.user&&!cc.easy&&<button type="button" className={ccRules.verified?'cc-btn w-full':'cc-btn2 w-full'} onClick={cc.openEasy}>{ccRules.verified?'간편 인증':'간편 인증 · 선택 사항'}</button>}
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
                const pinnedMe = cc.me || players.find(p => String(p.id) === String(myPlayerId));
                if (!pinnedMe) return null;
                if (voteSearch.trim() && !pinnedMe.name.toLowerCase().includes(voteSearch.trim().toLowerCase())) return null;
                const isChecked = tempAttendance.includes(pinnedMe.id);
                const isPartyChecked = records.find(r => r.player_id === pinnedMe.id && r.date === selectedDate)?.party_attendance;
                const blocked = voteGender !== 'all' && voteGender !== pinnedMe.gender;
                const canClick = isChecked || !blocked;
                return (
                  <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-2xl p-3 space-y-2">
                    <span className="text-[11px] font-extrabold text-indigo-500 flex items-center gap-1">
                      {cc.me?'✓ 인증한 내 프로필':'⭐ 고정된 내 프로필'} · 원터치 투표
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
                          {isChecked ? '✓ 참가 신청' : blocked ? '🔒 제한' : '눌러서 참석'}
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
                                  <PlayerName player={p} records={completed} hideBadge={true} darkMode={darkMode} />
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
                  // 선택 시점에만 신청/취소가 저장됩니다. 닫기는 조회만 합니다.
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

      {showEasy&&!cc.user&&!cc.easy&&<CCEasyModal ctx={cc} initial={myPlayerId} onClose={()=>setShowEasy(false)}/>}
      {showLoginModal && (
        <div className={`${theme.modalBackdrop} z-[90]`}>
          <form onSubmit={handleLogin} className={`${theme.modalSheet} w-full max-w-sm p-6 gap-4`}>
            <div className="w-10 h-1 bg-slate-400/50 rounded-full mx-auto sm:hidden" />
            <div className="text-center">
              <h2 className={`text-lg font-extrabold ${theme.textTitle}`}>운영진 로그인</h2>
              <p className={`text-xs ${theme.textSub} mt-1`}>운영진과 기존 이메일 계정용입니다. 일반 경기에는 로그인 없이 투표하세요.</p>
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
          records={completed}
          schedules={schedules}
          onClose={() => setShowCompareModal(false)}
          darkMode={darkMode}
        />
      )}

      {detailPlayer && (
        <PlayerDetailModal ctx={cc} duos={allDuos}
          player={players.find(p=>p.id===detailPlayer.id)||detailPlayer}
          players={players}
          records={completed}
          schedules={schedules}
          totalMatches={ccDenom(schedules,players.find(p=>p.id===detailPlayer.id)||detailPlayer)}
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
              <section data-cc-welcome-auth="" className={`${theme.subcard} p-4 text-sm leading-relaxed`} style={{wordBreak:'keep-all'}}>
                <h3 className={`font-extrabold ${theme.textTitle}`}>🔐 간편 인증이 뭔가요?</h3>
                <div className={`mt-2 space-y-2 ${theme.textSub}`}>
                  <p>선수 명단에 등록된 내 이름을 이 브라우저에 연결하는 기능이에요. 한 번 연결하면 다음 방문부터 내 이름을 기억해요.</p>
                  <p><strong className={theme.textTitle}>신입 회원</strong>은 일반 경기에서 로그인 없이 내 이름을 눌러 투표할 수 있어요. 명단에 이름이 없으면 먼저 초대한 분에게 알려 주세요.</p>
                  <p><strong className={theme.textTitle}>게스트</strong>는 따로 인증하지 않아도 돼요. 게스트를 받는 경기라면 초대한 회원에게 투표창에서 이름을 추가해 달라고 하세요.</p>
                  <p>본인 인증이 필요한 경기 신청, 내 포지션·주발 수정, 시상 투표와 개인 알림에 간편 인증을 사용해요.</p>
                  <CCPlayerAuthHelp dark={darkMode} connected={!!(cc.user||cc.easy)}>
                    {cc.user ? (
                      <p className="font-semibold">이메일 계정으로 로그인 중이에요.</p>
                    ) : cc.easy ? (
                      <p className="font-semibold">이 브라우저는 간편 인증을 완료했어요.</p>
                    ) : (
                      <button type="button" data-cc-guide-auth="" aria-haspopup="dialog"
                        className="w-full rounded-xl py-3 px-2 text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white"
                        onClick={()=>{setShowGuideModal(false);cc.openEasy();}}>
                        {cc.request?.status==='pending'?'승인 대기 확인하기':'간편 인증 신청하기'}
                      </button>
                    )}
                  </CCPlayerAuthHelp>
                </div>
              </section>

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

      {showUpdateModal && <CCUpdateGuide dark={darkMode} onClose={()=>{
        try{localStorage.setItem('chong2_update_dismissed',APP_UPDATE_VERSION);}catch{}
        setShowUpdateModal(false);
      }}/>}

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

function CCNavigation({active, isAdmin, onChange, dark, clubTabs}) {
  const groups = [
    {name:'홈', icon:Home, tabs:[['dashboard','홈']]},
    {name:'경기', icon:Activity, tabs:[['live_board','전광판'],['teams','팀/기록'],['pitch','출전·친선전']]},
    {name:'선수', icon:Users, tabs:[['players','선수 명단'],['scoreboard','랭킹'],['statistics','통계'],['awards','시상·성장']]},
    {name:'동아리', icon:Calendar, tabs:clubTabs},
    {name:'운영실', icon:Settings, tabs:[['hub','운영 현황'],...(isAdmin?[['attendance','투표관리'],['members','회원 장부']]:[])]}
  ];
  const current = groups.find(g => g.tabs.some(([key])=>key===active)) || groups[0];
  function go(id) {
    if(active===id) window.scrollTo(0,0);
    else onChange(id);
  }
  return <>
    <style>{`
      .cc-menu,.cc-sub{--nav-bg:${dark?'#162339':'#fff'};--nav-text:${dark?'#c3cedf':'#475871'};--nav-on:${dark?'#9fc8ff':'#164fb8'};--nav-fill:${dark?'#243f65':'#e9f1ff'};--nav-line:${dark?'#344661':'#dce5f2'};--nav-pale:${dark?'#233249':'#f1f5fb'};font-weight:700;color:var(--nav-text);letter-spacing:-.025em;box-sizing:border-box}
      .cc-menu{position:sticky;top:64px;z-index:35;max-width:1024px;margin:0 auto;padding:12px 24px 0}
      .cc-menu>div,.cc-sub{display:grid;align-items:stretch;gap:4px;box-sizing:border-box;border-radius:18px;background:var(--nav-bg);border:1px solid var(--nav-line);padding:5px;box-shadow:0 4px 15px #112c5810}
      .cc-menu>div{grid-template-columns:repeat(5,minmax(0,1fr))}
      .cc-menu button,.cc-sub button{appearance:none;display:flex;align-items:center;justify-content:center;gap:8px;min-width:0;min-height:43px;border-radius:13px;line-height:1.35;font-size:15px;white-space:nowrap;padding:0;background:transparent;color:inherit;transition:background .13s}
      .cc-menu button:hover,.cc-sub button:hover{background:var(--nav-pale)}
      .cc-menu button[aria-current]{background:var(--nav-fill);color:var(--nav-on);font-weight:800}
      .cc-menu button:focus-visible,.cc-sub button:focus-visible{outline:2px solid var(--nav-on);outline-offset:-2px}
      /* 주 메뉴의 좌우 여백에서 칸 간격의 절반을 빼면 각 버튼 중심이 정확히 10%, 30%, 50%, 70%, 90%에 옵니다. */
      .cc-sub-wrap{max-width:1024px;margin:14px auto 0;padding:0 28px;--edge:0px;--tab-width:clamp(104px,12.5vw,128px)}
      .cc-sub{
        --cols:var(--count);
        --panel-width:min(calc(100% - 2 * var(--edge)),calc(var(--cols) * var(--tab-width)));
        width:var(--panel-width);
        margin-left:clamp(var(--edge),calc(var(--center) - var(--panel-width) / 2),calc(100% - var(--edge) - var(--panel-width)));
        grid-template-columns:repeat(var(--cols),minmax(0,1fr));padding:4px;gap:3px;border-radius:15px;
      }
      .cc-sub button{font-size:14px;min-height:40px;border-radius:11px;white-space:normal;word-break:keep-all;overflow-wrap:anywhere}
      .cc-sub button[aria-current]{color:#fff;background:#235ccd;font-weight:750;box-shadow:0 2px 5px #143b8f25}
      @media(min-width:768px){
        .cc-sub{box-shadow:none}
        .cc-sub[data-club][data-size="5"],.cc-sub[data-club][data-size="6"]{--tab-width:clamp(86px,9.5vw,96px)}
      }
      @media(max-width:767px){
        .cc-menu{position:fixed;inset:auto 0 0;padding:0 0 env(safe-area-inset-bottom,0px);border-top:1px solid var(--nav-line);background:var(--nav-bg);box-shadow:0 -4px 18px #1227470a;z-index:39}
        .cc-menu>div{border:none;box-shadow:none;border-radius:0;padding:5px 8px;gap:2px;max-width:550px;margin:auto}
        .cc-menu button{flex-direction:column;min-height:54px;gap:3px;font-size:12px;font-weight:650}
        .cc-menu button[aria-current]{border-radius:14px}
        .cc-sub-wrap{max-width:550px;padding:0 7px;--edge:9px;--tab-width:clamp(76px,20vw,96px)}
        .cc-sub button{font-size:clamp(12px,3.55vw,14px);min-height:41px}
        .cc-sub[data-club]{--cols:3}
        .cc-sub[data-club][data-size="4"]{--cols:2}
        .cc-home-cta{bottom:calc(80px + env(safe-area-inset-bottom,0px))}
      }
      @media(max-width:409px){header .cc-brand>span:first-child{display:none}header .cc-top-controls{gap:3px}header .cc-top-controls button[title="업데이트 공지 보기"]{display:inline-flex}}
      @media(max-width:355px){header .cc-top-controls button[title="운영진 로그인"] span{display:none}header .cc-brand>span:last-child{font-size:16px}}
    `}</style>
    <nav className="cc-menu" aria-label="주 메뉴">
      <div>{groups.map(g=>{
        const Icon=g.icon, selected=g===current;
        return <button type="button" key={g.name} onClick={()=>go(g.tabs[0][0])}
          aria-current={selected?'location':undefined}>
          <Icon aria-hidden="true" size={20} strokeWidth={selected?2.5:1.9}/><span>{g.name}</span>
        </button>;
      })}</div>
    </nav>
    {current.tabs.length>1 && <div className="cc-sub-wrap">
      <nav aria-label="하위 메뉴" className="cc-sub" data-size={current.tabs.length} data-club={current.tabs===clubTabs?"":undefined} style={{'--count':current.tabs.length,'--center':(groups.indexOf(current)+0.5)*100/groups.length+'%'}}>
        {current.tabs.map(([id,label])=><button key={id} type="button" data-cc-to={id}
          aria-current={active===id?'page':undefined} onClick={()=>go(id)}>{label}</button>)}
      </nav>
    </div>}
  </>;
}

// 업데이트 안내와 웰컴 가이드에 같은 신청 방법을 표시합니다.
function CCPlayerAuthHelp({dark,children,connected=false}) {
  return (
    <details>
      <summary className="cursor-pointer py-2 font-bold" style={{color:dark?'#97c6ff':'#1b53b7'}}>간편 인증 신청 방법</summary>
      <div className="space-y-1.5">
        {!connected&&<>
        <p>① 자주 쓰는 브라우저에서 {children?<>아래 <b>간편 인증 신청하기</b>를 누르세요. 이미 신청했다면 승인 상태만 확인하세요.</>:<>홈 화면 위 <b>간편 인증</b>을 누르세요.</>}</p>
        <p>② <b>내 이름</b>과 브라우저 별칭을 확인하고 <b>인증 요청하기</b>를 누르세요. 카톡으로 번호를 보낼 필요는 없어요.</p>
        <p>③ 승인되면 <b>신청했던 브라우저</b>에서 자동으로 연결돼요. 브라우저는 한 사람당 두 개까지 각각 신청할 수 있어요.</p>
        </>}
        {children}
      </div>
    </details>
  );
}

function CCUpdateGuide({dark, onClose}) {
  const ref=React.useRef(null);
  useEffect(()=>{
    const box=ref.current;
    if(!box.open){if(box.showModal)box.showModal();else box.setAttribute("open","");}
    const before=document.body.style.overflow;
    document.body.style.overflow='hidden';
    return ()=>{box.close?.();document.body.style.overflow=before;};
  },[]);
  return <dialog ref={ref} aria-labelledby="cc-whats-new" className="cc-update"
    onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===ref.current)onClose();}}>
    <style>{`
      .cc-update{--fg:${dark?'#f1f5ff':'#132747'};--sub:${dark?'#c3d1e7':'#425977'};--accent:${dark?'#97c6ff':'#1b53b7'};--wash:${dark?'#203b60':'#eaf3ff'};--rule:${dark?'#334860':'#e1e8f2'};padding:0;margin:auto;background:${dark?'#122037':'#fff'};width:min(448px,calc(100vw - 26px));border:0;border-radius:24px;color:var(--fg);line-height:1.6;letter-spacing:-.02em;word-break:keep-all;box-shadow:0 22px 80px #04142b47;overflow:hidden;max-height:94vh;max-height:94dvh}
      .cc-update::backdrop{background:#09163199;backdrop-filter:blur(4px)}
      .cc-update>article{display:flex;flex-direction:column;max-height:94vh;max-height:94dvh;--g:clamp(16px,5.2vw,24px)}
      .cc-update .cc-update-head{padding:var(--g) var(--g) 12px;display:flex;align-items:center;justify-content:space-between;gap:8px}
      .cc-update h2{font-size:21px;line-height:1.4;font-weight:850;letter-spacing:-.04em}
      .cc-update .cc-update-body{overflow:auto;overscroll-behavior:contain;padding:0 var(--g) 4px}
      .cc-update .cc-how{background:var(--wash);padding:14px 15px;border-radius:16px}
      .cc-update h3{font-size:16px;font-weight:800;line-height:1.5;letter-spacing:-.035em}
      .cc-update p,.cc-update li{font-size:14px;color:var(--sub);margin-top:5px;line-height:1.65}
      .cc-update b{font-weight:750;color:var(--fg)}
      .cc-update .cc-news{padding:16px 1px}
      .cc-update .cc-news+.cc-news{border-top:1px solid var(--rule)}
      .cc-update summary{cursor:pointer;font-size:14px;color:var(--accent);font-weight:700;padding:9px 0}
      .cc-update details>div{border-left:3px solid var(--rule);padding-left:12px}
      .cc-update footer{padding:12px var(--g) var(--g);flex-shrink:0}
      .cc-update footer button{display:block;width:100%;padding:13px 12px;border-radius:14px;font-size:15px;font-weight:750;background:#2259ce;color:white}
      .cc-update button:focus-visible,.cc-update summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
    `}</style>
    <article>
      <div className="cc-update-head">
        <h2 id="cc-whats-new">총총 FC 업데이트 안내</h2>
        <button type="button" onClick={onClose} aria-label="업데이트 안내 닫기"
          style={{display:'grid',placeItems:'center',width:36,height:36,borderRadius:'50%',background:'var(--wash)',color:'var(--sub)',flexShrink:0}}><X size={18}/></button>
      </div>
      <div className="cc-update-body">
        <section className="cc-how">
          <h3 style={{color:'var(--accent)'}}>나와 가장 많은 골을 만든 선수는?</h3>
          <p><b>선수 → 통계 → 최고의 듀오 TOP 5</b>에서 확인해 보세요. 화살표는 <b>도움 → 득점</b> 순서예요.</p>
          <p>내가 도운 3골에 친구가 도운 2골을 더하면 둘이 만든 골은 <b>총 5골</b>이에요. 내 선수 상세에서도 나의 최고의 듀오를 볼 수 있어요.</p>
        </section>
        <section className="cc-news">
          <h3>일반 투표는 로그인 없이 가능해요</h3>
          <p><b>홈 → 지금 투표하기</b>에서 내 이름을 누르면 바로 신청돼요. ‘본인 인증이 필요해요’라고 표시된 경기에서는 먼저 간편 인증을 해 주세요.</p>
        </section>
        <section className="cc-news" style={{paddingBottom:4}}>
          <h3>간편 인증이 뭔가요?</h3>
          <p>이 브라우저가 내 이름을 기억하게 하는 기능이에요. 내 카드 수정, 시상 투표, 개인 알림에 쓸 수 있어요.</p>
          <p><b>홈 → 신입·게스트 가이드 → 간편 인증 신청 방법</b>을 펼치면 신청 버튼이 보여요.</p>
          <CCPlayerAuthHelp dark={dark}/>
        </section>
        <section className="cc-news" style={{paddingTop:5,paddingBottom:0}}>
          <details>
            <summary>내 포지션과 주발을 설정해요</summary>
            <div>
          <p>간편 인증 후 <b>선수 → 선수 명단 → 내 이름</b>을 누르세요. <b>포지션·주발 설정</b>에서 주 포지션과 왼발·오른발 점수(각 1~5점)를 저장할 수 있어요.</p>
          <p>부 포지션은 선택 사항이에요. 팀을 나눌 때 두 포지션을 참고해요.</p>
          <p>다시 바꾸려면 내 카드 아래 <b>포지션·주발 수정</b>을 누르세요.</p>
            </div>
          </details>
          <details>
            <summary>내 경기 기록과 시상 투표 보기</summary>
            <div>
              <p><b>선수 → 선수 명단 → 내 이름</b>에서 출전 횟수와 골, 도움 기록을 확인하세요.</p>
              <p>출석이 확인된 선수는 간편 인증 후 <b>선수 → 시상·성장 → 경기 시상</b>에서 경기 종료 후 24시간 동안 부문별로 한 표씩 보낼 수 있어요.</p>
            </div>
          </details>
        </section>
      </div>
      <footer><button type="button" onClick={onClose}>확인했어요</button></footer>
    </article>
  </dialog>;
}


// 총총 FC • 공통 데이터 / 역할 / 출전 자격
const ccEmpty = {players:[], records:[], schedules:[], entries:[], accounts:[], passes:[], links:[], history:[],request:null, mine:[], results:[], role:'',me:null,easy:false};
const ccDeviceKey='chong2_member_device_v1';
function ccReadDevice(){
 try{
   const saved=window.localStorage.getItem(ccDeviceKey);
   return saved && /^[a-f0-9]{64}$/.test(saved)?saved:null;
 }catch{return null;}
}
function ccForgetDevice(value){
 try{if(ccReadDevice()===value)window.localStorage.removeItem(ccDeviceKey);}catch{}
}
const ccSame = (a,b) => String(a)===String(b);
const ccActive = r => ['booked','offered','present','late'].includes(r.cc_status);
const ccPresent = r => ['present','late'].includes(r.cc_status);
function ccEligible(s,p){
 if(!s.is_completed || !p) return false;
 if(p.ccPlayed?.includes(s.date)) return true;
 const g=parseVoteSetting(s.vote_gender).gender, f=p.ccProfile || {};
 if(g!=='all' && g!==p.gender) return false;
 if(f.join && s.date<f.join) return false;
 if(f.restFrom && s.date>=f.restFrom && (!f.restTo || s.date<=f.restTo)) return false;
 if(f.breaks?.some(x=>s.date>=x.from && s.date<=x.to)) return false;
 return !p.ccSkipped?.includes(s.date);
}
const ccDenom=(schedules,p)=>schedules.filter(s=>ccEligible(s,p)).length;
const ccStatusName={present:'출석',late:'지각',absent:'노쇼',offered:'입금 대기',booked:'참가',wait:'이전 미참가 기록',expired:'기한 만료'};
const ccRoleText={admin:'관리자',recorder:'기록 담당',finance:'회계 담당',member:'회원'};
function useCCStore(activeTab) {
 const [pack,setPack]=useState(ccEmpty);
 const [err,setErr]=useState('');
 const [user,setUser]=useState(null);
 const [easyNote,setEasyNote]=useState('');
 const authRef=React.useRef(null),changing=React.useRef(false);
 const device=()=>authRef.current?null:ccReadDevice();
 const seq=React.useRef(-1), req=React.useRef(0), locks=React.useRef(new Set());
 // 첫 응답을 기다리는 동안 포커스·실시간 갱신이 진행 중인 조회를 무효화하지 않도록 합니다.
 const reading=React.useRef(null);
 const load=React.useCallback(async(force=true)=>{
   if(!force && reading.current===req.current)return false;
   const id=++req.current;
   reading.current=id;
   const since=force?-1:seq.current;
   if(since===-1)setErr('');
   let timer;
   try{
    const secret=device();
    const response=supabase.rpc('cc_snapshot',{since_seq:since,secret});
    const {data,error}=await Promise.race([response,new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(new Error('서버 응답이 15초 이상 지연되고 있어요.')),15000);
    })]);
    if(id!==req.current) return false;
    if(error||!data) throw error||new Error('서버 응답을 확인하지 못했어요.');
    const full=Array.isArray(data.entries);
    if((!full&&(since===-1||data.seq!==since))||
       (full&&!['players','schedules','records'].every(key=>Array.isArray(data[key])))){
      throw new Error('일정과 선수 기록을 모두 받지 못했어요.');
    }
    if(secret && data.invalid_device){
      ccForgetDevice(secret);
      setEasyNote(({rejected:'운영진이 요청을 거절했어요. 본인 이름을 확인한 뒤 다시 요청하세요.',
        expired:'이 브라우저의 이전 인증이 만료됐어요. 간편 인증에서 다시 요청해 주세요.',
        replaced:'다른 브라우저로 교체되어 이곳의 연결이 해제됐어요.',cancelled:'요청을 취소했어요.'})[data.request?.status]||'이 브라우저의 연결이 해제됐어요. 다시 승인 요청을 보낼 수 있어요.');
    }
    if(full){
      seq.current=data.seq;
      setPack(prev=>{
       const next={...data};
       for(const key of Object.keys(ccEmpty)) if(Array.isArray(data[key]) && JSON.stringify(data[key])===JSON.stringify(prev[key])) next[key]=prev[key];
       return next;
      });
    }
    setErr('');return true;
   }catch(e){
     if(id===req.current)setErr([e?.code,e?.message].filter(Boolean).join(' · ') || '동기화 실패');
     return false;
   }finally{
     clearTimeout(timer);
     if(reading.current===id)reading.current=null;
   }
 },[]);
 useEffect(()=>{
  let disposed=false, timeout;
  const scheduleRead=(delay=0)=>{
    clearTimeout(timeout);
    timeout=setTimeout(()=>{if(!disposed&&!changing.current)load(false);},delay);
  };
  // INITIAL_SESSION이 오지 않아도 첫 조회를 시작할 수 있게 합니다.
  scheduleRead(300);
  const {data:subscription}=supabase.auth.onAuthStateChange((ev,session)=>{
    if(disposed) return;
    const next=session?.user||null;
    const changed=(authRef.current?.id||authRef.current?.email)!==(next?.id||next?.email);
    if(changed||ev==='SIGNED_OUT'){
      req.current++;seq.current=-1;setPack(ccEmpty);setEasyNote('');setErr('');
    }
    authRef.current=next;setUser(next);
    if(changed||ev==='SIGNED_OUT'||ev==='SIGNED_IN'||ev==='INITIAL_SESSION')scheduleRead();
  });
  const refresh=()=>{if(!document.hidden&&!changing.current) load(false)};
  const onStorage=e=>{
    if((e.key===ccDeviceKey||e.key===null)&&!authRef.current){
      req.current++;seq.current=-1;setPack(ccEmpty);setEasyNote('');load(true);
    }
  };
  window.addEventListener('storage',onStorage);
  const ch=supabase.channel('cc-public-refresh').on('postgres_changes',{event:'UPDATE',schema:'public',table:'cc_pulse'},refresh).subscribe();
  window.addEventListener('focus',refresh);
  document.addEventListener('visibilitychange',refresh);
  return ()=>{disposed=true;req.current++;clearTimeout(timeout);subscription.subscription.unsubscribe();supabase.removeChannel(ch);window.removeEventListener('storage',onStorage);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};
 },[load]);
 useEffect(()=>{
   const t=setInterval(()=>{if(!document.hidden&&!changing.current) load(false)},(activeTab==='live_board'||pack.request?.status==='pending'||(activeTab==='hub'&&pack.role==='admin'))?5000:20000);
  return ()=>clearInterval(t);
 },[activeTab,load,pack.request?.status,pack.role]);
 const get=(kind,key,fallback)=>pack.entries.find(x=>x.kind===kind && x.key===String(key))?.body??fallback;
 const list=kind=>pack.entries.filter(x=>x.kind===kind);
 const data=useMemo(()=>{
  const done=new Set(pack.schedules.filter(s=>s.is_completed).map(s=>s.date));
  const completed=pack.records.filter(r=>done.has(r.date) && ccPresent(r));
  const players=pack.players.map(p=>({...p,ccProfile:get('profile',p.id,{}),
    ccPlayed:completed.filter(r=>r.player_id===p.id).map(r=>r.date),
    ccSkipped:pack.records.filter(r=>r.player_id===p.id && ['wait','expired'].includes(r.cc_status)).map(r=>r.date)}));
  return {players,completed,pool:pack.records.filter(ccActive)};
 },[pack.schedules,pack.players,pack.records,pack.entries]);
 const run=async(op,args={})=>{
   const tag=[op,args.pid,args.date,args.kind,args.key].join('/');
   if(locks.current.has(tag))return false;
   locks.current.add(tag);
   try{
    const {data,error}=await supabase.rpc('cc_action',{op,args,secret:device()});
    if(error) throw error;
    await load(true);
    return data;
   }catch(e){alert(e.message||'저장 실패. 다시 확인해주세요.');await load(true);return false;}
   finally{locks.current.delete(tag);}
 };
 const saveMyProfile=async(pid,prefs,expectedVersion)=>{
   const secret=device();
   if(!secret||!pack.easy||authRef.current||!pack.me||!ccSame(pid,pack.me)||changing.current){
     throw Error('간편 인증으로 연결된 본인 프로필만 수정할 수 있어요.');
   }
   const tag='myProfile/'+String(pid);
   if(locks.current.has(tag))throw Error('프로필을 저장하고 있어요.');
   locks.current.add(tag);
   try{
     const {data,error}=await supabase.rpc('cc_save_my_profile',{
       secret,pid:String(pid),prefs,expected_version:expectedVersion
     });
     if(error){
       if(error.code==='PGRST202'||error.code==='42883'||/could not find the function/i.test(error.message||'')){
         throw Error('운영진에게 주·부 포지션 추가 SQL이 적용됐는지 확인해 주세요.');
       }
       if(error.message==='선호 포지션 하나와 왼발·오른발 점수를 각각 1~5 중에서 골라 주세요.')throw Error('이전 프로필 버전이 설치되어 있어요. 운영진에게 주·부 포지션 추가 SQL 적용을 요청해 주세요.');
       if(error.code==='P0001'||/[\uac00-\ud7a3]/.test(error.message||''))throw Error(error.message);
       throw Error('저장을 확인할 수 없어요. 연결 상태와 최신 프로필을 확인해 주세요.');
     }
     if(!data?.ok || Number(data.version)!==Number(expectedVersion)+1)throw Error('저장 결과를 확인할 수 없어요. 최신 프로필을 확인해 주세요.');
     return {version:Number(data.version)};
   }finally{
     if(secret===device()&&!changing.current)await load(true);
     locks.current.delete(tag);
   }
 };

 const issue=async(action,pid=null,rev=0)=>{
   if(pack.role!=='admin'||locks.current.has('issue'))return false;
   locks.current.add('issue');
   try{
     const {data,error}=await supabase.rpc('cc_issue',{action,pid:pid==null?null:String(pid),rev});
     if(error)throw error;
     await load(true);
     return data;
   }catch(e){alert(e.message||'코드 발급 상태를 다시 확인하세요.');await load(true);return false;}
   finally{locks.current.delete('issue');}
 };
 const decide=async(action,id,replaceId=null)=>{
   if(pack.role!=='admin'||locks.current.has('decision'))return false;
   locks.current.add('decision');
   try{
     const {error,data}=await supabase.rpc('cc_decide',{action,link_id:String(id),replace_id:replaceId?String(replaceId):null});
     if(error) throw error;
     return !!data;
   }catch(e){alert(e.message||'처리 결과를 확인해 주세요.');return false;}
   finally{await load(true);locks.current.delete('decision');}
 };
 const connect=async(pid,label,code=null)=>{
   if(changing.current||user||pack.easy)return '현재 연결 상태를 먼저 확인해 주세요.';
   const waiting=pack.request?.status==='pending';
   if(waiting&&(!code||!ccSame(pid,pack.request.pid)))return '이 브라우저에 이미 승인 요청이 있어요. 먼저 기존 요청을 확인해 주세요.';
   const previous=ccReadDevice();
   if((previous&&!waiting)||(!previous&&waiting)){await load(true);return '기존 인증 상태를 확인했어요. 새로고침 후 다시 시도해 주세요.';}
   changing.current=true;req.current++;
   // 연결값을 먼저 이 브라우저에 저장해 서버 응답 직후 창이 닫혀도 같은 주소에서 복원합니다.
   let secret=previous;
   try{
     if(!secret){
       try{
         secret=Array.from(window.crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
         localStorage.setItem(ccDeviceKey,secret);
         if(ccReadDevice()!==secret)throw Error();
       }catch{return '이 브라우저에 인증 정보를 저장할 수 없어요. 사이트 데이터 저장을 허용한 일반 브라우저에서 시도하세요.';}
     }
     const reply=code?await supabase.rpc('cc_redeem',{pid:String(pid),code,secret,browser_label:label})
       :await supabase.rpc('cc_request',{pid:String(pid),label,secret});
     const {data,error}=reply;
     if(error||!data?.ok){
       if(!previous)ccForgetDevice(secret);
       if(error?.code==='P0001')return error.message;
       if(error)return '요청이 완료되지 않았어요. 네트워크와 설치 SQL을 확인하세요.';
       return ({limited:'입력 횟수를 초과했어요. 15분 뒤 다시 시도하거나 운영진에게 재발급을 요청하세요.',
         full:'브라우저 두 개가 이미 연결되어 있어요. 승인 요청으로 교체해 주세요.',
         email:'이메일 로그인 중에는 간편 인증을 사용할 수 없어요.'})[data?.reason]||
         '이름과 코드를 확인하세요. 이미 사용했거나 만료된 코드는 재발급이 필요해요.';
     }
     seq.current=-1;setEasyNote('');
     if(!await load(true))setEasyNote('처리가 끝났어요. 이 브라우저에서 새로고침하여 결과를 확인하세요.');
     return '';
   }catch{
     seq.current=-1;await load(true);
     return '연결 상태를 확인할 수 없어요. 새로고침 후 다시 확인해 주세요.';
   }finally{changing.current=false;}
 };
 const disconnect=async()=>{
   const waiting=pack.request?.status==='pending';
   if(changing.current||(!pack.easy&&!waiting))return;
   if(!confirm(waiting?'이 브라우저에서 보낸 요청을 취소할까요?':'이 브라우저만 연결을 해제할까요? 다른 브라우저와 경기 기록은 유지돼요.'))return;
   changing.current=true;
   try{
     const secret=device();
     if(secret){
       const {error}=await supabase.rpc('cc_disconnect',{secret});
       if(error)throw error;
       ccForgetDevice(secret);
     }
     seq.current=-1;req.current++;setPack(ccEmpty);setEasyNote('');await load(true);
   }catch{alert('요청을 처리하지 못했어요. 새로고침 후 현재 상태를 확인해 주세요.');}
   finally{changing.current=false;}
 };
 const write=(op,kind,key,body)=>run(op,{kind,key:String(key),body,version:pack.entries.find(x=>x.kind===kind&&x.key===String(key))?.version||0});
 return {...pack,...data,user,err,ready:pack!==ccEmpty,refresh:load,run,get,list,issue,decide,connect,disconnect,saveMyProfile,easyNote,me:data.players.find(p=>ccSame(p.id,pack.me))||null,
  isAdmin:pack.role==='admin',canRecord:['admin','recorder'].includes(pack.role),canFinance:['admin','finance'].includes(pack.role),
  put:(k,id,b)=>write('put',k,id,b),del:(k,id)=>write('del',k,id),
  ballot:(date,value,pid)=>run('ballot',{date,value,pid}),setPaid:(pid,date,value)=>run('paid',{pid,date,value})};
}
function CCFirstLoad({error,onRetry,dark}){
 const [slow,setSlow]=useState(false);
 useEffect(()=>{
  if(error){setSlow(false);return;}
  const t=window.setTimeout(()=>setSlow(true),6000);
  return ()=>window.clearTimeout(t);
 },[error]);
 return <main lang="ko" style={{minHeight:'100dvh',padding:20,display:'grid',placeItems:'center',
   background:dark?'#070e1e':'#edf3fa',color:dark?'#eef5ff':'#132d50',fontFamily:'inherit'}}>
   <CCStyles dark={dark}/>
   <section className="cc-box" style={{width:'100%',maxWidth:400,padding:'26px 24px',wordBreak:'keep-all'}}>
     <div className="cc-row" style={{color:dark?'#90bcff':'#215ad4',fontWeight:850,fontSize:14,marginBottom:16}}>
       <span aria-hidden="true" style={{width:10,height:10,borderRadius:10,background:error?'#e99535':'#2a74ea'}}/>총총 FC
     </div>
     {error?<div data-cc-load-error="" role="alert">
       <h1 className="cc-title">경기 정보를 불러오지 못했어요</h1>
       <p style={{margin:'8px 0 14px'}}>아직 일정과 투표 인원을 확인할 수 없어요. 연결을 확인하고 다시 시도해 주세요.</p>
       <button type="button" onClick={onRetry} className="cc-btn">다시 불러오기</button>
       <details style={{marginTop:16}}><summary className="cc-note">오류 내용 보기</summary><p className="cc-note">{error}</p></details>
     </div>:<div data-cc-loading="" role="status" aria-live="polite">
       <h1 className="cc-title">경기 일정과 투표를 불러오는 중이에요</h1>
       <p className="cc-note" style={{marginTop:8}}>{slow?'평소보다 시간이 걸리고 있어요. 연결이 지연되면 다시 시도할 수 있어요.':'선수 명단과 참가 신청을 확인하고 있어요.'}</p>
       <progress aria-label="경기 정보 조회 중" style={{width:'100%',height:7,accentColor:'#2563eb',marginTop:18}}/>
     </div>}
   </section>
 </main>
}
function CCStyles({dark}){
 return <style>{`
 @media(max-width:639px){.cc-top-controls button[title="새로고침"]{display:none}.cc-top-controls button{flex-shrink:0}}

 @media(max-width:345px){.cc-top-controls button[title="운영진 로그인"] span{display:none}}
 .cc-box,.cc-input,.cc-btn,.cc-btn2,.cc-note,.cc-title,.cc-row,.cc-grid{box-sizing:border-box;min-width:0}
 .cc-box{background:${dark?'#152235':'#fff'};color:${dark?'#eff6ff':'#15263d'};border:1px solid ${dark?'#314259':'#dbe5f1'};border-radius:20px;padding:clamp(14px,3vw,24px);font-size:14px;line-height:1.6;box-shadow:0 5px 18px #19396808;overflow-wrap:anywhere;}
 .cc-box+.cc-box{margin-top:14px}
 .cc-shortage{border:1px solid ${dark?'#83581f':'#f2c983'};background:${dark?'#392915':'#fffaeb'};color:${dark?'#ffe0a2':'#884009'};padding:11px 14px;border-radius:14px;text-align:left;line-height:1.6}
 .cc-meter{height:5px;overflow:hidden;border-radius:5px;background:#e99e332d;margin-top:8px}
 .cc-meter>div{height:100%;border-radius:inherit;background:${dark?'#ffb649':'#d97706'}}
 .cc-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
 .cc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr));gap:12px}
 .cc-btn,.cc-btn2{font-size:13px;font-weight:700;border-radius:12px;padding:10px 14px;min-height:40px;line-height:1.4;cursor:pointer;transition:filter .15s;max-width:100%;overflow-wrap:anywhere}
 .cc-btn{background:#215ad4;color:white;border:1px solid #215ad4}
 .cc-btn2{background:${dark?'#253955':'#edf3fd'};color:${dark?'#c5dbff':'#214679'};border:1px solid ${dark?'#3c5274':'#dbe6fa'}}
 .cc-btn:hover,.cc-btn2:hover{filter:brightness(.93)}.cc-btn:disabled,.cc-btn2:disabled{opacity:.5;cursor:default}
 .cc-input{width:100%;font-size:14px;border:1px solid ${dark?'#435671':'#cdd9ec'};border-radius:11px;padding:9px 10px;color:${dark?'#eff6ff':'#14203a'};background:${dark?'#0e1a2b':'#fff'};color-scheme:${dark?'dark':'light'}}
 .cc-box label{font-size:13px;font-weight:650;min-width:0}.cc-note{font-size:12px;line-height:1.65;color:${dark?'#b6c9e3':'#526881'}}
 .cc-title{font-weight:850;font-size:18px;letter-spacing:-.025em}.cc-box summary{cursor:pointer}
 .cc-box :focus-visible,.cc-input:focus-visible{outline:3px solid #6098ff;outline-offset:2px}
 .cc-box>div,.cc-box section,.cc-row>*,.cc-grid>*{min-width:0;max-width:100%}
 /* 좁은 그리드와 iOS 기본 날짜·시간 선택기의 고유 너비를 함께 제한합니다. */
 .cc-app :where(input:not([type=radio],[type=checkbox]),select,textarea){box-sizing:border-box;min-width:0;max-width:100%}
 .cc-app input:is([type=date],[type=time],[type=month],[type=datetime-local]){
   display:block;width:100%;min-inline-size:0;max-inline-size:100%;min-height:42px;
   text-align:start;color-scheme:${dark?'dark':'light'}
 }
 .cc-app input::-webkit-date-and-time-value{min-width:0;max-width:100%;margin:0;text-align:start}
 .cc-app input::-webkit-datetime-edit{min-width:0;padding:0}
 .cc-app input::-webkit-calendar-picker-indicator{margin:0;padding:2px;flex-shrink:0}
 .cc-datetime-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr))}
 .cc-match-times{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr));gap:10px}
 @media(max-width:639px){
   .cc-app input:is([type=date],[type=time],[type=month],[type=datetime-local]){
     -webkit-appearance:none;appearance:none;font-size:16px;padding-inline:8px;min-height:44px
   }
 }
 @media(max-width:500px){.cc-input{font-size:16px}.cc-btn,.cc-btn2{font-size:12px;padding:9px 11px}}
 `}</style>
}
// 경기 시작에 필요한 최소 인원은 투표 현황에만 사용합니다.
function ccMinimum(value){
 const n=Number(value??0);
 return Number.isInteger(n)&&n>=0&&n<=999?n:null;
}
function ccTurnout(ctx,date,s,rules){
 const rows=ctx.records.filter(r=>r.date===date && ccActive(r));
 const required=ccMinimum(rules?.minimum) || 0;
 return {rows,required,shortage:s?.is_completed?0:Math.max(0,required-rows.length)};
}
function CCPolicy({rules,setRules,ctx,date}){
 const change=(k,v)=>setRules(r=>({...r,[k]:v}));
 const saved=ctx.schedules.find(s=>s.date===date);
 const value=ccMinimum(rules.minimum);
 const changed=(Number(saved?.cc_rules?.minimum)||0)!==value;
 return <div className="cc-box space-y-3">
  <div className="cc-row justify-between">
   <label htmlFor="cc-minimum"><span className="block text-base font-extrabold">최소 시작 인원 (명)</span>
    <span className="cc-note">{date||'경기 날짜 선택'}{changed?' · 저장 전 미리보기':''}</span>
   </label>
   <input id="cc-minimum" type="number" min="0" max="999" step="1" inputMode="numeric"
     className="cc-input text-right font-bold tabular-nums" style={{width:110}}
     placeholder="예) 10" value={rules.minimum??''} aria-invalid={value===null} aria-describedby="cc-min-help"
     onChange={e=>change('minimum',e.target.value)}/>
  </div>
  <p id="cc-min-help" className="cc-note">인원이 부족할 때만 안내해요. 비워 두거나 0을 입력하면 안내를 끕니다. 인원이 모여도 마감 전까지 계속 신청할 수 있어요.</p>
  {value===null?<p role="alert" className="text-sm font-bold text-rose-500">0부터 999 사이의 정수를 입력하세요.</p>:
   <CCSeats ctx={ctx} date={date} draft={rules}/>}
  <details className="border-t border-slate-400/25 pt-3">
   <summary className="font-bold">추가 설정 · 신청 자격과 입금 기한</summary>
   <div className="cc-grid cc-datetime-grid mt-4">
    <label>입금 제한 시간 (시간)<input type="number" min="0" max="999" value={rules.hours||''} placeholder="0 = 제한 없음" onChange={e=>change('hours',Math.max(0,Math.min(999,Math.floor(Number(e.target.value)))))} className="cc-input"/></label>
    <label>스타즈 우선 신청 종료 (한국 시각)<input className="cc-input" type="datetime-local" value={rules.priority||''} onChange={e=>change('priority',e.target.value)}/></label>
   </div>
   <div className="cc-row my-3">{[['verified','연결된 회원만 투표'],['noGuests','게스트 신청 닫기']].map(([k,l])=><label key={k}><input type="checkbox" checked={!!rules[k]} onChange={e=>change(k,e.target.checked)}/> {l}</label>)}</div>
   <p className="cc-note font-semibold mb-2">{rules.verified?'이 경기에서는 인증한 회원만 본인 이름으로 신청할 수 있어요.':'기본 설정으로 로그인 없이 투표할 수 있어요. 이름을 고르면 다른 회원의 신청도 변경할 수 있어요.'}</p>
   <p className="cc-note">게스트와 입금 확인 전인 신청자도 인원에 포함해요. 입금 제한 시간을 설정하면 신청 시점부터 기한을 계산해요. 기한이 지난 미입금 신청은 인원에서 빠져요. 기존 신청자의 기한은 유지돼요.</p>
  </details>
 </div>
}
function CCSeats({ctx,date,draft,home=false}){
 const s=ctx.schedules.find(x=>x.date===date);
 if(!s&&!draft) return null;
 const cfg=draft||s?.cc_rules||{};
 const {rows,required,shortage}=ccTurnout(ctx,date,s,cfg);
 const ids=new Set(rows.map(r=>String(r.player_id)));
 const ps=ctx.players.filter(p=>ids.has(String(p.id)));
 const stats=[['남성',ps.filter(p=>p.gender==='남성').length],['여성',ps.filter(p=>p.gender==='여성').length],['게스트',ps.filter(p=>p.group==='게스트').length]];
 if(!home&&!shortage)stats.unshift(['전체',rows.length]);
 return <div className="space-y-2 my-2 text-xs" data-cc-turnout={date}>
  <div role="status" aria-live="polite" aria-atomic="true" className={shortage?'':'sr-only'}>
   {shortage>0&&<div data-cc-shortage={shortage} className="cc-shortage">
    <div className="cc-row justify-between"><span className="text-sm font-extrabold">최소 인원 미달</span>
     <strong className="text-base tabular-nums">{shortage}명 부족</strong></div>
    <p className="font-semibold tabular-nums">현재 {rows.length}명 · 최소 {required}명</p>
    <div aria-hidden="true" className="cc-meter"><div style={{width:(100*rows.length/required)+'%'}}/></div>
   </div>}
  </div>
  <div className="cc-row">{stats.map(([l,n])=><span key={l} className="font-bold rounded-full px-2.5 py-1 bg-blue-500/10">{l} {n}명</span>)}</div>
  {!s?.is_completed&&!draft&&<>
   {cfg.verified && <p>이 경기는 인증된 회원만 신청할 수 있어요. 아직 연결하지 않았다면 화면 위 ‘간편 인증’에서 내 이름을 선택하고 운영진에게 승인을 요청하세요.</p>}
   {cfg.priority && Date.parse(cfg.priority+'+09:00')>Date.now() && <p>스타즈 우선 신청 · {cfg.priority.replace('T',' ')}까지</p>}
   {cfg.hours>0 && <p>일반·게스트는 신청 후 {cfg.hours}시간 이내에 입금 확인이 필요해요.</p>}
  </>}
 </div>
}
function CCAdminAccounts({ctx}){
 const [email,E]=useState(''), [role,R]=useState('member'), [pid,P]=useState('');
 async function save(value){
  if(!email.trim()||!confirm(email+' 계정을 '+(ccRoleText[value]||'연결 해제')+' 처리할까요?'))return;
  if(await ctx.run('account',{email,value,pid})){E('');R('member');P('');}
 }
 return <details className="cc-box"><summary className="cc-title">계정 연결 및 역할 관리</summary>
  <p className="cc-note my-3">본인 확인을 마친 회원의 가입 이메일을 선수와 연결하세요. 회계 담당은 장부·영수증, 기록 담당은 팀·출석·전광판, 관리자는 전체 메뉴를 편집합니다. 이메일 하나당 선수 한 명만 연결됩니다.</p>
  <div className="cc-grid">
   <label>인증한 이메일<input type="email" className="cc-input" value={email} onChange={e=>E(e.target.value)}/></label>
   <label>선수<select className="cc-input" value={pid} onChange={e=>P(e.target.value)}><option value="">연결 안 함</option>{ctx.players.map(p=><option key={p.id} value={p.id}>{p.name} · {p.gender} · {String(p.id).slice(-5)}</option>)}</select></label>
   <label>역할<select className="cc-input" value={role} onChange={e=>R(e.target.value)}>{Object.entries(ccRoleText).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
  </div>
  <div className="cc-row my-3"><button className="cc-btn" onClick={()=>save(role)}>연결 및 권한 저장</button><button className="cc-btn2" onClick={()=>save('remove')}>연결 해제</button></div>
  {ctx.accounts.map(a=><button key={a.email} onClick={()=>{E(a.email);R(a.role);P(a.player||'')}} className="w-full text-left py-2 border-t border-slate-400/25">{a.email} · {ccRoleText[a.role]} · {ctx.players.find(p=>ccSame(p.id,a.player))?.name||'미연결'}</button>)}
 </details>
}
function CCProfiles({ctx}){
 const [pid,set]=useState('');
 const player=ctx.players.find(p=>ccSame(p.id,pid));
 return <details className="cc-box"><summary className="cc-title">포지션 · 가입일 · 휴식 기간</summary>
  <select className="cc-input mt-3" value={pid} onChange={e=>set(e.target.value)}><option value="">선수 선택</option>{ctx.players.map(p=><option key={p.id} value={p.id}>{p.name} · {p.gender}</option>)}</select>
  {player&&<CCProfileEditor key={pid+JSON.stringify(player.ccProfile)} p={player} ctx={ctx}/>}
 </details>
}
function CCProfileEditor({p,ctx}){
 const [form,set]=useState({position:'올라운더',style:'균형형',foot:'양발',keeper:'가능',intensity:'보통',...p.ccProfile});
 const bind=k=>({value:form[k]||'',onChange:e=>set({...form,[k]:e.target.value})});
 async function save(){
  if(form.restTo&&(!form.restFrom||form.restTo<form.restFrom))return alert('휴식 시작일과 종료일을 확인하세요.');
  if(form.secondaryPosition&&form.secondaryPosition===form.position)return alert('회원이 선택한 부 포지션과 주 포지션이 같아요. 다른 주 포지션을 선택해 주세요.');
  const foot=ccPreferredFoot(form);
  if(await ctx.put('profile',p.id,foot?{...form,foot}:form))alert('프로필을 저장했습니다.');
 }
 return <div className="space-y-3 mt-3"><div className="cc-grid">
 {Object.entries({position:['주 포지션','피보','아라','픽소','골레이로','올라운더'],style:['플레이 성향','공격형','수비형','균형형'],...(ccPreferredFoot(form)?{}:{foot:['주발','왼발','오른발','양발']}),keeper:['골키퍼','가능','불가','선호'],intensity:['선호 강도','가볍게','보통','적극적으로']}).map(([k,[l,...opts]])=><label key={k}>{l}<select {...bind(k)} className="cc-input">{opts.map(o=><option key={o} disabled={k==='position'&&o===form.secondaryPosition}>{o}</option>)}</select></label>)}
 {ccSecondaryPosition(p.ccProfile)&&<div><strong>부 포지션 · {ccSecondaryPosition(p.ccProfile)}</strong><p className="cc-note">회원이 본인 선수 상세에서 설정해요.</p></div>}
 {ccPreferredFoot(form)&&<div><strong>주발 · {ccPreferredFoot(form)}</strong><p className="cc-note">선수 직접 설정 · 왼발 {form.leftFoot}/5 · 오른발 {form.rightFoot}/5</p></div>}
 {Object.entries({join:'최초 가입일',restFrom:'휴식 시작',restTo:'휴식 종료 (공란은 무기한)'}).map(([k,l])=><label key={k}>{l}<input type="date" className="cc-input" {...bind(k)}/></label>)}</div>
 <p className="cc-note">가입 전과 휴식 중인 경기, 신청 자격이 없던 경기와 입금 기한이 만료된 신청은 결장에서 제외해요. 참가한 기록은 그대로 인정합니다.</p>
 {(form.breaks||[]).map((x,i)=><button key={i} className="cc-btn2" onClick={()=>set({...form,breaks:form.breaks.filter((_,j)=>j!==i)})}>{x.from} ~ {x.to} 지우기</button>)}
 <div className="cc-row">{form.restFrom&&form.restTo&&form.restFrom<=form.restTo&&<button className="cc-btn2" onClick={()=>set({...form,breaks:[...(form.breaks||[]),{from:form.restFrom,to:form.restTo}],restFrom:'',restTo:''})}>기존 휴식 이력에 추가</button>}<button className="cc-btn" onClick={save}>선수 정보 저장</button></div></div>
}
function CCDay({ctx}){
 return <div className="cc-row"><label className="flex-1">경기 선택<select className="cc-input" value={ctx.selectedDate} onChange={e=>ctx.setSelectedDate(e.target.value)}>{!ctx.schedules.some(s=>s.date===ctx.selectedDate)&&<option value={ctx.selectedDate}>{ctx.selectedDate} · 미등록</option>}{ctx.schedules.slice().reverse().map(s=><option value={s.date} key={s.date}>{s.date} · {s.is_completed?'종료':(s.location||'미정').split('\n')[0]}</option>)}</select></label><button className="cc-btn2 mt-4" onClick={()=>ctx.openVote(ctx.selectedDate)}>투표</button></div>
}
// 실제 종료 처리는 Supabase Cron이 맡고, 운영진 화면은 저장된 시각과 보류 사유를 안내합니다.
function ccFinishTarget(day,from,to){
  if(!/^\d{4}-\d\d-\d\d$/.test(day||''))return null;
  const clock=(v,last)=>{
    const t=String(v||'').trim();
    if(last&&/^24:00(:00)?$/.test(t))return 86400000;
    const m=/^([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(?:\.(\d{1,6}))?)?$/.exec(t);
    return m ? (Number(m[1])*3600+Number(m[2])*60+Number(m[3]||0))*1000+Number((m[4]||'').padEnd(3,'0').slice(0,3)) : null;
  };
  const start=clock(from,false),end=clock(to,true);
  const dayMs=Date.parse(day+'T00:00:00+09:00');
  if(start===null||end===null||start===end||!Number.isFinite(dayMs)||
    new Date(dayMs+32400000).toISOString().slice(0,10)!==day)return null;
  return dayMs+(end<start?86400000:0)+end+1800000;
}
function ccFinishClock(ms){
  const stamp=new Date(ms+32400000).toISOString();
  return stamp.slice(5,10).replace('-','/')+' '+stamp.slice(11,16);
}
function CCAutoFinish({ctx,draft,onChange}){
  const date=ctx.selectedDate;
  const saved=ctx.schedules.find(game=>game.date===date);
  const game=draft||saved;
  const [job,setJob]=useState(null);
  const [now,tick]=useState(Date.now);
  const show=!!game&&!!ctx.canRecord&&!saved?.is_completed;
  useEffect(()=>{
    if(!show)return;
    let cancelled=false,checking=false;
    const check=async()=>{
      if(cancelled||checking||document.hidden)return;
      checking=true;
      try{
        const {data,error}=await supabase.rpc('cc_auto_finish_status');
        if(cancelled)return;
        const ms=Date.now();
        const server=Date.parse(data?.now),since=Date.parse(data?.since);
        setJob(error||!Number.isFinite(since)||!Number.isFinite(server)?
          {unknown:true}:{active:data.active===true,since,delta:server-ms});
        tick(ms);
      }catch{if(!cancelled)setJob({unknown:true});}
      finally{checking=false;}
    };
    check();
    const heartbeat=window.setInterval(()=>{if(!document.hidden)tick(Date.now());},15000);
    const verify=window.setInterval(check,120000);
    document.addEventListener('visibilitychange',check);
    return ()=>{cancelled=true;window.clearInterval(heartbeat);window.clearInterval(verify);document.removeEventListener('visibilitychange',check);};
  },[show]);
  if(!show)return null;
  const due=ccFinishTarget(date,game.start_time,game.end_time);
  const enabled=String(game.cc_rules?.autoFinish)!=='false';
  const rows=ctx.records.filter(r=>r.date===date);
  const waiting=rows.filter(r=>r.cc_status==null||['booked','offered'].includes(r.cc_status)).length;
  const live=ctx.get('board',date,{})?.live;
  const blockers=[];
  if(waiting)blockers.push('출석 미확인 '+waiting+'명');
  if(!rows.some(ccPresent)&&!waiting)blockers.push('실제 출석자 없음');
  if(Number(live?.started)||Number(live?.elapsed)||live?.events?.length)blockers.push('전광판 결과 미저장');
  const passed=due!=null&&now+(job?.delta||0)>=due;
  let caption='자동 종료',note='',warn=false;
  if(!enabled){caption='수동 종료'; note='이 경기는 팀/기록에서 직접 종료해 주세요.';}
  else if(due==null){caption='자동 종료 시각 미정';note='시작과 종료 시간을 서로 다르게 입력하세요.';warn=true;}
  else if(!job){caption='자동 종료 설정 확인 중';}
  else if(job.unknown){caption='자동 종료 설정 확인 필요';note='Supabase에 자동 종료 SQL이 적용됐는지 확인하세요. 직접 종료할 수도 있어요.';warn=true;}
  else if(!job.active){caption='자동 종료 꺼짐';note='Supabase 예약 작업이 중지되어 있어요. 직접 종료해 주세요.';warn=true;}
  else if(due<job.since){caption='수동 종료';note='자동 종료 적용 이전에 기한이 지난 경기예요.';}
  else{
    caption='자동 종료 예정 · '+ccFinishClock(due)+' (한국 시간)';
    if(draft)note='예정 종료 30분 뒤에 출석과 전광판 저장 상태를 확인해요. 일정을 저장하면 적용돼요.';
    else if(passed&&blockers.length){
      warn=true;caption='자동 종료 보류 · '+blockers.join(' / ');
      note='현장 출석과 전광판 결과를 확인하세요. 정리되면 1분마다 다시 확인해요.';
    }else if(passed){
      caption='자동 종료 확인 중 · '+ccFinishClock(due);
      note=now+(job.delta||0)>due+180000?'예약 시각이 지났어요. 새로고침한 뒤에도 그대로면 직접 종료해 주세요.':'출석과 라운드가 모두 확인되면 곧 종료돼요.';
    }else note=blockers.length?'종료 전 확인할 항목 · '+blockers.join(' / '):'필요하면 경기 종료 버튼으로 먼저 마칠 수 있어요.';
  }
  return <div data-cc-auto-finish="" style={{borderRadius:14,padding:'12px 14px',fontSize:13,lineHeight:1.6,
    background:warn?(ctx.darkMode?'#47321c':'#fff4e2'):(ctx.darkMode?'#1d3551':'#edf4ff'),
    color:warn?(ctx.darkMode?'#ffd391':'#884006'):(ctx.darkMode?'#c3deff':'#1b467e'),wordBreak:'keep-all'}}>
    {draft&&<label className="flex items-center gap-2 mb-1 font-bold cursor-pointer">
      <input type="checkbox" checked={enabled} onChange={e=>onChange(e.target.checked)} style={{width:16,height:16}}/>
      예정 종료 시각 30분 후 자동 종료
    </label>}
    <strong>{caption}</strong>
    {note&&<p style={{marginTop:3}}>{note}</p>}
    {!draft&&job?.active&&due>=job.since&&passed&&blockers.length>0&&warn&&<div className="cc-row mt-2">
      {(!rows.some(ccPresent)||waiting>0)&&<button type="button" className="cc-btn2" onClick={()=>{ctx.navigate('hub');window.setTimeout(()=>document.getElementById('cc-field-attendance')?.scrollIntoView({block:'center'}),100);}}>출석 확인</button>}
      {blockers.includes('전광판 결과 미저장')&&<button type="button" className="cc-btn2" onClick={()=>ctx.navigate('live_board')}>전광판 열기</button>}
    </div>}
  </div>;
}


function CCAttendance({ctx}){
 const date=ctx.selectedDate, rows=ctx.records.filter(r=>r.date===date), s=ctx.schedules.find(s=>s.date===date);
 const [search,S]=useState('');
 const ready=rows.filter(ccPresent).length, pending=rows.filter(r=>ccActive(r)&&!ccPresent(r)).length;
 const change=(pid,value)=>{
   let minutes=0;
   if(value==='late'){const n=prompt('지각 시간(분)을 입력하세요.','10'); if(n==null || !Number.isInteger(+n)|| +n<0)return;minutes=+n;}
   ctx.run('check',{date,pid,value,minutes});
 };
 return <section className="cc-box space-y-3">
  <div id="cc-field-attendance" className="cc-row justify-between"><h2 className="cc-title">현장 출석</h2><span className="cc-note">{s?.is_completed?'종료된 경기':'출석 '+ready+'명 · 미확인 '+pending+'명'}</span></div>
  <CCDay ctx={ctx}/><CCSeats ctx={ctx} date={date}/>
  <CCAutoFinish ctx={ctx}/>
  {!s?.is_completed&&<div className="cc-row"><button className="cc-btn" disabled={!pending} onClick={()=>{if(confirm('미확인 '+pending+'명을 출석으로 바꿀까요? 미입금 여부는 그대로 남아요.'))change(null,'bulk')}}>전체 출석 처리</button>
  <button className="cc-btn2" onClick={()=>ctx.navigate('teams')}>팀 배정 · 기록</button></div>}
  <input className="cc-input" placeholder="선수명 검색" value={search} onChange={e=>S(e.target.value)}/>
  {rows.map(r=>{
   const p=ctx.players.find(p=>p.id===r.player_id);
   if(!p||!p.name.includes(search.trim()))return null;
   return <div key={p.id} className="cc-row border-t border-slate-400/20 pt-3">
    <div className="flex-1" style={{minWidth:120}}><b>{p.name}</b> · {ccStatusName[r.cc_status]} {r.cc_status==='late'&&r.cc_minutes+'분'}
    <p className="cc-note">{['wait','expired'].includes(r.cc_status)?'':(r.cc_group||p.group)==='스타즈'?'참가비 면제':r.is_paid?'입금 완료':'미입금'} {r.cc_offer_until&&'· '+new Date(r.cc_offer_until).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+'까지'}</p></div>
    {!s?.is_completed&& !['wait','expired'].includes(r.cc_status)&&<div className="cc-row">{['present','late','absent'].map(v=><button key={v} onClick={()=>change(p.id,v)} className={v===r.cc_status?'cc-btn':'cc-btn2'}>{ccStatusName[v]}</button>)}</div>}
   </div>;
  })}
  {s&&!s.is_completed&&<button disabled={!!pending||!ready} className="cc-btn" onClick={ctx.finish}>출석 확정 및 경기 종료</button>}
  <p className="cc-note">결석자는 노쇼로 표시하고 지각자는 분 단위로 수정해 주세요. 경기 종료 후 출석 통계가 반영되며 24시간 동안 시상 투표를 받습니다.</p>
 </section>;
}
function CCHub({ctx}){
 const n=ctx.get('notice','global',{}), seen=ctx.list('seen').filter(x=>x.body.updatedAt===n.updatedAt);
 const future=ctx.schedules.filter(s=>!s.is_completed&&s.date>=getTodayDateString());
 const [onlyShort,setOnlyShort]=useState(false);
 const shortGames=future.filter(s=>ccTurnout(ctx,s.date,s,s.cc_rules).shortage>0);
 return <div className="space-y-4">
 <section className="cc-box space-y-3">
  <div className="cc-row justify-between"><h2 className="cc-title">총총 FC · 운영실</h2><span className="cc-note">{ccRoleText[ctx.role]||'계정 미연결'} {ctx.me?.name}</span></div>
  {!ctx.user&&!ctx.me&&<div className="cc-row"><p className="cc-note flex-1">일반 경기는 로그인 없이 투표할 수 있어요. 간편 인증으로 이 브라우저에 내 이름을 연결하면 개인 알림, 설문, 구장 후기와 시상 투표도 이용할 수 있어요.</p><button className="cc-btn2" onClick={ctx.openEasy}>간편 인증</button></div>}
  {ctx.user&&!ctx.me&&<p className="cc-note">개인 알림, 설문, 시상 투표는 이메일 계정에 선수를 연결한 뒤 이용할 수 있어요.</p>}
  {ctx.isAdmin&&<div className="cc-row"><button className="cc-btn" onClick={()=>ccScrollAdmin()}>인증 요청 관리</button>
   <button className="cc-btn2" onClick={()=>ccScrollAdmin('cc-easy-admin')}>예비 코드 관리 · 엑셀</button></div>}
  <CCEasyStatus ctx={ctx}/>
  <div className="flex gap-2 sm:hidden">
   <button className="cc-btn2" onClick={()=>ctx.refresh()}>새로고침</button>
   <button className="cc-btn2" onClick={ctx.openNotes}>업데이트 공지</button>
  </div>
  {n.text&&ctx.isAdmin&&<p className="cc-note">긴급 공지 확인 {seen.length}명 · {seen.map(x=>ctx.players.find(p=>x.key==='global:'+p.id)?.name).filter(Boolean).join(', ')}</p>}
 </section>
 {ctx.isAdmin&&<CCApprovalAdmin ctx={ctx}/>}
 {future.length>0 && <section className="cc-box space-y-3">
  <div className="cc-row justify-between">
   <h2 className="cc-title">다가오는 경기</h2>
   <button type="button" data-cc-only-short aria-pressed={onlyShort} className={onlyShort?'cc-btn':'cc-btn2'}
    onClick={()=>setOnlyShort(v=>!v)}>{onlyShort?'전체 경기 보기':'미달 경기만 보기'} · {onlyShort?future.length:shortGames.length}건</button>
  </div>
  {onlyShort&&!shortGames.length&&<p className="cc-note">현재 최소 인원에 미달한 경기가 없어요.</p>}
  {(onlyShort?shortGames:future).map(s=>{
   const time=(day,t)=>Date.parse(day+'T'+String(t).slice(0,5)+':00+09:00');
   const closed=Date.now()>=Math.min(time(s.date,s.start_time||'20:00'),time(s.deadline_date||s.date,s.deadline_time||'18:00'));
   return <div key={s.date} className="border-t border-slate-400/25 pt-3">
    <div className="cc-row justify-between"><div><b>{s.date} · {String(s.start_time||'20:00').slice(0,5)}</b>
    <p className="cc-note">{parseMatchLocation(s.location).mapQuery||'장소 미정'} · {parseVoteSetting(s.vote_gender).gender==='all'?'혼성':parseVoteSetting(s.vote_gender).gender+'만'}</p></div>
    <button type="button" className="cc-btn2" disabled={closed&&!ctx.isAdmin} onClick={()=>ctx.openVote(s.date)}>{closed?(ctx.isAdmin?'명단 관리':'투표 마감'):'투표하기'}</button></div>
    <CCSeats ctx={ctx} date={s.date}/>
   </div>;
  })}
 </section>}
 {ctx.canRecord&&<CCAttendance ctx={ctx}/>}
 {ctx.isAdmin&&<><CCProfiles ctx={ctx}/><CCAdminAccounts ctx={ctx}/><CCEasyAdmin ctx={ctx}/></>}
 </div>
}
// 팀에 공격·측면·수비·골키퍼를 한 명씩 맡을 수 있는 조합이 있는지 비교합니다.
// 실제 선발이나 포메이션을 지정하지 않습니다.
const ccTeamRoles=['피보','아라','픽소','골레이로'];
function ccRoleOptions(player){
  const f=player.ccProfile||{},primary=f.position,second=ccSecondaryPosition(f),out=[];
  for(let i=0;i<ccTeamRoles.length;i++){
    const role=ccTeamRoles[i],gk=role==='골레이로';
    if(gk&&f.keeper==='불가')continue;
    const option=(points,source)=>out.push({bit:1<<i,role,points,source});
    if(primary===role)option(100,'주');
    else if(!gk&&primary==='올라운더'){
      if(second===role)option(98,'부');
      else option(97,'올라운더');
    }
    else if(second===role)option(86,'부');
    else if(!gk&&second==='올라운더')option(85,'부');
    else if(gk&&['선호','가능'].includes(f.keeper))option(f.keeper==='선호'?81:80,'키퍼');
  }
  return out;
}
function ccRoleFit(team,options=null,explain=false){
  // 가능한 16개 역할 조합별 최고점. 역순으로 갱신해 이 선수가 맡을 수 있는 역할은 하나로 제한합니다.
  // 역할 한 개를 더 채우는 이득(최소 80)이 기존 세 역할의 점수 차이(최대 60)보다 큽니다.
  const scores=new Int16Array(16).fill(-1);
  scores[0]=0;
  const traces=explain?Array(16).fill(null):null;
  for(const p of team){
    const choices=options?.get(p.id)||ccRoleOptions(p);
    if(!choices.length)continue;
    for(let mask=14;mask>=0;mask--){
      const prev=scores[mask];
      if(prev<0)continue;
      for(const opt of choices){
        if(mask&opt.bit)continue;
        const next=mask|opt.bit,points=prev+opt.points;
        if(points<=scores[next])continue;
        scores[next]=points;
        if(explain)traces[next]={prev:traces[mask],player:p,role:opt.role,source:opt.source};
      }
    }
  }
  let best=0;
  for(let k=1;k<16;k++)if(scores[k]>scores[best])best=k;
  if(!explain)return scores[best];
  const assigned=[];
  for(let link=traces[best];link;link=link.prev)assigned.push({player:link.player,role:link.role,source:link.source});
  assigned.sort((a,b)=>ccTeamRoles.indexOf(a.role)-ccTeamRoles.indexOf(b.role));
  return {score:scores[best],assigned};
}
function ccLineupSnapshot(ctx){
  const players=new Map(ctx.players.map(p=>[String(p.id),p]));
  return JSON.stringify(ctx.pool.filter(r=>r.date===ctx.selectedDate).map(r=>{
    const p=players.get(String(r.player_id)),f=p?.ccProfile||{};
    return [r.player_id,r.team,p?.name,p?.group,p?.stars_type,p?.gender,f.position,ccSecondaryPosition(f),f.keeper,f.style];
  }).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))));
}


// 고정 배정과 초대자 묶음을 유지한 후보를 여러 번 만들어 인원·성별·레벨·포지션·동반 횟수를 비교합니다.
function ccBuildTeams(ctx,count,mode,pins={}) {
 const rows=ctx.pool.filter(r=>r.date===ctx.selectedDate);
 const list=ctx.players.filter(p=>rows.some(r=>r.player_id===p.id)).map(p=>({...p,lv:calculateDynamicLevel(p,ctx.completed,ctx.schedules,ctx.players)}));
 if(!Number.isInteger(count)||count<2||count>Math.min(24,list.length))throw Error('팀 수는 2 이상, 참가 인원 이하여야 합니다.');
 const blocks=[],assigned=new Set();
 const add=group=>{
   const locks=[...new Set(group.map(p=>Number(pins[p.id])).filter(Boolean))];
   if(locks.some(n=>!Number.isInteger(n)||n<1))throw Error('고정 팀 번호를 확인하세요.');
   if(locks.length>1||locks[0]>count) throw Error('초대자와 게스트는 한 팀이어야 합니다. 고정 팀 설정을 확인하세요.');
   blocks.push({group,lock:locks[0]});group.forEach(p=>assigned.add(p.id));
 };
 for(const p of list.filter(p=>p.group!=='게스트'))add([p,...list.filter(g=>g.group==='게스트'&&g.stars_type===p.name&&!assigned.has(g.id))]);
 for(const g of list)if(!assigned.has(g.id))add([g]);
 if(blocks.length<count)throw Error('초대자 묶음을 유지할 수 있게 팀 수를 줄여주세요.');
 const recent=ctx.schedules.filter(s=>s.is_completed&&s.date<ctx.selectedDate).slice(-6);
 const pairs=new Map();
 if(mode==='친목')for(const s of recent){
   const past=ctx.completed.filter(r=>r.date===s.date&&Number(r.team)>0);
   past.forEach(r=>past.forEach(z=>{if(z.team===r.team&&z.player_id!==r.player_id){const k=r.player_id+'|'+z.player_id;pairs.set(k,(pairs.get(k)||0)+1);}}))
 }
 const avg=list.reduce((a,p)=>a+p.lv,0)/list.length;
 const roleOptions=mode==='랜덤'?null:new Map(list.map(p=>[p.id,ccRoleOptions(p)]));
 const roleWeight=mode==='포지션' ? 0.48:mode==='친목' ? 0.09:0.14;
 const scoreCache=new WeakMap();
 const score=team=>{
   if(scoreCache.has(team))return scoreCache.get(team);
   let cost=100*Math.pow(team.length-list.length/count,2);
   if(mode==='랜덤')return cost;
   const n=f=>team.filter(f).length;
   const dev=team.reduce((a,p)=>a+p.lv-avg,0);
   cost+=dev*dev*(mode==='밸런스'?6:1.6);
   cost+=9*(n(p=>p.gender==='여성')**2+n(p=>p.gender==='남성')**2);
   const styleWeight=mode==='포지션'?3:1.2;
   for(const k of ['공격형','수비형'])cost+=styleWeight*n(p=>p.ccProfile?.style===k)**2;
   if(team.length&&team.some(p=>roleOptions.get(p.id)?.length)){
     const fit=ccRoleFit(team,roleOptions,true);
     cost-=roleWeight*fit.score;
     // 기본 역할을 채우고 남은 인원도 한 포지션에 몰리지 않게 비교합니다.
     // 부 포지션으로 보완한 선수를 본인의 주 포지션 인원에 다시 더하지 않습니다.
     if(fit.assigned.length<team.length){
       const used=new Set(fit.assigned.map(x=>x.player.id));
       const extra=[0,0,0,0];
       for(const p of team){
         if(used.has(p.id))continue;
         const k=ccTeamRoles.indexOf(p.ccProfile?.position);
         if(k>=0&&(k!==3||p.ccProfile.keeper!=='불가'))extra[k]++;
       }
       cost+=(mode==='포지션'?3:1.2)*extra.reduce((sum,v)=>sum+v*v,0);
     }
   }
   if(mode==='친목')team.forEach((p,i)=>team.slice(i+1).forEach(z=>{cost+=10*(pairs.get(p.id+'|'+z.id)||0)}));
   scoreCache.set(team,cost);
   return cost;
 };
 let best,low=Infinity;
 for(let i=0;i<(mode==='랜덤'?4:80);i++){
  const teams=Array.from({length:count},()=>[]);
  const shuffled=blocks.map(b=>({...b,r:Math.random()})).sort((a,b)=>Number(!!b.lock)-Number(!!a.lock)||b.group.length-a.group.length||a.r-b.r);
  for(const {group,lock} of shuffled){
   let next=lock-1;
   if(!lock){
    const costs=teams.map(t=>score([...t,...group])-score(t)+Math.random()*(i%9+1));
    next=costs.indexOf(Math.min(...costs));
   }
   teams[next]=teams[next].concat(group);
  }
  if(teams.some(t=>!t.length))continue;
  const c=teams.reduce((a,t)=>a+score(t),0);
  if(c<low){best=teams;low=c;}
 }
 if(!best) throw Error('빈 팀이 생겨요. 고정 인원이나 팀 수를 조정하세요.');
 // 같은 인원 수의 묶음을 맞바꾸어 개선합니다. 고정 선수와 초대자 묶음은 분리하지 않습니다.
 if(mode!=='랜덤'){
   const movable=blocks.filter(b=>!b.lock);
   const ids=new Map(movable.map(b=>[b,new Set(b.group.map(p=>p.id))]));
   for(let pass=0;pass<6;pass++){
     const teamId=new Map();
     best.forEach((team,i)=>team.forEach(p=>teamId.set(p.id,i)));
     let chosen=null,gain=1e-7;
     for(let a=0;a<movable.length;a++)for(let b=a+1;b<movable.length;b++){
       const left=movable[a],right=movable[b];
       if(left.group.length!==right.group.length)continue;
       const i=teamId.get(left.group[0].id),j=teamId.get(right.group[0].id);
       if(i===j)continue;
       const t1=best[i].filter(p=>!ids.get(left).has(p.id)).concat(right.group);
       const t2=best[j].filter(p=>!ids.get(right).has(p.id)).concat(left.group);
       const change=score(best[i])+score(best[j])-score(t1)-score(t2);
       if(change>gain){gain=change;chosen={i,j,t1,t2};}
     }
     if(!chosen)break;
     best[chosen.i]=chosen.t1;best[chosen.j]=chosen.t2;
   }
 }
 return best;
}
function CCLineup({ctx,count,mode,setMode,pins,setPins}){
 const rows=ctx.pool.filter(r=>r.date===ctx.selectedDate);
 return <section className="cc-box space-y-3">
 <div className="cc-row justify-between"><b>자동 배정 기준</b><button onClick={()=>ctx.navigate('hub')} className="cc-btn2">출석 관리</button></div>
 <div className="cc-row">{['밸런스','친목','포지션','랜덤'].map(m=><button type="button" key={m} aria-pressed={mode===m} className={mode===m?'cc-btn':'cc-btn2'} onClick={()=>setMode(m)}>{m}</button>)}</div>
 <p className="cc-note">{({밸런스:'평균 레벨과 남녀 구성을 고르게 맞추고 주·부 포지션도 참고해요.',친목:'최근 6경기에서 자주 함께 뛴 사람을 분산하고 주·부 포지션도 참고해요.',포지션:'주 포지션을 우선하고 팀에 부족한 역할은 부 포지션으로 보완해요. 한 명은 한 역할로만 계산해요.',랜덤:'고정 선수와 초대자 묶음을 유지하고 인원 수만 고려해 섞어요.'})[mode]} 위의 팀 자동 배정을 눌러 결과를 확인하세요.</p>
 <details><summary className="font-bold">고정 선수 설정 · {Object.values(pins).filter(Boolean).length}명</summary>
 <div className="cc-grid my-3">{rows.map(r=>{const p=ctx.players.find(p=>p.id===r.player_id);return p?<label key={p.id}>{p.name} · {p.ccProfile?.position||'미지정'}{ccSecondaryPosition(p.ccProfile)?' · 부 '+ccSecondaryPosition(p.ccProfile):''}<select className="cc-input" value={pins[p.id]||''} onChange={e=>setPins({...pins,[p.id]:e.target.value})}><option value="">자동 배정</option>{Array.from({length:Math.min(24,Math.max(0,Number(count)||0))},(_,i)=><option key={i} value={i+1}>팀 {i+1}</option>)}</select></label>:null})}</div>
 <button className="cc-btn2" onClick={()=>setPins({})}>고정 해제</button></details></section>
}


// 역할은 프로필을 바탕으로 한 제안입니다. 적용할 때는 기존과 같이 팀 번호만 저장합니다.
function CCLineupPreview({ctx,proposal,onApply,onCancel}){
  const box=React.useRef(null);
  const [saving,setSaving]=useState(false);
  const savingRef=React.useRef(false);
  const {teams,date,mode,snapshot}=proposal;
  const changed=date!==ctx.selectedDate||snapshot!==ccLineupSnapshot(ctx);
  const dark=ctx.darkMode;
  useEffect(()=>{
    const node=box.current,old=document.body.style.overflow;
    if(node.showModal)node.showModal();else node.setAttribute('open','');
    document.body.style.overflow='hidden';
    return ()=>{node.close?.();document.body.style.overflow=old;};
  },[]);
  async function apply(){
    if(changed||savingRef.current||!ctx.canRecord)return;
    savingRef.current=true;setSaving(true);
    try{await onApply(proposal);}finally{savingRef.current=false;setSaving(false);}
  }
  return <dialog className="cc-plan" data-cc-team-preview="" ref={box} aria-labelledby="cc-plan-title"
    onCancel={e=>{e.preventDefault();if(!savingRef.current)onCancel();}}>
    <style>{`
      .cc-plan{--ink:${dark?'#f3f8ff':'#132749'};--sub:${dark?'#becce0':'#536781'};--line:${dark?'#304564':'#dae5f0'};--card:${dark?'#1b2f4f':'#f4f8ff'};--badge:${dark?'#204742':'#d9f6ec'};--good:${dark?'#93edd0':'#096045'};color:var(--ink);background:${dark?'#0e1c31':'#fff'};font-size:14px;line-height:1.55;letter-spacing:-.02em;word-break:keep-all;overflow-wrap:anywhere;padding:0;border:0;border-radius:23px;width:min(92vw,510px);margin:auto;max-height:92vh;max-height:92dvh;overflow:hidden;box-shadow:0 20px 90px #05183044}
      .cc-plan::backdrop{background:#071225a8;backdrop-filter:blur(4px)}
      .cc-plan>article{max-height:92vh;max-height:92dvh;display:flex;flex-direction:column}
      .cc-plan .plan-pad{padding:16px clamp(14px,4vw,22px)}
      .cc-plan .plan-title{font-size:20px;font-weight:800;line-height:1.4}
      .cc-plan .plan-note{color:var(--sub);font-size:13px;margin-top:5px}
      .cc-plan .plan-list{padding-top:0;padding-bottom:4px;overflow:auto;overscroll-behavior:contain}
      .cc-plan .plan-team{border:1px solid var(--line);border-radius:16px;overflow:hidden}
      .cc-plan .plan-team+.plan-team{margin-top:12px}
      .cc-plan .plan-head{background:var(--card);padding:10px 13px;display:flex;gap:3px 8px;align-items:baseline;flex-wrap:wrap;justify-content:space-between}
      .cc-plan .plan-head b{font-size:16px}
      .cc-plan .plan-row{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:6px;padding:8px 13px;border-top:1px solid var(--line);font-weight:650}
      .cc-plan .plan-role{color:var(--sub);font-size:13px;font-weight:600}
      .cc-plan .plan-aux{display:inline-block;border-radius:7px;background:var(--badge);color:var(--good);font-size:12px;padding:3px 7px;font-weight:750}
      .cc-plan .plan-footer{display:grid;grid-template-columns:1fr 2fr;gap:9px;flex-shrink:0}
      .cc-plan .plan-footer button{min-height:44px}
      .cc-plan .plan-alert{color:${dark?'#ffd6a2':'#8c3809'};margin:4px 18px;font-size:13px}
    `}</style>
    <article>
      <div className="plan-pad">
        <h2 id="cc-plan-title" className="plan-title">팀 배정 미리보기</h2>
        <p className="plan-note">{date} · {mode} · {teams.length}팀</p>
        {mode!=='랜덤'&&<p className="plan-note">초록색은 부 포지션으로 보완할 수 있는 역할이에요. 적용하면 팀 번호만 저장돼요.</p>}
      </div>
      <div className="plan-pad plan-list">
        {teams.map((team,i)=>{
          const assigned=mode==='랜덤'?[]:ccRoleFit(team,null,true).assigned;
          const byId=new Map(assigned.map(x=>[x.player.id,x]));
          const avg=(team.reduce((a,p)=>a+p.lv,0)/team.length).toFixed(2);
          const women=team.filter(p=>p.gender==='여성').length;
          const keeper=team.filter(p=>ccRoleOptions(p).some(o=>o.role==='골레이로')).length;
          return <section key={i} className="plan-team" data-cc-proposed-team={i+1}>
            <div className="plan-head">
              <b>{i+1}팀 · {team.length}명</b>
              <span className="plan-role">평균 {avg} · 여성 {women} · 키퍼 가능 {keeper}</span>
            </div>
            {team.map(p=>{
              const pick=byId.get(p.id),f=p.ccProfile||{};
              const label=pick?.source==='부'?'부 포지션 · '+pick.role:pick?.source==='키퍼'?'골키퍼 가능':pick?.source==='올라운더'?'올라운더 · '+pick.role:
                pick?'주 포지션 · '+pick.role:f.position?'주 포지션 · '+f.position:'미설정';
              return <div key={p.id} className="plan-row" data-player={p.id}>
                <span>{p.name}</span>
                {mode!=='랜덤'&&<span className={pick?.source==='부'?'plan-aux':'plan-role'} data-role-source={pick?.source||''}>
                  {!pick&&f.position==='골레이로'&&f.keeper==='불가'?'키퍼 불가':label}
                </span>}
              </div>;
            })}
          </section>;
        })}
      </div>
      {changed&&!saving&&<p role="alert" className="plan-alert">명단이나 포지션이 바뀌었어요. 취소 후 다시 배정해 주세요.</p>}
      <div className="plan-pad plan-footer">
        <button type="button" className="cc-btn2" onClick={onCancel} disabled={saving}>취소</button>
        <button type="button" className="cc-btn" disabled={saving||changed} onClick={apply}>{saving?'저장 중…':'팀 배정 적용'}</button>
      </div>
    </article>
  </dialog>;
}

// 이메일 가입과 무관한 회원용 일회성 연결 화면입니다.
// 회원이 이름을 선택하면 관리자가 홈페이지에서 요청한 브라우저를 승인합니다.
function ccDeviceHint(){
 if(typeof navigator==='undefined')return '내 브라우저';
 const ua=navigator.userAgent||'';
 const os=/iPhone/i.test(ua)?'아이폰':/iPad/i.test(ua)?'아이패드':/Android/i.test(ua)?'안드로이드':/Macintosh/.test(ua)?'Mac':/Windows/.test(ua)?'PC':'';
 const app=/KAKAOTALK/i.test(ua)?'카카오톡':/SamsungBrowser/i.test(ua)?'삼성 인터넷':/Edg/i.test(ua)?'Edge':/Firefox|FxiOS/i.test(ua)?'Firefox':/Chrome|CriOS/i.test(ua)?'크롬':/Safari/i.test(ua)?'Safari':'브라우저';
 return (os+' '+app).trim();
}
// 신청 경과일은 실제로 지난 24시간 단위입니다. 이전 SQL의 기한은 전환 기간에만 사용합니다.
function ccRequestAge(link,now=Date.now()){
 const start=Date.parse(link?.requested_at);
 if(!Number.isFinite(start))return {days:0,text:'요청 일시 확인 필요'};
 const elapsed=Math.max(now-start,0);
 const days=Math.floor(elapsed/86400000);
 const hours=Math.floor(elapsed/3600000);
 const minutes=Math.floor(elapsed/60000);
 return {days,text:days?days+'일 전':hours?hours+'시간 전':minutes?minutes+'분 전':'방금 전'};
}
function ccPendingOpen(link,now=Date.now()){
 return link?.status==='pending' && (link.expires_at==null || Date.parse(link.expires_at)>now);
}
function CCPendingStatus({ctx}){
 const r=ctx.request;
 if(r?.status!=='pending')return null;
 const p=ctx.players.find(v=>ccSame(v.id,r.pid));
 const time=iso=>new Date(iso).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 return <section className="cc-box space-y-3" aria-live="polite">
   <div className="cc-row justify-between"><h3 className="cc-title">운영진 승인 대기 중</h3>
     <span className="text-xs font-bold px-3 py-1 rounded-full" style={{background:'#e1f3ee',color:'#0c614c'}}>{r.expires_at==null?'만료 없음':'기한 확인'}</span>
   </div>
   <div className="rounded-2xl bg-blue-500/10 px-4 py-3">
     <p className="font-bold break-words">{p?.name||'회원'} · {r.label}</p>
     <p className="cc-note mt-1">{ccApprovalDate(r.requested_at)} 요청{r.expires_at!=null?' · '+time(r.expires_at)+' 만료':''} (한국 시간)</p>
   </div>
   <p className="text-sm font-semibold">{r.reopened_at?'이전에 만료된 요청을 복구했어요. 다시 신청하지 않아도 돼요.':'창을 닫아도 신청은 유지돼요.'}</p>
   <p className="cc-note">승인 후 이 브라우저에서 자동으로 연결돼요. 사이트 데이터를 지우면 다시 신청해야 해요. 일반 투표는 지금도 가능해요.</p>
   <div className="cc-row"><button type="button" className="cc-btn2" onClick={()=>ctx.refresh(true)}>승인 확인</button>
    <button type="button" className="cc-btn2" onClick={ctx.disconnect}>요청 취소</button></div>
 </section>;
}
function CCEasyModal({ctx,initial,onClose}){
 const ref=React.useRef(null);
 const waiting=ctx.request?.status==='pending';
 const list=ctx.players.filter(p=>p.group!=='게스트').sort((a,b)=>a.name.localeCompare(b.name,'ko'));
 const [selected,setSelected]=useState(()=>waiting?String(ctx.request.pid):list.some(p=>ccSame(p.id,initial))?String(initial):'');
 const [label,setLabel]=useState(()=>waiting?ctx.request.label:ccDeviceHint());
 const [backup,setBackup]=useState(false);
 const [code,setCode]=useState(''), [error,setError]=useState(''), [busy,setBusy]=useState(false);
 const clean=code.trim().replace(/[-\s]/g,'').toUpperCase();
 useEffect(()=>{
   const el=ref.current;
   if(!el)return;
   if(el.showModal)el.showModal();else el.setAttribute('open','');
   return ()=>el.close?.();
 },[]);
 const submit=async e=>{
   e.preventDefault();
   if(busy)return;
   if(!selected||!list.some(p=>ccSame(p.id,selected)))return setError('본인 이름을 선택해 주세요.');
   
   if(backup&&!/^[0-9A-F]{12}$/.test(clean))return setError('운영진이 따로 발급한 12자리 코드만 입력할 수 있어요.');
   setBusy(true);setError('');
   const msg=await ctx.connect(selected,label.trim()||ccDeviceHint(),backup?clean:null);
   setBusy(false);
   if(msg)setError(msg);
   else {setCode('');onClose();}
 };
 return <dialog id="cc-easy-modal" aria-labelledby="cc-easy-title" ref={ref}
    onCancel={e=>{e.preventDefault();if(!busy)onClose();}}
    className="p-0 rounded-3xl m-auto shadow-2xl bg-transparent backdrop:bg-slate-950/60"
    style={{width:'min(92vw,440px)',maxHeight:'90dvh',overflowY:'auto',colorScheme:ctx.darkMode?'dark':'light'}}>
    <form onSubmit={submit} className="cc-box space-y-4" autoComplete="off">
      <div className="cc-row justify-between">
       <div><p className="text-xs font-bold tracking-widest text-blue-500 mb-1">총총 FC</p>
       <h2 className="cc-title" id="cc-easy-title">선수 간편 인증</h2></div>
       <button type="button" className="cc-btn2" disabled={busy} onClick={onClose}>닫기</button>
      </div>
      <div className="grid grid-cols-2 gap-2">
       {['승인 요청','코드 입력'].map((t,i)=><button type="button" key={t} aria-pressed={backup===!!i} className={backup===!!i?'cc-btn':'cc-btn2'} disabled={busy} onClick={()=>{setBackup(!!i);setError('')}}>{t}</button>)}
      </div>
      {waiting&&!backup?<CCPendingStatus ctx={ctx}/>:<>
       <p className="cc-note">{backup?'운영진에게 별도로 받은 12자리 예비 코드가 있을 때만 사용하세요.':'간편 인증은 이 브라우저에 내 이름을 연결하는 선택 기능이에요. 내 선수 상세에서 주·부 포지션과 주발을 설정하고 시상 투표와 개인 알림을 이용할 수 있어요. 일반 경기 투표에는 필요 없어요.'}</p>
       <label className="block" htmlFor="cc-easy-name">내 이름
        <select id="cc-easy-name" disabled={busy||waiting} className="cc-input block mt-1" value={selected} onChange={e=>{setSelected(e.target.value);setError('')}}>
          <option value="">선수 선택</option>
          {list.map(p=><option key={p.id} value={String(p.id)}>{p.name} · {p.gender} · {p.group||'일반'} · {String(p.id).slice(-6)}</option>)}
        </select>
       </label>
       <label className="block" htmlFor="cc-device-label">브라우저 별칭
        <input className="cc-input block mt-1" id="cc-device-label" maxLength={40} value={label} placeholder="비워 두면 자동으로 입력돼요" disabled={busy||waiting} onChange={e=>{setLabel(e.target.value);setError('')}}/>
       </label>
       {backup?<><label className="block" htmlFor="cc-easy-code">일회용 예비 코드
        <input id="cc-easy-code" className="cc-input block mt-1 font-mono uppercase tracking-wider" placeholder="AB12-CD34-EF56"
          maxLength={32} autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} disabled={busy}
          value={code} onChange={e=>{setCode(e.target.value); setError('')}}/>
       </label><p className="cc-note">발급 후 7일 이내 한 번 사용 가능해요. 하이픈 없이도 입력할 수 있어요.</p></>:
       <div className="bg-blue-500/10 rounded-xl p-3 text-sm leading-relaxed">
         <b>인증 요청하기</b>를 누르면 운영진이 홈페이지에서 확인해요. {ctx.approval_unlimited?'요청은 기한 없이 대기하며 직접 취소할 수도 있어요. ':''}카톡으로 번호를 보낼 필요가 없어요. 승인 후 이 브라우저에서 자동으로 연결돼요.
       </div>}
       {error && <p role="alert" className="text-sm font-bold text-rose-500">{error}</p>}
       <button type="submit" className="cc-btn w-full" disabled={busy}>{busy?'확인 중…':backup?'인증 완료':'인증 요청하기'}</button>
      </>}
      <p className="cc-note">선수당 브라우저 2개까지 연결돼요. 세 번째는 승인 시 기존 연결 한 개를 선택해 교체합니다. 공용 기기와 시크릿 창은 피하세요.</p>
    </form>
 </dialog>;
}
function ccScrollAdmin(id='cc-approval-admin'){
 window.setTimeout(()=>document.getElementById(typeof id==='string'?id:'cc-approval-admin')?.scrollIntoView({behavior:'smooth',block:'start'}),100);
}
function CCEasyStatus({ctx}){
 if(ctx.user)return null;
 if(ctx.request?.status==='pending')return <CCPendingStatus ctx={ctx}/>;
 if(ctx.easy&&ctx.me)return <div className="cc-row justify-between bg-emerald-500/10 rounded-2xl p-3 text-sm">
   <div className="flex-1"><b>{ctx.me.name} 님 · 인증 완료</b><p className="cc-note">{ctx.request?.label||'이 브라우저'}에서 자동으로 연결돼요.</p></div>
   <button type="button" className="cc-btn2" onClick={ctx.disconnect}>연결 해제</button>
 </div>;
 if(ctx.easyNote)return <div role="status" className="cc-row p-3 rounded-xl text-sm bg-amber-500/10">
    <span className="flex-1">{ctx.easyNote}</span><button type="button" className="cc-btn2" onClick={ctx.openEasy}>간편 인증</button>
 </div>;
 return null;
}
function CCApprovalsNotice({ctx}){
 if(!ctx.isAdmin)return null;
 const now=Date.now();
 const requests=ctx.links.filter(x=>ccPendingOpen(x,now));
 const count=requests.length;
 if(!count)return null;
 const older=requests.filter(x=>ccRequestAge(x,now).days>=30).length;
 const restored=requests.filter(x=>x.reopened_at).length;
 return <div className="cc-row justify-between rounded-2xl p-3 bg-amber-500/10">
  <span className="text-sm font-bold" role="status">승인 대기 중인 인증 요청 {count}건
    {(older>0||restored>0)&&<span className="cc-note block">{[restored?'복구된 요청 '+restored+'건':'',older?'30일 이상 '+older+'건':''].filter(Boolean).join(' · ')}</span>}
  </span>
  <button type="button" className="cc-btn2" onClick={()=>{ctx.navigate('hub');ccScrollAdmin();}}>요청 확인하기</button>
 </div>
}

// 관리자만 요청 목록을 조회하고 브라우저를 승인할 수 있습니다.
function CCApprovalAdmin({ctx}) {
  if(!ctx?.isAdmin) return null;
  return <CCApprovalPanel key={ctx.user?.id || ctx.user?.email || 'admin'} ctx={ctx}/>;
}

const ccApprovalActions = {
  request:'연결 요청', restore:'만료 요청 복구', approve:'승인', reject:'거절', cancel:'요청 취소',
  revoke:'운영진 해제', disconnect:'본인 해제', expire:'기한 만료', replace:'기기 교체',
  redeem:'코드 인증', issue:'코드 발급', reissue:'코드 재발급', invalidate:'인증 무효화'
};
const ccApprovalDate = iso => iso && Number.isFinite(Date.parse(iso)) ?
  new Date(iso).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}) : '기록 없음';
const ccDeviceSummary = link => (link.label || '이름 없는 브라우저')+' · '+String(link.id).slice(-6);
const ccConnectionType = link => link.method==='code' ? '코드 인증' : '운영진 승인';

function CCApprovalRequest({link,person,locked,active,duplicates,now,busy,decide}) {
  const [removeId,setRemoveId] = useState('');
  const replace = active.length===2;
  const removal = replace ? active.find(x=>String(x.id)===removeId) : null;
  const valid = ccPendingOpen(link,now);
  const age=ccRequestAge(link,now);
  const old=age.days>=30;
  const restored=!!link.reopened_at;
  const badge = active.length===0 ? '첫 번째 연결' : active.length===1 ? '두 번째 연결' : '세 번째 요청 · 교체 필요';
  const canApprove = !locked && !busy && valid && active.length<=2 && (!replace || !!removal);
  const tone = !active.length ? 'bg-emerald-500/15' : active.length===1 ? 'bg-sky-500/15' : 'bg-amber-500/20';
  return <article data-cc-request={link.id} data-cc-pid={link.pid} data-cc-old={old?'true':undefined} data-cc-reopened={restored?'true':undefined} style={old?{borderColor:'#df8d31',boxShadow:'inset 3px 0 0 #df8d31'}:undefined} aria-label={person+' 연결 요청'} className="p-4 space-y-3 rounded-2xl border border-slate-400/30">
    <div className="cc-row justify-between">
      <strong className="text-base">{person}</strong>
      <span className={'px-2.5 py-1 rounded-full font-bold text-xs '+tone}>{badge}</span>
    </div>
    {duplicates>1 && <p className="bg-amber-500/15 p-2.5 rounded-xl font-bold text-sm">같은 선수의 대기 요청 {duplicates}건 · 중복 요청은 어떤 브라우저인지 확인한 뒤 승인하세요.</p>}
    <div className="rounded-xl px-3 py-2 bg-slate-400/10">
      <div className="cc-row justify-between">
        <strong className="break-words" style={{minWidth:0}}>{link.label}</strong>
        <span className="text-xs font-bold" style={old?{color:'#8a4004',background:'#ffebca',borderRadius:7,padding:'4px 8px'}:undefined}>{age.text}{old?' · 30일 이상 대기':''}</span>
      </div>
      <p className="cc-note">요청 {ccApprovalDate(link.requested_at)}</p>
      {link.expires_at!=null && <p className="cc-note">이전 설정 · {ccApprovalDate(link.expires_at)} 만료</p>}
      {restored && <div className="mt-2 text-xs rounded-xl p-3" style={{background:link.reopened_seen_at?'#dcf6eb':'#fff2d7',color:link.reopened_seen_at?'#075f4b':'#783a06',lineHeight:1.7}}>
        <strong className='block'>복구된 요청</strong><b>{link.reopened_seen_at?'원래 브라우저 접속 확인':'원래 브라우저 접속 미확인'}</b>
        <p>{link.reopened_seen_at?'첫 접속 '+ccApprovalDate(link.reopened_seen_at):'회원이 같은 브라우저로 접속하면 표시가 바뀌어요. 대기 표시가 사라져 재신청했다면 새 요청만 승인하세요.'}</p>
      </div>}
      {old&&<p className="cc-note mt-1">지금도 본인이 사용하는 브라우저인지 확인한 뒤 승인하세요.</p>}
    </div>
    {locked ? <p className="cc-note">{locked}</p> : <>
      {!valid && <p className="cc-note">요청 기한을 확인하고 목록을 새로고침하세요.</p>}
      {active.length===1 && <div className="cc-note">기존 연결 유지 · {ccDeviceSummary(active[0])} · {ccApprovalDate(active[0].approved_at)} 연결</div>}
      {replace && <div className="p-3 space-y-2 rounded-xl bg-amber-500/10">
        <p className="font-bold">연결된 두 기기 중 어떤 기기를 해제할까요?</p>
        {active.map((device,i)=><div key={device.id}>
          <p className="font-semibold">{i+1}. {ccDeviceSummary(device)}</p>
          <p className="cc-note">연결 {ccApprovalDate(device.approved_at)} · 최근 사용 {ccApprovalDate(device.last_seen)}</p>
        </div>)}
        <label className="block">교체할 기존 기기
          <select data-cc-replace className="cc-input mt-1" value={removeId} disabled={!!busy} onChange={e=>setRemoveId(e.target.value)}>
            <option value="">직접 선택하세요</option>
            {active.map((device,i)=><option key={device.id} value={device.id}>{i+1}. {ccDeviceSummary(device)}</option>)}
          </select>
        </label>
        <p className="cc-note">승인하면 선택한 기기 한 대만 즉시 해제되고 다른 기기는 그대로 유지돼요.</p>
      </div>}
      {active.length>2 && <p className="cc-note">기기 수를 확인하고 연결 관리에서 먼저 정리하세요.</p>}
      <div className="cc-row">
        <button data-cc-approve type="button" className="cc-btn flex-1" disabled={!canApprove}
          onClick={()=>{if(canApprove)decide('approve',link,removal);}}>승인</button>
        <button data-cc-reject type="button" className="cc-btn2" disabled={!!busy} onClick={()=>decide('reject',link)}>거절</button>
      </div>
    </>}
  </article>;
}

function CCApprovalPanel({ctx}) {
  const [tab,setTab]=useState('pending');
  const [filter,setFilter]=useState('all');
  const [search,setSearch]=useState('');
  const [busy,setBusy]=useState('');
  const [message,setMessage]=useState('');
  const [now,setNow]=useState(Date.now);
  const inFlight=React.useRef(false);
  useEffect(()=>{
    const id=window.setInterval(()=>setNow(Date.now()),5000);
    const update=()=>setNow(Date.now());
    window.addEventListener('focus',update);
    return ()=>{window.clearInterval(id);window.removeEventListener('focus',update);};
  },[]);
  const players = new Map((ctx.players||[]).map(p=>[String(p.id),p]));
  const emails = new Set((ctx.accounts||[]).filter(a=>a.player!=null).map(a=>String(a.player)));
  const lockText = pid=>{
    const p=players.get(String(pid));
    if(emails.has(String(pid)))return '이메일 연결 회원입니다. 기존 이메일 로그인을 유지하며 이 화면에서 인증을 변경할 수 없어요.';
    if(!p || p.group==='게스트')return '간편 인증 대상 회원이 아닙니다. 선수 정보를 확인하세요.';
    return '';
  };
  const person = pid=>{
    const p=players.get(String(pid));
    return [p?.name || '이전 회원',p?.gender,p ? (p.group || '일반') : '',String(pid??'').slice(-6)].filter(Boolean).join(' · ');
  };
  const links=ctx.links||[];
  const pending=links.filter(x=>ccPendingOpen(x,now))
    .sort((a,b)=>Date.parse(a.requested_at)-Date.parse(b.requested_at));
  const active=links.filter(x=>x.status==='active').sort((a,b)=>Date.parse(a.approved_at)-Date.parse(b.approved_at));
  const history=[...(ctx.history||[])].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
  const byPlayer=new Map();
  const waiting=new Map();
  active.forEach(link=>{
    const pid=String(link.pid);
    if(!byPlayer.has(pid))byPlayer.set(pid,[]);
    byPlayer.get(pid).push(link);
  });
  pending.forEach(link=>{
    const pid=String(link.pid);
    waiting.set(pid,(waiting.get(pid)||0)+1);
  });
  const term=search.trim().toLowerCase();
  const contains=(pid,...fields)=>[person(pid),pid,...fields].some(v=>String(v??'').toLowerCase().includes(term));
  const queue=pending.filter(link=>{
    const pid=String(link.pid);
    const count=byPlayer.get(pid)?.length||0;
    if(!contains(pid,link.label,link.id))return false;
    return filter==='all'||(filter==='first'&&count===0)||(filter==='second'&&count===1)||
      (filter==='replace'&&count>=2)||(filter==='multi'&&waiting.get(pid)>1)||
      (filter==='old'&&ccRequestAge(link,now).days>=30)||(filter==='reopened'&&!!link.reopened_at);
  });
  const memberRows=[...byPlayer].filter(([pid,devices])=>
    contains(pid,...devices.flatMap(x=>[x.label,x.id])) &&
    (filter==='all'||(filter==='one'&&devices.length===1)||(filter==='two'&&devices.length>=2)||
      devices.some(x=>x.method===filter))
  ).sort(([a],[b])=>person(a).localeCompare(person(b),'ko'));
  const events=history.filter(item=>(filter==='all'||item.action===filter) &&
    contains(item.pid,item.label,item.actor,ccApprovalActions[item.action],ccApprovalDate(item.at)));
  const displays=tab==='pending'?queue.length:tab==='active'?memberRows.length:events.length;
  const filters = tab==='pending'?{first:'첫 번째 연결',second:'두 번째 연결',replace:'기기 교체 필요',multi:'여러 건 요청',reopened:'복구된 요청',old:'30일 이상 대기'}:
    tab==='active'?{one:'기기 1대',two:'기기 2대 이상',request:'승인으로 연결',code:'코드로 연결'}:ccApprovalActions;
  const switchTo=next=>{if(tab===next)return;setFilter('all');setSearch('');setTab(next);setMessage('');};
  async function decide(action,link,remove=null) {
    if(!ctx.isAdmin || lockText(link.pid) || inFlight.current)return;
    const current=links.find(l=>String(l.id)===String(link.id) && String(l.pid)===String(link.pid));
    if(!current || current.status!==(action==='revoke'?'active':'pending'))return;
    if(action!=='revoke' && !ccPendingOpen(current)) {
      setNow(Date.now());setMessage('이전 설정에서 기한이 지난 요청이에요. 목록을 새로고침하세요.');return;
    }
    const devices=byPlayer.get(String(link.pid))||[];
    if(action==='approve' && (devices.length>2 || (devices.length===2 && !devices.some(x=>remove && x.id===remove.id)) ||
       (devices.length<2 && remove)))return;
    const caution=[
      current.reopened_at?(current.reopened_seen_at?'이전에 만료됐다가 복구된 요청이에요.':'복구 후 원래 브라우저의 접속이 아직 확인되지 않았어요. 연결 정보가 지워졌다면 새 요청을 승인해야 해요.'):'',
      ccRequestAge(current).days>=30?'신청한 지 30일 이상 지났어요.':''
    ].filter(Boolean).join('\n');
    const prompt=action==='approve'?
      [caution,remove?'기존 기기 '+ccDeviceSummary(remove)+' 연결을 즉시 해제하고 이 요청을 승인할까요?':caution?'본인이 현재 사용하는 브라우저임을 확인했나요? 이 요청을 승인할까요?':''].filter(Boolean).join('\n\n'):
      action==='reject'?'이 요청을 거절할까요? 이미 연결된 기기는 유지돼요.':
      '선택한 기기만 즉시 해제할까요? 다시 이용하려면 새 인증이 필요해요.';
    if(prompt && !window.confirm(person(link.pid)+'\n'+ccDeviceSummary(link)+'\n\n'+prompt))return;
    inFlight.current=true;setBusy(action);setMessage('처리 중입니다.');
    try {
      const ok=await ctx.decide(action,link.id,remove?.id??null);
      setMessage(ok ? person(link.pid)+' · '+(action==='approve'?(remove?'기기를 교체했어요.':'기기 연결을 승인했어요.'):action==='reject'?'요청을 거절했어요.':'선택한 연결을 해제했어요.') :
        '변경하지 못했어요. 최신 요청과 기기 목록을 다시 확인하세요.');
    } catch {setMessage('처리 결과를 확인하지 못했어요. 새로고침 후 확인해 주세요.');}
    finally {inFlight.current=false;setBusy('');setNow(Date.now());}
  }
  return <section id="cc-approval-admin" className="cc-box space-y-4 scroll-mt-24" aria-labelledby="cc-approval-heading" aria-busy={!!busy}>
    <div className="cc-row justify-between">
      <div><h2 className="cc-title" id="cc-approval-heading">인증 요청 관리</h2>
        <p className="cc-note">{ctx.approval_unlimited?'승인 기한 없음 · ':''}브라우저 2개까지 · 한국 시간 기준</p></div>
      {ctx.refresh && <button type="button" className="cc-btn2" disabled={!!busy} onClick={()=>{setNow(Date.now());ctx.refresh();}}>목록 새로고침</button>}
    </div>
    {!ctx.approval_unlimited&&<p role="alert" className="text-sm rounded-xl p-3" style={{background:'#fff2d7',color:'#783a06'}}>이전 승인 설정이 적용 중이에요. Supabase에서 무기한 승인 SQL을 실행한 뒤 목록을 새로고침하세요.</p>}
    <div role="group" aria-label="인증 관리 보기" className="cc-row">
      {[['pending','승인 대기',pending.length],['active','연결 관리',active.length],['history','인증 이력',history.length]].map(([key,name,n])=>
        <button key={key} type="button" data-cc-tab={key} className={tab===key?'cc-btn':'cc-btn2'} aria-pressed={tab===key} disabled={!!busy} onClick={()=>switchTo(key)}>{name} <span className="tabular-nums">{n}</span></button>)}
    </div>
    <p className="cc-note">{tab==='pending'?'먼저 신청한 순서로 표시해요. 이름과 브라우저 별칭은 신청자가 입력하므로 중복되거나 낯선 요청은 본인에게 확인하세요.':
      tab==='active'?'총 '+byPlayer.size+'명 · 연결된 브라우저 '+active.length+'개. 같은 휴대폰에서도 브라우저가 다르면 별도 기기로 계산해요.':
      '최근 처리부터 보여 드려요. 예비 코드 원문은 이력에 표시하지 않아요.'}</p>
    <div className="cc-grid">
      <label>검색<input data-cc-search type="search" className="cc-input" placeholder={tab==='history'?'회원, 기기, 처리자, 날짜':'이름, 선수 번호, 기기 이름'} value={search} onChange={e=>setSearch(e.target.value)}/></label>
      <label>{tab==='pending'?'요청 구분':tab==='active'?'연결 구분':'처리 구분'}<select data-cc-filter className="cc-input" value={filter} onChange={e=>setFilter(e.target.value)}>
        <option value="all">전체</option>
        {Object.entries(filters).map(([k,label])=><option key={k} value={k}>{label}</option>)}
      </select></label>
    </div>
    <div role="status" aria-live="polite" className="text-sm font-bold">{message}</div>
    {displays===0 ? <p className="rounded-xl bg-slate-400/10 text-center p-5 text-sm">{term||filter!=='all'?'조건에 맞는 내역이 없어요.':
      tab==='pending'?'승인을 기다리는 요청이 없어요.':tab==='active'?'연결된 기기가 없어요.':'아직 인증 이력이 없어요.'}</p> :
      <div className="space-y-3" style={{maxHeight:'72vh',overflowY:'auto'}}>
        {tab==='pending' && queue.map(link=>{
          const pid=String(link.pid);
          const devices=byPlayer.get(pid)||[];
          return <CCApprovalRequest key={[link.id,link.requested_at,...devices.map(x=>x.id)].join('/')} link={link} person={person(pid)}
            active={devices} duplicates={waiting.get(pid)} locked={lockText(pid)} busy={busy} now={now} decide={decide}/>;
        })}
        {tab==='active' && memberRows.map(([pid,devices])=><article key={pid} data-cc-pid={pid} className="p-4 rounded-2xl border border-slate-400/30 space-y-2">
          <div className="cc-row justify-between"><strong>{person(pid)}</strong>
            <span className="text-xs font-bold rounded-full px-2.5 py-1 bg-blue-500/10">{devices.length} / 2대</span></div>
          {lockText(pid) && <p className="cc-note">{lockText(pid)}</p>}
          {devices.map((link,i)=><div key={link.id} data-cc-device={link.id} className="cc-row justify-between pt-3 border-t border-slate-400/25">
            <div className="flex-1">
              <p className="font-semibold">{i+1}. {ccDeviceSummary(link)}</p>
              <p className="cc-note">{ccConnectionType(link)} · {ccApprovalDate(link.approved_at)}</p>
              <p className="cc-note">최근 사용 {ccApprovalDate(link.last_seen)}</p>
            </div>
            {!lockText(pid) && <button type="button" data-cc-revoke className="cc-btn2" disabled={!!busy} onClick={()=>decide('revoke',link)}>해제</button>}
          </div>)}
        </article>)}
        {tab==='history' && events.map(item=><article key={item.id} data-cc-history={item.id} className="py-3 border-t border-slate-400/25">
          <div className="cc-row justify-between"><span className="font-bold">{person(item.pid)}</span>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-400/15">{ccApprovalActions[item.action]||'기타'}</span></div>
          {item.label && <p className="text-sm">{item.label}</p>}
          <p className="cc-note">{ccApprovalDate(item.at)} · 처리자 {item.actor || '시스템'}</p>
        </article>)}
      </div>}
    <p className="cc-note">잘못 승인한 경우 연결 관리에서 해당 브라우저만 해제할 수 있어요.</p>
  </section>;
}

function CCEasyAdmin({ctx}) {
  if (!ctx?.isAdmin) return null;
  return <CCEasyAdminPanel key={ctx.user?.id || ctx.user?.email || 'admin'} ctx={ctx}/>;
}

function CCEasyAdminPanel({ctx}) {
  const [fresh,setFresh] = useState(()=>new Map());
  const [search,setSearch] = useState('');
  const [filter,setFilter] = useState('all');
  const [reveal,setReveal] = useState('');
  const [busy,setBusy] = useState('');
  const [feedback,setFeedback] = useState('');
  const [now,setNow] = useState(Date.now);
  const inFlight = React.useRef(false);
  const labels = {all:'전체 회원',ready:'일괄 발급 대상',new:'미발급',pending:'코드 유효',active:'연결 있음',used:'사용 완료',expired:'기간 만료',revoked:'해제됨',email:'이메일 연결',fresh:'방금 발급'};
  const linked = new Set((ctx.accounts || []).filter(a=>a.player!=null).map(a=>String(a.player)));
  const passes = new Map((ctx.passes || []).map(p=>[String(p.pid),p]));
  const clock = iso => iso && Number.isFinite(Date.parse(iso)) ? new Date(iso).toLocaleString('ko-KR',{
    timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false
  }) : '—';
  const members = ctx.players.filter(p=>p.group!=='게스트').map(player=>{
    const id=String(player.id);
    const saved=passes.get(id);
    const entry=fresh.get(id);
    const newer=entry && (!saved || Number(entry.rev)>Number(saved.rev));
    const rev=Number((newer ? entry : saved)?.rev || 0);
    const deadline=(newer ? entry : saved)?.expires_at;
    let status=newer ? 'pending' : (saved?.status || 'new');
    if(status==='pending' && Date.parse(deadline)<=now) status='expired';
    const live=ctx.links.filter(l=>String(l.pid)===id && l.status==='active').length;
    const waiting=ctx.links.some(l=>String(l.pid)===id && l.status==='pending');
    if(live && status!=='pending')status='active';
    if(linked.has(id)) status='email';
    const code=status==='pending' && entry && Number(entry.rev)===rev ? entry.code : '';
    const direct=live<2&&status!=='pending'&&status!=='email';
    const ready=direct && !live && !waiting;
    return {player,id,status,ready,direct,live,waiting,code,rev,deadline,used:saved?.used_at};
  }).sort((a,b)=>a.player.name.localeCompare(b.player.name,'ko'));
  const available=members.filter(x=>x.ready);
  const issued=members.filter(x=>x.code);
  const matches=(x,type)=>type==='all'||type===x.status||(type==='ready'&&x.ready)||(type==='fresh'&&!!x.code);
  const visible=members.filter(x=>matches(x,filter) &&
    [x.player.name,x.id,x.player.gender,x.player.group || '일반'].some(v=>String(v||'').toLowerCase().includes(search.trim().toLowerCase())));
  const warning=issued.length>0 || !!busy;
  useEffect(()=>{
    const timer=window.setInterval(()=>setNow(Date.now()),15000);
    const clear=()=>{setFresh(new Map());setReveal('');setFeedback('');};
    const hide=()=>{if(document.hidden)setReveal('');};
    document.addEventListener('visibilitychange',hide);
    window.addEventListener('pagehide',clear);
    return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',clear);};
  },[]);
  useEffect(()=>{
    if(!warning) return;
    const warn=e=>{e.preventDefault();e.returnValue='';};
    const protect=e=>{
      const btn=e.target.closest?.('nav button, header button, [data-cc-jump]');
      if(!btn || btn.closest('#cc-easy-admin') || btn.textContent.trim()==='운영실' || btn.dataset.ccTo==='hub')return;
      if(btn.closest('header') && !btn.textContent.includes('총총 FC'))return;
      if(!window.confirm('이 화면을 떠나면 발급한 코드 원문은 사라져요. 전달하거나 엑셀로 저장하셨나요?')){
        e.preventDefault();e.stopPropagation();
      }
    };
    window.addEventListener('beforeunload',warn);document.addEventListener('click',protect,true);
    return ()=>{window.removeEventListener('beforeunload',warn);document.removeEventListener('click',protect,true);};
  },[warning]);
  useEffect(()=>{
    if(fresh.size===issued.length)return;
    const current = new Set(issued.map(x=>x.id));
    setFresh(prev=>new Map([...prev].filter(([id])=>current.has(id))));
  },[fresh,issued]);
  const who=x=>x.player.name+' · '+x.player.gender+' · '+(x.player.group || '일반')+' · '+x.id.slice(-6);
  const privateText=x=>[
    '[총총 FC] '+x.player.name+'님 전용 간편 인증 코드',
    x.code,
    '사용 기한 '+clock(x.deadline)+' (한국 시간)',
    '명단에서 '+who(x)+' 선수를 골라 주세요.',
    '평소에 투표 링크를 여는 브라우저에서 아래 주소에 접속하세요.',
    window.location.origin+window.location.pathname,
    '간편 인증 → 코드 입력에서 이름과 코드를 입력해 주세요. 이 브라우저가 연결됩니다.',
    '본인만 사용해 주세요. 다른 사람에게 전달하거나 단체방에 올리지 마세요.'
  ].join('\n');
  async function issue(action,x) {
    if(inFlight.current || !ctx.isAdmin || x?.status==='email')return;
    if(action==='issue' && (x?.live||x?.waiting) && !window.confirm(who(x)+'\n이 선수에게 기존 연결이나 요청이 있어요. 별도로 예비 코드를 발급할까요?'))return;
    if(action==='batch' && !window.confirm('검색과 필터에 관계없이 일괄 발급 대상 회원 전체('+available.length+'명)에게 코드를 발급할까요?\n게스트, 이메일 연결 회원, 승인 대기 중이거나 이미 브라우저 또는 유효한 코드가 있는 회원은 건너뜁니다. 자동으로 전송되지 않습니다.'))return;
    if(action==='reissue' && !window.confirm(who(x)+'\n이전 예비 코드만 무효가 되고 연결된 브라우저는 그대로 유지돼요. 재발급할까요?'))return;
    if(action==='revoke' && !window.confirm(who(x)+'\n저장된 브라우저는 유지하고 이 예비 코드만 폐기할까요?'))return;
    inFlight.current=true;
    setBusy(action==='batch'?'batch':x.id);setFeedback('처리 중입니다.');
    try {
      const result = action==='batch' ? await ctx.issue('batch') : await ctx.issue(action,x.id,x.rev);
      if (!Array.isArray(result)) {setFeedback('처리하지 못했어요. 최신 상태를 확인한 뒤 다시 시도해 주세요.');return;}
      if(action==='revoke') {
        setFresh(old=>{const next=new Map(old);next.delete(x.id);return next;});
        setReveal('');setFilter('all');setFeedback(x.player.name+' 선수의 예비 코드를 폐기했어요.');return;
      }
      const valid=result.filter(r=>r && r.pid!=null && typeof r.code==='string' && r.code && r.rev!=null);
      if(!valid.length){setFeedback('이번에 새로 발급된 코드가 없어요. 회원 상태를 확인하세요.');return;}
      setFresh(old=>{
        const next=new Map(old);
        valid.forEach(r=>next.set(String(r.pid),{code:r.code,expires_at:r.expires_at,rev:r.rev}));
        return next;
      });
      setNow(Date.now());
      setReveal(action!=='batch' && valid.length===1 ? String(valid[0].pid) : '');
      if(action==='batch'){setSearch('');setFilter('fresh');}
      else if(!['all','fresh','pending'].includes(filter))setFilter('all');
      setFeedback(valid.length+'명에게 새 코드를 발급했어요. 선수별로 확인해 개인 메시지로 전달하세요.');
    } catch {setFeedback('요청 결과를 확인할 수 없어요. 다시 발급하기 전에 회원 상태를 확인하세요.');}
    finally {inFlight.current=false;setBusy('');}
  }
  async function copy(x,message) {
    if(!ctx.isAdmin || !x.code || Date.parse(x.deadline)<=Date.now()) {setNow(Date.now());return;}
    try {
      await navigator.clipboard.writeText(message?privateText(x):x.code);
      setFeedback(x.player.name+' 선수의 '+(message?'개인 안내문':'코드')+'을 복사했어요. 개인 채팅방에서 수신자를 확인해 주세요.');
    } catch {
      setReveal(x.id);setFeedback('복사 권한을 확인하거나 아래 안내문을 길게 눌러 직접 복사해 주세요.');
    }
  }
  function exportCodes(){
    if(!ctx.isAdmin || busy)return;
    const XLSX=window.XLSX;
    if(!XLSX?.utils || !XLSX.writeFile){setFeedback('엑셀 기능을 불러올 수 없어요. 네트워크를 확인하고 다시 눌러 주세요.');return;}
    const rows=issued.filter(x=>Date.parse(x.deadline)>Date.now());
    if(!rows.length){setNow(Date.now());return;}
    if(!window.confirm('현재 화면에서 발급한 유효 코드 '+rows.length+'개를 엑셀로 저장할까요?\n검색·필터와 관계없이 모두 포함됩니다. 파일은 운영진만 보관하고 개인별로 전달한 뒤 삭제하세요.'))return;
    try {
      const sheet=XLSX.utils.aoa_to_sheet([
        ['이름','성별','회원 구분','선수 식별번호','일회용 인증 코드','사용 기한 (한국 시간)'],
        ...rows.map(x=>[String(x.player.name),String(x.player.gender || ''),String(x.player.group || '일반'),x.id,String(x.code),clock(x.deadline)])
      ]);
      sheet['!cols']=[16,10,12,39,23,31].map(wch=>({wch}));
      sheet['!autofilter']={ref:sheet['!ref']};
      const wb=XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb,sheet,'개인 전달용');
      const stamp=new Date(Date.now()+9*3600000).toISOString().slice(0,10);
      XLSX.writeFile(wb,'총총FC_간편인증_'+stamp+'.xlsx');
      setFeedback('엑셀 저장을 요청했어요. 개인별 전달을 마치면 파일을 삭제해 주세요.');
    } catch {setFeedback('엑셀을 저장하지 못했어요. 화면을 닫지 말고 개인 안내문 복사를 이용해 주세요.');}
  }
  function discard(){
    if(!window.confirm('화면에서 모든 코드를 지우면 다시 확인할 수 없어요. 이미 발급한 코드는 계속 유효합니다. 원문을 지울까요?'))return;
    setFresh(new Map());setReveal('');if(filter==='fresh')setFilter('all');setFeedback('코드 원문을 화면에서 지웠어요.');
  }
  return <section id="cc-easy-admin" className="cc-box space-y-4 scroll-mt-24" aria-labelledby="cc-easy-heading" aria-busy={!!busy}>
    <div className="cc-row justify-between">
      <div><h2 id="cc-easy-heading" className="cc-title">예비 코드 관리</h2>
        <p className="cc-note">승인이 어려울 때만 사용하세요. 12자리 코드 · 7일 이내 1회 사용</p>
      </div>
      <button type="button" className="cc-btn" disabled={!!busy || !available.length} onClick={()=>issue('batch')}>{busy==='batch'?'발급 중…':'일괄 발급 ('+available.length+'명)'}</button>
    </div>
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {['ready','pending','active','email'].map(k=><button type="button" key={k} onClick={()=>{setFilter(filter===k?'all':k);setSearch('');setReveal('');}} aria-pressed={filter===k}
        className={'text-left p-3 rounded-2xl border '+(filter===k?'bg-blue-500/15 border-blue-500':'border-slate-400/25 hover:bg-blue-500/5')}>
        <span className="cc-note">{labels[k]}</span>
        <strong className="block font-black text-xl tabular-nums">{members.filter(x=>matches(x,k)).length}명</strong>
      </button>)}
    </div>
    <p className="cc-note">일괄 발급은 유효한 예비 코드, 승인 요청, 브라우저 또는 이메일 연결이 모두 없는 회원에게만 적용돼요. 두 번째 브라우저는 개별 발급할 수 있어요. 2개가 연결되면 남은 예비 코드는 폐기됩니다.</p>
    {issued.length>0 && <section className="rounded-2xl border border-amber-500/45 bg-amber-500/10 p-4 space-y-2">
      <strong>이번 화면에서 발급한 유효 코드 {issued.length}개</strong>
      <p className="text-sm">메뉴를 떠나거나 새로고침하면 원문을 다시 볼 수 없어요. 필요한 코드를 먼저 전달하거나 저장해 주세요. 전체 명단을 단체방에 공유하지 마세요.</p>
      <div className="cc-row">
        <button type="button" className="cc-btn" onClick={exportCodes} disabled={!!busy}>엑셀 다운로드 ({issued.length}명)</button>
        <button type="button" className="cc-btn2" onClick={()=>{setFilter('fresh');setSearch('');setReveal('');}}>발급한 회원만</button>
        <button type="button" className="cc-btn2" disabled={!!busy} onClick={discard}>코드 원문 지우기</button>
      </div>
    </section>}
    <p role="status" aria-live="polite" className="text-sm font-semibold">{feedback}</p>
    <div className="cc-grid">
      <label>회원 검색<input type="search" className="cc-input" placeholder="이름, 성별, 회원 구분, 선수 번호" value={search} onChange={e=>{setSearch(e.target.value);setReveal('');}}/></label>
      <label>인증 상태<select className="cc-input" value={filter} onChange={e=>{setFilter(e.target.value);setReveal('');}}>
        {Object.entries(labels).map(([k,label])=><option key={k} value={k}>{label}</option>)}
      </select></label>
    </div>
    <p className="cc-note">검색 결과 {visible.length}명 / 전체 {members.length}명 · 한국 시간 기준</p>
    <div style={{maxHeight:'66vh',overflowY:'auto'}}>
      {!visible.length && <p className="py-4 text-center">조건에 맞는 회원이 없습니다.</p>}
      {visible.map(x=><article key={x.id} className="py-3 border-t border-slate-400/25 space-y-2" aria-label={who(x)}>
        <div className="cc-row justify-between">
          <div>
            <div className="cc-row"><strong className="text-base">{x.player.name}</strong>
              <span className={'text-xs px-2 py-1 rounded-full font-bold '+(x.status==='active'?'bg-emerald-500/15':x.status==='pending'?'bg-amber-500/15':'bg-slate-400/15')}>{labels[x.status]}</span></div>
            <div className="cc-note">{x.player.gender} · {x.player.group || '일반'} · {x.id.slice(-6)}</div>
            {x.status==='pending' && <p className="cc-note">{clock(x.deadline)}까지{!x.code?' · 원문 확인 불가':''}</p>}
            {x.status!=='email'&&<p className="cc-note">연결 {x.live}/2 {x.waiting?' · 승인 대기 중':''}</p>}
          </div>
          <div className="cc-row">
            {x.code && <button type="button" className="cc-btn" disabled={!!busy} aria-expanded={reveal===x.id} onClick={()=>setReveal(reveal===x.id?'':x.id)}>{reveal===x.id?'코드 숨기기':'코드 보기'}</button>}
            {x.direct && <button type="button" className="cc-btn2" disabled={!!busy} onClick={()=>issue('issue',x)}>발급</button>}
            {x.status==='pending' && <>
              <button type="button" className="cc-btn2" disabled={!!busy} onClick={()=>issue('reissue',x)}>재발급</button>
              <button type="button" className="cc-btn2" disabled={!!busy} onClick={()=>issue('revoke',x)}>코드 폐기</button>
            </>}
          </div>
        </div>
        {x.code && reveal===x.id && <div className="rounded-xl p-3 bg-blue-500/10 space-y-3">
          <div className="cc-row">
            <code className="text-base font-bold tracking-wider select-all">{x.code}</code>
            <button type="button" className="cc-btn2" disabled={!!busy} onClick={()=>copy(x,false)}>코드 복사</button>
            <button type="button" className="cc-btn" disabled={!!busy} onClick={()=>copy(x,true)}>개인 안내문 복사</button>
          </div>
          <details><summary className="font-semibold text-sm">개인 안내문 확인</summary>
            <textarea readOnly spellCheck={false} aria-label="개인 안내문" className="cc-input mt-2" rows={8} value={privateText(x)} onFocus={e=>e.currentTarget.select()}/>
          </details>
        </div>}
      </article>)}
    </div>
  </section>;
}

// 선호 포지션은 기존 팀 배정과 친선전의 포지션 이름을 그대로 사용합니다.
const ccPreferencePositions=[['피보','공격'],['아라','측면'],['픽소','수비'],['골레이로','골키퍼'],['올라운더','모든 위치']];
function ccSecondaryPosition(p){
  const secondary=p?.secondaryPosition;
  return p?.position&&secondary&&secondary!==p.position&&ccPreferencePositions.some(([id])=>secondary===id)?secondary:'';
}
const ccFootSides=[['leftFoot','왼발'],['rightFoot','오른발']];
function ccFootScore(n){return Number.isInteger(n)&&n>=1&&n<=5?n:null;}
function ccPreferredFoot(p){
  const l=ccFootScore(p?.leftFoot),r=ccFootScore(p?.rightFoot);
  return l&&r ? (l===r?'양발':l>r?'왼발':'오른발') : '';
}
function CCPreferenceStyle({dark}){
  return <style>{`
    .cc-pref{--t:${dark?'#f1f6ff':'#12284b'};--muted:${dark?'#b4c7df':'#50637b'};--line:${dark?'#405370':'#d7e3f2'};--base:${dark?'#15233a':'#f7faff'};--tile:${dark?'#1c304c':'#fff'};--ink:${dark?'#a9d5ff':'#164fa5'};--blue:${dark?'#213f6a':'#e3eeff'};--fill:${dark?'#8ebeff':'#2b63cc'};--ok:${dark?'#6ee7c5':'#086458'};
      container:ccprefs / inline-size;min-width:0;box-sizing:border-box;color:var(--t);background:var(--base);border:1px solid var(--line);border-radius:19px;padding:clamp(12px,3.6vw,19px);line-height:1.5;letter-spacing:-.025em;word-break:keep-all;overflow-wrap:anywhere;text-align:left;font-size:14px}
    .cc-pref *{box-sizing:border-box}
    .cc-pref :is(h3,p){margin:0;padding:0}
    .cc-pref h3{font-size:16px;font-weight:800;line-height:1.45;color:var(--t)}
    .cc-pref .pref-help{font-size:13px;line-height:1.6;color:var(--muted);margin-top:6px;font-weight:450}
    .cc-pref button{appearance:none;font:inherit;letter-spacing:inherit;line-height:1.3;cursor:pointer;min-height:42px;color:var(--t);background:var(--tile);border:1px solid var(--line);border-radius:11px;font-weight:700;padding:7px 8px;transition:background .15s,border-color .15s}
    .cc-pref button:focus-visible{outline:2px solid var(--fill);outline-offset:2px}
    .cc-pref button:not(:disabled):hover{border-color:var(--fill)}
    .cc-pref .pref-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
    .cc-pref button[aria-pressed=true],.cc-pref button.pref-save{background:#215bc9;color:white;border-color:#215bc9}
    .cc-pref button:disabled{opacity:.58;cursor:default}
    .cc-pref .pref-positions{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;margin-top:11px}
    .cc-pref .pref-positions button{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:14px;min-width:0;padding:9px 3px}
    .cc-pref .pref-positions small{font-size:12px;font-weight:500;color:var(--muted);margin:0}
    .cc-pref .pref-positions button[aria-pressed=true] small{color:#e8f1ff}
    .cc-pref .pref-second{margin-top:14px;display:grid;grid-template-columns:auto minmax(0,1fr);gap:9px;align-items:center}
    .cc-pref .pref-second>span{font-size:14px;font-weight:800}
    .cc-pref .pref-second select{width:100%;min-width:0;min-height:44px;font:inherit;font-weight:600;font-size:16px;border-radius:11px;color:var(--t);background-color:var(--tile);border:1px solid var(--line);padding:7px 8px;color-scheme:${dark?'dark':'light'}}
    .cc-pref .pref-second select:focus-visible{outline:2px solid var(--fill);outline-offset:2px}
    .cc-pref [data-secondary-note]:empty{display:none}
    .cc-pref .pref-feet{border-top:1px solid var(--line);padding-top:13px;margin-top:16px}
    .cc-pref .pref-grade{font-size:13px;line-height:1.5;font-weight:750;padding:4px 10px;background:var(--blue);color:var(--ink);border-radius:11px}
    .cc-pref .pref-scale{display:grid;grid-template-columns:42px 1fr;align-items:center;gap:4px;margin-top:10px}
    .cc-pref .pref-scale>span{font-size:14px;font-weight:750}
    .cc-pref .pref-choices{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
    .cc-pref .pref-choices button{font-variant-numeric:tabular-nums;font-size:15px;padding:6px 0}
    .cc-pref .pref-buttons{display:grid;grid-template-columns:1fr 2fr;gap:8px;margin-top:13px}
    .cc-pref .pref-buttons button{min-height:45px}
    .cc-pref .pref-warn{margin-top:10px;background:${dark?'#473324':'#fff1d6'};color:${dark?'#ffdfaa':'#7d410a'};padding:10px;border-radius:10px;font-size:13px}
    @container ccprefs (max-width:420px){
      .cc-pref .pref-positions{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
      .cc-pref .pref-positions button{flex-direction:row;justify-content:center;gap:5px}
      .cc-pref .pref-positions button:last-child{grid-column:1 / -1}
    }
    @container ccprefs (max-width:290px){
      .cc-pref .pref-scale{grid-template-columns:1fr}
      .cc-pref .pref-choices{gap:5px}
      .cc-pref .pref-positions button{font-size:13px}
      .cc-pref .pref-positions small{font-size:11px}
    }
  `}</style>;
}
function CCPreferenceForm({dark,values,secondaryNote,onChange,onCancel,onSave,busy,error,conflict,onReload}){
  const foot=ccPreferredFoot(values);
  const valid=!!foot && (!values.secondaryPosition||!!ccSecondaryPosition(values)) && ccPreferencePositions.some(([id])=>id===values.position);
  const locked=busy||conflict;
  return <form data-cc-prefs-form="" className="cc-pref" onSubmit={e=>{e.preventDefault();if(!locked&&valid)onSave();}}>
    <CCPreferenceStyle dark={dark}/>
    <div className="pref-top"><h3>주 포지션</h3><span className="pref-grade">필수</span></div>
    <p className="pref-help">가장 뛰고 싶은 위치를 고르세요. 다른 위치도 가능하면 아래에서 부 포지션을 추가해 주세요.</p>
    <div className="pref-positions" role="group" aria-label="주 포지션">
      {ccPreferencePositions.map(([id,role])=><button key={id} type="button" data-position={id} disabled={locked} aria-pressed={values.position===id} onClick={()=>onChange('position',id)}>
        {id}<small>{role}</small>
      </button>)}
    </div>
    <label className="pref-second">
      <span>부 포지션</span>
      <select aria-label="부 포지션" data-secondary-position="" disabled={locked||!values.position} value={values.secondaryPosition||''}
        onChange={e=>onChange('secondaryPosition',e.target.value)}>
        <option value="">{values.position?'없음 (선택 사항)':'주 포지션 먼저'}</option>
        {ccPreferencePositions.map(([id,role])=><option key={id} value={id} disabled={id===values.position}>{id} · {role}</option>)}
      </select>
    </label>
    <p className="pref-help" aria-live="polite" data-secondary-note="">{secondaryNote}</p>
    {values.keeperBlocked && [values.position,values.secondaryPosition].includes('골레이로')&&
      <p className="pref-warn">운영진이 골키퍼 불가로 설정했어요. 선호 포지션은 저장되지만 자동 배정에서 골키퍼 후보로 반영되지 않아요.</p>}
    <div className="pref-feet">
      <div className="pref-top">
        <h3>양발 사용도</h3>
        <span className="pref-grade" role="status">주발 · <span data-foot-label="">{foot||'선택 중'}</span></span>
      </div>
      <p className="pref-help">1점은 거의 쓰지 않는 발, 5점은 아주 편한 발이에요. 두 점수가 같으면 양발로 표시해요.</p>
      {ccFootSides.map(([key,side])=><div key={key} className="pref-scale">
        <span>{side}</span>
        <div className="pref-choices" role="group" aria-label={side+' 사용도'}>
          {[1,2,3,4,5].map(n=><button key={n} type="button" aria-label={side+' '+n+'점'} data-side={key} data-score={n} disabled={locked} aria-pressed={values[key]===n} onClick={()=>onChange(key,n)}>{n}</button>)}
        </div>
      </div>)}
    </div>
    <p className="pref-help" style={{marginTop:13}}>저장하면 누구나 선수 상세에서 볼 수 있어요. 자동 레벨에는 반영되지 않아요.</p>
    {conflict?<div role="alert" className="pref-warn">
      다른 곳에서 먼저 수정했어요. 최신 정보를 불러온 뒤 다시 선택해 주세요.
      <button type="button" onClick={onReload} style={{marginTop:8}}>최신 정보 불러오기</button>
    </div>:error?<div className="pref-warn" role="alert">{error}</div>:null}
    <div className="pref-buttons">
      <button data-cc-cancel-prefs="" type="button" onClick={onCancel} disabled={busy}>취소</button>
      <button data-cc-save-prefs="" type="submit" className="pref-save" disabled={locked||!valid}>{busy?'저장 중…':'내 프로필 저장'}</button>
    </div>
  </form>;
}

function ccCanSetProfile(ctx,p){
  return !!(ctx.easy && ctx.me && !ctx.user && p && p.group!=='게스트' && ccSame(ctx.me.id,p.id));
}
function CCPlayerPreferences({ctx,player,children}){
  const p=player.ccProfile||{};
  const own=ccCanSetProfile(ctx,player);
  const version=ctx.entries.find(row=>row.kind==='profile'&&ccSame(row.key,player.id))?.version||0;
  const read=()=>({version,position:p.position||'',secondaryPosition:ccSecondaryPosition(p),keeperBlocked:p.keeper==='불가',leftFoot:ccFootScore(p.leftFoot),rightFoot:ccFootScore(p.rightFoot)});
  const [draft,setDraft]=useState(null);
  const [secondaryNote,setSecondaryNote]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [saved,setSaved]=useState(null);
  const pending=React.useRef(false);
  const open=()=>{setSecondaryNote('');setDraft(read());setError('');setSaved(null);};
  const submit=async()=>{
    if(!own || !draft || draft.version!==version || pending.current)return;
    pending.current=true;setBusy(true);setError('');
    try{
      const {position,leftFoot,rightFoot}=draft;
      const result=await ctx.saveMyProfile(player.id,{position,secondaryPosition:draft.secondaryPosition||null,leftFoot,rightFoot},draft.version);
      setSaved(result);setDraft(null);
    }catch(e){setError(e.message||'저장에 실패했어요. 다시 시도해 주세요.');}
    finally{pending.current=false;setBusy(false);}
  };
  // 저장된 필수 값으로만 첫 설정 여부를 결정합니다. 부 포지션은 선택 사항입니다.
  const complete=ccPreferencePositions.some(([id])=>id===p.position)&&!!ccPreferredFoot(p);
  const editing=!!(own&&draft);
  const editorRef=React.useRef(null);
  const actionRef=React.useRef(null);
  const wasEditing=React.useRef(false);
  useEffect(()=>{
    if(editing||wasEditing.current){
      const target=editing?editorRef.current:actionRef.current;
      const body=target?.closest('[data-cc-player-scroll]');
      if(body)body.scrollTop=0;
      target?.focus({preventScroll:true});
    }
    wasEditing.current=editing;
  },[editing]);
  useEffect(()=>{
    if(!saved||version<saved.version)return;
    const timer=setTimeout(()=>setSaved(null),3200);
    return ()=>clearTimeout(timer);
  },[saved,version]);
  const editAction=own&&complete&&!editing?(
    <button type="button" ref={actionRef} data-cc-edit-prefs="" onClick={open}
      className="inline-flex items-center justify-center gap-1.5 rounded-full font-bold transition-colors active:scale-95"
      style={{minHeight:42,padding:'9px 13px',fontSize:13,whiteSpace:'nowrap',
        color:ctx.darkMode?'#c7e2ff':'#174b9e',background:ctx.darkMode?'#1d3557':'#eaf2ff'}}>
      <Edit2 size={14} aria-hidden="true"/>포지션·주발 수정
    </button>
  ):null;
  const notice=own&&saved&&!editing?(
    <p role="status" style={{margin:0,fontSize:13,textAlign:'center',color:ctx.darkMode?'#99ead3':'#086458'}}>
      {version===saved.version?'프로필을 저장했어요.':version>saved.version?'다른 곳에서 수정한 최신 프로필이에요.':'저장했어요. 최신 정보가 표시되지 않으면 새로고침해 주세요.'}
    </p>
  ):null;
  return <>
    {editing?(
      <div ref={editorRef} tabIndex={-1} aria-label="포지션과 주발 입력" role="group"
        style={{gridColumn:'1 / -1',minWidth:0,outline:'none'}}>
        <CCPreferenceForm dark={ctx.darkMode} values={draft}
          secondaryNote={secondaryNote}
          onChange={(key,value)=>{
            if(key==='secondaryPosition'&&value===draft.position)return;
            const clear=key==='position'&&value===draft.secondaryPosition;
            if(key==='secondaryPosition'||key==='position')setSecondaryNote(clear?value+'를 주 포지션으로 옮겨서 부 포지션을 비웠어요.':'');
            setDraft(prev=>({...prev,[key]:value,...(clear?{secondaryPosition:''}:{})}));
            setError('');
          }}
          onSave={submit} onCancel={()=>{setDraft(null);setError('');}} busy={busy} error={error}
          conflict={!busy&&draft.version!==version} onReload={open}/>
      </div>
    ):own&&!complete?(
      <section className="cc-pref" data-cc-prefs-setup="" aria-label="선수 카드 첫 설정"
        style={{gridColumn:'1 / -1',display:'flex',alignItems:'center',flexWrap:'wrap',gap:12}}>
        <CCPreferenceStyle dark={ctx.darkMode}/>
        <div style={{flex:'1 1 250px'}}>
          <h3>내 카드 첫 설정</h3>
          <p className="pref-help">주 포지션과 양발 점수를 한 번만 설정해 주세요. 부 포지션은 선택 사항이에요.</p>
        </div>
        <button type="button" ref={actionRef} data-cc-edit-prefs="" onClick={open}
          style={{minHeight:42,flex:'1 0 auto',maxWidth:'100%',background:'#2159ce',color:'#fff',border:0}}>
          포지션·주발 설정
        </button>
      </section>
    ):null}
    {children({editAction,notice})}
  </>;
}

// 총총 운영실. 문서별 공개 범위와 변경 권한은 Supabase 정책에서도 검사한다.
const clubUid = () => globalThis.crypto.randomUUID();
const clubWon = n => Number(n || 0).toLocaleString('ko-KR') + '원';
const clubValid = (n, min = 0) => String(n ?? '').trim() !== '' && Number.isSafeInteger(Number(n)) && Number(n) >= min && Number(n) <= 9999999999;
const clubBooked = r => ['booked', 'present', 'late'].includes(r.cc_status || 'booked');
const clubId = p => String(p?.id ?? '');
const clubDay = d => new Date(d + 'T12:00:00').toLocaleDateString('ko-KR', {year:'numeric', month:'short', day:'numeric', weekday:'short'});
const clubOrdered = rows => [...rows].sort((a,b) => (b.body.created || '').localeCompare(a.body.created || ''));
const clubDelete = (ctx, kind, key, label) => window.confirm(label + ' 항목을 삭제할까요?') && ctx.del(kind, key);
const clubNewId = () => ({ key: clubUid(), created: new Date().toISOString() });
const ClubField = ({label, children}) => <label className="flex flex-col min-w-0 gap-1.5 text-xs font-semibold">
  <span>{label}</span>{React.isValidElement(children) ? React.cloneElement(children, {"aria-label":label}) : children}
</label>;
const ClubMetric = ({label, value, tone = ''}) => <div className="min-w-0 bg-slate-400/10 rounded-2xl p-3">
  <p className="text-xs opacity-75">{label}</p><strong className={'block mt-1 break-words tabular-nums text-base sm:text-lg ' + tone}>{value}</strong>
</div>;
const ClubAction = ({onClick, children, disabled, className = 'cc-btn', ...rest}) => {
  const [saving, setSaving] = useState(false);
  return <button type="button" className={className + ' disabled:opacity-50'} disabled={disabled || saving} {...rest}
    onClick={async () => {
      setSaving(true);
      try { await onClick(); }
      catch (err) { console.warn('운영실 처리 오류', err); alert('요청을 처리하지 못했습니다. 연결과 권한을 확인한 뒤 다시 시도해 주세요.'); }
      finally { setSaving(false); }
    }}>{saving ? '처리 중…' : children}</button>;
};
const ClubNewPoll = ({ctx}) => {
  const emptySlot = () => ({date:'',start:'20:00',end:'22:00'});
  const [slots, setSlots] = useState(() => [emptySlot(),emptySlot()]);
  const [title, setTitle] = useState('');
  const [deadline, setDeadline] = useState('');
  const save = async () => {
    if (!title.trim()) return alert('조사 제목을 입력해 주세요.');
    const options = slots.map(s => ({...s, id: s.date+'T'+s.start+'-'+s.end}));
    if (options.some(s => !s.date || !s.start || !s.end || s.start >= s.end || new Date(s.date+'T'+s.start+':00+09:00').getTime() <= Date.now()))
      return alert('각 후보의 날짜와 시간을 확인해 주세요. 시작은 현재 이후, 종료는 같은 날 시작 시간 이후로 지정해 주세요.');
    if (new Set(options.map(s => s.id)).size !== options.length) return alert('같은 시간대가 중복되어 있어요.');
    if (deadline && (new Date(deadline+':00+09:00').getTime() <= Date.now() || options.some(s => deadline >= s.date+'T'+s.start)))
      return alert('마감은 지금부터 가장 이른 경기 후보 시작 전까지로 설정해 주세요.');
    const {key, created} = clubNewId();
    if (await ctx.put('survey', key, {title:title.trim(), created, deadline, slots:options, closed:false})) {
      setTitle(''); setDeadline(''); setSlots([emptySlot(),emptySlot()]);
    }
  };
  return <details className="cc-box">
    <summary className="cursor-pointer font-bold">＋ 날짜와 시간을 제안해 사전 조사 열기</summary>
    <div className="mt-4 space-y-3">
      <div className="cc-grid cc-datetime-grid">
        <ClubField label="조사 제목"><input className="cc-input" maxLength={70} value={title} onChange={e=>setTitle(e.target.value)} placeholder="예) 1월 친선전 가능 시간" /></ClubField>
        <ClubField label="마감 일시 (한국 시간, 선택)"><input type="datetime-local" className="cc-input" value={deadline} onChange={e=>setDeadline(e.target.value)} /></ClubField>
      </div>
      {slots.map((s,i) => <div key={i} className="grid grid-cols-1 min-[390px]:grid-cols-2 lg:grid-cols-5 gap-2 items-end bg-slate-400/10 p-3 rounded-2xl">
        {['date','start','end'].map((k,j) => <div key={k} className={j === 0 ? 'min-w-0 col-span-full lg:col-span-2' : 'min-w-0'}>
          <ClubField label={['후보 '+(i+1),'시작','종료'][j]}>
            <input className="cc-input" type={j === 0 ? 'date' : 'time'} value={s[k]} onChange={e=>setSlots(slots.map((v,a)=>i===a?{...v,[k]:e.target.value}:v))} />
          </ClubField></div>)}
        <button type="button" className="cc-btn2" disabled={slots.length<=2} onClick={()=>setSlots(slots.filter((_,j)=>j!==i))}>후보 삭제</button>
      </div>)}
      <div className="cc-row">
        <button type="button" className="cc-btn2" disabled={slots.length>=20} onClick={()=>setSlots([...slots,emptySlot()])}>＋ 후보 추가</button>
        <ClubAction onClick={save}>사전 조사 시작</ClubAction>
      </div>
    </div>
  </details>;
};
const clubPollRank = (slots,votes,players) => {
  const byId = new Map(players.map(p=>[clubId(p),p]));
  return slots.map(s=>{
    const names = votes.filter(v=>Array.isArray(v.body.choices) && v.body.choices.includes(s.id))
      .map(v=>byId.get(v.key.split(':').pop())).filter(Boolean);
    const male = names.filter(p=>p.gender==='남성').length, female = names.filter(p=>p.gender==='여성').length;
    return {...s,male,female,total:names.length, names:names.map(p=>p.name)};
  }).sort((a,b)=>b.total-a.total || Math.min(b.male,b.female)-Math.min(a.male,a.female) || a.id.localeCompare(b.id));
};
const ClubPoll = ({ctx, item:{key:id,body:poll}}) => {
  const uid = clubId(ctx.me);
  const key = id + ':' + uid;
  const votes = ctx.list('response').filter(v=>v.key.startsWith(id+':') && ctx.players.some(p=>clubId(p)===v.key.slice(id.length+1)));
  const mine = votes.find(v=>v.key===key)?.body;
  const [draft, setDraft] = useState(null);
  const choices = draft ?? (Array.isArray(mine?.choices) ? mine.choices : []);
  const [now, setNow] = useState(Date.now);
  useEffect(()=>{const interval=setInterval(()=>setNow(Date.now()),15000); return ()=>clearInterval(interval);},[]);
  const expires = poll.deadline ? new Date(poll.deadline+':00+09:00').getTime() : Infinity;
  const closed = poll.closed || now >= expires;
  const ranked = clubPollRank(poll.slots,votes,ctx.players);
  const best = ranked.find(s=>s.total>0 && new Date(s.date+'T'+s.start+':00+09:00').getTime()>now);
  const submit = async () => {
    if (!uid || poll.closed || Date.now() >= expires) return alert('응답을 저장할 수 없습니다. 조사 마감과 본인 인증을 확인하세요.');
    if (!choices.length && !window.confirm('모든 후보 일시에 참석이 어렵다고 응답할까요?')) return;
    if (await ctx.put('response',key,{choices})) setDraft(null);
  };
  return <article className="cc-box space-y-3">
    <div className="flex flex-wrap justify-between items-center gap-2">
      <h3 className="cc-title break-all">{poll.title}</h3>
      <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-500">{closed?'마감':'진행 중'} · {votes.length}명 응답</span>
    </div>
    {poll.deadline && <p className="cc-note">{poll.deadline.replace('T',' ')} 마감 · 한국 시간</p>}
    {best && <p className="rounded-xl p-3 bg-emerald-500/10 text-sm font-bold">추천 일정　{clubDay(best.date)} {best.start}–{best.end} · {best.total}명</p>}
    {poll.slots.map(slot=>{
      const s=ranked.find(v=>v.id===slot.id);
      const scheduled=ctx.schedules.find(v=>v.date===s.date);
      const past=new Date(s.date+'T'+s.start+':00+09:00').getTime()<=now;
      return <div key={s.id} className="rounded-2xl p-3 bg-slate-400/10 space-y-2">
        <label className="flex gap-3 items-center flex-wrap">
          <input type="checkbox" className="h-5 w-5 accent-blue-600" disabled={!uid || closed || past} checked={choices.includes(s.id)}
            onChange={e=>setDraft(e.target.checked ? [...choices,s.id] : choices.filter(id=>id!==s.id))}/>
          <span className="font-semibold flex-1 text-sm min-w-[145px]">{clubDay(s.date)}　{s.start}–{s.end}</span>
          <span className="text-xs">{s.total}명 · 남 {s.male} / 여 {s.female}</span>
        </label>
        <div className="h-1.5 bg-slate-400/20 rounded-full overflow-hidden">
          <div className="h-full bg-blue-500 rounded-full" style={{width:(100*s.total / Math.max(1,votes.length))+'%'}}/>
        </div>
        {ctx.isAdmin && <div className="cc-row">
          <span className="cc-note flex-1 break-all">{s.names.join(', ') || '아직 응답이 없어요.'}</span>
          {scheduled ? <span className="cc-note">{String(scheduled.start_time).slice(0,5)===s.start?'등록된 경기':'같은 날짜에 경기 있음'}</span> : !past && <button type="button" className="cc-btn2" onClick={()=>ctx.openSchedule(s.date,s.start,s.end)}>이 시간으로 경기 등록</button>}
        </div>}
      </div>;
    })}
    {!closed && (uid ? <div className="cc-row">
      <ClubAction onClick={submit}>{choices.length ? (mine?'응답 수정':'가능한 시간 저장'):'모두 불참으로 응답'}</ClubAction>
      {mine && <ClubAction className="cc-btn2" onClick={async ()=>{if(await ctx.del('response',key)) setDraft(null);}}>응답 취소</ClubAction>}
      <span className="cc-note">{draft ? '저장 전' : mine ? '저장됨' : '복수 선택 가능'}</span>
    </div> : <p className="cc-note">선수 본인 인증 후 응답할 수 있어요.</p>)}
    {ctx.isAdmin && <div className="cc-row">
      <ClubAction className="cc-btn2" onClick={()=>ctx.put('survey',id,{...poll,closed:!closed,deadline:closed && Date.now()>=expires ? '' : poll.deadline})}>{closed?'다시 열기':'마감하기'}</ClubAction>
      <span className="cc-note">일정 저장 후 실제 참석 투표는 별도로 진행해요.</span>
    </div>}
  </article>;
};
const ClubSurveys = ({ctx}) => {
  const surveys=clubOrdered(ctx.list('survey')).filter(s=>Array.isArray(s.body.slots));
  return <>
    <div className="cc-box"><h2 className="cc-title">다음 경기, 언제가 좋을까요?</h2>
      <p className="cc-note">가능한 시간을 모두 선택하세요. 가장 많은 선수가 참석할 수 있는 시간을 추천해요. 동률이면 혼성 구성이 더 균형 잡힌 시간, 이후에는 이른 일정을 우선해요. 응답은 공개로 저장됩니다.</p></div>
    {ctx.isAdmin && <ClubNewPoll ctx={ctx}/>}
    {surveys.length===0 && <div className="cc-box cc-note">등록된 사전 조사가 없어요.</div>}
    {surveys.map(s=><ClubPoll key={s.key+':'+clubId(ctx.me)} ctx={ctx} item={s}/>)}
  </>;
};

const clubCostDefaults = {fee:10000,guest:10000,late:0,field:0,drink:0,extra:0,memo:''};
const clubCostLabels = {fee:'일반 참가비',guest:'게스트 참가비',late:'지각비',field:'대관료',drink:'음료비',extra:'기타 지출'};
const clubBook = ctx => {
  const people = new Map(ctx.players.map(p=>[clubId(p),p]));
  const costs = new Map(ctx.list('cost').map(v=>[v.key,v.body]));
  const charges = [], rows = [];
  const add = (date,category,memo,due,income,expense,entry=null) => rows.push({date,category,memo,due,income,expense,entry});
  for (const r of ctx.records) {
    if (!clubBooked(r) && !(r.cc_status==='absent' && r.is_paid)) continue;
    const p=people.get(String(r.player_id));
    if (!p) continue;
    const c={...clubCostDefaults,...costs.get(r.date)};
    const group=r.cc_group||p.group;
    const fee=Number(group==='스타즈'?0:group==='게스트'?c.guest:c.fee);
    const late=(r.is_late || r.cc_status==='late') ? Number(c.late) : 0;
    const due=fee+late, paid=r.is_paid===true, income=paid?due:0;
    charges.push({p,date:r.date,due,paid,income,late});
    if(fee) add(r.date,'참가비',p.name,fee,paid?fee:0,0);
    if(late) add(r.date,'지각비',p.name,late,paid?late:0,0);
  }
  for (const [date,c] of costs) {
    for(const k of ['field','drink','extra']) if(Number(c[k])>0) add(date,clubCostLabels[k],c.memo||'',0,0,Number(c[k]));
  }
  for (const entry of ctx.list('ledger')) {
    const b=entry.body;
    if (!b.date || !clubValid(b.amount,1)) continue;
    const value=Number(b.amount);
    add(b.date,b.category,[b.member,b.memo].filter(Boolean).join(' · '),0,b.expense?0:value,b.expense?value:0,entry);
  }
  return {charges,rows:rows.sort((a,b)=>b.date.localeCompare(a.date))};
};
const clubTotals = (rows,prefix) => {
  let due=0,received=0,income=0,expense=0,carry=0;
  for(const r of rows){
    if (r.date.startsWith(prefix)) {
      due+=r.due;
      if (r.due) received+=r.income;
      income+=r.income; expense+=r.expense;
    } else if (r.date<prefix) carry+=r.income-r.expense;
  }
  return {due,received,income,expense,unpaid:due-received,net:income-expense,carry,balance:carry+income-expense};
};
const clubExport = (rows,year) => {
  const x=window.XLSX;
  if (!x) return alert('엑셀 모듈을 불러오지 못했어요. 네트워크를 확인해 주세요.');
  const wb=x.utils.book_new();
  const append=(name,data,widths)=>{
    const sheet=x.utils.aoa_to_sheet(data);
    sheet['!cols']=widths.map(wch=>({wch}));
    sheet['!autofilter']={ref:sheet['!ref']};
    x.utils.book_append_sheet(wb,sheet,name);
  };
  const summary=[['기간','기초 잔액','참가·지각비 청구','참가·지각비 수납','미수금','총수입','지출','순증감','기말 잔액']];
  for(let m=1;m<=13;m++){
    const month=m===13?year:year+'-'+String(m).padStart(2,'0');
    const t=clubTotals(rows,month);
    summary.push([month,t.carry,t.due,t.received,t.unpaid,t.income,t.expense,t.net,t.balance]);
  }
  append('월별 결산',summary,[14,16,21,21,15,16,16,16,17]);
  append('수입 지출 상세',[['기준일','항목','회원·적요','청구','수입','지출','미수금','증빙 첨부'],...rows.filter(r=>r.date.startsWith(year)).map(r=>[
    r.date,r.category,r.memo,r.due,r.income,r.expense,r.due?r.due-r.income:0,r.entry?.body.receipt?'있음':''
  ])],[15,19,42,15,15,15,15,14]);
  x.writeFile(wb,'총총FC_회계_'+year+'.xlsx');
};
const ClubCostEditor = ({ctx,date,cost}) => {
  const [draft,setDraft]=useState({...clubCostDefaults,...cost});
  const save=async ()=>{
    if(Object.keys(clubCostLabels).some(k=>!clubValid(draft[k]))) return alert('금액은 0원 이상 정수로 입력하세요.');
    const body={...draft};
    for(const k of Object.keys(clubCostLabels)) body[k]=Number(draft[k]);
    if(await ctx.put('cost',date,body)) alert('경기별 단가와 지출을 저장했습니다.');
  };
  return <details className="my-2">
    <summary className="font-medium cursor-pointer text-sm">이 경기 단가와 대관료 등 지출 설정</summary>
    <div className="cc-grid mt-2">
      {Object.entries(clubCostLabels).map(([k,label])=><ClubField key={k} label={label+' (원)'}>
        <input type="number" className="cc-input" min={0} value={draft[k]} onChange={e=>setDraft({...draft,[k]:e.target.value})}/>
      </ClubField>)}
      <ClubField label="지출 메모"><input className="cc-input" maxLength={120} value={draft.memo || ''} onChange={e=>setDraft({...draft,memo:e.target.value})}/></ClubField>
    </div>
    <p className="cc-note my-2">변경한 단가는 입금 완료자에게도 적용돼요. 같은 지출을 장부에 다시 입력하지 마세요.</p>
    <ClubAction onClick={save}>이 경기 설정 저장</ClubAction>
  </details>;
};
const clubStorage = ()=>supabase.storage.from('cc-receipts');
const clubReceipt = async path=>{
  const {data,error}=await clubStorage().download(path);
  if(error || !data) return alert('증빙을 불러오지 못했습니다. 회계 권한을 확인하세요.');
  const href=URL.createObjectURL(data);
  const a=document.createElement('a');
  a.href=href; a.download='총총FC_증빙_'+path.split('/').pop(); document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(href),30000);
};
const clubRemoveReceipt = async path=>{
  if (!path) return;
  try {
    const {error}=await clubStorage().remove([path]);
    if(error) throw error;
  } catch { alert('증빙 파일 삭제에 실패했습니다. 관리자에게 확인을 요청하세요.\n'+path); }
};
const ClubLedgerEntry = ({ctx,date,entry,finish})=>{
  const [b,setB]=useState(entry?.body || {date,expense:false,category:'회비',amount:'',memo:'',member:'',receipt:''});
  const [file,setFile]=useState(null);
  const editor=React.useRef(null);
  useEffect(()=>{editor.current?.scrollIntoView?.({block:'center',behavior:'smooth'});},[]);
  const options=b.expense?['대관료','음료비','용품비','행사비','환불','기타 지출']:['회비','찬조금','이월금','기타 수입'];
  const save=async()=>{
    if(!b.date || !clubValid(b.amount,1)) return alert('기준일과 1원 이상 정수 금액을 입력해 주세요.');
    if(b.category==='회비' && !b.member && !b.memo?.trim()) return alert('납부 회원을 선택하거나 메모에 납부 내역을 남겨주세요.');
    let path='';
    if(file){
      const ext={'image/png':'png','image/jpeg':'jpg','application/pdf':'pdf','image/webp':'webp'}[file.type];
      if(!ext || file.size > 5*1024*1024) return alert('5MB 이하 JPG, PNG, WebP, PDF만 등록할 수 있어요.');
      path=b.date.slice(0,7)+'/'+clubUid()+'.'+ext;
      const {error}=await clubStorage().upload(path,file,{contentType:file.type,upsert:false});
      if(error) return alert('증빙 업로드 실패. 장부는 저장되지 않았어요. 저장소와 권한을 확인해 주세요.');
    }
    const receipt=path || b.receipt || '';
    const old=entry?.body.receipt;
    const ok=await ctx.put('ledger',entry?.key || clubUid(),{...b,amount:Number(b.amount),receipt});
    if(!ok){await clubRemoveReceipt(path); return;}
    if(old && old!==receipt) await clubRemoveReceipt(old);
    finish(b.date);
  };
  return <div ref={editor} className="cc-box space-y-3">
    <h3 className="cc-title">{entry?'내역 수정':'별도 수입·지출 등록'}</h3>
    <p className="cc-note">회비와 찬조금 등 입금이 확인된 금액, 실제 지출만 기록하세요. 기존 잔액은 최초 1회 이월금으로 입력해요.</p>
    <div className="cc-grid">
      <ClubField label="기준일"><input type="date" className="cc-input" value={b.date} onChange={e=>setB({...b,date:e.target.value})}/></ClubField>
      <ClubField label="구분"><select className="cc-input" value={b.expense?'out':'in'} onChange={e=>setB({...b,expense:e.target.value==='out',category:e.target.value==='out'?'용품비':'회비',member:''})}><option value="in">수입</option><option value="out">지출</option></select></ClubField>
      <ClubField label="항목"><select className="cc-input" value={b.category} onChange={e=>setB({...b,category:e.target.value,member:''})}>{options.map(o=><option key={o}>{o}</option>)}</select></ClubField>
      <ClubField label="금액 (원)"><input type="number" className="cc-input" min={1} value={b.amount} onChange={e=>setB({...b,amount:e.target.value})}/></ClubField>
      {b.category==='회비' && <ClubField label="회비 납부 회원"><select className="cc-input" value={b.member} onChange={e=>setB({...b,member:e.target.value})}>
        <option value="">메모로 입력</option>{ctx.players.filter(p=>p.group!=='게스트').map(p=><option key={p.id} value={p.name}>{p.name} · {p.stars_type||p.group||'일반'}</option>)}</select></ClubField>}
      <ClubField label="메모"><input className="cc-input" value={b.memo} maxLength={200} onChange={e=>setB({...b,memo:e.target.value})} placeholder="거래처 또는 납부 기간 등"/></ClubField>
      <ClubField label="영수증 · 5MB까지 (회계 권한 필요)"><input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="cc-input" onChange={e=>setFile(e.target.files?.[0] || null)}/></ClubField>
    </div>
    {b.receipt && <label className="text-xs"><input type="checkbox" onChange={()=>setB({...b,receipt:''})}/> 저장할 때 기존 첨부 삭제 (새 파일 선택 시 교체)</label>}
    <div className="cc-row">
      <ClubAction onClick={save}>장부 저장</ClubAction>
      <button type="button" className="cc-btn2" onClick={()=>finish(null)}>취소</button>
      {entry && <ClubAction className="cc-btn2" onClick={async()=>{if(await clubDelete(ctx,'ledger',entry.key,'이 거래와 첨부한 증빙')){await clubRemoveReceipt(entry.body.receipt); finish(null);}}}>거래 삭제</ClubAction>}
    </div>
  </div>;
};
const ClubFinance = ({ctx})=>{
  const [date,setDate]=useState(ctx.selectedDate || getTodayDateString());
  const [annual,setAnnual]=useState(false);
  const [edit,setEdit]=useState(null);
  const [filter,setFilter]=useState('전체');
  const [showUnpaid,setShowUnpaid]=useState(false);
  const [query,setQuery]=useState('');
  const year=date.slice(0,4), month=date.slice(0,7), prefix=annual?year:month;
  const {rows,charges}=clubBook(ctx);
  const periodRows=rows.filter(r=>r.date.startsWith(prefix));
  const selectedRows=periodRows.filter(r=>(filter==='전체' || filter===r.category) && (!query.trim() || [r.memo,r.category,r.date].join(' ').includes(query.trim())));
  const dayCharges=charges.filter(r=>r.date===date && r.due>0);
  const offers=ctx.records.filter(r=>r.date===date && r.cc_status==='offered');
  const t=clubTotals(rows,prefix);
  const day=clubTotals(rows,date);
  const dates=[...new Set([...ctx.schedules.map(s=>s.date),...charges.map(c=>c.date)])].sort().reverse();
  const publishId='finance:'+prefix;
  const published=ctx.get('published',publishId,null);
  const publish=async ()=>{
    if(!window.confirm(prefix+' 기간의 수입, 지출, 증감, 기말 잔액만 사이트에 공개할까요?')) return;
    await ctx.put('published',publishId,{period:prefix,income:t.income,expense:t.expense,net:t.net,balance:t.balance,created:new Date().toISOString()});
  };
  const choose=d=>{if(d){setDate(d);setQuery('');setFilter('전체');} setEdit(null);};
  const feePanel=React.useRef(null);
  const fixedCost=ctx.get('cost',date,{});
  return <>
    <div className="cc-box space-y-3">
      <div className="flex justify-between items-center gap-3 flex-wrap">
        <h2 className="cc-title">회계 장부</h2>
        <div className="cc-row">
          <button type="button" className={annual?'cc-btn2':'cc-btn'} onClick={()=>{setAnnual(false);setFilter('전체');}}>월간</button>
          <button type="button" className={annual?'cc-btn':'cc-btn2'} onClick={()=>{setAnnual(true);setFilter('전체');}}>연간</button>
          <ClubAction className="cc-btn2" onClick={()=>clubExport(rows,year)}>{year}년 엑셀</ClubAction>
        </div>
      </div>
      <div className="cc-grid">
        <ClubField label="결산 기준일"><input type="date" value={date} className="cc-input" onChange={e=>{if(e.target.value) choose(e.target.value);}}/></ClubField>
        <ClubField label="경기 바로 선택"><select className="cc-input" value={dates.includes(date)?date:''} onChange={e=>{if(e.target.value) choose(e.target.value);}}>
          <option value="">경기 날짜 선택</option>{dates.map(d=><option key={d} value={d}>{clubDay(d)}</option>)}
        </select></ClubField>
      </div>
      <h3 className="font-bold text-sm">{prefix} 결산</h3>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <ClubMetric label="실제 수입" value={clubWon(t.income)} tone="text-emerald-500" />
        <ClubMetric label="지출" value={clubWon(t.expense)} tone="text-rose-500"/>
        <ClubMetric label="순증감" value={clubWon(t.net)}/>
        <ClubMetric label="기말 잔액" value={clubWon(t.balance)} tone="text-blue-500"/>
      </div>
      <p className="cc-note">기초 잔액 {clubWon(t.carry)} · 참가비와 지각비 {clubWon(t.due)} 중 {clubWon(t.received)} 수납 · 미수 {clubWon(t.unpaid)}</p>
      <details>
        <summary className="text-xs font-semibold cursor-pointer">결산 공개 설정 · {published?'공개 중':'비공개'}</summary>
        <p className="cc-note my-2">선택한 기간의 합계만 공개하며 거래 내용, 미납자와 영수증은 공개하지 않아요. 장부를 수정했다면 다시 게시하세요.</p>
        <div className="cc-row"><ClubAction onClick={publish}>{published?'합계 다시 게시':'합계 공개'}</ClubAction>
          {published && <ClubAction className="cc-btn2" onClick={()=>ctx.del('published',publishId)}>공개 해제</ClubAction>}</div>
      </details>
    </div>
    <div ref={feePanel} className="cc-box space-y-3">
      <h3 className="cc-title">{date} 참가비·지각비</h3>
      <p className="cc-note">참가비는 일반·게스트에게, 지각비는 지각자에게 적용해요. 입금은 두 금액을 함께 완납한 경우에 체크하세요. 경기일 기준이며 현재 회원 구분을 적용해요.</p>
      <ClubCostEditor ctx={ctx} key={date+JSON.stringify(fixedCost)} date={date} cost={fixedCost}/>
      {offers.length>0 && <div className="bg-amber-500/10 rounded-xl p-3 space-y-2">
        <p className="font-bold text-sm">입금 기한이 설정된 신청자 · {offers.length}명</p>
        <p className="cc-note">입금 확인 시 참가가 확정되고 아래 수납 내역에 반영돼요.</p>
        {offers.map(o=>{
          const p=ctx.players.find(person=>clubId(person)===String(o.player_id));
          const amount=p?.group==='게스트'?fixedCost.guest??10000:fixedCost.fee??10000;
          const expires=o.cc_offer_until?new Date(o.cc_offer_until):null;
          return <div className="cc-row" key={o.player_id}>
            <span className="text-sm flex-1">{p?.name||'미등록 회원'} · {clubWon(amount)}
              {expires && <span className="cc-note block">{expires.toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})}까지</span>}</span>
            <ClubAction disabled={!!expires && Date.now()>=expires.getTime()} onClick={()=>ctx.setPaid(o.player_id,date,true)}>입금 확인·참가 확정</ClubAction>
          </div>;
        })}
      </div>}
      <div className="grid grid-cols-3 gap-1.5">
        <ClubMetric label="청구" value={clubWon(day.due)}/>
        <ClubMetric label="수납" value={clubWon(day.received)} tone="text-emerald-500"/>
        <ClubMetric label="미수" value={clubWon(day.unpaid)} tone="text-rose-500"/>
      </div>
      <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={showUnpaid} onChange={e=>setShowUnpaid(e.target.checked)}/> 미입금만 보기</label>
      {dayCharges.length===0 && <p className="cc-note">이 날짜의 수납 대상이 없어요.</p>}
      {showUnpaid && dayCharges.length>0 && !dayCharges.some(c=>!c.paid) && <p className="cc-note">모두 납부했어요.</p>}
      {dayCharges.filter(c=>!showUnpaid||!c.paid).map(c=><div key={date+':'+c.p.id} className="flex items-center justify-between flex-wrap gap-2 text-sm">
        <span className="font-semibold flex-1 min-w-[72px] break-all">{c.p.name}</span>
        <span className="tabular-nums">{clubWon(c.due)}{c.late>0 && <span className="block cc-note">지각비 {clubWon(c.late)} 포함</span>}</span>
        <ClubAction className={c.paid?'cc-btn':'cc-btn2'} aria-pressed={c.paid} onClick={()=>{if(!c.paid||window.confirm(c.p.name+' 선수의 입금 확인을 취소할까요?')) return ctx.setPaid(c.p.id,date,!c.paid);}}>
          {c.paid?'입금 완료':'미입금'}
        </ClubAction>
      </div>)}
    </div>
    {edit && <ClubLedgerEntry key={edit.key || 'new'} ctx={ctx} date={date} entry={edit.key?edit:null} finish={choose}/>}
    <div className="cc-box space-y-3">
      <div className="flex justify-between items-center flex-wrap gap-2"><h3 className="cc-title">{prefix} 거래 내역</h3>
        <button type="button" className="cc-btn" disabled={!!edit} onClick={()=>setEdit({})}>＋ 수입·지출 등록</button></div>
      <div className="cc-grid">
        <ClubField label="항목"><select className="cc-input" value={filter} onChange={e=>setFilter(e.target.value)}>
          {Array.from(new Set(['전체',...periodRows.map(r=>r.category)])).map(k=><option key={k}>{k}</option>)}
        </select></ClubField>
        <ClubField label="검색"><input className="cc-input" placeholder="날짜, 회원명, 메모" value={query} onChange={e=>setQuery(e.target.value)}/></ClubField>
      </div>
      <p className="cc-note">{selectedRows.length}건 · 검색 결과 수입 {clubWon(selectedRows.reduce((n,r)=>n+r.income,0))} / 지출 {clubWon(selectedRows.reduce((n,r)=>n+r.expense,0))}</p>
      <div className="max-h-[28rem] overflow-y-auto space-y-2">
        {selectedRows.map((r,i)=><div className="bg-slate-400/10 rounded-xl p-3 flex items-center flex-wrap gap-3 text-sm" key={r.entry?.key||i}>
          <div className="flex-1 min-w-[120px] break-all"><b>{r.category}</b> <span className="cc-note">{r.date}</span><p>{r.memo}</p></div>
          {r.due && !r.income ? <span className="text-amber-500">미수 {clubWon(r.due)}</span> : <b className={r.expense?'text-rose-500':'text-emerald-500'}>{r.expense?'-':'+'}{clubWon(r.expense||r.income)}</b>}
          {r.entry?.body.receipt && <ClubAction className="cc-btn2" onClick={()=>clubReceipt(r.entry.body.receipt)}>증빙</ClubAction>}
          <button type="button" className="cc-btn2" disabled={!!edit} onClick={()=>{if(r.entry)setEdit(r.entry);else {choose(r.date);feePanel.current?.scrollIntoView?.({block:'start',behavior:'smooth'});}}}>{r.entry?'수정':'경기 선택'}</button>
        </div>)}
      </div>
    </div>
  </>;
};
const ClubPublished = ({ctx})=>{
  const items=clubOrdered(ctx.list('published').filter(x=>x.key.startsWith('finance:')));
  return <div className="cc-box space-y-3">
    <h2 className="cc-title">공개 결산</h2>
    {!items.length && <p className="cc-note">아직 공개된 결산이 없어요.</p>}
    {items.map(({key,body:b})=><div key={key} className="space-y-2">
      <h3 className="font-bold text-sm">{b.period} <span className="cc-note">· {new Date(b.created).toLocaleDateString('ko-KR')} 게시</span></h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <ClubMetric label="수입" value={clubWon(b.income)}/><ClubMetric label="지출" value={clubWon(b.expense)}/>
        <ClubMetric label="순증감" value={clubWon(b.net)}/><ClubMetric label="기말 잔액" value={clubWon(b.balance)}/>
      </div>
    </div>)}
  </div>;
};

const clubOpenLoans = b => (b.loans || []).filter(l=>!l.returned);
const clubOut = b => clubOpenLoans(b).reduce((a,l)=>a+Number(l.qty),0);
const clubGearNew = ()=>({name:'',storage:'',owner:'',total:1,repair:0,condition:'양호',memo:'',loans:[]});
const ClubGearForm = ({ctx,item,done})=>{
  const [form,setForm]=useState(item?.body || clubGearNew);
  const save=async()=>{
    if(!form.name.trim() || !clubValid(form.total) || !clubValid(form.repair)) return alert('이름과 0개 이상의 정수 수량을 입력해 주세요.');
    if(Number(form.total)<Number(form.repair)+clubOut(form)) return alert('총 보유량보다 대여·사용 불가 수량 합이 큽니다.');
    if(await ctx.put('gear',item?.key||clubUid(),{...form,created:form.created||new Date().toISOString(),total:Number(form.total),repair:Number(form.repair)})) done();
  };
  return <div className="space-y-3">
    <div className="cc-grid">
      {[['name','용품명'],['total','총 보유량'],['repair','사용 불가 수량'],['owner','관리 담당자'],['storage','보관 장소'],['memo','구입·수리 메모']].map(([k,label])=><ClubField key={k} label={label}>
        <input className="cc-input" type={k==='total'||k==='repair'?'number':'text'} min={0} maxLength={120} value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}/>
      </ClubField>)}
      <ClubField label="상태"><select className="cc-input" value={form.condition} onChange={e=>setForm({...form,condition:e.target.value})}>
        {['양호','세탁 필요','보충 필요','수리 필요','교체 필요'].map(v=><option key={v}>{v}</option>)}
      </select></ClubField>
    </div>
    <div className="cc-row"><ClubAction onClick={save}>저장</ClubAction><button type="button" className="cc-btn2" onClick={done}>취소</button></div>
  </div>;
};
const ClubGearItem = ({ctx,item:{key,body:b}})=>{
  const [editing,setEditing]=useState(false);
  const [name,setName]=useState('');
  const [qty,setQty]=useState(1);
  const [due,setDue]=useState('');
  const [busy,setBusy]=useState(false);
  const out=clubOut(b), free=b.total-b.repair-out;
  const loans=b.loans||[],today=getTodayDateString();
  const lend=async()=>{
    if(!name.trim() || !clubValid(qty,1) || Number(qty)>free || (due && due<today)) return alert('대여자, 대여 가능 수량과 반납 예정일을 확인해 주세요.');
    const loan={id:clubUid(),name:name.trim(),qty:Number(qty),date:today,due,returned:''};
    setBusy(true);
    try {if(await ctx.put('gear',key,{...b,loans:[loan,...loans]})){setName('');setQty(1);setDue('');}}
    finally {setBusy(false);}
  };
  const giveBack=async loan=>{
    if(!window.confirm(loan.name+' 님이 대여한 '+loan.qty+'개를 모두 반납 처리할까요?')) return;
    setBusy(true);
    try{await ctx.put('gear',key,{...b,loans:loans.map(l=>l.id===loan.id?{...l,returned:today}:l)});}
    finally{setBusy(false);}
  };
  if(editing) return <div className="cc-box"><ClubGearForm ctx={ctx} item={{key,body:b}} done={()=>setEditing(false)}/></div>;
  return <div className="cc-box space-y-3">
    <div className="flex flex-wrap gap-2 justify-between items-center">
      <h3 className="cc-title break-all">{b.name}</h3>
      <span className={'font-semibold text-xs px-2.5 py-1 rounded-full '+(b.condition==='양호'?'bg-emerald-500/10 text-emerald-500':'bg-orange-500/10 text-orange-500')}>{b.condition}</span>
    </div>
    <p className="cc-note break-all">보관 {b.storage||'미정'} · 담당 {b.owner||'미정'}{b.memo?' · '+b.memo:''}</p>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
      <ClubMetric label="사용 가능" value={free+'개'} tone="text-blue-500"/>
      <ClubMetric label="대여 중" value={out+'개'}/><ClubMetric label="사용 불가" value={b.repair+'개'}/><ClubMetric label="총 보유" value={b.total+'개'}/>
    </div>
    {clubOpenLoans(b).map(l=><div key={l.id} className="cc-row">
      <p className="flex-1 text-sm break-all"><b>{l.name} · {l.qty}개</b><br/><span className="cc-note">{l.date} 대여　{l.due||'예정일 미정'}</span>
        {l.due && l.due<today && <strong className="text-rose-500"> 반납 지연</strong>}</p>
      <ClubAction className="cc-btn2" disabled={busy} onClick={()=>giveBack(l)}>반납 처리</ClubAction>
    </div>)}
    {free>0 && <details>
      <summary className="cursor-pointer font-semibold text-sm">＋ 대여 등록</summary>
      <div className="cc-grid mt-3 mb-2">
        <ClubField label="대여자"><input className="cc-input" value={name} maxLength={48} onChange={e=>setName(e.target.value)} list="cc-gear-names"/></ClubField>
        <ClubField label="수량"><input className="cc-input" value={qty} type="number" min={1} max={free} onChange={e=>setQty(e.target.value)}/></ClubField>
        <ClubField label="반납 예정일"><input className="cc-input" type="date" min={today} value={due} onChange={e=>setDue(e.target.value)}/></ClubField>
      </div>
      <ClubAction disabled={busy} onClick={lend}>대여 처리</ClubAction>
    </details>}
    {loans.some(l=>l.returned) && <details>
      <summary className="cursor-pointer text-sm font-medium">반납 이력</summary>
      {loans.filter(l=>l.returned).map(l=><p className="cc-note break-all" key={l.id}>{l.date} ~ {l.returned} · {l.name} · {l.qty}개</p>)}
    </details>}
    <div className="cc-row">
      <button type="button" className="cc-btn2" disabled={busy} onClick={()=>setEditing(true)}>재고·보관 정보 수정</button>
      {out===0 && <ClubAction disabled={busy} className="cc-btn2" onClick={()=>clubDelete(ctx,'gear',key,b.name+' 및 대여 이력')}>삭제</ClubAction>}
    </div>
  </div>;
};
const ClubGear = ({ctx})=>{
  const [add,setAdd]=useState(false);
  const [q,setQ]=useState('');
  const items=clubOrdered(ctx.list('gear'));
  const filtered=items.filter(({body:b})=>[b.name,b.owner,b.storage,b.condition,...clubOpenLoans(b).map(l=>l.name)].join(' ').includes(q.trim()));
  return <>
    <datalist id="cc-gear-names">{ctx.players.map(p=><option key={p.id} value={p.name}/>)}</datalist>
    <div className="cc-box space-y-3">
      <div className="flex items-center justify-between flex-wrap gap-3"><h2 className="cc-title">용품 {items.length}종 · 대여 {items.reduce((s,i)=>s+clubOut(i.body),0)}개</h2>
        <button type="button" className="cc-btn" onClick={()=>setAdd(!add)}>{add?'접기':'＋ 용품 추가'}</button></div>
      {add && <ClubGearForm ctx={ctx} done={()=>setAdd(false)}/>}
      <input className="cc-input" placeholder="용품, 담당자, 대여자, 보관 장소 검색" aria-label="용품 검색" value={q} onChange={e=>setQ(e.target.value)}/>
    </div>
    {!filtered.length && <p className="cc-box cc-note">표시할 용품이 없어요.</p>}
    {filtered.map(item=><ClubGearItem key={item.key+JSON.stringify(item.body)} ctx={ctx} item={item}/>)}
  </>;
};
const ClubHandover = ({ctx})=>{
  const [edit,setEdit]=useState(null);
  const [done,setDone]=useState(false);
  const [query,setQuery]=useState('');
  const notes=clubOrdered(ctx.list('handover'));
  const visible=notes.filter(({body:b})=>!!b.done===done && [b.text,b.owner,b.topic,b.date].join(' ').includes(query.trim()));
  const save=async()=>{
    if (!edit.text.trim()) return alert('전달할 내용을 작성해 주세요.');
    const {key,...body}=edit;
    if(await ctx.put('handover',key,{...body,text:body.text.trim()})){setEdit(null);setQuery('');setDone(body.done);}
  };
  return <>
    <div className="cc-box space-y-3">
      <h2 className="cc-title">운영진 인수인계</h2>
      <p className="cc-note">진행 중인 업무와 다음 담당자가 확인할 내용을 적어 주세요. 비밀번호나 계좌 인증 정보는 남기지 마세요.</p>
      <div className="cc-row">{[false,true].map(v=><button type="button" className={done===v?'cc-btn':'cc-btn2'} key={String(v)} onClick={()=>setDone(v)}>{v?'완료':'진행 중'} {notes.filter(s=>!!s.body.done===v).length}</button>)}
        <button type="button" className="cc-btn2" disabled={!!edit} onClick={()=>setEdit({...clubNewId(),text:'',topic:'경기 준비',owner:'',date:ctx.selectedDate,done:false})}>＋ 업무 추가</button></div>
      <input className="cc-input" placeholder="검색할 담당자 또는 내용" aria-label="인수인계 검색" value={query} onChange={e=>setQuery(e.target.value)}/>
    </div>
    {edit && <div className="cc-box space-y-3">
      <div className="cc-grid">
        <ClubField label="분류"><select className="cc-input" value={edit.topic} onChange={e=>setEdit({...edit,topic:e.target.value})}>
          {['경기 준비','구장 예약','장비','회원 관리','정산','기타'].map(v=><option key={v}>{v}</option>)}</select></ClubField>
        <ClubField label="담당자"><input className="cc-input" value={edit.owner} maxLength={60} onChange={e=>setEdit({...edit,owner:e.target.value})}/></ClubField>
        <ClubField label="기한"><input type="date" className="cc-input" value={edit.date||''} onChange={e=>setEdit({...edit,date:e.target.value})}/></ClubField>
      </div>
      <ClubField label="전달 사항"><textarea className="cc-input" rows={3} maxLength={1500} value={edit.text} onChange={e=>setEdit({...edit,text:e.target.value})}/></ClubField>
      <div className="cc-row"><ClubAction onClick={save}>저장</ClubAction><button type="button" className="cc-btn2" onClick={()=>setEdit(null)}>취소</button></div>
    </div>}
    {!visible.length && <p className="cc-box cc-note">표시할 인수인계가 없어요.</p>}
    {visible.map(({key,body:b})=><article key={key} className="cc-box space-y-2">
      <p className="text-sm font-bold break-all">{b.topic} · {b.owner||'담당 미정'} <span className={b.date && !done && b.date<getTodayDateString()?'text-rose-500':'cc-note'}>{b.date?'기한 '+b.date:'기한 없음'}</span></p>
      <p className="text-sm whitespace-pre-wrap break-words">{b.text}</p>
      <div className="cc-row">
        <ClubAction disabled={!!edit} onClick={()=>ctx.put('handover',key,{...b,done:!b.done})}>{done?'다시 열기':'완료 처리'}</ClubAction>
        <button type="button" className="cc-btn2" disabled={!!edit} onClick={()=>setEdit({...b,key})}>수정</button>
        {done && <ClubAction className="cc-btn2" disabled={!!edit} onClick={()=>clubDelete(ctx,'handover',key,'인수인계')}>삭제</ClubAction>}
      </div>
    </article>)}
  </>;
};

const clubVenueKey = name=>'ground-'+String(name).trim().normalize('NFKC').toLowerCase().replace(/\s+/g,'').replace(/:/g,'∶').slice(0,120);
const clubVenueFields={turf:'잔디',access:'접근성',parking:'주차',facility:'편의시설',price:'가격 만족도'};
const clubAverage = nums => nums.length ? nums.reduce((a,b)=>a+b,0)/nums.length : null;
const clubScores = reviews => {
  const valid = n => Number.isInteger(n) && n>=1 && n<=5;
  const fields = Object.keys(clubVenueFields).map(k=>[k,clubAverage(reviews.map(r=>r.body[k]).filter(valid))]);
  const byPerson = reviews.map(r=>clubAverage(Object.keys(clubVenueFields).map(k=>r.body[k]).filter(valid))).filter(n=>n!==null);
  return {fields,avg:clubAverage(byPerson),count:byPerson.length};
};
const clubGrounds = ctx=>{
  const index=new Map();
  const add = (key,name,detail) => {
    if(!index.has(key)) index.set(key,{key,name,detail,dates:[],next:[],visits:0});
    const g=index.get(key);
    if(detail && !g.detail) g.detail=detail;
    return g;
  };
  const visits = new Map();
  for(const r of ctx.records) if (clubBooked(r)) visits.set(r.date,(visits.get(r.date)||0)+1);
  for(const {key,body:b} of ctx.list('venue')){
    if(b.name) add(key,b.name,b.detail);
  }
  for(const s of [...ctx.schedules].sort((a,b)=>b.date.localeCompare(a.date))){
    const {mapQuery:name,detail}=parseMatchLocation(s.location);
    if (!name) continue;
    const g=add(clubVenueKey(name),name,detail);
    if (s.is_completed) {g.dates.push(s.date);g.visits+=visits.get(s.date)||0;}
    else if (s.date>=getTodayDateString()) g.next.unshift(s.date);
  }
  const allReviews=ctx.list('review');
  return [...index.values()].map(g=>{
    const reviews=allReviews.filter(v=>v.key.startsWith(g.key+':') && !v.key.slice(g.key.length+1).includes(':'));
    return {...g,reviews,...clubScores(reviews)};
  });
};
const ClubGroundEditor = ({ctx,place,done})=>{
  const [form,setForm]=useState({name:place?.name||'',detail:place?.detail||'',notes:'',price:'',...ctx.get('venue',place?.key||'-',{})});
  const save=async()=>{
    const name=form.name.trim();
    if(!name || name==='미정' || (form.price!==''&&!clubValid(form.price))) return alert('구장명과 대관료를 확인해 주세요.');
    const key=place?.key || clubVenueKey(name);
    if(!place && clubGrounds(ctx).some(g=>g.key===key)) return alert('이미 등록된 구장입니다. 해당 구장에서 정보를 수정해 주세요.');
    if(await ctx.put('venue',key,{...form,name})) done();
  };
  return <div className="space-y-2">
    <div className="cc-grid">
      <ClubField label="구장명 (경기 장소 첫 줄과 동일하게)"><input className="cc-input" maxLength={110} disabled={!!place} value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></ClubField>
      <ClubField label="통상 1회 대관료 (원, 선택)"><input className="cc-input" type="number" min={0} value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/></ClubField>
    </div>
    <ClubField label="주소·상세 위치"><textarea className="cc-input" rows={2} maxLength={300} value={form.detail} onChange={e=>setForm({...form,detail:e.target.value})}/></ClubField>
    <ClubField label="공개 안내"><textarea className="cc-input" rows={2} maxLength={500} placeholder="실내외 구분, 주차 시간, 샤워장 등" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></ClubField>
    <div className="cc-row"><ClubAction onClick={save}>구장 정보 저장</ClubAction>
      <button type="button" className="cc-btn2" onClick={done}>취소</button></div>
  </div>;
};
const ClubGroundReview = ({ctx,g,uid})=>{
  const key=g.key+':'+uid;
  const old=ctx.get('review',key,null);
  const [draft,setDraft]=useState(()=>Object.fromEntries(Object.keys(clubVenueFields).map(k=>[k,old?.[k] || ''])));
  const [comment,setComment]=useState(typeof old?.comment==='string'?old.comment:'');
  const save=async()=>{
    const scores=Object.fromEntries(Object.entries(draft).filter(([,n])=>n!=='').map(([k,n])=>[k,Number(n)]));
    if(!Object.keys(scores).length) return alert('평가할 수 있는 항목을 한 가지 이상 선택해 주세요.');
    await ctx.put('review',key,{...scores,comment:comment.trim(),created:new Date().toISOString()});
  };
  return <details>
    <summary className="cursor-pointer text-sm font-semibold">{old?'내 후기 수정':'이 구장 평가하기'}</summary>
    <p className="cc-note my-2">선수별로 한 번씩 공개 평가해요. 경험해 보지 못한 항목은 비워 두세요. 1점은 아쉬움, 5점은 매우 만족이에요.</p>
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
      {Object.entries(clubVenueFields).map(([k,label])=><ClubField key={k} label={label}>
        <select className="cc-input" value={draft[k]} onChange={e=>setDraft({...draft,[k]:e.target.value})}>
          <option value="">미평가</option>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n}점</option>)}
        </select>
      </ClubField>)}
    </div>
    <textarea aria-label="후기 내용" className="cc-input my-2" rows={2} maxLength={300} value={comment} placeholder="다른 회원에게 도움이 될 내용 (선택)" onChange={e=>setComment(e.target.value)}/>
    <div className="cc-row"><ClubAction onClick={save}>후기 저장</ClubAction>
      {old && <ClubAction className="cc-btn2" onClick={()=>clubDelete(ctx,'review',key,'내 후기')}>삭제</ClubAction>}</div>
  </details>;
};
const ClubGround = ({ctx,g})=>{
  const [editing,setEditing]=useState(false);
  const info=ctx.get('venue',g.key,{});
  const uid=clubId(ctx.me);
  const used=ctx.records.some(r=>String(r.player_id)===uid && g.dates.includes(r.date) && ['present','late'].includes(r.cc_status||'present'));
  return <article className="cc-box space-y-3">
    <div className="flex flex-wrap gap-2 items-start justify-between">
      <div className="flex-1 min-w-[140px] break-all">
        <h3 className="cc-title">{g.name}</h3>
        <p className="cc-note whitespace-pre-wrap">{g.detail}</p>
      </div>
      <span className="font-bold text-sm text-amber-500">{g.avg?'★ '+g.avg.toFixed(1)+' / 5 · '+g.count+'명':'아직 평가 없음'}</span>
    </div>
    {info.notes && <p className="text-sm whitespace-pre-wrap break-words">{info.notes}</p>}
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="p-2 bg-slate-400/10 rounded-xl">이용 {g.dates.length}회 · 누적 {g.visits}명</span>
      {g.dates[0] && <span className="p-2 bg-slate-400/10 rounded-xl">최근 {g.dates[0]}</span>}
      {g.next[0] && <span className="p-2 text-blue-500 bg-blue-500/10 rounded-xl">다음 {g.next[0]}</span>}
      {info.price!=='' && info.price!=null && <span>회당 {clubWon(info.price)}</span>}
    </div>
    {g.count>0 && <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
      {g.fields.map(([k,n])=><ClubMetric key={k} label={clubVenueFields[k]} value={n?n.toFixed(1):'—'}/>)}
    </div>}
    {g.reviews.some(v=>typeof v.body.comment==='string' && v.body.comment.trim()) && <details>
      <summary className="text-sm font-semibold cursor-pointer">회원 후기 보기</summary>
      {g.reviews.map(v=>typeof v.body.comment==='string' && v.body.comment.trim() && <p className="text-sm p-2 rounded-xl bg-slate-400/10 mt-2 break-words whitespace-pre-wrap" key={v.key}>{v.body.comment}</p>)}
    </details>}
    {uid && (used || ctx.get('review',g.key+':'+uid,null)) ? <ClubGroundReview key={uid+JSON.stringify(ctx.get('review',g.key+':'+uid,null))} ctx={ctx} g={g} uid={uid}/> : <p className="cc-note">경기 종료 후 실제 출전한 선수가 본인 인증을 마치면 후기를 남길 수 있어요.</p>}
    <div className="cc-row">
      <a className="cc-btn2" href={'https://map.naver.com/p/search/'+encodeURIComponent(g.name)} target="_blank" rel="noreferrer">지도 보기</a>
      {ctx.isAdmin && <button type="button" className="cc-btn2" onClick={()=>setEditing(!editing)}>구장 정보 수정</button>}
    </div>
    {ctx.isAdmin && editing && <ClubGroundEditor ctx={ctx} place={g} done={()=>setEditing(false)}/>}
  </article>;
};
const ClubVenues = ({ctx})=>{
  const [q,setQ]=useState('');
  const [sort,setSort]=useState('이용 횟수');
  const [add,setAdd]=useState(false);
  const places=clubGrounds(ctx).filter(g=>(g.name+' '+g.detail).includes(q.trim())).sort((a,b)=>
    (sort==='평점'?(b.avg||0)-(a.avg||0):sort==='최근 이용'?(b.dates[0]||'').localeCompare(a.dates[0]||''):b.dates.length-a.dates.length) || a.name.localeCompare(b.name,'ko'));
  return <>
    <div className="cc-box space-y-3">
      <h2 className="cc-title">구장 이용 기록과 후기</h2>
      <p className="cc-note">경기 장소 첫 줄의 구장명으로 집계해요. 종료한 경기만 이용 횟수에 포함하며 각 회원이 평가한 항목의 평균에 동일한 비중을 둡니다.</p>
      <div className="cc-grid">
        <ClubField label="구장 찾기"><input className="cc-input" value={q} placeholder="이름, 주소 검색" onChange={e=>setQ(e.target.value)}/></ClubField>
        <ClubField label="정렬"><select className="cc-input" value={sort} onChange={e=>setSort(e.target.value)}>{['이용 횟수','평점','최근 이용'].map(k=><option key={k}>{k}</option>)}</select></ClubField>
      </div>
      {ctx.isAdmin && (add?<ClubGroundEditor ctx={ctx} done={()=>{setAdd(false);setQ('');}}/>:<button type="button" className="cc-btn2" onClick={()=>setAdd(true)}>＋ 구장 직접 등록</button>)}
    </div>
    {!places.length && <p className="cc-box cc-note">표시할 구장이 없어요.</p>}
    {places.map(g=><ClubGround key={g.key} ctx={ctx} g={g}/>)}
  </>;
};
function ccClubTabs(ctx) {
  const staff=ctx.isAdmin||ctx.canFinance||ctx.canRecord;
  return [
    ['club','일정 조사',ClubSurveys], ['club:venue','구장 후기',ClubVenues],
    ...(ctx.canFinance?[['club:ledger','회계 장부',ClubFinance]]:[]),
    ...(staff?[['club:gear','용품 대여',ClubGear],['club:handover','인수인계',ClubHandover]]:[]),
    ['club:published','공개 결산',ClubPublished]
  ];
}
function CCClub({ctx,active='club'}){
  const tabs=ccClubTabs(ctx);
  const [key,,Panel]=tabs.find(t=>t[0]===active)||tabs[0];
  return <section className={'space-y-4 '+getTheme(ctx.darkMode).textTitle} aria-label="동아리 운영">
    <Panel ctx={ctx} key={key+':'+clubId(ctx.me)}/>
  </section>;
}

// ── 공유 전광판 · 라운드 · 친선전 ──────────────────────────────────────────
function ccPitchEmpty() {
  return {rounds: [], schedule: [], bibs: {}, live: null};
}
function ccPitchLegacy(date) {
  const b = ccPitchEmpty();
  try {
    for (const key of ['rounds', 'bibs', 'schedule']) {
      const data = JSON.parse(localStorage.getItem('chong2_'+key+'_'+date) || 'null');
      if (key === 'bibs' && data && typeof data === 'object') b.bibs = data;
      else if (key === 'schedule' && Array.isArray(data)) b.schedule = data;
      else if (key === 'rounds' && Array.isArray(data)) {
        b.rounds = data.map(r => ({...r, events: (r.events || []).map(e => ({...e, linked:false})), legacy:true}));
      }
    }
  } catch {}
  return b;
}
function useCCBoard(ctx) {
  const date = ctx.selectedDate;
  const lock = React.useRef(false);
  const [busy, setBusy] = useState(false);
  const [local, setLocal] = useState(null);
  useEffect(() => setLocal({date, data: ccPitchLegacy(date)}), [date]);
  const server = ctx.get('board', date, null);
  const legacy = !server && local?.date === date ? local.data : null;
  const state = {...ccPitchEmpty(), ...(server || legacy || {})};
  const pendingImport = !!legacy && (legacy.rounds.length || legacy.schedule.length || Object.keys(legacy.bibs).length);
  const save = async (next, refresh = false) => {
    if (!ctx.canRecord || lock.current) return false;
    if (pendingImport && !confirm('이 브라우저의 기존 대진·라운드·조끼 기록도 함께 공유할까요? 기존 골과 도움은 다시 더하지 않습니다.')) return false;
    lock.current = true;
    setBusy(true);
    try {
      const ok = await ctx.put('board', date, next);
      if (ok && refresh) await ctx.refresh();
      return ok;
    } finally {
      setBusy(false);
      lock.current = false;
    }
  };
  const cycle = n => {
    const color = getBibObj(state.bibs[n], n);
    const next = BIB_COLORS[(BIB_COLORS.indexOf(color) + 1) % BIB_COLORS.length];
    return save({...state, bibs: {...state.bibs, [n]: next.id}});
  };
  return {state, save, busy, cycle, pendingImport};
}
const ccPitchId = () => globalThis.crypto?.randomUUID?.() || (Date.now()+'-'+Math.random());
const ccPitchFormat = ms => formatTime(Math.floor(Math.max(0, ms)/1000));
// 하루의 모든 배정 팀을 함께 봅니다. 두 팀씩 대진이 바뀌어도 같은 인원으로 경기합니다.
function ccPitchPlan(ctx,pool,date,friendly,state) {
  const byId=new Map(ctx.players.map(p=>[String(p.id),p]));
  const callups=friendly?new Set((friendly.callups||[]).map(String)):null;
  const groups=new Map(),seen=new Set();
  for(const r of pool){
    if(r.date!==date || (r.cc_status && !ccActive(r)))continue;
    const id=String(r.player_id),p=byId.get(id);
    if(!p || seen.has(id) || (callups&&!callups.has(id)))continue;
    const team=callups?1:Number(r.team);
    if(!Number.isInteger(team)||team<1)continue;
    seen.add(id);
    if(!groups.has(team))groups.set(team,[]);
    groups.get(team).push({id,name:p.name,team});
  }
  // 친선전은 상대 팀의 명단이 없으므로 총총 소집 명단만 사용합니다.
  const ready=groups.size>=(friendly?1:2);
  const smallest=ready?Math.min(...Array.from(groups.values(),side=>side.length)):0;
  const choice=smallest>=7;
  const pick=Number(state.playersPerSide);
  const size=choice?([5,6].includes(pick)?pick:null):(smallest===6?6:5);
  return {groups,ready,smallest,choice,size};
}
function ccPitchRoster(plan,teamA,teamB){
  return [teamA,teamB].flatMap(n=>plan.groups.get(n)||[]);
}
function ccPitchPair(teams,friendly,state,pair){
  if(friendly)return [1,2];
  const proposed=pair||state.schedule[state.rounds.length];
  if(Array.isArray(proposed)){
    const a=Number(proposed[0]),b=Number(proposed[1]);
    if(a!==b&&teams.includes(a)&&teams.includes(b))return [a,b];
  }
  return [teams[0],teams[1]];
}
function ccPitchHasPlay(live){
  return !!(live?.started||live?.elapsed||live?.events?.length);
}
function ccPitchRosterChanged(old,fresh){
  if(old.length!==fresh.length)return true;
  const assigned=new Map(fresh.map(p=>[p.id,p.team]));
  return old.some(p=>assigned.get(p.id)!==p.team);
}
function ccPitchInit(ctx,pool,date,friendly,teams,state,pair,plan=ccPitchPlan(ctx,pool,date,friendly,state),draft=null) {
  const [teamA,teamB]=ccPitchPair(teams,friendly,state,pair);
  const roster=ccPitchRoster(plan,teamA,teamB).map(p=>({...p,ms:0,gkMs:0,active:false,gk:false}));
  const played=new Map();
  for(const r of state.rounds){
    for(const p of r.roster||[]){
      const key=String(p.id);
      played.set(key,(played.get(key)||0)+(Number(p.seconds)||0));
    }
  }
  // 준비 중 인원이 변경되면 지정한 골키퍼와 기존 선발을 우선 유지합니다.
  const prior=new Map((draft?.roster||[]).map(p=>[p.id,p]));
  const priority=p=>{
    const old=prior.get(p.id);
    return old?.team===p.team&&old.active?(old.gk?0:1):2;
  };
  for(const team of [teamA,teamB]){
    const starters=roster.filter(p=>p.team===team)
      .sort((a,b)=>priority(a)-priority(b)||(played.get(a.id)||0)-(played.get(b.id)||0))
      .slice(0,plan.size||0);
    for(const p of starters){p.active=true;p.gk=priority(p)===0;}
  }
  return {teamA,teamB,roster,sideSize:plan.size,events:[],span:draft?.span||state.period||900000,
    elapsed:0,started:0,away:friendly?.name||''};
}
function ccPitchCurrent(ctx,pool,date,friendly,teams,state,plan){
  const saved=state.live;
  if(!saved)return ccPitchInit(ctx,pool,date,friendly,teams,state,null,plan);
  // 득점·시간이 기록된 라운드는 옛 버전이거나 팀 구성이 바뀌어도 그대로 마칩니다.
  if(ccPitchHasPlay(saved)){
    if([5,6].includes(saved.sideSize))return saved;
    const hadSix=[saved.teamA,saved.teamB].some(n=>saved.roster.filter(p=>p.active&&p.team===n).length>=6);
    return {...saved,sideSize:hadSix?6:5};
  }
  const pair=ccPitchPair(teams,friendly,state,[saved.teamA,saved.teamB]);
  if(saved.sideSize===plan.size && saved.teamA===pair[0] && saved.teamB===pair[1] &&
     !ccPitchRosterChanged(saved.roster,ccPitchRoster(plan,...pair)))return saved;
  return ccPitchInit(ctx,pool,date,friendly,teams,state,pair,plan,saved);
}

// 스톱워치가 가동 중이면 마지막 변경 시각부터의 차이를 반영. 일시 정지·백그라운드 시간 이중 계산 방지.
function ccPitchAt(live, now) {
  if (!live.started) return live;
  const elapsed = Math.min(live.span, live.elapsed + Math.max(0, now-live.started));
  const delta = elapsed-live.elapsed;
  return {...live, elapsed, started: elapsed < live.span ? Math.max(now,live.started) : 0,
    roster: live.roster.map(p => p.active ? {...p, ms:p.ms+delta, gkMs:p.gkMs+(p.gk ? delta : 0)} : p)};
}
function ccPitchTally(match) {
  const count = (team) => match.events.filter(e => e.teamNo === team && e.type !== 'assist').length;
  return {...match, scoreA:count(match.teamA),scoreB:count(match.teamB),
    roster:match.roster.map(p => ({...p, seconds:Math.round(p.ms/1000), gkSeconds:Math.round(p.gkMs/1000),
      goals:match.events.filter(e => e.scorerId === p.id).length, assists:match.events.filter(e => e.assisterId === p.id).length}))};
}
function ccPitchStandings(rounds) {
  const result = {};
  for (const r of rounds) {
    for (const side of ['A','B']) {
      const teamNo=r['team'+side];
      const x = result[teamNo] ||= {teamNo,played:0,wins:0,losses:0,draws:0,gd:0,gf:0,points:0};
      const goals=r['score'+side], diff=goals-r[side==='A'?'scoreB':'scoreA'];
      x.played++; x.gf+=goals; x.gd+=diff;
      if (diff>0) { x.wins++; x.points+=3; }
      else if (diff===0) { x.draws++; x.points++; }
      else x.losses++;
    }
  }
  return Object.values(result).sort((a,b)=>b.points-a.points||b.gd-a.gd||b.gf-a.gf);
}
function ccPitchWhistle() {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    for (const [delay,span] of [[0,.2],[.3,.2],[.6,1]]) {
      const osc=ac.createOscillator(), vol=ac.createGain(), t=ac.currentTime+delay;
      osc.connect(vol); vol.connect(ac.destination); osc.frequency.value=2600;
      vol.gain.setValueAtTime(.12,t); vol.gain.linearRampToValueAtTime(0,t+span);
      osc.start(t); osc.stop(t+span);
    }
    setTimeout(()=>ac.close().catch(()=>{}),2100);
  } catch {}
}
// 기존 골에 도움을 붙일 때는 동일 이벤트를 수정합니다. 점수와 골은 그대로 두고 도움만 변경합니다.
function CCAssistDialog({edit,round,dark,busy,linked,demo,onClose,onSave}){
  const theme=getTheme(dark);
  const ref=React.useRef(null);
  useEffect(()=>{
    const dialog=ref.current;
    if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
    return ()=>dialog.close?.();
  },[]);
  const roster=(round?.roster||[]).filter(p=>p.team===edit.team);
  const name=p=>p.name+(roster.some(q=>p.id!==q.id&&p.name===q.name)?' #'+p.id:'');
  const player=id=>roster.find(p=>p.id===id);
  const byGoal=!!edit.goalId;
  const goals=(round?.events||[]).filter(e=>e.teamNo===edit.team&&e.type==='goal'&&e.id&&player(e.scorerId));
  const available=goals.filter(e=>!e.assisterId&&e.scorerId!==edit.assist);
  const [mode,setMode]=useState(byGoal?'edit':available.length?'attach':'new');
  const [goalId,setGoalId]=useState(edit.goalId||available[0]?.id||'');
  const [selected,setSelected]=useState('');
  const [assistId,setAssistId]=useState(edit.assist||'');
  const goal=byGoal?goals.find(e=>e.id===goalId):mode==='attach'?available.find(e=>e.id===goalId):null;
  const scorer=player(goal?.scorerId||selected);
  const assist=player(assistId);
  const valid=(byGoal?goal&&assistId!==(goal.assisterId||'')&&(!assistId||assist):assist?.active&&(mode==='new'?scorer?.active:mode==='single'||!!goal))&&(!scorer||assistId!==scorer.id);
  const useLinked=goal?goal.linked:linked;
  const title=byGoal?'도움 선수 수정':(assist?name(assist)+'의 도움':'도움 기록');
  return <dialog ref={ref} aria-label={title} data-cc-assist="" onCancel={e=>{e.preventDefault();if(!busy)onClose();}}
      style={{margin:'auto',padding:0,border:0,borderRadius:20,color:'inherit',background:'transparent',width:'min(406px,94vw)',maxHeight:'90dvh',overflowY:'auto'}}>
    <style>{'dialog[data-cc-assist]::backdrop{background:#06152899;backdrop-filter:blur(3px)}'}</style>
    <div className="cc-box space-y-3">
      <div className="cc-row justify-between"><h3 className="cc-title">{title}</h3>
        <button type="button" disabled={busy} className="cc-btn2" onClick={onClose}>닫기</button>
      </div>
      {byGoal?<p className="cc-note">{round?.round?round.round+'R':'현재 라운드'} · {goal?.time} · {scorer?name(scorer)+' 골':'기록이 변경되었어요.'}</p>:
        <div className="cc-row">
          {available.length>0&&<button type="button" className={mode==='attach'?'cc-btn':'cc-btn2'} aria-pressed={mode==='attach'} onClick={()=>setMode('attach')}>기존 골에 연결</button>}
          <button type="button" className={mode==='new'?'cc-btn':'cc-btn2'} aria-pressed={mode==='new'} onClick={()=>setMode('new')}>새 골과 함께</button>
          <button type="button" className={mode==='single'?'cc-btn':'cc-btn2'} aria-pressed={mode==='single'} onClick={()=>setMode('single')}>도움만</button>
        </div>}
      {mode==='attach'&&<label className="block">도움을 연결할 골
        <select className="cc-input w-full mt-1" value={goalId} onChange={e=>setGoalId(e.target.value)}>
          {available.map(e=><option key={e.id} value={e.id}>{goals.length-goals.indexOf(e)}번째 골 · {name(player(e.scorerId))} · {e.time}</option>)}
        </select>
      </label>}
      {mode==='new'&&<label className="block">득점 선수
        <select className="cc-input w-full mt-1" value={selected} onChange={e=>setSelected(e.target.value)}>
          <option value="">같은 팀의 득점 선수를 고르세요</option>
          {roster.filter(p=>p.active&&p.id!==assistId).map(p=><option key={p.id} value={p.id}>{name(p)}</option>)}
        </select>
      </label>}
      {byGoal&&<label className="block">도움 선수
        <select className="cc-input w-full mt-1" value={assistId} onChange={e=>setAssistId(e.target.value)}>
          <option value="">도움 없음</option>
          {roster.filter(p=>p.id!==goal?.scorerId).map(p=><option key={p.id} value={p.id}>{name(p)}</option>)}
        </select>
      </label>}
      <div className={theme.subcard+' p-3'}>
        {!!(scorer&&assist&&mode!=='single')&&<p className="font-bold text-sm mb-1">{name(assist)} 도움 → {name(scorer)} 골</p>}
        <p className="cc-note">{mode==='new'?'팀 점수와 골이 1씩 늘어나요. 이미 넣은 골은 경기 기록에서 도움만 수정하세요.':
          mode==='single'?'개인 도움만 기록해요. 득점자와 연결되지 않아 듀오 집계에서 빠져요.':
          '팀 점수와 득점 수는 그대로 유지돼요.'}</p>
        {(demo||!useLinked)&&<p className="cc-note">{demo?'연습 기록은 저장되지 않아요.':'개인 기록에 연동되지 않아 듀오 집계에서 빠져요.'}</p>}
      </div>
      <button type="button" className="cc-btn w-full" disabled={busy||!valid} onClick={()=>onSave({mode,goal,scorerId:scorer?.id||'',assistId})}>
        {mode==='new'?'골과 도움 저장 (+1점)':mode==='single'?'도움만 기록':!assistId?'도움 취소':byGoal?'도움 수정 저장':'도움 연결 저장'}
      </button>
    </div>
  </dialog>;
}


function CCPitchLog({round,remove,mutable,onAssist}) {
  return <div>{round.events.map((e,i)=>{
    const team=round.away?(e.teamNo===2?round.away:'총총 FC'):'TEAM '+e.teamNo;
    const goal=e.scorerName?e.scorerName+' 골':e.type==='assist'?'':'팀 득점';
    const line=e.assisterName&&e.scorerName?e.assisterName+' 도움 → '+goal:[goal,e.assisterName && e.assisterName+' 도움'].filter(Boolean).join(' · ');
    return <div key={e.id||i} className="flex items-center gap-3 text-xs border-b border-slate-400/15 py-2">
      <b className="tabular-nums">{e.time}</b>
      <div style={{flex:1,minWidth:0,overflowWrap:'anywhere'}}>
        <p className="cc-note">{team}</p>
        <b>{line}</b>{!e.linked&&(e.scorerName||e.assisterName)&&' (미연동)'}
        {mutable&&e.id&&e.scorerId&&e.type==='goal'&&
          <div><button type="button" className="text-blue-500 font-bold py-2" onClick={()=>onAssist(e)}>{e.assisterId?'도움 수정':'도움 추가'}</button></div>}
      </div>
      {mutable && <button type="button" className="text-rose-500 font-bold shrink-0 p-2" onClick={()=>remove(e.id)}>취소</button>}
    </div>;
  })}</div>;
}
function CCLiveBoard({ctx, pool, teams, board, standings}) {
  const date=ctx.selectedDate;
  const [demo, setDemo] = useState(null);
  const state=demo || board.state;
  const [picker, setPicker] = useState(null);
  const [assistEdit,setAssistEdit]=useState(null);
  const [linked, setLinked] = useState(true);
  const [swap, setSwap] = useState({});
  const [now, setNow] = useState(0);
  const [flash, setFlash] = useState('');
  const [friendlyInfo, setFriendlyInfo] = useState(false);
  const [panel,setPanel]=useState('');
  
  const canEdit=!!demo || ctx.canRecord;
  const busy=board.busy;
  const friendly=ctx.get('friendly',date,null);
  const plan=ccPitchPlan(ctx,pool,date,friendly,state);
  const raw=ccPitchCurrent(ctx,pool,date,friendly,teams,state,plan);
  const live=ccPitchTally(ccPitchAt(raw,now));
  const active=!!live.started;
  const staged=ccPitchHasPlay(raw);
  const needsPick=!staged && plan.choice && !plan.size;
  const mismatched=staged && (raw.sideSize!==plan.size ||
    ccPitchRosterChanged(raw.roster,ccPitchRoster(plan,raw.teamA,raw.teamB)));
  const rounds = state.rounds;
  const theme=getTheme(ctx.darkMode);
  const announce=(msg)=>setFlash(msg);
  const table=demo ? ccPitchStandings(rounds) : standings;
  const previousRemaining = React.useRef(null);
  const label = n => friendly ? (n===1 ? '총총 FC' : friendly.name) : 'TEAM '+n;
  const color = n => getBibObj(friendly ? (n===1 ? friendly.homeColor : friendly.awayColor) : state.bibs[n],n);
  const history = rounds.flatMap(r=>r.roster || []);
  const lastGK = new Set([live.teamA,live.teamB].flatMap(n => {
    const prev = rounds.slice().reverse().find(r=>r.teamA===n || r.teamB===n);
    return (prev?.roster || []).filter(p=>p.team===n && p.gkSeconds>0).map(p=>p.id);
  }));
  const total=(p,isGk=false)=>history.filter(h=>h.id===p.id).reduce((s,h)=>s+(isGk?h.gkSeconds:h.seconds)*1000,isGk?p.gkMs:p.ms);
  useEffect(()=>{
    if (!raw.started) {previousRemaining.current=null; return;}
    const update=()=>{
      const tick=Date.now();
      const left=raw.span-raw.elapsed-Math.max(0,tick-raw.started);
      if(left<=0 && previousRemaining.current>0 && canEdit) ccPitchWhistle();
      previousRemaining.current=left; setNow(tick);
    };
    update();
    const timer=setInterval(update,500);
    return ()=>clearInterval(timer);
  },[raw.started,raw.span,raw.elapsed,canEdit]);
  useEffect(()=>{if(!flash)return;const t=setTimeout(()=>setFlash(''),2800);return ()=>clearTimeout(t);},[flash]);
  const commit=async(next,msg='',stats=false)=>{
    if(!canEdit || busy || !date) return false;
    if(demo) setDemo(next);
    else if(!(await board.save(next,stats))) return false;
    if(msg) announce(msg);
    setNow(Date.now()); return true;
  };
  const change=(fn,msg,stats=false)=>{
    const x=ccPitchAt(raw,Date.now());
    return commit({...state,live:fn(x)},msg,stats);
  };
  const chooseSize=async size=>{
    if(!canEdit||busy||staged||!plan.choice||![5,6].includes(size)||plan.size===size)return;
    const next={...state,playersPerSide:size};
    next.live=ccPitchCurrent(ctx,pool,date,friendly,teams,next,ccPitchPlan(ctx,pool,date,friendly,next));
    if(await commit(next,(demo?'연습':'오늘 경기')+' · '+size+'대'+size+'로 설정했어요.')){
      setSwap({});setPicker(null);setAssistEdit(null);
    }
  };
  const drawPair=(pair,schedule=state.schedule)=>{
    if(staged || friendly) return;
    if(pair[0]===pair[1]) return alert('두 팀을 다르게 선택해주세요.');
    setSwap({});
    return commit({...state,schedule,live:ccPitchInit(ctx,pool,date,null,teams,state,pair)});
  };
  const changeSpan=(ms)=>{
    if(staged) return;
    const period=Math.max(60000, Math.min(7200000,ms));
    return commit({...state,period,live:{...raw,span:period}});
  };
  const score=async(teamNo, scorerId='', assisterId='', type='goal')=>{
    if (needsPick || (scorerId && scorerId===assisterId)) return;
    const lookup=id=>live.roster.find(p=>p.team===teamNo && p.id===id && p.active);
    if ((scorerId && !lookup(scorerId)) || (assisterId && !lookup(assisterId)) || ![live.teamA,live.teamB].includes(teamNo)) return alert('출전 명단이 변경되었어요. 다시 선택해주세요.');
    const e={id:ccPitchId(), teamNo, type, scorerId, assisterId, linked:!!(!demo && linked && (scorerId || assisterId)),
      scorerName:lookup(scorerId)?.name || '', assisterName:lookup(assisterId)?.name || ''};
    if(await change(x=>({...x,events:[{...e,time:ccPitchFormat(x.span-x.elapsed)},...x.events]}),type==='assist'?'도움 기록 완료':'득점 기록 완료',e.linked)){setPicker(null);setAssistEdit(null);}
  };
  // 같은 이벤트의 도움만 바꾸면 cc_board_delta가 개인 기록의 변경분만 반영합니다.
  const boardVersion=demo||ctx.entries.find(e=>e.kind==='board'&&e.key===String(date))?.version||0;
  const openAssist=(team,assist,goalId=null,roundId=null)=>setAssistEdit({team,assist,goalId,roundId,boardVersion});
  useEffect(()=>{
    if(assistEdit&&assistEdit.boardVersion!==boardVersion&&!busy){
      setAssistEdit(null);
      setFlash('전광판이 바뀌었어요. 최신 기록에서 다시 선택해 주세요.');
    }
  },[assistEdit,boardVersion,busy]);
  const saveAssist=async({mode,goal,scorerId,assistId})=>{
    if(!assistEdit||busy||!canEdit)return;
    const {team,goalId,roundId}=assistEdit;
    if(assistEdit.boardVersion!==boardVersion){
      setAssistEdit(null);return alert('전광판이 바뀌었어요. 최신 기록에서 다시 선택해 주세요.');
    }
    if(mode==='new'||mode==='single'){
      if(!assistId||(mode==='new'&&!scorerId))return;
      await score(team,mode==='new'?scorerId:'',assistId,mode==='new'?'goal':'assist');
      return;
    }
    const source=roundId?rounds.find(r=>r.id===roundId):raw;
    const event=source?.events?.find(e=>e.id===goal?.id);
    const helper=source?.roster?.find(p=>p.id===assistId&&p.team===team);
    if(!event||source.legacy||event.type!=='goal'||event.teamNo!==team||event.scorerId!==scorerId||!scorerId||
       assistId===scorerId||(assistId&&!helper)||(goalId?goalId!==event.id:!!event.assisterId))return;
    const update=r=>({...r,events:r.events.map(e=>e.id===event.id?{...e,assisterId:assistId,assisterName:helper?.name||''}:e)});
    const msg=assistId?'득점에 도움을 연결했어요.':'골은 그대로 두고 도움을 취소했어요.';
    const ok=roundId?await commit({...state,rounds:rounds.map(r=>r.id===roundId?ccPitchTally(update(r)):r)},msg,event.linked):
      await change(update,msg,event.linked);
    if(ok)setAssistEdit(null);
  };
  const removeEvent=(id)=>{
    const event=raw.events.find(e=>e.id===id);
    if(event) return change(x=>({...x,events:x.events.filter(e=>e.id!==id)}),'기록을 되돌렸어요.',event.linked);
  };
  const closeRound=async()=>{
    if(needsPick||busy)return;
    if(!confirm((live.elapsed===0?'타이머를 사용하지 않아 출전 시간이 없습니다. 개인 승률에는 반영되지 않아요. ':'')+'이 라운드를 저장하고 다음 라운드로 넘어갈까요?')) return;
    const x=ccPitchTally(ccPitchAt(raw,Date.now()));
    const saved={...x,id:ccPitchId(),started:0,round:rounds.length+1,duration:Math.round(x.elapsed/1000),savedAt:new Date().toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})};
    const next={...state, rounds:[...rounds,saved], live:null};
    next.live=ccPitchInit(ctx,pool,date,friendly,teams,next,state.schedule[rounds.length+1] || [x.teamA,x.teamB]);
    if(await commit(next,saved.round+'R 저장 완료')) setSwap({});
  };
  const editRound=(round,eventId)=>{
    if (!confirm((eventId?'해당 기록을 취소할까요?':'라운드 전체를 삭제할까요?')+(round.legacy?' 이전 버전의 개인 기록은 직접 수정해주세요.':' 연결된 골과 도움도 함께 취소돼요.'))) return;
    const revised=rounds.flatMap(r => r.id!==round.id ? [r] : eventId ? [ccPitchTally({...r,events:r.events.filter(e=>e.id!==eventId)})] : []);
    return commit({...state,rounds:revised.map((r,i)=>({...r,round:i+1}))},'수정 완료',true);
  };
  const sub=(outId,inId,team)=>{
    const out=raw.roster.find(p=>p.team===team && p.id===outId && p.active);
    const into=raw.roster.find(p=>p.team===team && p.id===inId && !p.active);
    if(!out || !into) return alert('교체할 두 선수를 다시 선택해주세요.');
    return change(x=>({...x, roster:x.roster.map(p=>p.id===out.id ? {...p,active:false,gk:false} : p.id===into.id ? {...p,active:true,gk:out.gk} : p)}),out.name+' → '+into.name+(out.gk?' · GK':''));
  };
  const keeper=(team,id)=>change(x=>({...x, roster:x.roster.map(p=>p.team===team?{...p,gk:p.active && p.id===id}:p)}));
  const toggle=id=>{
    const player=raw.roster.find(p=>p.id===id);
    if(!player||needsPick)return;
    if(!player.active&&raw.roster.filter(p=>p.team===player.team&&p.active).length>=raw.sideSize){
      announce('출전 인원이 가득 찼어요. 두 선수 교체를 이용하세요.');return;
    }
    return change(x=>({...x,roster:x.roster.map(p=>p.id===id?{...p,active:!p.active,gk:false}:p)}));
  };
  const reset=(full)=>{
    if(!confirm(full ? '이번 라운드의 시간과 득점·도움 기록을 취소하고 현재 명단을 다시 불러올까요?' : '이번 라운드의 득점과 도움만 모두 취소할까요?')) return;
    return commit({...state, live: full ? ccPitchInit(ctx,pool,date,friendly,teams,state,[raw.teamA,raw.teamB]) : {...raw,events:[]}},'초기화 완료',true);
  };
  const demoSwitch=()=>{
    if (demo && !confirm('기기 내 연습 기록을 지우고 공유 전광판으로 돌아갈까요?')) return;
    setDemo(demo ? null : ccPitchEmpty()); setPanel(''); setFriendlyInfo(false); setPicker(null); setSwap({});setFlash('');setNow(Date.now());
  };
  const [large,setLarge]=useState(false);
  const dialog=React.useRef(null);
  useEffect(()=>{
    if(!large) return;
    const box=dialog.current, old=document.body.style.overflow;
    document.body.style.overflow='hidden';
    if(box.showModal) box.showModal();
    else box.setAttribute('open','');
    return ()=>{box.close?.(); document.body.style.overflow=old;};
  },[large]);
  const done=live.elapsed>=live.span;
  const blocked=busy||needsPick;
  const sides=[live.teamA,live.teamB];
  const tabs=[
    ...(canEdit||!demo?[['settings',canEdit?'경기 설정':'친선전']]:[]),
    ['players',canEdit?'선수 교체':'출전 명단'],
    ...(!friendly && (canEdit||state.schedule.length)?[['pairs','대진표']]:[]),
    ['log','경기 기록']
  ];
  const scorePicker=picker && canEdit && <div className={theme.modalBackdrop+' z-[130]'}>
      <div className={theme.modalSheet+' text-left w-full max-w-md p-5 max-h-[90vh] overflow-auto'}>
        <h3 className="cc-title">{label(picker.team)} 득점</h3>
        {!demo && <p className="cc-note">{linked?'선수를 선택하면 개인 기록에도 반영됩니다.':'개인 기록 연동이 꺼져 있습니다.'}</p>}
        <div className="space-y-3 overflow-auto py-3">
          {['scorer','assist'].map(k=><label key={k} className="block font-bold text-sm">{k==='scorer'?'득점 선수':'도움 선수'}
            <select className="cc-input w-full mt-1" value={picker[k]} onChange={e=>setPicker({...picker,[k]:e.target.value,...(k==='scorer'&&picker.assist===e.target.value?{assist:''}:{})})}>
              <option value="">{k==='scorer'?'선수 선택':'도움 없음'}</option>
              {live.roster.filter(p=>p.active && p.team===picker.team && (k==='scorer'||p.id!==picker.scorer)).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>)}
          {picker.assist&&picker.scorer&&<p className={theme.subcard+' p-3 text-sm font-bold'}>
            {live.roster.find(p=>p.id===picker.assist)?.name} 도움 → {live.roster.find(p=>p.id===picker.scorer)?.name} 골
          </p>}
          <div className="cc-row">
            <button className="cc-btn2" disabled={busy} onClick={()=>setPicker(null)}>닫기</button>
            <button className="cc-btn2" disabled={busy} onClick={()=>score(picker.team)}>점수만 +1</button>
            <button className="cc-btn" disabled={busy||!picker.scorer} onClick={()=>score(picker.team,picker.scorer,picker.assist)}>기록 저장</button>
          </div>
        </div>
      </div>
    </div>;
  const display=<section data-scoreboard={large?'large':'normal'} className="cc-sb" aria-label="경기 전광판">
    <div className="cc-sb-top">
      <span>{demo?'연습 · ':friendly?'친선전 · ':''}{rounds.length+1}R{needsPick?' · 인원 미정':plan.ready||staged?' · '+live.sideSize+'대'+live.sideSize:''} · {active?'진행 중':done?'종료':live.elapsed?'일시정지':'준비'}</span>
      <button onClick={()=>setLarge(!large)} aria-label={large?'큰 화면 닫기':'전광판 크게 보기'}>
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d={large?'M4 4l12 12M16 4L4 16':'M3 8V3h5M12 3h5v5M3 12v5h5M12 17h5v-5'}/>
        </svg>{large?'닫기':'크게 보기'}
      </button>
    </div>
    <div className="cc-sb-center">
      <div data-clock="" role="timer" aria-label="남은 시간" className="cc-sb-time">{formatTime(Math.max(0,Math.ceil((live.span-live.elapsed)/1000)))}</div>
      <div className="cc-sb-grid" data-digits={String(Math.max(live.scoreA,live.scoreB)).length}>
        {sides.map((team,i)=>{
          const goal=live.events.find(e=>e.teamNo===team && e.type!=='assist');
          return <React.Fragment key={team}>
            <div className="cc-sb-team" style={{gridColumn:i+1}} title={label(team)+' · '+color(team).label}>
              <i aria-label={color(team).label+' 조끼'} role="img" style={{background:color(team).dot}}/>
              <span>{label(team)}</span>
            </div>
            <strong data-score-team={team} style={{gridColumn:i+1}} aria-label={label(team)+' '+(i?live.scoreB:live.scoreA)+'점'}>{i?live.scoreB:live.scoreA}</strong>
            {canEdit && <div className="cc-sb-step" style={{gridColumn:i+1}}>
              <button disabled={busy||!goal} onClick={()=>removeEvent(goal.id)} aria-label={label(team)+' 마지막 골 취소'}>−</button>
              <button disabled={blocked} onClick={()=>live.roster.some(p=>p.team===team && p.active)?setPicker({team,scorer:'',assist:''}):score(team)} aria-label={label(team)+' 득점'}>+</button>
            </div>}
          </React.Fragment>;
        })}
      </div>
    </div>
    {canEdit && <div className="cc-sb-actions">
      <button className="cc-sb-primary" disabled={done || blocked} onClick={()=>change(x=>({...x,started:x.started?0:Date.now()}))}>{active?'일시정지':done?'시간 종료':live.elapsed?'계속하기':'타이머 시작'}</button>
      {staged && <button disabled={busy} aria-label="연장 1분" onClick={()=>change(x=>({...x,span:x.span+60000}))}>+1분</button>}
      <button disabled={blocked} aria-label={rounds.length+1+'R 결과 저장 · 다음 라운드'} onClick={closeRound}>결과 저장</button>
    </div>}
    {large && <div className="cc-sb-message" role="status">{busy?'저장 중…':flash || (needsPick?'큰 화면을 닫고 오늘 경기 방식을 선택하세요.':'')}</div>}
  </section>;
  return <div className="space-y-4">
    <style>{`
      .cc-sb{box-sizing:border-box;container-type:inline-size;background:#0a172b;color:#f5f9ff;text-align:center;border-radius:22px;padding:6px clamp(12px,3vw,24px) 18px;font-weight:700;line-height:1.3;font-variant-numeric:tabular-nums}
      .cc-sb button{color:inherit;cursor:pointer;font:inherit;display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:42px;border-radius:11px}
      .cc-sb button:disabled{opacity:.37;cursor:default}
      .cc-sb button:focus-visible{outline:2px solid #68e7ce;outline-offset:3px}
      .cc-sb button:enabled:hover{filter:brightness(1.2)}
      .cc-sb-top{display:flex;align-items:center;justify-content:space-between;gap:6px;color:#b8c9df;font-size:13px}
      .cc-sb-time,.cc-sb-grid strong{font-family:Arial,sans-serif;letter-spacing:-.045em;font-weight:800;line-height:1}
      .cc-sb-time{color:#60e6cd;font-size:clamp(48px,17cqw,82px);margin:6px 0 22px}
      .cc-sb-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));row-gap:8px;align-items:center;position:relative}
      .cc-sb-grid:before{content:'';position:absolute;left:50%;height:88%;width:1px;background:#2b3a51}
      .cc-sb-team{grid-row:1;display:flex;align-items:center;justify-content:center;padding:0 6px;gap:.5em;font-size:clamp(14px,4.5cqw,21px);letter-spacing:.025em}
      .cc-sb-team i{width:.68em;height:.68em;border-radius:50%;flex:none;box-shadow:0 0 0 1px #ffffff40}
      .cc-sb-team span{overflow-wrap:anywhere;min-width:0}
      .cc-sb-grid strong{grid-row:2;font-size:clamp(58px,26cqw,136px)}
      .cc-sb-grid[data-digits="3"] strong{font-size:min(21cqw,120px)}
      .cc-sb-step{grid-row:3;display:flex;gap:8px;justify-content:center;margin-top:4px;font-size:24px}
      .cc-sb-step button{width:38%;max-width:68px;background:#22344e}
      .cc-sb-step button+button{background:#e9f1fc;color:#0c1c32}
      .cc-sb-actions{display:flex;justify-content:center;gap:6px;margin:20px auto 0;max-width:440px;font-size:clamp(12px,4cqw,15px)}
      .cc-sb-actions button{background:#243750;flex:1;white-space:nowrap;padding:0 4px}
      .cc-sb-actions button:nth-last-child(2):not(:first-child){flex:.55}
      .cc-sb-actions .cc-sb-primary{background:#60e6cd;color:#0a172b}
      .cc-sb-tabs{display:flex;border-bottom:1px solid #8496ad55}
      .cc-sb-tabs button{min-height:44px;flex:1;padding:0 2px;font-weight:700;font-size:clamp(12px,3.6vw,14px);border-bottom:3px solid transparent;white-space:nowrap}
      .cc-sb-tabs button[aria-expanded=true]{border-color:currentColor;color:${ctx.darkMode?'#76baff':'#1e55ba'}}
      .cc-sb-full{position:fixed;inset:0;z-index:9999;width:100%;height:100%;height:100dvh;max-width:none;max-height:none;margin:0!important;padding:0;border:0;background:#0a172b;color:inherit;overflow:auto}
      .cc-sb-full .cc-sb{display:flex;flex-direction:column;justify-content:space-between;min-height:100%;padding:max(5px,env(safe-area-inset-top)) max(4vw,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(4vw,env(safe-area-inset-left))}
      .cc-sb-full .cc-sb-time{font-size:min(25vw,18dvh);margin:0 0 4dvh}
      .cc-sb-full .cc-sb-grid strong{font-size:min(36vw,31dvh)}
      .cc-sb-full .cc-sb-grid[data-digits="3"] strong{font-size:min(24vw,29dvh)}
      .cc-sb-full .cc-sb-team{font-size:min(5vw,4.6dvh)}
      .cc-sb-full .cc-sb-actions{width:100%}
      .cc-sb-message{min-height:18px;color:#b8c9df;font-size:12px}
      @media (orientation:landscape) and (max-height:620px){
        .cc-sb-full .cc-sb-center{position:relative}
        .cc-sb-full .cc-sb-time{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:min(10vw,18dvh);margin:0}
        .cc-sb-full .cc-sb-grid{column-gap:36vw;row-gap:2px}
        .cc-sb-full .cc-sb-grid:before{display:none}
        .cc-sb-full .cc-sb-grid strong{font-size:min(19vw,29dvh)}
        .cc-sb-full .cc-sb-grid[data-digits="3"] strong{font-size:min(14vw,25dvh)}
        .cc-sb-full .cc-sb-actions{margin-top:6px}
      }
    `}</style>
    <div className="cc-row">
      <input type="date" aria-label="전광판 날짜" value={date} className="cc-input" style={{flex:'1 1 178px',maxWidth:'min(100%, 210px)'}} onChange={e=>{if(e.target.value && (!demo||confirm('연습을 종료하고 날짜를 변경할까요?')))ctx.setSelectedDate(e.target.value);}}/>
      <button className="cc-btn2" onClick={demoSwitch}>{demo?'공유 화면으로':'연습 모드'}</button>
    </div>
    {plan.choice&&!staged&&(canEdit||needsPick)&&<div className="cc-box" data-cc-size-choice=""
      style={{padding:'12px 15px',borderRadius:16,wordBreak:'keep-all'}}>
      <div className="cc-row justify-between">
        <span className="font-bold">{demo?'연습 경기 방식':'오늘 경기 방식'}</span>
        {canEdit&&<div className="cc-row" role="group" aria-label="팀별 출전 인원">
          {[5,6].map(size=><button type="button" data-cc-side-pick={size} key={size} disabled={busy}
            className={size===plan.size?'cc-btn':'cc-btn2'} style={{minWidth:66,minHeight:40}}
            aria-pressed={size===plan.size} onClick={()=>chooseSize(size)}>{size}대{size}</button>)}
        </div>}
      </div>
      <p className="cc-note mt-1">{!canEdit?'운영진이 경기 방식을 선택하면 선발 명단이 표시돼요.':
        needsPick?(friendly?'총총 소집 인원이 7명 이상이에요.':'모든 팀이 7명 이상이에요.')+' 경기 전에 팀별 출전 인원을 선택하세요.':
        '팀당 '+plan.size+'명이 출전해요. 다음 라운드에도 적용돼요.'}</p>
    </div>}
    {assistEdit&&canEdit&&<CCAssistDialog edit={assistEdit}
      round={assistEdit.roundId?rounds.find(r=>r.id===assistEdit.roundId):live} dark={ctx.darkMode}
      linked={linked} demo={demo} busy={busy} onClose={()=>setAssistEdit(null)} onSave={saveAssist}/>}
    {large?<dialog className="cc-sb-full" aria-label="전광판 크게 보기" ref={dialog} onCancel={e=>{e.preventDefault();if(picker)setPicker(null);else setLarge(false);}}>{display}{scorePicker}</dialog>:<>{display}{scorePicker}</>}
    <p aria-live="polite" className="cc-note">{busy?'저장 중…':flash || (demo?'연습 중입니다. 탭을 이동하면 연습 기록은 사라져요.':canEdit?'한 명만 조작해 주세요. '+(linked?'득점 선수를 선택하면 개인 기록에도 반영돼요.':'개인 기록 연동이 꺼져 있어요.'):'공유 전광판입니다. 연습 모드에서 직접 조작할 수 있어요.')}</p>
    {!demo && !!board.pendingImport && <p className="cc-note">이 기기에만 남은 이전 기록입니다. {ctx.canRecord && <button className="cc-btn2" onClick={()=>board.save(state)}>기존 기록 공유</button>}</p>}
    {mismatched&&canEdit&&<p className="cc-note">이번 라운드는 기존 명단으로 마쳐요. 다음 라운드부터 {plan.size?'새 명단과 출전 인원을 적용해요.':'5대5와 6대6 중에서 선택할 수 있어요.'}</p>}
    <div className="cc-sb-tabs" role="group" aria-label="전광판 세부 메뉴">
      {tabs.map(([key,title])=><button key={key} data-score-panel={key} aria-expanded={panel===key} onClick={()=>setPanel(panel===key?'':key)}>{title}</button>)}
    </div>
    {panel==='settings' && <>
      {canEdit && <div className="cc-box space-y-3">
        {!staged && <>
          {!friendly && <div className="cc-row">
            {sides.map((team,i)=><select key={i} className="cc-input" style={{flex:'1 1 85px'}} value={team} disabled={busy} aria-label={i?'오른쪽 팀':'왼쪽 팀'} onChange={e=>drawPair(i?[live.teamA,Number(e.target.value)]:[Number(e.target.value),live.teamB])}>
              {teams.map(n=><option key={n} value={n} disabled={n===(i?live.teamA:live.teamB)}>TEAM {n}</option>)}
            </select>)}
            <button className="cc-btn2" disabled={busy} onClick={()=>drawPair([live.teamB,live.teamA])}>좌우 교대</button>
          </div>}
          <fieldset disabled={busy} className="cc-row">
            {[-1,1,15].map(m=><button className="cc-btn2" key={m} onClick={()=>changeSpan(m===15?900000:live.span+m*60000)}>{m===15?'15분 설정':m===1?'+1분':'−1분'}</button>)}
          </fieldset>
        </>}
        {!demo && <label className="cc-row"><input type="checkbox" checked={linked} onChange={e=>setLinked(e.target.checked)}/>개인 기록에 골·도움 반영</label>}
        <p className="cc-note">같은 골에 득점·도움 선수를 함께 기록하면 경기 종료 후 선수 → 통계에서 최고의 듀오를 볼 수 있어요. 이미 넣은 골은 경기 기록에서 도움만 추가하세요.</p>
        <p className="cc-note">타이머를 시작하면 개인 출전 시간도 기록됩니다. 득점을 취소하면 연결된 개인 기록도 취소돼요.</p>
        <fieldset disabled={busy} className="cc-row">
          {live.events.length>0 && <button className="cc-btn2" onClick={()=>reset(false)}>점수 초기화</button>}
          <button className="cc-btn2" onClick={()=>reset(true)}>{staged?'라운드 초기화':'명단 다시 읽기'}</button>
          {!demo && <button className="cc-btn2" aria-expanded={friendlyInfo} onClick={()=>setFriendlyInfo(!friendlyInfo)}>친선전 설정</button>}
        </fieldset>
      </div>}
      {!demo && (!canEdit || friendlyInfo) && <CCFriendly ctx={ctx} pool={pool}/>}
    </>}
    {panel==='pairs' && <>
    {!friendly && (canEdit || state.schedule.length>0) && <div className="cc-box">
      <div className="cc-row">
        <h3 className="cc-title">풀리그 대진표</h3>
        {canEdit && <button className="cc-btn2" disabled={busy || staged} onClick={()=>{
          const pairs=generateRoundRobinSchedule(teams);
          if(pairs.length)drawPair(pairs[0],[...rounds.map(r=>[r.teamA,r.teamB]),...pairs]);
        }}>다음 대진 자동 생성</button>}
        {canEdit && state.schedule.length>0 && <button disabled={busy} className="cc-btn2" onClick={()=>commit({...state,schedule:[]})}>대진표 지우기</button>}
      </div>
      <div className="cc-row">{state.schedule.map((pair,i)=><button key={i} className={i===rounds.length?'cc-btn':'cc-btn2'} disabled={busy || staged || !canEdit || i<rounds.length} onClick={()=>{
        const schedule=state.schedule.slice();
        [schedule[i],schedule[rounds.length]]=[schedule[rounds.length],schedule[i]];
        drawPair(pair,schedule);
      }}>{i+1}R · {pair.join(' vs ')} {i<rounds.length?'✓':''}</button>)}</div>
      {staged && canEdit && <p className="cc-note">타이머 시작 또는 득점 후에는 대진을 잠급니다. 라운드 저장 후 다음 대진을 변경할 수 있어요.</p>}
    </div>}
    </>}
    {panel==='players' && <>
    {canEdit&&!needsPick&&<p className="cc-note">먼저 득점 선수의 +골을 누른 뒤 도움 선수의 +도움에서 기존 골에 연결하세요. 팀 점수는 한 번만 올라가요.</p>}
    <div className="grid gap-4 lg:grid-cols-2">
      {[live.teamA,live.teamB].map(n=>{
        if (friendly && n===2) return null;
        const side=live.roster.filter(p=>p.team===n);
        const field=side.filter(p=>p.active).sort((a,b)=>total(b)-total(a));
        const bench=side.filter(p=>!p.active).sort((a,b)=>total(a)-total(b));
        const currentGK=field.find(p=>p.gk);
        const eligible=field.filter(p=>ctx.get('profile',p.id,{})?.keeper!=='불가' && !p.gk);
        const nextGK=eligible.sort((a,b)=>Number(lastGK.has(a.id))-Number(lastGK.has(b.id)) || total(a,true)-total(b,true)
          || Number(ctx.get('profile',b.id,{})?.keeper==='선호')-Number(ctx.get('profile',a.id,{})?.keeper==='선호'))[0];
        const outgoing=field.find(p=>p.id===swap[n]?.outId) || field.find(p=>!p.gk) || field[0];
        const incoming=bench.find(p=>p.id===swap[n]?.inId) || bench[0];
        return <div className="cc-box min-w-0" data-cc-team={n} key={n}>
          <div className="cc-row">
            <h3 className="cc-title"><span style={{color:color(n).dot}}>●</span> {label(n)} · {side.length}명</h3>
            {!friendly && !demo && canEdit && <button disabled={busy} className="cc-btn2" onClick={()=>board.cycle(n)}>{color(n).label} 조끼 변경</button>}
          </div>
          {!side.length ? <p className="cc-note">{friendly?'친선전 설정에서 참가 명단을 먼저 선택하세요.':'팀/기록에서 팀을 배정하세요.'}</p> :
           needsPick?<div className="mt-2">
            <p className="text-sm leading-relaxed" style={{overflowWrap:'anywhere'}}>{side.map(p=>p.name).join(' · ')}</p>
            <p className="cc-note mt-1">{canEdit?'전광판 위에서 오늘 경기 방식을 선택하세요.':'출전 인원을 정하고 있어요.'}</p>
           </div>:<>
            <div className="cc-row mt-2 text-sm font-bold" data-cc-participation="">
              <span className={ctx.darkMode?'text-emerald-300':'text-emerald-700'}>출전 {field.length}명</span>
              <span>교체 {bench.length}명</span>
              {field.length<live.sideSize&&<span className={ctx.darkMode?'text-amber-300':'text-amber-700'}>{live.sideSize-field.length}명 부족</span>}
            </div>
            <p className="cc-note mt-1">시간은 이번 라운드 / 오늘 누적이에요. 누적 출전 시간이 짧은 선수부터 선발해요.</p>
            {canEdit && <fieldset disabled={busy} className="my-3 space-y-2">
              {bench.length>0 && field.length>0 && <div className={'p-3 min-w-0 '+theme.subcard}>
                <p className="text-xs font-bold">추천 교체 · {outgoing.name} → {incoming.name}</p>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <select className="cc-input" aria-label="교체 아웃" value={outgoing.id} onChange={e=>setSwap({...swap,[n]:{...swap[n],outId:e.target.value}})}>{field.map(p=><option key={p.id} value={p.id}>OUT · {p.name}</option>)}</select>
                  <select className="cc-input" aria-label="교체 투입" value={incoming.id} onChange={e=>setSwap({...swap,[n]:{...swap[n],inId:e.target.value}})}>{bench.map(p=><option key={p.id} value={p.id}>IN · {p.name}</option>)}</select>
                </div>
                <button className="cc-btn mt-2 w-full" onClick={()=>{
                  if(outgoing.gk && ctx.get('profile',incoming.id,{})?.keeper==='불가') return alert('다른 선수에게 골키퍼를 먼저 넘겨주세요.');
                  sub(outgoing.id,incoming.id,n);
                }}>두 선수 교체{outgoing.gk && ' · 골키퍼 인계'}</button>
                {field.length>=live.sideSize&&<p className="cc-note mt-1">출전 인원이 가득 차서 한 명씩 맞교대해요.</p>}
              </div>}
              <div className="cc-row">
                <select className="cc-input" aria-label={label(n)+' 골키퍼'} value={currentGK?.id || ''} onChange={e=>keeper(n,e.target.value)}>
                  <option value="">GK 미지정</option>
                  {field.map(p=><option key={p.id} value={p.id} disabled={ctx.get('profile',p.id,{})?.keeper==='불가'}>GK · {p.name}{lastGK.has(p.id)?' (직전 GK)':''}</option>)}
                </select>
                {nextGK && <button className="cc-btn2" onClick={()=>keeper(n,nextGK.id)}>추천 GK · {nextGK.name}{lastGK.has(nextGK.id)?' (연속)':''}</button>}
              </div>
              <p className="cc-note">GK 불가·현재 GK를 제외하고 직전 담당자와 누적 GK 시간이 많은 선수를 후순위로 추천합니다.</p>
            </fieldset>}
            {[...field,...bench].map(p=>{
              const record=pool.find(r=>r.date===date && String(r.player_id)===p.id);
              return <div key={p.id} data-cc-player={p.id} data-on-pitch={p.active?'yes':'no'}
                className="border-t border-slate-400/20 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold">{p.name} <span className={p.active?'text-emerald-500':'text-slate-400'}>{p.gk?'GK':p.active?'출전':'휴식'}</span></p>
                  <p className="text-xs font-semibold tabular-nums">{ccPitchFormat(p.ms)} / {ccPitchFormat(total(p))} · GK {ccPitchFormat(total(p,true))}</p>
                  <p className="cc-note">이번 R {p.goals}골 {p.assists}도움 · 휴식 {ccPitchFormat(live.elapsed-p.ms)} {!demo && <>· 오늘 {record?.goals||0}골 {record?.assists||0}도움</>}</p>
                </div>
                {canEdit && <fieldset disabled={blocked} className="flex flex-wrap gap-1">
                  {p.active && <><button className="cc-btn2" onClick={()=>score(n,p.id)}>+골</button>
                    <button className="cc-btn2" onClick={()=>openAssist(n,p.id)}>+도움</button></>}
                  <button className="cc-btn2" disabled={!p.active&&field.length>=live.sideSize}
                    title={!p.active&&field.length>=live.sideSize?'위의 두 선수 교체를 이용하세요.':undefined}
                    onClick={()=>toggle(p.id)}>{p.active?'빼기':'투입'}</button>
                </fieldset>}
              </div>;
            })}
          </>}
        </div>;
      })}
    </div>
    </>}
    {panel==='log' && <>
      {!live.events.length&&!rounds.length&&<p className="cc-note">아직 득점이나 저장한 라운드가 없어요.</p>}
    {live.events.length>0 && <div className="cc-box">
      <h3 className="cc-title">이번 라운드 · 득점과 도움</h3>
      {canEdit && <button className="cc-btn2" disabled={busy} onClick={()=>removeEvent(live.events[0].id)}>직전 기록 취소</button>}
      <CCPitchLog round={live} mutable={canEdit&&!busy} remove={removeEvent}
        onAssist={e=>openAssist(e.teamNo,e.assisterId,e.id)}/>
    </div>}
    {table.length>0 && <div className="cc-box">
      <h3 className="cc-title">라운드 승점표</h3>
      <p className="cc-note">승 3점 · 무 1점 · 패 0점, 동점 시 득실차와 다득점 순</p>
      {table.map((t,i)=><div key={t.teamNo} className="text-sm flex flex-wrap justify-between py-2 border-b border-slate-400/15 gap-2"><b>{i+1}. {label(t.teamNo)}</b><span>{t.wins}승 {t.draws}무 {t.losses}패 · 득실 {t.gd} · <b>{t.points}점</b></span></div>)}
    </div>}
    {history.length>0 && <CCPitchTime rounds={rounds} canExport={ctx.canRecord && !demo} date={date}/>}
    {rounds.length>0 && <div className="cc-box">
      <h3 className="cc-title">라운드 기록</h3>
      {rounds.map(r=><details key={r.id} className="text-sm py-2 border-b border-slate-400/15">
        <summary className="cursor-pointer py-1 font-bold">{r.round}R · {label(r.teamA)} {r.scoreA} : {r.scoreB} {label(r.teamB)}</summary>
        <CCPitchLog round={r} mutable={!r.legacy&&canEdit&&!busy} remove={id=>editRound(r,id)} onAssist={e=>openAssist(e.teamNo,e.assisterId,e.id,r.id)}/>
        <div className="cc-note">{(r.roster||[]).filter(p=>p.seconds>0).map(p=>label(p.team)+' '+p.name+' '+formatTime(p.seconds)).join(' · ')||'출전 시간 기록 없음'}</div>
        {canEdit && <button className="mt-2 text-rose-500 text-xs font-bold" disabled={busy} onClick={()=>editRound(r)}>이 라운드 삭제</button>}
      </details>)}
    </div>}
    </>}
  </div>;
}
const ccPitchPos = ['피보','아라','픽소','골레이로','올라운더'];
function ccPitchFriendlyTable(ctx) {
  const rows = [];
  for (const {key,body} of ctx.list('friendly')) {
    const rounds=ctx.get('board',key,{})?.rounds || [];
    if (!rounds.length) continue;
    const home=rounds.reduce((sum,r)=>sum+(r.teamA===1?r.scoreA:r.scoreB),0);
    const away=rounds.reduce((sum,r)=>sum+(r.teamA===2?r.scoreA:r.scoreB),0);
    rows.push({key,...body,home,away,total:rounds.length,result:home>away?'승':home<away?'패':'무'});
  }
  return rows.sort((a,b)=>b.key.localeCompare(a.key));
}
function ccPitchFriendlyImage(date, info, result) {
  const c=document.createElement('canvas'); c.width=1080; c.height=1350;
  const x=c.getContext('2d');
  const gx=x.createLinearGradient(0,0,900,1200);
  const home=getBibObj(info.homeColor,1),away=getBibObj(info.awayColor,2);
  gx.addColorStop(0,'#091d30'); gx.addColorStop(1,'#102b3e'); x.fillStyle=gx;
  x.fillRect(0,0,1080,1350);x.fillStyle=home.dot;x.fillRect(0,0,540,20);
  x.fillStyle=away.dot;x.fillRect(540,0,540,20);
  const text=(str,y,size,color='#f8fafc',cx=540,width=940)=>{
    x.font='900 '+size+'px "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';x.fillStyle=color;x.textAlign='center';
    x.fillText(String(str),cx,y,width);
  };
  text('CHONGCHONG FC    /    FRIENDLY',140,37,'#67e8f9');
  text(result?'친선전 결과':'친선 경기',303,103);
  text(date,398,49,'#a7bbd1');
  x.strokeStyle='#36536c';x.lineWidth=3;x.strokeRect(70,488,940,524);
  x.beginPath();x.moveTo(540,488);x.lineTo(540,1012);x.stroke();
  x.beginPath();x.arc(540,750,137,0,Math.PI*2);x.stroke();
  text('총총 FC',633,63,'#fff',309,403);text(info.name,633,63,'#fff',775,403);
  text(result?result.home:'HOME',831,result?165:65,'#fff',309,414);
  text(result?result.away:'AWAY',831,result?165:65,'#fff',775,414);
  text(home.label,955,39,'#a7bbd1',309);text(away.label,955,39,'#a7bbd1',775);
  text(result?result.total+'라운드 합산  ·  '+result.result:'함께 뛰는 친선전',1138,48,'#67e8f9');
  text('총총 FC',1255,42);
  const link=document.createElement('a');link.href=c.toDataURL('image/png');link.download='총총FC_친선전_'+date+'.png';link.click();
}
function CCFriendly({ctx,pool=ctx.pool}) {
  const date=ctx.selectedDate;
  const saved=ctx.get('friendly',date,null);
  const board=ctx.get('board',date,{});
  const frozen=board.rounds?.length>0 || !!(board.live?.started || board.live?.elapsed || board.live?.events?.length);
  const [draft,setDraft]=useState(null);
  const [busy,setBusy]=useState(false);
  const [opponent,setOpponent]=useState('');
  const [base,setBase]=useState(null);
  const roster = pool.filter(r=>r.date===date).map(r=>ctx.players.find(p=>String(p.id)===String(r.player_id))).filter(Boolean);
  const position=p=>ctx.get('profile',String(p.id),{})?.position || '올라운더';
  const init=()=>saved || {name:'',homeColor:'blue',awayColor:'red',callups:roster.map(p=>String(p.id)),limits:{}};
  const form=draft || init();
  const picks=roster.filter(p=>form.callups.includes(String(p.id)));
  const table=ccPitchFriendlyTable(ctx);
  const viewed=opponent ? table.filter(r=>r.name===opponent) : table;
  const now=table.find(r=>r.key===date);
  const update=patch=>setDraft({...form,...patch});
  const edit=()=>{setDraft(init());setBase(JSON.stringify(saved));};
  const finish=async(remove=false)=>{
    if (!date || busy || !ctx.canRecord || frozen) return;
    if (JSON.stringify(saved)!==(base??JSON.stringify(saved))) return alert('다른 담당자가 변경했어요. 편집을 취소한 뒤 다시 열어주세요.');
    if(!remove) {
      if(!form.name.trim())return alert('상대 학교나 팀 이름을 입력하세요.');
      if(form.homeColor===form.awayColor)return alert('다른 유니폼 색을 지정하세요.');
      if(!picks.length)return alert('총총 참가자 중 최소 한 명을 선택하세요.');
      for(const pos of ccPitchPos) {
        const limit=Number(form.limits?.[pos] || 0);
        if(!Number.isInteger(limit)||limit<0||limit>100) return alert('정원은 0~100 사이 정수로 설정하세요.');
        if(limit && picks.filter(p=>position(p)===pos).length>limit)return alert(pos+' 선발 인원이 정원을 초과했어요.');
      }
    }
    if(!confirm(remove?'친선전 설정을 삭제하고 자체 경기로 돌아갈까요?':'선발 명단과 상대 팀을 저장하고 친선전 모드로 설정할까요?'))return;
    setBusy(true);
    try {
      if (board.live || board.schedule?.length) {
        if (!await ctx.put('board',date,{...board,live:null,schedule:[]})) return;
      }
      const ok=remove ? await ctx.del('friendly',date) : await ctx.put('friendly',date,{...form,name:form.name.trim(),callups:picks.map(p=>String(p.id))});
      if(ok){setDraft(null);setBase(null);}
    } finally{setBusy(false);}
  };
  const download=()=>{
    const lib=window.XLSX;
    if(!lib) return alert('엑셀 모듈이 아직 준비되지 않았어요. 인터넷 연결을 확인하고 다시 시도해주세요.');
    const wb=lib.utils.book_new();
    const list=saved.callups.map((id,i)=>{
      const p=ctx.players.find(p=>String(p.id)===id);
      const item=pool.find(r=>r.date===date&&String(r.player_id)===id);
      return {'순번':i+1,'경기일':date,'상대':saved.name,'성명':p?.name || '이전 회원','성별':p?.gender||'','포지션':p?position(p):'','신청 상태':item?'참가':'명단 재확인'};
    });
    const sheet=lib.utils.json_to_sheet(list); sheet['!cols']=[8,16,26,16,10,16,18].map(wch=>({wch}));
    lib.utils.book_append_sheet(wb,sheet,'친선전 명단');lib.writeFile(wb,'총총FC_친선전_명단_'+date+'.xlsx');
  };
  return <div className="cc-box">
    <div className="cc-row">
      <h3 className="cc-title">외부 친선전</h3>
      {ctx.canRecord && !draft && !frozen && <button className="cc-btn2" onClick={edit}>{saved?'선발 명단 수정':'친선전 등록'}</button>}
      {saved && !draft && <><button className="cc-btn2" onClick={()=>ccPitchFriendlyImage(date,saved,now)}>{now?'결과':'경기 안내'} 카드 PNG</button>
        {ctx.canRecord && <button className="cc-btn2" onClick={download}>명단 엑셀</button>}</>}
    </div>
    {saved && !draft && <>
      <p className="font-bold">총총 FC ({getBibObj(saved.homeColor,1).label}) {now?now.home+' : '+now.away:'vs'} {saved.name} ({getBibObj(saved.awayColor,2).label})</p>
      <p className="cc-note">{picks.length}명 선발 · {picks.map(p=>p.name).join(', ')}{picks.length!==saved.callups.length && ' · 신청 변동 있음. 명단을 확인해주세요.'}</p>
      <p className="cc-note">전광판에서 총총 선수 기록과 상대 득점을 입력하세요. 저장한 라운드의 점수를 합산합니다.</p>
    </>}
    {!saved && !draft && <p className="cc-note">선택한 날짜는 자체 경기입니다. 친선전으로 설정하면 총총 FC와 상대 팀의 경기로 전광판이 바뀝니다.</p>}
    {frozen && ctx.canRecord && <p className="cc-note">기록이 시작된 날짜는 경기 유형과 선발 명단이 잠깁니다.</p>}
    {draft && frozen && <button className="cc-btn2" onClick={()=>setDraft(null)}>편집 닫기</button>}
    {draft && ctx.canRecord && <fieldset disabled={busy || frozen} className="space-y-3">
      <label className="block text-sm font-bold">상대 팀<input className="cc-input w-full" value={form.name} maxLength={60} placeholder="OO대학교" onChange={e=>update({name:e.target.value})}/></label>
      <div className="grid grid-cols-2 gap-2">
        {['homeColor','awayColor'].map(k=><label className="text-xs font-semibold" key={k}>{k==='homeColor'?'총총 유니폼':'상대 유니폼'}
          <select className="cc-input w-full" value={form[k]} onChange={e=>update({[k]:e.target.value})}>{BIB_COLORS.map(b=><option value={b.id} key={b.id}>{b.label}</option>)}</select></label>)}
      </div>
      <p className="cc-note">참석 신청자 중 선발할 인원을 정하세요. 각 포지션의 정원 0은 제한 없음입니다. 선발 명단은 투표와 별도로 관리하며 전광판의 기존 대진표는 초기화됩니다.</p>
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
        {ccPitchPos.map(pos=><label className="text-xs font-bold" key={pos}>{pos} · {picks.filter(p=>position(p)===pos).length}명
          <input type="number" min="0" max="100" className="cc-input w-full" value={form.limits?.[pos]??0} onChange={e=>update({limits:{...form.limits,[pos]:e.target.value}})}/></label>)}
      </div>
      <div className="cc-row"><b className="text-sm">선발 {picks.length}명</b>
        <button className="cc-btn2" onClick={()=>update({callups:roster.map(p=>String(p.id))})}>전체 선택</button>
        <button className="cc-btn2" onClick={()=>update({callups:[]})}>전체 해제</button></div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {roster.map(p=>{
          const id=String(p.id);
          return <label className="text-sm py-1" key={id}><input type="checkbox" checked={form.callups.includes(id)} onChange={e=>update({callups:e.target.checked?[...form.callups,id]:form.callups.filter(k=>k!==id)})}/> {p.name} · {position(p)}</label>;
        })}
      </div>
      {!roster.length && <p className="cc-note">먼저 이 날짜에 경기 일정을 등록하고 투표를 받아주세요.</p>}
      <div className="cc-row"><button className="cc-btn" onClick={()=>finish(false)}>저장</button>
        <button className="cc-btn2" onClick={()=>setDraft(null)}>취소</button>
        {saved && <button className="cc-btn2" onClick={()=>finish(true)}>자체 경기로 전환</button>}</div>
    </fieldset>}
    {table.length>0 && <div className="border-t border-slate-400/20 mt-3 pt-3">
      <div className="cc-row">
        <select aria-label="상대 학교별 전적" className="cc-input" value={opponent} onChange={e=>setOpponent(e.target.value)}>
          <option value="">전체 상대 전적</option>{[...new Set(table.map(r=>r.name))].map(name=><option key={name}>{name}</option>)}
        </select>
        <b className="text-sm">{['승','무','패'].map(w=>viewed.filter(r=>r.result===w).length+w).join(' ')} · 승률 {(viewed.filter(r=>r.result==='승').length*100/Math.max(1,viewed.length)).toFixed(1)}%</b>
      </div>
      <p className="cc-note">저장된 라운드의 날짜별 합계 · 득점 {viewed.reduce((n,r)=>n+r.home,0)} / 실점 {viewed.reduce((n,r)=>n+r.away,0)}</p>
      {viewed.map(r=><button className="py-2 block text-sm font-semibold text-left" key={r.key} onClick={()=>ctx.setSelectedDate(r.key)}>{r.key} · {r.name} · {r.home} : {r.away} ({r.result})</button>)}
    </div>}
  </div>;
}
function ccPitchResults(documents, id) {
  const all = documents.flatMap(({key,body})=>(body.rounds||[]).map(r=>({...r,date:key})))
    .sort((a,b)=>a.date.localeCompare(b.date)||a.round-b.round);
  const partners=new Map(), rivals=new Map();
  let wins=0, draws=0, losses=0, streak=0, best=0, seconds=0,gk=0, goals=0, assists=0, gd=0;
  const results=[];
  for(const round of all){
    const roster=(round.roster||[]).filter(p=>p.seconds>0);
    const own=roster.find(p=>p.id===id);
    if(!own)continue;
    seconds+=own.seconds;gk+=own.gkSeconds;goals+=own.goals;assists+=own.assists;
    const diff=(round.scoreA-round.scoreB)*(own.team===round.teamA ? 1:-1);
    gd+=diff;
    if(diff>0){wins++;streak++;best=Math.max(streak,best);}
    else{streak=0;if(diff===0)draws++;else losses++;}
    results.push({date:round.date,round:round.round,seconds:own.seconds,diff});
    for(const p of roster){
      if(p.id===id)continue;
      const peers=p.team===own.team ? partners : rivals;
      const row=peers.get(p.id)||{id:p.id,name:p.name,games:0,wins:0,losses:0};
      row.games++; if(diff>0)row.wins++;if(diff<0)row.losses++;
      peers.set(p.id,row);
    }
  }
  const rank=(rows,key)=>[...rows.values()].sort((a,b)=>b[key]/b.games-a[key]/a.games || b.games-a.games);
  return {wins,draws,losses,gd,best,seconds,gk,goals,assists,results,partners:rank(partners,'wins'),rivals:rank(rivals,'losses')};
}
function CCPitch({ctx,pool=ctx.pool}) {
  const [pid,setPid]=useState('');
  const [scope,setScope]=useState('');
  const [minimum,setMinimum]=useState(2);
  const documents=ctx.list('board');
  const filtered=documents.filter(r=>scope==='' || (scope==='friendly' ? !!ctx.get('friendly',r.key,null):scope==='day' ? r.key===ctx.selectedDate : !ctx.get('friendly',r.key,null)));
  const members=ctx.players.slice().sort((a,b)=>a.name.localeCompare(b.name,'ko'));
  const who=pid || String(ctx.me?.id || members[0]?.id || '');
  const s=ccPitchResults(filtered,who);
  const count=s.results.length;
  const per10=n=>(n*600/Math.max(1,s.seconds)).toFixed(2);
  return <div className="space-y-4">
    <div className="cc-box">
      <div className="cc-row">
        <input type="date" className="cc-input" aria-label="경기 날짜" value={ctx.selectedDate} onChange={e=>e.target.value&&ctx.setSelectedDate(e.target.value)}/>
        <button className="cc-btn" onClick={()=>ctx.navigate('live_board')}>전광판 열기</button>
      </div>
    </div>
    <CCFriendly key={ctx.selectedDate} ctx={ctx} pool={pool}/>
    <div className="cc-box">
      <div className="cc-row">
        <h3 className="cc-title">선수별 라운드 분석</h3>
        <select className="cc-input" aria-label="분석할 선수" value={who} onChange={e=>setPid(e.target.value)}>{members.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <select className="cc-input" aria-label="경기 범위" value={scope} onChange={e=>setScope(e.target.value)}>
          <option value="">전체 경기</option><option value="day">선택한 날짜</option><option value="internal">자체 경기</option><option value="friendly">친선전</option>
        </select>
      </div>
      <p className="cc-note">타이머로 출전 시간이 기록된 라운드만 집계해요. 득실은 출전한 라운드 전체 점수 기준이고 개인 기록은 전광판에 지정한 득점·도움만 포함합니다.</p>
      {count?<><div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-3">
        {[['승률 · '+count+'R',(s.wins*100/count).toFixed(1)+'%'],['승무패',s.wins+'승 '+s.draws+'무 '+s.losses+'패'],['최다 연승 · 득실차',s.best+'승 · '+(s.gd>0?'+':'')+s.gd],['출전 / GK (분:초)',formatTime(s.seconds)+' / '+formatTime(s.gk)],['10분당 득점',per10(s.goals)],['10분당 도움',per10(s.assists)]].map(([title,value])=><div key={title} className={getTheme(ctx.darkMode).subcard+' p-3'}><span className="cc-note">{title}</span><p className="font-extrabold tabular-nums text-sm sm:text-lg">{value}</p></div>)}
      </div>
      <div className="cc-row mt-4">
        <select className="cc-input" aria-label="조합 최소 경기 수" value={minimum} onChange={e=>setMinimum(Number(e.target.value))}>{[1,2,3,5,10].map(n=><option key={n} value={n}>{n}라운드 이상</option>)}</select>
      </div>
      <div className="grid sm:grid-cols-2 gap-3 mt-3">
        {[[s.partners,'함께할 때의 승률','wins'],[s.rivals,'상대로 만났을 때의 패율','losses']].map(([list,title,key])=><div key={key}>
          <h4 className="font-bold text-sm">{title}</h4>
          {!list.some(p=>p.games>=minimum) && <p className="cc-note">이 조건에 맞는 조합이 없습니다.</p>}
          {list.filter(p=>p.games>=minimum).slice(0,5).map(p=><div key={p.id} className="flex flex-wrap justify-between py-2 text-sm">
            <span>{p.name} · {p.games}R</span><b>{(p[key]*100/p.games).toFixed(1)}%</b></div>)}
        </div>)}
      </div></>:<p className="cc-note">이 선수의 출전 시간이 저장된 라운드가 없습니다.</p>}
    </div>
  </div>;
}
function CCPitchTime({rounds,canExport,date}) {
  const rows = new Map();
  const detail = [];
  for (const r of rounds) for (const p of r.roster || []) {
    const row = rows.get(p.id) || {id:p.id, name:p.name, played:0, seconds:0, keeper:0, goals:0, assists:0};
    if (p.seconds > 0) row.played++;
    row.seconds+=p.seconds; row.keeper+=p.gkSeconds;
    row.goals+=p.goals;row.assists+=p.assists;
    rows.set(p.id,row);
    detail.push({'경기 날짜':date,'라운드':r.round,'팀':p.team,'이름':p.name,'출전(초)':p.seconds,'GK(초)':p.gkSeconds,
      '휴식(초)':Math.max(0,r.duration-p.seconds),'골':p.goals,'도움':p.assists});
  }
  const summary = [...rows.values()].sort((a,b)=>a.seconds-b.seconds || a.name.localeCompare(b.name,'ko'));
  const download=()=>{
    const lib=window.XLSX;
    if(!lib)return alert('엑셀 모듈을 불러오지 못했어요. 인터넷 연결을 확인해주세요.');
    const wb=lib.utils.book_new();
    const totals=summary.map(p=>({'이름':p.name,'출전 라운드':p.played,'출전(초)':p.seconds,'GK(초)':p.keeper,'골':p.goals,'도움':p.assists,
      '10분당 골':p.seconds ? Number((600*p.goals/p.seconds).toFixed(2)) : null,
      '10분당 도움':p.seconds ? Number((600*p.assists/p.seconds).toFixed(2)) : null}));
    for (const [name,items] of [['당일 합계',totals],['라운드별 시간',detail]]) {
      const ws=lib.utils.json_to_sheet(items);
      ws['!cols']=Object.keys(items[0]).map(()=>({wch:16}));
      lib.utils.book_append_sheet(wb,ws,name);
    }
    lib.writeFile(wb,'총총FC_출전시간_'+date+'.xlsx');
  };
  return <details className="cc-box">
    <summary className="cc-title">오늘의 출전 시간 · {summary.length}명</summary>
    <p className="cc-note">저장한 라운드의 전광판 기록 기준 · 출전 시간이 짧은 순서입니다.</p>
    {canExport && <button className="cc-btn2 my-2" onClick={download}>라운드별 시간 엑셀</button>}
    {summary.map(p=><div key={p.id} className="flex gap-2 flex-wrap justify-between py-2 border-t border-slate-400/15 text-xs tabular-nums">
      <b>{p.name} · {p.played}R</b><span>{formatTime(p.seconds)} · GK {formatTime(p.keeper)}</span>
      <span>{p.goals}골 {p.assists}도움</span>
    </div>)}
  </details>;
}

// 총총 FC · 경기별 투표와 선수 리포트. 공개 결과에는 투표자 식별 정보를 사용하지 않습니다.
const CC_AWARD_LABELS = {
  mom: '오늘의 MOM', defense: '철벽 수비상', team: '팀워크상',
  goals: '득점왕', assists: '도움왕', growth: '성장상'
};
const CC_BALLOT_TYPES = ['mom', 'defense', 'team'];
const ccAwardEnd = schedule => {
  const time = Date.parse(schedule?.cc_completed_at || '');
  return Number.isFinite(time) ? time + 86400000 : 0;
};
const ccAwardTime = time => new Date(time).toLocaleString('ko-KR', {
  timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false
});
const ccAwardId = id => String(id ?? '');
const ccAwardNumber = n => Number.isFinite(Number(n)) ? Number(n) : 0;
const ccAwardPoints = r => ccAwardNumber(r?.goals) + ccAwardNumber(r?.assists);
const ccAwardName = (ctx, id) => ctx.players.find(p => ccAwardId(p.id) === ccAwardId(id))?.name || '이전 회원';
const ccAwardCount = rows => {
  const counts = new Map();
  for (const item of rows) if (item) counts.set(item, (counts.get(item) || 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
};

// 개인의 직전 출전 대비 공격포인트 증가분을 계산하고 동률 수상자를 모두 보존합니다.
function ccAwardIndex(ctx, now) {
  const latest = new Map();
  const events = new Map();
  const byDate = new Map();
  for (const s of ctx.schedules) {
    if (!s.is_completed) continue;
    byDate.set(s.date, s);
    events.set(s.date, {});
  }
  const consider = (date, type, id, value) => {
    const bucket = events.get(date);
    const n = ccAwardNumber(value);
    if (!bucket || n <= 0) return;
    if (!bucket[type] || n > bucket[type].value) bucket[type] = { value: n, ids: [] };
    const group = bucket[type];
    if (n === group.value && !group.ids.includes(ccAwardId(id))) group.ids.push(ccAwardId(id));
  };
  for (const r of [...ctx.completed].sort((a,b) => a.date.localeCompare(b.date))) {
    const id = ccAwardId(r.player_id);
    consider(r.date, 'goals', id, r.goals);
    consider(r.date, 'assists', id, r.assists);
    const prev = latest.get(id);
    if (prev && prev.date !== r.date) consider(r.date, 'growth', id, ccAwardPoints(r) - ccAwardPoints(prev));
    latest.set(id, r);
  }
  for (const row of ctx.results || []) {
    const end = ccAwardEnd(byDate.get(row.date));
    if (end && now >= end && CC_BALLOT_TYPES.includes(row.category)) {
      consider(row.date, row.category, row.target_id, row.votes);
    }
  }
  return events;
}
const ccMedalHistory = (index, id, prefix = '') => {
  const history = [];
  for (const [date, groups] of index) {
    if (!date.startsWith(prefix)) continue;
    for (const [type, entry] of Object.entries(groups)) {
      if (entry.ids.includes(ccAwardId(id))) history.push({date, type, shared: entry.ids.length > 1});
    }
  }
  return history.sort((a,b) => b.date.localeCompare(a.date));
};
function CCMedals({ctx, player}) {
  if (!ctx || !player) return null;
  const medals = ccMedalHistory(ccAwardIndex(ctx, Date.now()), player.id);
  if (!medals.length) return null;
  return (
    <details className="rounded-2xl p-3 bg-amber-500/10 text-sm">
      <summary className="cursor-pointer font-bold">🏅 수상 기록 {medals.length}회 · MOM {medals.filter(m => m.type === 'mom').length}회</summary>
      <ul className="mt-2 max-h-40 overflow-y-auto space-y-1">
        {medals.map(m => <li key={m.date + m.type}>{m.date} · {m.shared ? '공동 ' : ''}{CC_AWARD_LABELS[m.type]}</li>)}
      </ul>
    </details>
  );
}
function CCBallot({ctx, schedule, now, groups}) {
  const date = schedule.date;
  const [choices, setChoices] = useState({});
  const [pending, setPending] = useState('');
  const [message, setMessage] = useState('');
  const [saved, setSaved] = useState({});
  const end = ccAwardEnd(schedule);
  const open = end > now;
  const attendees = new Set(ctx.completed.filter(r => r.date === date).map(r => ccAwardId(r.player_id)));
  const mine = ccAwardId(ctx.me?.id);
  const eligible = !!mine && attendees.has(mine);
  const candidates = ctx.players.filter(p => attendees.has(ccAwardId(p.id)) && ccAwardId(p.id) !== mine)
    .sort((a,b) => a.name.localeCompare(b.name,'ko'));
  async function submit(type) {
    const target = choices[type];
    if (!eligible || !target || pending || saved[type] || !candidates.some(p => ccAwardId(p.id) === target)) return;
    if (Date.now() >= end) { setMessage('투표가 마감됐어요. 결과를 새로고침해 주세요.'); return; }
    if (!window.confirm(ccAwardName(ctx,target) + ' 선수에게 ' + CC_AWARD_LABELS[type] + ' 한 표를 보낼까요? 제출하면 바꿀 수 없어요.')) return;
    setPending(type);
    try {
      if (await ctx.ballot(date,type,target)) {
        setSaved(old => ({...old,[type]:target}));
        setMessage(CC_AWARD_LABELS[type] + ' 투표를 저장했어요.');
      } else setMessage('투표를 저장하지 못했어요. 마감 시각과 이미 제출한 표를 확인해 주세요.');
    } catch { setMessage('연결을 확인한 뒤 새로고침해 주세요.'); }
    finally { setPending(''); }
  }
  const draw = type => {
    const entry = groups[type];
    const label = type === 'goals' ? '골' : type === 'assists' ? '도움' : type === 'growth' ? '점' : '표';
    return (
      <div key={type} className="rounded-2xl p-4 bg-sky-500/10">
        <p className="text-xs font-bold text-sky-600">{entry?.ids.length > 1 ? '공동 ' : ''}{CC_AWARD_LABELS[type]}</p>
        <strong className="text-lg break-words">{entry ? entry.ids.map(id => ccAwardName(ctx,id)).join(' · ') : '수상자 없음'}</strong>
        {entry && <p className="text-sm">{type === 'growth' ? '+' : ''}{entry.value}{label}{entry.ids.length > 1 ? '씩' : ''}</p>}
      </div>
    );
  };
  return (
    <section className="space-y-4">
      {open ? <>
        <div className="rounded-2xl p-4 bg-blue-600 text-white">
          <p className="font-black text-lg">{ccAwardTime(end)} 투표 마감</p>
          <p className="text-sm">한국 시간 기준 · 경기 종료 후 24시간 동안 부문별 한 표씩 투표할 수 있어요. 결과는 마감 후 공개돼요.</p>
        </div>
        {!eligible ? <p className="cc-note">{ctx.me ? '실제 출석이 확인된 선수만 투표할 수 있어요.' : '간편 인증을 마친 실제 출전 선수가 투표할 수 있어요.'}</p>
          : !candidates.length ? <p>본인 외에 투표할 수 있는 선수가 없어요.</p>
          : <div className="cc-grid">{CC_BALLOT_TYPES.map(type => {
            const pick = saved[type] || (ctx.mine || []).find(row => row.date === date && row.category === type)?.target_id;
            return <div key={type} className="space-y-2 p-4 rounded-2xl bg-blue-500/10">
              <h4 className="font-extrabold">{CC_AWARD_LABELS[type]}</h4>
              <p className="cc-note">{{mom:'경기의 흐름을 바꾼 선수',defense:'커버와 압박으로 팀을 지킨 선수',team:'동료가 더 잘 뛰도록 도운 선수'}[type]}</p>
              {pick != null ? <p className="font-bold text-emerald-600">✓ {ccAwardName(ctx,pick)} · 제출 완료</p> : <>
                <select className="cc-input w-full" aria-label={CC_AWARD_LABELS[type] + ' 후보'} value={choices[type] || ''} disabled={!!pending} onChange={e => setChoices({...choices,[type]:e.target.value})}>
                  <option value="">선수를 선택하세요</option>
                  {candidates.map(p => <option value={ccAwardId(p.id)} key={p.id}>{p.name} · {p.group || '일반'}{candidates.some(q=>q.name === p.name && q.id !== p.id) ? ' · ' + ccAwardId(p.id).slice(-4) : ''}</option>)}
                </select>
                <button type="button" className="cc-btn w-full" disabled={!choices[type] || !!pending} onClick={() => submit(type)}>{pending === type ? '저장 중…' : '한 표 보내기'}</button>
              </>}
            </div>;
          })}</div>}
        <p className="cc-note">자기 자신에게 투표할 수 없어요. 결과에는 투표자의 이름이 표시되지 않아요.</p>
        <p role="status" className="text-sm">{message}</p>
      </> : end ? <>
        <div className="cc-row"><h3 className="cc-title">선수들이 뽑은 수상자</h3><button className="cc-btn2" onClick={() => ctx.refresh()}>결과 새로고침</button></div>
        <div className="cc-grid">{CC_BALLOT_TYPES.map(draw)}</div>
      </> : <p className="cc-note">종료 시각이 기록되지 않은 기존 경기는 기록상만 표시해요.</p>}
      <h3 className="cc-title">경기 기록으로 선정한 수상자</h3>
      <div className="cc-grid">{['goals','assists','growth'].map(draw)}</div>
      <p className="cc-note">성장상은 직전 출전보다 골과 도움의 합이 가장 많이 늘어난 선수에게 돌아가요. 공동 수상도 가능해요.</p>
    </section>
  );
}

// 실제 출석이 확정된 날짜로만 월말·시즌 지표를 다시 계산합니다.
function ccReport(ctx, player, prefix, index) {
  const id = ccAwardId(player.id);
  const same = r => ccAwardId(r.player_id) === id;
  const upto = d => d.slice(0,prefix.length) <= prefix;
  const records = ctx.completed.filter(r => upto(r.date));
  const schedules = ctx.schedules.filter(s => s.is_completed && upto(s.date));
  const games = records.filter(r => same(r) && r.date.startsWith(prefix)).sort((a,b)=>a.date.localeCompare(b.date));
  const dates = new Set(games.map(r=>r.date));
  const goal = games.reduce((s,r)=>s+ccAwardNumber(r.goals),0);
  const assist = games.reduce((s,r)=>s+ccAwardNumber(r.assists),0);
  const rated = games.filter(r=>Number(r.performance_rating)>=1 && Number(r.performance_rating)<=5);
  const rating = rated.length ? rated.reduce((s,r)=>s+Number(r.performance_rating),0)/rated.length : null;
  const medals = ccMedalHistory(index,id,prefix);
  const level = records.some(same) ? calculateDynamicLevel(player,records,schedules,ctx.players) : null;
  const venueNames = schedules.filter(s=>dates.has(s.date)).map(s=>parseMatchLocation(s.location).mapQuery).filter(Boolean);
  const partners = [];
  let seconds = 0, tracked = 0;
  const selfLevels = [];
  for (const r of games) {
    const rows = ctx.get('board',r.date,{})?.rounds || [];
    const myRounds = rows.flatMap(a => (a.roster || []).filter(p=>ccAwardId(p.id)===id && Number(p.seconds)>0));
    if (myRounds.length) { tracked++; seconds += myRounds.reduce((s,p)=>s+Number(p.seconds),0); }
    if (Number(r.team)>0) {
      records.filter(other=>other.date===r.date && !same(other) && Number(other.team)===Number(r.team)).forEach(other=>partners.push(ccAwardId(other.player_id)));
    }
    if (prefix.length===4) {
      selfLevels.push(calculateDynamicLevel(player,records.filter(q=>q.date<=r.date),schedules.filter(s=>s.date<=r.date),ctx.players));
    }
  }
  const topPartner = ccAwardCount(partners)[0];
  const badgeEligible = new Set(['multigoal','hattrick','fourtrick','assist2','delivery','multiplay','dominator','scorer','legend','maestro','club1010','club2020','regular','ironman','halfhundred','partyfairy']);
  const badgeCount = BADGE_DEFINITIONS.filter(b=>badgeEligible.has(b.id) && b.check(player,games,goal,assist,games.length,{})).length;
  return {
    games:dates.size,goal,assist,points:goal+assist,level,rating,rated:rated.length,tracked,
    minutes:tracked ? Math.round(seconds/60) : null,
    medals:medals.length,mom:medals.filter(m=>m.type==='mom').length,
    peak:selfLevels.length?Math.max(...selfLevels):null,badges:badgeCount,
    partner:topPartner ? ccAwardName(ctx,topPartner[0]) + ' · '+ topPartner[1]+'경기' : '기록 없음',
    venue:ccAwardCount(venueNames)[0]?.[0] || '기록 없음'
  };
}
function ccGrowthText(curr,prev) {
  if (!curr.games) return '이 기간에 확정된 출전 기록이 없어요.';
  const line = [curr.games+'경기에서 '+curr.goal+'골과 '+curr.assist+'도움을 기록했어요.'];
  if (prev.games) {
    const diff = curr.points/curr.games - prev.points/prev.games;
    line.push(Math.abs(diff)<0.005 ? '경기당 공격포인트는 이전 기간과 같아요.' : '경기당 공격포인트가 이전 기간보다 '+Math.abs(diff).toFixed(2)+'점 '+(diff>0?'늘었어요.':'줄었어요.'));
  }
  if (curr.rating !== null && prev.rating !== null && curr.rating>prev.rating) line.push('평균 활약도도 '+(curr.rating-prev.rating).toFixed(2)+'점 올랐어요.');
  if (curr.mom) line.push('동료들이 '+curr.mom+'번이나 오늘의 MOM으로 뽑아 줬어요.');
  return line.join(' ');
}
function CCReportTable({data, previous, period, prevPeriod, annual}) {
  const metrics = [
    ['games','출전'], ['goal','골'], ['assist','도움'], ['points','공격포인트'], ['rating','평균 활약도',2],
    ['level','자동 레벨',2], ['minutes','기록된 시간(분)'], ['mom','MOM 수상'],
    ...(annual ? [['peak','최고 레벨',2],['badges','시즌 업적']] : [])
  ];
  const display = (x, dp) => x==null ? '—' : dp ? Number(x).toFixed(dp) : String(x);
  return <>
    <div className="rounded-2xl bg-blue-500/10 p-4 text-sm font-semibold leading-relaxed">{ccGrowthText(data,previous)}</div>
    <div className="overflow-x-auto"><table className="w-full text-right text-sm whitespace-nowrap tabular-nums">
      <thead><tr><th className="text-left p-2">항목</th><th className="p-2">{prevPeriod}</th><th className="p-2">{period}</th><th className="p-2">변화</th></tr></thead>
      <tbody>{metrics.map(([key,name,dp])=>{
        const a = data[key], b = previous[key];
        const diff = a==null||b==null ? null : Number((a-b).toFixed(dp||0));
        return <tr className="border-t border-slate-400/20" key={key}>
          <td className="p-2 text-left">{name}</td><td className="p-2">{display(b,dp)}</td>
          <td className="p-2 font-black">{display(a,dp)}</td>
          <td className={'p-2 font-bold '+(diff>0?'text-emerald-600':diff<0?'text-amber-600':'')}>{diff>0?'+':''}{display(diff,dp)}</td>
        </tr>;
      })}</tbody>
    </table></div>
    <p className="cc-note">평가는 입력된 {data.rated}경기, 시간은 라운드 시간 기록이 있는 {data.tracked}경기 기준이에요. 과거 레벨은 현재 기본 능력치와 해당 기간 말까지의 기록으로 재계산한 추정치예요.</p>
  </>;
}

// 1080px 카드 · 외부 폰트나 이미지 요청 없이 기기에서 렌더링합니다.
function ccDrawSeason(canvas, name, year, stats, previous, story) {
  const w=1080, h=story?1920:1080;
  canvas.width=w; canvas.height=h;
  const g=canvas.getContext('2d');
  const white='#f5f9ff', lime='#c4ff57', sub='#b1c4df';
  const bg=g.createLinearGradient(0,0,w,h);
  bg.addColorStop(0,'#0d326b'); bg.addColorStop(0.53,'#081f43'); bg.addColorStop(1,'#071327');
  g.fillStyle=bg; g.fillRect(0,0,w,h);
  const text=(value,x,y,size,color=white,weight=800,max=930,align='left')=>{
    g.font=weight+' '+size+'px "Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    g.textAlign=align; g.fillStyle=color;
    let s=String(value);
    if (g.measureText(s).width>max) {
      const arr=Array.from(s);
      while(arr.length && g.measureText(arr.join('')+'…').width>max) arr.pop();
      s=arr.join('')+'…';
    }
    g.fillText(s,x,y);
  };
  const rule=y=>{g.fillStyle='rgba(200,230,255,0.23)';g.fillRect(72,y,936,2);};
  const box=(x,y,bw,bh,r,fill)=>{drawRoundedRect(g,x,y,bw,bh,r);g.fillStyle=fill;g.fill();};
  const top=story?155:72;
  g.save(); g.translate(945,story?400:236); g.rotate(-0.35);
  g.lineWidth=5; g.strokeStyle='rgba(157,211,255,0.17)';
  g.strokeRect(-310,-480,620,960);
  g.beginPath();g.moveTo(-310,0);g.lineTo(310,0);g.stroke();
  g.beginPath();g.arc(0,0,141,0,Math.PI*2);g.stroke();
  g.beginPath();g.arc(0,0,10,0,Math.PI*2);g.fillStyle=lime;g.fill();
  g.restore();
  text('CHONGCHONG FC',72,top,32,lime,900);
  text('SEASON  /  '+year,1008,top,28,white,700,380,'right');
  rule(top+33);
  text(name,72,top+(story?180:130),story?99:78,white,900,785);
  text(year+' 시즌 결산',76,top+(story?249:186),story?42:34,sub,700);
  const y=story?502:314;
  box(72,y,936,story?311:185,34,lime);
  text('공격포인트',112,y+(story?78:55),story?36:30,'#112839',800);
  text(stats.points,107,y+(story?251:144),story?156:90,'#071b31',900,510);
  text(stats.goal+'골',965,y+(story?125:79),story?66:45,'#071b31',900,360,'right');
  text(stats.assist+'도움',965,y+(story?215:140),story?66:45,'#071b31',900,360,'right');
  const blocks=[['출전',stats.games+'경기'],['기록 시간',stats.minutes==null?'—':stats.minutes+'분'],
    ['MOM',stats.mom+'회'],['최고 레벨',stats.peak==null?'—':stats.peak.toFixed(2)],
    ['시즌 업적',stats.badges+'개'],['수상',stats.medals+'회']];
  blocks.forEach(([label,val],i)=>{
    const left=72+(i%3)*318;
    const yy=story ? 844+Math.floor(i/3)*202 : 516+Math.floor(i/3)*124;
    box(left,yy,300,story?183:110,22,'rgba(151,201,255,.12)');
    text(label,left+24,yy+(story?57:38),story?32:25,sub,600);
    text(val,left+24,yy+(story?136:86),story?54:39,white,850,254);
  });
  const line=story?1322:810;
  const delta=stats.points-previous.points;
  const lines=[
    ['최다 한 팀',stats.partner],['최다 방문',stats.venue],
    ['지난 시즌 비교',previous.games?'공격포인트 '+(delta>0?'+':'')+delta:'이전 출전 기록 없음']
  ];
  lines.forEach(([label,value],i)=>{
    const yy=line+i*(story?108:56);
    text(label,72,yy,story?35:27,sub,600,280);
    text(value,1008,yy,story?40:30,white,800,640,'right');
  });
  rule(story?1610:960);
  text('기록 시간은 '+stats.tracked+'경기 기준  ·  레벨은 현재 능력치로 재계산',72,story?1672:1007,story?27:23,sub,500);
  if(story)text('총총 FC    /    SEASON WRAPPED',72,1754,34,lime,900);
}

function CCPlayerReport({ctx, player, index, annual}) {
  const today = getTodayDateString();
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [story,setStory] = useState(true);
  const [mask,setMask] = useState(true);
  const [hint,setHint] = useState('');
  const latest = ctx.completed.filter(r=>ccAwardId(r.player_id)===ccAwardId(player.id)).map(r=>r.date).sort().pop() || today;
  const period = annual ? (year || latest.slice(0,4)) : (month || latest.slice(0,7));
  const years = [...new Set([today.slice(0,4), ...ctx.completed.map(r=>r.date.slice(0,4))])].sort().reverse();
  const [y,m] = period.split('-').map(Number);
  const prevPeriod = annual ? String(y-1) : m===1 ? String(y-1)+'-12' : y+'-'+String(m-1).padStart(2,'0');
  const data = useMemo(()=>ccReport(ctx,player,period,index),[player,period,index,ctx.entries]);
  const previous = useMemo(()=>ccReport(ctx,player,prevPeriod,index),[player,prevPeriod,index,ctx.entries]);
  const canvas = React.useRef(null);
  const privateName = mask ? '총총 FC 선수' : player.name;
  const card = mask ? {...data,partner:data.partner==='기록 없음'?'기록 없음':'동료와 '+data.partner.split(' · ').pop()} : data;
  const serialized=JSON.stringify([privateName,period,card,previous,story]);
  useEffect(()=>{
    if (canvas.current) ccDrawSeason(canvas.current,...JSON.parse(serialized));
  }, [serialized, annual, data.games]);
  const filename='총총FC_'+period+'_Wrapped.png';
  const save = () => {
    if (!canvas.current) return;
    triggerCanvasDownload(canvas.current,filename);
  };
  async function share() {
    if (!canvas.current) return;
    setHint('');
    try {
      const b = await new Promise(resolve=>canvas.current.toBlob(resolve,'image/png'));
      if(!b) throw new Error('empty');
      const files=[new File([b],filename,{type:'image/png'})];
      if(navigator.canShare?.({files})) await navigator.share({files,title:period+' 총총 FC 시즌 결산'});
      else setHint('이 브라우저는 파일 공유를 지원하지 않아요. PNG를 저장해 공유하세요.');
    } catch(err) {if(err.name!=='AbortError') setHint('공유할 수 없어요. PNG를 저장해 공유하세요.');}
  }
  return <section className="space-y-4">
    <div className="cc-row">
      {annual ? <select aria-label="시즌 선택" className="cc-input" value={period} onChange={e=>setYear(e.target.value)}>
        {years.map(t=><option value={t} key={t}>{t} 시즌</option>)}
      </select> : <label className="w-full max-w-xs">기준 월 <input className="cc-input" type="month" value={period} max={today.slice(0,7)} onChange={e=>{if (/^\d{4}-(0[1-9]|1[0-2])$/.test(e.target.value))setMonth(e.target.value);}}/></label>}
    </div>
    <div className={annual && data.games ? 'grid gap-5 md:grid-cols-2 items-start' : ''}>
      {annual && data.games>0 && <div className="space-y-3 min-w-0">
        <div className="cc-row">
          <button className={story?'cc-btn':'cc-btn2'} aria-pressed={story} onClick={()=>setStory(true)}>스토리 9:16</button>
          <button className={!story?'cc-btn':'cc-btn2'} aria-pressed={!story} onClick={()=>setStory(false)}>정사각형 1:1</button>
        </div>
        <canvas ref={canvas} aria-label="총총 FC 시즌 결산 미리보기" className="rounded-2xl mx-auto w-full max-w-sm" />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={mask} onChange={e=>setMask(e.target.checked)}/> 공유 이미지에서 내 이름과 동료 이름 가리기</label>
        <div className="cc-row"><button className="cc-btn" onClick={save}>PNG 저장</button><button className="cc-btn2" onClick={share}>이미지 공유</button></div>
        {hint && <p className="cc-note" role="status">{hint}</p>}
      </div>}
      <div className="space-y-3 min-w-0">
        <h3 className="cc-title">{player.name} · {annual?'시즌 결산':'월간 성장 리포트'}</h3>
        <CCReportTable data={data} previous={previous} period={period} prevPeriod={prevPeriod} annual={annual}/>
        {annual && data.games>0 && <>
          <p className="text-sm">가장 자주 같은 팀이 된 선수 · {data.partner}</p>
          <p className="text-sm">가장 많이 찾은 구장 · {data.venue}</p>
          <p className="cc-note">시즌 업적은 해당 연도의 출전, 골·도움, 활약도, 뒤풀이 기록으로 달성한 업적 수예요. 최고 레벨은 각 출전일 종료 시점의 추정치 중 가장 높은 값이에요.</p>
        </>}
      </div>
    </div>
  </section>;
}

// 알림은 선수 연결 계정과 현재 브라우저에 귀속됩니다. 앱이 닫힌 동안 백그라운드 푸시를 보내지 않습니다.
const CC_FEED_KEYS = {notice:'긴급 공지',signup:'미신청·투표 마감',offer:'참가 상태',payment:'참가비',vote:'시상 투표',result:'수상 결과'};
function ccAlertItems(ctx, now) {
  const list = [];
  const notice=ctx.get('notice','global',{});
  const add=(type,id,title,body,date='',route='')=>list.push({type,id:type+'|'+id,title,body,date,route});
  if(notice?.text) add('notice',String(notice.updatedAt)+'|'+notice.text.slice(0,100),'운영진 공지',notice.text,'','home');
  if(!ctx.me) return list;
  const id=ccAwardId(ctx.me.id);
  const own=ctx.records.filter(r=>ccAwardId(r.player_id)===id);
  const seenDays = new Set(ctx.completed.filter(r=>ccAwardId(r.player_id)===id).map(r=>r.date));
  const dayTime=(day,clock,fallback) => Date.parse(day+'T'+String(clock || fallback).slice(0,5)+':00+09:00');
  const result = ccAwardIndex(ctx,now);
  for(const s of ctx.schedules) {
    const d=s.date;
    const r = own.find(a=>a.date===d);
    if(s.is_completed) {
      if (!seenDays.has(d)) continue;
      const end = ccAwardEnd(s);
      if (end > now) {
        const remaining=CC_BALLOT_TYPES.filter(type=>!(ctx.mine || []).some(v=>v.date===d && v.category===type));
        if (remaining.length && ctx.completed.some(t=>t.date===d && ccAwardId(t.player_id)!==id)) {
          add('vote',d,d+' 경기 시상 투표',ccAwardTime(end)+' 마감 · 남은 '+remaining.length+'개 부문',d,'awards');
        }
      } else if (end && now-end < 14*86400000) {
        const mine=ccMedalHistory(result,id,d).map(v=>CC_AWARD_LABELS[v.type]);
        add('result',d,d+' 경기 시상 결과',mine.length?'축하해요! '+mine.join(' · ')+' 수상':'선수들이 뽑은 수상자를 확인해 보세요.',d,'awards');
      }
      continue;
    }
    if(dayTime(d,s.end_time,'23:59')<now)continue;
    const {gender}=parseVoteSetting(s.vote_gender);
    const deadline=Math.min(dayTime(s.deadline_date||d,s.deadline_time,'18:00'),dayTime(d,s.start_time,'20:00'));
    const priorityEnd = s.cc_rules?.priority ? Date.parse(s.cc_rules.priority+'+09:00') : 0;
    const profile=ctx.me.ccProfile || {};
    const onBreak = (profile.restFrom && d>=profile.restFrom && (!profile.restTo || d<=profile.restTo)) || profile.breaks?.some(x=>d>=x.from && d<=x.to);
    const limit = Date.parse(r?.cc_offer_until || '');
    const unpaid=ctx.me.group!=='스타즈' && !r?.is_paid;
    if(!r && !onBreak && (!profile.join || d>=profile.join) &&
        (gender==='all'||gender===ctx.me.gender) && deadline>now &&
        (ctx.me.group==='스타즈'||!priorityEnd||now>=priorityEnd) &&
        (ctx.me.group!=='게스트'||(!s.cc_rules?.noGuests && ctx.me.payment_date===d))){
      const soon=deadline-now<=24*3600000;
      add('signup',d+'|'+deadline+'|'+soon,d+(soon?' 투표 마감 임박':' 경기 참가 신청'),ccAwardTime(deadline)+'까지 신청할 수 있어요.',d,'signup');
    } else if (r?.cc_status==='offered'){
      if(limit && limit<=now) add('offer',d+'|expired|'+limit,d+' 입금 기한 종료','참가 상태를 다시 확인해 주세요.',d,'signup');
      else add('offer',d+'|open|'+limit,d+' 참가 신청 접수',limit?ccAwardTime(limit)+'까지 입금 후 운영진의 확인을 받아 주세요.':'입금 확인이 필요해요.',d,'signup');
    } else if(r?.cc_status==='expired'){
      add('offer',d+'|expired',d+' 입금 기한 종료','기한이 지나 참가 신청이 만료됐어요. 다시 신청할 수 있는지 확인해 주세요.',d,'signup');
    } else if (r?.cc_status==='booked'){
      if(unpaid) add('payment',d+'|due',d+' 참가비 확인 전','이미 입금했다면 운영진의 확인을 기다려 주세요.',d,'signup');
      else add('offer',d+'|confirmed',d+' 경기 참가 확정','경기 시간과 장소를 확인하세요.',d,'signup');
    }
  }
  return list;
}
function ccGetInboxState(key) {
  try {
    const state = JSON.parse(localStorage.getItem(key) || '{}');
    return {key,prefs:state.prefs || {},read:Array.isArray(state.read)?state.read:[],sent:Array.isArray(state.sent)?state.sent:[]};
  } catch {return {key,prefs:{},read:[],sent:[]};}
}
function useCCFeed(ctx, sendAlerts) {
  const [now,setNow]=useState(Date.now);
  const key = 'chong2_alerts_'+(ctx.me ? 'member_'+ctx.me.id : 'public');
  const [state, setState] = useState({key:'',prefs:{},read:[],sent:[]});
  const [notice,setNotice] = useState('');
  useEffect(()=>{
    const read=(e)=>{
      if(e?.type==='storage' && e.key!==key) return;
      if(e?.type==='cc-inbox' && e.detail?.key!==key) return;
      setState(e?.type==='cc-inbox'?e.detail:ccGetInboxState(key));
    };
    read();
    const timer=window.setInterval(()=>setNow(Date.now()),20000);
    window.addEventListener('storage',read); window.addEventListener('cc-inbox',read);
    return ()=>{clearInterval(timer);window.removeEventListener('storage',read);window.removeEventListener('cc-inbox',read);};
  },[key]);
  const save=(patch)=>{
    const next={...state,...patch,key};
    try {localStorage.setItem(key,JSON.stringify(next));} catch {setNotice('이 기기에서는 탭을 닫으면 설정이 사라져요.');}
    window.dispatchEvent(new CustomEvent('cc-inbox',{detail:next}));
  };
  const prefs=state.key===key?state.prefs:{};
  const alerts = useMemo(()=>ccAlertItems(ctx,now),[ctx.me,ctx.players,ctx.schedules,ctx.records,ctx.completed,ctx.entries,ctx.results,ctx.mine,now]);
  const list=state.key===key?alerts.filter(a=>prefs[a.type]!==false):[];
  const unread=list.filter(a=>!state.read.includes(a.id));
  const ids=unread.filter(a=>!state.sent.includes(a.id));
  useEffect(()=>{
    if(!sendAlerts || !prefs.browser || !ids.length || !window.Notification || window.Notification.permission!=='granted')return;
    try {
      const n=new window.Notification('총총 FC · 새 알림 '+ids.length+'건',{body:ids[0].title,tag:'chong2-feed'});
      n.onclick=()=>{window.focus();n.close();};
      save({sent:[...state.sent,...ids.map(a=>a.id)].slice(-150)});
    } catch {save({prefs:{...prefs,browser:false}});setNotice('이 기기에서는 앱 내 알림만 사용할 수 있어요.');}
  });
  const mark=items=>save({read:[...new Set([...state.read,...items.map(a=>a.id)])].slice(-150)});
  const toggle=async(type,on)=>{
    setNotice('');
    if(type==='browser' && on) {
      try {
        if(!window.Notification || (await window.Notification.requestPermission())!=='granted'){
          setNotice('브라우저 알림을 허용해야 사용 가능해요. 앱 내 알림은 계속 확인할 수 있어요.'); return;
        }
        const sample=new window.Notification('총총 FC',{body:'홈페이지가 열려 있는 동안 새 알림이 도착해요.',tag:'chong2-test'});
        window.setTimeout(()=>sample.close(),3500);
      } catch {setNotice('이 브라우저에서는 앱 내 알림만 사용할 수 있어요.');return;}
    }
    save({prefs:{...prefs,[type]:on},...(type==='browser'&&on ? {sent:list.map(a=>a.id)}:{})});
  };
  return {prefs,list,unread,toggle,mark,notice};
}
function CCInboxPanel({ctx,feed,onOpen}) {
  const {list,unread,prefs,mark,toggle,notice}=feed;
  return <section className="space-y-3">
    <div className="cc-row"><h3 className="cc-title">알림함 · 읽지 않음 {unread.length}건</h3>
      <button className="cc-btn2" disabled={!unread.length} onClick={()=>mark(unread)}>모두 읽음</button>
    </div>
    {!ctx.me && <p className="cc-note">선수 간편 인증을 마치면 남은 투표, 참가 신청, 입금 확인과 수상 소식도 받아볼 수 있어요.</p>}
    {!list.length && <p className="cc-note">지금 확인할 새 소식이 없어요.</p>}
    {list.map(a=><article key={a.id} className={'p-3 rounded-2xl '+(unread.includes(a)?'bg-blue-500/10':'bg-slate-500/10')}>
      <div className="cc-row">
        <strong className="text-sm">{unread.includes(a) && <span className="text-blue-500">● </span>}{a.title}</strong>
        <button className="cc-btn2" onClick={()=>{mark([a]);onOpen(a);}}>{a.route==='home'?'공지 보기':a.route==='signup'?'참가 확인':'보러 가기'}</button>
      </div>
      <p className="text-sm whitespace-pre-line break-words">{a.body}</p>
    </article>)}
    <details className="rounded-2xl p-3 border border-slate-400/30">
      <summary className="cursor-pointer font-bold text-sm">내 알림 설정</summary>
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 text-sm my-4">
        {Object.entries(CC_FEED_KEYS).map(([key,label])=><label className="flex items-center gap-2" key={key}>
          <input type="checkbox" checked={prefs[key]!==false} onChange={e=>toggle(key,e.target.checked)}/>{label}
        </label>)}
      </div>
      <label className="flex gap-2 items-center text-sm font-semibold"><input type="checkbox" checked={!!prefs.browser} onChange={e=>toggle('browser',e.target.checked)}/>이 기기에서 브라우저 알림 받기</label>
      <p className="cc-note">알림은 이 홈페이지가 열려 있는 동안 지원하는 브라우저에서만 표시돼요. 읽음 상태와 수신 설정은 지금 쓰는 브라우저에 저장해요.</p>
    </details>
    {notice && <p role="status" className="cc-note">{notice}</p>}
  </section>;
}
function CCAlertStrip({ctx}) {
  const [expanded,setExpanded]=useState(false);
  const feed=useCCFeed(ctx,true);
  const open=a=>{
    setExpanded(false);
    if(a.route==='home') ctx.navigate('dashboard');
    if(a.route==='signup') ctx.openVote(a.date);
    if(a.route==='awards') {
      ctx.setSelectedDate(a.date);
      ctx.navigate('awards');
      window.dispatchEvent(new CustomEvent('cc-show-vote',{detail:a.date}));
    }
  };
  if(!expanded && !feed.unread.length && !feed.notice) return null;
  return <div className="mb-3">
    <button className="cc-btn2" style={{display:"inline-flex",alignItems:"center",gap:7,textAlign:"left"}} type="button" onClick={()=>setExpanded(!expanded)} aria-expanded={expanded}>
      <Bell size={16}/> {expanded?'알림함 닫기':'새 알림 '+feed.unread.length+'건'}{!expanded && feed.unread.length ? ' · '+feed.unread[0].title : ''}
    </button>
    {expanded && <div className="cc-box mt-2"><CCInboxPanel ctx={ctx} feed={feed} onOpen={open}/></div>}
  </div>;
}
function CCAwards({ctx}) {
  const [tab,setTab]=useState('vote');
  const [date,setDate]=useState('');
  const [playerId,setPlayerId]=useState('');
  const [now,setNow]=useState(Date.now);
  const feed=useCCFeed(ctx,false);
  const completed=ctx.schedules.filter(s=>s.is_completed).sort((a,b)=>b.date.localeCompare(a.date));
  const sched=completed.find(s=>s.date===(date||ctx.selectedDate)) || completed.find(s=>ccAwardEnd(s)>now) || completed[0];
  const index=useMemo(()=>ccAwardIndex(ctx,now),[ctx.completed,ctx.results,ctx.schedules,now]);
  const player=ctx.players.find(p=>ccAwardId(p.id)===playerId) || ctx.me || ctx.players.find(p=>p.group!=='게스트') || ctx.players[0];
  const dateRef=React.useRef(0);
  const deadline=ccAwardEnd(sched);
  useEffect(()=>{
    const show=e=>{setDate(e.detail);setTab('vote');};
    window.addEventListener('cc-show-vote',show);
    const timer=window.setInterval(()=>setNow(Date.now()),10000);
    return ()=>{clearInterval(timer);window.removeEventListener('cc-show-vote',show);};
  },[]);
  useEffect(()=>{
    if(deadline>now) dateRef.current=deadline;
    else if(deadline && dateRef.current===deadline){dateRef.current=0; ctx.refresh();}
  },[now,deadline,ctx]);
  const open=a=>{
    if(a.route==='home') ctx.navigate('dashboard');
    if(a.route==='signup') ctx.openVote(a.date);
    if(a.route==='awards'){setDate(a.date);setTab('vote');}
  };
  return <div className="cc-box space-y-4">
    <div className="cc-row">
      {[['vote','경기 시상'],['month','월간 성장'],['year','시즌 Wrapped'],['notice','알림함'+(feed.unread.length?' · '+feed.unread.length:'')]].map(([key,name])=>
        <button key={key} onClick={()=>setTab(key)} className={tab===key?'cc-btn':'cc-btn2'} aria-pressed={tab===key}>{name}</button>)}
    </div>
    {tab==='notice' && <CCInboxPanel ctx={ctx} feed={feed} onOpen={open}/>}
    {tab==='vote' && (sched ? <>
      <label>종료 경기 <select className="cc-input" value={sched.date} onChange={e=>setDate(e.target.value)}>
        {completed.map(s=><option key={s.date} value={s.date}>{s.date}{ccAwardEnd(s)>now?' · 투표 중':''}</option>)}
      </select></label>
      <CCBallot key={sched.date+'|'+ccAwardId(ctx.me?.id)} ctx={ctx} schedule={sched} now={now} groups={index.get(sched.date)||{}}/>
    </> : <p className="cc-note">첫 경기를 종료하면 실제 출전 선수들의 24시간 시상 투표가 시작돼요.</p>)}
    {(tab==='month'||tab==='year') && (player ? <>
      <div className="cc-row">
        <label>선수 <select className="cc-input" value={ccAwardId(player.id)} onChange={e=>setPlayerId(e.target.value)}>
          {[...ctx.players].sort((a,b)=>a.name.localeCompare(b.name,'ko')).map(p=><option value={p.id} key={p.id}>{p.name} · {p.group||'일반'}</option>)}
        </select></label>
        {ctx.me && <button className="cc-btn2" onClick={()=>setPlayerId(ccAwardId(ctx.me.id))}>내 기록</button>}
      </div>
      <CCPlayerReport key={tab+'|'+player.id} ctx={ctx} player={player} index={index} annual={tab==='year'}/>
    </> : <p className="cc-note">먼저 선수를 등록하세요.</p>)}
  </div>;
}
