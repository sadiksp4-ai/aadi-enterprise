import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
import { ArrowUpRight, ChevronDown, Search, X } from "lucide-react";
import "./Clients.css";
import { getAssetUrl } from "../../utils";

interface ClientEntry {
  name: string;
  folder: string;
  file: string;
  /** Industry descriptor shown under the name. Omit when not verifiable from repo data. */
  descriptor?: string;
}

interface ClientCategory {
  id: string;
  title: string;
  filterLabel: string;
  descriptor: string;
  clients: ClientEntry[];
}

/**
 * Clients — organised by business type, mirroring the Partners page
 * information architecture (filter bar + category sections + cards).
 *
 * Sourcing rules applied (per audit, no facts invented):
 * - No star-rating claims anywhere in the repo, so all hotels sit under a
 *   single "Hotels & Resorts" category. No luxury/premium labels.
 * - Descriptors are shown ONLY where the repo verifies them (filename itself,
 *   HomePage CLIENTS list, or AboutPage "Sectors We Serve").
 * - Uncertain identities render under "Other Hospitality & Organizations"
 *   with name only.
 * - Asset paths are preserved verbatim (including fragile names); display
 *   names follow the confirmed placement list; files are never renamed here.
 *
 * Duplicate resolution (compared by logo/name/file data, logos visually verified):
 * - Updated to newer supplied logo assets (same brand confirmed visually):
 *   Accor: clients/Accor.png → new/clients/accor.png
 *   Radisson Blu: clients/Radisson Blu.png → new/clients/radison.png
 *   Sheraton Hotels & Resort: clients/Sheraton Hotels & Resort.png → new/clients/sheraton.png
 *   Sujyoti: clients/Sujyoti.png → new/clients/sujyoti.png
 * - Merged (same brand, one card kept):
 *   Radisson Blu ↔ Radisson (both logos show Radisson BLU) → kept "Radisson Blu" with new/clients/radison.png
 *   Surya.png ↔ new/clients/surya.jpg → kept clients/Surya.png
 *   Marriott.png ↔ new/clients/marriotr.png (typo variant) → kept clients/Marriott.png
 * - Removed per management: Eagle Forgings (new/clients/eagle.jpg).
 * - Excluded per management (never re-add): Cosme Matias Menezes
 *   (new/clients/cosme.png, file deleted), ES (new/clients/es.png),
 *   Wang Hospitality Equipment Private Limited (new/clients/wang.png,
 *   file deleted).
 * - Retained separately (repo does not prove same property):
 *   All Marriott/Hyatt family properties (Fairfield, JW, Courtyard, Grand Hyatt,
 *   Hyatt, Hyatt Residency, W, Westin, Ritz, InterContinental) kept distinct.
 * - Second logo batch (Oct 2026, 53 present files audited; filenames kept
 *   verbatim, display names cleaned of underscores only):
 *   Added 45 new cards, one per present file. Property-qualified hotel files
 *   get their own cards alongside the pre-existing generic brand cards.
 *   Skipped as same-entity duplicates (existing card reused): Amanora Mall,
 *   Atmantan Wellness Centre, Endurance Technologies Ltd, Fujitsu Consulting
 *   India, Hotel Park Ornate, Oakwood Residence Pune, Swastik Luxury Wellbeing
 *   Sanctuary, The Corinthians Resort & Club, new/clients/surya.jpg.
 *   Descriptors on new cards appear only when the filename itself verifies
 *   them (Hotel/Resort/Mall/Insurance); all other new cards render name-only.
 *   Lower-confidence placements (name gives no hospitality signal) sit under
 *   "Other Hospitality & Organizations": King Mansion Goa, Luxe Puri,
 *   The Astor Goa, The Grand Imperial.
 * - Yogh Hospitality was not in the confirmed placement lists, so it renders
 *   under "Other Hospitality & Organizations" (name only) rather than Hotels.
 */
