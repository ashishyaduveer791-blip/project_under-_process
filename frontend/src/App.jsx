import { useEffect, useMemo, useState } from "react";
import {
  MapPin,
  Search,
  ShoppingCart,
  Milk,
  Cookie,
  Pill,
  ShoppingBasket,
  CupSoda,
  Croissant,
  Home,
  Plus,
  Minus,
  X,
} from "lucide-react";

import "./App.css";

const API_URL = "http://127.0.0.1:8000/api/v1";
const DEMO_CUSTOMER_ID = 1;

const fallbackCategories = [
  { id: 1, name: "Dairy" },
  { id: 2, name: "Grocery" },
  { id: 3, name: "Snacks" },
  { id: 4, name: "Cold Drinks" },
  { id: 5, name: "Pharmacy" },
  { id: 6, name: "Bakery" },
  { id: 7, name: "Personal Care" },
  { id: 8, name: "Household" },
];

const fallbackProducts = [
  {
    id: 1,
    category_id: 1,
    name: "Amul Taaza Milk",
    brand: "Amul",
    unit: "1 L",
    price: 68,
  },
  {
    id: 2,
    category_id: 1,
    name: "Amul Gold Milk",
    brand: "Amul",
    unit: "1 L",
    price: 72,
  },
  {
    id: 3,
    category_id: 3,
    name: "Lays Classic Salted",
    brand: "Lays",
    unit: "52 g",
    price: 20,
  },
  {
    id: 4,
    category_id: 3,
    name: "Parle-G Biscuits",
    brand: "Parle",
    unit: "100 g",
    price: 10,
  },
  {
    id: 5,
    category_id: 4,
    name: "Coca-Cola",
    brand: "Coca-Cola",
    unit: "750 ml",
    price: 40,
  },
];

function CategoryIcon({ name }) {
  const props = {
    size: 27,
    strokeWidth: 1.8,
  };

  switch (name.toLowerCase()) {
    case "dairy":
      return <Milk {...props} />;

    case "snacks":
      return <Cookie {...props} />;

    case "pharmacy":
      return <Pill {...props} />;

    case "grocery":
      return <ShoppingBasket {...props} />;

    case "cold drinks":
      return <CupSoda {...props} />;

    case "bakery":
      return <Croissant {...props} />;

    default:
      return <Home {...props} />;
  }
}

