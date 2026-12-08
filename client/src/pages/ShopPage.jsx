import React from "react";
import ProductGrid from "../components/catalogue/ProductGrid.jsx";
import { selectProducts } from "../components/catalogue/selectProducts.js";

function ShopPage({
  products,
  categories,
  collections,
  category,
  collection,
  path,
  query,
  limit,
  setLimit,
  wishlist,
  wish,
}) {
  const params = new URLSearchParams(query);
  if (category) params.set("category", category.id);
  if (collection) params.set("collection", collection.id);
  const list = selectProducts(products, params);
  const navigate = (nextPath, next) => {
    const search = next.toString();
    window.history.pushState({}, "", nextPath + (search ? "?" + search : ""));
    window.dispatchEvent(new Event("popstate"));
  };
  const setCategory = (id) => {
    const next = new URLSearchParams(query);
    next.delete("category");
    next.delete("collection");
    const target = categories.find((item) => item.id === id);
    if (!id) navigate("/shop/", next);
    else if (target) navigate(`/categories/${target.slug}/`, next);
    else {
      next.set("category", id);
      navigate("/shop/", next);
    }
  };
  return (
    <>
      <section className="pagehero reveal">
        <div className="eyebrow">
          {category
            ? "Category"
            : collection
              ? "Collection"
              : "Fine jewellery"}
        </div>
        <h1>{category?.name || collection?.name || "Shop."}</h1>
        <p>
          {category?.description ||
            collection?.description ||
            "Browse the complete catalogue with category filters, sorting and enquiry selections."}
        </p>
      </section>
      <section className="section">
        <div className="shop-tools">
          <div className="filters" aria-label="Filter by category">
            {[{ id: "", name: "All" }, ...categories].map((c) => (
              <button
                key={c.id || "all"}
                type="button"
                className={
                  "filter" +
                  ((params.get("category") || "") === c.id ? " on" : "")
                }
                aria-pressed={(params.get("category") || "") === c.id}
                onClick={() => setCategory(c.id)}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
        <form
          key={query}
          className="tools"
          onSubmit={(e) => {
            e.preventDefault();
            const p = new URLSearchParams(new FormData(e.currentTarget));
            navigate(path, p);
          }}
        >
          <label>
            Search
            <input
              name="q"
              defaultValue={params.get("q") || ""}
              placeholder="Name or product code"
            />
          </label>
          {params.get("category") && (
            <input
              type="hidden"
              name="category"
              value={params.get("category")}
            />
          )}
          {[
            ["collection", collections],
            [
              "material",
              [
                ...new Set(products.map((p) => p.material).filter(Boolean)),
              ].map((n) => ({ id: n, name: n })),
            ],
          ]
            .filter(([, options]) => options.length)
            .map(([key, options]) => (
              <label key={key}>
                {key}
                <select name={key} defaultValue={params.get(key) || ""}>
                  <option value="">All</option>
                  {options.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          <label>
            Sort
            <select
              name="sort"
              defaultValue={params.get("sort") || "featured"}
            >
              <option value="featured">Featured</option>
              <option value="name">Name A–Z</option>
              <option value="new">Newest</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
            </select>
          </label>
          <button type="submit">Apply</button>
        </form>
        <p aria-live="polite">{list.length} pieces</p>
        <ProductGrid
          list={list.slice(0, limit)}
          categories={categories}
          wishlist={wishlist}
          wish={wish}
        />
        {limit < list.length && (
          <button
            className="btn"
            style={{ marginTop: 28 }}
            onClick={() => setLimit(limit + 12)}
          >
            Discover more
          </button>
        )}
      </section>
    </>
  );
}

export default ShopPage;