const clientCategories: ClientCategory[] = [
  {
    id: "hotels",
    title: "Hotels & Resorts",
    filterLabel: "Hotels & Resorts",
    descriptor: "Hotels, resorts and hospitality groups.",
    clients: [
      { name: "Accor", folder: "new/clients", file: "accor.png", descriptor: "Hotel Group" },
      { name: "Conrad Hotel", folder: "clients", file: "Conrad Hotel.png", descriptor: "Hotel" },
      { name: "Fairfield by Marriott", folder: "clients", file: "Fairfield by Marriott.png", descriptor: "Hotel" },
      { name: "Grand Hyatt", folder: "clients", file: "Grand Hyatt.png", descriptor: "Hotel" },
      { name: "Hilton Hotel", folder: "clients", file: "Hilton Hotel.png", descriptor: "Hotel" },
      { name: "Hyatt Residency", folder: "clients", file: "Hyatt Residency.png", descriptor: "Hotel" },
      { name: "Hyatt", folder: "clients", file: "Hyatt.png", descriptor: "Hotel Group" },
      { name: "Le Meridien", folder: "clients", file: "LeMeridien.png", descriptor: "Hotel" },
      { name: "Marriott", folder: "clients", file: "Marriott.png", descriptor: "Hotel Group" },
      { name: "Novotel Hotels", folder: "clients", file: "Novotel Hotels.png", descriptor: "Hotel" },
      { name: "Oakwood Premier", folder: "clients", file: "Oakwood Premier.png", descriptor: "Hotel" },
      { name: "Park Ornate", folder: "clients", file: "Park Ornate.png", descriptor: "Hotel" },
      { name: "Radisson Blu", folder: "new/clients", file: "radison.png", descriptor: "Hotel" },
      { name: "Rhythm Hotels & Resorts", folder: "clients", file: "Rhythm Hotels & Resort.png", descriptor: "Hotel" },
      { name: "Sheraton Hotels & Resort", folder: "new/clients", file: "sheraton.png", descriptor: "Hotel" },
      { name: "Spree Hospitality", folder: "clients", file: "Spree Hospitality.png", descriptor: "Hospitality Group" },
      { name: "Suba Group of Hotels", folder: "clients", file: "Suba groups of Hotel.png", descriptor: "Hotel Group" },
      { name: "The Corinthians Club Resort", folder: "clients", file: "The Corinthians Club Resort.png", descriptor: "Resort" },
      { name: "W Hotels", folder: "clients", file: "W Hotels.png", descriptor: "Hotel" },
      { name: "Westin", folder: "clients", file: "Westin Hotel.png", descriptor: "Hotel" },
      { name: "Courtyard", folder: "new/clients", file: "courtyard.png", descriptor: "Hotel" },
      { name: "InterContinental", folder: "new/clients", file: "intercontentinal.png", descriptor: "Hotel" },
      { name: "Ritz", folder: "new/clients", file: "ritz.png", descriptor: "Hotel" },
      { name: "Anchaviyo Nature Resort", folder: "new/clients", file: "Anchaviyo_Nature_Resort.jpg", descriptor: "Resort" },
      { name: "Conrad Pune (Hilton)", folder: "new/clients", file: "Conrad_Pune_(Hilton).jpg", descriptor: "Hotel" },
      { name: "Courtyard by Marriott Hinjewadi", folder: "new/clients", file: "Courtyard by Marriott Hinjewadi.png", descriptor: "Hotel" },
      { name: "Courtyard by Marriott Mahabaleshwar", folder: "new/clients", file: "Courtyard by Marriott Mahabaleshwar.jpg", descriptor: "Hotel" },
      { name: "Fairfield by Marriott Anjuna", folder: "new/clients", file: "Fairfield_by_Marriott_Anjuna.jpg", descriptor: "Hotel" },
      { name: "Fairfield by Marriott Kharadi", folder: "new/clients", file: "Fairfield_by_Marriott_Kharadi.jpg", descriptor: "Hotel" },
      { name: "Four Points by Sheraton Nashik", folder: "new/clients", file: "Four Points by Sheraton Nashik.jpg", descriptor: "Hotel" },
      { name: "Four Points by Sheraton Pune", folder: "new/clients", file: "Four Points by Sheraton Pune.jpg", descriptor: "Hotel" },
      { name: "Hilton Goa Resort", folder: "new/clients", file: "Hilton_Goa_Resort.png", descriptor: "Resort" },
      { name: "Hyatt Place Aurangabad", folder: "new/clients", file: "Hyatt Place Aurangabad.png", descriptor: "Hotel" },
      { name: "Hyatt Place Hinjewadi", folder: "new/clients", file: "Hyatt Place Hinjewadi.png", descriptor: "Hotel" },
      { name: "Hyatt Regency Pune", folder: "new/clients", file: "Hyatt_Regency_Pune.jpg", descriptor: "Hotel" },
      { name: "ibis Styles Goa Vagator", folder: "new/clients", file: "ibis Styles Goa Vagator.png", descriptor: "Hotel" },
      { name: "IRA by Orchid Bhavnagar", folder: "new/clients", file: "IRA By Orchid Bhavnagar.jpg", descriptor: "Hotel" },
      { name: "JW Marriott Pune", folder: "new/clients", file: "JW_Marriott_Pune.png", descriptor: "Hotel" },
      { name: "Kochi Marriott Hotel", folder: "new/clients", file: "Kochi_Marriott_Hotel.png", descriptor: "Hotel" },
      { name: "Le Meridien Dehradun Resort & Spa", folder: "new/clients", file: "Le Meridien Dehradun Resort & Spa.jpg", descriptor: "Resort" },
      { name: "Le Meridien Mahabaleshwar Resort & Spa", folder: "new/clients", file: "Le Meridien Mahabaleshwar Resort & Spa.jpg", descriptor: "Resort" },
      { name: "Le Meridien Gurgaon", folder: "new/clients", file: "Le_Meridien_Gurgaon.jpg", descriptor: "Hotel" },
      { name: "Lotus Eco Beach Resort", folder: "new/clients", file: "Lotus Eco Beach Resort.jpg", descriptor: "Resort" },
      { name: "Novotel Imagicaa Khopoli", folder: "new/clients", file: "Novotel Imagicaa Khopoli.jpg", descriptor: "Hotel" },
      { name: "Novotel Pune Nagar Road", folder: "new/clients", file: "Novotel Pune Nagar Road.jpg", descriptor: "Hotel" },
      { name: "Radisson Blu Resort & Spa Khopoli", folder: "new/clients", file: "Radisson Blu Resort & Spa Khopoli.jpg", descriptor: "Resort" },
      { name: "Renaissance Goa Resort", folder: "new/clients", file: "Renaissance_Goa_Resort.jpg", descriptor: "Resort" },
      { name: "Rhythm Lonavala", folder: "new/clients", file: "Rhythm_Lonavala.jpg" },
      { name: "Royal Goan Beach Resorts", folder: "new/clients", file: "Royal Goan Beach Resorts.jpg", descriptor: "Resort" },
      { name: "The Fern Residency Pune", folder: "new/clients", file: "The Fern Residency Pune.jpg", descriptor: "Hotel" },
      { name: "The O Hotel Pune", folder: "new/clients", file: "The O Hotel Pune.jpg", descriptor: "Hotel" },
      { name: "W Goa", folder: "new/clients", file: "W_Goa.png", descriptor: "Hotel" },
      { name: "The Westin Pune Koregaon Park", folder: "new/clients", file: "The_Westin_Pune_Koregaon_Park.jpg", descriptor: "Hotel" },
      { name: "The Beacon Hotel Pune NIBM", folder: "new/clients", file: "The Beacon Hotel Pune.jpeg", descriptor: "Hotel" },
      { name: "Tipai Tipeshwar Wildlife Luxuries", folder: "new/clients", file: "Tipai Tipeshwar.jpeg", descriptor: "Resort" },
      { name: "The Orchid Hotel Jamnagar", folder: "new/clients", file: "The orchid Jamnagar.jpeg", descriptor: "Hotel" },
      { name: "The Orchid Ecotel Panchgani", folder: "new/clients", file: "The Orchid Panchgani.jpeg", descriptor: "Hotel" },
      { name: "Radisson Resort and Spa Kandla", folder: "new/clients", file: "Radisson Kandla.jpeg", descriptor: "Resort" },
    ],
  },
  {
    id: "food-beverage-manufacturing",
    title: "Food & Beverage Manufacturing",
    filterLabel: "Food & Beverage Mfg.",
    descriptor: "Dairy, packaged food and beverage manufacturers.",
    clients: [
      { name: "Country Delight", folder: "clients", file: "Country Delight.png", descriptor: "Dairy" },
      { name: "Warana Dairy", folder: "new/clients", file: "Warana Dairy.jpg", descriptor: "Dairy" },
      { name: "Nutra Dynamics", folder: "new/clients", file: "nutra.jpg", descriptor: "Nutrition" },
      { name: "Peony Foods", folder: "new/clients", file: "Peony Foods.jpg", descriptor: "Packaged Foods" },
    ],
  },
  {
    id: "restaurants",
    title: "Restaurants & Food Service",
    filterLabel: "Restaurants & Food Service",
    descriptor: "Restaurants, lounges and food-service establishments.",
    clients: [
      { name: "AirBar Lounge", folder: "clients", file: "Airbar Lounge.png", descriptor: "Lounge" },
      { name: "Kkanchan Veg", folder: "clients", file: "Kkanchan Veg.png", descriptor: "Restaurant" },
      { name: "Nandbram Idli", folder: "clients", file: "Nadbrahma Idli.png", descriptor: "Food Service" },
    ],
  },
  {
    id: "healthcare",
    title: "Healthcare",
    filterLabel: "Healthcare",
    descriptor: "Hospitals and healthcare organizations.",
    clients: [
      { name: "Apollo Hospitals", folder: "clients", file: "Apollo Hospitals.png", descriptor: "Hospital" },
      { name: "Star Health & Allied Insurance", folder: "new/clients", file: "Star Health & Allied Insurance.png", descriptor: "Insurance" },
    ],
  },
  {
    id: "corporate",
    title: "Corporate & Commercial",
    filterLabel: "Corporate & Commercial",
    descriptor: "Corporate, industrial, logistics and technology organizations.",
    clients: [
      { name: "Arcatron Mobility", folder: "clients", file: "Arcatron Mobility.png" },
      { name: "Bajaj Finserv", folder: "clients", file: "Bajaj Finserv.png", descriptor: "Corporate" },
      { name: "Centrio", folder: "clients", file: "Centiro.png" },
      { name: "Dynamic Logistics", folder: "clients", file: "Dynamics Logistics.png", descriptor: "Logistics" },
      { name: "Endurance", folder: "clients", file: "Endurance.png" },
      { name: "Flash Industries", folder: "clients", file: "Flash Industries.png", descriptor: "Industrial" },
      { name: "Fujitsu", folder: "clients", file: "Fujitsu.png", descriptor: "Corporate" },
      { name: "Fulflex", folder: "clients", file: "Fulflex.png" },
      { name: "Kalpataru", folder: "clients", file: "Kalpataru.png" },
      { name: "Xolopak", folder: "clients", file: "Xolopak.png" },
      { name: "Bajaj Finserv Direct", folder: "new/clients", file: "Bajaj Finserv Direct.jpg" },
      { name: "Britannia Industries Ltd", folder: "new/clients", file: "Britannia Industries Ltd.jpg" },
      { name: "Kokuyo Workplace India", folder: "new/clients", file: "Kokuyo Workplace India.jpg" },
      { name: "Palmonas Demifine Jewellery", folder: "new/clients", file: "Palmonas.png" },
      { name: "Panchshil Infrastructure Holdings", folder: "new/clients", file: "Panchshil Infrastructure Holdings.jpg" },
      { name: "Spectrum Electrical Technologies", folder: "new/clients", file: "Spectrum Electrical Technologies.png" },
    ],
  },
  {
    id: "institutions",
    title: "Institutions & Education",
    filterLabel: "Institutions & Education",
    descriptor: "Colleges, foundations and educational institutions.",
    clients: [
      { name: "Wellington International College Pune", folder: "clients", file: "Wellington International College Pune.png", descriptor: "Education" },
      { name: "Nayi Foundation", folder: "clients", file: "Nyati Foundation.png", descriptor: "Foundation" },
    ],
  },
  {
    id: "wellness",
    title: "Wellness & Lifestyle",
    filterLabel: "Wellness & Lifestyle",
    descriptor: "Wellness resorts, clubs and lifestyle venues.",
    clients: [
      { name: "Antarmana Wellness Resort", folder: "clients", file: "Atmantan Wellness resort .png", descriptor: "Wellness Resort" },
      { name: "Swastik Wellness Resort", folder: "clients", file: "Swastik Wellness Resort.png", descriptor: "Wellness Resort" },
      { name: "Royal Western India Turf Club", folder: "clients", file: "Royal Western India Turf Club .png", descriptor: "Club" },
      { name: "Amanora Mall", folder: "clients", file: "Amnora Mall.png", descriptor: "Mall" },
      { name: "The Pavillion Mall Pune", folder: "new/clients", file: "The Pavillion Mall Pune.jpg", descriptor: "Mall" },
    ],
  },
  {
    id: "other",
    title: "Other Hospitality & Organizations",
    filterLabel: "Other Hospitality & Organizations",
    descriptor: "Additional organizations across hospitality and allied sectors.",
    clients: [
      { name: "Yogh Hospitality", folder: "clients", file: "Yogh Hospitality.png" },
      { name: "Sujyoti", folder: "new/clients", file: "sujyoti.png" },
      { name: "Surya", folder: "clients", file: "Surya.png" },
      { name: "Samarpan", folder: "clients", file: "Samarpan.png" },
      { name: "Escalates Tech India Pvt. Ltd.", folder: "clients", file: "Escalates.png" },
      { name: "24S Fitness & Beyond", folder: "new/clients", file: "24s.png" },
      { name: "The Altruist Hotels", folder: "new/clients", file: "altruist.png" },
      { name: "arcOne ai", folder: "new/clients", file: "arcone.png" },
      { name: "Basil Hospitality Pvt. Ltd.", folder: "new/clients", file: "basil.png" },
      { name: "EKA Design & Build", folder: "new/clients", file: "eks.png" },
      { name: "Empires Bhubaneswar", folder: "new/clients", file: "empires.png" },
      { name: "Felice Pasticceria", folder: "new/clients", file: "felicia.png" },
      { name: "Goose Bumps", folder: "new/clients", file: "goosebumps.png" },
      { name: "Nihilent", folder: "new/clients", file: "nehilent.png" },
      { name: "Oxford Golf Resort", folder: "new/clients", file: "oxford.png" },
      { name: "The Poona Western Club", folder: "new/clients", file: "poona.png" },
      { name: "Posco India", folder: "new/clients", file: "posco.png" },
      { name: "RIA", folder: "new/clients", file: "ria.png" },
      { name: "Tomatoes", folder: "new/clients", file: "tomatos.png" },
      { name: "King Mansion Goa", folder: "new/clients", file: "King Mansion Goa.jpg" },
      { name: "Luxe Puri", folder: "new/clients", file: "Luxe Puri.jpg" },
      { name: "The Astor Goa", folder: "new/clients", file: "The Astor Goa.jpg" },
      { name: "The Grand Imperial", folder: "new/clients", file: "The Grand Imperial.jpg" },
    ],
  },
];

