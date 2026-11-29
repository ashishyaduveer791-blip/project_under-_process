import {
  Bike,
  ShieldCheck,
  ShoppingBag,
  Store,
  MapPin,
  ArrowRight,
} from "lucide-react";

import "./Welcome.css";

const roles = [
  {
    title: "Customer",
    description: "Order daily essentials from trusted local stores near you.",
    path: "/customer",
    icon: ShoppingBag,
  },
  {
    title: "Shopkeeper",
    description: "Receive nearby customer baskets and grow your local sales.",
    path: "/shop",
    icon: Store,
  },
  {
    title: "Delivery Partner",
    description: "Pick up nearby Grami orders and deliver them to customers.",
    path: "/rider",
    icon: Bike,
  },
  {
    title: "Admin",
    description: "Manage shops, orders, riders and Grami operations.",
    path: "/admin",
    icon: ShieldCheck,
  },
];

function Welcome() {
  function openRole(path) {
    window.location.href = path;
  }

  return (
    <div className="welcome-page">
      <header className="welcome-header">
        <div className="welcome-brand">
          <div className="welcome-logo">G</div>

          <div>
            <strong>Grami</strong>
            <span>Hyperlocal Delivery</span>
          </div>
        </div>

        <div className="welcome-location">
          <MapPin size={18} />
          Local stores near you
        </div>
      </header>

      <main className="welcome-main">
        <section className="welcome-hero">
          <div className="welcome-badge">
            LOCAL COMMERCE • SMART DELIVERY
          </div>

          <h1>
            Your neighbourhood.
            <br />
            <span>One delivery network.</span>
          </h1>

          <p>
            Grami connects customers with nearby local stores and
            automatically coordinates fulfilment with delivery partners.
          </p>
        </section>

        <section className="role-section">
          <div className="role-heading">
            <p>GET STARTED</p>
            <h2>Continue as</h2>
          </div>

          <div className="role-grid">
            {roles.map((role) => {
              const Icon = role.icon;

              return (
                <button
                  className="role-card"
                  key={role.title}
                  onClick={() => openRole(role.path)}
                >
                  <div className="role-icon">
                    <Icon size={29} strokeWidth={1.8} />
                  </div>

                  <div className="role-copy">
                    <h3>{role.title}</h3>
                    <p>{role.description}</p>
                  </div>

                  <div className="role-arrow">
                    <ArrowRight size={20} />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="welcome-flow">
          <p>HOW GRAMI WORKS</p>

          <div className="flow-row">
            <div>
              <strong>1</strong>
              <span>Customer orders</span>
            </div>

            <i />

            <div>
              <strong>2</strong>
              <span>Nearby shop accepts</span>
            </div>

            <i />

            <div>
              <strong>3</strong>
              <span>Rider picks up</span>
            </div>

            <i />

            <div>
              <strong>4</strong>
              <span>Live delivery</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Welcome;
