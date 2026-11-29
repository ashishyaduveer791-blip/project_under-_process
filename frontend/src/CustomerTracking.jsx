import { useEffect, useState } from "react";
import {
  Bike,
  CheckCircle2,
  MapPin,
  PackageCheck,
  RefreshCw,
  Store,
} from "lucide-react";

import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";

import L from "leaflet";

import "leaflet/dist/leaflet.css";
import "./CustomerTracking.css";

const API_URL = "http://127.0.0.1:8000/api/v1";

const shopIcon = L.divIcon({
  className: "grami-map-marker",
  html: '<div class="map-pin shop-pin">S</div>',
  iconSize: [42, 42],
  iconAnchor: [21, 21],
});

const riderIcon = L.divIcon({
  className: "grami-map-marker",
  html: '<div class="map-pin rider-pin">R</div>',
  iconSize: [46, 46],
  iconAnchor: [23, 23],
});

const customerIcon = L.divIcon({
  className: "grami-map-marker",
  html: '<div class="map-pin customer-pin">C</div>',
  iconSize: [42, 42],
  iconAnchor: [21, 21],
});

function cleanStatus(status) {
  if (!status) return "WAITING";

  return String(status)
    .replaceAll("_", " ")
    .toUpperCase();
}

function getErrorMessage(value, fallback) {
  if (!value) return fallback;

  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === "string") return item;
        return item?.msg || JSON.stringify(item);
      })
      .join(", ");
  }

  if (typeof value === "object") {
    return value.msg || value.message || fallback;
  }

  return fallback;
}

function MapUpdater({ rider, shop, customer }) {
  const map = useMap();

  useEffect(() => {
    const points = [];

    if (
      rider?.latitude != null &&
      rider?.longitude != null
    ) {
      points.push([
        Number(rider.latitude),
        Number(rider.longitude),
      ]);
    }

    if (
      shop?.latitude != null &&
      shop?.longitude != null
    ) {
      points.push([
        Number(shop.latitude),
        Number(shop.longitude),
      ]);
    }

    if (
      customer?.latitude != null &&
      customer?.longitude != null
    ) {
      points.push([
        Number(customer.latitude),
        Number(customer.longitude),
      ]);
    }

    if (points.length === 1) {
      map.setView(points[0], 16);
    }

    if (points.length > 1) {
      map.fitBounds(points, {
        padding: [50, 50],
        maxZoom: 16,
      });
    }
  }, [
    map,
    rider?.latitude,
    rider?.longitude,
    shop?.latitude,
    shop?.longitude,
    customer?.latitude,
    customer?.longitude,
  ]);

  return null;
}

function LiveDeliveryMap({
  rider,
  shop,
  customer,
}) {
  if (
    customer?.latitude == null ||
    customer?.longitude == null
  ) {
    return null;
  }

  const center = [
    Number(customer.latitude),
    Number(customer.longitude),
  ];

  return (
    <div className="live-map-wrapper">
      <div className="map-heading">
        <div>
          <span className="live-dot" />
          <strong>LIVE DELIVERY MAP</strong>
        </div>

        <small>Auto-updating</small>
      </div>

      <MapContainer
        center={center}
        zoom={15}
        scrollWheelZoom={true}
        className="live-map"
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {shop?.latitude != null &&
          shop?.longitude != null && (
            <Marker
              position={[
                Number(shop.latitude),
                Number(shop.longitude),
              ]}
              icon={shopIcon}
            >
              <Popup>
                <strong>{shop.name}</strong>
                <br />
                Pickup shop
              </Popup>
            </Marker>
          )}

        {rider?.latitude != null &&
          rider?.longitude != null && (
            <Marker
              position={[
                Number(rider.latitude),
                Number(rider.longitude),
              ]}
              icon={riderIcon}
            >
              <Popup>
                <strong>Grami Rider</strong>
                <br />
                Live location
              </Popup>
            </Marker>
          )}

        <Marker
          position={center}
          icon={customerIcon}
        >
          <Popup>
            <strong>Delivery Location</strong>
            <br />
            Customer
          </Popup>
        </Marker>

        <MapUpdater
          rider={rider}
          shop={shop}
          customer={customer}
        />
      </MapContainer>

      <div className="map-legend">
        <span>
          <b className="legend-shop">S</b>
          Shop
        </span>

        <span>
          <b className="legend-rider">R</b>
          Rider
        </span>

        <span>
          <b className="legend-customer">C</b>
          Customer
        </span>
      </div>
    </div>
  );
}