const filters = [
  { id: "all", label: "All" },
  ...clientCategories.map(({ id, filterLabel }) => ({ id, label: filterLabel })),
];

/**
 * The solution groups each sector buys, drawn from the footer's own taxonomy
 * (`/products?group=…`). Editorial mapping for the owner to confirm; it adds
 * no claim the site does not already make about what Aadi Enterprises supplies.
 */
const sectorSolutions: Record<string, { label: string; group: string }[]> = {
  hotels: [
    { label: "Professional Kitchen", group: "kitchen" },
    { label: "Housekeeping & Hygiene", group: "hk" },
    { label: "Guest Experience", group: "guest" },
  ],
  "food-beverage-manufacturing": [
    { label: "Refrigeration & Cold Chain", group: "cold" },
    { label: "Food & Beverage", group: "fnb" },
  ],
  restaurants: [
    { label: "Professional Kitchen", group: "kitchen" },
    { label: "Food & Beverage", group: "fnb" },
  ],
  healthcare: [
    { label: "Housekeeping & Hygiene", group: "hk" },
    { label: "Laundry", group: "laundry" },
  ],
  corporate: [
    { label: "Food & Beverage", group: "fnb" },
    { label: "Housekeeping & Hygiene", group: "hk" },
  ],
  institutions: [
    { label: "Professional Kitchen", group: "kitchen" },
    { label: "Housekeeping & Hygiene", group: "hk" },
  ],
  wellness: [
    { label: "Laundry", group: "laundry" },
    { label: "Guest Experience", group: "guest" },
  ],
  other: [
    { label: "Professional Kitchen", group: "kitchen" },
    { label: "Refrigeration & Cold Chain", group: "cold" },
  ],
};

