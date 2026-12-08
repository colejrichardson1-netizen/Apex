export const CASE_PACK = {
  "dataset": "Apex Daniel realistic synthetic evidence",
  "version": "3.0",
  "fictional": true,
  "asOf": "2026-10-15T16:00:00Z",
  "notes": "All people, tickets, and artifacts are synthetic. No record here proves actual HR compliance or job performance. Supplemental case records are distinct from question-count metrics; H3 historical MFA incident was resolved before the snapshot to avoid contradicting baseline completed milestones.",
  "cases": [
    {
      "id": "CASE-TS-001",
      "hireId": "H1",
      "employee": "Maya Thompson",
      "practice": "Strategy",
      "cohort": "October Consulting Intake",
      "issue": "Missing client engagement code",
      "status": "Blocked",
      "owner": "Finance Operations",
      "openedAt": "2026-10-13T14:10:00Z",
      "facts": [
        {
          "id": "EV-TS-001",
          "type": "employee_question",
          "at": "2026-10-13T14:10:00Z",
          "text": "I can sign in to the time-entry system, but the Northstar rollout engagement is not in my approved project-code list. Which code should I use?",
          "source": "Synthetic help-desk intake"
        },
        {
          "id": "EV-TS-002",
          "type": "service_ticket",
          "at": "2026-10-14T09:25:00Z",
          "text": "Ticket FIN-2041 triaged: employee time-entry access confirmed; missing engagement assignment remains unresolved. Finance Operations requested engagement owner confirmation. Do not use a substitute code.",
          "source": "Synthetic Finance Operations ticket"
        },
        {
          "id": "EV-TS-003",
          "type": "milestone",
          "at": "2026-10-14T15:00:00Z",
          "text": "First timesheet onboarding milestone marked Blocked. This checklist does not establish whether any real timesheet has been filed.",
          "source": "Synthetic onboarding checklist"
        }
      ],
      "allowedConclusions": [
        "The timesheet milestone is blocked by the unavailable approved engagement code.",
        "Finance Operations needs to confirm or provision the assignment before submission."
      ],
      "unknowns": [
        "Actual engagement code",
        "Whether any real timesheet was submitted after the snapshot"
      ],
      "suggestedNextStep": "Ask Finance Operations for a status update on FIN-2041; confirm the approved code with the engagement lead.",
      "workflow": {
        "title": "Client engagement setup and first time entry",
        "businessContext": "A new consultant has started assigned client work but cannot select the approved engagement; a submission dependency, not a motivation or training problem.",
        "decisionOwner": "Finance Operations provisions the engagement after the engagement lead confirms the assignment.",
        "danielAction": "Daniel checks who is affected, records the dependency and owner, and requests a status update; he cannot create or substitute a project code.",
        "closureEvidence": "Engagement lead confirms the assignment; Finance confirms code visibility; the hire reports a successful entry or provides a redacted submission confirmation. Checklist completion alone is insufficient.",
        "timingAndEscalation": "Prioritize before the configured timesheet due date; if it is already overdue, request a named owner and next update time. No response-time SLA is established.",
        "programImprovement": "If several hires share the setup gap, review the pre-start assignment checklist with Finance rather than send each hire the same generic policy.",
        "status": "Proposed operational playbook for classroom testing; not an approved Apex procedure, real handoff, or implemented integration."
      }
    },
    {
      "id": "CASE-TS-002",
      "hireId": "H2",
      "employee": "Ethan Walker",
      "practice": "Strategy",
      "cohort": "October Consulting Intake",
      "issue": "Project allocation not yet approved",
      "status": "In progress",
      "owner": "Engagement Lead",
      "openedAt": "2026-10-14T11:05:00Z",
      "facts": [
        {
          "id": "EV-TS-004",
          "type": "employee_question",
          "at": "2026-10-14T11:05:00Z",
          "text": "My training time appears under the onboarding code, but I don't see an approved code for the client work I started this week.",
          "source": "Synthetic help-desk intake"
        },
        {
          "id": "EV-TS-005",
          "type": "manager_note",
          "at": "2026-10-15T10:00:00Z",
          "text": "Engagement Lead has not approved the client allocation; asked Finance to hold code assignment until allocation is confirmed.",
          "source": "Synthetic manager case note"
        }
      ],
      "allowedConclusions": [
        "Ethan's project-code problem is related to pending allocation approval, not login access."
      ],
      "unknowns": [
        "Whether the allocation will be approved",
        "Final project code"
      ],
      "suggestedNextStep": "Confirm allocation with the Engagement Lead, then request Finance to provision the approved code.",
      "workflow": {
        "title": "Project allocation approval before client charging",
        "businessContext": "The engagement allocation is awaiting approval. Code provisioning is downstream of that decision; sending the hire back to login instructions would not resolve it.",
        "decisionOwner": "Engagement Lead approves or rejects allocation; Finance provisions only after approval.",
        "danielAction": "Daniel distinguishes the approval dependency from Maya\u2019s provisioning issue and asks the engagement lead for an allocation decision and update time.",
        "closureEvidence": "Dated allocation decision plus Finance confirmation of the approved charging route; the hire then verifies usable access. No approval or code exists merely because an action is checked complete.",
        "timingAndEscalation": "Review before the first-timesheet due date; escalation remains a proposal to the engagement lead, not an automatic notification.",
        "programImprovement": "Track shared allocation-approval delays separately from missing-code provisioning to identify the actual handoff that needs improvement.",
        "status": "Proposed operational playbook for classroom testing; not an approved Apex procedure, real handoff, or implemented integration."
      }
    },
    {
      "id": "CASE-IT-001",
      "hireId": "H3",
      "employee": "Jordan Lee",
      "practice": "Technology",
      "cohort": "October Consulting Intake",
      "issue": "Historic time-entry MFA enrollment issue",
      "status": "Resolved as of simulation snapshot",
      "owner": "IT Service Desk",
      "openedAt": "2026-10-12T08:35:00Z",
      "facts": [
        {
          "id": "EV-IT-001",
          "type": "service_ticket",
          "at": "2026-10-12T08:35:00Z",
          "text": "Ticket IT-1188: employee can access company email, but MFA enrollment fails for the time-entry application. IT has requested a device-enrollment check.",
          "source": "Synthetic IT ticket"
        },
        {
          "id": "EV-IT-002",
          "type": "milestone",
          "at": "2026-10-13T16:30:00Z",
          "text": "IT access milestone in progress; security-awareness training completion is recorded separately and cannot establish app access.",
          "source": "Synthetic onboarding checklist"
        },
        {
          "id": "EV-IT-003",
          "type": "service_ticket_resolution",
          "at": "2026-10-14T16:15:00Z",
          "text": "Ticket IT-1188 closed after a device-enrollment refresh; a successful time-entry sign-in was recorded in this fictional support log. This is a simulated resolution, not evidence of current access.",
          "source": "Synthetic IT Service Desk resolution note"
        }
      ],
      "allowedConclusions": [
        "Jordan experienced an MFA enrollment blocker earlier in the intake.",
        "The supplemental fictional support ticket records an Oct 14 resolution; current baseline onboarding milestones are marked complete."
      ],
      "unknowns": [
        "Whether the incident has recurred after the simulation snapshot",
        "Underlying technical root cause"
      ],
      "suggestedNextStep": "For a new access report, ask IT Service Desk to verify current sign-in status before reopening IT-1188.",
      "workflow": {
        "title": "Restore time-entry access and verify recovery",
        "businessContext": "Historic MFA enrollment prevented application access; the October 14 support note records a simulated recovery before the snapshot.",
        "decisionOwner": "IT Service Desk handles enrollment recovery and access verification.",
        "danielAction": "Daniel checks the resolution timestamp against the checklist; he reopens a follow-up only if a new access failure is reported.",
        "closureEvidence": "The fictional ticket has a dated successful sign-in record. A new failure requires a new IT verification; security training completion does not prove current application access.",
        "timingAndEscalation": "No open blocker is inferred at the October 15 snapshot. If access fails again, record the new report time and route it to IT.",
        "programImprovement": "Check for recurring enrollment setup problems across the cohort without treating the historic incident as an employee performance concern.",
        "status": "Proposed operational playbook for classroom testing; not an approved Apex procedure, real handoff, or implemented integration."
      }
    },
    {
      "id": "CASE-EX-001",
      "hireId": "H5",
      "employee": "Priya Nair",
      "practice": "Operations",
      "cohort": "October Consulting Intake",
      "issue": "Unclear expense documentation",
      "status": "Open",
      "owner": "Finance Operations",
      "openedAt": "2026-10-13T17:20:00Z",
      "facts": [
        {
          "id": "EV-EX-001",
          "type": "employee_question",
          "at": "2026-10-13T17:20:00Z",
          "text": "A client visit required a rideshare. Do I need an itemized receipt and prior manager approval before submitting the claim?",
          "source": "Synthetic onboarding question"
        },
        {
          "id": "EV-EX-002",
          "type": "policy_excerpt",
          "at": "2026-10-08T12:00:00Z",
          "text": "Expense Basics: ask Finance Operations to confirm documentation and approval before submitting uncertain expenses. This sample does not specify value thresholds or automatic reimbursement eligibility.",
          "source": "DOC-EX / EX-1, reconstructed fictional guidance"
        }
      ],
      "allowedConclusions": [
        "The available guidance does not establish specific receipt thresholds or an automatic approval."
      ],
      "unknowns": [
        "Receipt threshold",
        "Specific reimbursement eligibility",
        "Approval authority for the visit"
      ],
      "suggestedNextStep": "Request an explicit documentation and approval determination from Finance Operations.",
      "workflow": {
        "title": "Clarify a client-visit expense before submission",
        "businessContext": "A consultant needs a documented decision about a client-visit rideshare, supporting documents and approval. Unclear guidance risks rejected claims and repeated questions.",
        "decisionOwner": "Finance Operations confirms the applicable policy and approval authority; the authorized approver decides the claim.",
        "danielAction": "Daniel routes the ambiguity with the visit context and receipt availability and records the response; he does not promise reimbursement.",
        "closureEvidence": "Written guidance identifies required documentation and the authorized approval route. A claim submission, claim approval and reimbursement are different events.",
        "timingAndEscalation": "Request clarification before submission; no amount threshold, payment date or approval guarantee is established in the sources.",
        "programImprovement": "If repeated, ask the policy owner to publish a reviewed example with documentation and approval steps; do not turn an informal answer into a firm-wide policy.",
        "status": "Proposed operational playbook for classroom testing; not an approved Apex procedure, real handoff, or implemented integration."
      }
    },
    {
      "id": "CASE-BE-001",
      "hireId": "H7",
      "employee": "Ava Patel",
      "practice": "Strategy",
      "cohort": "October Analyst Intake",
      "issue": "Benefits enrollment deadline not documented",
      "status": "Needs clarification",
      "owner": "People Operations",
      "openedAt": "2026-10-14T13:30:00Z",
      "facts": [
        {
          "id": "EV-BE-001",
          "type": "employee_question",
          "at": "2026-10-14T13:30:00Z",
          "text": "Does benefits enrollment close 30 days after my start date, or at the end of the month?",
          "source": "Synthetic onboarding question"
        },
        {
          "id": "EV-BE-002",
          "type": "policy_excerpt",
          "at": "2026-10-07T12:00:00Z",
          "text": "Benefits Overview instructs new hires to confirm eligibility and deadlines with People Operations; no enrollment deadline is specified in the available demo document.",
          "source": "DOC-BE / BE-1, reconstructed fictional guidance"
        }
      ],
      "allowedConclusions": [
        "No enrollment deadline can be established from the available evidence."
      ],
      "unknowns": [
        "Applicable benefits deadline",
        "Individual eligibility"
      ],
      "suggestedNextStep": "Ask People Operations to confirm the deadline and eligibility in writing.",
      "workflow": {
        "title": "Confirm benefits eligibility and enrollment timing",
        "businessContext": "A new analyst cannot find an authoritative enrollment deadline. Delayed clarification may prevent a timely benefits decision; the actual deadline remains unknown.",
        "decisionOwner": "People Operations confirms eligibility, the applicable deadline and the correct enrollment channel.",
        "danielAction": "Daniel flags the missing authoritative guidance, routes the question promptly and ensures the hire receives the confirmed information; he cannot determine benefit eligibility.",
        "closureEvidence": "A dated People Operations response or approved benefits document specifying applicability, deadline and enrollment route. Do not infer 30 days from a start date.",
        "timingAndEscalation": "Prompt clarification is proposed because timing may matter; neither a deadline nor an SLA is established by this demo.",
        "programImprovement": "Ask the content owner to add reviewed deadline guidance and applicability to the central repository rather than require each new hire to ask separately.",
        "status": "Proposed operational playbook for classroom testing; not an approved Apex procedure, real handoff, or implemented integration."
      }
    },
    {
      "id": "CASE-DRESS-001",
      "hireId": "H9",
      "employee": "Isabella Cruz",
      "practice": "Operations",
      "cohort": "October Analyst Intake",
      "issue": "Client-site attire guidance unavailable",
      "status": "Open",
      "owner": "Talent Development",
      "openedAt": "2026-10-15T09:10:00Z",
      "facts": [
        {
          "id": "EV-DR-001",
          "type": "employee_question",
          "at": "2026-10-15T09:10:00Z",
          "text": "For the first client-site meeting, is business casual acceptable, or should I follow the client team's attire standard?",
          "source": "Synthetic onboarding question"
        },
        {
          "id": "EV-DR-002",
          "type": "content_gap",
          "at": "2026-10-15T09:15:00Z",
          "text": "The current demo document collection contains no approved client-site attire rule. Do not infer a dress-code requirement.",
          "source": "Synthetic knowledge audit"
        }
      ],
      "allowedConclusions": [
        "A verified client-site dress-code policy is not in the available evidence."
      ],
      "unknowns": [
        "Applicable client attire rule"
      ],
      "suggestedNextStep": "Ask the engagement lead or Talent Development for current client-specific guidance.",
      "workflow": {
        "title": "Prepare for the first client-site visit",
        "businessContext": "An analyst has a client-site meeting but no approved client-specific attire or preparation guidance. The broader need is clear visit expectations and a reliable point of contact.",
        "decisionOwner": "Engagement Lead confirms current client-specific expectations; Talent Development maintains reusable onboarding guidance after owner review.",
        "danielAction": "Daniel identifies the gap and asks the engagement lead to confirm expectations before the visit; he does not invent an attire rule or infer misconduct.",
        "closureEvidence": "Dated client-specific guidance from the engagement lead, communicated to the hire, with clear applicability. A general guess such as business casual does not close the gap.",
        "timingAndEscalation": "Request clarification before the scheduled visit once its date is known; the demo does not establish the visit date.",
        "programImprovement": "Review whether client-visit preparation should include logistics, contacts and expectations, then validate that proposed content with leads before publication.",
        "status": "Proposed operational playbook for classroom testing; not an approved Apex procedure, real handoff, or implemented integration."
      }
    }
  ]
};
