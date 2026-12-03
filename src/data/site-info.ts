/** Business details shown across the site (taken from go-details.com). */
export const siteInfo = {
  name: "Go Details",
  url: "https://go-details.com",
  phone: "+1 (970) 637-5446",
  phoneHref: "tel:9706375446",
  email: "office@go-details.com",
  address: "3513 Fieldstone Dr, Fort Collins, CO 80525",
  mapsUrl: "https://maps.app.goo.gl/yTxr1d6G7EdznVE8A",
  instagram: "https://www.instagram.com/go.details/",
  facebook: "https://www.facebook.com/GoDetails",
  cities: ["Fort Collins", "Wellington", "Timnath", "Windsor", "Loveland"],
} as const;

export type NavGroup = {
  label: string;
  href: string;
  children?: { label: string; href: string }[];
};

export const mainNav: NavGroup[] = [
  {
    label: "Home Cleaning",
    href: "/residential-cleaning",
    children: [
      { label: "All Home Cleaning", href: "/residential-cleaning" },
      { label: "Residential Home Cleaning", href: "/home-cleaning" },
      { label: "Airbnb / Short-Term Rental", href: "/airbnb-turnover-service" },
      { label: "Move-In / Move-Out", href: "/move-in-move-out-cleaning" },
    ],
  },
  { label: "Commercial Cleaning", href: "/commercial-cleaning" },
  {
    label: "Auto Detailing",
    href: "/auto-detailing",
    children: [
      { label: "All Auto Detailing", href: "/auto-detailing" },
      { label: "Shine & Pristine", href: "/shine-pristine" },
      { label: "Express Detail", href: "/express-detail" },
      { label: "Prime Wash", href: "/prime-wash" },
      { label: "Incredible Interior", href: "/incredible-interior" },
      { label: "Add-On Services", href: "/add-on-services" },
    ],
  },
  { label: "About Us", href: "/about-us" },
  { label: "Our Results", href: "/our-results" },
];

export const footerNav = [
  {
    title: "About",
    links: [
      { label: "About Us", href: "/about-us" },
      { label: "Our Results", href: "/our-results" },
      { label: "FAQs", href: "/faqs" },
      { label: "Careers", href: "/careers" },
      { label: "Gift Cards", href: "/gift-card" },
    ],
  },
  {
    title: "Home Cleaning",
    links: [
      { label: "Residential Home Cleaning", href: "/home-cleaning" },
      { label: "Airbnb / Short-Term Rental", href: "/airbnb-turnover-service" },
      { label: "Move-In / Move-Out", href: "/move-in-move-out-cleaning" },
      { label: "Commercial Cleaning", href: "/commercial-cleaning" },
    ],
  },
  {
    title: "Auto Detailing",
    links: [
      { label: "Shine & Pristine", href: "/shine-pristine" },
      { label: "Express Detail", href: "/express-detail" },
      { label: "Prime Wash", href: "/prime-wash" },
      { label: "Incredible Interior", href: "/incredible-interior" },
      { label: "Add-On Services", href: "/add-on-services" },
    ],
  },
];