function CustomerTracking() {
  const params = new URLSearchParams(
    window.location.search
  );

  const initialOrderId =
    params.get("order") || "";

  const [orderId, setOrderId] =
    useState(initialOrderId);

  const [activeOrderId, setActiveOrderId] =
    useState(initialOrderId);

  const [tracking, setTracking] =
    useState(null);

  const [error, setError] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [shopRating, setShopRating] =
    useState(5);

  const [riderRating, setRiderRating] =
    useState(5);

  const [
    feedbackComment,
    setFeedbackComment,
  ] = useState("");

  const [
    feedbackSubmitted,
    setFeedbackSubmitted,
  ] = useState(false);

  const [
    feedbackMessage,
    setFeedbackMessage,
  ] = useState("");

  const [
    feedbackSubmitting,
    setFeedbackSubmitting,
  ] = useState(false);

  async function loadFeedback(id) {
    if (!id) return;

    try {
      const response = await fetch(
        `${API_URL}/feedback/order/${id}`
      );

      if (!response.ok) return;

      const data = await response.json();

      if (data.submitted) {
        setFeedbackSubmitted(true);
        setShopRating(
          Number(data.shop_rating) || 5
        );
        setRiderRating(
          Number(data.rider_rating) || 5
        );
        setFeedbackComment(
          data.comment || ""
        );
      } else {
        setFeedbackSubmitted(false);
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function loadTracking(
    id = activeOrderId || orderId
  ) {
    if (!id) {
      setError(
        "Enter your Grami Order ID."
      );
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/customer-tracking/orders/${id}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          getErrorMessage(
            data.detail,
            "Unable to find order"
          )
        );
      }

      setTracking(data);
      setActiveOrderId(String(id));

      if (
        data?.delivery?.status ===
        "delivered"
      ) {
        await loadFeedback(id);
      }
    } catch (err) {
      setTracking(null);

      setError(
        getErrorMessage(
          err?.message,
          "Unable to find order"
        )
      );
    } finally {
      setLoading(false);
    }
  }

  async function submitFeedback() {
    if (!tracking?.order_id) return;

    setFeedbackSubmitting(true);
    setFeedbackMessage("");

    try {
      const response = await fetch(
        `${API_URL}/feedback`,
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            order_id:
              tracking.order_id,
            shop_rating:
              Number(shopRating),
            rider_rating:
              Number(riderRating),
            comment:
              feedbackComment.trim() ||
              null,
          }),
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          getErrorMessage(
            data.detail,
            "Unable to submit feedback"
          )
        );
      }

      setFeedbackSubmitted(true);

      setFeedbackMessage(
        "Thank you! Your feedback has been submitted."
      );
    } catch (err) {
      setFeedbackMessage(
        getErrorMessage(
          err?.message,
          "Unable to submit feedback"
        )
      );
    } finally {
      setFeedbackSubmitting(false);
    }
  }

  useEffect(() => {
    if (!initialOrderId) return;

    setActiveOrderId(initialOrderId);
    loadTracking(initialOrderId);
  }, []);

  useEffect(() => {
    if (!activeOrderId) return;

    const timer = setInterval(
      () =>
        loadTracking(
          activeOrderId
        ),
      3000
    );

    return () =>
      clearInterval(timer);
  }, [activeOrderId]);

  const delivery =
    tracking?.delivery;

  const rider =
    delivery?.rider;

  const customerLocation =
    tracking
      ? {
          latitude:
            tracking.customer_latitude,
          longitude:
            tracking.customer_longitude,
        }
      : null;

  const shopLocation =
    delivery
      ? {
          name:
            delivery.shop_name,
          latitude:
            delivery.shop_latitude,
          longitude:
            delivery.shop_longitude,
        }
      : null;

  return (
    <div className="tracking-app">
      <header className="tracking-header">
        <div className="tracking-logo">
          G
        </div>

        <div>
          <h1>Grami</h1>
          <span>Order Tracking</span>
        </div>
      </header>

      <main className="tracking-content">
        <section className="tracking-title">
          <p>LIVE ORDER</p>

          <h2>
            Track your Grami delivery
          </h2>

          <span>
            Follow your order from the
            local shop to your doorstep.
          </span>
        </section>

        <section className="order-search">
          <input
            type="number"
            min="1"
            step="1"
            placeholder="Enter Order ID"
            value={orderId}
            onChange={(event) =>
              setOrderId(
                event.target.value
              )
            }
          />

          <button
            type="button"
            onClick={() => {
              setFeedbackSubmitted(false);
              setFeedbackMessage("");
              setFeedbackComment("");
              setShopRating(5);
              setRiderRating(5);
              loadTracking(orderId);
            }}
          >
            <RefreshCw size={18} />

            {loading
              ? "Checking..."
              : "Track Order"}
          </button>
        </section>

        {error && (
          <div className="tracking-error">
            {error}
          </div>
        )}

        {tracking && (
          <>
            <section className="tracking-summary">
              <div>
                <span>ORDER</span>
                <strong>
                  #{tracking.order_id}
                </strong>
              </div>

              <div>
                <span>
                  ORDER STATUS
                </span>

                <strong>
                  {cleanStatus(
                    tracking.order_status
                  )}
                </strong>
              </div>

              <div>
                <span>
                  DELIVERY STATUS
                </span>

                <strong>
                  {cleanStatus(
                    delivery?.status
                  )}
                </strong>
              </div>
            </section>

            <section className="tracking-card">
              {!delivery && (
                <div className="tracking-waiting">
                  <Store size={45} />

                  <h3>
                    Finding your rider
                  </h3>

                  <p>
                    Your order is being
                    prepared by a nearby
                    Grami partner.
                  </p>
                </div>
              )}

              {delivery && (
                <>
                  <div className="tracking-route">
                    <div className="tracking-step">
                      <div className="step-icon">
                        <Store size={20} />
                      </div>

                      <div>
                        <small>
                          PICKUP SHOP
                        </small>

                        <strong>
                          {delivery.shop_name}
                        </strong>
                      </div>
                    </div>

                    <div className="step-line" />

                    <div className="tracking-step">
                      <div className="step-icon rider">
                        <Bike size={20} />
                      </div>

                      <div>
                        <small>RIDER</small>

                        <strong>
                          {rider
                            ? "Grami Delivery Partner"
                            : "Assigning rider..."}
                        </strong>

                        {rider && (
                          <span>
                            Rating{" "}
                            {rider.rating ?? "N/A"}{" "}
                            ★
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="step-line" />

                    <div className="tracking-step">
                      <div className="step-icon customer">
                        <MapPin size={20} />
                      </div>

                      <div>
                        <small>
                          DELIVERY
                        </small>

                        <strong>
                          Your location
                        </strong>
                      </div>
                    </div>
                  </div>

                  {customerLocation &&
                    shopLocation && (
                      <LiveDeliveryMap
                        rider={rider}
                        shop={shopLocation}
                        customer={
                          customerLocation
                        }
                      />
                    )}

                  {rider && (
                    <div className="live-location-card">
                      <div>
                        <span className="live-dot" />

                        <strong>
                          LIVE RIDER LOCATION
                        </strong>
                      </div>

                      <p>
                        Latitude:{" "}
                        {Number(
                          rider.latitude
                        ).toFixed(6)}
                      </p>

                      <p>
                        Longitude:{" "}
                        {Number(
                          rider.longitude
                        ).toFixed(6)}
                      </p>

                      <span className="live-note">
                        Updating automatically
                        every 3 seconds
                      </span>
                    </div>
                  )}

                  <div className="current-status">
                    {delivery.status ===
                      "rider_to_shop" && (
                      <>
                        <Bike size={25} />

                        <div>
                          <strong>
                            Rider is going
                            to the shop
                          </strong>

                          <span>
                            Your rider is
                            heading for pickup.
                          </span>
                        </div>
                      </>
                    )}

                    {delivery.status ===
                      "arrived_at_shop" && (
                      <>
                        <Store size={25} />

                        <div>
                          <strong>
                            Rider reached
                            the shop
                          </strong>

                          <span>
                            Pickup will be
                            completed shortly.
                          </span>
                        </div>
                      </>
                    )}

                    {delivery.status ===
                      "picked_up" && (
                      <>
                        <PackageCheck
                          size={25}
                        />

                        <div>
                          <strong>
                            Order picked up
                          </strong>

                          <span>
                            Your products are
                            with the rider.
                          </span>
                        </div>
                      </>
                    )}

                    {delivery.status ===
                      "out_for_delivery" && (
                      <>
                        <Bike size={25} />

                        <div>
                          <strong>
                            Your order is on
                            the way
                          </strong>

                          <span>
                            Rider is heading
                            to your location.
                          </span>
                        </div>
                      </>
                    )}

                    {delivery.status ===
                      "delivered" && (
                      <>
                        <CheckCircle2
                          size={25}
                        />

                        <div>
                          <strong>
                            Delivered
                          </strong>

                          <span>
                            Thank you for
                            using Grami.
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  {delivery.status ===
                    "delivered" && (
                    <section className="feedback-card">
                      <div className="feedback-heading">
                        <p>
                          YOUR FEEDBACK
                        </p>

                        <h3>
                          How was your
                          Grami order?
                        </h3>

                        <span>
                          Rate the shop and
                          delivery partner
                          separately.
                        </span>
                      </div>

                      {!feedbackSubmitted ? (
                        <>
                          <div className="rating-section">
                            <strong>
                              Rate the Shop
                            </strong>

                            <div className="star-row">
                              {[1,2,3,4,5].map(
                                (star) => (
                                  <button
                                    type="button"
                                    key={`shop-${star}`}
                                    className={
                                      star <=
                                      shopRating
                                        ? "star-button selected"
                                        : "star-button"
                                    }
                                    onClick={() =>
                                      setShopRating(
                                        star
                                      )
                                    }
                                  >
                                    ★
                                  </button>
                                )
                              )}
                            </div>

                            <small>
                              {shopRating}/5
                            </small>
                          </div>

                          <div className="rating-section">
                            <strong>
                              Rate your
                              Delivery Partner
                            </strong>

                            <div className="star-row">
                              {[1,2,3,4,5].map(
                                (star) => (
                                  <button
                                    type="button"
                                    key={`rider-${star}`}
                                    className={
                                      star <=
                                      riderRating
                                        ? "star-button selected"
                                        : "star-button"
                                    }
                                    onClick={() =>
                                      setRiderRating(
                                        star
                                      )
                                    }
                                  >
                                    ★
                                  </button>
                                )
                              )}
                            </div>

                            <small>
                              {riderRating}/5
                            </small>
                          </div>

                          <label className="feedback-comment">
                            <strong>
                              Comment
                            </strong>

                            <span>
                              {" "}Optional
                            </span>

                            <textarea
                              rows="4"
                              maxLength="500"
                              value={
                                feedbackComment
                              }
                              onChange={(
                                event
                              ) =>
                                setFeedbackComment(
                                  event.target.value
                                )
                              }
                              placeholder="Tell us about the products, shop service or delivery experience..."
                            />
                          </label>

                          <button
                            type="button"
                            className="submit-feedback-button"
                            disabled={
                              feedbackSubmitting
                            }
                            onClick={
                              submitFeedback
                            }
                          >
                            {feedbackSubmitting
                              ? "Submitting..."
                              : "Submit Feedback"}
                          </button>

                          {feedbackMessage && (
                            <div className="feedback-message">
                              {feedbackMessage}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="feedback-success">
                          <strong>
                            ✓ Feedback submitted
                          </strong>

                          <span>
                            Shop: {shopRating}/5 ★
                            {" · "}
                            Rider: {riderRating}/5 ★
                          </span>

                          {feedbackComment && (
                            <p>
                              “{feedbackComment}”
                            </p>
                          )}
                        </div>
                      )}
                    </section>
                  )}
                </>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default CustomerTracking;
