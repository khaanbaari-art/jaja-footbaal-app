import { useState } from "react";
import {
  Trophy, CalendarDays, Users, Table2, Shuffle, ChartNoAxesCombined,
  Home, Menu, Bell, ChevronLeft, Shield, Plus, Search, Goal
} from "lucide-react";

const sections = [
  { id: "home", title: "خانه", icon: Home },
  { id: "matches", title: "مسابقات", icon: CalendarDays },
  { id: "leagues", title: "لیگ‌ها", icon: Table2 },
  { id: "cups", title: "جام‌ها", icon: Trophy },
  { id: "teams", title: "تیم‌ها", icon: Users },
  { id: "draw", title: "قرعه‌کشی", icon: Shuffle },
  { id: "stats", title: "آمار", icon: ChartNoAxesCombined }
];

const tiles = [
  { title: "مسابقات", subtitle: "برنامه و نتایج بازی‌ها", icon: CalendarDays },
  { title: "لیگ‌ها", subtitle: "جدول و امتیازات", icon: Table2 },
  { title: "جام‌ها", subtitle: "حذفی و گروهی", icon: Trophy },
  { title: "تیم‌ها", subtitle: "باشگاه‌ها و بازیکنان", icon: Users },
  { title: "قرعه‌کشی", subtitle: "ساخت گروه و جدول بازی", icon: Shuffle },
  { title: "آمار و گلزنان", subtitle: "عملکرد تیم‌ها و بازیکنان", icon: Goal }
];

export default function App() {
  const [active, setActive] = useState("home");
  const [query, setQuery] = useState("");
  const activeTitle = sections.find(s => s.id === active)?.title || "خانه";

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="icon-button" aria-label="منو"><Menu size={21} /></button>
        <div className="brand">
          <div className="brand-mark"><Trophy size={22} /></div>
          <div><strong>جیجه فوتبال</strong><span>JIJA FOOTBALL</span></div>
        </div>
        <button className="icon-button" aria-label="اعلان‌ها"><Bell size={20} /></button>
      </header>

      <main className="content">
        <section className="welcome">
          <div className="welcome-copy">
            <span className="eyebrow">سامانه فوتبال جیجه</span>
            <h1>فوتبال، رقابت، افتخار</h1>
            <p>همه لیگ‌ها و جام‌ها در یک نگاه</p>
          </div>
          <div className="ball-art">⚽</div>
        </section>

        <div className="section-heading">
          <div><span className="eyebrow">مرکز مدیریت</span><h2>دسترسی سریع</h2></div>
          <button className="text-button">همه بخش‌ها <ChevronLeft size={16} /></button>
        </div>

        <section className="feature-grid">
          {tiles.map(({ title, subtitle, icon: Icon }) => (
            <button className="feature-card" key={title} onClick={() => setActive(sections.find(s => s.title === title)?.id || "home")}>
              <span className="feature-icon"><Icon size={22} /></span>
              <strong>{title}</strong>
              <small>{subtitle}</small>
              <ChevronLeft className="card-arrow" size={17} />
            </button>
          ))}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div><span className="eyebrow">پیگیری رقابت‌ها</span><h2>مسابقات اخیر</h2></div>
            <span className="live-tag"><i /> نمونه نمایشی</span>
          </div>
          <div className="empty-state">
            <div className="empty-icon"><CalendarDays size={25} /></div>
            <strong>هنوز مسابقه‌ای ثبت نشده است</strong>
            <p>پس از ایجاد لیگ یا جام، برنامه و نتایج اینجا نمایش داده می‌شود.</p>
            <button className="primary-button"><Plus size={17} /> ایجاد مسابقه</button>
          </div>
        </section>

        <section className="panel table-panel">
          <div className="panel-heading">
            <div><span className="eyebrow">رده‌بندی</span><h2>جدول لیگ</h2></div>
            <button className="text-button">مشاهده جدول <ChevronLeft size={16} /></button>
          </div>
          <div className="table-placeholder">
            <div className="table-head"><span>تیم</span><span>بازی</span><span>تفاضل</span><span>امتیاز</span></div>
            <p>با ثبت لیگ و نتایج، جدول به‌صورت خودکار ساخته می‌شود.</p>
          </div>
        </section>

        <div className="prototype-note"><Shield size={16} /> نسخه اولیه رابط کاربری — اطلاعات نمونه هنوز به سرور متصل نیست.</div>
      </main>

      <nav className="bottom-nav">
        {sections.slice(0, 5).map(({ id, title, icon: Icon }) => (
          <button key={id} className={active === id ? "nav-item active" : "nav-item"} onClick={() => setActive(id)}>
            <Icon size={20} /><span>{title}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
