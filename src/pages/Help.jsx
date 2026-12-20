import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ChevronDown, ChevronUp } from "lucide-react";
import { CONTACT } from "@/config/app";

const FAQS = [
  {
    q: "What is KinCare for?",
    a: "KinCare is a secure record-keeping and coordination app for foster carers and kinship carers. It keeps a child's health records, medications, court dates, daily care logs, contact visit notes, and life story in one portable place — so that information travels with the child across every placement."
  },
  {
    q: "How do I add a child to my care?",
    a: "On the Home screen, tap the 'Add Child' button in the top right corner. Enter the child's name, date of birth, placement start date, and placement type. You can add more details (health, school, caseworker) later from the Care section."
  },
  {
    q: "Can I record more than one child?",
    a: "Yes. KinCare supports multiple children. On the Home screen, all children in your care appear as a scrollable list at the top. Tap a child's card to switch to their records. On other screens, a child selector at the top lets you switch between children."
  },
  {
    q: "How do I log a medication?",
    a: "Go to Care › Meds, then tap 'Add'. Enter the medication name, prescribed amount, frequency, times, and prescribing doctor. You can also record the current stock level — KinCare will alert you when stock is running low."
  },
  {
    q: "How do I record an incident?",
    a: "Go to Care › Incidents, then tap 'Log Incident'. Record the incident type, when it happened, who was present, what response was taken, and who was notified. Incidents are stored securely and can be reviewed at any time."
  },
  {
    q: "What is the Life Story section for?",
    a: "The Life Story section helps you build a permanent record of the child's identity, memories and experiences. This includes life story chapters (birth story, important people, places lived, hopes and dreams), a memory box for photos and milestones, a 'Things About Me' guide for new carers, and cultural connection notes."
  },
  {
    q: "What is 'Things About Me'?",
    a: "This is a section you fill in once that tells any new carer or respite carer everything they need to know quickly — what the child loves, finds hard, what helps when they're upset, comfort items, bedtime routine, and favourite foods. It is especially helpful for emergency placements and respite care."
  },
  {
    q: "How do I log a contact visit?",
    a: "Go to Court & Case › Contact, then tap 'Log Visit'. Record the date, who attended, the supervisor, how the child was before, during and after the visit, and any concerns. This record is important for court and caseworker reporting."
  },
  {
    q: "How do I track my own wellbeing?",
    a: "Go to Network › Wellbeing. Tap 'Weekly Check-In' to record how you're going each week, whether you have enough support, and whether the placement feels sustainable. These entries are completely private — only you can see them."
  },
  {
    q: "Is my data safe?",
    a: "KinCare uses industry-standard encryption and secure storage. Your records — especially children's health and legal records — are stored securely and are only accessible with your account credentials. Use a strong password and keep your device secure. For more information, see our Privacy Policy in Settings › Legal."
  },
  {
    q: "How do I export my data?",
    a: "Go to Settings › Account › Export My Data. You can download a printable record for each child (open it in your browser, then print or save it as a PDF) or all your KinCare records as a JSON file. This supports your rights under the Australian Privacy Act and GDPR."
  },
  {
    q: "How do I delete my account?",
    a: "Go to Settings › Account › Delete My Account. Type DELETE to confirm and submit a deletion request. We will permanently delete your account and all associated data within 30 days."
  },
];

export default function Help() {
  return (
    <div className="pb-8">
      <div className="sticky top-0 bg-card border-b border-border px-4 py-3 flex items-center gap-3 z-10">
        <Link to="/settings" className="p-1 rounded-lg hover:bg-muted">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </Link>
        <h1 className="text-base font-semibold text-foreground">Help & FAQ</h1>
      </div>

      <div className="px-4 py-4 space-y-2">
        <p className="text-sm text-muted-foreground mb-4">Common questions about using KinCare.</p>
        {FAQS.map((faq, i) => (
          <FAQItem key={i} question={faq.q} answer={faq.a} />
        ))}

        <div className="mt-6 bg-primary/5 rounded-2xl border border-primary/15 p-4">
          <p className="text-sm font-medium text-foreground mb-1">Need more help?</p>
          <p className="text-xs text-muted-foreground">
            Contact us at <a href={`mailto:${CONTACT.supportEmail}`} className="text-primary">{CONTACT.supportEmail}</a> or use Settings › Contact Support.
          </p>
        </div>
      </div>
    </div>
  );
}

function FAQItem({ question, answer }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3.5 text-left"
        aria-expanded={open}
      >
        <span className="text-sm font-medium text-foreground pr-3">{question}</span>
        {open ? <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />}
      </button>
      {open && (
        <div className="px-4 pb-4">
          <p className="text-sm text-muted-foreground">{answer}</p>
        </div>
      )}
    </div>
  );
}