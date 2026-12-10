export type Faq = { q: string; a: string; links?: { label: string; href: string }[] };
export type FaqGroup = { id: string; title: string; items: Faq[] };

export const FAQ_GROUPS: FaqGroup[] = [
  {
    id: "accounts",
    title: "Accounts & login",
    items: [
      {
        q: "How do I create a student account?",
        a: "Choose “Create an account” and register with your email address. Your account is created immediately. Creating an account does not by itself give access to paid courses — access is granted after enrolment (and, for paid courses, after the payment is verified).",
        links: [{ label: "Create an account", href: "/register" }],
      },
      {
        q: "Can I sign in with my mobile number?",
        a: "Mobile OTP sign-in is supported by the platform and is switched on once our SMS provider is configured. Until then, please sign in with your email address.",
      },
      {
        q: "I forgot my password. What should I do?",
        a: "Use “Forgot password” on the login page. We'll email you a secure link to set a new password. For your security, the link expires after a short time.",
        links: [{ label: "Reset password", href: "/forgot-password" }],
      },
      {
        q: "Can I share my account with someone else?",
        a: "No. Accounts are personal. Lessons, assessments and certificates are tied to one learner, and sharing access may lead to the account being suspended.",
      },
    ],
  },
  {
    id: "courses",
    title: "Courses & delivery modes",
    items: [
      {
        q: "What do Live, Recorded and Hybrid mean?",
        a: "Live courses run as scheduled sessions with an instructor and a batch. Recorded courses are self-paced video lessons you can resume anytime during your access period. Hybrid courses combine both: recorded lessons for the foundations and live sessions for discussion and practice. Every course page states its delivery mode.",
      },
      {
        q: "Do I need any prior market experience?",
        a: "Our flagship 30-Day Practical Stock Market Bootcamp starts from market basics. Any eligibility conditions for a course are listed on its course page before you enrol.",
        links: [{ label: "View courses", href: "/courses" }],
      },
      {
        q: "How long do I keep access to a course?",
        a: "The access period is shown on each course page. Where it isn't fixed yet, it is confirmed to you at enrolment, before you pay.",
      },
      {
        q: "How do I join a live class?",
        a: "Once your batch seat is confirmed, upcoming sessions and their join links appear in your Student Academy under Live Classes. Attendance is recorded for each session.",
      },
    ],
  },
  {
    id: "payments",
    title: "Payments & refunds",
    items: [
      {
        q: "How do I pay for a course?",
        a: "Paid courses are paid online through our payment gateway. Your course access is activated only after the payment has been verified — you'll see it in your Student Academy.",
      },
      {
        q: "What is the refund policy?",
        a: "The refund terms that apply are the ones shown to you at checkout for that course, and they are summarised in our Refund Policy. If you have a question about a specific payment, contact us with your order number.",
        links: [{ label: "Refund Policy", href: "/legal#refunds" }],
      },
      {
        q: "My payment went through but I don't see my course.",
        a: "Verification usually completes within moments. If your course hasn't appeared, refresh your Academy. If it still doesn't show, contact us with your order number and we'll check the payment status.",
        links: [{ label: "Contact us", href: "/contact" }],
      },
    ],
  },
  {
    id: "certificates",
    title: "Certificates",
    items: [
      {
        q: "Do I get a certificate?",
        a: "Yes — when you meet the completion criteria for a course (lesson progress and any required assessments), you can claim an MES Institute certificate of completion from your Academy.",
      },
      {
        q: "Is the certificate a SEBI or NISM certification?",
        a: "No. MES Institute certificates recognise completion of an MES Institute course. They are not SEBI or NISM certifications and are not a licence or registration of any kind.",
      },
      {
        q: "Can an employer verify my certificate?",
        a: "Yes. Each certificate carries a unique number that anyone can check on our certificate verification page.",
        links: [{ label: "Verify a certificate", href: "/verify-certificate" }],
      },
    ],
  },
  {
    id: "lab",
    title: "Trading Practice Lab",
    items: [
      {
        q: "Is the Trading Lab connected to a real market?",
        a: "No. The Lab uses simulated price data generated for education. It does not show live prices, does not connect to any broker and never places real orders.",
        links: [{ label: "Open the Lab", href: "/trading-lab/practice-lab" }],
      },
      {
        q: "Can I practise placing trades?",
        a: "The current Lab focuses on reading charts, indicators and patterns with practice exercises. A fuller practice simulator with virtual portfolios is planned for a later release.",
      },
    ],
  },
  {
    id: "advice",
    title: "Education vs advice",
    items: [
      {
        q: "Will you tell me which stocks to buy?",
        a: "No. MES Institute is an education institute. We teach how markets work and how to analyse them; we do not give buy or sell recommendations, tips, research calls or portfolio advice.",
      },
      {
        q: "Do your courses guarantee profits?",
        a: "No. Nobody can guarantee profits in the securities market, and we never make that claim. Investing and trading involve risk, including the loss of capital.",
      },
    ],
  },
  {
    id: "support",
    title: "Support",
    items: [
      {
        q: "How do I get help?",
        a: "Send us a message through the Contact & Enquiry form and our team will respond by email or phone. Enrolled students also receive course updates by email and SMS, and can raise questions with instructors during live sessions.",
        links: [{ label: "Contact & Enquiry", href: "/contact" }],
      },
    ],
  },
];
