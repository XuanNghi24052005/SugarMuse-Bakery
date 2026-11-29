import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  useCart,
} from "../Context/Cartcontext";

import {
  useAuth,
} from "../Context/Authcontext";
import axiosInstance from "../utils/axiosInstance";
import { showToast } from "../utils/showToast";

import "../pageStyles/Checkout.css";

const ArrowIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M5 12h14" />
    <path d="m14 7 5 5-5 5" />
  </svg>
);

const LockIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect
      x="5"
      y="10"
      width="14"
      height="11"
      rx="2"
    />

    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
  </svg>
);

const CardIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect
      x="2"
      y="5"
      width="20"
      height="14"
      rx="2"
    />

    <path d="M2 10h20" />
  </svg>
);

const CashIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect
      x="3"
      y="6"
      width="18"
      height="12"
      rx="2"
    />

    <circle
      cx="12"
      cy="12"
      r="2.5"
    />

    <path d="M7 9H5v2" />
    <path d="M17 15h2v-2" />
  </svg>
);

const Checkout = () => {
  const {
    cartItems,
    cartTotal,
    clearCart,
  } = useCart();

  const {
    user,
    isAuthenticated,
  } = useAuth();

  const navigate =
    useNavigate();
  const [searchParams] = useSearchParams();

  const [
    paymentMethod,
    setPaymentMethod,
  ] = useState("cash");

  const [
    isSubmitting,
    setIsSubmitting,
  ] = useState(false);

  const [
    submitted,
    setSubmitted,
  ] = useState(false);

  const [
    placedOrder,
    setPlacedOrder,
  ] = useState(null);

  const [
    formData,
    setFormData,
  ] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    district: "",
    note: "",
  });

  const [couponCode, setCouponCode] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("appliedCoupon")) || null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (searchParams.get("canceled") === "true") {
      showToast.info("Card payment was canceled. You can try again or select Cash on Delivery.");
    }
  }, [searchParams]);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    let defaultAddress = null;

    try {
      const savedAddresses =
        localStorage.getItem(
          "sugarMuseAddresses"
        );

      const addresses =
        savedAddresses
          ? JSON.parse(
              savedAddresses
            )
          : [];

      defaultAddress =
        addresses.find(
          (item) =>
            item.isDefault
        ) ||
        addresses[0] ||
        null;
    } catch {
      defaultAddress = null;
    }

    setFormData(
      (current) => ({
        ...current,

        fullName:
          defaultAddress
            ?.fullName ||
          user?.fullName ||
          "",

        email:
          user?.email ||
          "",

        phone:
          defaultAddress
            ?.phone ||
          user?.phone ||
          "",

        address:
          defaultAddress
            ?.address ||
          "",

        city:
          defaultAddress
            ?.city ||
          "",

        district:
          defaultAddress
            ?.district ||
          "",
      })
    );
  }, [
    isAuthenticated,
    navigate,
    user,
  ]);

  const subtotal =
    Number(cartTotal) || 0;

  const discountAmount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (appliedCoupon.type === "percent") {
      return Number(((subtotal * appliedCoupon.value) / 100).toFixed(2));
    }
    if (appliedCoupon.type === "fixed") {
      return Math.min(subtotal, Number(appliedCoupon.value) || 0);
    }
    return 0;
  }, [appliedCoupon, subtotal]);

  const isFreeShipping = appliedCoupon?.type === "freeship" || subtotal >= 60;
  const shippingFee = subtotal === 0 ? 0 : (isFreeShipping ? 0 : 4);

  const total = useMemo(
    () => Math.max(0, subtotal - discountAmount + shippingFee),
    [subtotal, discountAmount, shippingFee]
  );

  const handleApplyCoupon = async (event) => {
    if (event) event.preventDefault();
    const code = couponCode.trim().toUpperCase();
    if (!code) return;
    setCouponLoading(true);
    setCouponError("");

    try {
      const { data } = await axiosInstance.post("/api/v1/coupon/apply", {
        code,
        subTotal: subtotal,
      });

      if (data.success && data.coupon) {
        const cp = {
          code: data.coupon.code,
          type: data.coupon.discountType,
          value: data.coupon.value,
          label: data.coupon.label,
        };
        setAppliedCoupon(cp);
        sessionStorage.setItem("appliedCoupon", JSON.stringify(cp));
        setCouponCode("");
        setCouponError("");
      }
    } catch (err) {
      setCouponError(
        err.response?.data?.message || "Invalid coupon code."
      );
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    sessionStorage.removeItem("appliedCoupon");
    setCouponError("");
  };

  const handleChange = (
    event
  ) => {
    const {
      name,
      value,
    } = event.target;

    setFormData(
      (current) => ({
        ...current,
        [name]: value,
      })
    );
  };

  const handleSubmit = async (
    event
  ) => {
    event.preventDefault();

    if (
      !formData.fullName.trim() ||
      !formData.email.trim() ||
      !formData.phone.trim() ||
      !formData.address.trim()
    ) {
      showToast.error("Please fill in your name, email, phone number, and street address.");
      return;
    }

    if (
      cartItems.length === 0
    ) {
      showToast.error("Your cart is empty.");
      return;
    }

    setIsSubmitting(true);

    const shippingInfo = {
      address: formData.address.trim(),
      city: formData.city?.trim() || "Ho Chi Minh City",
      state: formData.district?.trim() || "Default",
      country: "Vietnam",
      pinCode: formData.district?.trim() || "70000",
      phoneNumber: formData.phone.trim(),
    };

    const orderItems = cartItems.map((item) => ({
      product: item._id || item.id || item.product,
      name: item.name,
      price: Number(item.price) || 0,
      quantity: Math.max(1, Number(item.quantity) || 1),
      image:
        typeof item.image === "string"
          ? item.image
          : item.image?.[0]?.url || "/images/products/strawberry-cake.jpg",
      stock: item.stock !== undefined ? Number(item.stock) : 25,
    }));

    const payload = {
      shippingInfo,
      orderItems,
      itemPrice: subtotal,
      shippingPrice: shippingFee,
      taxPrice: 0,
      totalPrice: total,
    };

    if (paymentMethod === "card") {
      try {
        const { data } = await axiosInstance.post("/api/v1/payment/checkout", payload);
        if (data.success && data.url) {
          sessionStorage.removeItem("appliedCoupon");
          try {
            sessionStorage.setItem(
              "sugarMusePendingOrder",
              JSON.stringify({
                orderId: data.orderId,
                customer: formData,
                items: cartItems,
                total,
                shippingFee,
                subtotal,
              })
            );
          } catch {
            // ignore
          }
          window.location.href = data.url;
          return;
        } else {
          throw new Error(data.message || "Failed to initialize card checkout.");
        }
      } catch (err) {
        console.error("Stripe Checkout Error:", err);
        showToast.error(
          err.response?.data?.message ||
            "Could not initiate Card payment with Stripe. Please try again or select Cash on Delivery."
        );
        setIsSubmitting(false);
      }
      return;
    }

    // Cash on Delivery
    try {
      const { data } = await axiosInstance.post("/api/v1/new/order", {
        ...payload,
        paymentInfo: {
          id: `COD-${Date.now()}`,
          status: "Cash on Delivery",
        },
      });

      const createdOrder = data.order || {};
      const newOrder = {
        id: createdOrder._id || `SM${Date.now()}`,
        _id: createdOrder._id,
        customer: {
          fullName: formData.fullName,
          email: formData.email,
          phone: formData.phone,
          address: formData.address,
          city: formData.city,
          district: formData.district,
          note: formData.note,
        },
        items: cartItems.map((item) => ({ ...item })),
        orderItems: cartItems.map((item) => ({ ...item })),
        subtotal,
        shipping: shippingFee,
        total,
        totalPrice: total,
        paymentMethod: "cash",
        paymentInfo: {
          id: `COD-${Date.now()}`,
          status: "Cash on Delivery",
        },
        status: "Preparing",
        orderStatus: "Preparing",
        createdAt: new Date().toISOString(),
      };

      try {
        const savedOrders = localStorage.getItem("sugarMuseOrders");
        const existingOrders = savedOrders ? JSON.parse(savedOrders) : [];
        localStorage.setItem(
          "sugarMuseOrders",
          JSON.stringify([newOrder, ...existingOrders])
        );
      } catch (err) {
        console.error("Failed to save to local storage", err);
      }

      sessionStorage.removeItem("appliedCoupon");
      setPlacedOrder(newOrder);
      setSubmitted(true);
      clearCart();
      showToast.success("Order placed successfully!");
    } catch (err) {
      console.error("COD Order placement error:", err);
      showToast.error(
        err.response?.data?.message ||
          "Failed to place order. Please review your details and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isAuthenticated) {
    return null;
  }

  if (submitted) {
    return (
      <main className="checkout-page">
        <section className="checkout-success checkout-success-wide">
          <div className="checkout-success-heart">
            ♡
          </div>

          <span>
            ORDER CONFIRMED
          </span>

          <h1>
            Thank You,
            <em>
              {
                formData.fullName
              }!
            </em>
          </h1>

          <p>
            Your Sugar Muse
            order has been
            received. We&apos;ll
            begin preparing your
            treats with a little
            extra love.
          </p>

          {placedOrder && (
            <div className="luxury-bill-card">
              <div className="luxury-bill-header">
                <div className="luxury-bill-order-info">
                  <span className="luxury-bill-label">Official Receipt</span>
                  <h3 className="luxury-bill-order-number">
                    #{placedOrder.id?.slice(-8).toUpperCase()}
                  </h3>
                  <small style={{ color: "#9a7b74", fontSize: "12px", marginTop: "2px" }}>
                    {new Date(placedOrder.createdAt || Date.now()).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </small>
                </div>

                <div
                  className="luxury-bill-badge"
                  style={{
                    background: "#fef3c7",
                    color: "#92400e",
                    borderColor: "#fde68a",
                  }}
                >
                  <span style={{ fontSize: "14px" }}>✓</span>
                  <span>CASH ON DELIVERY</span>
                </div>
              </div>

              <div className="luxury-bill-grid">
                <div className="luxury-bill-grid-cell">
                  <span className="cell-title">Total Due</span>
                  <span className="cell-value highlight">
                    ${Number(placedOrder.total).toFixed(2)}
                  </span>
                </div>

                <div className="luxury-bill-grid-cell">
                  <span className="cell-title">Payment Method</span>
                  <span className="cell-value">Cash on Delivery</span>
                </div>

                <div className="luxury-bill-grid-cell">
                  <span className="cell-title">Delivery Destination</span>
                  <span className="cell-value">
                    {placedOrder.customer?.city || "Ho Chi Minh City"}
                  </span>
                </div>
              </div>

              {Array.isArray(placedOrder.items) && placedOrder.items.length > 0 && (
                <div className="luxury-bill-items-section">
                  <div className="luxury-bill-items-header">
                    <span>Items Ordered ({placedOrder.items.length})</span>
                    <span>Line Total</span>
                  </div>

                  {placedOrder.items.map((item, idx) => (
                    <div key={idx} className="luxury-bill-item-row">
                      <div className="luxury-bill-item-left">
                        <div className="luxury-bill-item-img">
                          <img
                            src={item.image || "/images/products/strawberry-cake.jpg"}
                            alt={item.name}
                            onError={(e) => {
                              e.target.src = "/images/products/strawberry-cake.jpg";
                            }}
                          />
                        </div>
                        <div className="luxury-bill-item-meta">
                          <span className="item-name">{item.name}</span>
                          <span className="item-sub">
                            Qty: {item.quantity} × ${Number(item.price).toFixed(2)}
                          </span>
                        </div>
                      </div>

                      <strong className="luxury-bill-item-price">
                        ${(Number(item.price) * Number(item.quantity)).toFixed(2)}
                      </strong>
                    </div>
                  ))}
                </div>
              )}

              <div className="luxury-bill-breakdown">
                <div className="luxury-bill-breakdown-row">
                  <span>Items Subtotal</span>
                  <strong>${Number(placedOrder.subtotal).toFixed(2)}</strong>
                </div>

                <div className="luxury-bill-breakdown-row">
                  <span>Delivery Fee</span>
                  <span>
                    {Number(placedOrder.shipping) > 0
                      ? `$${Number(placedOrder.shipping).toFixed(2)}`
                      : "Free Delivery"}
                  </span>
                </div>

                <div className="luxury-bill-breakdown-row total-row">
                  <span>Grand Total</span>
                  <strong>${Number(placedOrder.total).toFixed(2)}</strong>
                </div>
              </div>
            </div>
          )}

          <div className="checkout-success-actions">
            <Link
              to="/products"
              className="checkout-primary-button"
            >
              <span>Continue Shopping</span>
              <ArrowIcon />
            </Link>

            <Link
              to="/account"
              className="checkout-secondary-button"
            >
              My Account
            </Link>
          </div>
        </section>
      </main>
    );
  }

  if (
    cartItems.length === 0
  ) {
    return (
      <main className="checkout-page">
        <section className="checkout-empty">
          <span>
            YOUR CART
          </span>

          <h1>
            Nothing to
            <em>
              Checkout
            </em>
          </h1>

          <p>
            Your cart is
            currently empty. Add
            something sweet before
            checking out.
          </p>

          <Link
            to="/products"
            className="checkout-primary-button"
          >
            Shop Our Bakes

            <ArrowIcon />
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <section className="checkout-heading">
        <span>
          ALMOST YOURS
        </span>

        <h1>
          Sweet
          <em>
            Checkout
          </em>
        </h1>

        <p>
          Complete your delivery
          details and we&apos;ll
          take care of the rest.
        </p>
      </section>

      <form
        className="checkout-layout"
        onSubmit={
          handleSubmit
        }
      >
        <div className="checkout-left">
          <section className="checkout-card">
            <div className="checkout-card-heading">
              <span className="checkout-step">
                01
              </span>

              <div>
                <h2>
                  Contact
                  Information
                </h2>

                <p>
                  We&apos;ll use
                  these details for
                  your order.
                </p>
              </div>
            </div>

            <div className="checkout-fields-grid">
              <div className="checkout-field">
                <label htmlFor="checkout-name">
                  Full Name
                </label>

                <input
                  id="checkout-name"
                  type="text"
                  name="fullName"
                  value={
                    formData.fullName
                  }
                  onChange={
                    handleChange
                  }
                  required
                />
              </div>

              <div className="checkout-field">
                <label htmlFor="checkout-phone">
                  Phone Number
                </label>

                <input
                  id="checkout-phone"
                  type="tel"
                  name="phone"
                  value={
                    formData.phone
                  }
                  onChange={
                    handleChange
                  }
                  required
                />
              </div>

              <div className="checkout-field checkout-field-full">
                <label htmlFor="checkout-email">
                  Email Address
                </label>

                <input
                  id="checkout-email"
                  type="email"
                  name="email"
                  value={
                    formData.email
                  }
                  onChange={
                    handleChange
                  }
                  required
                />
              </div>
            </div>
          </section>

          <section className="checkout-card">
            <div className="checkout-card-heading">
              <span className="checkout-step">
                02
              </span>

              <div>
                <h2>
                  Delivery Address
                </h2>

                <p>
                  Where should we
                  send your sweet
                  order?
                </p>
              </div>
            </div>

            <div className="checkout-fields-grid">
              <div className="checkout-field checkout-field-full">
                <label htmlFor="checkout-address">
                  Street Address
                </label>

                <input
                  id="checkout-address"
                  type="text"
                  name="address"
                  placeholder="House number, street..."
                  value={
                    formData.address
                  }
                  onChange={
                    handleChange
                  }
                  required
                />
              </div>

              <div className="checkout-field">
                <label htmlFor="checkout-city">
                  City
                </label>

                <input
                  id="checkout-city"
                  type="text"
                  name="city"
                  placeholder="Ho Chi Minh City"
                  value={
                    formData.city
                  }
                  onChange={
                    handleChange
                  }
                />
              </div>

              <div className="checkout-field">
                <label htmlFor="checkout-district">
                  District
                </label>

                <input
                  id="checkout-district"
                  type="text"
                  name="district"
                  placeholder="District"
                  value={
                    formData.district
                  }
                  onChange={
                    handleChange
                  }
                />
              </div>

              <div className="checkout-field checkout-field-full">
                <label htmlFor="checkout-note">
                  Order Note
                </label>

                <textarea
                  id="checkout-note"
                  name="note"
                  rows="4"
                  placeholder="Delivery notes, birthday message..."
                  value={
                    formData.note
                  }
                  onChange={
                    handleChange
                  }
                />
              </div>
            </div>
          </section>

          <section className="checkout-card">
            <div className="checkout-card-heading">
              <span className="checkout-step">
                03
              </span>

              <div>
                <h2>
                  Payment
                </h2>

                <p>
                  Choose how
                  you&apos;d like
                  to pay.
                </p>
              </div>
            </div>

            <div className="checkout-payment-options">
              <button
                type="button"
                className={
                  paymentMethod ===
                  "cash"
                    ? "checkout-payment active"
                    : "checkout-payment"
                }
                onClick={() =>
                  setPaymentMethod(
                    "cash"
                  )
                }
              >
                <span className="checkout-payment-icon">
                  <CashIcon />
                </span>

                <span>
                  <strong>
                    Cash on Delivery
                  </strong>

                  <small>
                    Pay when your
                    order arrives
                  </small>
                </span>

                <i />
              </button>

              <button
                type="button"
                className={
                  paymentMethod ===
                  "card"
                    ? "checkout-payment active"
                    : "checkout-payment"
                }
                onClick={() =>
                  setPaymentMethod(
                    "card"
                  )
                }
              >
                <span className="checkout-payment-icon">
                  <CardIcon />
                </span>

                <span>
                  <strong>
                    Card Payment
                  </strong>

                  <small>
                    Credit or debit
                    card
                  </small>
                </span>

                <i />
              </button>
            </div>
          </section>
        </div>

        <aside className="checkout-summary">
          <div className="checkout-summary-heading">
            <span>
              YOUR ORDER
            </span>

            <h2>
              Order Summary
            </h2>
          </div>

          <div className="checkout-summary-items">
            {cartItems.map(
              (product) => (
                <div
                  className="checkout-summary-item"
                  key={
                    product._id
                  }
                >
                  <div className="checkout-summary-image">
                    <img
                      src={
                        product.image
                      }
                      alt={
                        product.name
                      }
                    />

                    <span>
                      {
                        product.quantity
                      }
                    </span>
                  </div>

                  <div className="checkout-summary-product">
                    <strong>
                      {
                        product.name
                      }
                    </strong>

                    <small>
                      Qty{" "}
                      {
                        product.quantity
                      }
                    </small>
                  </div>

                  <b>
                    $
                    {(
                      Number(
                        product.price
                      ) *
                      product.quantity
                    ).toFixed(
                      2
                    )}
                  </b>
                </div>
              )
            )}
          </div>

          <div className="checkout-summary-divider" />

          {/* Promo / Voucher Code Section */}
          {!appliedCoupon ? (
            <div>
              <div className="checkout-coupon-box">
                <input
                  type="text"
                  placeholder="Enter Voucher Code..."
                  className="checkout-coupon-input"
                  value={couponCode}
                  onChange={(e) => {
                    setCouponCode(e.target.value);
                    setCouponError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleApplyCoupon(e);
                    }
                  }}
                />
                <button
                  type="button"
                  className="checkout-coupon-btn"
                  onClick={handleApplyCoupon}
                  disabled={couponLoading || !couponCode.trim()}
                >
                  {couponLoading ? "..." : "Apply"}
                </button>
              </div>
              {couponError && (
                <div className="checkout-coupon-error">{couponError}</div>
              )}
            </div>
          ) : (
            <div className="checkout-applied-coupon">
              <div className="checkout-applied-info">
                <span className="checkout-coupon-tag">{appliedCoupon.code}</span>
                <span>{appliedCoupon.label || "Applied"}</span>
              </div>
              <button
                type="button"
                className="checkout-remove-coupon"
                onClick={handleRemoveCoupon}
              >
                Remove
              </button>
            </div>
          )}

          <div className="checkout-summary-row">
            <span>
              Subtotal
            </span>

            <strong>
              $
              {subtotal.toFixed(
                2
              )}
            </strong>
          </div>

          {appliedCoupon && discountAmount > 0 && (
            <div className="checkout-summary-row checkout-summary-discount">
              <span>
                Discount ({appliedCoupon.label || appliedCoupon.code})
              </span>
              <strong>
                -${discountAmount.toFixed(2)}
              </strong>
            </div>
          )}

          <div className="checkout-summary-row">
            <span>
              Delivery
            </span>

            <strong>
              {shippingFee === 0
                ? "Free"
                : `$${shippingFee.toFixed(
                    2
                  )}`}
            </strong>
          </div>

          {subtotal > 0 &&
            subtotal < 60 && (
              <div className="checkout-free-shipping-note">
                Add{" "}
                <strong>
                  $
                  {(
                    60 -
                    subtotal
                  ).toFixed(2)}
                </strong>{" "}
                more for free
                delivery.
              </div>
            )}

          <div className="checkout-summary-total">
            <span>
              Total
            </span>

            <strong>
              $
              {total.toFixed(
                2
              )}
            </strong>
          </div>

          <button
            type="submit"
            className="checkout-place-order"
            disabled={isSubmitting || cartItems.length === 0}
            style={{
              opacity: isSubmitting ? 0.75 : 1,
              cursor: isSubmitting ? "not-allowed" : "pointer",
            }}
          >
            <LockIcon />

            <span>
              {isSubmitting
                ? "Processing..."
                : paymentMethod === "card"
                ? "Pay with Card (Stripe)"
                : "Place Order (COD)"}
            </span>

            <ArrowIcon />
          </button>

          <div className="checkout-secure-note">
            <LockIcon />

            <span>
              Secure checkout
            </span>
          </div>

          <Link
            to="/cart"
            className="checkout-back-cart"
          >
            ← Back to Cart
          </Link>
        </aside>
      </form>
    </main>
  );
};

export default Checkout;