import {
  Project,
  Experience,
  Education,
  Achievement,
  Certification,
  SkillCategory,
  LeadershipActivity,
} from "@/types";

export const personalInfo = {
  name: "Ishrat Jahan Rintu",
  legalName: "MST. ISHRAT JAHAN RINTU",
  title: "Software Engineer",
  email: "ishratjahanrintu72@gmail.com",
  github: "ishrat-swe",
  linkedin: "ishrat-jahan-rintu-",
  location: "Dhaka, Bangladesh",
  about:
    "Software Engineer experienced in building scalable web applications with React, Next.js, Node.js, NestJS, and TypeScript. Skilled in database design, hosting, REST APIs, and AI/ML integration. Currently studying AI and Machine Learning at Programming Hero.",
  portfolio: "https://ishrat.me/",
};

export const projects: Project[] = [
  {
    title: "Restaurant Management System",
    description:
      "A restaurant ordering app with separate customer and admin dashboards, card payments through Stripe and order status updates.",
    technologies: [
      "React",
      "React Router",
      "TanStack Query",
      "Tailwind CSS",
      "daisyUI",
      "Node.js",
      "Express.js",
      "MongoDB",
      "Firebase Auth",
      "JWT",
      "Stripe",
      "Recharts",
    ],
    highlights: [
      "Separate customer and admin dashboards",
      "Menu, order and user management for the admin",
      "Card payments with Stripe; each order is marked pending, completed or cancelled",
    ],
    githubLink: "https://github.com/ishrat-swe/food-family-res",
    liveLink: "https://food-family-restaurant.vercel.app/",
  },
  {
    title: "Explore Ease",
    description:
      "A travel planner that uses machine learning to suggest places and estimate how a trip budget splits. A four-person team project, also known as Destination Diary.",
    technologies: [
      "React",
      "React Router",
      "Tailwind CSS",
      "daisyUI",
      "Firebase Auth",
      "Node.js",
      "Express.js",
      "MongoDB",
      "Python",
      "Flask",
      "Scikit-learn",
      "pandas",
      "NumPy",
    ],
    highlights: [
      "Place suggestions from a city, place type, budget and number of days",
      "Budget split estimated with Ridge regression models",
      "Built by a team of four",
    ],
    // The home route crashes while its API is down; the planner route works.
    liveLink: "https://explore-ease-travel.vercel.app/recommend",
  },
  {
    title: "The EchoSphere",
    description:
      "A news web app with email and Google sign-in, password reset and category browsing.",
    technologies: [
      "React",
      "React Router",
      "Tailwind CSS",
      "daisyUI",
      "Firebase Auth",
      "JavaScript",
    ],
    githubLink: "https://github.com/ishrat-swe/EchoSphere",
    liveLink: "https://the-echosphere.web.app",
  },
  {
    title: "Book Vibe",
    description:
      "A React Router based library project where users can browse books, read details, and leave reviews.",
    technologies: ["React", "React Router", "CSS"],
    liveLink: "https://moonlit-llama-366fed.netlify.app/",
  },
  {
    title: "Ratatery Real Estate",
    description:
      "A React Router and Firebase project showcasing real estate properties with login and registration.",
    technologies: ["React", "Firebase", "React Router", "CSS"],
    liveLink: "https://keen-sunflower-c1159d.netlify.app/",
  },
  {
    title: "Craftopia",
    description:
      "A full MERN stack project showcasing JavaScript and modern frontend libraries.",
    technologies: ["MongoDB", "Express", "React", "Node.js"],
    githubLink: "https://github.com/ishrat-swe/Craftopia-MERN-Stack",
  },
  {
    title: "Farrior Homes",
    description:
      "A complex property selling platform with real-time communication and premium workflow features.",
    technologies: [
      "Next.js",
      "NestJS",
      "MongoDB",
      "Socket.IO",
      "RabbitMQ",
      "Stripe",
    ],
    highlights: [
      "Real-time chat system between platform users",
      "Subscription-enabled feature access",
      "Event-driven backend workflows with RabbitMQ",
      "Secure payment integration using Stripe",
    ],
    // farriorhomes.com stopped responding (checked 2026-12-25).
    archiveLink: "https://web.archive.org/web/20260422151918/https://farriorhomes.com/",
    builtAt: "FB International BD",
  },
  {
    title: "OCMP",
    description:
      "Operations and compliance software for UK road transport, connecting driver and vehicle lifecycles, operational documents and role-based workflows.",
    technologies: [
      "Next.js",
      "NestJS",
      "MongoDB",
      "Postman",
      "Role-Based Access Control",
      "Subscription System",
    ],
    highlights: [
      "Managed deeply connected entities: drivers, vehicles, maintenance, repairs, tools, certifications, and operations",
      "Designed multi-role permissions for super admin, transport manager, and standalone users",
      "Built a custom role-based subscription model with a 7-day free trial",
      "Led architecture planning, API development, scenario-based backend testing, and frontend optimization",
    ],
    liveLink: "https://ocmp.co.uk/",
    builtAt: "FB International BD",
  },
  {
    title: "Zilky Wipes",
    description:
      "A wipes selling platform with a full CRM-style management experience where admin controls the complete business workflow from a centralized dashboard.",
    technologies: ["Next.js", "NestJS", "MongoDB", "CRM Dashboard", "Stripe"],
    highlights: [
      "End-to-end admin control across operations",
      "Centralized dashboard for business monitoring",
      "Structured product and customer workflow handling",
    ],
    liveLink: "https://zilky-wipes.vercel.app/",
    builtAt: "FB International BD",
  },
  {
    title: "Prepcart",
    description:
      "A meal-focused platform with AI meal generation and intelligent recommendation capabilities integrated into the user flow.",
    technologies: ["Next.js", "NestJS", "MongoDB", "AI Integration", "OpenAI"],
    highlights: [
      "AI-powered meal generation",
      "Integrated intelligent recommendation flow",
      "Production-ready backend and frontend integration",
    ],
    // prepcart.ca was a parked domain when checked (2026-12-25), so it is not linked.
    builtAt: "FB International BD",
  },
  {
    title: "Renewably Energy",
    description:
      "An insurance-type platform with custom subscription handling and scalable service workflows for energy-related operations.",
    technologies: [
      "Next.js",
      "NestJS",
      "MongoDB",
      "Custom Subscription",
      "Workflow Automation",
    ],
    highlights: [
      "Custom subscription architecture",
      "Business workflow support for insurance-style use cases",
      "Full system expansion in progress",
    ],
    liveLink: "https://renewably.energy/",
    builtAt: "FB International BD",
  },
  {
    title: "Job Portal",
    description:
      "A job platform where seekers apply, employers post openings and review applicants, and an admin approves employers.",
    technologies: ["React", "Node.js", "Express.js", "MongoDB", "JWT"],
    highlights: [
      "Seeker and employer flows, with admin approval of employers",
      "Applications move from pending to accepted or rejected",
      "Passwords hashed with bcrypt; sessions in an httpOnly cookie",
    ],
    githubLink: "https://github.com/ishrat-swe/job-portal",
  },
  {
    title: "Car Doctor",
    description:
      "An automotive service platform with booking workflows, service tracking, and payment processing.",
    technologies: [
      "Next.js",
      "TypeScript",
      "MongoDB",
      "Stripe",
      "Tailwind CSS",
    ],
    highlights: [
      "Service booking and order management",
      "Service history and status tracking",
      "Integrated online payment flow",
    ],
    liveLink: "https://car-doctor-blond.vercel.app/",
  },
  {
    title: "Tetris Game",
    description:
      "A Tetris implementation in Python, drawn with PyOpenGL, with rotation, line clearing, scoring and a next-piece preview.",
    technologies: [
      "Python",
      "PyOpenGL",
      "Game Loop",
      "Collision Handling",
    ],
    highlights: [
      "Keyboard controls and gameplay loop",
      "Line clearing and score tracking",
      "Piece rotation and grid collision logic",
    ],
    // No source link for now (2026-12-25): the repository is under review.
  },
  {
    title: "Brain MRI Segmentation",
    description:
      "Medical image analysis project using a U-Net to segment brain MRI slices.",
    technologies: [
      "Python",
      "TensorFlow",
      "U-Net",
      "OpenCV",
      "Medical Imaging",
    ],
    highlights: [
      "U-Net based segmentation pipeline",
      "Image preprocessing and mask generation",
      "Dice and IoU tracked on validation data",
    ],
    // No source link for now (2026-12-25): the repository is under review.
  },
  {
    title: "Smart Agro-Care Robot",
    description:
      "A precision agriculture robot with soil monitoring, automated irrigation decisions, and remote control.",
    technologies: [
      "Arduino",
      "Sensors",
      "Embedded Systems",
      "Bluetooth",
      "IoT",
    ],
    highlights: [
      "Sensor-driven soil and field monitoring",
      "Automated irrigation behavior",
      "Remote operation through Bluetooth control",
    ],
    liveLink: "https://youtu.be/blr05r-b2kI?si=DhaXwAq79BLahADR",
  },
  {
    title: "Plant Disease Segmentation",
    description:
      "U-Net-based segmentation project to isolate infected regions from plant images for agricultural diagnostics.",
    technologies: [
      "Python",
      "TensorFlow",
      "U-Net",
      "Image Segmentation",
      "Deep Learning",
    ],
    highlights: [
      "Infected-region extraction",
      "Segmentation mask generation pipeline",
      "A baseline U-Net and a feature-fusion variant",
    ],
    // No source link for now (2026-12-25): the repository is under review.
  },
];

