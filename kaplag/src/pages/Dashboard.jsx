import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { student } from '../data/student';
import { schedule } from '../data/sample';
import { gradeTerms } from '../data/grades';
import { announcements, getRecentAnnouncements } from '../data/announcements.js';
import { useTranslation } from '../context/TranslationContext.jsx';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const FULL_DAY_NAMES = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday' };

// Total units needed to finish the degree. The README flags 144 vs 159 as
// unresolved, so confirm the correct program total and change it here.
const TOTAL_DEGREE_UNITS = 144;

// Degree progress and GWA are calculated from the grade data, using the same
// rule as the Grades page (numeric grades only, weighted by units).
const isNumericGrade = (grade) => /^\d+(?:\.\d+)?$/.test(grade);
const gradedCourses = gradeTerms.flatMap((term) => term.courses).filter((course) => isNumericGrade(course.grade));
const completedUnits = gradedCourses.reduce((sum, course) => sum + course.units, 0);
const weightedGrades = gradedCourses.reduce((sum, course) => sum + Number(course.grade) * course.units, 0);
const gwa = completedUnits ? (weightedGrades / completedUnits).toFixed(2) : '—';
const progressPercent = Math.min(100, Math.round((completedUnits / TOTAL_DEGREE_UNITS) * 100));

// '10:00–11:00' -> { start: 600, end: 660 } (minutes after midnight)
const parseTimeRange = (range) => {
  const [start, end] = range.split(/[–-]/).map((part) => {
    const [hours, minutes] = part.trim().split(':').map(Number);
    return hours * 60 + minutes;
  });
  return { start, end };
};

// Monday to Friday map to a tab; on weekends nothing is "today", so show Monday.
const getTodayTab = (date) => DAYS[date.getDay() - 1];

