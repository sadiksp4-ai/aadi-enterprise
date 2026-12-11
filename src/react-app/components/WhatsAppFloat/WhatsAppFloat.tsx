import React from "react";
import { useLocation } from "react-router-dom";
import WhatsAppIcon from "../WhatsAppIcon";
import { getWhatsAppUrl, getGeneralEnquiryMessage } from "../../utils/whatsapp";
import "./WhatsAppFloat.css";

const WhatsAppFloat: React.FC = () => {
  const { pathname } = useLocation();

  // Catalogue surfaces carry their own page-aware WhatsApp enquiry drawer, so
  // the global bubble would overlap it (and send a less useful message).
  if (
    pathname === "/catalogs" ||
    pathname === "/catalog" ||
    pathname.startsWith("/catalog/")
  ) {
    return null;
  }

  return (
    <a
      href={getWhatsAppUrl(getGeneralEnquiryMessage())}
      target="_blank"
      rel="noopener noreferrer"
      className="whatsapp-float"
      aria-label="Chat with Aadi Enterprises on WhatsApp"
      title="Chat on WhatsApp"
    >
      <WhatsAppIcon size={30} className="whatsapp-float-icon" />
    </a>
  );
};

export default WhatsAppFloat;
