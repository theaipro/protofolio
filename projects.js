// Shared by the static build and the browser, including when opened via file://.
// Examples use illustrative data and never send messages or change live records.
globalThis.projectCatalog = {
  "replofy": {
    "type": "AI helpdesk",
    "title": "Replofy",
    "contribution": "I led the development of a shared inbox for email, web chat and messaging. I built Aura’s Python runtime to route new tickets, retry interrupted work and handle follow-ups.",
    "tools": [
      "Python",
      "MCP",
      "Cloud Run",
      "Cloud Tasks",
      "Supabase"
    ],
    "url": "https://www.replofy.co/",
    "role": "Founder & CEO",
    "headline": "An AI helpdesk that knows when to bring in a teammate.",
    "intro": "A customer’s birthday gift is late. They need a refund, but the person who can approve it hasn’t seen the conversation. What should Aura do first?",
    "proof": "Who approves a refund?",
    "detail": "Aura can use the team’s approved material to draft a reply. A teammate receives the request and decides whether to approve it.",
    "albums": [],
    "example": {
      "title": "A delayed order",
      "steps": [
        [
          "Customer",
          "“I ordered a birthday gift. It’s late and the party is tomorrow. Can I get a refund?”",
          "Show Aura’s draft"
        ],
        [
          "Suggested reply",
          "“I’m sorry it hasn’t arrived in time. I’ve asked a teammate to review the refund for you.”",
          "See the handoff"
        ],
        [
          "Needs a person",
          "The teammate sees the request and the draft together. A refund still needs approval.",
          "Start again"
        ]
      ]
    }
  },
  "palspace": {
    "type": "AI workspace",
    "title": "Palspace",
    "contribution": "I built chat, a shared reference library and a scheduling API. The Windows Companion handles assignments that need access to the local computer.",
    "tools": [
      "TypeScript",
      "React",
      "MCP",
      "Windows"
    ],
    "role": "Product engineer",
    "headline": "A weekly brief that arrives where your team already talks.",
    "intro": "The project notes are up to date. The decisions are buried in them. Can a teammate flag what needs your attention before the Monday meeting?",
    "proof": "When should it run?",
    "detail": "A brief can arrive every Monday. A more urgent task can start the moment a source changes. Both keep the follow-up in the original chat.",
    "albums": [
      "palspace"
    ],
    "example": {
      "title": "The Monday brief",
      "steps": [
        [
          "Assignment",
          "“Every Monday, look through the project notes and flag anything waiting on me.”",
          "Set a schedule"
        ],
        [
          "Weekly schedule",
          "Mondays at 9 am. The helper uses the notes in the shared project library.",
          "Preview the brief"
        ],
        [
          "In the same chat",
          "“The copy is ready. Can you confirm the launch date and pick a headline?”",
          "Start again"
        ]
      ]
    }
  },
  "reporting": {
    "type": "Arabic reporting",
    "title": "KPI dashboard",
    "contribution": "I built a right-to-left dashboard where departments submit results, reviewers check the entries and leaders export approved reports.",
    "tools": [
      "Next.js",
      "Supabase",
      "PostgreSQL",
      "RTL",
      "PDF & CSV"
    ],
    "role": "Full-stack engineer",
    "headline": "An Arabic report you can trace back to each monthly entry.",
    "intro": "A director asks how close the team is to its target. The answer is spread across three months. Here’s how the numbers come together.",
    "proof": "8,007 values checked",
    "detail": "I moved the data from Airtable to Supabase and compared every imported value with its source. All 8,007 matched.",
    "albums": [
      "reporting",
      "mobile"
    ],
    "example": {
      "title": "One quarterly target",
      "steps": [
        [
          "Monthly entries",
          "A team records 24, 29 and 31 completed requests. Their quarterly target is 100.",
          "Total the quarter"
        ],
        [
          "Arabic review",
          "<b lang=\"ar\" dir=\"rtl\">الطلبات المكتملة</b><br>84 of 100 requests completed. The reviewer can check each monthly entry.",
          "Preview the report"
        ],
        [
          "Executive report",
          "<b lang=\"ar\" dir=\"rtl\">نسبة الإنجاز ٨٤٪</b><br>The approved quarterly report shows 84% completion and a gap of 16 requests.",
          "Start again"
        ]
      ]
    }
  },
  "inventory": {
    "type": "Retail automation",
    "title": "Dealer tools",
    "contribution": "I built a bilingual inventory system for vehicles and spare parts. Each sale updates stock, even if the connection drops and the changes have to sync later.",
    "tools": [
      "React",
      "Supabase",
      "Python",
      "Offline sync"
    ],
    "role": "Full-stack engineer",
    "headline": "One stock update becomes an announcement in two languages.",
    "intro": "A shipment arrives. The person at the counter enters it into inventory. How can the marketing team announce it without typing the same details again?",
    "proof": "Who checks the copy?",
    "detail": "The inventory update starts a Python workflow that drafts both versions. Staff check the wording against current stock before publishing.",
    "albums": [],
    "example": {
      "title": "An item is back",
      "steps": [
        [
          "Stock change",
          "A shipment brings ten motorcycle helmets back into stock.",
          "Draft an update"
        ],
        [
          "English & Arabic",
          "Helmets are back in stock. Ask us about sizes.<br><b lang=\"ar\" dir=\"rtl\">خوذات الدراجات متوفرة من جديد. اسألنا عن المقاسات.</b>",
          "Show review"
        ],
        [
          "Staff review",
          "Staff can compare the copy with current stock and check the wording before publishing.",
          "Start again"
        ]
      ]
    }
  }
};
