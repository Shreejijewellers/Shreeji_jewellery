import { useEffect } from "react";
import { loadSelections } from "../utils/storage.js";

export function useSelectionRestore({
  products,
  apiError,
  setWishlist,
  setBasket,
  setNotice,
  setPath,
  setQuery,
  setLimit,
}) {
  useEffect(() => {
    let store;
    try {
      store = window.localStorage;
    } catch {}
    const saved = loadSelections(store, products);
    setWishlist(saved.wishlist);
    setBasket(saved.basket);
    setNotice(apiError || saved.notice);
    const change = () => {
      setPath(window.location.pathname);
      setQuery(window.location.search);
      setLimit(12);
    };
    change();
    window.addEventListener("popstate", change);
    return () => window.removeEventListener("popstate", change);
  }, []);
}

export function useLoader({ setLoading }) {
  useEffect(() => {
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timer = setTimeout(() => setLoading(false), reduce ? 0 : 900);
    return () => clearTimeout(timer);
  }, []);
}

export function useEscapeClose({ menu, setMenu, setSearch, setAi }) {
  useEffect(() => {
    const close = (e) => {
      if (e.key !== "Escape") return;
      if (menu) {
        setMenu(false);
        document.querySelector(".mobile-trigger")?.focus();
      }
      setSearch(false);
      setAi(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menu]);
}

export function useScroll({ setScrolled }) {
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
}

export function useReveal({ query, path, limit, catalog }) {
  useEffect(() => {
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const nodes = document.querySelectorAll(
      ".reveal:not(.seen),.reveal-left:not(.seen),.reveal-right:not(.seen)",
    );
    if (reduce) {
      nodes.forEach((n) => n.classList.add("seen"));
      return;
    }
    const obs = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("seen");
            obs.unobserve(entry.target);
          }
        }),
      { threshold: 0.08 },
    );
    nodes.forEach((el, i) => {
      el.style.transitionDelay = Math.min(i % 4, 3) * 0.07 + "s";
      obs.observe(el);
    });
    return () => obs.disconnect();
  }, [query, path, limit, catalog]);
}

export function useBodyLock({ search, menu, ai }) {
  useEffect(() => {
    document.body.classList.toggle("lock", search || menu || ai);
    return () => document.body.classList.remove("lock");
  }, [search, menu, ai]);
}
