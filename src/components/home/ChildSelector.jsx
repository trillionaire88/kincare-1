import { User } from "lucide-react";

const statusColors = {
  active: "bg-success",
  respite_away: "bg-warning",
  transitioning: "bg-accent",
  exited: "bg-muted-foreground",
};

function getAge(dob) {
  if (!dob) return "";
  const birth = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  return age < 1 ? "< 1 yr" : `${age} yrs`;
}

export default function ChildSelector({ children, selectedChildId, onSelectChild }) {
  if (!children || children.length === 0) return null;

  return (
    <div className="px-4 py-3">
      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
        {children.map((child) => {
          const isSelected = child.id === selectedChildId;
          return (
            <button
              key={child.id}
              onClick={() => onSelectChild(child.id)}
              className={`flex-shrink-0 flex items-center gap-3 px-4 py-3 rounded-2xl border-2 transition-all duration-200 ${
                isSelected
                  ? "border-primary bg-primary/5 shadow-sm"
                  : "border-transparent bg-card hover:bg-card/80"
              }`}
            >
              <div className="relative">
                {child.photo_url ? (
                  <img
                    src={child.photo_url}
                    alt={child.preferred_name || child.first_name}
                    className="w-11 h-11 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="w-5 h-5 text-primary" />
                  </div>
                )}
                <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-background ${statusColors[child.status] || "bg-muted-foreground"}`} />
              </div>
              <div className="text-left">
                <p className={`text-sm font-semibold ${isSelected ? "text-primary" : "text-foreground"}`}>
                  {child.preferred_name || child.first_name}
                </p>
                <p className="text-xs text-muted-foreground">{getAge(child.dob)}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}