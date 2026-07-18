import { useState, useEffect } from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { Home, BookHeart, Heart, Scale, Users, Settings } from "lucide-react";
import { api } from "@/api/client";
import Onboarding from "../pages/Onboarding";

const navItems = [
  { path: "/", icon: Home, label: "Home" },
  { path: "/life-story", icon: BookHeart, label: "Life Story" },
  { path: "/care", icon: Heart, label: "Care" },
  { path: "/court-case", icon: Scale, label: "Court & Case" },
  { path: "/network", icon: Users, label: "Network" },
];

export default function Layout() {
  const location = useLocation();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingChecked, setOnboardingChecked] = useState(false);

  // Check if user has completed onboarding
  useEffect(() => {
    api.auth.me().then((user) => {
      if (user && !user.onboarding_complete) {
        setShowOnboarding(true);
      }
      setOnboardingChecked(true);
    }).catch(() => {
      setOnboardingChecked(true);
    });
  }, []);

  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
  };

  if (!onboardingChecked) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Onboarding overlay */}
      {showOnboarding && <Onboarding onComplete={handleOnboardingComplete} />}

      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/85 supports-[backdrop-filter]:bg-card/70 backdrop-blur-md border-b border-border px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Heart className="w-4 h-4 text-primary-foreground fill-current" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground tracking-tight leading-none">KinCare</h1>
            <p className="text-[10px] text-muted-foreground tracking-wide">Every child deserves a record</p>
          </div>
        </div>
        <Link
          to="/settings"
          aria-label="Settings"
          className={`p-2 rounded-xl transition-colors ${
            location.pathname.startsWith("/settings") ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <Settings className="w-5 h-5" />
        </Link>
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-auto pb-20">
        <Outlet />
      </main>

      {/* Bottom Tab Navigation */}
      <nav
        className="fixed bottom-0 left-0 right-0 bg-card/85 supports-[backdrop-filter]:bg-card/70 backdrop-blur-md border-t border-border z-50"
        aria-label="Main navigation"
      >
        <div className="max-w-lg mx-auto flex items-center justify-around py-1.5 px-2">
          {navItems.map((item) => {
            const isActive = item.path === "/"
              ? location.pathname === "/"
              : location.pathname.startsWith(item.path);
            const Icon = item.icon;
            const isCentre = item.path === "/care";

            return (
              <Link
                key={item.path}
                to={item.path}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-1.5 px-3 rounded-xl transition-all duration-200 ${
                  isCentre
                    ? isActive
                      ? "bg-primary text-primary-foreground -mt-4 shadow-lg shadow-primary/30 px-4 py-2"
                      : "bg-primary/10 text-primary -mt-4 px-4 py-2"
                    : isActive
                      ? "text-primary"
                      : "text-muted-foreground"
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive && !isCentre ? "stroke-[2.5]" : ""}`} />
                <span className={`text-[10px] font-medium ${isCentre && isActive ? "text-primary-foreground" : ""}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
        <div className="h-safe-area-bottom" />
      </nav>
    </div>
  );
}