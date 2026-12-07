import React, { useEffect, useRef, useState } from "react";
import LoadingScreen from "../components/auth/LoadingScreen.jsx";
import LoginScreen from "../components/auth/LoginScreen.jsx";
import AdminHeader from "../components/layout/AdminHeader.jsx";
import Hero from "../components/layout/Hero.jsx";
import StatusStats from "../components/layout/StatusStats.jsx";
import TabNav from "../components/layout/TabNav.jsx";
import Toast from "../components/layout/Toast.jsx";
import BannersTab from "../features/banners/BannersTab.jsx";
import LeadsTab from "../features/leads/LeadsTab.jsx";
import ProductsTab from "../features/products/ProductsTab.jsx";
import ReviewsTab from "../features/reviews/ReviewsTab.jsx";
import SettingsTab from "../features/settings/SettingsTab.jsx";
import TaxonomyTab from "../features/taxonomy/TaxonomyTab.jsx";
import { useBanners } from "../hooks/useBanners.js";
import { useCatalogue } from "../hooks/useCatalogue.js";
import { useCloudinaryUpload } from "../hooks/useCloudinaryUpload.js";
import { useProducts } from "../hooks/useProducts.js";
import { useReviews } from "../hooks/useReviews.js";
import { useSession } from "../hooks/useSession.js";
import { useTaxonomy } from "../hooks/useTaxonomy.js";
import { useToast } from "../hooks/useToast.js";
import { ENDPOINTS, fetchJson } from "../lib/api.js";
import { emptyBannerForm, emptyCatalog, emptyProductForm, emptyReviewForm } from "./constants.js";

