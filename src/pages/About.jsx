import { Link } from "react-router-dom";
import { ArrowLeft, Heart, ExternalLink } from "lucide-react";
import { CONTACT } from "@/config/app";

const APP_VERSION = "1.0.0";

export default function About() {
  return (
    <div className="pb-8">
      <div className="sticky top-0 bg-card border-b border-border px-4 py-3 flex items-center gap-3 z-10">
        <Link to="/settings" className="p-1 rounded-lg hover:bg-muted">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </Link>
        <h1 className="text-base font-semibold text-foreground">About KinCare</h1>
      </div>

      <div className="px-4 py-6 space-y-6">
        {/* Branding */}
        <div className="flex flex-col items-center text-center gap-3 py-4">
          <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center">
            <Heart className="w-8 h-8 text-primary-foreground fill-current" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground font-merriweather">KinCare</h2>
            <p className="text-sm text-muted-foreground">Version {APP_VERSION}</p>
          </div>
        </div>

        {/* Purpose */}
        <div className="bg-card rounded-2xl border border-border p-4 space-y-2">
          <h3 className="text-sm font-semibold text-foreground">About This App</h3>
          <p className="text-sm text-muted-foreground">
            KinCare is a coordination and record-keeping platform for foster carers and kinship carers. It is designed to serve as a child's permanent, portable record — travelling with that child across every placement so that no carer ever starts from zero.
          </p>
          <p className="text-sm text-muted-foreground">
            KinCare helps carers track daily wellbeing, health and medications, court dates, contact visits, incidents, life story content, and care team connections — all in one secure place.
          </p>
        </div>

        {/* Every Voice */}
        <div className="bg-primary/5 rounded-2xl border border-primary/15 p-4 space-y-2">
          <h3 className="text-sm font-semibold text-foreground">Developed By</h3>
          <p className="text-sm text-muted-foreground">
            <strong className="text-foreground">Every Voice Proprietary Limited</strong><br />
            ABN 37 696 098 218<br />
            Queensland, Australia
          </p>
          <p className="text-xs text-muted-foreground">
            Every Voice builds mobile applications for vulnerable and underserved communities across healthcare, mental health, legal aid, aged care, disability support, and community services.
          </p>
          <a
            href={`mailto:${CONTACT.supportEmail}`}
            className="inline-flex items-center gap-1.5 text-xs text-primary font-medium"
          >
            {CONTACT.supportEmail} <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Legal Links */}
        <div className="bg-card rounded-2xl border border-border divide-y divide-border overflow-hidden">
          <Link to="/settings/terms" className="flex items-center justify-between px-4 py-3.5 hover:bg-muted/50 transition-colors">
            <span className="text-sm text-foreground">Terms of Service</span>
            <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
          </Link>
          <Link to="/settings/privacy" className="flex items-center justify-between px-4 py-3.5 hover:bg-muted/50 transition-colors">
            <span className="text-sm text-foreground">Privacy Policy</span>
            <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
          </Link>
        </div>

        {/* Copyright */}
        <div className="text-center space-y-1 pt-2">
          <p className="text-xs text-muted-foreground">
            © 2026 Every Voice Proprietary Limited (ABN 37 696 098 218). All rights reserved.
          </p>
          <p className="text-[10px] text-muted-foreground leading-relaxed">
            This application is a product of Every Voice Proprietary Limited (ABN 37 696 098 218), a company registered in Queensland, Australia. All content, features, functionality, design, data structures, algorithms, and all other intellectual property within this application are the exclusive property of Every Voice Proprietary Limited. Copyright © 2026 Every Voice Proprietary Limited. All rights reserved. Unauthorised reproduction, distribution, modification, reverse engineering, or commercial use of any part of this application is strictly prohibited and may result in civil and criminal liability under the Copyright Act 1968 (Cth) and applicable international law.
          </p>
        </div>
      </div>
    </div>
  );
}