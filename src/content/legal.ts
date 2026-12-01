/**
 * DRAFT legal & policy text. Must be reviewed and approved by MES Institute's legal counsel before
 * launch. Placeholders in [square brackets] need real details from MES Institute.
 */
export type LegalSection = { id: string; title: string; updated: string; paragraphs: (string | { list: string[] })[] };

export const LEGAL_SECTIONS: LegalSection[] = [
  {
    id: "terms",
    title: "Terms of Use",
    updated: "Draft · November 2026",
    paragraphs: [
      "These Terms of Use govern your use of the MES Institute website, Student Academy and related services. By creating an account or using the services you agree to these terms.",
      "MES Institute provides stock market education. Course content, live sessions, the Trading Practice Lab and all materials are provided for learning purposes only.",
      {
        list: [
          "Accounts are personal and may not be shared. You are responsible for keeping your login details secure.",
          "Course access is granted per course, for the access period shown at enrolment. Paid access begins only after payment is verified.",
          "Course materials, recordings and resources are licensed for your personal, non-commercial learning. Recording, redistributing or reselling content is not permitted.",
          "We may suspend accounts that misuse the services, share access, or disrupt other learners.",
          "We may update these terms; material changes will be notified to registered students.",
        ],
      },
      "Governing law and jurisdiction: [to be confirmed by MES Institute]. Registered entity details: [to be added].",
    ],
  },
  {
    id: "privacy",
    title: "Privacy Policy",
    updated: "Draft · November 2026",
    paragraphs: [
      "We collect only the personal data needed to run your education: your name, contact details (email and/or mobile), account and enrolment records, learning progress, assessment results, payment records (processed by our payment gateway — we do not store card details) and enquiry messages.",
      {
        list: [
          "Purpose: to create and secure your account, deliver courses and live classes, issue certificates, process payments, respond to enquiries and send service notifications by email or SMS.",
          "Consent: enquiry forms require your consent to be contacted. Optional analytics cookies load only after you opt in.",
          "Sharing: we share data only with service providers that operate the platform on our behalf (hosting, authentication, payments, video hosting, email/SMS delivery), under appropriate safeguards — never sold.",
          "Retention: data is kept while your account is active and as required by law, then deleted or anonymised.",
          "Your rights: you can access, correct or request deletion of your personal data, and withdraw consent, by contacting us through the Contact page.",
        ],
      },
      "These practices are intended to align with India's Digital Personal Data Protection Act, 2023. Grievance officer contact: [to be added by MES Institute].",
    ],
  },
  {
    id: "refunds",
    title: "Refund Policy",
    updated: "Draft · November 2026",
    paragraphs: [
      "The refund terms that apply to a purchase are the ones shown to you at checkout for that course. Please read them before you pay.",
      {
        list: [
          "Refund requests are made through the Contact page with your order number.",
          "Approved refunds are returned to the original payment method through our payment gateway.",
          "Course access linked to a refunded payment is revoked when the refund is processed.",
        ],
      },
      "Specific refund windows and conditions: [to be defined by MES Institute and shown at checkout].",
    ],
  },
  {
    id: "disclaimer",
    title: "Education Disclaimer",
    updated: "Draft · November 2026",
    paragraphs: [
      "MES Institute is an education provider. We do not provide investment advice, research recommendations, buy or sell calls, tips, portfolio management, or trade execution. Nothing on this website or in our courses is an offer or solicitation to buy or sell any security.",
      "Unless registration documentation is published on this website, MES Institute is not registered with the Securities and Exchange Board of India (SEBI) as an investment adviser or research analyst.",
      "Market examples, charts and Trading Practice Lab data are illustrative or simulated and do not represent real securities or live prices. Past patterns do not guarantee future outcomes.",
      "The IPO Alerts page and IPO alert emails show publicly announced IPO details (dates, price band, lot size, subscription) as supplied by Upstox, for information only. They are not a recommendation to apply for, or avoid, any IPO, and MES Institute does not take IPO applications. Details can change or differ from the exchange: check the offer document and your broker before you decide.",
      "Investments in securities markets are subject to market risks. Read all related documents carefully before investing, and consider consulting a SEBI-registered adviser for advice specific to your circumstances. You remain solely responsible for your own financial decisions.",
    ],
  },
  {
    id: "certificates",
    title: "Certificate Policy",
    updated: "Draft · November 2026",
    paragraphs: [
      "MES Institute issues certificates of completion to learners who meet a course's published completion criteria (lesson progress and, where required, assessments).",
      {
        list: [
          "Certificates recognise completion of an MES Institute course only.",
          "They are not SEBI or NISM certifications, and are not a licence, registration or professional qualification.",
          "Each certificate has a unique number that anyone can verify on the certificate verification page.",
          "Certificates obtained through misuse (for example, shared accounts) may be revoked.",
        ],
      },
    ],
  },
  {
    id: "cookies",
    title: "Cookie Policy",
    updated: "Draft · November 2026",
    paragraphs: [
      "Essential cookies keep you signed in and protect your account. They are always on because the service can't work without them.",
      "Optional analytics and marketing cookies (Google Analytics, Meta Pixel) are loaded only if they are configured and you choose “Allow analytics” in the cookie banner. You can change your choice by clearing this site's data in your browser.",
    ],
  },
];