export default function App() {
  const [session, setSession] = useState(null);
  const [catalog, setCatalog] = useState(emptyCatalog);
  const [config, setConfig] = useState({});
  const [tab, setTab] = useState("products");
  const [productForm, setProductForm] = useState(emptyProductForm);
  const [bannerForm, setBannerForm] = useState(emptyBannerForm);
  const [reviewForm, setReviewForm] = useState(emptyReviewForm);
  const [bannerPreview, setBannerPreview] = useState("");
  const [status, setStatus] = useState("Connecting…");
  const [toastText, setToastText] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const toastTimer = useRef(null);

  function resetAdminState() {
    setCatalog(emptyCatalog);
    setConfig({});
    setProductForm(emptyProductForm);
    setBannerForm(emptyBannerForm);
    setReviewForm(emptyReviewForm);
    setBannerPreview("");
    setTab("products");
    setPassword("");
    setSaving(false);
  }

  function handleUnauthorized() {
    resetAdminState();
    setSession(false);
    setStatus("Session expired. Sign in again.");
  }

  const toast = useToast(setToastText, toastTimer);
  const { loadCatalogue, mutateCatalogue, saveHomepage } = useCatalogue({
    catalog,
    setCatalog,
    setConfig,
    setProductForm,
    setStatus,
    setSaving,
    toast,
    onUnauthorized: handleUnauthorized,
  });
  const { login, logout } = useSession({
    password,
    setPassword,
    setSession,
    setStatus,
    toast,
    loadCatalogue,
    resetAdminState,
  });
  const uploadImage = useCloudinaryUpload({ config, setStatus });
  const { resetProductForm, editProduct, saveProduct, removeProduct } = useProducts({
    catalog,
    productForm,
    setProductForm,
    setTab,
    toast,
    mutateCatalogue,
  });
  const { addBanner, toggleBanner, removeBanner } = useBanners({
    catalog,
    bannerForm,
    setBannerForm,
    setBannerPreview,
    toast,
    saveHomepage,
  });
  const { addReview, removeReview } = useReviews({
    catalog,
    reviewForm,
    setReviewForm,
    toast,
    saveHomepage,
  });
  const taxonomy = useTaxonomy({ catalog, mutateCatalogue, toast });

  useEffect(() => {
    fetchJson(ENDPOINTS.session)
      .then((data) => {
        setSession(Boolean(data.authenticated));
        if (data.authenticated)
          return loadCatalogue().catch((error) => {
            if (error.status !== 401) setStatus("Catalogue unavailable");
          });
        setStatus("Password required");
      })
      .catch(() => {
        setSession(false);
        setStatus("Admin service unavailable");
      });
    return () => clearTimeout(toastTimer.current);
  }, []);

  async function prepImage(event) {
    const input = event.currentTarget;
    try {
      const result = await uploadImage(event.target.files?.[0], 980, 1100, 0.8);
      if (!result) return;
      setProductForm((form) => ({
        ...form,
        images: [...form.images, { url: result.url, alt: form.name || "Product image" }],
      }));
      toast("Image uploaded to Cloudinary.");
    } catch (error) {
      setStatus("Image upload failed");
      toast(error.message, 5000);
    } finally {
      input.value = "";
    }
  }

  async function prepBannerImage(event) {
    const input = event.currentTarget;
    try {
      const result = await uploadImage(event.target.files?.[0], 1800, 1200, 0.84);
      if (!result) return;
      setBannerPreview(result.url);
      setBannerForm((form) => ({ ...form, bImage: result.url }));
      toast("Banner uploaded to Cloudinary.");
    } catch (error) {
      setStatus("Image upload failed");
      toast(error.message, 5000);
    } finally {
      input.value = "";
    }
  }

  async function prepTaxonomyImage(kind, item, event) {
    const input = event.currentTarget;
    try {
      const result = await uploadImage(event.target.files?.[0], 980, 1260, 0.82);
      if (!result) return;
      const label = kind === "categories" ? "category" : "collection";
      const name =
        item?.name ||
        taxonomy.forms[kind] ||
        (kind === "categories" ? "Category" : "Collection");
      const image = { url: result.url, alt: `${name} ${label} image` };
      if (item) {
        const saved = await taxonomy.setImage(kind, item.id, image);
        if (saved) toast("Image uploaded to Cloudinary.");
      } else {
        taxonomy.setNewImage(kind, image);
        toast("Image uploaded to Cloudinary.");
      }
    } catch (error) {
      setStatus("Image upload failed");
      toast(error.message, 5000);
    } finally {
      input.value = "";
    }
  }

  function removeTaxonomyImage(kind, item) {
    if (item) return taxonomy.setImage(kind, item.id, null);
    taxonomy.setNewImage(kind, null);
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(catalog, null, 2)], {
      type: "application/json",
    });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = "shreeji-catalogue-backup.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  function openStore() {
    if (!config.siteUrl) return toast("Storefront URL is not configured.", 4000);
    window.open(config.siteUrl, "_blank", "noopener");
  }

  function reloadCatalogue() {
    return loadCatalogue()
      .then(() => toast("Catalogue reloaded."))
      .catch((error) => {
        if (error.status !== 401) toast(error.message, 5000);
      });
  }

  if (session === null)
    return <LoadingScreen status={status} />;

  if (!session)
    return (
      <LoginScreen
        status={status}
        password={password}
        setPassword={setPassword}
        login={login}
      />
    );

  const products = catalog.products || [];
  const categories = catalog.categories || [];
  const collections = catalog.collections || [];
  const banners = catalog.homepage?.banners || [];
  const reviews = catalog.homepage?.reviews || [];
  const categoryOptions = [...categories];
  if (productForm.cat && !categoryOptions.some((item) => item.id === productForm.cat))
    categoryOptions.push({ id: productForm.cat, name: productForm.cat });

  return (
    <>
      <AdminHeader onOpenStore={openStore} onLogout={logout} />
      <main>
        <Hero status={status} />
        <div className="note" id="adminNote">
          <b>MongoDB-backed admin:</b> Add, edit and remove products, banners and reviews here. Saves are validated by the server and stored in MongoDB.
        </div>
        <StatusStats products={products} reviews={reviews} />
        <TabNav tab={tab} setTab={setTab} />

        {tab === "products" && (
          <ProductsTab
            products={products}
            categories={categories}
            collectionOptions={collections}
            productForm={productForm}
            categoryOptions={categoryOptions}
            saving={saving}
            setProductForm={setProductForm}
            saveProduct={saveProduct}
            prepImage={prepImage}
            resetProductForm={resetProductForm}
            editProduct={editProduct}
            removeProduct={removeProduct}
          />
        )}

        {tab === "categories" && (
          <TaxonomyTab
            kind="categories"
            title="Categories"
            items={categories}
            form={taxonomy.forms.categories}
            newImage={taxonomy.newImages.categories}
            saving={saving}
            setForm={(value) => taxonomy.setForm("categories", value)}
            onAdd={(event) => taxonomy.add("categories", event)}
            onRename={(id, value) => taxonomy.rename("categories", id, value)}
            onToggle={(id) => taxonomy.toggle("categories", id)}
            onRemove={(id) => taxonomy.remove("categories", id)}
            onUploadImage={(item, event) => prepTaxonomyImage("categories", item, event)}
            onRemoveImage={(item) => removeTaxonomyImage("categories", item)}
          />
        )}

        {tab === "collections" && (
          <TaxonomyTab
            kind="collections"
            title="Collections"
            items={collections}
            form={taxonomy.forms.collections}
            newImage={taxonomy.newImages.collections}
            saving={saving}
            setForm={(value) => taxonomy.setForm("collections", value)}
            onAdd={(event) => taxonomy.add("collections", event)}
            onRename={(id, value) => taxonomy.rename("collections", id, value)}
            onToggle={(id) => taxonomy.toggle("collections", id)}
            onRemove={(id) => taxonomy.remove("collections", id)}
            onUploadImage={(item, event) => prepTaxonomyImage("collections", item, event)}
            onRemoveImage={(item) => removeTaxonomyImage("collections", item)}
          />
        )}

        {tab === "banners" && (
          <BannersTab
            banners={banners}
            bannerForm={bannerForm}
            bannerPreview={bannerPreview}
            saving={saving}
            setBannerForm={setBannerForm}
            addBanner={addBanner}
            prepBannerImage={prepBannerImage}
            toggleBanner={toggleBanner}
            removeBanner={removeBanner}
          />
        )}

        {tab === "reviews" && (
          <ReviewsTab
            reviews={reviews}
            reviewForm={reviewForm}
            saving={saving}
            setReviewForm={setReviewForm}
            addReview={addReview}
            removeReview={removeReview}
          />
        )}

        {tab === "leads" && <LeadsTab />}

        {tab === "settings" && (
          <SettingsTab
            config={config}
            onReload={reloadCatalogue}
            onExport={exportData}
          />
        )}
      </main>
      <Toast toastText={toastText} />
    </>
  );
}
