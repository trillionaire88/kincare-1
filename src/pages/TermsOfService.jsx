import { Link, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { CONTACT } from "@/config/app";

export default function TermsOfService() {
  // This page is mounted twice: at /settings/terms inside the signed-in app, and
  // at /legal/terms for visitors arriving from the landing page or login screen.
  // Back must follow the door they came in by — a fixed link to /settings sent a
  // signed-out reader into a login form.
  const isPublic = useLocation().pathname.startsWith("/legal");
  const backTo = isPublic ? "/welcome" : "/settings";

  return (
    <div className="pb-8">
      <div className="sticky top-0 bg-card border-b border-border px-4 py-3 flex items-center gap-3 z-10">
        <Link
          to={backTo}
          aria-label={isPublic ? "Back to the KinCare home page" : "Back to settings"}
          className="p-1 rounded-lg hover:bg-muted"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </Link>
        <h1 className="text-base font-semibold text-foreground">Terms of Service</h1>
      </div>
      <div className="px-4 py-4 prose prose-sm max-w-none text-foreground">
        <p className="text-xs text-muted-foreground">A product of Every Voice Proprietary Limited (ABN 37 696 098 218)</p>
        <p className="text-xs text-muted-foreground mb-4">Last updated: 21 May 2026 · Governing law: Queensland, Australia</p>

        <Section title="1. Acceptance of Terms">
          <p>By downloading, installing, creating an account in, or using KinCare you agree to be bound by these Terms of Service in their entirety. If you do not agree to any part of these terms you must not use this application. These terms form a legally binding agreement between you and Every Voice Proprietary Limited (ABN 37 696 098 218).</p>
        </Section>

        <Section title="2. About This Application">
          <p>KinCare is developed and operated by Every Voice Proprietary Limited (ABN 37 696 098 218), a company registered in Queensland, Australia. KinCare is a coordination and record-keeping platform for foster carers and kinship carers, designed to serve as a child's permanent, portable record across placements. It provides tools to record daily care, health information, medications, appointments, incidents, court dates, contact visits, life story content, and care team contacts. KinCare serves foster carers, kinship carers, and those supporting children in care.</p>
        </Section>

        <Section title="3. Intellectual Property">
          <p>All content, features, functionality, design, data structures, algorithms, artificial intelligence systems, educational content, guides, templates and calculators within KinCare are the exclusive intellectual property of Every Voice Proprietary Limited (ABN 37 696 098 218). Copyright © 2026 Every Voice Proprietary Limited. All rights reserved.</p>
          <p>You are granted a limited, non-exclusive, non-transferable, revocable licence to use this application for your personal, non-commercial use only. You may not copy, modify, distribute, sell, sublicence, reverse engineer or create derivative works from any part of this application.</p>
        </Section>

        <Section title="4. User Accounts">
          <p>You are responsible for maintaining the confidentiality of your account credentials. You must not share your account or allow others to access it. You must notify us immediately of any unauthorised access at {CONTACT.legalEmail}. We may suspend or terminate accounts that violate these terms or that we reasonably believe are used fraudulently or to cause harm.</p>
        </Section>

        <Section title="5. Acceptable Use">
          <p>You must not use this application to:</p>
          <ul>
            <li>Upload or transmit content that is unlawful, harmful, threatening, abusive, harassing, defamatory or discriminatory</li>
            <li>Gain unauthorised access to any part of the application or its infrastructure</li>
            <li>Harm, defraud or deceive other users</li>
            <li>Use the application for a commercial purpose without written permission</li>
            <li>Reverse engineer, decompile or extract source code</li>
            <li>Use automated means to access or scrape the application</li>
          </ul>
        </Section>

        <Section title="6. Disclaimers">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 my-3">
            <p className="font-semibold text-amber-800 text-sm mb-2">Health Information Disclaimer</p>
            <p className="text-xs text-amber-900">The health information in this application is general information for educational purposes only. It is not a substitute for professional medical advice, diagnosis or treatment. Always seek the advice of a qualified health professional with any questions about a medical condition. Never disregard professional medical advice or delay seeking it because of something in this application. Every Voice Proprietary Limited (ABN 37 696 098 218) does not provide medical advice and accepts no liability for any health outcome resulting from reliance on information in this application. In an emergency, call 000 (in Australia) or your local emergency number.</p>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 my-3">
            <p className="font-semibold text-blue-800 text-sm mb-2">Legal Information Disclaimer</p>
            <p className="text-xs text-blue-900">The information in this application is general legal information only. It is not legal advice and does not create a lawyer-client relationship. Laws vary by jurisdiction and change frequently and may not reflect the current law where you live or apply to your circumstances. Always consult a qualified lawyer about your specific situation. Every Voice Proprietary Limited (ABN 37 696 098 218) is not a law firm and accepts no liability for any legal outcome resulting from reliance on this application.</p>
          </div>

          <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 my-3">
            <p className="font-semibold text-purple-800 text-sm mb-2">Children's Data Notice</p>
            <p className="text-xs text-purple-900">This application collects and stores sensitive information about children including health records, incident reports, legal matters, and life story content. You must have legal authority to manage records for any child you add. Do not add a child's records without appropriate authorisation.</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 my-3">
            <p className="font-semibold text-slate-800 text-sm mb-2">International Users</p>
            <p className="text-xs text-slate-700">This application is operated by Every Voice Proprietary Limited (ABN 37 696 098 218), registered in Queensland, Australia. Laws, regulations, services and emergency contacts vary significantly between countries. Information in this application may not reflect the law or available services in your country. Always verify information against official sources in your own jurisdiction.</p>
          </div>
        </Section>

        <Section title="7. Limitation of Liability">
          <p>To the maximum extent permitted by law, Every Voice Proprietary Limited (ABN 37 696 098 218) and its directors, officers, employees and agents are not liable for any indirect, incidental, special, consequential or punitive damages arising from your use of or inability to use this application. Our total liability for any claim is limited to the amount you paid us in the 12 months preceding the claim, or AUD $100, whichever is greater. Nothing in these terms limits any liability that cannot lawfully be excluded, including under the Australian Consumer Law.</p>
        </Section>

        <Section title="8. Privacy">
          <p>Your use of this application is also governed by our <Link to={isPublic ? "/legal/privacy" : "/settings/privacy"} className="text-primary underline">Privacy Policy</Link>, which is incorporated into these terms by reference. By using this application you consent to the collection, use and disclosure of your information as described in the Privacy Policy.</p>
        </Section>

        <Section title="9. Changes to Terms">
          <p>We may update these terms from time to time and will notify you of material changes through the application or by email. Continued use after changes are published constitutes acceptance. If you do not agree to updated terms you must stop using the application.</p>
        </Section>

        <Section title="10. Termination">
          <p>We may suspend or terminate your access at any time, including for violation of these terms. On termination your licence to use the application ends. Terms that by their nature should survive termination will continue to apply.</p>
        </Section>

        <Section title="11. Governing Law and Disputes">
          <p>These terms are governed by the laws of Queensland, Australia. Disputes are subject to the exclusive jurisdiction of the courts of Queensland, Australia. Users outside Australia agree to submit to that jurisdiction, without prejudice to mandatory local consumer protections that cannot be excluded.</p>
        </Section>

        <Section title="12. Contact">
          <p>Every Voice Proprietary Limited (ABN 37 696 098 218)<br />Queensland, Australia<br /><a href={`mailto:${CONTACT.legalEmail}`} className="text-primary">{CONTACT.legalEmail}</a></p>
        </Section>

        <div className="mt-8 pt-6 border-t border-border">
          <p className="text-[10px] text-muted-foreground text-center">
            This application is a product of Every Voice Proprietary Limited (ABN 37 696 098 218), a company registered in Queensland, Australia. All content, features, functionality, design, data structures, algorithms, artificial intelligence systems, educational content, and all other intellectual property within this application are the exclusive property of Every Voice Proprietary Limited. Copyright © 2026 Every Voice Proprietary Limited. All rights reserved. Unauthorised reproduction, distribution, modification, reverse engineering, or commercial use of any part of this application is strictly prohibited and may result in civil and criminal liability under the Copyright Act 1968 (Cth) and applicable international law.
          </p>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="mb-5">
      <h2 className="text-sm font-bold text-foreground mb-2">{title}</h2>
      <div className="text-sm text-muted-foreground space-y-2">{children}</div>
    </div>
  );
}