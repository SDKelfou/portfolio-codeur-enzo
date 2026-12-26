import type { Dict } from "./fr";

const en: Dict = {
  meta: {
    title: "Website design for small businesses from 799 € | Enzo",
    description: "Custom websites for shops, craftspeople and freelancers: fast, clear and ready in 1 to 3 weeks. From 799 €, with a free quote within 48 hours.",
    locale: "en_GB",
  },
  pages: {
    work: {
      title: "Website examples: restaurant, salon, online shop | Enzo",
      description: "15 websites to visit on computer and phone: restaurant, butcher, hair salon, shop, pool builder. One real client, one software product and 13 demos.",
    },
    contact: {
      title: "Free website quote within 48 hours | Enzo",
      description: "Describe your project in a few lines: a personal reply within 48 hours, with a free quote.",
    },
    method: {
      title: "Process | Enzo, web developer",
      description: "How your website gets made: one conversation, 1 to 3 weeks of building, a guided launch. Plus what to prepare.",
    },
    pricing: {
      title: "Website prices: clear rates from 799 € | Enzo",
      description: "How much does a website cost? Essential from 799 €, custom design from 990 €, online shop on quote. Hosting and domain name: 30 €/month.",
    },
    notFound: { title: "Page not found | enzo.dev", description: "This page does not exist." },
  },
  home: {
    methodLink: "See the full process",
    pricingLink: "See all pricing",
    pricingLead: "Three plans, prices shown upfront. The quote is free.",
  },
  skip: "Skip to content",
  nav: {
    why: "Why",
    faq: "Questions",
    homeLabel: "enzo.dev, home",
    home: "Home",
    work: "Work",
    method: "Process",
    pricing: "Pricing",
    contact: "Contact",
    cta: "Free quote",
    menu: "Menu",
    openMenu: "Open the menu",
    closeMenu: "Close the menu",
    language: "Language",
    toLight: "Switch to light theme",
    toDark: "Switch to dark theme",
    themeLight: "Light",
    themeDark: "Dark",
  },
  tryit: {
    "lead": "Type your business name and its website appears.",
    "job": "Your trade",
    "nav": [
      "Home",
      "Book",
      "Find us"
    ],
    "jobs": [
      {
        "name": "Restaurant",
        "verb": "Book",
        "act": "Book a table",
        "line": "Market cooking, lunch and dinner.",
        "items": [
          "Fish of the day",
          "Sharing plates",
          "Brunch"
        ]
      },
      {
        "name": "Hairdresser",
        "verb": "Book",
        "act": "Book an appointment",
        "line": "Cut, colour, and all the time it takes.",
        "items": [
          "Cut",
          "Updo",
          "Curls"
        ]
      },
      {
        "name": "Butcher",
        "verb": "Order",
        "act": "Order for tomorrow",
        "line": "Carefully chosen meat, cut in front of you.",
        "items": [
          "Rib steak",
          "Sirloin",
          "Skewers"
        ]
      },
      {
        "name": "Greengrocer",
        "verb": "Order",
        "act": "Prepare my basket",
        "line": "Picked yesterday, at yours today.",
        "items": [
          "Strawberries",
          "Tomatoes",
          "Carrots"
        ]
      }
    ],
    "cta": "I want mine",
    "note": "A preview. Yours will be designed for you, with your photos.",
    "ask": "Hello, I would like a website for {x}.",
    "see": "See the code",
    "hide": "Hide the code",
    "map": {
      "walk": "on foot",
      "from": "Starting point",
      "move": "Move the starting point",
      "off": "The map could not load."
    },
    "book": {
      "day": "Day",
      "hour": "Time",
      "done": "It's booked.",
      "hint": "Demo: nothing is sent."
    }
  },
  viewer: {
    close: "Close",
    desk: "Computer",
    phone: "Phone",
    want: "I want mine",
    like: "I'd like a website in the spirit of your example “{x}”.",
    open: "Try it",
  },
  withdraw: {
    link: "Withdraw from contract",
    title: "Withdraw from the contract.",
    sub: "If you are a consumer, you have 14 days to change your mind, without giving a reason.",
    name: "Your name",
    email: "Your email",
    ref: "Order or quote number",
    refHint: "For example C-00012, in your confirmation email.",
    next: "Check my request",
    check: "Is everything correct?",
    statement: "I withdraw from contract {x}.",
    confirm: "Confirm withdrawal",
    edit: "Edit",
    okT: "It's recorded.",
    okS: "Your withdrawal was received on {x}.",
    mailed: "An acknowledgement is being sent to {x}.",
    keep: "Keep a screenshot of this page as proof.",
    err: "Check the three fields, then try again.",
    mail: "Write my withdrawal by email",
  },
  pay: {
    find: "Show my quote",
    quoteNo: "The number starts with D-. It is in your quote email.",
    unknown: "This quote number doesn't exist. Check it, or write to me.",
    closed: "This quote is no longer valid. Write to me and I'll make a new one.",
    already: "Already paid. You won't be charged twice.",
    until: "Valid until {x}",
    test: "Test mode: no card is charged.",
    order: "Order {x}",
    processing: "Your payment is being confirmed. I'll write to you as soon as it's done.",
    failed: "This payment didn't go through. You can try again.",
    retry: "Try again",
    unsure: "I can't check your payment right now. Please don't pay twice: reload the page, or write to me.",
    refunded: "This order has been refunded.",
    slow: "Too many attempts. Please wait a few minutes.",
    title: "Reserve your website.",
    sub: "A deposit today, the rest when it's ready.",
    quote: "I already have a quote",
    ref: "Quote number",
    amount: "Amount to pay",
    today: "Today",
    later: "On delivery",
    rest: "based on the final price",
    accept: "I accept the terms of sale",
    pay: "Pay {x}",
    mail: "Get my payment link",
    mailInfo: "Your email opens, already written. I reply with a secure payment link.",
    mailBody: "I'd like to pay {x} for: {y}. Could you send me the payment link?",
    next: [
      "I write to you within 48 hours.",
      "We agree on the content and the final price.",
      "I build your website, you pay the balance on delivery."
    ],
    secure: "Bank card, on Stripe's secure page. I never see your number.",
    collected: "Payment collected by Impérial Boutique on Enzo's behalf.",
    doneT: "It's reserved.",
    doneS: "I've received your payment of {x}. I'll write to you within 48 hours.",
    wait: "Checking your payment…",
    err: "The payment page couldn't open. Nothing was charged. Try again, or write to me.",
    care: "Hosting and domain: €30 a month, paid separately.",
    book: "Reserve with {x}",
    split: "{x} today, the rest on delivery",
    first: "Ask for a free quote first",
    withdraw: "Private clients: 14 days to change your mind.",
    meta: "Pay online"
  },
  simple: {
    title: "Getting a website is simple.",
    sub: "You tell me about your business. I take care of the rest.",
    before: "Your idea",
    after: "Your website",
    drag: "Drag me",
    sk: [
      "My café",
      "dish of the day,",
      "homemade",
      "the prices",
      "a nice photo",
      "book"
    ],
    stepsT: "You, me, three steps.",
    steps: [
      [
        "You tell me",
        "Your trade, your wishes, a few photos."
      ],
      [
        "I build",
        "1 to 3 weeks. You look, we adjust."
      ],
      [
        "You're online",
        "Customers find you. I stay reachable."
      ]
    ],
    chat: [
      "Hello, I run a café. I need a website.",
      "With pleasure. Do you have two or three photos?",
      "Yes, I'll send them over!"
    ],
    notif: [
      "New booking",
      "2 people, tonight at 8 pm"
    ],
    workT: "Tap one, step inside.",
    workS: "One real client, and imagined businesses.",
    prev: "Previous",
    next: "Next",
    needT: "What should your website do?",
    needs: [
      "Present my business",
      "Stand out",
      "Sell or take bookings online"
    ],
    careQ: "I can handle the technical side too",
    careS: "Web address, hosting, updates.",
    startT: "Shall we start?",
    startS: "Tap your trade.",
    trades: [
      "Restaurant, café",
      "Hair, beauty",
      "Shop",
      "Craftsperson",
      "Health, wellness",
      "Other"
    ],
    q2: "What do you want your website to do?",
    goals: [
      "Help people find me",
      "Show my work",
      "Take bookings",
      "Sell online",
      "Replace my old website"
    ],
    q3: "Who do I reply to?",
    optional: "optional",
    back: "Back",
    cont: "Continue",
    seeIncl: "What's included"
  },
  hero: {
    name: "Enzo",
    role: "Web developer",
    title: "Websites that bring you customers.",
    sub: "For shops, craftspeople and freelancers. I design, code and launch your website, from start to finish.",
    scene: ["Scattered ideas…", "…sorted into a clear website."],
    building: "Building the site",
    scrollHint: "Scroll",
    lead: "I design and code fast, custom, search-friendly websites for shops, craftspeople and the self-employed. From the first idea to going live, I take care of everything.",
    price: "From 799 € · ready in 1 to 3 weeks",
    cta: "Request a free quote",
    ctaWork: "See my work",
    by: "By Enzo, independent web developer",
    loaded: "Page loaded in",
    measuring: "measuring…",
    based: "France · remote",
    reply: "Reply within 48 h",
    scroll: "Scroll: your website is being built",
  },
  why: {
    title: "A website is a salesperson that never sleeps.",
    intro: "Before they walk through your door or call you, your customers look for you online. What they find there, or fail to find, often decides for them.",
    noSite: {
      title: "Don't have a website yet?",
      text: "This is the right moment to start on solid foundations. Your customers find you, check your opening hours and prices, then get in touch.",
      points: ["Visible on Google and Google Maps", "A professional image from the first glance", "Calls, bookings and sales, even on Sundays"],
      cta: "Create my website",
    },
    hasSite: {
      title: "Already have a website?",
      text: "I analyse what is holding back your sales: slowness, unclear copy, security, search ranking. Then I fix it, or propose a redesign if that is more relevant.",
      points: ["Full audit: speed, search ranking, conversion", "Security review: HTTPS, updates, common vulnerabilities", "Targeted fixes or complete redesign"],
      cta: "Request an audit",
    },
  },
  work: {
    ringHint: "Drag to browse · click to open",
    ringMockup: "Mockup",
    real: "Real projects",
    demos: "Example sites",
    demosLead: "These businesses don't exist, but their websites really work. Step in like a customer.",
    filterAll: "All",
    lead: "One real client, one in-house software and thirteen demos. Every project is labelled for what it is.",
    legendLabel: "Label legend",
    kinds: {"client": "Real client", "soft": "In-house software", "demo": "Demo · fictional business"},
    roleLabel: "My role",
    gainLabel: "For the client",
    preview: "preview",
    mockup: "Mock-up · not sold yet",
    pizza: { type: "Business website · pizzeria", text: "Traditional takeaway pizzeria in Saint-Paul-Trois-Châteaux: full menu, opening hours, reviews and one-tap phone ordering." },
    inProgress: "Work in progress",
    leos: { type: "Business website · export training", text: "Website for a France–Germany export trainer and consultant: tailored training, method, reviews and booking for a free first call. Available in six languages.", role: "Design, code, 6 languages, launch", gain: "An offer understood in seconds and a free call to book." },
    title: "Work",
    intro: "Websites made for real businesses, software developed from A to Z and a few examples. Feel free to browse them as a customer would.",
    visit: "Visit the website",
    visitExample: "Visit the example",
    example: "Fictional example",
    tech: "Technologies",
    all: "All work",
    items: [
      {
        type: "Windows software",
        text: "Software designed and built by me to optimise a Windows PC: cleaning, monitoring, drivers, privacy and local AI.",
        role: "Designed and built from scratch",
        gain: "One tool to clean, monitor and tune a Windows PC.",
      },
      {
        type: "Showcase website · café-bar",
        text: "An imaginary village café-bar: the page changes with the time of day, coffee in the morning, today's special at noon, drinks in the evening. Full menu and terrace table booking.",
        role: "Art direction and code",
        gain: "Menu, opening hours and call button visible right away.",
      },
      {
        type: "Showcase site · hair salon",
        text: "An imaginary hair salon: a sweeping eclipse as the page opens, prices readable at a glance, and a booking where the moon fills up at every step.",
        role: "Art direction and code",
        gain: "Service, day, time: booking takes three clicks.",
      },
      {
        type: "E-commerce · drinks · 3D",
        text: "An imaginary soda brand with a real-time 3D can: it spins, changes flavour as you scroll and drips with condensation.",
        role: "Art direction, WebGL 3D and code",
        gain: "The product in 3D at the heart of the page makes people want it.",
      },
      {
        type: "E-commerce · clothing · 3D",
        text: "An imaginary clothing brand: a 3D t-shirt worn by an invisible mannequin, that you can spin and recolour.",
        role: "Art direction, WebGL 3D and code",
        gain: "See the piece from every angle, in every colour, before buying.",
      },
      {
        type: "Showcase site · butcher",
        text: "Village butcher: the counter in photos, a chalk-drawn beef chart with a dish idea for every cut, and online ordering with a receipt and pickup time.",
        role: "Art direction, illustration, code",
        gain: "Customers pick their cut and book their box without calling.",
      },
      {
        type: "Showcase site · greengrocer",
        text: "Neighbourhood greengrocer: large market photos, what's in season month by month, growers listed by distance, and a shop that tells you when something is out of season.",
        role: "Illustration, design, code",
        gain: "You see what's in season and book a basket in two clicks.",
      },
      {
        type: "Showcase site · pool builder",
        text: "Pool builder: real 3D water that ripples under your finger, and a simulator that draws the pool and prices the project live by shape, size and options.",
        role: "WebGL water shader, simulator, code",
        gain: "A credible price in 30 seconds, and quote requests that arrive pre-qualified.",
      },
      {
        type: "Showcase site · watchmaking",
        text: "A luxury watch in real 3D: fluted bezel and guilloché dial, an exploded view of the parts as you scroll, the movement seen through the caseback, and switches between two editions, rose gold or black steel.",
        role: "3D model, WebGL, art direction",
        gain: "The product handles like it would in store, before the appointment.",
      },
      {
        type: "Local radio",
        text: "Community radio: real sound generated in the browser, a needle you slide from station to station, and a page whose sky goes from morning to night with the schedule.",
        role: "Audio synthesis, design, code",
        gain: "You listen before you read, and you know what's on right now.",
      },
      {
        type: "Gallery · exhibition",
        text: "An imaginary show of ten public-domain paintings: you walk along the wall as in a museum, look through a magnifier, compare their true sizes and choose the picture on your ticket.",
        role: "Art direction, layout, code",
        gain: "An exhibition that makes you want to book, with every image source credited.",
      },
      {
        type: "Climbing gym",
        text: "Climbing gym: a rope runs down the page from hold to hold, a wall whose routes light up when touched, prices in large type and a trial session to book online.",
        role: "Animated illustration, design, code",
        gain: "In ten seconds you know which route suits you and what the first session costs.",
      },
      {
        type: "E-commerce · catalogue · furniture",
        text: "Colourful furniture and homeware shop: 81 products in seven departments, colour and price filters, instant search, product pages, favourites and cart.",
        role: "Art direction, catalogue, design, code",
        gain: "Shoppers quickly find what they like and fill the cart without leaving the page.",
      },
      {
        type: "Travel agency",
        text: "A travel agency seen from the window seat: a whole day flies by as the page opens, then six destinations in real 3D you can fly over freely, by mouse or by touch.",
        role: "3D engine, design, code",
        gain: "You visit the place before booking, and the price follows the city and month you pick.",
      },
    ],
  },
  method: {
    specTitle: "Under the hood of this site",
    specs: ["React 19 + Vite", "Custom-written WebGL2 3D", "7 languages, prerendered pages", "No advertising cookies"],
    title: "How we work together",
    intro: "Three steps, and a single point of contact from start to finish.",
    steps: [
      {
        when: "Day 1",
        title: "We talk",
        text: "You tell me about your business, your customers and your goals. I send you a clear quote, without jargon.",
      },
      {
        when: "1 to 3 weeks",
        title: "I build",
        text: "Design, copy, animations: I build your custom website, with regular check-ins so we can adjust together.",
      },
      {
        when: "Going live",
        title: "We launch",
        text: "Testing on mobile and desktop, speed optimisation, going live. You get a website ready to attract customers.",
      },
    ],
  },
  offers: {
    noteLabel: "What does “on quote” mean?",
    title: "Pricing",
    intro: "Clear starting prices. Every project is different: the quote is adjusted to your real needs.",
    from: "from",
    popular: "Recommended",
    onQuote: "On quote",
    cta: "Choose this plan",
    pay: "Book and pay online",
    note: "“On quote” doesn't mean more expensive: depending on your needs, the price can be lower or higher. To go below 799 € with a shorter business website, I need your style already defined: the fonts, colours and shapes you like, as a PDF or in any other form. Without it, that work is art direction, included from the offer of the same name.",
    items: [
      {
        name: "Essential",
        price: "799 €",
        text: "A professional, clear and fast business website, so customers can find and contact you easily. Fewer pages? The price can be lower, provided you supply your brand guidelines.",
        features: [
          "One-page site or up to 5 sections",
          "Works on mobile, tablet and desktop",
          "Basic Google search optimisation",
          "Contact form or contact buttons",
          "Guided launch",
        ],
      },
      {
        name: "Art direction",
        price: "990 €",
        text: "A unique visual identity and carefully crafted animations, for a website that truly looks like you.",
        features: [
          "Complete art direction",
          "Animations and micro-interactions",
          "Multi-page website",
          "Copy optimised to convert",
          "Everything in Essential",
        ],
      },
      {
        name: "Full build",
        price: "",
        text: "An app, a custom tool, a shop or an interactive experience: we build your project from start to finish.",
        features: [
          "Custom specifications",
          "Tailor-made features",
          "Online payment, bookings…",
          "End-to-end support",
        ],
      },
    ],
  },
  care: {
    label: "Optional",
    name: "Peace of Mind plan",
    price: "30 €",
    period: "/ month",
    text: "I take care of all the technical side so your website stays online, fast and secure. You focus on your business.",
    features: [
      "Standard domain name in your name (.fr, .com…, up to 20 € a year): it legally belongs to you",
      "Fast, secure hosting (HTTPS)",
      "SSL certificate and security updates",
      "Backups of your website",
      "A single point of contact if anything goes wrong",
    ],
    cta: "Add to my request",
  },
  about: {
    title: "One developer, not an agency.",
    quote: "No recycled templates: every website starts from your trade, your customers and what sets you apart.",
    text: "My name is Enzo. I develop custom websites and tools, I reply personally to every message and I remain available after launch. Do you have a project, even a vague one? Let's talk.",
    howTitle: "How I work",
    how: [
      "You talk directly to the person who codes your website.",
      "I reply within 48 h, without jargon.",
      "If you wish, I also take care of hosting, your domain name and updates.",
    ],
    skillsTitle: "What I do",
    skills: [
      "Custom showcase websites",
      "Art direction and animations",
      "Speed and Google search optimisation",
      "Online payment, bookings",
      "Custom software and tools",
    ],
  },
  faq: {
    all: "All questions",
    title: "Frequently asked questions",
    items: [
      {
        q: "Is the domain name always included?",
        a: "With the Peace of Mind plan, a standard domain name (.fr, .com…) up to 20 € a year is included. For a more expensive premium domain, only the difference is invoiced, with your agreement.",
      },
      {
        q: "Can someone copy my website while it is being created?",
        a: "No. Until it is published, your website stays private and password-protected: only you and I have access.",
      },
      {
        q: "What is “vibe coding”?",
        a: "It's a way of building software with the help of AI tools: I describe precisely what I want, the AI helps me write the code faster, and I review, test and fix every line myself. The result: a custom website, delivered faster and at a more affordable price, without cutting corners on quality.",
      },
      {
        q: "How long does it take to build my website?",
        a: "Usually 1 to 3 weeks for an Essential site, depending on how quickly we exchange and how fast the content (copy, photos) comes in. Projects on quote get a schedule we define together.",
      },
      {
        q: "How does payment work?",
        a: "A deposit is requested when the project starts, and the balance on delivery. You can pay securely online by card, or by bank transfer.",
      },
      {
        q: "My project is small: can it cost less than 799 €?",
        a: "Yes. Ask for a quote: if your need is simple (a single page, an update, a light redesign), the price can be lower than the Essential offer.",
      },
      {
        q: "I don't have any copy or photos. Is that a problem?",
        a: "Not at all. I help you write clear copy and I can use royalty-free images suited to your business.",
      },
      {
        q: "Will I be able to change my website after delivery?",
        a: "Yes. Changes requested during the project are included, and I remain available afterwards for updates and maintenance.",
      },
      {
        q: "Do you work remotely?",
        a: "Yes, everything is done remotely (email, video calls). I can work with clients anywhere in France and Europe.",
      },
      {
        q: "Does the domain name belong to me?",
        a: "Yes. With the Peace of Mind plan, the domain name is registered in your name: it legally belongs to you. I only take care of the technical side (hosting, security, updates).",
      },
    ],
  },
  mockups: {
    "link": "Mockups",
    "title": "Before I code, I show you.",
    "intro": "For every project I prepare mockups: your site on desktop, tablet and phone. You look, you comment, we adjust. I only start coding once you have approved.",
    "items": [
      [
        "Before",
        "The original site, to start from what exists."
      ],
      [
        "New site",
        "The proposed version: same identity, clearer journey."
      ],
      [
        "Dark mode",
        "Every screen checked in light and dark."
      ],
      [
        "6 languages",
        "The translated versions and legal notices, before going live."
      ]
    ],
    "note": "Real mockups prepared for LEOS Export Consulting.",
    "offer": "For your project, I prepare the same kind of mockup, from every angle, before writing a line of code.",
    "cta": "Ask for a mockup",
    "alt": "LEOS Export Consulting mockup"
  },
  prep: {
    title: "What I need to build your website",
    intro: "For a website to go online legally, some information is mandatory. Please prepare it before we talk: you will save time, and your website will be compliant from day one.",
    link: "What I need to get started",
    groups: [
      {
        title: "Your business",
        items: [
          "Name or company name, and legal form (sole trader, limited company, etc.)",
          "SIREN or SIRET number (French business identifiers)",
          "Address of your registered office or premises",
          "RCS or RM registration number, if you are registered",
          "Share capital, for a company",
          "Intra-EU VAT number, if you are subject to VAT",
        ],
      },
      {
        title: "Your contact details and responsibilities",
        items: [
          "Contact email and phone number",
          "Name of the publication director (often yourself)",
          "Regulated profession: professional body, registration number, professional insurance",
          "Sales to consumers: a consumer mediator",
        ],
      },
      {
        title: "If you sell or take bookings",
        items: [
          "Your general terms and conditions of sale",
          "Your payment, delivery and withdrawal terms",
          "Your up-to-date prices",
        ],
      },
      {
        title: "Your website content",
        items: [
        "For a price below the Essential offer: your brand guidelines (fonts, colours, shapes you like), as a PDF or in any other form",
          "Your logo, if you have one",
          "Your photos (otherwise, I use royalty-free images)",
          "Your opening hours, prices, address and directions",
          "Your social networks and customer reviews",
          "Your domain name, if you already have one",
        ],
      },
    ],
    setup: "Based on this information, I set up the legal pages (legal notice, privacy policy, cookies) and the consent banner.",
    riskTitle: "Why it matters",
    risks: [
      "Missing or incomplete legal notices: up to 75,000 € in fines and one year of imprisonment for an individual, up to 375,000 € in fines for a company (French Digital Economy Act, LCEN).",
      "Missing mandatory information for sales to consumers (terms and conditions, mediator, etc.): up to 3,000 € in administrative fines for an individual and 15,000 € for a company (French Consumer Code).",
      "Poorly managed personal data or cookies: penalties from the CNIL (the French data protection authority), up to 20 million euros or 4% of worldwide turnover (GDPR).",
    ],
    disclaimer: "The legal information published on your website is provided by you and is your responsibility as the website publisher. I point out here the mandatory items and the risks involved; if the information provided is missing or inaccurate, I cannot be held liable.",
  },
  contact: {
    title: "Let's talk about your project.",
    text: "Describe your project in a few lines. I will reply to you personally within 48 h, with a free quote.",
    copy: "Copy the address",
    copied: "Address copied!",
    subject: "Quote request",
  },
  form: {
    contact: "Your email or phone",
    contactErr: "Enter your name, and a valid email or phone number.",
    now: "Send my request",
    okT: "It's sent.",
    okS: "Your request is saved. I'll reply within 48 hours.",
    fail: "It didn't send. Your text is kept: try again, or use your email.",
    stored: "Your answers are only used to reply to you.",
    title: "Prepare your request in 1 minute",
    intro: "Fill in these few fields: your email is written for you, all that is left is to send it.",
    name: "Your name",
    namePh: "Jane Smith",
    business: "Your business",
    businessPh: "Bakery, coach, craftsperson…",
    offer: "Plan you are interested in",
    offerUnsure: "I don't know yet",
    care: "Add hosting + domain name (30 €/month)",
    deadline: "By when?",
    deadlines: ["As soon as possible", "Within the month", "In 2 to 3 months", "No rush"],
    message: "Your project in a few words",
    messagePh: "I would like a website to present my services and receive appointment requests…",
    send: "Open my email, ready to send",
    webmail: "Do you use webmail?",
    copy: "Copy the message",
    copied: "Message copied!",
    opened: "Your email app is opening with the message ready. All that is left is to click Send.",
    required: "Describe your project in a few words to continue.",
    privacy: "Nothing is stored on this site: the message simply opens in your email app.",
    hello: "Hello Enzo,",
    bye: "Thank you and speak soon,",
    yes: "Yes",
    no: "No",
    careLabel: "Hosting + domain",
  },
  endCta: { text: "Got a project in mind?", button: "Request a free quote" },
  footer: {
    tagline: "Fast, custom websites.",
    made: "Designed and hand-coded by Enzo.",
    legal: "Legal notice",
    privacy: "Privacy",
    terms: "Terms of sale",
    cookies: "Manage cookies",
    top: "Back to top",
  },
  cookies: {
    title: "Your privacy matters",
    text: "I only use cookies that are essential for the site to work and, if you accept, anonymous audience measurement to improve it.",
    accept: "Accept all",
    reject: "Reject all",
    customize: "Customise",
    save: "Save my choices",
    necessary: "Essential",
    necessaryDesc: "Remember your language, your theme and your cookie choices. Always on.",
    analytics: "Audience measurement",
    analyticsDesc: "Anonymous visit statistics (Vercel Analytics), with no advertising and no resale of data.",
    more: "Learn more",
  },
  notFound: {
    title: "This page doesn't exist (yet).",
    text: "The link may be broken, or the page may have moved. Head back to the home page to get back on track.",
    back: "Back to home",
  },
  legalPage: {
    back: "Back to home",
    updated: "Last updated: 25 November 2026",
    fallback: "The French version of this page prevails in case of discrepancy.",
  },
};

export default en;
