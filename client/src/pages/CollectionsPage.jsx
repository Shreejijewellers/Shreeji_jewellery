import React from "react";
import { Image } from "../components/common/Image.jsx";
import ProductGrid from "../components/catalogue/ProductGrid.jsx";

function CollectionsPage({ products, categories, collections, wishlist, wish }) {
  return (
    <>
      <section className="pagehero reveal">
        <div className="eyebrow">Signature edits</div>
        <h1>Collections.</h1>
        <p>
          Curated stories built around proposals, gifting, celebrations and
          effortless everyday jewellery.
        </p>
      </section>
      <section className="section">
        {collections.length ? (
          <div className="mosaic">
            {collections.map((c) => (
              <a
                className="reveal"
                key={c.id}
                href={"/collections/" + c.slug + "/"}
              >
                <Image image={c.image} />
                <span>{c.name}</span>
              </a>
            ))}
          </div>
        ) : (
          <p>Our collections are being prepared.</p>
        )}
      </section>
      {products.length > 0 && (
        <section className="section alt">
          <div className="section-head reveal">
            <div>
              <div className="eyebrow">The full edit</div>
              <h2>Discover every piece.</h2>
            </div>
            <a className="text-link" href="/shop/">
              Shop all →
            </a>
          </div>
          <ProductGrid
            list={products}
            categories={categories}
            wishlist={wishlist}
            wish={wish}
          />
        </section>
      )}
    </>
  );
}

export default CollectionsPage;
