import moment from "moment";
import { AlertCircle, Calendar, Scale, Pill, MapPin, RefreshCw } from "lucide-react";

function getUpcomingItems(courtDates, appointments, medications, contactVisits) {
  const today = moment();
  const items = [];

  courtDates?.forEach((c) => {
    const days = moment(c.hearing_date).diff(today, "days");
    if (days >= 0 && days <= 30) {
      items.push({
        type: "court",
        icon: Scale,
        label: `Court: ${c.court_name}`,
        detail: moment(c.hearing_date).format("D MMM"),
        days,
        urgent: days <= 7,
      });
    }
  });

  appointments?.forEach((a) => {
    const days = moment(a.appointment_date).diff(today, "days");
    if (days >= 0 && days <= 14) {
      items.push({
        type: "appointment",
        icon: Calendar,
        label: a.provider_name,
        detail: `${moment(a.appointment_date).format("D MMM")} ${a.appointment_time || ""}`,
        days,
        urgent: days <= 1,
      });
    }
  });

  medications?.filter((m) => m.is_active && m.stock_count && m.stock_count < 7)?.forEach((m) => {
    items.push({
      type: "medication",
      icon: Pill,
      label: `${m.name} — low stock`,
      detail: `${m.stock_count} doses remaining`,
      days: 0,
      urgent: m.stock_count < 3,
    });
  });

  contactVisits?.forEach((v) => {
    const days = moment(v.visit_date).diff(today, "days");
    if (days >= 0 && days <= 7) {
      items.push({
        type: "visit",
        icon: MapPin,
        label: "Contact Visit",
        detail: `${moment(v.visit_date).format("D MMM")} ${v.visit_time || ""}`,
        days,
        urgent: days <= 1,
      });
    }
  });

  return items.sort((a, b) => a.days - b.days);
}

export default function AlertsUpcoming({ courtDates, appointments, medications, contactVisits }) {
  const items = getUpcomingItems(courtDates, appointments, medications, contactVisits);

  if (items.length === 0) {
    return (
      <div className="px-4">
        <div className="bg-card rounded-xl p-4 border border-border text-center">
          <p className="text-sm text-muted-foreground">No upcoming alerts ✨</p>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 space-y-2">
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">
        Alerts & Upcoming
      </h3>
      <div className="space-y-2">
        {items.slice(0, 6).map((item, i) => {
          const Icon = item.icon;
          return (
            <div
              key={i}
              className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                item.urgent
                  ? "bg-destructive/5 border-destructive/15"
                  : "bg-card border-border"
              }`}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                item.urgent ? "bg-destructive/10" : "bg-primary/10"
              }`}>
                <Icon className={`w-4 h-4 ${item.urgent ? "text-destructive" : "text-primary"}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{item.label}</p>
                <p className="text-xs text-muted-foreground">{item.detail}</p>
              </div>
              {item.days <= 1 && item.days >= 0 && (
                <span className="text-[10px] font-semibold text-destructive bg-destructive/10 px-2 py-0.5 rounded-full">
                  {item.days === 0 ? "Today" : "Tomorrow"}
                </span>
              )}
              {item.days > 1 && (
                <span className="text-[10px] font-medium text-muted-foreground">
                  {item.days}d
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}