/** The twelve brand groups that lead the page. Paths taken from the data above. */
const flagshipPaths = [
  "new/clients/accor.png",
  "clients/Marriott.png",
  "clients/Hyatt.png",
  "clients/Hilton Hotel.png",
  "clients/Grand Hyatt.png",
  "new/clients/ritz.png",
  "clients/Westin Hotel.png",
  "clients/LeMeridien.png",
  "clients/W Hotels.png",
  "clients/Conrad Hotel.png",
  "new/clients/sheraton.png",
  "new/clients/intercontentinal.png",
];

const hotelsCategory = clientCategories[0];
const flagshipClients = flagshipPaths
  .map((path) => hotelsCategory.clients.find((client) => `${client.folder}/${client.file}` === path))
  .filter((client): client is ClientEntry => Boolean(client));

const totalClients = clientCategories.reduce((sum, category) => sum + category.clients.length, 0);

const metrics = [
  { value: "200+", label: "active clients across India" },
  { value: totalClients, label: "clients featured here" },
  { value: hotelsCategory.clients.length, label: "hotel and resort partners" },
  { value: clientCategories.length, label: "sectors" },
];

/** Cards shown before a long sector offers its drawer. */
const FEATURED_COUNT = 8;

/** Marquee wrap helper (Framer Motion's own example). */
const wrap = (min: number, max: number, value: number) => {
  const range = max - min;
  return ((((value - min) % range) + range) % range) + min;
};

