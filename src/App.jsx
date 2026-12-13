import { useState } from "react";
import {
  Trophy, CalendarDays, Users, Table2, Shuffle, Home, Menu, Bell,
  ChevronLeft, Shield, Plus, Goal, UserRound, Sun, Moon, Palette, Check,
  Search, UserPlus, ArrowRight, X, Trash2
} from "lucide-react";

const sections = [
  { id: "home", title: "خانه", icon: Home },
  { id: "matches", title: "مسابقات", icon: CalendarDays },
  { id: "leagues", title: "لیگ‌ها", icon: Table2 },
  { id: "cups", title: "جام‌ها", icon: Trophy },
  { id: "teams", title: "تیم‌ها", icon: Users },
  { id: "account", title: "حساب", icon: UserRound }
];
const tiles = [
  { title: "مسابقات", subtitle: "برنامه و نتایج بازی‌ها", icon: CalendarDays, id: "matches" },
  { title: "لیگ‌ها", subtitle: "جدول و امتیازات", icon: Table2, id: "leagues" },
  { title: "جام‌ها", subtitle: "حذفی و گروهی", icon: Trophy, id: "cups" },
  { title: "تیم‌ها", subtitle: "باشگاه‌ها و بازیکنان", icon: Users, id: "teams" },
  { title: "قرعه‌کشی", subtitle: "ساخت گروه و جدول بازی", icon: Shuffle, id: "draw" },
  { title: "آمار و گلزنان", subtitle: "عملکرد تیم‌ها و بازیکنان", icon: Goal, id: "stats" }
];
const themes = [
  { id: "green", name: "سبز", color: "#217447" },
  { id: "blue", name: "آبی", color: "#2878c7" },
  { id: "purple", name: "بنفش", color: "#7653b5" },
  { id: "orange", name: "نارنجی", color: "#d47727" },
  { id: "red", name: "قرمز", color: "#c64b50" },
  { id: "teal", name: "فیروزه‌ای", color: "#168b89" },
  { id: "navy", name: "سرمه‌ای", color: "#405a9a" },
  { id: "rose", name: "صورتی", color: "#bd5b88" }
];
function readSetting(key, fallback) {
  try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
}
export default function App() {
  const [active, setActive] = useState("home");
  const [mode, setMode] = useState(() => readSetting("jija-mode", "light"));
  const [accent, setAccent] = useState(() => readSetting("jija-accent", "green"));
  const [teams, setTeams] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [teamName, setTeamName] = useState("");
  const [teamCity, setTeamCity] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [playerNumber, setPlayerNumber] = useState("");
  const [playerPosition, setPlayerPosition] = useState("مهاجم");
  const [search, setSearch] = useState("");
  const [showTeamForm, setShowTeamForm] = useState(false);
  const [showPlayerForm, setShowPlayerForm] = useState(false);
  const activeTitle = sections.find(s => s.id === active)?.title || "خانه";
  const changeMode = value => { setMode(value); try { localStorage.setItem("jija-mode", value); } catch {} };
  const changeAccent = value => { setAccent(value); try { localStorage.setItem("jija-accent", value); } catch {} };
  const addTeam = e => {
    e.preventDefault();
    if (!teamName.trim()) return;
    const team = { id: Date.now(), name: teamName.trim(), city: teamCity.trim(), players: [] };
    setTeams(old => [...old, team]); setTeamName(""); setTeamCity(""); setShowTeamForm(false);
  };
  const addPlayer = e => {
    e.preventDefault();
    if (!playerName.trim() || !selectedTeam) return;
    setTeams(old => old.map(t => t.id === selectedTeam.id ? { ...t, players: [...t.players, { id: Date.now(), name: playerName.trim(), number: playerNumber, position: playerPosition }] } : t));
    setSelectedTeam(old => old ? { ...old, players: [...old.players, { id: Date.now(), name: playerName.trim(), number: playerNumber, position: playerPosition }] } : old);
    setPlayerName(""); setPlayerNumber(""); setShowPlayerForm(false);
  };
  const currentTeam = teams.find(t => t.id === selectedTeam?.id) || null;
  const removePlayer = id => {
    setTeams(old => old.map(t => t.id === currentTeam.id ? { ...t, players: t.players.filter(p => p.id !== id) } : t));
    setSelectedTeam(old => ({ ...old, players: old.players.filter(p => p.id !== id) }));
  };

  return (
    <div className="app-shell" data-mode={mode} data-accent={accent}>
      <header className="topbar">
        <button className="icon-button" aria-label="منو"><Menu size={21} /></button>
        <div className="brand"><div className="brand-mark"><Trophy size={22} /></div><div><strong>جیجه فوتبال</strong><span>JIJA FOOTBALL</span></div></div>
        <button className="icon-button" aria-label="اعلان‌ها"><Bell size={20} /></button>
      </header>
      <main className="content">
        {active === "account" ? (
          <section className="account-page">
            <div className="page-title"><span className="eyebrow">تنظیمات شخصی</span><h1>حساب کاربری</h1><p>ظاهر برنامه را مطابق سلیقه‌ات تنظیم کن.</p></div>
            <section className="panel settings-panel"><div className="setting-heading"><span className="setting-icon"><Sun size={20}/></span><div><strong>حالت نمایش</strong><small>تم روشن یا تاریک برنامه</small></div></div>
              <div className="mode-options">
                <button className={mode === "light" ? "mode-option selected" : "mode-option"} onClick={() => changeMode("light")}><Sun size={19}/> روشن {mode === "light" && <Check size={16}/>}</button>
                <button className={mode === "dark" ? "mode-option selected" : "mode-option"} onClick={() => changeMode("dark")}><Moon size={19}/> تاریک {mode === "dark" && <Check size={16}/>}</button>
              </div>
            </section>
            <section className="panel settings-panel"><div className="setting-heading"><span className="setting-icon"><Palette size={20}/></span><div><strong>رنگ‌بندی برنامه</strong><small>یکی از هشت رنگ را انتخاب کن</small></div></div>
              <div className="theme-grid">{themes.map(theme => <button key={theme.id} className={accent === theme.id ? "theme-choice selected" : "theme-choice"} onClick={() => changeAccent(theme.id)} aria-label={theme.name}><span className="color-dot" style={{background:theme.color}}>{accent === theme.id && <Check size={17}/>}</span><span>{theme.name}</span></button>)}</div>
            </section>
            <div className="prototype-note"><Shield size={16}/> تنظیمات ظاهر روی همین دستگاه ذخیره می‌شود.</div>
          </section>
        ) : active === "teams" ? (
          <section className="teams-page">
            {currentTeam ? <>
              <button className="back-link" onClick={() => setSelectedTeam(null)}><ArrowRight size={17}/> بازگشت به فهرست تیم‌ها</button>
              <div className="team-hero"><div className="team-emblem"><Shield size={30}/></div><div><span className="eyebrow">باشگاه</span><h1>{currentTeam.name}</h1><p>{currentTeam.city || "شهر ثبت نشده"} · {currentTeam.players.length} بازیکن</p></div></div>
              <div className="section-heading"><div><span className="eyebrow">فهرست بازیکنان</span><h2>بازیکنان تیم</h2></div><button className="primary-button" onClick={() => setShowPlayerForm(true)}><UserPlus size={16}/> افزودن بازیکن</button></div>
              {currentTeam.players.length ? <div className="player-list">{currentTeam.players.map(p => <div className="player-row" key={p.id}><span className="player-number">{p.number || "—"}</span><div className="player-info"><strong>{p.name}</strong><small>{p.position}</small></div><button className="delete-button" aria-label="حذف بازیکن" onClick={() => removePlayer(p.id)}><Trash2 size={16}/></button></div>)}</div> : <div className="panel empty-state"><div className="empty-icon"><Users size={24}/></div><strong>هنوز بازیکنی ثبت نشده است</strong><p>بازیکنان این باشگاه را با نام، شماره پیراهن و پُست بازی اضافه کن.</p><button className="primary-button" onClick={() => setShowPlayerForm(true)}><UserPlus size={16}/> ثبت اولین بازیکن</button></div>}
              {showPlayerForm && <div className="panel form-panel"><div className="form-title"><strong>ثبت بازیکن جدید</strong><button className="close-button" onClick={() => setShowPlayerForm(false)}><X size={18}/></button></div><form onSubmit={addPlayer}><label>نام بازیکن<input value={playerName} onChange={e=>setPlayerName(e.target.value)} placeholder="نام و نام خانوادگی" required/></label><div className="form-two"><label>شماره پیراهن<input type="number" min="1" max="99" value={playerNumber} onChange={e=>setPlayerNumber(e.target.value)} placeholder="مثلاً ۱۰"/></label><label>پُست بازی<select value={playerPosition} onChange={e=>setPlayerPosition(e.target.value)}><option>دروازه‌بان</option><option>مدافع</option><option>هافبک</option><option>مهاجم</option></select></label></div><button className="primary-button form-submit" type="submit"><Check size={16}/> ذخیره بازیکن</button></form></div>}
            </> : <>
              <div className="page-title"><span className="eyebrow">باشگاه‌ها و بازیکنان</span><h1>مدیریت تیم‌ها</h1><p>تیم‌ها را بساز و فهرست بازیکنان هر باشگاه را مدیریت کن.</p></div>
              <div className="team-toolbar"><div className="search-box"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="جستجوی نام تیم..."/></div><button className="primary-button" onClick={() => setShowTeamForm(v=>!v)}><Plus size={17}/> تیم جدید</button></div>
              {showTeamForm && <div className="panel form-panel"><div className="form-title"><strong>ثبت باشگاه جدید</strong><button className="close-button" onClick={() => setShowTeamForm(false)}><X size={18}/></button></div><form onSubmit={addTeam}><label>نام تیم<input value={teamName} onChange={e=>setTeamName(e.target.value)} placeholder="نام باشگاه" required/></label><label>شهر یا منطقه<input value={teamCity} onChange={e=>setTeamCity(e.target.value)} placeholder="مثلاً اسلام‌قلعه"/></label><button className="primary-button form-submit" type="submit"><Check size={16}/> ثبت تیم</button></form></div>}
              {teams.filter(t=>t.name.includes(search.trim())).length ? <div className="team-list">{teams.filter(t=>t.name.includes(search.trim())).map(t=><button className="team-card" key={t.id} onClick={()=>setSelectedTeam(t)}><span className="team-card-icon"><Shield size={22}/></span><span className="team-card-copy"><strong>{t.name}</strong><small>{t.city || "شهر ثبت نشده"} · {t.players.length} بازیکن</small></span><ChevronLeft size={19}/></button>)}</div> : <div className="panel empty-state"><div className="empty-icon"><Users size={25}/></div><strong>{search ? "تیمی با این نام پیدا نشد" : "هنوز تیمی ثبت نشده است"}</strong><p>برای شروع، اولین باشگاه را ثبت کن و سپس بازیکنان آن را اضافه کن.</p><button className="primary-button" onClick={() => setShowTeamForm(true)}><Plus size={17}/> ایجاد اولین تیم</button></div>}
            </>}
            <div className="prototype-note"><Shield size={16}/> اطلاعات این نسخه فعلاً روی همین دستگاه نگهداری می‌شود؛ اتصال سرور در مرحله بعد انجام می‌شود.</div>
          </section>
        ) : (
          <>
            <section className="welcome"><div className="welcome-copy"><span className="eyebrow">سامانه فوتبال جیجه</span><h1>فوتبال، رقابت، افتخار</h1><p>همه لیگ‌ها و جام‌ها در یک نگاه</p></div><div className="ball-art">⚽</div></section>
            <div className="section-heading"><div><span className="eyebrow">مرکز مدیریت</span><h2>{active === "home" ? "دسترسی سریع" : activeTitle}</h2></div><button className="text-button">همه بخش‌ها <ChevronLeft size={16}/></button></div>
            <section className="feature-grid">{tiles.map(({title,subtitle,icon:Icon,id})=><button className="feature-card" key={title} onClick={()=>setActive(id)}><span className="feature-icon"><Icon size={22}/></span><strong>{title}</strong><small>{subtitle}</small><ChevronLeft className="card-arrow" size={17}/></button>)}</section>
            <section className="panel"><div className="panel-heading"><div><span className="eyebrow">پیگیری رقابت‌ها</span><h2>مسابقات اخیر</h2></div><span className="live-tag"><i/> نمونه نمایشی</span></div><div className="empty-state"><div className="empty-icon"><CalendarDays size={25}/></div><strong>هنوز مسابقه‌ای ثبت نشده است</strong><p>پس از ایجاد لیگ یا جام، برنامه و نتایج اینجا نمایش داده می‌شود.</p><button className="primary-button"><Plus size={17}/> ایجاد مسابقه</button></div></section>
            <section className="panel table-panel"><div className="panel-heading"><div><span className="eyebrow">رده‌بندی</span><h2>جدول لیگ</h2></div><button className="text-button">مشاهده جدول <ChevronLeft size={16}/></button></div><div className="table-placeholder"><div className="table-head"><span>تیم</span><span>بازی</span><span>تفاضل</span><span>امتیاز</span></div><p>با ثبت لیگ و نتایج، جدول به‌صورت خودکار ساخته می‌شود.</p></div></section>
            <div className="prototype-note"><Shield size={16}/> رابط کاربری اولیه — اطلاعات نمونه هنوز به سرور متصل نیست.</div>
          </>
        )}
      </main>
      <nav className="bottom-nav">{sections.map(({id,title,icon:Icon})=><button key={id} className={active===id?"nav-item active":"nav-item"} onClick={()=>{setActive(id);setSelectedTeam(null);}}><Icon size={20}/><span>{title}</span></button>)}</nav>
    </div>
  );
}