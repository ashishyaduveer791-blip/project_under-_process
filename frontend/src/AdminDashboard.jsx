import { useEffect, useState } from "react";
import {
  Bike,
  ClipboardList,
  RefreshCw,
  ShoppingBag,
  Store,
  Truck,
} from "lucide-react";
import "./AdminDashboard.css";

const API_URL = "http://127.0.0.1:8000/api/v1";

function formatStatus(value) {
  if (!value) return "WAITING";

  return String(value)
    .replaceAll("_", " ")
    .toUpperCase();
}

function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [businessSettings, setBusinessSettings] = useState({
    merchant_commission_percent: 5,
    platform_fee: 5,
    base_delivery_charge: 22,
  });

  const [settingsMessage, setSettingsMessage] = useState("");
  const [feedbacks, setFeedbacks] = useState([]);

  async function loadFeedbacks() {
    try {
      const response = await fetch(`${API_URL}/feedback`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Unable to load feedback"
        );
      }

      setFeedbacks(Array.isArray(result) ? result : []);
    } catch (err) {
      console.error("Feedback error:", err);
    }
  }

  async function loadBusinessSettings() {
    try {
      const response = await fetch(
        `${API_URL}/admin/business-settings`
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Unable to load business settings"
        );
      }

      setBusinessSettings(result);
    } catch (err) {
      setSettingsMessage(err.message);
    }
  }

  async function saveBusinessSettings() {
    setSettingsMessage("Saving...");

    try {
      const response = await fetch(
        `${API_URL}/admin/business-settings`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            merchant_commission_percent: Number(
              businessSettings.merchant_commission_percent
            ),
            platform_fee: Number(
              businessSettings.platform_fee
            ),
            base_delivery_charge: Number(
              businessSettings.base_delivery_charge
            ),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Unable to save settings"
        );
      }

      setBusinessSettings({
        merchant_commission_percent:
          result.merchant_commission_percent,
        platform_fee: result.platform_fee,
        base_delivery_charge:
          result.base_delivery_charge,
      });

      setSettingsMessage(
        "Business settings saved successfully."
      );

      await loadDashboard();
    } catch (err) {
      setSettingsMessage(err.message);
    }
  }

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/admin/dashboard`
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Unable to load admin dashboard"
        );
      }

      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function refreshEverything() {
    await Promise.all([
      loadDashboard(),
      loadBusinessSettings(),
      loadFeedbacks(),
    ]);
  }

  useEffect(() => {
    refreshEverything();

    const timer = setInterval(() => {
      loadDashboard();
      loadFeedbacks();
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  const stats = data?.stats;
  const economics = data?.economics;

  const averageShopRating =
    feedbacks.length > 0
      ? (
        feedbacks.reduce(
          (total, feedback) =>
            total + Number(feedback.shop_rating || 0),
          0
        ) / feedbacks.length
      ).toFixed(1)
      : "0.0";

  const averageRiderRating =
    feedbacks.length > 0
      ? (
        feedbacks.reduce(
          (total, feedback) =>
            total + Number(feedback.rider_rating || 0),
          0
        ) / feedbacks.length
      ).toFixed(1)
      : "0.0";

  return (
    <div className="admin-app">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div>G</div>

          <section>
            <strong>Grami</strong>
            <span>Admin Control</span>
          </section>
        </div>

        <nav>
          <button className="active">
            <ClipboardList size={19} />
            Overview
          </button>

          <button>
            <ShoppingBag size={19} />
            Orders
          </button>

          <button>
            <Store size={19} />
            Shops
          </button>

          <button>
            <Bike size={19} />
            Riders
          </button>
        </nav>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <p>GRAMI OPERATIONS</p>
            <h1>Admin Dashboard</h1>
          </div>

          <button onClick={refreshEverything}>
            <RefreshCw size={17} />
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </header>

        {error && (
          <div className="admin-error">{error}</div>
        )}

        {stats && (
          <>
            <section className="admin-stats">
              <article>
                <ClipboardList size={22} />
                <span>Total Orders</span>
                <strong>{stats.total_orders}</strong>
              </article>

              <article>
                <Truck size={22} />
                <span>Active Orders</span>
                <strong>{stats.active_orders}</strong>
              </article>

              <article>
                <Store size={22} />
                <span>Online Shops</span>
                <strong>
                  {stats.online_shops}/{stats.total_shops}
                </strong>
              </article>

              <article>
                <Bike size={22} />
                <span>Online Riders</span>
                <strong>
                  {stats.online_riders}/{stats.total_riders}
                </strong>
              </article>
            </section>

            <section className="business-settings-panel">
              <div className="business-settings-heading">
                <div>
                  <p>ADMIN CONTROL</p>
                  <h2>Business Settings</h2>
                </div>

                <span>Applies to new orders</span>
              </div>

              <div className="business-settings-grid">
                <label>
                  <span>Merchant Commission</span>

                  <div className="setting-input">
                    <input
                      type="number"
                      min="0"
                      max="30"
                      step="0.5"
                      value={
                        businessSettings.merchant_commission_percent
                      }
                      onChange={(event) =>
                        setBusinessSettings({
                          ...businessSettings,
                          merchant_commission_percent:
                            event.target.value,
                        })
                      }
                    />

                    <strong>%</strong>
                  </div>

                  <small>
                    Commission charged to merchant
                  </small>
                </label>

                <label>
                  <span>Platform Fee</span>

                  <div className="setting-input">
                    <strong>₹</strong>

                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={businessSettings.platform_fee}
                      onChange={(event) =>
                        setBusinessSettings({
                          ...businessSettings,
                          platform_fee: event.target.value,
                        })
                      }
                    />
                  </div>

                  <small>Customer platform fee</small>
                </label>

                <label>
                  <span>Base Delivery Charge</span>

                  <div className="setting-input">
                    <strong>₹</strong>

                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={
                        businessSettings.base_delivery_charge
                      }
                      onChange={(event) =>
                        setBusinessSettings({
                          ...businessSettings,
                          base_delivery_charge:
                            event.target.value,
                        })
                      }
                    />
                  </div>

                  <small>
                    Current base charge for 0–2 km
                  </small>
                </label>
              </div>

              <div className="settings-actions">
                <div>
                  {settingsMessage && (
                    <span>{settingsMessage}</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={saveBusinessSettings}
                >
                  Save Settings
                </button>
              </div>

              <div className="settings-note">
                Distance expansion pricing will be handled
                separately. Current base service radius is 2 km.
              </div>
            </section>

            {economics && (
              <section className="economics-panel">
                <div className="economics-heading">
                  <div>
                    <p>BUSINESS ECONOMICS</p>
                    <h2>How Grami Makes Money</h2>
                  </div>

                  <span>Demo assumptions</span>
                </div>

                <div className="economics-grid">
                  <article>
                    <span>Total GMV</span>
                    <strong>
                      ₹{Number(economics.total_gmv).toFixed(2)}
                    </strong>
                    <small>Product value transacted</small>
                  </article>

                  <article>
                    <span>Merchant Commission</span>
                    <strong>
                      ₹{Number(
                        economics.merchant_commission
                      ).toFixed(2)}
                    </strong>
                    <small>
                      {economics.commission_rate}% of product value
                    </small>
                  </article>

                  <article>
                    <span>Platform Fees</span>
                    <strong>
                      ₹{Number(
                        economics.platform_fees
                      ).toFixed(2)}
                    </strong>
                    <small>Customer platform revenue</small>
                  </article>

                  {economics.delivery_fees != null && (
                    <article>
                      <span>Delivery Charges</span>
                      <strong>
                        ₹{Number(
                          economics.delivery_fees
                        ).toFixed(2)}
                      </strong>
                      <small>
                        Collected for fulfilment
                      </small>
                    </article>
                  )}

                  <article className="revenue-card">
                    <span>Grami Revenue</span>
                    <strong>
                      ₹{Number(
                        economics.grami_revenue
                      ).toFixed(2)}
                    </strong>
                    <small>
                      Commission + platform fees
                    </small>
                  </article>
                </div>

                <div className="economics-formula">
                  <span>Grami Revenue</span>
                  <strong>
                    Merchant Commission + Platform Fee
                  </strong>
                  <p>
                    Delivery charges are shown separately because
                    they are primarily intended to cover fulfilment
                    costs.
                  </p>
                </div>
              </section>
            )}

            <section className="admin-panel">
              <div className="admin-panel-title">
                <div>
                  <p>LIVE OPERATIONS</p>
                  <h2>Recent Orders</h2>
                </div>
              </div>

              <div className="admin-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Product Value</th>
                      <th>Commission</th>
                      <th>Platform Fee</th>
                      <th>Delivery</th>
                      <th>Grami Revenue</th>
                      <th>Shop</th>
                      <th>Rider</th>
                      <th>Order Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {data.orders.map((order) => (
                      <tr key={order.id}>
                        <td>
                          <strong>#{order.id}</strong>
                        </td>

                        <td>
                          ₹{Number(
                            order.product_total || 0
                          ).toFixed(2)}
                        </td>

                        <td>
                          ₹{Number(
                            order.merchant_commission || 0
                          ).toFixed(2)}
                        </td>

                        <td>
                          ₹{Number(
                            order.platform_fee || 0
                          ).toFixed(2)}
                        </td>

                        <td>
                          ₹{Number(
                            order.delivery_fee || 0
                          ).toFixed(2)}
                        </td>

                        <td>
                          <strong className="order-revenue">
                            ₹{Number(
                              order.grami_revenue || 0
                            ).toFixed(2)}
                          </strong>
                        </td>

                        <td>
                          {order.shop_name || "Searching"}
                        </td>

                        <td>
                          {order.rider_id
                            ? `Rider #${order.rider_id}`
                            : "Waiting"}
                        </td>

                        <td>
                          <span className="admin-status">
                            {formatStatus(order.status)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="feedback-admin-panel">
              <div className="feedback-admin-heading">
                <div>
                  <p>QUALITY CONTROL</p>
                  <h2>Customer Feedback</h2>
                </div>

                <span>
                  {feedbacks.length} Reviews
                </span>
              </div>

              <div className="feedback-stats">
                <article>
                  <span>Average Shop Rating</span>
                  <strong>
                    {averageShopRating} ★
                  </strong>
                </article>

                <article>
                  <span>Average Rider Rating</span>
                  <strong>
                    {averageRiderRating} ★
                  </strong>
                </article>

                <article>
                  <span>Total Feedback</span>
                  <strong>{feedbacks.length}</strong>
                </article>
              </div>

              {feedbacks.length === 0 ? (
                <div className="feedback-empty">
                  No customer feedback submitted yet.
                </div>
              ) : (
                <div className="feedback-admin-list">
                  {feedbacks.map((feedback) => (
                    <article
                      className="feedback-admin-card"
                      key={feedback.id}
                    >
                      <div className="feedback-admin-top">
                        <div>
                          <small>
                            ORDER #{feedback.order_id}
                          </small>
                          <strong>Customer Review</strong>
                        </div>

                        <span>
                          Shop #{feedback.shop_id}
                          {" · "}
                          Rider #{feedback.rider_id}
                        </span>
                      </div>

                      <div className="feedback-ratings">
                        <div>
                          <span>Shop</span>
                          <strong>
                            {feedback.shop_rating} ★
                          </strong>
                        </div>

                        <div>
                          <span>Delivery Partner</span>
                          <strong>
                            {feedback.rider_rating} ★
                          </strong>
                        </div>
                      </div>

                      {feedback.comment && (
                        <blockquote>
                          “{feedback.comment}”
                        </blockquote>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="admin-panel">
              <div className="admin-panel-title">
                <div>
                  <p>PARTNERS</p>
                  <h2>Grami Shops</h2>
                </div>
              </div>

              <div className="shop-admin-grid">
                {data.shops.map((shop) => (
                  <article key={shop.id}>
                    <div className="shop-admin-top">
                      <div>
                        <small>SHOP #{shop.id}</small>
                        <h3>{shop.shop_name}</h3>
                      </div>

                      <span
                        className={
                          shop.is_online
                            ? "shop-online"
                            : "shop-offline"
                        }
                      >
                        {shop.is_online
                          ? "ONLINE"
                          : "OFFLINE"}
                      </span>
                    </div>

                    <p>{shop.address}</p>

                    <div className="shop-admin-meta">
                      <span>
                        Rating{" "}
                        <strong>
                          {shop.rating ?? "N/A"} ★
                        </strong>
                      </span>

                      <span>
                        Reliability{" "}
                        <strong>
                          {shop.reliability_score}%
                        </strong>
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;