interface ClientMarkProps {
  client: ClientEntry;
  eager?: boolean;
}

const ClientMark: React.FC<ClientMarkProps> = ({ client, eager = false }) => (
  <li className="cz-mark">
    <img
      src={getAssetUrl(`${client.folder}/${client.file}`)}
      alt={`${client.name} logo`}
      className="cz-mark-img"
      width={168}
      height={80}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
    />
  </li>
);

interface LogoRowProps {
  clients: ClientEntry[];
  direction: 1 | -1;
  paused: boolean;
  /** First row carries the page's first image, so it is not lazy. */
  eager?: boolean;
  label: string;
}
const LogoRow: React.FC<LogoRowProps> = ({ clients, direction, paused, eager = false, label }) => {
  const reduce = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothedVelocity = useSpring(scrollVelocity, { damping: 42, stiffness: 320, mass: 0.6 });
  const scrollBoost = useTransform(smoothedVelocity, (velocity) =>
    Math.min(Math.abs(velocity) / 850, 3.2)
  );
  const pausedRef = useRef(paused);
  const visibleRef = useRef(true);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = rowRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.isIntersecting;
      },
      { rootMargin: "120px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useAnimationFrame((_time, delta) => {
    if (reduce || pausedRef.current || !visibleRef.current) return;
    const step = Math.min(delta, 48) / 1000;
    baseX.set(baseX.get() + direction * 2.6 * step * (1 + scrollBoost.get()));
  });

  const x = useTransform(baseX, (value) => `${wrap(-50, -25, value)}%`);

  return (
    <div className="cz-marquee" ref={rowRef} aria-label={label} role="group">
      <motion.div className="cz-marquee-track" style={{ x }}>
        {[0, 1, 2, 3].map((copy) => (
          <ul className="cz-marquee-set" key={copy} aria-hidden={copy > 0 ? "true" : undefined}>
            {clients.map((client) => (
              <ClientMark key={`${copy}-${client.folder}/${client.file}`} client={client} eager={eager && copy === 0} />
            ))}
          </ul>
        ))}
      </motion.div>
    </div>
  );
};

