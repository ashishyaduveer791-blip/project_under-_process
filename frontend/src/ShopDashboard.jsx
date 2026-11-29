import { useEffect, useState } from "react";

function RequestTimer({ initialSeconds, onExpire }) {
  const [seconds, setSeconds] = useState(initialSeconds ?? 90);

  useEffect(() => {
    setSeconds(initialSeconds ?? 90);
  }, [initialSeconds]);

  useEffect(() => {
    if (seconds <= 0) {
      onExpire?.();
      return;
    }

    const timer = setTimeout(() => {
      setSeconds((current) => Math.max(0, current - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [seconds, onExpire]);

  return (
    <div className={seconds <= 15 ? "request-timer danger" : "request-timer"}>
      {seconds}s
    </div>
  );
}
import {
  Store,
  PackageCheck,
  Bell,
  Bike,
  Star,
  RefreshCw,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import "./ShopDashboard.css";

const API_URL = "http://127.0.0.1:8000/api/v1";

// Pitch MVP demo shop.
// We will replace this with logged-in shop ID later.
const DEMO_SHOP_ID = 1;

function ShopDashboard() {
  const [online, setOnline] = useState(false);
  const [requests, setRequests] = useState([]);
  const [selectedItems, setSelectedItems] = useState({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [newRequestAlert, setNewRequestAlert] = useState(false);
  const [previousRequestCount, setPreviousRequestCount] = useState(0);

  async function loadRequests() {
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/shop-requests/shop/${DEMO_SHOP_ID}`
      );

      if (!response.ok) {
        throw new Error("Unable to load shop requests");
      }

      const data = await response.json();

      if (
        data.length > previousRequestCount &&
        previousRequestCount > 0
      ) {
        setNewRequestAlert(true);
      }

      setPreviousRequestCount(data.length);
      setRequests(data);
    } catch (error) {
      setMessage(
        "No live requests yet. Make sure backend and demo shop are running."
      );
    } finally {
      setLoading(false);
    }
  }

  async function changeShopStatus(nextOnline) {
    setMessage("");

    try {
      const action = nextOnline ? "online" : "offline";

      const response = await fetch(
        `${API_URL}/shops/${DEMO_SHOP_ID}/${action}`,
        {
          method: "PATCH",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to update shop status");
      }

      setOnline(nextOnline);

      setMessage(
        nextOnline
          ? "Shop is online and ready for Grami requests."
          : "Shop is offline."
      );

      if (nextOnline) {
        loadRequests();
      }
    } catch (error) {
      setMessage(error.message);
    }
  }

  function toggleProduct(requestId, productId) {
    setSelectedItems((current) => {
      const requestItems = current[requestId] || [];

      const exists = requestItems.includes(productId);

      return {
        ...current,

        [requestId]: exists
          ? requestItems.filter((id) => id !== productId)
          : [...requestItems, productId],
      };
    });
  }

  async function submitResponse(requestId) {
    const availableProductIds =
      selectedItems[requestId] || [];

    try {
      const response = await fetch(
        `${API_URL}/shop-requests/${requestId}/respond`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            available_product_ids: availableProductIds,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to respond");
      }

      setMessage(
        `${data.available_items}/${data.total_items} products confirmed.`
      );

      await loadRequests();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function rejectRequest(requestId) {
    setSelectedItems((current) => ({
      ...current,
      [requestId]: [],
    }));

    try {
      const response = await fetch(
        `${API_URL}/shop-requests/${requestId}/respond`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            available_product_ids: [],
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to reject request");
      }

      setMessage("Basket request rejected.");
      await loadRequests();
    } catch (error) {
      setMessage(error.message);
    }
  }

  useEffect(() => {
    loadRequests();

    const timer = setInterval(loadRequests, 10000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="shop-app">
      <aside className="shop-sidebar">
        <div className="shop-brand">
          <div>G</div>

          <section>
            <strong>Grami</strong>
            <span>Shop Partner</span>
          </section>
        </div>

        <nav>
          <button className="active">
            <Store size={19} />
            Dashboard
          </button>

          <button>
            <Bell size={19} />
            Requests
          </button>

          <button>
            <PackageCheck size={19} />
            Orders
          </button>

          <button>
            <Bike size={19} />
            Pickups
          </button>
        </nav>

        <div className="shop-score">
          <Star size={20} />

          <div>
            <strong>5.0</strong>
            <span>Grami rating</span>
          </div>
        </div>
      </aside>

      <main className="shop-main">
        <header className="shop-topbar">
          <div>
            <p>GRAMI PARTNER</p>
            <h1>Shop Dashboard</h1>
          </div>

          <button
            className={online ? "status online" : "status"}
            onClick={() => changeShopStatus(!online)}
          >
            <span />
            {online ? "ONLINE" : "GO ONLINE"}
          </button>
        </header>

        {newRequestAlert && (
          <div className="new-order-alert">
            <div>
              <strong>?? NEW GRAMI ORDER</strong>
              <span>A nearby customer basket has arrived.</span>
            </div>

            <button
              type="button"
              onClick={() => setNewRequestAlert(false)}
            >
              View Request
            </button>
          </div>
        )}

        <section className="shop-welcome">
          <div>
            <span className="shop-label">TODAY</span>

            <h2>
              {online
                ? "Your shop is accepting Grami orders."
                : "Ready to start selling?"}
            </h2>

            <p>
              Confirm the products you actually have available.
              Grami will handle customer matching and delivery.
            </p>
          </div>

          <Store size={70} strokeWidth={1.2} />
        </section>

        <section className="shop-stats">
          <article>
            <span>New requests</span>
            <strong>{requests.length}</strong>
          </article>

          <article>
            <span>Reliability</span>
            <strong>100%</strong>
          </article>

          <article>
            <span>Rider pickups</span>
            <strong>0</strong>
          </article>

          <article>
            <span>Today's sales</span>
            <strong>₹0</strong>
          </article>
        </section>

        <section className="request-section">
          <div className="request-heading">
            <div>
              <p>LIVE DEMAND</p>
              <h2>Customer basket requests</h2>
            </div>

            <button onClick={loadRequests}>
              <RefreshCw size={17} />
              Refresh
            </button>
          </div>

          {message && (
            <div className="shop-message">
              {message}
            </div>
          )}

          {loading && requests.length === 0 && (
            <div className="empty-requests">
              Loading Grami requests...
            </div>
          )}

          {!loading && requests.length === 0 && (
            <div className="empty-requests">
              <Bell size={42} />

              <h3>No new basket requests</h3>

              <p>
                New nearby customer requests will appear here.
              </p>
            </div>
          )}

          <div className="request-grid">
            {requests.map((request) => {
              const selected =
                selectedItems[request.request_id] || [];

              return (
                <article
                  className="request-card"
                  key={request.request_id}
                >
                  <div className="request-card-top">
                    <div>
                      <span>
                        REQUEST #{request.request_id}
                      </span>

                      <h3>
                        Order #{request.order_id}
                      </h3>
                    </div>

                    <RequestTimer
                      initialSeconds={request.seconds_remaining}
                      onExpire={loadRequests}
                    />
                  </div>

                  <p className="instruction">
                    Tick every product currently available in your shop.
                  </p>

                  <div className="request-items">
                    {request.items.map((item) => {
                      const checked =
                        selected.includes(item.product_id);

                      return (
                        <label
                          className={
                            checked
                              ? "request-item selected"
                              : "request-item"
                          }
                          key={item.id}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              toggleProduct(
                                request.request_id,
                                item.product_id
                              )
                            }
                          />

                          <div>
                            <strong>
                              {item.product_name || `Product #${item.product_id}`}
                            </strong>

                            <span>
                              {item.brand && `${item.brand} · `}
                              {item.unit && `${item.unit} · `}
                              Qty: {item.quantity} · ?{item.unit_price}
                            </span>
                          </div>

                          {checked && (
                            <CheckCircle2 size={20} />
                          )}
                        </label>
                      );
                    })}
                  </div>

                  <div className="request-actions">
                    <button
                      className="reject-request"
                      onClick={() =>
                        rejectRequest(request.request_id)
                      }
                    >
                      <XCircle size={17} />
                      Not Available
                    </button>

                    <button
                      className="accept-request"
                      disabled={selected.length === 0}
                      onClick={() =>
                        submitResponse(request.request_id)
                      }
                    >
                      <CheckCircle2 size={17} />
                      Confirm {selected.length}/{request.items.length}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

export default ShopDashboard;





