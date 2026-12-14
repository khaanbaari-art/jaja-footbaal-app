import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase.js";
import { App as CapacitorApp } from "@capacitor/app";
import appIcon from "../resources/icon.svg";
import {
  Trophy, CalendarDays, Users, Table2, Shuffle, Home, Bell, ChevronLeft,
  Shield, Plus, Goal, UserRound, Sun, Moon, Palette, Check, Search, UserPlus,
  ArrowRight, X, Trash2, LogOut, MapPin, Clock3, Flag, Medal, Newspaper, MessageCircle,
  Save, Settings, CircleDot, ClipboardList, Crown, Pencil, Eye, Menu, ImagePlus, Shirt, UserCog
} from "lucide-react";

const NAV = [
  { id: "home", title: "خانه", icon: Home },
  { id: "competitions", title: "رقابت‌ها", icon: Trophy },
  { id: "matches", title: "مسابقات", icon: CalendarDays },
  { id: "teams", title: "تیم‌ها", icon: Users },
  { id: "menu", title: "فهرست", icon: Menu }
];
const MENU_ITEMS = [
  { id: "stats", title: "جدول و آمار", description: "رده‌بندی و گلزنان", icon: Table2 },
  { id: "settings", title: "تنظیمات", description: "حساب کاربری، رنگ و نمایش", icon: Settings }
];
const THEMES = [
  { id: "green", name: "سبز", color: "#217447" }, { id: "blue", name: "آبی", color: "#2878c7" },
  { id: "purple", name: "بنفش", color: "#7653b5" }, { id: "orange", name: "نارنجی", color: "#d47727" },
  { id: "red", name: "قرمز", color: "#c64b50" }, { id: "teal", name: "فیروزه‌ای", color: "#168b89" },
  { id: "navy", name: "سرمه‌ای", color: "#405a9a" }, { id: "rose", name: "صورتی", color: "#bd5b88" }
];
const KIND_LABEL = { league: "لیگ", cup: "جام", friendly: "دوستانه", tournament: "تورنمنت", special: "ویژه" };
const STATUS_LABEL = { draft: "پیش‌نویس", registration: "ثبت‌نام", active: "در جریان", completed: "پایان‌یافته", cancelled: "لغوشده" };
const MATCH_LABEL = { scheduled: "برنامه‌ریزی‌شده", live: "زنده", finished: "پایان‌یافته", postponed: "به‌تعویق‌افتاده", cancelled: "لغوشده" };
const EVENT_LABEL = { goal: "گل", own_goal: "گل‌به‌خودی", yellow_card: "کارت زرد", red_card: "کارت قرمز", substitution: "تعویض" };
const dateLabel = value => value ? new Date(value).toLocaleDateString("fa-AF", { year: "numeric", month: "short", day: "numeric" }) : "تعیین نشده";
const dateTimeLabel = value => value ? new Date(value).toLocaleString("fa-AF", { year:"numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "زمان تعیین نشده";
const dateTimeInputValue = value => { if (!value) return ""; const d=new Date(value); const local=new Date(d.getTime()-d.getTimezoneOffset()*60000); return local.toISOString().slice(0,16); };
const TeamBadge = ({ team, size=38 }) => <span className="team-badge" style={{width:size,height:size}}>{team?.logo_url ? <img src={team.logo_url} alt={`لوگوی ${team.name || "تیم"}`}/> : <Shield size={Math.max(16,size*.55)}/>}</span>;
const PlayerAvatar = ({ player, size=40 }) => <span className="player-avatar" style={{width:size,height:size}}>{player?.photo_url ? <img src={player.photo_url} alt={player.full_name || "بازیکن"}/> : <UserRound size={Math.max(16,size*.5)}/>}</span>;
const localSetting = (key, fallback) => { try { return localStorage.getItem(key) || fallback; } catch { return fallback; } };

function Panel({ children, className = "" }) { return <section className={"panel " + className}>{children}</section>; }
function PageTitle({ eyebrow, title, description, action }) {
  return <div className="page-title"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action || null}</div>;
}
function Empty({ icon: Icon = ClipboardList, title, detail, action }) {
  return <Panel className="empty-state"><div className="empty-icon"><Icon size={24}/></div><strong>{title}</strong><p>{detail}</p>{action || null}</Panel>;
}
function Field({ label, children }) { return <label className="field-label">{label}{children}</label>; }

export default function App() {
  const [active, setActive] = useState("home");
  const [settingsPage, setSettingsPage] = useState(null);
  const [session, setSession] = useState(null);
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false);
  const [isCompetitionAdmin, setIsCompetitionAdmin] = useState(false);
  const [competitionAdmins, setCompetitionAdmins] = useState([]);
  const [competitionAdminUserId, setCompetitionAdminUserId] = useState("");
  const [competitionRole, setCompetitionRole] = useState(null);
  const [teamRole, setTeamRole] = useState(null);
  const [managedTeamIds, setManagedTeamIds] = useState([]);
  const [matchRole, setMatchRole] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [mode, setMode] = useState(() => localSetting("jija-mode", "light"));
  const [accent, setAccent] = useState(() => localSetting("jija-accent", "green"));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [teams, setTeams] = useState([]);
  const [competitions, setCompetitions] = useState([]);
  const [matches, setMatches] = useState([]);
  const [news, setNews] = useState([]);
  const [managedUsers, setManagedUsers] = useState([]);
  const [teamRequests, setTeamRequests] = useState([]);
  const [myTeamRequests, setMyTeamRequests] = useState([]);
  const [profileCode, setProfileCode] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [selectedCompetition, setSelectedCompetition] = useState(null);
  const [registeredTeams, setRegisteredTeams] = useState([]);
  const [standings, setStandings] = useState([]);
  const [scorers, setScorers] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [teamSearch, setTeamSearch] = useState("");
  const [competitionSearch, setCompetitionSearch] = useState("");
  const [matchFilter, setMatchFilter] = useState("all");
  const [showTeamForm, setShowTeamForm] = useState(false);
  const [showPlayerForm, setShowPlayerForm] = useState(false);
  const [showCompetitionForm, setShowCompetitionForm] = useState(false);
  const [showMatchForm, setShowMatchForm] = useState(false);
  const [showRoleForm, setShowRoleForm] = useState(false);
  const [teamForm, setTeamForm] = useState({ name: "", city: "", logoFile: null });
  const [playerForm, setPlayerForm] = useState({ full_name: "", jersey_number: "", position: "مهاجم", photoFile: null });
  const [lineupSelection, setLineupSelection] = useState([]);
  const [lineupFormation, setLineupFormation] = useState("4-3-3");
  const [competitionForm, setCompetitionForm] = useState({ title: "", kind: "league", format: "round_robin", season: "۱۴۰۵", city: "", venue: "", start_date: "", end_date: "", description: "", is_public: true });
  const [fixtureDate, setFixtureDate] = useState("");
  const [fixtureTime, setFixtureTime] = useState("16:00");
  const [fixtureVenue, setFixtureVenue] = useState("");
  const [manualHomeTeamId, setManualHomeTeamId] = useState("");
  const [manualAwayTeamId, setManualAwayTeamId] = useState("");
  const [manualRoundName, setManualRoundName] = useState("مرحله گروهی");
  const [manualMatchDateTime, setManualMatchDateTime] = useState("");
  const [matchForm, setMatchForm] = useState({ home_score: "0", away_score: "0", status: "finished", referee: "", notes: "", match_date: "" });
  const [eventForm, setEventForm] = useState({ team_id: "", player_id: "", event_type: "goal", minute: "", notes: "" });
  const [roleForm, setRoleForm] = useState({ user_id: "", role: "scorekeeper" });
  const [teamRoleForm, setTeamRoleForm] = useState({ user_id: "", role: "manager" });
  const [newsForm, setNewsForm] = useState({ title: "", body: "" });
  const user = session?.user || null;

  const notify = useCallback((text) => { setMessage(text); setAuthMessage(""); }, []);
  const loadData = useCallback(async () => {
    setBusy(true);
    const [teamRes, compRes, matchRes, newsRes] = await Promise.all([
      supabase.from("teams").select("id,name,city,logo_url,official_lineup,lineup_formation,created_by,players(id,full_name,jersey_number,position,photo_url)").order("created_at", { ascending: false }),
      supabase.from("competitions").select("*").order("created_at", { ascending: false }),
      supabase.from("matches").select("id,competition_id,home_team_id,away_team_id,round_name,group_name,match_date,venue,referee,status,home_score,away_score,notes,home:teams!matches_home_team_id_fkey(id,name,logo_url),away:teams!matches_away_team_id_fkey(id,name,logo_url),competition:competitions(id,title,kind,created_by)").order("match_date", { ascending: true }).limit(200),
      supabase.from("news_posts").select("id,title,body,created_at,competition:competitions(title),team:teams(name)").eq("is_published", true).order("created_at", { ascending: false }).limit(5)
    ]);
    if (teamRes.error) setMessage("بارگذاری تیم‌ها: " + teamRes.error.message);
    else setTeams((teamRes.data || []).map(t => ({ ...t, players: t.players || [] })));
    if (compRes.error) setMessage("بارگذاری رقابت‌ها: " + compRes.error.message);
    else setCompetitions(compRes.data || []);
    if (matchRes.error) setMessage("بارگذاری مسابقات: " + matchRes.error.message);
    else setMatches(matchRes.data || []);
    if (!newsRes.error) setNews(newsRes.data || []);
    setBusy(false);
  }, []);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!alive) return;
      if (error) setAuthMessage(error.message);
      setSession(data?.session || null);
      setAuthReady(true);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setMessage("");
      setAuthMessage("");
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);
  useEffect(() => { if (authReady) loadData(); }, [authReady, user?.id, loadData]);
  useEffect(() => {
    let alive = true;
    if (!user) { setIsPlatformAdmin(false); return; }
    supabase.from("platform_admins").select("role").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      if (alive) setIsPlatformAdmin(data?.role === "super_admin");
    });
    return () => { alive = false; };
  }, [user?.id]);
  useEffect(() => {
    let alive = true;
    if (!user) { setIsCompetitionAdmin(false); return; }
    supabase.from("competition_admins").select("user_id").eq("user_id", user.id).maybeSingle().then(({ data }) => { if (alive) setIsCompetitionAdmin(isPlatformAdmin || !!data); });
    return () => { alive = false; };
  }, [user?.id, isPlatformAdmin]);
  useEffect(() => {
    let alive = true;
    if (!isPlatformAdmin) { setCompetitionAdmins([]); return; }
    supabase.from("competition_admins").select("user_id,assigned_by,created_at").order("created_at", { ascending: false }).then(({ data }) => { if (alive) setCompetitionAdmins(data || []); });
    return () => { alive = false; };
  }, [isPlatformAdmin]);
  useEffect(() => {
    let alive = true;
    if (!isPlatformAdmin) { setManagedUsers([]); return; }
    supabase.from("profiles").select("id,public_code,full_name,phone,account_status,created_at").order("created_at", { ascending: false }).limit(200).then(({ data, error }) => {
      if (alive && !error) setManagedUsers(data || []);
    });
    return () => { alive = false; };
  }, [isPlatformAdmin]);
  useEffect(() => {
    let alive = true;
    if (!user) { setProfileCode(""); setMyTeamRequests([]); return; }
    supabase.from("profiles").select("public_code").eq("id", user.id).maybeSingle().then(({ data }) => { if (alive) setProfileCode(data?.public_code || ""); });
    supabase.from("team_requests").select("id,name,city,status,review_note,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(10).then(({ data }) => { if (alive) setMyTeamRequests(data || []); });
    return () => { alive = false; };
  }, [user?.id]);

  useEffect(() => {
    let alive = true;
    if (!isPlatformAdmin) { setTeamRequests([]); return; }
    supabase.from("team_requests").select("id,user_id,name,city,status,review_note,created_at").eq("status", "pending").order("created_at", { ascending: true }).then(({ data, error }) => {
      if (alive && !error) setTeamRequests(data || []);
      if (alive && error) notify("دریافت درخواست تیم‌ها ناموفق بود: " + error.message);
    });
    return () => { alive = false; };
  }, [isPlatformAdmin, notify]);

  useEffect(() => {
    let alive = true;
    if (!user || !selectedCompetition) { setCompetitionRole(null); return; }
    supabase.from("competition_memberships").select("role").eq("competition_id", selectedCompetition.id).eq("user_id", user.id).maybeSingle().then(({ data }) => {
      if (alive) setCompetitionRole(data?.role || null);
    });
    return () => { alive = false; };
  }, [user?.id, selectedCompetition?.id]);
  useEffect(() => {
    let alive = true;
    if (!user) { setManagedTeamIds([]); return; }
    supabase.from("team_memberships").select("team_id").eq("user_id", user.id).then(({ data }) => {
      if (alive) setManagedTeamIds((data || []).map(row => row.team_id));
    });
    return () => { alive = false; };
  }, [user?.id]);
  useEffect(() => {
    let alive = true;
    if (!user || !selectedTeam) { setTeamRole(null); return; }
    supabase.from("team_memberships").select("role").eq("team_id", selectedTeam.id).eq("user_id", user.id).maybeSingle().then(({ data }) => {
      if (alive) setTeamRole(data?.role || null);
    });
    return () => { alive = false; };
  }, [user?.id, selectedTeam?.id]);

  const loadCompetitionDetails = useCallback(async (competition) => {
    if (!competition) return;
    setBusy(true);
    const [teamRes, tableRes, scorerRes] = await Promise.all([
      supabase.from("competition_teams").select("id,group_name,seed,team:teams(id,name,city,logo_url,players(id,full_name,jersey_number,position,photo_url))").eq("competition_id", competition.id).order("created_at"),
      supabase.from("competition_standings").select("*").eq("competition_id", competition.id).order("points", { ascending: false }).order("goal_difference", { ascending: false }).order("goals_for", { ascending: false }),
      supabase.from("competition_top_scorers").select("*").eq("competition_id", competition.id).order("goals", { ascending: false }).limit(30)
    ]);
    if (teamRes.error) notify("دریافت تیم‌های رقابت ناموفق بود: " + teamRes.error.message);
    else setRegisteredTeams(teamRes.data || []);
    if (tableRes.error) notify("دریافت جدول ناموفق بود: " + tableRes.error.message);
    else setStandings(tableRes.data || []);
    if (scorerRes.error) notify("دریافت گلزنان ناموفق بود: " + scorerRes.error.message);
    else setScorers(scorerRes.data || []);
    setBusy(false);
  }, [notify]);

  const openCompetition = async comp => {
    setSelectedCompetition(comp);
    setSelectedMatch(null);
    setActive("competitions");
    await loadCompetitionDetails(comp);
  };
  const loadMatchEvents = async match => {
    setSelectedMatch(match);
    const { data, error } = await supabase.from("match_events").select("id,event_type,minute,added_time,notes,team_id,player_id,team:teams(name,logo_url),player:players(id,full_name,photo_url)").eq("match_id", match.id).order("minute");
    if (error) notify("دریافت رویدادهای بازی ناموفق بود: " + error.message);
    else setEvents(data || []);
    setMatchForm({ home_score: String(match.home_score ?? 0), away_score: String(match.away_score ?? 0), status: match.status, referee: match.referee || "", notes: match.notes || "", match_date: dateTimeInputValue(match.match_date) });
    setActive("matches");
  };

  useEffect(() => {
    let alive = true;
    if (!user || !selectedMatch) { setMatchRole(null); return; }
    supabase.from("competition_memberships").select("role").eq("competition_id", selectedMatch.competition_id).eq("user_id", user.id).maybeSingle().then(({ data }) => {
      if (alive) setMatchRole(data?.role || null);
    });
    return () => { alive = false; };
  }, [user?.id, selectedMatch?.id]);
  const toggleUserStatus = async profile => {
    if (!isPlatformAdmin || profile.id === user?.id) return;
    const nextStatus = profile.account_status === "active" ? "suspended" : "active";
    const { error } = await supabase.from("profiles").update({ account_status: nextStatus }).eq("id", profile.id);
    if (error) { notify("تغییر وضعیت حساب ناموفق بود: " + error.message); return; }
    setManagedUsers(old => old.map(row => row.id === profile.id ? { ...row, account_status: nextStatus } : row));
    notify(nextStatus === "active" ? "حساب کاربر فعال شد." : "دسترسی کاربر به سامانه تعلیق شد.");
  };
  const signIn = async e => {
    e.preventDefault(); setAuthBusy(true); setAuthMessage("");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setAuthMessage(error ? error.message : "ورود موفق بود.");
    setAuthBusy(false);
  };
  const signUp = async () => {
    if (!email.trim() || password.length < 8) { setAuthMessage("ایمیل را وارد کن و رمز عبور حداقل ۸ حرفی بساز."); return; }
    setAuthBusy(true); setAuthMessage("");
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { full_name: fullName.trim() } } });
    setAuthMessage(error ? error.message : (data.session ? "حساب ساخته شد و وارد شدی." : "حساب ساخته شد؛ برای تأیید، ایمیل خود را بررسی کن."));
    setAuthBusy(false);
  };
  const signOut = async () => { const { error } = await supabase.auth.signOut(); if (error) setAuthMessage(error.message); else notify("از حساب خارج شدی."); };
  const saveMode = value => { setMode(value); try { localStorage.setItem("jija-mode", value); } catch {} };
  const saveAccent = value => { setAccent(value); try { localStorage.setItem("jija-accent", value); } catch {} };
  const uploadMedia = async (file, folder) => {
    if (!file || !user) return null;
    if (!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) { notify("فقط تصویر JPG، PNG یا WEBP تا حجم ۵ مگابایت مجاز است."); return null; }
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `${user.id}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from("jija-media").upload(path, file, { contentType: file.type, upsert: false });
    if (error) { notify("بارگذاری تصویر ناموفق بود: " + error.message); return null; }
    return supabase.storage.from("jija-media").getPublicUrl(path).data.publicUrl;
  };
  const addCompetitionAdmin = async e => {
    e.preventDefault(); if (!isPlatformAdmin || !competitionAdminUserId.trim()) return;
    const { error } = await supabase.from("competition_admins").upsert({ user_id: competitionAdminUserId.trim(), assigned_by: user.id }, { onConflict: "user_id" });
    if (error) { notify("افزودن مدیر برگزاری ناموفق بود: " + error.message); return; }
    setCompetitionAdminUserId("");
    const { data } = await supabase.from("competition_admins").select("user_id,assigned_by,created_at").order("created_at", { ascending: false });
    setCompetitionAdmins(data || []); notify("مدیر برگزاری تورنمنت اضافه شد.");
  };
  const removeCompetitionAdmin = async id => {
    const { error } = await supabase.from("competition_admins").delete().eq("user_id", id);
    if (error) { notify("حذف مدیر برگزاری ناموفق بود: " + error.message); return; }
    setCompetitionAdmins(rows => rows.filter(row => row.user_id !== id)); notify("دسترسی مدیر برگزاری برداشته شد.");
  };

  const addTeam = async e => {
    e.preventDefault(); if (!user || !teamForm.name.trim()) return;
    let logoUrl = null;
    if (teamForm.logoFile) { logoUrl = await uploadMedia(teamForm.logoFile, "team-requests"); if (!logoUrl) return; }
    const { error } = await supabase.from("team_requests").insert({ name: teamForm.name.trim(), city: teamForm.city.trim() || null, logo_url: logoUrl, user_id: user.id });
    if (error) { notify("ارسال درخواست تیم ناموفق بود: " + error.message); return; }
    setShowTeamForm(false); setTeamForm({ name: "", city: "", logoFile: null });
    const { data } = await supabase.from("team_requests").select("id,name,city,status,review_note,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(10);
    setMyTeamRequests(data || []); notify("درخواست تیم برای بررسی مدیر ارسال شد. پس از تأیید منتشر می‌شود.");
  };

  const reviewTeamRequest = async (requestId, approve) => {
    if (!isPlatformAdmin) return;
    const { error } = await supabase.from("team_requests").update({ status: approve ? "approved" : "rejected", review_note: approve ? null : "درخواست توسط مدیر تأیید نشد." }).eq("id", requestId).eq("status", "pending");
    if (error) { notify("بررسی درخواست ناموفق بود: " + error.message); return; }
    setTeamRequests(rows => rows.filter(row => row.id !== requestId));
    notify(approve ? "تیم تأیید و در فهرست عمومی منتشر شد." : "درخواست رد شد و تیم منتشر نمی‌شود."); await loadData();
  };
  const addPlayer = async e => {
    e.preventDefault(); if (!user || !selectedTeam || !playerForm.full_name.trim()) return;
    const { data: player, error } = await supabase.from("players").insert({ team_id: selectedTeam.id, full_name: playerForm.full_name.trim(), jersey_number: playerForm.jersey_number ? Number(playerForm.jersey_number) : null, position: playerForm.position, created_by: user.id }).select("id").single();
    if (error) { notify("ثبت بازیکن ناموفق بود: " + error.message); return; }
    if (playerForm.photoFile) {
      const photoUrl = await uploadMedia(playerForm.photoFile, `players/${player.id}`);
      if (photoUrl) { const { error: photoError } = await supabase.from("players").update({ photo_url: photoUrl }).eq("id", player.id); if (photoError) notify("بازیکن ثبت شد اما عکس ذخیره نشد: " + photoError.message); }
    }
    setShowPlayerForm(false); setPlayerForm({ full_name: "", jersey_number: "", position: "مهاجم", photoFile: null }); notify("بازیکن ثبت شد."); await loadData();
    const { data } = await supabase.from("teams").select("id,name,city,logo_url,official_lineup,lineup_formation,players(id,full_name,jersey_number,position,photo_url)").eq("id", selectedTeam.id).single();
    if (data) setSelectedTeam({ ...data, players: data.players || [] });
  };
  const deletePlayer = async player => {
    if (!window.confirm("این بازیکن حذف شود؟")) return;
    const { error } = await supabase.from("players").delete().eq("id", player.id);
    if (error) notify("حذف بازیکن ناموفق بود: " + error.message);
    else { notify("بازیکن حذف شد."); await loadData(); setSelectedTeam(null); }
  };
  const addCompetition = async e => {
    e.preventDefault(); if (!user || !isCompetitionAdmin || !competitionForm.title.trim()) return;
    const payload = { ...competitionForm, is_public: !!competitionForm.is_public, is_admin_published: !!competitionForm.is_public, title: competitionForm.title.trim(), created_by: user.id, start_date: competitionForm.start_date || null, end_date: competitionForm.end_date || null, city: competitionForm.city.trim() || null, venue: competitionForm.venue.trim() || null, description: competitionForm.description.trim() || null };
    const { data, error } = await supabase.from("competitions").insert(payload).select("*").single();
    if (error) { notify("ایجاد رقابت ناموفق بود: " + error.message); return; }
    setShowCompetitionForm(false); setCompetitionForm({ title: "", kind: "league", format: "round_robin", season: "۱۴۰۵", city: "", venue: "", start_date: "", end_date: "", description: "", is_public: true });
    notify("رقابت ایجاد شد."); await loadData(); await openCompetition(data);
  };
  const addTeamToCompetition = async teamId => {
    if (!user || !selectedCompetition || !teamId) return;
    const { error } = await supabase.from("competition_teams").insert({ competition_id: selectedCompetition.id, team_id: teamId });
    if (error) notify("افزودن تیم ناموفق بود: " + error.message);
    else { notify("تیم به رقابت اضافه شد."); await loadCompetitionDetails(selectedCompetition); }
  };
  const removeTeamFromCompetition = async row => {
    if (!window.confirm("این تیم از رقابت خارج شود؟")) return;
    const { error } = await supabase.from("competition_teams").delete().eq("id", row.id);
    if (error) notify("حذف تیم ناموفق بود: " + error.message);
    else { notify("تیم از رقابت خارج شد."); await loadCompetitionDetails(selectedCompetition); }
  };
  const generateFixtures = async () => {
    if (!user || !selectedCompetition || registeredTeams.length < 2) { notify("برای قرعه‌کشی حداقل دو تیم لازم است."); return; }
    const existing = matches.filter(m => m.competition_id === selectedCompetition.id);
    if (existing.length && !window.confirm("برای این رقابت مسابقه ثبت شده است. برنامه جدید اضافه شود؟")) return;
    const list = registeredTeams.map(x => x.team).filter(Boolean);
    const today = new Date(); const todayLocal = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;
    const base = new Date(`${fixtureDate || todayLocal}T${fixtureTime || "16:00"}:00`);
    const venue = fixtureVenue.trim() || selectedCompetition.venue || null;
    const fixtures = [];
    const makeRoundRobin = (items, groupName = null, prefix = "") => {
      const rotation = [...items];
      if (rotation.length % 2) rotation.push(null);
      const rounds = rotation.length - 1;
      for (let r = 0; r < rounds; r++) {
        for (let i = 0; i < rotation.length / 2; i++) {
          const a = rotation[i], b = rotation[rotation.length - 1 - i];
          if (!a || !b) continue;
          const home = r % 2 === 0 ? a : b, away = r % 2 === 0 ? b : a;
          const when = new Date(base); when.setDate(base.getDate() + r * 3 + i + fixtures.length);
          fixtures.push({ competition_id: selectedCompetition.id, home_team_id: home.id, away_team_id: away.id, round_name: prefix + "هفته " + (r + 1), group_name: groupName, match_number: fixtures.length + 1, match_date: when.toISOString(), venue, status: "scheduled", created_by: user.id });
        }
        rotation.splice(1, 0, rotation.pop());
      }
    };
    if (selectedCompetition.format === "groups_knockout") {
      if (list.length < 4 || list.length > 40) { notify("برای فرمت گروهی و حذفی، تعداد تیم‌ها باید بین ۴ تا ۴۰ باشد."); return; }
      let groupCount = 2;
      while (Math.ceil(list.length / groupCount) > 5 && groupCount < 8) groupCount *= 2;
      const groups = Array.from({ length: groupCount }, () => []);
      list.forEach((team, index) => {
        const band = Math.floor(index / groupCount);
        const offset = index % groupCount;
        const groupIndex = band % 2 === 0 ? offset : groupCount - 1 - offset;
        groups[groupIndex].push(team);
      });
      const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      for (let i = 0; i < groups.length; i++) {
        const groupName = "گروه " + (alphabet[i] || (i + 1));
        for (const row of registeredTeams) {
          if (groups[i].some(t => t.id === row.team?.id)) {
            const { error } = await supabase.from("competition_teams").update({ group_name: groupName }).eq("id", row.id);
            if (error) { notify("تخصیص گروه ناموفق بود: " + error.message); return; }
          }
        }
        makeRoundRobin(groups[i], groupName, "مرحله گروهی - ");
      }
    } else if (selectedCompetition.format === "single_match") {
      if (list.length !== 2) { notify("برای مسابقه تک‌بازی باید دقیقاً دو تیم ثبت شده باشد."); return; }
      fixtures.push({ competition_id: selectedCompetition.id, home_team_id: list[0].id, away_team_id: list[1].id, round_name: "مسابقه نهایی", match_number: 1, match_date: base.toISOString(), venue, status: "scheduled", created_by: user.id });
    } else if (selectedCompetition.format === "knockout") {
      const bracketSize = 2 ** Math.ceil(Math.log2(list.length));
      if (bracketSize !== list.length) { notify("برای قرعه‌کشی حذفی، تعداد تیم‌ها باید ۲، ۴، ۸، ۱۶ یا ۳۲ باشد."); return; }
      const participants = list;
      for (let i = 0; i < participants.length; i += 2) {
        const when = new Date(base); when.setDate(base.getDate() + i / 2);
        fixtures.push({ competition_id: selectedCompetition.id, home_team_id: participants[i].id, away_team_id: participants[i + 1].id, round_name: "حذفی - " + (participants.length === 2 ? "فینال" : participants.length === 4 ? "نیمه‌نهایی" : participants.length === 8 ? "یک‌چهارم نهایی" : participants.length === 16 ? "یک‌هشتم نهایی" : "دور اول"), match_number: fixtures.length + 1, match_date: when.toISOString(), venue, status: "scheduled", created_by: user.id });
      }
    } else {
      makeRoundRobin(list);
    }
    if (!fixtures.length) { notify("برای این تعداد تیم مسابقه‌ای ساخته نشد."); return; }
    const { error } = await supabase.from("matches").insert(fixtures);
    if (error) { notify("ساخت برنامه بازی‌ها ناموفق بود: " + error.message); return; }
    notify(fixtures.length + " مسابقه ساخته شد."); await loadData();
    await loadCompetitionDetails(selectedCompetition);
  };

  const generateKnockoutFromGroups = async () => {
    if (!user || !selectedCompetition || standings.length < 4) { notify("برای ساخت مرحله حذفی حداقل چهار تیم لازم است."); return; }
    const groupNames = [...new Set(standings.map(r => r.group_name).filter(Boolean))].sort();
    if (![2,4,8].includes(groupNames.length)) { notify("تعداد گروه‌ها برای صعود مستقیم باید ۲، ۴ یا ۸ باشد."); return; }
    const currentGroupMatches = matches.filter(m => m.competition_id === selectedCompetition.id && (m.round_name || "").startsWith("مرحله گروهی"));
    if (!currentGroupMatches.length || currentGroupMatches.some(m => m.status !== "finished")) { notify("ابتدا تمام مسابقات مرحله گروهی را نهایی کن."); return; }
    if (matches.some(m => m.competition_id === selectedCompetition.id && (m.round_name || "").startsWith("حذفی"))) { notify("مرحله حذفی قبلاً ساخته شده است."); return; }
    const qualifiers = groupNames.map(name => standings.filter(r => r.group_name === name).sort((a,b) => b.points-a.points || b.goal_difference-a.goal_difference || b.goals_for-a.goals_for).slice(0,2));
    if (qualifiers.some(g => g.length < 2)) { notify("در هر گروه باید حداقل دو تیم وجود داشته باشد."); return; }
    const fixtures = [];
    const firstKnockoutStage = qualifiers.length * 2 === 4 ? "حذفی - نیمه‌نهایی" : qualifiers.length * 2 === 8 ? "حذفی - یک‌چهارم نهایی" : "حذفی - یک‌هشتم نهایی";
    for (let i = 0; i + 1 < qualifiers.length; i += 2) {
      const a = qualifiers[i], b = qualifiers[i + 1];
      fixtures.push({ competition_id:selectedCompetition.id, home_team_id:a[0].team_id, away_team_id:b[1].team_id, round_name:"حذفی - " + (qualifiers.length * 2 === 4 ? "نیمه‌نهایی" : qualifiers.length * 2 === 8 ? "یک‌چهارم نهایی" : "دور اول"), match_number:fixtures.length+1, match_date:new Date().toISOString(), venue:selectedCompetition.venue || null, status:"scheduled", created_by:user.id });
      fixtures.push({ competition_id:selectedCompetition.id, home_team_id:b[0].team_id, away_team_id:a[1].team_id, round_name:firstKnockoutStage, match_number:fixtures.length+1, match_date:new Date().toISOString(), venue:selectedCompetition.venue || null, status:"scheduled", created_by:user.id });
    }
    const { error } = await supabase.from("matches").insert(fixtures);
    if (error) { notify("ساخت مرحله حذفی ناموفق بود: " + error.message); return; }
    notify("مرحله حذفی ساخته شد."); await loadData();
  };

  const generateNextKnockoutRound = async () => {
    if (!user || !selectedCompetition) return;
    const knockout = matches.filter(m => m.competition_id === selectedCompetition.id && (m.round_name || "").startsWith("حذفی"));
    if (!knockout.length) { notify("هنوز مرحله حذفی ساخته نشده است."); return; }
    const stageOrder = ["حذفی - دور اول","حذفی - یک‌هشتم نهایی","حذفی - یک‌چهارم نهایی","حذفی - نیمه‌نهایی","حذفی - فینال"];
    const latestName = stageOrder.filter(name => knockout.some(m => m.round_name === name)).slice(-1)[0] || [...new Set(knockout.map(m => m.round_name))].slice(-1)[0];
    const latest = knockout.filter(m => m.round_name === latestName);
    if (latest.some(m => m.status !== "finished")) { notify("ابتدا تمام بازی‌های این مرحله را نهایی کن."); return; }
    const winners = [];
    for (const m of latest) {
      if (m.home_score === m.away_score) { notify("یک بازی مساوی است؛ برای تعیین برنده نتیجه نهایی را اصلاح کن."); return; }
      winners.push(m.home_score > m.away_score ? m.home_team_id : m.away_team_id);
    }
    if (winners.length < 2) { notify("رقابت به فینال رسیده یا تیم کافی برای مرحله بعد وجود ندارد."); return; }
    const nextName = "حذفی - " + (winners.length === 2 ? "فینال" : winners.length === 4 ? "نیمه‌نهایی" : winners.length === 8 ? "یک‌چهارم نهایی" : "دور بعدی");
    const fixtures = [];
    for (let i = 0; i + 1 < winners.length; i += 2) {
      fixtures.push({ competition_id:selectedCompetition.id, home_team_id:winners[i], away_team_id:winners[i+1], round_name:nextName, match_number:i/2+1, match_date:new Date().toISOString(), venue:selectedCompetition.venue || null, status:"scheduled", created_by:user.id });
    }
    const { error } = await supabase.from("matches").insert(fixtures);
    if (error) { notify("ساخت مرحله بعدی ناموفق بود: " + error.message); return; }
    notify("برنامه " + nextName + " ساخته شد."); await loadData();
  };
  const saveMatchResult = async e => {
    e.preventDefault(); if (!user || !selectedMatch) return;
    const { error } = await supabase.from("matches").update({ home_score: Math.max(0, Number(matchForm.home_score)), away_score: Math.max(0, Number(matchForm.away_score)), status: matchForm.status, match_date: matchForm.match_date ? new Date(matchForm.match_date).toISOString() : selectedMatch.match_date, referee: matchForm.referee.trim() || null, notes: matchForm.notes.trim() || null }).eq("id", selectedMatch.id);
    if (error) { notify("ثبت نتیجه ناموفق بود: " + error.message); return; }
    notify("نتیجه مسابقه ذخیره شد."); await loadData();
    const fresh = matches.find(m => m.id === selectedMatch.id) || selectedMatch;
    setSelectedMatch({ ...fresh, home_score: Number(matchForm.home_score), away_score: Number(matchForm.away_score), status: matchForm.status, match_date: matchForm.match_date ? new Date(matchForm.match_date).toISOString() : selectedMatch.match_date, referee: matchForm.referee, notes: matchForm.notes });
    if (selectedCompetition?.id === selectedMatch.competition_id) await loadCompetitionDetails(selectedCompetition);
  };
  const addMatchEvent = async e => {
    e.preventDefault(); if (!user || !selectedMatch || !eventForm.team_id) return;
    const { error } = await supabase.from("match_events").insert({ match_id: selectedMatch.id, team_id: eventForm.team_id, player_id: eventForm.player_id || null, event_type: eventForm.event_type, minute: eventForm.minute ? Number(eventForm.minute) : null, created_by: user.id, notes: eventForm.notes.trim() || null });
    if (error) { notify("ثبت رویداد ناموفق بود: " + error.message); return; }
    notify("رویداد مسابقه ثبت شد."); setEventForm({ team_id: "", player_id: "", event_type: "goal", minute: "", notes: "" }); await loadMatchEvents(selectedMatch);
  };
  const createManualMatch = async () => {
    if (!user || !selectedCompetition || !canManageCompetition) return;
    if (!manualHomeTeamId || !manualAwayTeamId || manualHomeTeamId === manualAwayTeamId) { notify("دو تیم متفاوت برای مسابقه دستی انتخاب کن."); return; }
    const home = registeredTeams.find(x=>x.team?.id===manualHomeTeamId)?.team;
    const away = registeredTeams.find(x=>x.team?.id===manualAwayTeamId)?.team;
    if (!home || !away) { notify("تیم انتخاب‌شده در این رقابت ثبت نشده است."); return; }
    const now = new Date(); const todayLocal = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
    const scheduled = manualMatchDateTime ? new Date(manualMatchDateTime) : new Date(`${fixtureDate || todayLocal}T${fixtureTime || "16:00"}:00`);
    const { error } = await supabase.from("matches").insert({ competition_id:selectedCompetition.id, home_team_id:home.id, away_team_id:away.id, round_name:manualRoundName.trim() || "قرعه‌کشی دستی", match_number:matches.filter(m=>m.competition_id===selectedCompetition.id).length+1, match_date:scheduled.toISOString(), venue:fixtureVenue.trim() || selectedCompetition.venue || null, status:"scheduled", created_by:user.id });
    if (error) { notify("ثبت مسابقه دستی ناموفق بود: " + error.message); return; }
    setManualHomeTeamId(""); setManualAwayTeamId(""); setManualMatchDateTime("");
    notify("مسابقه به‌صورت دستی به برنامه رقابت اضافه شد."); await loadData();
  };
  const deleteTeam = async team => {
    if (!user || !(isPlatformAdmin || team.created_by === user.id)) return;
    if (!window.confirm(`تیم «${team.name}» و تمام سوابق وابسته آن از جمله بازیکنان، مسابقات و نتایج حذف شود؟ این کار قابل بازگشت نیست.`)) return;
    const { data: relatedMatches, error: matchLookupError } = await supabase.from("matches").select("id").or(`home_team_id.eq.${team.id},away_team_id.eq.${team.id}`);
    if (matchLookupError) { notify("بررسی مسابقات وابسته ناموفق بود: " + matchLookupError.message); return; }
    const matchIds = (relatedMatches || []).map(m=>m.id);
    if (matchIds.length) {
      const { error } = await supabase.from("match_events").delete().in("match_id", matchIds);
      if (error) { notify("حذف رویدادهای مسابقات ناموفق بود: " + error.message); return; }
      const { error: deleteMatchesError } = await supabase.from("matches").delete().in("id", matchIds);
      if (deleteMatchesError) { notify("حذف مسابقات وابسته ناموفق بود: " + deleteMatchesError.message); return; }
    }
    for (const table of ["competition_teams","team_memberships","players"]) {
      const { error } = await supabase.from(table).delete().eq("team_id", team.id);
      if (error) { notify(`حذف اطلاعات وابسته از ${table} ناموفق بود: ` + error.message); return; }
    }
    const { error } = await supabase.from("teams").delete().eq("id", team.id);
    if (error) { notify("حذف تیم ناموفق بود: " + error.message); return; }
    setSelectedTeam(null); notify("تیم و سوابق وابسته حذف شد."); await loadData();
    if (selectedCompetition) await loadCompetitionDetails(selectedCompetition);
  };
  const deleteCompetition = async competition => {
    if (!user || !(isPlatformAdmin || isCompetitionAdmin || competition.created_by === user.id)) return;
    if (!window.confirm(`رقابت «${competition.title}» همراه با تمام مسابقات، نتایج، گل‌ها، عضویت‌ها و اخبار آن حذف شود؟ این کار قابل بازگشت نیست.`)) return;
    const { data: relatedMatches, error: lookupError } = await supabase.from("matches").select("id").eq("competition_id", competition.id);
    if (lookupError) { notify("بررسی مسابقات رقابت ناموفق بود: " + lookupError.message); return; }
    const ids=(relatedMatches||[]).map(m=>m.id);
    if(ids.length){ const {error}=await supabase.from("match_events").delete().in("match_id",ids); if(error){notify("حذف رویدادها ناموفق بود: "+error.message);return;} const {error:me}=await supabase.from("matches").delete().eq("competition_id",competition.id); if(me){notify("حذف مسابقات ناموفق بود: "+me.message);return;} }
    for (const table of ["competition_teams","competition_memberships","news_posts"]) {
      const { error } = await supabase.from(table).delete().eq("competition_id", competition.id);
      if (error) { notify(`حذف اطلاعات وابسته از ${table} ناموفق بود: ` + error.message); return; }
    }
    const { error } = await supabase.from("competitions").delete().eq("id", competition.id);
    if (error) { notify("حذف رقابت ناموفق بود: " + error.message); return; }
    setSelectedCompetition(null); setRegisteredTeams([]); notify("رقابت و اطلاعات وابسته حذف شد."); await loadData();
  };
  const updateCompetitionStatus = async status => {
    if (!user || !selectedCompetition) return;
    const { error } = await supabase.from("competitions").update({ status }).eq("id", selectedCompetition.id);
    if (error) { notify("تغییر وضعیت رقابت ناموفق بود: " + error.message); return; }
    const next = { ...selectedCompetition, status };
    setSelectedCompetition(next);
    setCompetitions(old => old.map(c => c.id === next.id ? next : c));
    notify("وضعیت رقابت تغییر کرد.");
  };
  const saveOfficialLineup = async e => {
    e.preventDefault(); if (!selectedTeam || !canManageTeam) return;
    if (lineupSelection.length > 11) { notify("ترکیب رسمی حداکثر ۱۱ بازیکن دارد."); return; }
    const { error } = await supabase.from("teams").update({ official_lineup: lineupSelection, lineup_formation: lineupFormation }).eq("id", selectedTeam.id);
    if (error) { notify("ذخیره ترکیب رسمی ناموفق بود: " + error.message); return; }
    setSelectedTeam({ ...selectedTeam, official_lineup: lineupSelection, lineup_formation: lineupFormation }); notify("ترکیب رسمی تیم ذخیره شد.");
  };
  const addCompetitionRole = async e => {
    e.preventDefault(); if (!user || !selectedCompetition || !roleForm.user_id.trim()) return;
    const { error } = await supabase.from("competition_memberships").upsert({ competition_id: selectedCompetition.id, user_id: roleForm.user_id.trim(), role: roleForm.role }, { onConflict: "competition_id,user_id" });
    if (error) notify("ثبت دسترسی ناموفق بود: " + error.message);
    else { notify("دسترسی کاربر ثبت شد."); setRoleForm({ user_id: "", role: "scorekeeper" }); setShowRoleForm(false); }
  };
  const addTeamRole = async e => {
    e.preventDefault(); if (!user || !selectedTeam || !teamRoleForm.user_id.trim()) return;
    const { error } = await supabase.from("team_memberships").upsert({ team_id: selectedTeam.id, user_id: teamRoleForm.user_id.trim(), role: teamRoleForm.role }, { onConflict: "team_id,user_id" });
    if (error) notify("ثبت مدیر تیم ناموفق بود: " + error.message);
    else { notify("دسترسی مدیر تیم ثبت شد."); setTeamRoleForm({ user_id: "", role: "manager" }); }
  };
  const publishNews = async e => {
    e.preventDefault(); if (!user || !selectedCompetition || !newsForm.title.trim() || !newsForm.body.trim()) return;
    const { error } = await supabase.from("news_posts").insert({ competition_id: selectedCompetition.id, title: newsForm.title.trim(), body: newsForm.body.trim(), is_published: true, created_by: user.id });
    if (error) notify("انتشار خبر ناموفق بود: " + error.message);
    else { notify("خبر منتشر شد."); setNewsForm({ title: "", body: "" }); }
  };

  const myTeams = useMemo(() => teams.filter(t => isPlatformAdmin || t.created_by === user?.id || managedTeamIds.includes(t.id)), [teams, user?.id, isPlatformAdmin, managedTeamIds]);
  const teamsById = useMemo(() => Object.fromEntries(teams.map(t=>[t.id,t])), [teams]);
  const playersById = useMemo(() => Object.fromEntries(teams.flatMap(t=>(t.players||[]).map(p=>[p.id,p]))), [teams]);
  const filteredTeams = useMemo(() => teams.filter(t => (t.name || "").toLowerCase().includes(teamSearch.trim().toLowerCase())), [teams, teamSearch]);
  const filteredCompetitions = useMemo(() => competitions.filter(c => (c.title || "").toLowerCase().includes(competitionSearch.trim().toLowerCase())), [competitions, competitionSearch]);
  const filteredMatches = useMemo(() => matches.filter(m => matchFilter === "all" || m.status === matchFilter), [matches, matchFilter]);
  const upcomingMatches = matches.filter(m => m.status === "scheduled").slice(0, 4);
  const activeCompetitions = competitions.filter(c => c.status === "active" || c.status === "registration").length;
  const canManageCompetition = !!user && !!selectedCompetition && (isCompetitionAdmin || selectedCompetition.created_by === user.id || competitionRole === "organizer" || competitionRole === "admin");
  const canManageTeam = !!user && !!selectedTeam && (isPlatformAdmin || selectedTeam.created_by === user.id || teamRole === "manager" || teamRole === "editor");
  const canManageSelectedMatch = !!user && !!selectedMatch && (isPlatformAdmin || selectedMatch.created_by === user.id || selectedMatch.competition?.created_by === user.id || ["organizer","admin","scorekeeper","referee"].includes(matchRole));

  const handleBack = useCallback(() => {
    if (settingsPage) { setSettingsPage(null); return; }
    if (showTeamForm) { setShowTeamForm(false); return; }
    if (showPlayerForm) { setShowPlayerForm(false); return; }
    if (showCompetitionForm) { setShowCompetitionForm(false); return; }
    if (showMatchForm) { setShowMatchForm(false); return; }
    if (showRoleForm) { setShowRoleForm(false); return; }
    if (selectedMatch) { setSelectedMatch(null); return; }
    if (selectedTeam) { setSelectedTeam(null); return; }
    if (selectedCompetition) { setSelectedCompetition(null); setRegisteredTeams([]); return; }
    if (active !== "home") { setActive("home"); return; }
  }, [active, settingsPage, selectedMatch, selectedTeam, selectedCompetition, showTeamForm, showPlayerForm, showCompetitionForm, showMatchForm, showRoleForm]);

  useEffect(() => {
    let listener; let mounted = true;
    CapacitorApp.addListener("backButton", () => handleBack()).then(value => { listener = value; if (!mounted) value.remove(); }).catch(() => {});
    const onKeyDown = event => { if (event.key === "Escape" || (event.key === "Backspace" && !["INPUT","TEXTAREA"].includes(event.target?.tagName))) handleBack(); };
    window.addEventListener("keydown", onKeyDown);
    return () => { mounted = false; listener?.remove(); window.removeEventListener("keydown", onKeyDown); };
  }, [handleBack]);

  return (
    <div className="app-shell" data-mode={mode} data-accent={accent}>
      <header className="topbar">
        <div className="brand"><div className="brand-mark"><img src={appIcon} alt="نشان فوتبال جیجه"/></div><div><strong>فوتبال جیجه</strong><span>JIJA FOOTBALL · جامعه فوتبال جیجه</span></div></div>
        <div className="topbar-actions"><span className="online-indicator"><i/> آنلاین</span><button className="icon-button theme-toggle" aria-label={mode === "light" ? "فعال‌سازی حالت تاریک" : "فعال‌سازی حالت روشن"} onClick={() => saveMode(mode === "light" ? "dark" : "light")}>{mode === "light" ? <Moon size={24}/> : <Sun size={24}/>}</button></div>
      </header>
      <main className="content">
        {message && <div className="notice-bar"><span>{message}</span><button onClick={() => setMessage("")}><X size={15}/></button></div>}
        {busy && <div className="loading-line"><span/> در حال همگام‌سازی اطلاعات...</div>}

        {active === "home" && <section className="home-page">
          <section className="welcome"><div className="welcome-copy"><span className="eyebrow">جامعه فوتبال جیجه</span><h1>فوتبال جیجه؛ خانه رقابت‌ها</h1><p>تیم‌ها، بازیکنان و افتخارهای فوتبال جیجه در یک‌جا</p></div><div className="ball-art">⚽</div></section>
          <div className="home-metrics">
            <div className="metric-card"><span><Trophy size={18}/></span><strong>{competitions.length}</strong><small>رقابت‌ها</small></div>
            <div className="metric-card"><span><Users size={18}/></span><strong>{teams.length}</strong><small>تیم‌ها</small></div>
            <div className="metric-card"><span><CalendarDays size={18}/></span><strong>{matches.length}</strong><small>مسابقات</small></div>
            <div className="metric-card"><span><Flag size={18}/></span><strong>{activeCompetitions}</strong><small>در جریان</small></div>
          </div>
          <div className="section-heading"><div><span className="eyebrow">مرکز برنامه</span><h2>دسترسی سریع</h2></div></div>
          <div className="feature-grid">
            {isCompetitionAdmin && <button className="feature-card" onClick={() => { setActive("competitions"); setShowCompetitionForm(true); }}><span className="feature-icon"><Plus size={22}/></span><strong>ایجاد تورنمنت رسمی</strong><small>ویژه مدیران برگزاری</small><ChevronLeft className="card-arrow" size={17}/></button>}
            <button className="feature-card" onClick={() => setActive("teams")}><span className="feature-icon"><Users size={22}/></span><strong>مدیریت تیم‌ها</strong><small>باشگاه و بازیکنان</small><ChevronLeft className="card-arrow" size={17}/></button>
            <button className="feature-card" onClick={() => setActive("matches")}><span className="feature-icon"><CalendarDays size={22}/></span><strong>برنامه بازی‌ها</strong><small>نتایج و گزارش مسابقه</small><ChevronLeft className="card-arrow" size={17}/></button>
            <button className="feature-card" onClick={() => setActive("stats")}><span className="feature-icon"><Medal size={22}/></span><strong>جدول و گلزنان</strong><small>آمار خودکار رقابت‌ها</small><ChevronLeft className="card-arrow" size={17}/></button>
          </div>
          <Panel><div className="panel-heading"><div><span className="eyebrow">برنامه پیش‌رو</span><h2>مسابقات آینده</h2></div><button className="text-button" onClick={() => setActive("matches")}>همه مسابقات <ChevronLeft size={15}/></button></div>
            {upcomingMatches.length ? <div className="compact-match-list">{upcomingMatches.map(m => <button className="compact-match" key={m.id} onClick={() => loadMatchEvents(m)}><div className="compact-match-team"><TeamBadge team={m.home} size={34}/><strong>{m.home?.name || "تیم میزبان"}</strong><small>{m.competition?.title || "رقابت"}</small></div><span className="versus">VS</span><div className="compact-match-team match-away"><TeamBadge team={m.away} size={34}/><strong>{m.away?.name || "تیم مهمان"}</strong><small>{dateTimeLabel(m.match_date)}</small></div></button>)}</div> : <Empty icon={CalendarDays} title="هنوز مسابقه‌ای برنامه‌ریزی نشده" detail="با ایجاد رقابت، ثبت تیم‌ها و قرعه‌کشی، برنامه بازی‌ها در این قسمت نمایش داده می‌شود." action={<button className="primary-button" onClick={() => setActive("competitions")}>مشاهده رقابت‌ها</button>}/>}
          </Panel>
          {news.length > 0 && <Panel className="news-panel"><div className="panel-heading"><div><span className="eyebrow">اطلاعیه‌ها</span><h2>آخرین خبرها</h2></div><Newspaper size={19}/></div><div className="news-list">{news.map(item=><article className="news-item" key={item.id}><strong>{item.title}</strong><p>{item.body}</p><small>{item.competition?.title || item.team?.name || "جیجه فوتبال"} · {dateLabel(item.created_at)}</small></article>)}</div></Panel>}
          <div className="home-footer"><Shield size={15}/> اطلاعات این سامانه در پایگاه داده مستقل جیجه فوتبال نگهداری می‌شود.</div>
        </section>}

        {active === "competitions" && <section className="competitions-page">
          {selectedCompetition ? <>
            <button className="back-link" onClick={() => { setSelectedCompetition(null); setRegisteredTeams([]); }}><ArrowRight size={17}/> بازگشت به رقابت‌ها</button>
            <div className="competition-hero"><div className="competition-mark"><Trophy size={28}/></div><div className="competition-copy"><span className="eyebrow">{KIND_LABEL[selectedCompetition.kind] || "رقابت"} · {selectedCompetition.season || "بدون فصل"}</span><h1>{selectedCompetition.title}</h1><p><MapPin size={13}/> {selectedCompetition.city || "شهر مشخص نشده"} <span>•</span> {STATUS_LABEL[selectedCompetition.status]}</p></div></div>
            {selectedCompetition.description && <Panel><p className="competition-description">{selectedCompetition.description}</p></Panel>}
            {canManageCompetition && <div className="competition-admin-actions"><Panel className="competition-status-panel"><div><strong>وضعیت رقابت</strong><small>وضعیت فعلی و انتشار رقابت را کنترل کن.</small></div><select value={selectedCompetition.status} onChange={e=>updateCompetitionStatus(e.target.value)}><option value="draft">پیش‌نویس</option><option value="registration">ثبت‌نام</option><option value="active">در جریان</option><option value="completed">پایان‌یافته</option><option value="cancelled">لغوشده</option></select></Panel><button className="danger-action" onClick={()=>deleteCompetition(selectedCompetition)}><Trash2 size={16}/> حذف رقابت</button></div>}
            <div className="section-heading"><div><span className="eyebrow">تیم‌های شرکت‌کننده</span><h2>فهرست تیم‌ها ({registeredTeams.length})</h2></div></div>
            {canManageCompetition && <div className="panel inline-form"><Field label="افزودن تیم به رقابت"><select defaultValue="" onChange={e => { addTeamToCompetition(e.target.value); e.target.value = ""; }}><option value="">انتخاب تیم از فهرست تیم‌ها</option>{myTeams.filter(t => !registeredTeams.some(x => x.team?.id === t.id)).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field></div>}
            {registeredTeams.length ? <div className="registered-team-grid">{registeredTeams.map(row => <div className="registered-team" key={row.id}><TeamBadge team={row.team} size={42}/><div><strong>{row.team?.name}</strong><small>{row.group_name || "بدون گروه"} · {row.team?.city || "—"}</small></div>{canManageCompetition && <button className="delete-button" onClick={() => removeTeamFromCompetition(row)}><Trash2 size={15}/></button>}</div>)}</div> : <Empty icon={Users} title="تیمی به این رقابت اضافه نشده" detail="ابتدا تیم‌ها را در بخش مدیریت تیم‌ها بساز و سپس به این رقابت اضافه کن." action={<button className="primary-button" onClick={() => setActive("teams")}>رفتن به تیم‌ها</button>}/>}
            {canManageCompetition && <Panel className="fixture-panel"><div className="panel-heading"><div><span className="eyebrow">برنامه‌ریزی</span><h2>قرعه‌کشی لیگ دوره‌ای</h2></div><Shuffle size={20}/></div><p>برنامه رفت یک‌دوره‌ای به‌صورت خودکار ساخته می‌شود. در صورت فرد بودن تعداد تیم‌ها، هر هفته یک تیم استراحت دارد.</p><div className="form-two"><Field label="تاریخ شروع"><input type="date" value={fixtureDate} onChange={e=>setFixtureDate(e.target.value)}/></Field><Field label="ساعت شروع"><input type="time" value={fixtureTime} onChange={e=>setFixtureTime(e.target.value)}/></Field></div><Field label="زمین مسابقه"><input value={fixtureVenue} onChange={e=>setFixtureVenue(e.target.value)} placeholder="نام ورزشگاه"/></Field><button className="primary-button form-submit" disabled={registeredTeams.length < 2} onClick={generateFixtures}><Shuffle size={16}/> قرعه‌کشی خودکار</button><div className="manual-draw"><div className="panel-heading"><div><span className="eyebrow">انتخاب برگزارکننده</span><h3>قرعه‌کشی دستی</h3></div><Pencil size={18}/></div><div className="form-two"><Field label="تیم میزبان"><select value={manualHomeTeamId} onChange={e=>setManualHomeTeamId(e.target.value)}><option value="">انتخاب تیم</option>{registeredTeams.map(row=><option key={row.team?.id} value={row.team?.id}>{row.team?.name}</option>)}</select></Field><Field label="تیم مهمان"><select value={manualAwayTeamId} onChange={e=>setManualAwayTeamId(e.target.value)}><option value="">انتخاب تیم</option>{registeredTeams.map(row=><option key={row.team?.id} value={row.team?.id}>{row.team?.name}</option>)}</select></Field></div><Field label="نام مرحله / دور"><input value={manualRoundName} onChange={e=>setManualRoundName(e.target.value)} placeholder="مثلاً نیمه‌نهایی"/></Field><Field label="تاریخ و ساعت این مسابقه"><input type="datetime-local" value={manualMatchDateTime} onChange={e=>setManualMatchDateTime(e.target.value)}/></Field><button className="secondary-button" disabled={!manualHomeTeamId || !manualAwayTeamId || manualHomeTeamId===manualAwayTeamId} onClick={createManualMatch}><Plus size={16}/> افزودن مسابقه دستی</button></div></Panel>}
            {canManageCompetition && selectedCompetition.format === "groups_knockout" && <button className="secondary-button stage-action" onClick={generateKnockoutFromGroups}><Trophy size={15}/> ساخت مرحله حذفی از تیم‌های برتر گروه‌ها</button>}
            {canManageCompetition && matches.some(m => m.competition_id === selectedCompetition.id && (m.round_name || "").startsWith("حذفی")) && <button className="secondary-button stage-action" onClick={generateNextKnockoutRound}><ChevronLeft size={15}/> ساخت مرحله بعدی حذفی</button>}
            <div className="section-heading"><div><span className="eyebrow">رده‌بندی زنده</span><h2>جدول رقابت</h2></div></div>
            <StandingsTable rows={standings} teamsById={teamsById}/>
            <div className="section-heading"><div><span className="eyebrow">آمار بازیکنان</span><h2>برترین گلزنان</h2></div></div>
            <ScorersList rows={scorers} playersById={playersById} teamsById={teamsById}/>
            {canManageCompetition && <Panel className="role-panel"><div className="panel-heading"><div><span className="eyebrow">سطح دسترسی</span><h2>مدیران و ثبت‌کنندگان نتیجه</h2></div><button className="secondary-button" onClick={() => setShowRoleForm(v => !v)}>افزودن کاربر</button></div>
              <p>برای افزودن مدیر یا ثبت‌کننده نتیجه، شناسه کاربری او را از حسابش دریافت کن.</p>
              {showRoleForm && <form className="form-stack" onSubmit={addCompetitionRole}><Field label="شناسه کاربری (UUID)"><input value={roleForm.user_id} onChange={e=>setRoleForm({...roleForm,user_id:e.target.value})} required placeholder="شناسه حساب کاربر"/></Field><Field label="نقش"><select value={roleForm.role} onChange={e=>setRoleForm({...roleForm,role:e.target.value})}><option value="admin">مدیر رقابت</option><option value="scorekeeper">ثبت‌کننده نتایج</option><option value="referee">داور</option></select></Field><button className="primary-button" type="submit">ثبت دسترسی</button></form>}
            </Panel>}
            {canManageCompetition && <Panel><div className="panel-heading"><div><span className="eyebrow">رسانه رقابت</span><h2>انتشار خبر</h2></div><Newspaper size={19}/></div><form className="form-stack" onSubmit={publishNews}><Field label="عنوان خبر"><input value={newsForm.title} onChange={e=>setNewsForm({...newsForm,title:e.target.value})} required placeholder="عنوان خبر"/></Field><Field label="متن خبر"><textarea value={newsForm.body} onChange={e=>setNewsForm({...newsForm,body:e.target.value})} rows="3" required placeholder="متن خبر یا اطلاعیه"/></Field><button className="primary-button" type="submit">انتشار خبر</button></form></Panel>}
          </> : <>
            <PageTitle eyebrow="لیگ‌ها و جام‌ها" title="مدیریت رقابت‌ها" description="رقابت‌های شهرها و برگزارکنندگان را ایجاد و مدیریت کن." action={isCompetitionAdmin ? <button className="primary-button" onClick={() => setShowCompetitionForm(v => !v)}><Plus size={18}/> تورنمنت جدید</button> : null}/>
            {!user && <Panel className="auth-required"><strong>برای ایجاد رقابت وارد حساب شو</strong><p>هواداران بدون ورود می‌توانند رقابت‌های عمومی را ببینند؛ برای ایجاد و مدیریت باید وارد حساب شوی.</p><button className="primary-button" onClick={() => setActive("settings")}>ورود به حساب</button></Panel>}
            <div className="search-box competition-search"><Search size={17}/><input value={competitionSearch} onChange={e=>setCompetitionSearch(e.target.value)} placeholder="جستجوی نام لیگ یا جام..."/></div>
            {showCompetitionForm && user && isCompetitionAdmin && <Panel className="form-panel"><div className="form-title"><strong>ایجاد رقابت جدید</strong><button className="close-button" onClick={() => setShowCompetitionForm(false)}><X size={18}/></button></div><form className="form-stack" onSubmit={addCompetition}>
              <Field label="نام رقابت"><input value={competitionForm.title} onChange={e=>setCompetitionForm({...competitionForm,title:e.target.value})} placeholder="مثلاً لیگ برتر اسلام‌قلعه" required/></Field>
              <div className="form-two"><Field label="نوع رقابت"><select value={competitionForm.kind} onChange={e=>setCompetitionForm({...competitionForm,kind:e.target.value})}><option value="league">لیگ</option><option value="cup">جام حذفی</option><option value="friendly">دوستانه</option><option value="tournament">تورنمنت</option><option value="special">مسابقه ویژه</option></select></Field><Field label="فرمت"><select value={competitionForm.format} onChange={e=>setCompetitionForm({...competitionForm,format:e.target.value})}><option value="round_robin">لیگ دوره‌ای</option><option value="groups_knockout">گروهی و حذفی</option><option value="knockout">حذفی</option><option value="single_match">تک‌بازی</option></select></Field></div>
              <div className="form-two"><Field label="فصل / سال"><input value={competitionForm.season} onChange={e=>setCompetitionForm({...competitionForm,season:e.target.value})}/></Field><Field label="شهر"><input value={competitionForm.city} onChange={e=>setCompetitionForm({...competitionForm,city:e.target.value})} placeholder="مثلاً هرات"/></Field></div>
              <Field label="ورزشگاه"><input value={competitionForm.venue} onChange={e=>setCompetitionForm({...competitionForm,venue:e.target.value})} placeholder="نام زمین یا ورزشگاه"/></Field>
              <div className="form-two"><Field label="تاریخ آغاز"><input type="date" value={competitionForm.start_date} onChange={e=>setCompetitionForm({...competitionForm,start_date:e.target.value})}/></Field><Field label="تاریخ پایان"><input type="date" value={competitionForm.end_date} onChange={e=>setCompetitionForm({...competitionForm,end_date:e.target.value})}/></Field></div>
              <Field label="توضیحات"><textarea rows="3" value={competitionForm.description} onChange={e=>setCompetitionForm({...competitionForm,description:e.target.value})} placeholder="قوانین یا توضیحات رقابت"/></Field>
              {isCompetitionAdmin && <label className="check-field"><input type="checkbox" checked={competitionForm.is_public} onChange={e=>setCompetitionForm({...competitionForm,is_public:e.target.checked})}/> انتشار رسمی برای همه کاربران</label>}
              <button className="primary-button form-submit" type="submit">ایجاد رقابت</button>
            </form></Panel>}
            <div className="competition-grid">{filteredCompetitions.map(c=><button className="competition-card" key={c.id} onClick={() => openCompetition(c)}><span className="competition-card-mark"><Trophy size={21}/></span><span className="competition-card-copy"><strong>{c.title}</strong><small>{KIND_LABEL[c.kind]} · {c.city || "بدون شهر"} · {c.season || "—"}</small><em className={"status-chip status-" + c.status}>{STATUS_LABEL[c.status]}</em></span><ChevronLeft size={18}/></button>)}</div>
            {!filteredCompetitions.length && <Empty icon={Trophy} title="رقابتی پیدا نشد" detail="اولین لیگ، جام یا تورنمنت را بساز تا مدیریت آن را آغاز کنی." action={isCompetitionAdmin ? <button className="primary-button" onClick={() => setShowCompetitionForm(true)}><Plus size={18}/> ایجاد تورنمنت</button> : null}/>}
          </>}
        </section>}

        {active === "matches" && <section className="matches-page">
          <PageTitle eyebrow="مرکز مسابقات" title="برنامه و نتایج" description="بازی‌ها، نتایج، گل‌ها و کارت‌های مسابقات را پیگیری کن."/>
          {selectedMatch ? <>
            <button className="back-link" onClick={() => setSelectedMatch(null)}><ArrowRight size={17}/> بازگشت به مسابقات</button>
            <Panel className="match-detail-card"><span className="eyebrow">{selectedMatch.competition?.title || "مسابقه"} · {selectedMatch.round_name || "مرحله گروهی"}</span><div className="scoreboard"><div><TeamBadge team={selectedMatch.home} size={56}/><strong>{selectedMatch.home?.name || "میزبان"}</strong></div><div className="score-numbers"><strong>{selectedMatch.home_score ?? 0}</strong><i>:</i><strong>{selectedMatch.away_score ?? 0}</strong><small>{MATCH_LABEL[selectedMatch.status]}</small></div><div><TeamBadge team={selectedMatch.away} size={56}/><strong>{selectedMatch.away?.name || "مهمان"}</strong></div></div><div className="match-meta"><span><Clock3 size={14}/>{dateTimeLabel(selectedMatch.match_date)}</span><span><MapPin size={14}/>{selectedMatch.venue || "زمین مشخص نشده"}</span></div></Panel>
            {canManageSelectedMatch && <Panel><div className="panel-heading"><div><span className="eyebrow">مدیریت نتیجه</span><h2>ثبت نتیجه مسابقه</h2></div><Pencil size={18}/></div><form className="form-stack" onSubmit={saveMatchResult}><div className="score-inputs"><Field label="گل میزبان"><input type="number" min="0" value={matchForm.home_score} onChange={e=>setMatchForm({...matchForm,home_score:e.target.value})}/></Field><b>:</b><Field label="گل مهمان"><input type="number" min="0" value={matchForm.away_score} onChange={e=>setMatchForm({...matchForm,away_score:e.target.value})}/></Field></div><Field label="تاریخ و ساعت مسابقه"><input type="datetime-local" value={matchForm.match_date} onChange={e=>setMatchForm({...matchForm,match_date:e.target.value})}/></Field><div className="form-two"><Field label="وضعیت"><select value={matchForm.status} onChange={e=>setMatchForm({...matchForm,status:e.target.value})}><option value="scheduled">برنامه‌ریزی‌شده</option><option value="live">در حال بازی</option><option value="finished">پایان‌یافته</option><option value="postponed">به‌تعویق‌افتاده</option><option value="cancelled">لغوشده</option></select></Field><Field label="نام داور"><input value={matchForm.referee} onChange={e=>setMatchForm({...matchForm,referee:e.target.value})} placeholder="نام داور"/></Field></div><Field label="گزارش مسابقه"><textarea rows="2" value={matchForm.notes} onChange={e=>setMatchForm({...matchForm,notes:e.target.value})} placeholder="توضیحات مسابقه"/></Field><button className="primary-button form-submit" type="submit"><Save size={16}/> ذخیره نتیجه</button></form></Panel>}
            <Panel><div className="panel-heading"><div><span className="eyebrow">اتفاقات بازی</span><h2>گل‌ها و کارت‌ها</h2></div><Goal size={19}/></div>
              {events.length ? <div className="event-list">{events.map(ev=><div className="event-row" key={ev.id}><PlayerAvatar player={ev.player} size={34}/><span className={"event-symbol event-" + ev.event_type}>{ev.event_type.includes("card") ? "▰" : ev.event_type === "goal" ? "⚽" : "•"}</span><div><strong>{EVENT_LABEL[ev.event_type]}</strong><small className="event-team-line"><TeamBadge team={ev.team} size={20}/>{ev.player?.full_name || "نام بازیکن ثبت نشده"} · {ev.team?.name || ""}</small></div><b>{ev.minute != null ? ev.minute + "′" : "—"}</b></div>)}</div> : <p className="muted-note">هنوز رویدادی برای این مسابقه ثبت نشده است.</p>}
              {canManageSelectedMatch && <form className="form-stack event-form" onSubmit={addMatchEvent}><div className="form-two"><Field label="نوع رویداد"><select value={eventForm.event_type} onChange={e=>setEventForm({...eventForm,event_type:e.target.value})}>{Object.entries(EVENT_LABEL).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></Field><Field label="دقیقه"><input type="number" min="0" max="150" value={eventForm.minute} onChange={e=>setEventForm({...eventForm,minute:e.target.value})} placeholder="مثلاً ۶۵"/></Field></div><Field label="تیم"><select value={eventForm.team_id} onChange={e=>setEventForm({...eventForm,team_id:e.target.value,player_id:""})}><option value="">انتخاب تیم</option><option value={selectedMatch.home_team_id}>{selectedMatch.home?.name}</option><option value={selectedMatch.away_team_id}>{selectedMatch.away?.name}</option></select></Field><Field label="بازیکن"><select value={eventForm.player_id} onChange={e=>setEventForm({...eventForm,player_id:e.target.value})}><option value="">انتخاب بازیکن (اختیاری)</option>{(teams.find(t=>t.id===eventForm.team_id)?.players || []).map(p=><option key={p.id} value={p.id}>{p.full_name}</option>)}</select></Field><button className="primary-button" type="submit">ثبت رویداد</button></form>}
            </Panel>
          </> : <>
            <div className="filter-chips">{[["all","همه"],["scheduled","آینده"],["live","زنده"],["finished","پایان‌یافته"],["postponed","تعویق‌شده"]].map(([id,label])=><button key={id} className={matchFilter===id?"filter-chip active":"filter-chip"} onClick={()=>setMatchFilter(id)}>{label}</button>)}</div>
            <div className="match-list">{filteredMatches.map(m=><button className="match-card" key={m.id} onClick={() => loadMatchEvents(m)}><div className="match-card-top"><span>{m.competition?.title || "رقابت"} · {m.round_name || "مسابقه"}</span><em className={"status-chip status-" + m.status}>{MATCH_LABEL[m.status]}</em></div><div className="match-card-score"><span className="match-side"><TeamBadge team={m.home} size={36}/><strong>{m.home?.name || "میزبان"}</strong></span><b>{m.status === "scheduled" ? "—" : m.home_score + " : " + m.away_score}</b><span className="match-side"><TeamBadge team={m.away} size={36}/><strong>{m.away?.name || "مهمان"}</strong></span></div><div className="match-card-bottom"><span><Clock3 size={13}/>{dateTimeLabel(m.match_date)}</span><span><MapPin size={13}/>{m.venue || "زمین نامشخص"}</span></div></button>)}</div>
            {!filteredMatches.length && <Empty icon={CalendarDays} title="مسابقه‌ای در این فهرست نیست" detail="از بخش رقابت‌ها تیم‌ها را اضافه و برنامه بازی‌ها را بساز." action={<button className="primary-button" onClick={() => setActive("competitions")}>رفتن به رقابت‌ها</button>}/>}
          </>}
        </section>}

        {active === "teams" && <section className="teams-page">
          {selectedTeam ? <>
            <button className="back-link" onClick={() => setSelectedTeam(null)}><ArrowRight size={17}/> بازگشت به تیم‌ها</button>
            <div className="team-hero"><div className="team-emblem">{selectedTeam.logo_url ? <img src={selectedTeam.logo_url} alt="لوگوی تیم"/> : <Shield size={34}/>}</div><div><span className="eyebrow">باشگاه / تیم</span><h1>{selectedTeam.name}</h1><p>{selectedTeam.city || "شهر ثبت نشده"} · {(selectedTeam.players || []).length} بازیکن</p></div></div>
            <div className="section-heading"><div><span className="eyebrow">فهرست بازیکنان</span><h2>بازیکنان تیم</h2></div>{canManageTeam && <button className="primary-button" onClick={() => setShowPlayerForm(true)}><UserPlus size={16}/> افزودن</button>}</div>
            {(selectedTeam.players || []).length ? <div className="player-list">{selectedTeam.players.map(p=><div className="player-row" key={p.id}>{p.photo_url ? <img className="player-photo" src={p.photo_url} alt={p.full_name}/> : <span className="player-number">{p.jersey_number || "—"}</span>}<div className="player-info"><strong>{p.full_name}</strong><small>{p.position || "پُست ثبت نشده"}</small></div>{canManageTeam && <button className="delete-button" onClick={() => deletePlayer(p)}><Trash2 size={15}/></button>}</div>)}</div> : <Empty icon={Users} title="هنوز بازیکنی ثبت نشده" detail="فهرست بازیکنان این تیم را ثبت کن."/>}
            {canManageTeam && <Panel className="lineup-panel"><div className="panel-heading"><div><span className="eyebrow">ترکیب تیم</span><h2>ترکیب رسمی</h2></div><Shirt size={22}/></div><form className="form-stack" onSubmit={saveOfficialLineup}><Field label="سیستم بازی"><select value={lineupFormation} onChange={e=>setLineupFormation(e.target.value)}><option>4-3-3</option><option>4-4-2</option><option>4-2-3-1</option><option>3-5-2</option><option>5-3-2</option><option>3-4-3</option></select></Field><p className="muted-note">حداکثر ۱۱ بازیکن را برای ترکیب رسمی انتخاب کن.</p><div className="lineup-player-grid">{(selectedTeam.players || []).map(p=><label className="lineup-player" key={p.id}><input type="checkbox" checked={lineupSelection.includes(p.id)} onChange={e=>setLineupSelection(old=>e.target.checked?(old.length<11?[...old,p.id]:old):old.filter(id=>id!==p.id))}/><span>{p.photo_url?<img src={p.photo_url} alt=""/>:<UserRound size={18}/>}</span><b>{p.full_name}</b></label>)}</div><button className="primary-button" type="submit">اعلام ترکیب رسمی</button></form></Panel>}
            {selectedTeam.official_lineup?.length > 0 && <Panel><div className="panel-heading"><div><span className="eyebrow">ترکیب اعلام‌شده</span><h2>ترکیب رسمی {selectedTeam.lineup_formation || "4-3-3"}</h2></div><Shield size={20}/></div><div className="official-lineup-list">{(selectedTeam.players||[]).filter(p=>(selectedTeam.official_lineup||[]).includes(p.id)).map(p=><span key={p.id}>{p.photo_url?<img src={p.photo_url} alt=""/>:<UserRound size={18}/>} {p.full_name}</span>)}</div></Panel>}
            {showPlayerForm && <Panel className="form-panel"><div className="form-title"><strong>افزودن بازیکن</strong><button className="close-button" onClick={() => setShowPlayerForm(false)}><X size={18}/></button></div><form className="form-stack" onSubmit={addPlayer}><Field label="نام کامل"><input value={playerForm.full_name} onChange={e=>setPlayerForm({...playerForm,full_name:e.target.value})} required placeholder="نام بازیکن"/></Field><Field label="عکس بازیکن"><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setPlayerForm({...playerForm,photoFile:e.target.files?.[0] || null})}/></Field><div className="form-two"><Field label="شماره پیراهن"><input type="number" min="1" max="99" value={playerForm.jersey_number} onChange={e=>setPlayerForm({...playerForm,jersey_number:e.target.value})}/></Field><Field label="پُست"><select value={playerForm.position} onChange={e=>setPlayerForm({...playerForm,position:e.target.value})}><option>دروازه‌بان</option><option>مدافع</option><option>هافبک</option><option>مهاجم</option></select></Field></div><button className="primary-button" type="submit">ذخیره بازیکن</button></form></Panel>}
            {canManageTeam && <Panel><div className="panel-heading"><div><span className="eyebrow">دسترسی تیم</span><h2>افزودن مدیر تیم</h2></div><Shield size={18}/></div><p>شناسه کاربری مدیر جدید را وارد کن تا بتواند اطلاعات تیم را مدیریت کند.</p><form className="form-stack" onSubmit={addTeamRole}><Field label="شناسه کاربری (UUID)"><input value={teamRoleForm.user_id} onChange={e=>setTeamRoleForm({...teamRoleForm,user_id:e.target.value})} required placeholder="شناسه حساب کاربر"/></Field><Field label="نقش"><select value={teamRoleForm.role} onChange={e=>setTeamRoleForm({...teamRoleForm,role:e.target.value})}><option value="manager">مدیر تیم</option><option value="editor">ویرایشگر</option></select></Field><button className="primary-button">ثبت مدیر</button></form></Panel>}
          </> : <>
            <PageTitle eyebrow="باشگاه‌ها و بازیکنان" title="مدیریت تیم‌ها" description="تیم‌های عمومی را ببین و تیم خودت را مدیریت کن." action={user ? <button className="primary-button" onClick={() => setShowTeamForm(v=>!v)}><Plus size={16}/> تیم جدید</button> : null}/>
            <div className="search-box competition-search"><Search size={17}/><input value={teamSearch} onChange={e=>setTeamSearch(e.target.value)} placeholder="جستجوی نام تیم..."/></div>
            {user && myTeamRequests.length > 0 && <Panel className="my-team-requests"><div className="panel-heading"><div><span className="eyebrow">پیگیری درخواست</span><h2>درخواست‌های تیم من</h2></div><ClipboardList size={19}/></div>{myTeamRequests.map(row=><div className="my-team-request-row" key={row.id}><div><strong>{row.name}</strong><small>{row.city || "منطقه ثبت نشده"}</small></div><span className={"request-status request-"+row.status}>{row.status==="pending"?"در انتظار بررسی":row.status==="approved"?"تأیید و منتشر شد":"رد شده"}</span></div>)}</Panel>}
            {showTeamForm && user && <Panel className="form-panel"><div className="form-title"><strong>ثبت تیم جدید</strong><button className="close-button" onClick={() => setShowTeamForm(false)}><X size={18}/></button></div><form className="form-stack" onSubmit={addTeam}><Field label="نام تیم"><input value={teamForm.name} onChange={e=>setTeamForm({...teamForm,name:e.target.value})} required placeholder="نام باشگاه"/></Field><Field label="شهر / منطقه"><input value={teamForm.city} onChange={e=>setTeamForm({...teamForm,city:e.target.value})} placeholder="مثلاً اسلام‌قلعه"/></Field><Field label="لوگوی تیم"><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setTeamForm({...teamForm,logoFile:e.target.files?.[0] || null})}/></Field><button className="primary-button">ثبت تیم</button></form></Panel>}
            <div className="team-list">{filteredTeams.map(t=><div className="team-card" role="button" tabIndex={0} key={t.id} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setSelectedTeam(t);setLineupSelection(t.official_lineup||[]);setLineupFormation(t.lineup_formation||"4-3-3");setShowPlayerForm(false);}}} onClick={() => { setSelectedTeam(t); setLineupSelection(t.official_lineup || []); setLineupFormation(t.lineup_formation || "4-3-3"); setShowPlayerForm(false); }}><TeamBadge team={t} size={46}/><span className="team-card-copy"><strong>{t.name}</strong><small>{t.city || "شهر ثبت نشده"} · {(t.players || []).length} بازیکن</small></span>{t.created_by===user?.id && <span className="owner-tag">مدیر</span>}{(isPlatformAdmin || t.created_by===user?.id) && <button type="button" className="delete-button team-delete-inline" aria-label="حذف تیم" onClick={e=>{e.stopPropagation();deleteTeam(t);}}><Trash2 size={15}/></button>}<ChevronLeft size={18}/></div>)}</div>
            {!filteredTeams.length && <Empty icon={Users} title="تیمی پیدا نشد" detail="اولین تیم را ایجاد کن یا نام تیم را جستجو کن." action={user ? <button className="primary-button" onClick={() => setShowTeamForm(true)}><Plus size={16}/> ایجاد تیم</button> : null}/>}
          </>}
        </section>}

        {active === "menu" && <section className="menu-page">
          <PageTitle eyebrow="بخش‌های برنامه" title="فهرست" description="به امکانات تکمیلی و تنظیمات برنامه دسترسی داشته باش."/>
          <div className="menu-grid">{MENU_ITEMS.map(({id,title,description,icon:Icon})=><button className="menu-card" key={id} onClick={()=>setActive(id)}><span className="menu-card-icon"><Icon size={27}/></span><span><strong>{title}</strong><small>{description}</small></span><ChevronLeft size={21}/></button>)}</div>
        </section>}
        {active === "stats" && <section className="stats-page">
          <PageTitle eyebrow="گزارش و آمار" title="جدول و گلزنان" description="جدول رده‌بندی و آمار بازیکنان هر رقابت را مشاهده کن."/>
          <div className="competition-picker"><Field label="انتخاب رقابت"><select value={selectedCompetition?.id || ""} onChange={e=>{ const c=competitions.find(x=>x.id===e.target.value); if(c){setSelectedCompetition(c);loadCompetitionDetails(c);} }}><option value="">انتخاب لیگ یا جام</option>{competitions.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></Field></div>
          {selectedCompetition ? <><StandingsTable rows={standings} teamsById={teamsById}/><div className="section-heading"><div><span className="eyebrow">رتبه‌بندی مهاجمان</span><h2>جدول گلزنان</h2></div></div><ScorersList rows={scorers} playersById={playersById} teamsById={teamsById}/></> : <Empty icon={Table2} title="رقابتی انتخاب نشده" detail="برای مشاهده جدول و گلزنان، ابتدا یک لیگ یا جام را انتخاب کن." action={<button className="primary-button" onClick={() => setActive("competitions")}>مشاهده رقابت‌ها</button>}/>}
        </section>}

        {active === "settings" && <section className="account-page">
          <PageTitle eyebrow="مرکز کنترل فوتبال جیجه" title={settingsPage ? ({account:"حساب کاربری",themes:"تم‌ها",creator:"ارتباط با سازنده",display:"حالت نمایش"}[settingsPage]) : "تنظیمات"} description={settingsPage ? "تنظیمات این بخش را به‌صورت مستقل مدیریت کن." : "برای ورود به هر بخش، گزینه موردنظر را انتخاب کن."} action={settingsPage ? <button className="secondary-button" onClick={()=>setSettingsPage(null)}><ChevronLeft size={16}/> بازگشت به تنظیمات</button> : null}/>
          {!settingsPage && <div className="settings-shortcuts">
            <button className="settings-shortcut" onClick={()=>setSettingsPage("account")}><span className="setting-icon"><UserRound size={22}/></span><span><strong>حساب</strong><small>ورود، مشخصات و مدیریت حساب</small></span><ChevronLeft size={19}/></button>
            <button className="settings-shortcut" onClick={()=>setSettingsPage("themes")}><span className="setting-icon"><Palette size={22}/></span><span><strong>تم‌ها</strong><small>انتخاب یکی از هشت رنگ برنامه</small></span><ChevronLeft size={19}/></button>
            <button className="settings-shortcut" onClick={()=>setSettingsPage("creator")}><span className="setting-icon"><MessageCircle size={22}/></span><span><strong>ارتباط با سازنده</strong><small>پشتیبانی از طریق واتساپ</small></span><ChevronLeft size={19}/></button>
            <button className="settings-shortcut" onClick={()=>setSettingsPage("display")}><span className="setting-icon"><Sun size={22}/></span><span><strong>حالت نمایش</strong><small>حالت روشن یا تاریک</small></span><ChevronLeft size={19}/></button>
          </div>}
          {settingsPage === "account" && <>
          <Panel className="settings-panel"><div className="setting-heading"><span className="setting-icon"><UserRound size={20}/></span><div><strong>حساب جیجه فوتبال</strong><small>{user ? (isPlatformAdmin ? "مدیر کل سامانه · " + (user.email || "") : (user.email || "حساب فعال")) : "برای مدیریت آنلاین وارد حساب شو."}</small></div></div>
            {user ? <div className="auth-actions"><p className="auth-status">حساب فعال است. اطلاعات شما با دسترسی‌های تعریف‌شده در سرور ذخیره می‌شود.</p><p className="account-id">شناسه کوتاه کاربری: <code>{profileCode || "در حال ساخت..."}</code></p><p className="account-id">شناسه فنی حساب: <code>{user.id}</code></p><button className="secondary-button" onClick={signOut}><LogOut size={15}/> خروج از حساب</button></div> : <form className="auth-form" onSubmit={signIn}><Field label="نام کامل (برای ثبت‌نام)"><input value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="نام شما"/></Field><Field label="ایمیل"><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com" required/></Field><Field label="رمز عبور"><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="حداقل ۸ حرف" minLength="8" required/></Field><div className="auth-actions"><button className="primary-button" type="submit" disabled={authBusy || !authReady}>{authBusy ? "لطفاً صبر کن..." : "ورود"}</button><button className="secondary-button" type="button" onClick={signUp} disabled={authBusy || !authReady}>ساخت حساب جدید</button></div></form>}
            {authMessage && <p className="auth-message">{authMessage}</p>}
          </Panel>
          {isPlatformAdmin && <Panel className="admin-users-panel"><div className="panel-heading"><div><span className="eyebrow">مدیریت مرکزی</span><h2>مدیران برگزاری تورنمنت</h2></div><UserCog size={21}/></div><form className="form-stack" onSubmit={addCompetitionAdmin}><Field label="شناسه کاربری مدیر جدید (UUID)"><input value={competitionAdminUserId} onChange={e=>setCompetitionAdminUserId(e.target.value)} required placeholder="شناسه حساب کاربر"/></Field><button className="primary-button" type="submit">افزودن مدیر برگزاری</button></form><div className="admin-user-list">{competitionAdmins.map(row=><div className="admin-user-row" key={row.user_id}><code>{row.user_id}</code><button className="secondary-button" onClick={()=>removeCompetitionAdmin(row.user_id)}>حذف دسترسی</button></div>)}</div></Panel>}
          {isPlatformAdmin && <Panel className="admin-users-panel"><div className="panel-heading"><div><span className="eyebrow">مدیریت مرکزی</span><h2>مدیریت کاربران ({managedUsers.length})</h2></div><Users size={19}/></div><div className="search-box"><Search size={16}/><input value={userSearch} onChange={e=>setUserSearch(e.target.value)} placeholder="جستجوی نام، شماره یا شناسه کاربر..."/></div><div className="admin-user-list">{managedUsers.filter(row => [row.full_name,row.phone,row.public_code,row.id].some(value => (value || "").toLowerCase().includes(userSearch.trim().toLowerCase()))).map(row=><div className="admin-user-row" key={row.id}><div className="admin-user-copy"><strong>{row.full_name || "کاربر بدون نام"}</strong><small>{row.phone || "شماره ثبت نشده"} · کد کاربری: {row.public_code || "—"}</small><code>{row.id}</code></div><div className="admin-user-actions"><span className={row.account_status==="active"?"user-status active":"user-status suspended"}>{row.account_status==="active"?"فعال":"تعلیق‌شده"}</span><button className="secondary-button" disabled={row.id===user?.id} onClick={()=>toggleUserStatus(row)}>{row.account_status==="active"?"تعلیق":"فعال‌سازی"}</button></div></div>)}</div><p className="muted-note">برای امنیت، حساب مدیر کل فعلی از همین صفحه قابل تعلیق نیست. کاربران تعلیق‌شده نمی‌توانند اطلاعات رقابت‌ها را مدیریت کنند.</p></Panel>}
          {isPlatformAdmin && <Panel className="admin-users-panel team-requests-panel"><div className="panel-heading"><div><span className="eyebrow">بررسی و انتشار</span><h2>درخواست تیم‌ها ({teamRequests.length})</h2></div><button className="secondary-button" onClick={async()=>{const {data,error}=await supabase.from("team_requests").select("id,user_id,name,city,status,review_note,created_at").eq("status","pending").order("created_at",{ascending:true});if(!error)setTeamRequests(data||[]);}}>به‌روزرسانی</button></div>{teamRequests.length ? <div className="admin-user-list">{teamRequests.map(row=><div className="team-request-row" key={row.id}><div className="admin-user-copy"><strong>{row.name}</strong><small>{row.city || "منطقه ثبت نشده"} · {new Date(row.created_at).toLocaleDateString("fa-AF")}</small><code>{row.user_id}</code></div><div className="admin-user-actions"><button className="primary-button" onClick={()=>reviewTeamRequest(row.id,true)}>تأیید و انتشار</button><button className="secondary-button" onClick={()=>reviewTeamRequest(row.id,false)}>رد درخواست</button></div></div>)}</div> : <p className="muted-note">در حال حاضر درخواست تأییدنشده‌ای وجود ندارد.</p>}</Panel>}
                    </>}
          {settingsPage === "creator" && <Panel className="settings-panel"><div className="setting-heading"><span className="setting-icon"><MessageCircle size={20}/></span><div><strong>ارتباط با سازنده</strong><small>پشتیبانی و ارسال پیشنهاد برای فوتبال جیجه</small></div></div><a className="whatsapp-support" href="https://wa.me/93791884210" target="_blank" rel="noreferrer"><MessageCircle size={19}/> واتساپ: 0791884210 <ChevronLeft size={18}/></a></Panel>}
                    {settingsPage === "display" && <Panel className="settings-panel"><div className="setting-heading"><span className="setting-icon"><Sun size={20}/></span><div><strong>حالت نمایش</strong><small>تم روشن یا تاریک برنامه</small></div></div><div className="mode-options"><button className={mode==="light"?"mode-option selected":"mode-option"} onClick={()=>saveMode("light")}><Sun size={18}/> روشن {mode==="light"&&<Check size={15}/>}</button><button className={mode==="dark"?"mode-option selected":"mode-option"} onClick={()=>saveMode("dark")}><Moon size={18}/> تاریک {mode==="dark"&&<Check size={15}/>}</button></div></Panel>}
                    {settingsPage === "themes" && <Panel className="settings-panel"><div className="setting-heading"><span className="setting-icon"><Palette size={20}/></span><div><strong>رنگ‌بندی برنامه</strong><small>هشت رنگ قابل انتخاب</small></div></div><div className="theme-grid">{THEMES.map(t=><button key={t.id} className={accent===t.id?"theme-choice selected":"theme-choice"} onClick={()=>saveAccent(t.id)}><span className="color-dot" style={{background:t.color}}>{accent===t.id&&<Check size={16}/>}</span><span>{t.name}</span></button>)}</div></Panel>}
          {settingsPage === "account" && <Panel className="security-note"><Shield size={17}/><div><strong>حفاظت اطلاعات</strong><p>اطلاعات رقابت‌ها و تیم‌ها با سیاست‌های دسترسی پایگاه داده محافظت می‌شود. کلید محرمانه سرور در برنامه قرار ندارد.</p></div></Panel>}
        </section>}
      </main>
      <nav className="bottom-nav">{NAV.map(({id,title,icon:Icon})=><button key={id} className={active===id || (id==="menu" && ["stats","settings"].includes(active))?"nav-item active":"nav-item"} onClick={()=>{setActive(id);if(id!=="competitions")setSelectedCompetition(null);if(id!=="teams")setSelectedTeam(null);if(id!=="matches")setSelectedMatch(null);}}><Icon size={24}/><span>{title}</span></button>)}</nav>
    </div>
  );
}

function StandingsTable({ rows, teamsById = {} }) {
  if (!rows?.length) return <Empty icon={Table2} title="جدول هنوز آماده نیست" detail="پس از ثبت تیم‌ها و نهایی‌کردن نتایج، جدول رده‌بندی خودکار نمایش داده می‌شود."/>;
  return <div className="standings-wrap"><table className="standings-table"><thead><tr><th>رتبه</th><th>تیم</th><th>گروه</th><th>بازی</th><th>برد</th><th>مساوی</th><th>باخت</th><th>تفاضل</th><th>امتیاز</th></tr></thead><tbody>{rows.map((r,i)=><tr key={r.team_id}><td><span className={i<3?"rank-badge top":"rank-badge"}>{i+1}</span></td><td className="standing-team"><span className="standing-team-cell"><TeamBadge team={teamsById[r.team_id]} size={30}/>{r.team_name}</span></td><td>{r.group_name || "—"}</td><td>{r.played}</td><td>{r.won}</td><td>{r.drawn}</td><td>{r.lost}</td><td>{r.goal_difference>0?"+"+r.goal_difference:r.goal_difference}</td><td><strong>{r.points}</strong></td></tr>)}</tbody></table></div>;
}
function ScorersList({ rows, playersById = {}, teamsById = {} }) {
  if (!rows?.length) return <Empty icon={Goal} title="هنوز گلزنی ثبت نشده" detail="با ثبت گل‌ها در گزارش مسابقات، فهرست گلزنان به‌صورت خودکار تکمیل می‌شود."/>;
  return <div className="scorer-list">{rows.map((r,i)=><div className="scorer-row" key={r.player_id}><span className="scorer-rank">{i+1}</span><PlayerAvatar player={playersById[r.player_id]} size={42}/><div className="scorer-copy"><strong>{r.player_name}</strong><span className="scorer-team"><TeamBadge team={teamsById[r.team_id]} size={22}/><small>{r.team_name}</small></span></div><b>{r.goals} <small>گل</small></b></div>)}</div>;
}