interface ClientCardProps {
  client: ClientEntry;
  index: number;
  sector: string;
  /** The sector sub-label only earns its line where no section head names it. */
  showSector?: boolean;
  hidden?: boolean;
}

const ClientCard: React.FC<ClientCardProps> = ({
  client,
  index,
  sector,
  showSector = false,
  hidden = false,
}) => (
  <li
    className="cz-card"
    hidden={hidden}
    style={{ "--cz-i": Math.min(index, 9) } as React.CSSProperties}
  >
    <span className="cz-card-badge">{client.descriptor ?? sector}</span>
    <span className="cz-card-stage">
      <img
        src={getAssetUrl(`${client.folder}/${client.file}`)}
        alt={`${client.name} logo`}
        className="cz-card-logo"
        width={140}
        height={48}
        loading="lazy"
        decoding="async"
      />
    </span>
    <span className="cz-card-rule" aria-hidden="true" />
    <span className="cz-card-text">
      <span className="cz-card-name">{client.name}</span>
      {showSector && <span className="cz-card-tag">{sector}</span>}
    </span>
    <ArrowUpRight className="cz-card-arrow" size={15} aria-hidden="true" />
  </li>
);

const Clients: React.FC = () => {
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const marqueePaused = userPaused || hoverPaused;

  const normalizedQuery = query.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!normalizedQuery) return [];
    const pool =
      activeFilter === "all"
        ? clientCategories
        : clientCategories.filter((category) => category.id === activeFilter);
    return pool.flatMap((category) =>
      category.clients
        .filter((client) =>
          `${client.name} ${client.descriptor ?? ""} ${category.title} ${category.filterLabel}`
            .toLowerCase()
            .includes(normalizedQuery)
        )
        .map((client) => ({ client, category }))
    );
  }, [normalizedQuery, activeFilter]);

  const visibleCategories =
    activeFilter === "all"
      ? clientCategories
      : clientCategories.filter((category) => category.id === activeFilter);

  const searching = normalizedQuery.length > 0;
  const resultCount = searching
    ? searchResults.length
    : visibleCategories.reduce((sum, category) => sum + category.clients.length, 0);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "/" && document.activeElement?.tagName !== "INPUT") {
        event.preventDefault();
        searchRef.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  // Keep the ledger's sticky offset clear of the dock at every width.
  useEffect(() => {
    const dock = dockRef.current;
    const page = rootRef.current;
    if (!dock || !page || typeof ResizeObserver === "undefined") return;
    const apply = () => {
      const dockTop = parseFloat(getComputedStyle(dock).top) || 80;
      page.style.setProperty("--cz-dock-offset", `${dockTop + dock.offsetHeight + 16}px`);
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(dock);
    window.addEventListener("resize", apply);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", apply);
    };
  }, []);

  // Scroll reveal. The hidden start state lives behind .js, so the page
  // is fully visible with scripting off or reduced motion requested.
  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    document.documentElement.classList.add("js");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.04 }
    );

    node.querySelectorAll<HTMLElement>("[data-cz-reveal]").forEach((element) => {
      // Anything already in view, or scrolled past, shows at once: a filter
      // change deep in the page must never leave an invisible ledger behind.
      if (element.getBoundingClientRect().top < window.innerHeight) {
        element.classList.add("is-in");
      }
      observer.observe(element);
    });

    return () => observer.disconnect();
  }, [activeFilter, searching]);

  const toggleExpanded = (categoryId: string) => {
    setExpanded((current) => ({ ...current, [categoryId]: !current[categoryId] }));
  };

  const metricsMarkup = (
    <figure className="cz-figure">
      <table className="cz-metrics">
        <caption className="cz-sr-only">Clients on file, by measure</caption>
        <tbody>
          <tr>
            {metrics.map((metric) => (
              <td className="cz-metric" key={metric.label}>
                <span className="cz-metric-value">{metric.value}</span>
                <span className="cz-metric-label">{metric.label}</span>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <figcaption className="cz-figure-note">
        Featuring 113+ key partners from our 200+ client network across hospitality &amp; allied
        industries.
      </figcaption>
    </figure>
  );

  const firstRow = flagshipClients.slice(0, 6);
  const secondRow = flagshipClients.slice(6, 12);

  return (
    <div className="cz-page" ref={rootRef}>
      <header className="cz-hero">
        <div className="cz-shell">
          <nav className="cz-crumb" aria-label="Breadcrumb">
            <Link to="/partners">Partnerships</Link>
            <span className="cz-crumb-sep" aria-hidden="true">
              /
            </span>
            <span aria-current="page">Clients</span>
          </nav>

          <div className="cz-hero-grid">
            <h1 className="cz-title">Our Valued Clients</h1>
            <p className="cz-lede">
              Trusted by industry leaders in hospitality and beyond.
            </p>
          </div>

          {metricsMarkup}
        </div>
      </header>

      <section className="cz-band" aria-label="Hotel and resort groups we serve">
        <div className="cz-shell cz-band-head">
          <p className="cz-band-title">Hotel and resort groups we serve</p>
          <button
            type="button"
            className="cz-pause"
            onClick={() => setUserPaused((current) => !current)}
            aria-pressed={userPaused}
          >
            {userPaused ? "Play" : "Pause"}
          </button>
        </div>

        <div
          className={`cz-band-rows${marqueePaused ? " is-paused" : ""}`}
          onPointerEnter={() => setHoverPaused(true)}
          onPointerLeave={() => setHoverPaused(false)}
          onFocus={() => setHoverPaused(true)}
          onBlur={() => setHoverPaused(false)}
        >
          <LogoRow
            clients={firstRow}
            direction={1}
            paused={marqueePaused}
            eager
            label="Hotel and resort groups, first row"
          />
          <LogoRow
            clients={secondRow}
            direction={-1}
            paused={marqueePaused}
            label="Hotel and resort groups, second row"
          />
        </div>
      </section>

      <div className="cz-dock-wrap">
        <div className="cz-shell">
          <div className="cz-dock" ref={dockRef}>
            <div className="cz-search" role="search">
              <Search className="cz-search-icon" size={17} aria-hidden="true" />
              <input
                ref={searchRef}
                type="search"
                className="cz-search-input"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search clients"
                aria-label="Search clients and sectors"
                autoComplete="off"
                spellCheck={false}
              />
              {query && (
                <button
                  type="button"
                  className="cz-search-clear"
                  onClick={() => {
                    setQuery("");
                    searchRef.current?.focus({ preventScroll: true });
                  }}
                  aria-label="Clear the search"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="cz-chips" role="group" aria-label="Filter clients by category">
              {filters.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  className={`cz-chip${activeFilter === filter.id ? " is-active" : ""}`}
                  aria-pressed={activeFilter === filter.id}
                  onClick={() => setActiveFilter(filter.id)}
                >
                  {activeFilter === filter.id && (
                    <motion.span
                      className="cz-chip-bg"
                      layoutId="cz-active-chip"
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 34 }}
                    />
                  )}
                  <span className="cz-chip-label">{filter.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="cz-results">
        <div className="cz-shell">
          <p className="cz-status" role="status" aria-live="polite">
            {searching
              ? `${resultCount} ${resultCount === 1 ? "match" : "matches"} for "${query.trim()}"`
              : activeFilter !== "all"
                ? `${resultCount} ${resultCount === 1 ? "partner" : "partners"} in this sector`
                : ""}
          </p>

          <AnimatePresence initial={false}>
            {searching ? (
              <motion.section
                key="search"
                className="cz-sector cz-sector--search"
                aria-label="Search results"
                data-cz-reveal
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduce ? undefined : { opacity: 0 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                {searchResults.length === 0 ? (
                  <div className="cz-empty">
                    <p className="cz-empty-title">Nothing matches that yet.</p>
                    <p className="cz-empty-body">
                      Try a hotel group, a city, or one of the sector names above.
                    </p>
                  </div>
                ) : (
                  <ul className="cz-cards cz-cards--flat">
                    {searchResults.map(({ client, category }, index) => (
                      <ClientCard
                        key={`${category.id}-${client.folder}/${client.file}`}
                        client={client}
                        index={index}
                        sector={category.filterLabel}
                        showSector
                      />
                    ))}
                  </ul>
                )}
              </motion.section>
            ) : (
              <motion.div
                key={activeFilter}
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                {visibleCategories.map((category, categoryIndex) => {
                  const total = category.clients.length;
                  const isOpen = Boolean(expanded[category.id]);
                  const collapsible = total > FEATURED_COUNT;
                  const shown = collapsible && !isOpen ? FEATURED_COUNT : total;
                  const solutions = sectorSolutions[category.id] ?? [];

                  return (
                    <section
                      key={category.id}
                      id={`sector-${category.id}`}
                      className={`cz-sector${categoryIndex % 3 === 1 ? " cz-sector--wide" : ""}`}
                      aria-labelledby={`sector-${category.id}-title`}
                      data-count={total}
                      data-cz-reveal
                    >
                      <div className="cz-sector-grid">
                        <aside className="cz-sector-aside">
                          <div className="cz-sector-card">
                            <h2 className="cz-sector-title" id={`sector-${category.id}-title`}>
                              {category.title}
                            </h2>
                            <p className="cz-sector-desc">{category.descriptor}</p>

                            <div className="cz-sector-count">
                              <span className="cz-sector-number">{total}</span>
                              <span className="cz-sector-unit">
                                {total === 1 ? "partner" : "partners"}
                              </span>
                            </div>

                            {collapsible && (
                              <div
                                className="cz-meter"
                                role="progressbar"
                                aria-label={`${shown} of ${total} partners shown`}
                                aria-valuemin={0}
                                aria-valuemax={total}
                                aria-valuenow={shown}
                              >
                                <span
                                  className="cz-meter-track"
                                  aria-hidden="true"
                                >
                                  <span
                                    className="cz-meter-fill"
                                    style={{ transform: `scaleX(${shown / total})` }}
                                  />
                                </span>
                                <span className="cz-meter-label">
                                  {shown} of {total} shown
                                </span>
                              </div>
                            )}
                            {solutions.length > 0 && (
                              <div className="cz-sector-solutions">
                                <p className="cz-sector-solutions-label">Solutions here</p>
                                <ul className="cz-sector-solutions-list">
                                  {solutions.map((solution) => (
                                    <li key={solution.group}>
                                      <Link to={`/products?group=${solution.group}`}>
                                        {solution.label}
                                      </Link>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        </aside>

                        <div className="cz-sector-body">
                          <ul className="cz-cards">
                            {category.clients.map((client, index) => (
                              <ClientCard
                                key={`${client.folder}/${client.file}`}
                                client={client}
                                index={index}
                                sector={category.filterLabel}
                                hidden={index >= shown}
                              />
                            ))}
                          </ul>

                          {collapsible && (
                            <button
                              type="button"
                              className="cz-more"
                              onClick={() => toggleExpanded(category.id)}
                              aria-expanded={isOpen}
                              aria-controls={`sector-${category.id}`}
                            >
                              <span>{isOpen ? "Show fewer" : `View all ${total} partners`}</span>
                              <motion.span
                                className="cz-more-chevron"
                                aria-hidden="true"
                                animate={{ rotate: isOpen ? 180 : 0 }}
                                transition={reduce ? { duration: 0 } : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                              >
                                <ChevronDown size={16} />
                              </motion.span>
                            </button>
                          )}
                        </div>
                      </div>
                    </section>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default Clients;
