import { useEffect, useRef, useState } from "react";
import {
  Bike,
  Store,
  MapPin,
  PackageCheck,
  Navigation,
  CheckCircle2,
  RefreshCw,
  LocateFixed,
} from "lucide-react";
import "./RiderDashboard.css";

const API_URL = "http://127.0.0.1:8000/api/v1";
const DEMO_RIDER_ID = 1;

function RiderDashboard() {
  const [online, setOnline] = useState(true);
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [tracking, setTracking] = useState(false);
  const [location, setLocation] = useState(null);
  const [deliveryAlert, setDeliveryAlert] = useState(null);
  const [knownDeliveryIds, setKnownDeliveryIds] = useState([]);

  const watchIdRef = useRef(null);

  async function loadDeliveries() {
    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/riders/${DEMO_RIDER_ID}/deliveries`
      );

      if (!response.ok) {
        throw new Error("Unable to load deliveries");
      }

      const data = await response.json();

      const incoming = data.find(
        (delivery) =>
          !knownDeliveryIds.includes(delivery.delivery_id)
      );

      if (incoming && knownDeliveryIds.length > 0) {
        setDeliveryAlert(incoming);
      }

      setKnownDeliveryIds(
        data.map((delivery) => delivery.delivery_id)
      );

      setDeliveries(data);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function sendLocation(latitude, longitude) {
    try {
      const response = await fetch(
        `${API_URL}/tracking/riders/${DEMO_RIDER_ID}/location`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            latitude,
            longitude,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Unable to update rider location");
      }

      setLocation({
        latitude,
        longitude,
      });
    } catch (error) {
      console.error(error);
    }
  }

  function startTracking() {
    if (!navigator.geolocation) {
      setMessage(
        "GPS/location is not supported by this browser."
      );
      return;
    }

    if (watchIdRef.current !== null) {
      return;
    }

    setMessage(
      "Allow location permission to start live tracking."
    );

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        setTracking(true);

        sendLocation(
          latitude,
          longitude
        );
      },

      (error) => {
        setTracking(false);

        if (error.code === 1) {
          setMessage(
            "Location permission denied. Please allow location for Grami Rider."
          );
        } else {
          setMessage(
            "Unable to read rider GPS location."
          );
        }
      },

      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000,
      }
    );

    watchIdRef.current = watchId;
  }

  function stopTracking() {
    if (
      watchIdRef.current !== null &&
      navigator.geolocation
    ) {
      navigator.geolocation.clearWatch(
        watchIdRef.current
      );

      watchIdRef.current = null;
    }

    setTracking(false);
  }

  async function changeRiderStatus(nextOnline) {
    try {
      const action =
        nextOnline
          ? "online"
          : "offline";

      const response = await fetch(
        `${API_URL}/riders/${DEMO_RIDER_ID}/${action}`,
        {
          method: "PATCH",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail ||
            "Unable to change rider status"
        );
      }

      setOnline(nextOnline);

      if (nextOnline) {
        setMessage(
          "You are online. Starting live GPS..."
        );

        startTracking();
        loadDeliveries();
      } else {
        stopTracking();

        setMessage(
          "You are offline."
        );
      }
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function updateDelivery(
    deliveryId,
    action
  ) {
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/riders/deliveries/${deliveryId}/${action}`,
        {
          method: "PATCH",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail ||
            "Unable to update delivery"
        );
      }

      setMessage(
        data.message ||
          "Delivery updated."
      );

      await loadDeliveries();
    } catch (error) {
      setMessage(error.message);
    }
  }

  useEffect(() => {
    loadDeliveries();

    const timer = setInterval(
      loadDeliveries,
      5000
    );

    return () => {
      clearInterval(timer);

      if (
        watchIdRef.current !== null &&
        navigator.geolocation
      ) {
        navigator.geolocation.clearWatch(
          watchIdRef.current
        );
      }
    };
  }, []);

  return (
    <div className="rider-app">
      <header className="rider-header">
        <div className="rider-brand">
          <div className="rider-logo">
            G
          </div>

          <div>
            <h1>Grami Rider</h1>
            <span>
              Delivery Partner
            </span>
          </div>
        </div>

        <button
          className={
            online
              ? "rider-status online"
              : "rider-status"
          }
          onClick={() =>
            changeRiderStatus(!online)
          }
        >
          <span />

          {online
            ? "ONLINE"
            : "GO ONLINE"}
        </button>
      </header>

      <main className="rider-content">
        {deliveryAlert && (
          <div className="new-delivery-alert">
            <div>
              <strong>🛵 NEW DELIVERY ASSIGNED</strong>
              <span>
                Order #{deliveryAlert.order_id} · Pickup from {deliveryAlert.shop_name}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setDeliveryAlert(null)}
            >
              View Delivery
            </button>
          </div>
        )}

        <section className="rider-hero">
          <div>
            <p>
              DELIVERY PARTNER
            </p>

            <h2>
              {deliveries.length > 0
                ? "You have an active delivery."
                : "Ready for your next delivery?"}
            </h2>

            <span>
              Grami automatically assigns
              nearby orders to available
              riders.
            </span>
          </div>

          <Bike
            size={75}
            strokeWidth={1.2}
          />
        </section>

        <section className="gps-card">
          <div className="gps-left">
            <LocateFixed size={25} />

            <div>
              <strong>
                Live GPS Tracking
              </strong>

              <span>
                {tracking
                  ? "Your live location is being shared with Grami."
                  : "Start GPS to enable customer tracking."}
              </span>
            </div>
          </div>

          <button
            className={
              tracking
                ? "gps-button tracking"
                : "gps-button"
            }
            onClick={
              tracking
                ? stopTracking
                : startTracking
            }
          >
            {tracking
              ? "GPS ACTIVE"
              : "START GPS"}
          </button>
        </section>

        {location && (
          <div className="location-debug">
            Rider GPS:{" "}
            {location.latitude.toFixed(6)},
            {" "}
            {location.longitude.toFixed(6)}
          </div>
        )}

        <section className="rider-stats">
          <article>
            <span>
              Active deliveries
            </span>

            <strong>
              {deliveries.length}
            </strong>
          </article>

          <article>
            <span>
              Rider rating
            </span>

            <strong>
              5.0 ★
            </strong>
          </article>

          <article>
            <span>
              GPS
            </span>

            <strong>
              {tracking
                ? "LIVE"
                : "OFF"}
            </strong>
          </article>

          <article>
            <span>
              Status
            </span>

            <strong>
              {online
                ? "Online"
                : "Offline"}
            </strong>
          </article>
        </section>

        <section className="delivery-section">
          <div className="delivery-heading">
            <div>
              <p>
                ACTIVE JOB
              </p>

              <h2>
                Current Delivery
              </h2>
            </div>

            <button
              onClick={loadDeliveries}
            >
              <RefreshCw size={17} />
              Refresh
            </button>
          </div>

          {message && (
            <div className="rider-message">
              {message}
            </div>
          )}

          {loading &&
            deliveries.length === 0 && (
              <div className="no-delivery">
                Checking for deliveries...
              </div>
            )}

          {!loading &&
            deliveries.length === 0 && (
              <div className="no-delivery">
                <Bike size={48} />

                <h3>
                  No active delivery
                </h3>

                <p>
                  Stay online. Grami will
                  assign a nearby order
                  automatically.
                </p>
              </div>
            )}

          <div className="delivery-list">
            {deliveries.map(
              (delivery) => (
                <article
                  className="delivery-card"
                  key={
                    delivery.delivery_id
                  }
                >
                  <div className="delivery-card-header">
                    <div>
                      <span>
                        DELIVERY #
                        {
                          delivery.delivery_id
                        }
                      </span>

                      <h3>
                        Order #
                        {
                          delivery.order_id
                        }
                      </h3>
                    </div>

                    <div className="delivery-status">
                      {String(
                        delivery.status
                      )
                        .replaceAll(
                          "_",
                          " "
                        )
                        .toUpperCase()}
                    </div>
                  </div>

                  <div className="route-box">
                    <div className="route-row">
                      <div className="route-icon shop">
                        <Store size={20} />
                      </div>

                      <div>
                        <small>
                          PICKUP FROM
                        </small>

                        <strong>
                          {
                            delivery.shop_name
                          }
                        </strong>

                        <span>
                          {
                            delivery.shop_address
                          }
                        </span>
                      </div>
                    </div>

                    <div className="route-line" />

                    <div className="route-row">
                      <div className="route-icon customer">
                        <MapPin size={20} />
                      </div>

                      <div>
                        <small>
                          DELIVER TO
                        </small>

                        <strong>
                          Customer
                        </strong>

                        <span>
                          {
                            delivery.customer_address
                          }
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="demo-control">
                    <strong>Pitch Demo Mode</strong>
                    <span>
                      Simulate rider movement without physically travelling.
                    </span>

                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const response = await fetch(
                            `${API_URL}/demo/deliveries/${delivery.delivery_id}/move-rider`,
                            {
                              method: "POST",
                            }
                          );

                          const data = await response.json();

                          if (!response.ok) {
                            throw new Error(
                              data.detail || "Demo movement failed"
                            );
                          }

                          setMessage(
                            "Demo rider moved toward customer."
                          );

                          await loadDeliveries();
                        } catch (error) {
                          setMessage(error.message);
                        }
                      }}
                    >
                      Move Rider One Step
                    </button>
                  </div>

                  <div className="delivery-actions">
                    {delivery.status ===
                      "rider_to_shop" && (
                      <button
                        className="primary-action"
                        onClick={() =>
                          updateDelivery(
                            delivery.delivery_id,
                            "arrived-shop"
                          )
                        }
                      >
                        <Navigation
                          size={18}
                        />

                        Arrived at Shop
                      </button>
                    )}

                    {delivery.status ===
                      "arrived_at_shop" && (
                      <button
                        className="primary-action"
                        onClick={() =>
                          updateDelivery(
                            delivery.delivery_id,
                            "pickup"
                          )
                        }
                      >
                        <PackageCheck
                          size={18}
                        />

                        Confirm Pickup
                      </button>
                    )}

                    {delivery.status ===
                      "picked_up" && (
                      <button
                        className="primary-action"
                        onClick={() =>
                          updateDelivery(
                            delivery.delivery_id,
                            "out-for-delivery"
                          )
                        }
                      >
                        <Bike size={18} />

                        Start Delivery
                      </button>
                    )}

                    {delivery.status ===
                      "out_for_delivery" && (
                      <button
                        className="delivered-action"
                        onClick={() =>
                          updateDelivery(
                            delivery.delivery_id,
                            "delivered"
                          )
                        }
                      >
                        <CheckCircle2
                          size={18}
                        />

                        Mark Delivered
                      </button>
                    )}
                  </div>
                </article>
              )
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default RiderDashboard;



