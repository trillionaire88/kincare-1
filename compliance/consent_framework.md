# Consent Framework — KinCare

**DRAFT FOR LEGAL REVIEW.** 12 July 2026. Describes consent as implemented, plus the required text for flows not yet built.

## 1. Account holder (carer) consent — implemented

- Clickwrap at onboarding: the carer must tick acceptance of the Terms of Service and Privacy Policy to complete onboarding (`src/pages/Onboarding.jsx`). Acceptance is recorded on the profile as `terms_accepted_at` + `terms_version` (versioned; current version `2026-05-21` in `src/config/app.js`).
- Legal pages are versioned and reachable at `/legal/terms` and `/legal/privacy` before and after signup.
- Material changes: policy states in-app/email notice; re-consent flow for a new terms version is **not yet implemented** (open item).

## 2. Third-party data subjects — partially implemented

Care team contacts and household members are entered by the carer without the third party's involvement. As of this pass, both entry forms display a collection notice telling the carer to (a) only record details they are authorised to hold, (b) inform the person where practicable, and (c) that the person may seek access, correction or removal via Settings › Contact Support.

APP 5 analysis for the lawyer: collection is from someone other than the individual; the practicable notification step is delegated to the carer. Confirm whether this is sufficient for APP 5, or whether Every Voice must take further reasonable steps.

## 3. Child data subjects — implemented as attestation, consent record outstanding

- The carer self-attests legal authority ("I confirm I have legal authority to manage records for any child I add") at onboarding, and an authority warning is shown on the add-child form.
- A structured **parental/guardian responsibility record per child profile** (who attested, when, on what basis) is not yet stored. Specced in childrens_code_readiness.md; requires a schema change after scope confirmation.

## 4. Invitee consent text — for the future care-circle flow only

No invite flow exists (FINDINGS.md §1). If the care-circle scope is confirmed, the first-open screen for an invited person must show, before any access:

> **[Name] has invited you to join their care circle on KinCare.**
> To send this invitation, [Name] gave us your name and email address. That is all we hold about you right now.
> KinCare is operated by Every Voice Pty Ltd (Brisbane, Australia). If you join, you will share and see care coordination information for [cared-for person's first name]. Our Privacy Policy explains how information is handled: [link].
> You can **decline**, and we will erase your details immediately. If you do nothing, your details are deleted automatically after 30 days.
> [Decline and erase my details] [View Privacy Policy] [Accept and continue]

Acceptance must be recorded (who, when, version). Decline must hard-delete the pre-acceptance profile. Unaccepted invitations auto-delete at 30 days (retention_schedule.md).

## 5. What KinCare does NOT do (no consent surface needed)

No marketing email, no analytics or profiling, no cookies beyond the auth session token in local storage, no data sale or sharing for advertising.
