import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import Navbar from "./components/Navbar/Navbar";
import Footer from "./components/Footer/Footer";
import HomePage from "./pages/HomePage";
import AboutPage from "./pages/AboutPage";
import ProductsPage from "./pages/ProductsPage";
import BrandDirectoryPage from "./pages/BrandDirectoryPage";
import BrandCollectionPage from "./pages/BrandCollectionPage";
import ClientsPage from "./pages/ClientsPage";
import PartnersPage from "./pages/PartnersPage";
import ContactPage from "./pages/ContactPage";
import CatalogViewerPage from "./pages/CatalogViewerPage";
import CatalogsHubPage from "./pages/CatalogsHubPage";
import SolutionsSalvaPage from "./pages/SolutionsSalvaPage";
import SolutionsKarcherPage from "./pages/SolutionsKarcherPage";
import SolutionsHotelChecklistPage from "./pages/SolutionsHotelChecklistPage";
import NotFoundPage from "./pages/NotFoundPage";
import WhatsAppFloat from "./components/WhatsAppFloat/WhatsAppFloat";
import Seo from "./components/Seo/Seo";
import AnalyticsLinkTracker from "./components/AnalyticsLinkTracker";
import {
  CatalogueGate,
  CatalogueGateProvider,
} from "./components/CatalogueGate";
import { ChristmasSnow, ENABLE_CHRISTMAS_THEME } from "./features/christmas";
import "./App.css";

function App() {
  return (
    <Router>
      <CatalogueGateProvider>
        <Seo />
        <AnalyticsLinkTracker />
        <div className="App min-h-screen bg-background text-foreground">
          {/* Library-wide reduced-motion support: framer-motion disables
              transform/layout animations for prefers-reduced-motion users. */}
          <MotionConfig reducedMotion="user">
            <Navbar />
            <main>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/products/brand" element={<Navigate to="/products/brands" replace />} />
                <Route path="/products/brand/:brandSlug" element={<BrandCollectionPage />} />
                <Route path="/products/brands" element={<BrandDirectoryPage />} />
                <Route path="/products" element={<ProductsPage />} />
                <Route path="/brands" element={<Navigate to="/products" replace />} />
                <Route path="/clients" element={<ClientsPage />} />
                <Route path="/partners" element={<PartnersPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/catalogs" element={<CatalogsHubPage />} />
                <Route path="/catalog" element={<Navigate to="/catalogs" replace />} />
                <Route path="/catalog/:slug" element={<CatalogViewerPage />} />
                <Route path="/catalog/:slug/page/:pageNumber" element={<CatalogViewerPage />} />
                <Route path="/solutions/salva-bakery-equipment-india" element={<SolutionsSalvaPage />} />
                <Route path="/solutions/karcher-cleaning-machines-pune" element={<SolutionsKarcherPage />} />
                <Route path="/solutions/hotel-pre-opening-equipment-checklist" element={<SolutionsHotelChecklistPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </main>
            <Footer />
            <WhatsAppFloat />
          </MotionConfig>
          {ENABLE_CHRISTMAS_THEME ? <ChristmasSnow /> : null}
        </div>
        <CatalogueGate />
      </CatalogueGateProvider>
    </Router>
  );
}

export default App;
