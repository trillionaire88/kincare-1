import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function PrivacyPolicy() {
  return (
    <div className="pb-8">
      <div className="sticky top-0 bg-card border-b border-border px-4 py-3 flex items-center gap-3 z-10">
        <Link to="/settings" className="p-1 rounded-lg hover:bg-muted">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </Link>
        <h1 className="text-base font-semibold text-foreground">Privacy Policy</h1>
      </div>

      <div className="px-4 py-4 prose prose-sm max-w-none text-foreground">
        <div className="not-prose mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3">
          <p className="text-xs font-semibold text-amber-900">⚠️ LEGAL REVIEW REQUIRED — AI-generated template, not legal advice</p>
          <p className="text-[11px] text-amber-800 mt-1">This policy must be reviewed by a qualified privacy lawyer and reconciled with the actual data practices of the hosting backend before go-live.</p>
        </div>
        <p className="text-xs text-muted-foreground">Every Voice Proprietary Limited (ABN 37 696 098 218)</p>
        <p className="text-xs text-muted-foreground mb-4">Last updated: 21 May 2026</p>

        <Section title="1. Who We Are">
          <p>KinCare is operated by Every Voice Proprietary Limited (ABN 37 696 098 218), registered in Queensland, Australia. We are committed to protecting your privacy and handling your personal information responsibly under the Australian Privacy Act 1988 (Cth) and applicable international privacy law.</p>
        </Section>

        <Section title="2. What Information We Collect">
          <p>We collect the following categories of information:</p>
          <ul>
            <li><strong>Account information:</strong> your email address and name when you create an account</li>
            <li><strong>Child profile data:</strong> names, date of birth, place of birth, cultural background, faith tradition, languages, placement details, status, physical description and photo</li>
            <li><strong>Health records:</strong> blood type, allergies, chronic conditions, disability needs, Medicare number, GP details, school details, caseworker details</li>
            <li><strong>Daily care logs:</strong> daily wellbeing, sleep, eating, school attendance, mood and notable events</li>
            <li><strong>Medications:</strong> medication names, prescribed amounts, frequencies, prescribing doctors and stock levels</li>
            <li><strong>Health appointments:</strong> provider names, dates, outcomes and referrals</li>
            <li><strong>Incidents:</strong> incident type, description, severity, responses and notifications</li>
            <li><strong>Court and legal records:</strong> court names, hearing dates, matter types, orders and outcomes</li>
            <li><strong>Contact visit records:</strong> visit dates, attendees, child's emotional state before, during and after, concerns</li>
            <li><strong>Life story content:</strong> story chapters, memory box items, personal preferences and cultural connection notes</li>
            <li><strong>Care team contacts:</strong> names, roles, organisations, phone numbers and email addresses</li>
            <li><strong>Household members:</strong> names, relationships, dates of birth and Working With Children Check details</li>
            <li><strong>Carer wellbeing:</strong> weekly self-reported wellbeing ratings and private notes</li>
            <li><strong>Usage data:</strong> app activity to improve the service</li>
          </ul>
        </Section>

        <Section title="3. How We Use Your Information">
          <p>We use your information to:</p>
          <ul>
            <li>Operate and provide the application and its features</li>
            <li>Personalise your experience and remember your selected child and preferences</li>
            <li>Send service-related notifications where you have consented</li>
            <li>Improve the application based on feedback and usage patterns</li>
            <li>Respond to support requests</li>
            <li>Comply with legal obligations</li>
          </ul>
          <p>We do not sell your personal information. We do not use your information for third-party advertising.</p>
        </Section>

        <Section title="4. How We Store and Protect Your Information">
          <p>Data is stored using Supabase (managed PostgreSQL hosted on Amazon Web Services), our backend platform. Data is transmitted over encrypted HTTPS/TLS connections and encrypted at rest by the hosting infrastructure. Access to each carer's records is restricted at the database level by row-level security policies so that one account cannot read another account's data. We maintain appropriate technical and organisational measures against unauthorised access, loss or misuse.</p>
          <p>Given the highly sensitive nature of children's records stored in this application, we strongly advise using a strong, unique password and enabling any available second-factor authentication.</p>
        </Section>

        <Section title="5. How Long We Keep Your Information">
          <p>We retain personal information for as long as your account is active and for a reasonable period afterward to meet legal obligations, resolve disputes and enforce agreements. You may request deletion at any time — see Section 8.</p>
        </Section>

        <Section title="6. Sharing Your Information">
          <p>We do not sell, trade or rent personal information. We may share information with:</p>
          <ul>
            <li>Service providers who help us operate the application, under strict confidentiality obligations</li>
            <li>Law enforcement or government where required by law</li>
            <li>A successor entity in a merger or sale of assets, with notice to you</li>
          </ul>
        </Section>

        <Section title="7. International Users">
          <p><strong>EU/EEA users (GDPR):</strong> you have the right to access, correct, erase, restrict processing of, port and object to processing of your personal data, and to withdraw consent. Our legal bases are contract performance, legitimate interests and consent. Contact legal@everyvoice.com.au to exercise these rights. You may lodge a complaint with your local supervisory authority.</p>
          <p><strong>California users (CCPA):</strong> you have the right to know what personal information we collect, use and disclose, to delete it, to opt out of its sale (we do not sell personal information), and to non-discrimination for exercising these rights. Contact legal@everyvoice.com.au.</p>
          <p><strong>Canadian users (PIPEDA):</strong> we handle your personal information in accordance with PIPEDA; you may access and correct the personal information we hold.</p>
        </Section>

        <Section title="8. Your Rights and Choices">
          <p>Wherever you are located you may:</p>
          <ul>
            <li>Access the personal information we hold about you</li>
            <li>Request correction of inaccurate data</li>
            <li>Request deletion of your account and associated data (see Settings &gt; Account &gt; Delete My Account)</li>
            <li>Export your data in a portable JSON format (see Settings &gt; Account &gt; Export My Data)</li>
            <li>Opt out of non-essential communications</li>
          </ul>
          <p>Contact <a href="mailto:legal@everyvoice.com.au" className="text-primary">legal@everyvoice.com.au</a>; we will respond within 30 days.</p>
        </Section>

        <Section title="9. Children's Privacy">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 my-2">
            <p className="text-xs text-amber-900 font-medium">[VERIFY-LEGAL: this app stores records about people under 18 and requires specific legal advice on COPPA, the Australian Privacy Act and applicable state laws before launch. Users must have legal authority (as a carer or guardian) to create records for any child.]</p>
          </div>
          <p>KinCare is intended for use by adult carers and professionals managing records for children in their care. It is not intended to be used by or directly accessible to people under 18. Any person using this app to manage a child's records must have appropriate legal authority to do so.</p>
        </Section>

        <Section title="10. Cookies and Tracking">
          <p>KinCare uses session tokens stored in your browser's local storage to maintain your login state. We do not use third-party advertising cookies or cross-site tracking technologies.</p>
        </Section>

        <Section title="11. Changes to This Policy">
          <p>We may update this policy from time to time and will notify you of material changes through the application or by email. Continued use after changes are published constitutes acceptance.</p>
        </Section>

        <Section title="12. Contact and Complaints">
          <p>Every Voice Proprietary Limited (ABN 37 696 098 218)<br />Queensland, Australia<br /><a href="mailto:legal@everyvoice.com.au" className="text-primary">legal@everyvoice.com.au</a></p>
          <p>If you are not satisfied with how we handle a privacy complaint you may contact the Office of the Australian Information Commissioner at <a href="https://oaic.gov.au" target="_blank" rel="noopener noreferrer" className="text-primary">oaic.gov.au</a> or 1300 363 992. EU users may contact their local data protection authority.</p>
        </Section>

        <div className="mt-8 pt-6 border-t border-border">
          <p className="text-[10px] text-muted-foreground text-center">
            © 2026 Every Voice Proprietary Limited (ABN 37 696 098 218). All rights reserved.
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