export const experiences: Experience[] = [
  {
    role: "Full Stack Developer",
    company: "FB International BD",
    period: "December 2025 – June 2026",
    description: [
      "Built and maintained multiple full-stack applications using React/Next.js and Node.js/NestJS with REST APIs.",
      "Designed robust database architecture for SQL (MySQL/PostgreSQL) and NoSQL (MongoDB) workflows.",
      "Integrated AI-powered features and custom machine learning models into production systems.",
      "Delivered key client projects including Farrior Homes, Zilky Wipes, Prepcart, OCMP, and Renewably Energy.",
    ],
  },
];

export const education: Education[] = [
  {
    degree: "B.Sc. in Computer Science and Engineering",
    institution: "BRAC University",
    period: "2021 – 2025",
    location: "Dhaka, Bangladesh",
    cgpa: "3.50 / 4.00",
    thesis:
      "Developing a Programmable Advanced Machine Vision System for Industrial Product Quality Assurance",
    coursework: [
      "Data Structures",
      "Algorithms",
      "Machine Learning",
      "Image Processing",
      "Database Systems",
      "System Analysis and Design",
      "Microprocessor",
      "Computer Architecture",
    ],
  },
  {
    degree: "Higher Secondary School Certificate",
    institution: "BIAM Model School and College",
    period: "2018 – 2020",
    location: "Bogura, Bangladesh",
    result: "GPA: 5.00 (Science)",
  },
  {
    degree: "Secondary School Certificate",
    institution: "BIAM Model School and College",
    period: "2016 – 2018",
    location: "Bogura, Bangladesh",
    result: "GPA: 5.00 (Science)",
  },
];

