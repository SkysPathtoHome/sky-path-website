export const siteConfig = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://skyspath.com",
  orgName: "Sky's Path to Home",
  tagline: "Every Dog Deserves a Safe Path Home",
  shortDescription:
    "Sky's Path to Home is a Montana nonprofit, foster based dog rescue located near Joliet. We serve communities throughout Montana while also helping dogs in need across the United States. Through our foster network, we provide rescued dogs with safety, veterinary care, rehabilitation, stability, and the time they need to prepare for adoption into loving, permanent homes.",
  // Search-result title/description for the homepage. Kept separate from the
  // tagline and shortDescription (which are on-page copy) so search snippets
  // can lead with what people actually type: Montana dog rescue / adoption.
  seoTitle: "Sky's Path to Home | Montana Nonprofit Dog Rescue",
  seoDescription:
    "Sky's Path to Home is a Montana nonprofit, foster based dog rescue located near Joliet. We serve communities throughout Montana while also helping dogs in need across the United States.",
  missionStatement:
    "To rescue dogs that have been abused, have medical issues, are elderly, or are on the euthanasia list. We rehabilitate, foster, and provide veterinary care to prepare each dog to be adopted into a loving family.",
  visionStatement:
    "A community where every dog has a safe path from uncertainty to a permanent, loving home.",
  nonprofitStatus:
    "Sky's Path to Home is a federally recognized 501(c)(3) nonprofit organization. Donations made to Sky's Path to Home are tax-deductible.",
  ein: "42-4149525",
  emergencyDisclaimer:
    "Sky's Path to Home is not an emergency veterinary clinic or animal-control agency. For an immediate medical emergency, contact a veterinarian. For an immediate public-safety concern, contact the appropriate local authority.",
  serviceArea: "Joliet, Billings, Stillwater County, and surrounding Montana communities",
  // Home base as published on the rescue's social profiles. Search engines
  // match the town people type, so it must appear on the site itself.
  homeTown: "Joliet, Montana",
  contactEmail: "contact_us@skyspath.com",
  contactPhone: "406-997-2097",
  donationUrl: process.env.NEXT_PUBLIC_DONATION_URL || "",
  // PayPal hosted-button identifiers. Both are public by design -- they ship
  // in the page source on every PayPal integration -- so they live here
  // rather than in env vars, where a missing GitHub Actions variable would
  // silently remove the donate button from a deploy.
  paypalClientId:
    "BAAunqyQnZk04eujsqwha0mdGtJ66os7ZE2DYGh5XG2zBseME29URE4aVlgcp0yZnKm2dRdOGbU885y2fU",
  paypalHostedButtonId: "UYB2NMP6T5K6E",
  // Zeffy charges nonprofits nothing -- it asks donors for an optional tip --
  // so this is the option that gets the most of each gift to the dogs.
  zeffyDonationFormUrl:
    "https://www.zeffy.com/embed/donation-form/support-the-dogs-of-skys-path-to-home",
  zeffyDonationPageUrl:
    "https://www.zeffy.com/en-US/donation-form/support-the-dogs-of-skys-path-to-home",
  // Chariot Connect ID for the DAFpay button (donor-advised fund giving).
  // Public by design, like the PayPal IDs above -- it identifies the
  // nonprofit, not a credential -- so it lives here, not in an env var.
  // Empty until the Chariot plan includes DAFpay Components (Growth tier as
  // of Sep 2026; Core doesn't); the donate page shows an EIN-based DAF card
  // meanwhile and adds the button as soon as this is filled in.
  chariotConnectId: "",
  // Free alternative to the Chariot button: a Givebutter donation form with
  // DAFpay switched on (Givebutter -> Settings -> Account -> Payment methods
  // -> Donor Advised Fund). Paste the campaign/form URL here and the donate
  // page adds a "Give from your DAF" button to the DAF card.
  givebutterDafUrl: "",
  // Exact legal name as registered with the IRS -- DAF providers match
  // grant recommendations against it.
  legalName: "Skys Path to Home",
} as const;

export type NavLink = {
  label: string;
  href: string;
};

export const primaryNav: NavLink[] = [
  { label: "Home", href: "/" },
  { label: "Dogs", href: "/dogs" },
  { label: "Adopt", href: "/adopt" },
  { label: "Foster", href: "/foster" },
  { label: "Events", href: "/events" },
  { label: "About", href: "/about" },
  { label: "Get Involved", href: "/volunteer" },
  { label: "Contact", href: "/contact" },
  { label: "Adoption FAQ", href: "/faq" },
];

// The footer renders [...primaryNav, ...footerLinks], so Adoption FAQ lives
// only in primaryNav now -- listing it here too would print it twice.
export const footerLinks: NavLink[] = [
  { label: "Success Stories", href: "/success-stories" },
  { label: "Resources", href: "/resources" },
  { label: "Request Help", href: "/request-help" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
];
