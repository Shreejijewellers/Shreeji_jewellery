import React, { useState } from "react";
import { productEnquiryLink, whatsappLink } from "../utils/enquiry.js";
import AnnouncementBar from "../components/common/AnnouncementBar.jsx";
import Footer from "../components/common/Footer.jsx";
import Header from "../components/common/Header.jsx";
import Loader from "../components/common/Loader.jsx";
import MobileMenu from "../components/common/MobileMenu.jsx";
import Notice from "../components/common/Notice.jsx";
import SearchModal from "../components/common/SearchModal.jsx";
import GoldCursor from "../components/media/GoldCursor.jsx";
import WhatsAppFab from "../components/enquiry/WhatsAppFab.jsx";
import AiStylist from "../components/ai/AiStylist.jsx";
import HomePage from "../pages/HomePage.jsx";
import ProductPage from "../pages/ProductPage.jsx";
import ShopPage from "../pages/ShopPage.jsx";
import CollectionsPage from "../pages/CollectionsPage.jsx";
import WishlistPage from "../pages/WishlistPage.jsx";
import EnquiryPage from "../pages/EnquiryPage.jsx";
import AboutPage from "../pages/AboutPage.jsx";
import ContactPage from "../pages/ContactPage.jsx";
import NotFoundPage from "../pages/NotFoundPage.jsx";
import {
  useBodyLock,
  useEscapeClose,
  useLoader,
  useReveal,
  useScroll,
  useSelectionRestore,
} from "../hooks/useStorefrontEffects.js";
import { useSelections } from "../hooks/useSelections.js";
import { useEnquiry } from "../hooks/useEnquiry.js";

export default function App({ catalog, path = "/", site = "", number = "", apiError = "" }) {
  const { products, categories, collections, homepage } = catalog;
  const [route, setRoute] = useState(path);
  const [wishlist, setWishlist] = useState([]),
    [basket, setBasket] = useState([]),
    [notice, setNotice] = useState(apiError),
    [query, setQuery] = useState(""),
    [limit, setLimit] = useState(12),
    [variant, setVariant] = useState(""),
    [photo, setPhoto] = useState(0),
    [menu, setMenu] = useState(false),
    [search, setSearch] = useState(false),
    [searchText, setSearchText] = useState(""),
    [scrolled, setScrolled] = useState(false),
    [loading, setLoading] = useState(true),
    [ai, setAi] = useState(false),
    [aiInput, setAiInput] = useState(""),
    [aiLog, setAiLog] = useState([]);
  useSelectionRestore({
    products,
    apiError,
    setWishlist,
    setBasket,
    setNotice,
    setPath: setRoute,
    setQuery,
    setLimit,
  });
  useLoader({ setLoading });
  useEscapeClose({ menu, setMenu, setSearch, setAi });
  useScroll({ setScrolled });
  useReveal({ query, path: route, limit, catalog });
  useBodyLock({ search, menu, ai });
  const { persist, wish, add } = useSelections({
    wishlist,
    basket,
    setWishlist,
    setBasket,
    setNotice,
    variant,
  });
  const { enquire, enquireProduct, askAI } = useEnquiry({
    products,
    categories,
    number,
    site,
    variant,
    aiInput,
    setNotice,
    setAiInput,
    setAiLog,
  });
  const product = route.startsWith("/products/")
    ? products.find((p) => route === "/products/" + p.slug + "/")
    : null;
  const waHref =
    (product &&
      productEnquiryLink(
        product,
        number,
        site,
        product.variants.find((v) => v.id === variant)?.label,
      )) ||
    whatsappLink(number, "Hi Shreeji Jewellers, I need help choosing jewellery.") ||
    "/contact/";
  const category = categories.find(
    (c) => route === "/categories/" + c.slug + "/",
  );
  const collection = collections.find(
    (c) => route === "/collections/" + c.slug + "/",
  );
  let content;
  if (route === "/")
    content = (
      <HomePage
        products={products}
        categories={categories}
        collections={collections}
        homepage={homepage}
        wishlist={wishlist}
        wish={wish}
      />
    );
  else if (product)
    content = (
      <ProductPage
        product={product}
        products={products}
        categories={categories}
        path={route}
        site={site}
        wishlist={wishlist}
        wish={wish}
        add={add}
        variant={variant}
        setVariant={setVariant}
        photo={photo}
        setPhoto={setPhoto}
        enquireProduct={enquireProduct}
        setNotice={setNotice}
      />
    );
  else if (route === "/shop/" || category || collection)
    content = (
      <ShopPage
        products={products}
        categories={categories}
        collections={collections}
        category={category}
        collection={collection}
        path={route}
        query={query}
        limit={limit}
        setLimit={setLimit}
        wishlist={wishlist}
        wish={wish}
      />
    );
  else if (route === "/collections/")
    content = (
      <CollectionsPage
        products={products}
        categories={categories}
        collections={collections}
        wishlist={wishlist}
        wish={wish}
      />
    );
  else if (route === "/wishlist/")
    content = (
      <WishlistPage
        products={products}
        categories={categories}
        wishlist={wishlist}
        wish={wish}
      />
    );
  else if (route === "/enquiry/")
    content = (
      <EnquiryPage
        products={products}
        basket={basket}
        wishlist={wishlist}
        persist={persist}
        enquire={enquire}
        setNotice={setNotice}
      />
    );
  else if (route === "/about/")
    content = <AboutPage homepage={homepage} />;
  else if (route === "/contact/")
    content = <ContactPage number={number} setNotice={setNotice} />;
  else content = <NotFoundPage />;
  return (
    <>
      <GoldCursor />
      <Loader loading={loading} />
      <a className="skip" href="#main">
        Skip to content
      </a>
      <AnnouncementBar />
      <Header
        scrolled={scrolled}
        path={route}
        category={category}
        collection={collection}
        wishlistLength={wishlist.length}
        basketLength={basket.length}
        setSearch={setSearch}
        menu={menu}
        setMenu={setMenu}
      />
      <div
        className={"screen" + (menu ? " on" : "")}
        onClick={() => setMenu(false)}
        aria-hidden="true"
      />
      <MobileMenu menu={menu} setMenu={setMenu} setSearch={setSearch} />
      {search && (
        <SearchModal
          products={products}
          searchText={searchText}
          setSearchText={setSearchText}
          setSearch={setSearch}
        />
      )}
      {notice && <Notice notice={notice} setNotice={setNotice} />}
      <main id="main">{content}</main>
      <Footer waHref={waHref} ai={ai} setAi={setAi} />
      <WhatsAppFab waHref={waHref} />
      <AiStylist
        ai={ai}
        setAi={setAi}
        aiLog={aiLog}
        aiInput={aiInput}
        setAiInput={setAiInput}
        askAI={askAI}
      />
    </>
  );
}