const Dashboard = () => {
  const { translate } = useTranslation();
  const [now, setNow] = useState(() => new Date());
  const todayTab = getTodayTab(now);
  const [selectedDay, setSelectedDay] = useState(() => getTodayTab(new Date()) || 'Mon');

  // Refresh once a minute so "Up next" stays correct while the page is open.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const isViewingToday = selectedDay === todayTab;
  const dayClasses = schedule
    .filter((item) => item.day === selectedDay)
    .sort((a, b) => parseTimeRange(a.time).start - parseTimeRange(b.time).start);
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  const nextClass = isViewingToday
    ? dayClasses.find((item) => parseTimeRange(item.time).end > minutesNow)
    : undefined;
  const nextClassIsOngoing = nextClass ? parseTimeRange(nextClass.time).start <= minutesNow : false;
  const recentAnnouncements = getRecentAnnouncements(5);

  const categoryConfig = {
    // Colors updated for WCAG AA contrast (4.5:1 minimum)
    urgent: { label: translate('URGENT'), color: '#b3261e', icon: '🚨', bg: '#fef2f2', textColor: '#7f1d1d' },
    action: { label: translate('ACTION REQUIRED'), color: '#8a5b00', icon: '⚠️', bg: '#fefce8', textColor: '#713f00' },
    info: { label: translate('ANNOUNCEMENT'), color: '#014421', icon: '📢', bg: '#e8f5ed', textColor: '#013318' },
  };

  return (
    <>
      <section className="portal-card card-full dashboard-hero">
        <div>
          <h1 tabIndex="-1">{translate('Dashboard')}</h1>
          <p>{translate('Your term at a glance — classes, deadlines, and announcements.')}</p>
        </div>
        <button type="button" className="dashboard-notifications" aria-label={translate('Notifications')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.7 21a2 2 0 0 1-3.4 0" />
          </svg>
          <span>{translate('Notifications')}</span>
        </button>
      </section>

      <section className="portal-card greeting-card card-full dashboard-welcome">
        <div>
          <p className="welcome-kicker">{translate('Welcome back')}</p>
          <h2>{student.name}</h2>
          <p>{student.program} · {student.year} · {student.semester} {student.academicYear}</p>
        </div>
        <div className="student-summary" aria-label={`${translate('Student number')} ${student.studentNumber}`}>
          <span className="avatar" aria-hidden="true">VK</span>
          <span>
            <small>{translate('Student number')}</small>
            <strong>{student.studentNumber}</strong>
          </span>
        </div>
      </section>

      <nav className="dashboard-quick-links" aria-label={translate('Dashboard shortcuts')}>
        <Link to="/class-schedule">{translate('Class Schedule')}</Link>
        <Link to="/grades">{translate('Grades')}</Link>
        <Link to="/fees">{translate('Fees & Documents')}</Link>
        <Link to="/prospectus">{translate('Prospectus')}</Link>
      </nav>

      <section className="portal-card" aria-labelledby="classes-title">
        <h2 id="classes-title">
          {isViewingToday ? translate("Today's classes") : `${translate('Classes on')} ${FULL_DAY_NAMES[selectedDay]}`}
        </h2>
        <div className="day-tabs" role="tablist" aria-label={translate('Day of the week')}>
          {DAYS.map((day) => (
            <button
              key={day}
              id={`day-tab-${day}`}
              type="button"
              role="tab"
              aria-selected={day === selectedDay}
              aria-controls="classes-panel"
              onClick={() => setSelectedDay(day)}
            >
              {day}
            </button>
          ))}
        </div>
        <div id="classes-panel" role="tabpanel" aria-labelledby={`day-tab-${selectedDay}`}>
          {isViewingToday && nextClass && (
            <p className="up-next">
              <strong>{translate(nextClassIsOngoing ? 'Happening now:' : 'Up next:')}</strong>{' '}
              {nextClass.code} · {nextClass.time} · {nextClass.room}
            </p>
          )}
          {isViewingToday && dayClasses.length > 0 && !nextClass && (
            <p className="up-next">{translate('No more classes today.')}</p>
          )}
          {dayClasses.length > 0 ? (
            <ul className="portal-list">
              {dayClasses.map((item) => (
                <li key={item.code}><strong>{item.code}</strong> · {item.name}<br />{item.time} · {item.room}</li>
              ))}
            </ul>
          ) : (
            <p>{translate('No classes scheduled.')}</p>
          )}
        </div>
        <Link className="card-link" to="/class-schedule">{translate('View full schedule')}</Link>
      </section>

      <section className="portal-card" aria-labelledby="attention-title">
        <h2 id="attention-title">{translate('Needs your attention')}</h2>
        <ul className="portal-list">
          <li><strong>Tuition and fee transparency</strong><br />Review government-funded school fees and request student documents.<br /><Link to="/fees">{translate('View fees & documents')}</Link></li>
          <li><strong>{translate('INC grade completion deadline')}</strong><br />2026-09-30</li>
          <li><strong>{translate('LOA application deadline')}</strong><br />2026-10-05</li>
        </ul>
      </section>

      <section className="portal-card announcements-card" aria-labelledby="announcements-title">
        <h2 id="announcements-title">{translate('Announcements')} ({announcements.length})</h2>
        {recentAnnouncements.map((item) => {
          const config = categoryConfig[item.category];
          const cardStyle = { borderLeftColor: config.color, background: config.bg, color: config.textColor };
          const badgeStyle = { background: config.color, color: '#fff' };
          const buttonStyle = { background: config.color, color: '#fff' };
          const expiryStyle = { color: config.color };
          return (
            <article key={item.id} className={`announcement-card ${item.category}`} style={cardStyle}>
              <div className="announcement-header">
                <span className="announcement-badge" style={badgeStyle}>
                  {config.icon} {config.label}
                </span>
                <time className="announcement-date" dateTime={item.date} style={{ color: config.textColor }}>
                  {new Date(item.date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}
                </time>
              </div>
              <h3 style={{ color: config.textColor }}>{item.title}</h3>
              <p style={{ color: config.textColor }}>{item.text}</p>
              <div className="announcement-footer">
                <span className="announcement-office" style={{ color: config.textColor }}>{item.office}</span>
                {item.actionRequired && item.actionLink && (
                  <Link to={item.actionLink} className="btn btn-sm announcement-action-btn" style={buttonStyle}>
                    {item.actionText || translate('View Details')}
                  </Link>
                )}
              </div>
              {item.expiryDate && (
                <div className="announcement-expiry" style={expiryStyle}>
                  ⏰ {translate('Deadline')}: {new Date(item.expiryDate).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}
                </div>
              )}
            </article>
          );
        })}
        <Link className="card-link" to="/announcements">{translate('View all announcements')}</Link>
      </section>

      <section className="portal-card progress-card" aria-labelledby="degree-title">
        <h2 id="degree-title">{translate('Completion of Degree')}</h2>
        <dl className="degree-list">
          <dt>{translate('Current GWA')}</dt><dd>{gwa}</dd>
          <dt>{translate('Units enrolled')}</dt><dd>18</dd>
          <dt>{translate('Degree progress')}</dt><dd>
            <div
              className="progress progress-custom"
              role="progressbar"
              aria-label={translate('Degree progress')}
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="progress-bar" style={{ width: `${progressPercent}%` }} />
            </div>
            {completedUnits} of {TOTAL_DEGREE_UNITS} units
          </dd>
        </dl>
      </section>
    </>
  );
};

export default Dashboard;