function App() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);

  const [selectedCategory, setSelectedCategory] = useState(null);
  const [search, setSearch] = useState("");

  const [cart, setCart] = useState({});
  const [cartOpen, setCartOpen] = useState(false);

  const [backendConnected, setBackendConnected] = useState(true);

  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderResult, setOrderResult] = useState(null);
  const [orderError, setOrderError] = useState("");

  const [paymentMethod, setPaymentMethod] = useState("cod");

  useEffect(() => {
    async function loadCatalog() {
      try {
        const [categoriesResponse, productsResponse] =
          await Promise.all([
            fetch(`${API_URL}/catalog/categories`),
            fetch(`${API_URL}/catalog/products`),
          ]);

        if (
          !categoriesResponse.ok ||
          !productsResponse.ok
        ) {
          throw new Error("Backend unavailable");
        }

        const categoryData =
          await categoriesResponse.json();

        const productData =
          await productsResponse.json();

        setCategories(categoryData);
        setProducts(productData);

        setBackendConnected(true);
      } catch (error) {
        console.error(error);

        setCategories(fallbackCategories);
        setProducts(fallbackProducts);

        setBackendConnected(false);
      }
    }

    loadCatalog();
  }, []);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const categoryMatch =
        !selectedCategory ||
        product.category_id === selectedCategory;

      const query = search.trim().toLowerCase();

      const searchMatch =
        !query ||
        product.name
          .toLowerCase()
          .includes(query) ||
        (product.brand || "")
          .toLowerCase()
          .includes(query);

      return categoryMatch && searchMatch;
    });
  }, [
    products,
    selectedCategory,
    search,
  ]);

  function addToCart(product) {
    setCart((current) => ({
      ...current,

      [product.id]:
        (current[product.id] || 0) + 1,
    }));

    setOrderResult(null);
    setOrderError("");
  }

  function removeFromCart(product) {
    setCart((current) => {
      const quantity =
        current[product.id] || 0;

      if (quantity <= 1) {
        const next = { ...current };

        delete next[product.id];

        return next;
      }

      return {
        ...current,

        [product.id]:
          quantity - 1,
      };
    });

    setOrderResult(null);
    setOrderError("");
  }

  const cartProducts =
    products.filter(
      (product) => cart[product.id]
    );

  const cartCount =
    Object.values(cart).reduce(
      (total, quantity) =>
        total + quantity,
      0
    );

  const productTotal =
    cartProducts.reduce(
      (total, product) =>
        total +
        product.price *
        cart[product.id],
      0
    );

  const deliveryFee =
    cartCount > 0 ? 20 : 0;

  const platformFee =
    cartCount > 0 ? 5 : 0;

  const finalTotal =
    productTotal +
    deliveryFee +
    platformFee;

  async function placeOrder() {
    if (cartProducts.length === 0) {
      setOrderError(
        "Your basket is empty."
      );

      return;
    }

    setPlacingOrder(true);
    setOrderError("");
    setOrderResult(null);

    try {
      if (!navigator.geolocation) {
        throw new Error(
          "Location is not supported by this browser."
        );
      }

      const position =
        await new Promise(
          (resolve, reject) => {
            navigator.geolocation.getCurrentPosition(
              resolve,
              reject,
              {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 30000,
              }
            );
          }
        );

      const latitude =
        position.coords.latitude;

      const longitude =
        position.coords.longitude;

      const items =
        cartProducts.map(
          (product) => ({
            product_id: product.id,

            quantity:
              cart[product.id],
          })
        );

      const response = await fetch(
        `${API_URL}/orders`,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            customer_id:
              DEMO_CUSTOMER_ID,

            delivery_address:
              "Customer Current Location",

            delivery_latitude:
              latitude,

            delivery_longitude:
              longitude,

            items,
          }),
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail ||
          "Unable to place order."
        );
      }

      setOrderResult(data);
    } catch (error) {
      console.error(error);

      if (error.code === 1) {
        setOrderError(
          "Please allow location permission so Grami can find nearby shops."
        );
      } else if (error.code === 2) {
        setOrderError(
          "Your current location could not be detected."
        );
      } else if (error.code === 3) {
        setOrderError(
          "Location request timed out. Please try again."
        );
      } else {
        setOrderError(
          error.message ||
          "Something went wrong."
        );
      }
    } finally {
      setPlacingOrder(false);
    }
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="logo-area">
            <div className="brand-logo">
              G
            </div>

            <div>
              <h1>Grami</h1>

              <span>
                Local stores. Fast delivery.
              </span>
            </div>
          </div>

          <button className="location-button">
            <MapPin size={19} />

            <div>
              <small>
                Deliver to
              </small>

              <strong>
                Current Location
              </strong>
            </div>
          </button>

          <button
            className="cart-button"
            onClick={() =>
              setCartOpen(true)
            }
          >
            <ShoppingCart size={21} />

            Cart

            {cartCount > 0 && (
              <span>
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </header>

      <main>
        <section className="hero-section">
          <div className="hero-content">
            <div className="hero-label">
              Hyperlocal delivery
            </div>

            <h2>
              Your neighbourhood,
              <br />

              delivered by{" "}

              <span>
                Grami.
              </span>
            </h2>

            <p>
              Everyday essentials from
              trusted local shops near you.
            </p>

            <div className="search-box">
              <Search size={22} />

              <input
                type="text"
                value={search}
                placeholder="Search milk, biscuits, cold drinks..."
                onChange={(event) =>
                  setSearch(
                    event.target.value
                  )
                }
              />
            </div>

            {!backendConnected && (
              <div className="demo-warning">
                Demo catalogue active.
                Start Grami backend for
                live catalogue data.
              </div>
            )}
          </div>
        </section>

        <section className="content-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">
                EXPLORE
              </p>

              <h3>
                Shop by category
              </h3>
            </div>

            {selectedCategory && (
              <button
                className="clear-button"
                onClick={() =>
                  setSelectedCategory(null)
                }
              >
                Show all
              </button>
            )}
          </div>

          <div className="categories">
            {categories.map(
              (category) => (
                <button
                  key={category.id}
                  className={
                    selectedCategory ===
                      category.id
                      ? "category-card active"
                      : "category-card"
                  }
                  onClick={() => {
                    setSelectedCategory(
                      selectedCategory ===
                        category.id
                        ? null
                        : category.id
                    );
                  }}
                >
                  <div className="category-icon">
                    <CategoryIcon
                      name={
                        category.name
                      }
                    />
                  </div>

                  <span>
                    {category.name}
                  </span>
                </button>
              )
            )}
          </div>
        </section>

        <section className="content-section products-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">
                NEAR YOU
              </p>

              <h3>
                Popular essentials
              </h3>
            </div>

            <span className="delivery-note">
              Delivery from nearby stores
            </span>
          </div>

          <div className="products">
            {filteredProducts.map(
              (product) => {
                const quantity =
                  cart[product.id] || 0;

                return (
                  <article
                    className="product-card"
                    key={product.id}
                  >
                    <div className="product-image">
                      <span>
                        {product.name
                          .charAt(0)
                          .toUpperCase()}
                      </span>
                    </div>

                    <div className="product-info">
                      <small>
                        {product.brand ||
                          "Grami Partner"}
                      </small>

                      <h4>
                        {product.name}
                      </h4>

                      <p>
                        {product.unit}
                      </p>

                      <div className="product-bottom">
                        <strong>
                          ₹{product.price}
                        </strong>

                        {quantity === 0 ? (
                          <button
                            className="add-button"
                            onClick={() =>
                              addToCart(
                                product
                              )
                            }
                          >
                            ADD
                          </button>
                        ) : (
                          <div className="quantity-control">
                            <button
                              onClick={() =>
                                removeFromCart(
                                  product
                                )
                              }
                            >
                              <Minus
                                size={15}
                              />
                            </button>

                            <span>
                              {quantity}
                            </span>

                            <button
                              onClick={() =>
                                addToCart(
                                  product
                                )
                              }
                            >
                              <Plus
                                size={15}
                              />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              }
            )}
          </div>

          {filteredProducts.length ===
            0 && (
              <div className="empty-state">
                No matching products found.
              </div>
            )}
        </section>
      </main>

      {cartOpen && (
        <div
          className="cart-overlay"
          onClick={() =>
            setCartOpen(false)
          }
        >
          <aside
            className="cart-panel"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <div className="cart-header">
              <div>
                <p className="eyebrow">
                  YOUR ORDER
                </p>

                <h3>
                  Grami Basket
                </h3>
              </div>

              <button
                className="close-button"
                onClick={() =>
                  setCartOpen(false)
                }
              >
                <X size={20} />
              </button>
            </div>

            {cartProducts.length ===
              0 ? (
              <div className="empty-cart">
                <ShoppingCart
                  size={42}
                />

                <h4>
                  Your basket is empty
                </h4>

                <p>
                  Add products to start
                  your order.
                </p>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cartProducts.map(
                    (product) => (
                      <div
                        className="cart-item"
                        key={product.id}
                      >
                        <div>
                          <strong>
                            {product.name}
                          </strong>

                          <small>
                            ₹{product.price}
                            {" × "}
                            {
                              cart[
                              product.id
                              ]
                            }
                          </small>
                        </div>

                        <div className="quantity-control">
                          <button
                            onClick={() =>
                              removeFromCart(
                                product
                              )
                            }
                          >
                            <Minus
                              size={14}
                            />
                          </button>

                          <span>
                            {
                              cart[
                              product.id
                              ]
                            }
                          </span>

                          <button
                            onClick={() =>
                              addToCart(
                                product
                              )
                            }
                          >
                            <Plus
                              size={14}
                            />
                          </button>
                        </div>
                      </div>
                    )
                  )}
                </div>

                <div className="bill">
                  <div>
                    <span>
                      Products
                    </span>

                    <span>
                      ₹{productTotal}
                    </span>
                  </div>

                  <div>
                    <span>
                      Delivery fee
                    </span>

                    <span>
                      ₹{deliveryFee}
                    </span>
                  </div>

                  <div>
                    <span>
                      Platform fee
                    </span>

                    <span>
                      ₹{platformFee}
                    </span>
                  </div>

                  <div className="bill-total">
                    <strong>
                      Total
                    </strong>

                    <strong>
                      ₹{finalTotal}
                    </strong>
                  </div>
                </div>

                <div className="payment-options">
                  <strong>
                    Payment method
                  </strong>

                  <label>
                    <input
                      type="radio"
                      name="payment"
                      value="cod"
                      checked={
                        paymentMethod ===
                        "cod"
                      }
                      onChange={() =>
                        setPaymentMethod(
                          "cod"
                        )
                      }
                    />

                    Cash on Delivery
                  </label>

                  <label>
                    <input
                      type="radio"
                      name="payment"
                      value="online"
                      checked={
                        paymentMethod ===
                        "online"
                      }
                      onChange={() =>
                        setPaymentMethod(
                          "online"
                        )
                      }
                    />

                    UPI / Online Payment
                  </label>
                </div>

                <button
                  className="checkout-button"
                  disabled={placingOrder}
                  onClick={placeOrder}
                >
                  {placingOrder
                    ? "Finding nearby shops..."
                    : `Place Order · ₹${finalTotal}`}
                </button>

                {orderError && (
                  <div className="order-message error">
                    {orderError}
                  </div>
                )}

                {orderResult && (
                  <div className="order-message success">
                    <strong>
                      Order #
                      {
                        orderResult.order_id
                      }{" "}
                      placed ✓
                    </strong>

                    <span>
                      {orderResult.shops_notified >
                        0
                        ? `${orderResult.shops_notified} nearby shop(s) notified within ${orderResult.search_radius_km} km.`
                        : "No active nearby shop found yet."}
                    </span>
                  </div>
                )}
              </>
            )}
          </aside>
        </div>
      )}

      <nav className="mobile-nav">
        <button>
          <Home size={20} />
          Home
        </button>

        <button>
          <Search size={20} />
          Search
        </button>

        <button
          onClick={() =>
            setCartOpen(true)
          }
        >
          <ShoppingCart size={20} />
          Cart
        </button>
      </nav>
    </div>
  );
}

export default App;
