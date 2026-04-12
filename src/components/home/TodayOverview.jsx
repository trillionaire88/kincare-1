import { Calendar, School, Pill, Clock, Scale, MapPin } from "lucide-react";
import moment from "moment";

function getDaysInPlacement(startDate) {
  if (!startDate) return null;
  return moment().diff(moment(startDate), "days");
}

function getAge(dob) {
  if (!dob) return "";
  const birth = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  if (age < 2) {
    const months = (now.getFullYear() - birth.getFullYear()) * 12 + now.getMonth() - birth.getMonth();
    return `${months} months`;
  }
  return `${age} years old`;
}

export default function TodayOverview({ child, medications, appointments, courtDates, contactVisits }) {
  const today = moment().format("YYYY-MM-DD");
  const placementDays = getDaysInPlacement(child?.placement_start_date);
  const todayMeds = medications?.filter((m) => m.is_active) || [];
  const todayAppts = appointments?.filter((a) => a.appointment_date === today) || [];
  const todayVisits = contactVisits?.filter((v) => v.visit_date === today) || [];
  
  const nextCourt = courtDates
    ?.filter((c) => c.hearing_date >= today)
    ?.sort((a, b) => a.hearing_date.localeCompare(b.hearing_date))?.[0];
  const courtDaysAway = nextCourt ? moment(nextCourt.hearing_date).diff(moment(), "days") : null;

  return (
    <div className="px-4 space-y-3">
      {/* Child info strip */}
      <div className="bg-card rounded-2xl p-4 border border-border">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-foreground font-merriweather">
              {child?.preferred_name || child?.first_name} {child?.last_name}
            </h2>
            <p className="text-sm text-muted-foreground">
              {getAge(child?.dob)} · Day {placementDays || "—"} of placement
            </p>
          </div>
          <div className="px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium capitalize">
            {child?.placement_type?.replace("_", " ") || "—"}
          </div>
        </div>
      </div>

      {/* Quick info cards */}
      <div className="grid grid-cols-2 gap-3">
        {child?.school_name && (
          <div className="bg-card rounded-xl p-3 border border-border">
            <div className="flex items-center gap-2 mb-1">
              <School className="w-4 h-4 text-accent" />
              <span className="text-xs font-medium text-muted-foreground">School</span>
            </div>
            <p className="text-sm font-medium text-foreground truncate">{child.school_name}</p>
            {child.school_teacher && (
              <p className="text-xs text-muted-foreground">{child.school_teacher}</p>
            )}
          </div>
        )}

        {todayMeds.length > 0 && (
          <div className="bg-card rounded-xl p-3 border border-border">
            <div className="flex items-center gap-2 mb-1">
              <Pill className="w-4 h-4 text-primary" />
              <span className="text-xs font-medium text-muted-foreground">Medications</span>
            </div>
            <p className="text-sm font-medium text-foreground">{todayMeds.length} active</p>
            <p className="text-xs text-muted-foreground truncate">
              {todayMeds.map((m) => m.name).join(", ")}
            </p>
          </div>
        )}

        {todayAppts.length > 0 && (
          <div className="bg-card rounded-xl p-3 border border-border">
            <div className="flex items-center gap-2 mb-1">
              <Calendar className="w-4 h-4 text-success" />
              <span className="text-xs font-medium text-muted-foreground">Today</span>
            </div>
            <p className="text-sm font-medium text-foreground">{todayAppts[0].provider_name}</p>
            <p className="text-xs text-muted-foreground">{todayAppts[0].appointment_time}</p>
          </div>
        )}

        {courtDaysAway !== null && courtDaysAway <= 30 && (
          <div className="bg-card rounded-xl p-3 border border-border">
            <div className="flex items-center gap-2 mb-1">
              <Scale className="w-4 h-4 text-destructive" />
              <span className="text-xs font-medium text-muted-foreground">Court</span>
            </div>
            <p className="text-sm font-bold text-foreground">{courtDaysAway} days</p>
            <p className="text-xs text-muted-foreground">{nextCourt.court_name}</p>
          </div>
        )}

        {todayVisits.length > 0 && (
          <div className="bg-card rounded-xl p-3 border border-border">
            <div className="flex items-center gap-2 mb-1">
              <MapPin className="w-4 h-4 text-accent" />
              <span className="text-xs font-medium text-muted-foreground">Contact Visit</span>
            </div>
            <p className="text-sm font-medium text-foreground">{todayVisits[0].visit_time}</p>
            <p className="text-xs text-muted-foreground">{todayVisits[0].location}</p>
          </div>
        )}
      </div>

      {/* Placement info */}
      {child?.caseworker_name && (
        <div className="bg-safe rounded-xl p-3 border border-primary/10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Caseworker</p>
              <p className="text-sm font-medium text-foreground">{child.caseworker_name}</p>
            </div>
            {child.caseworker_phone && (
              <a
                href={`tel:${child.caseworker_phone}`}
                className="px-3 py-1.5 bg-primary text-primary-foreground text-xs font-medium rounded-lg"
              >
                Call
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}