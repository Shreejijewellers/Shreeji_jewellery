import React from "react";
import Hero from "../components/hero/Hero.jsx";
import Reviews from "../components/reviews/Reviews.jsx";
import ProductGrid from "../components/catalogue/ProductGrid.jsx";
import { Image } from "../components/common/Image.jsx";
import { PROMISE_ITEMS } from "../app/constants.js";

function newestFirst(a, b) {
  return (
    String(b.createdAt || "").localeCompare(String(a.createdAt || "")) ||
    a.name.localeCompare(b.name)
  );
}

function HomePage({ products, categories, collections, homepage, wishlist, wish }) {
  const newArrivals = products.filter((p) => p.newArrival).sort(newestFirst);
  const featured = products.filter((p) => p.featured).sort(newestFirst);
  const trending = products.filter((p) => p.trending).sort(newestFirst);

  return (
    <>
      <Hero banners={homepage.banners} />
      {categories.length > 0 && (
        <section className="section">
          <div className="section-title reveal">
            <div className="eyebrow">Shop by categories</div>
            <h2>Find your perfect sparkle.</h2>
            <p>
              Explore contemporary fine-jewellery silhouettes across every
              category.
            </p>
          </div>
          <div className="category-grid">
            {categories.map((c) => (
              <a
                className="category-card reveal"
                key={c.id}
                href={"/categories/" + c.slug + "/"}
              >
                <figure>
                  <Image image={c.image} />
                </figure>
                <div>
                  <h3>{c.name}</h3>
                  <span>Explore →</span>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}
      {newArrivals.length > 0 && (
        <section className="section alt">
          <div className="section-head reveal">
            <div>
              <div className="eyebrow">Latest introductions</div>
              <h2>New light, new icons.</h2>
            </div>
            <a className="text-link" href="/shop/?sort=new">
              View all new arrivals →
            </a>
          </div>
          <ProductGrid
            list={newArrivals}
            categories={categories}
            wishlist={wishlist}
            wish={wish}
          />
        </section>
      )}
      <section className="editorial">
        {homepage.editorial.image && (
          <div className="editorial-img reveal-left">
            <Image image={homepage.editorial.image} className="reveal-left" />
          </div>
        )}
        <div className="editorial-copy reveal-right">
          <div className="eyebrow light">Our collections</div>
          <h2>{homepage.editorial.title}</h2>
          <p>{homepage.editorial.description}</p>
          <a className="btn cream" href="/collections/">
            Explore collections
          </a>
        </div>
      </section>
      {featured.length > 0 && (
        <section className="section">
          <div className="section-head reveal">
            <div>
              <div className="eyebrow">Featured designs</div>
              <h2>Chosen for your story.</h2>
            </div>
          </div>
          <ProductGrid
            list={featured}
            categories={categories}
            wishlist={wishlist}
            wish={wish}
          />
        </section>
      )}
      {trending.length > 0 && (
        <section className="section alt">
          <div className="section-head reveal">
            <div>
              <div className="eyebrow">The trending edit</div>
              <h2>In the spotlight.</h2>
            </div>
            <a className="text-link" href="/shop/">
              Discover all pieces →
            </a>
          </div>
          <ProductGrid
            list={trending}
            categories={categories}
            wishlist={wishlist}
            wish={wish}
          />
        </section>
      )}
      <section className="section alt">
        <div className="section-title reveal">
          <div className="eyebrow">The Shreeji Jewellers experience</div>
          <h2>A little help, beautifully done.</h2>
        </div>
        <div className="promise-grid reveal">
          {PROMISE_ITEMS.map(([icon, title]) => (
            <div key={title}>
              <b>{icon}</b>
              <span>{title}</span>
            </div>
          ))}
        </div>
      </section>
      {homepage.reviews?.length > 0 && (
        <section className="reviews">
          <div className="section-title reveal">
            <div className="eyebrow light">Customer notes</div>
            <h2>People love the experience.</h2>
          </div>
          <Reviews reviews={homepage.reviews} />
        </section>
      )}
      {collections.length > 0 && (
        <section className="section">
          <div className="section-title reveal">
            <div className="eyebrow">Signature edits</div>
            <h2>Stories to discover.</h2>
          </div>
          <div className="mosaic">
            {collections.slice(0, 5).map((c) => (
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
        </section>
      )}
    </>
  );
}

export default HomePage;