export const achievements: Achievement[] = [
  {
    title: "NDAC 2025 - Data Visionary Award",
    description:
      "Received national-level recognition in NDAC 2025 for data analytics and innovation impact.",
  },
  {
    title: "Inter-University Programming Contest Participant",
    description:
      "Participated in competitive programming contests across universities to strengthen algorithmic problem-solving.",
  },
  {
    title: "Chemistry Olympiad - National Qualifier",
    description:
      "Qualified at the national level through strong performance in regional and national chemistry olympiad evaluations.",
  },
];

export const ongoingCourses = [
  {
    title: "AI & Machine Learning",
    provider: "Programming Hero",
    status: "In progress",
  },
];

export const certifications: Certification[] = [
  {
    title: "MERN Stack Certification",
    issuer: "Programming Hero",
    year: "2024",
  },
  {
    title: "NDAC 2025: Data Visionary Award",
    issuer: "National Level",
    year: "2025",
  },
  {
    title: "CSS & JavaScript Certification",
    issuer: "Udemy",
    year: "2024",
  },
  {
    title: "Digital Marketer Certification",
    issuer: "SR DreamIT",
    year: "2024",
  },
];

export const skills: SkillCategory[] = [
  {
    name: "Programming Languages",
    skills: ["JavaScript", "TypeScript", "Python", "Java"],
  },
  {
    name: "Frontend",
    skills: ["React", "Next.js", "Angular", "HTML", "CSS", "Tailwind CSS"],
  },
  {
    name: "Backend",
    skills: ["Node.js", "Express.js", "NestJS"],
  },
  {
    name: "Database",
    skills: ["MongoDB", "MySQL", "PostgreSQL"],
  },
  {
    name: "AI / ML",
    skills: ["TensorFlow", "PyTorch", "Scikit-learn", "OpenAI", "U-Net"],
  },
  {
    name: "Tools",
    skills: [
      "Git",
      "Docker",
      "Postman",
      "Jira",
      "Selenium",
      "Coolify",
      "Moon Modeler",
    ],
  },
  {
    name: "Soft Skills",
    skills: ["Problem Solving", "Teamwork", "Critical Thinking"],
  },
];

export const languages = [
  { name: "English", level: "Fluent" },
  { name: "Bangla", level: "Fluent" },
  { name: "Hindi", level: "Intermediate" },
];

export const leadershipActivities: LeadershipActivity[] = [
  {
    role: "Senior Executive - IT",
    organization: "BUEDF, BRAC University",
    period: "2021 – 2025",
    description:
      "Led technical initiatives and supported IT operations for university entrepreneurship events and programs.",
  },
  {
    role: "Rover Scout Member",
    organization: "Bangladesh Scouts",
    period: "2017 – 2020",
    description:
      "Participated in volunteer events, flood relief activities, and community service programs.",
  },
];
