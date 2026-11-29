import React, { useEffect, useState, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useCart } from "../Context/Cartcontext";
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
    style={{ width: 15, height: 15 }}
  >
    <path d="M5 12h14" />
    <path d="m14 7 5 5-5 5" />
  </svg>
);

const CheckIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    style={{ width: 36, height: 36 }}
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const { clearCart } = useCart();

  const referenceId =
    searchParams.get("reference") ||
    searchParams.get("session_id") ||
    searchParams.get("sessionId");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [order, setOrder] = useState(null);
  const verifiedRef = useRef(false);

  useEffect(() => {
    if (!referenceId) {
      setLoading(false);
      setError("No payment reference found. Please check your order history.");
      return;
    }

    if (verifiedRef.current) return;
    verifiedRef.current = true;

    const verifyPayment = async () => {
      try {
        const { data } = await axiosInstance.get(
          `/api/v1/payment/status/${referenceId}`
        );

        if (data.success && data.order) {
          const verifiedOrder = data.order;
          setOrder(verifiedOrder);

          // Clear cart and active coupon
          clearCart();
          sessionStorage.removeItem("appliedCoupon");

          // Sync order into local storage for immediate visibility in /account
          try {
            const pendingRaw = sessionStorage.getItem("sugarMusePendingOrder");
            const pendingData = pendingRaw ? JSON.parse(pendingRaw) : null;
            sessionStorage.removeItem("sugarMusePendingOrder");

            const saved = localStorage.getItem("sugarMuseOrders");
            const existing = saved ? JSON.parse(saved) : [];

            const orderIdStr = verifiedOrder._id?.toString() || `SM${Date.now()}`;
            const exists = existing.some(
              (o) => (o._id && o._id.toString() === orderIdStr) || o.id === orderIdStr
            );

            if (!exists) {
              const formattedLocalOrder = {
                id: orderIdStr,
                _id: verifiedOrder._id,
                customer: pendingData?.customer || {
                  fullName: verifiedOrder.shippingInfo?.fullName || "Sugar Muse Customer",
                  phone: verifiedOrder.shippingInfo?.phoneNumber || "",
                  address: verifiedOrder.shippingInfo?.address || "",
                  city: verifiedOrder.shippingInfo?.city || "",
                  district: verifiedOrder.shippingInfo?.state || "",
                },
                items:
                  verifiedOrder.orderItems?.map((item) => ({
                    id: item.product || item._id,
                    name: item.name,
                    price: item.price,
                    quantity: item.quantity,
                    image: item.image,
                  })) ||
                  pendingData?.items ||
                  [],
                orderItems: verifiedOrder.orderItems || [],
                subtotal: verifiedOrder.itemPrice || pendingData?.subtotal || 0,
                shipping: verifiedOrder.shippingPrice || pendingData?.shippingFee || 0,
                total: verifiedOrder.totalPrice || pendingData?.total || 0,
                totalPrice: verifiedOrder.totalPrice || 0,
                paymentMethod: "card",
                paymentInfo: {
                  id: referenceId,
                  status: "succeeded",
                },
                status: "Preparing",
                orderStatus: verifiedOrder.orderStatus || "Processing",
                createdAt: verifiedOrder.paidAt || verifiedOrder.createdAt || new Date().toISOString(),
              };

              localStorage.setItem(
                "sugarMuseOrders",
                JSON.stringify([formattedLocalOrder, ...existing])
              );
            }
          } catch (e) {
            console.error("Local storage sync error:", e);
          }

          showToast.success("Payment completed successfully! Order confirmed.");
        } else {
          setError("Payment could not be verified. Please check with your bank or support.");
        }
      } catch (err) {
        console.error("Payment status verification error:", err);
        setError(
          err.response?.data?.message ||
            "Failed to retrieve payment confirmation. Please contact support."
        );
      } finally {
        setLoading(false);
      }
    };

    verifyPayment();
  }, [referenceId, clearCart]);

  if (loading) {
    return (
      <main className="checkout-page">
        <section className="checkout-empty">
          <div className="checkout-success-heart" style={{ animation: "pulse 1.5s infinite" }}>
            ♡
          </div>
          <span>CONFIRMING PAYMENT</span>
          <h1>
            Securing Your <em>Treats...</em>
          </h1>
          <p>
            Please give us a moment while we verify your card payment with Stripe.
          </p>
        </section>
      </main>
    );
  }

  if (error) {
    return (
      <main className="checkout-page">
        <section className="checkout-empty">
          <div
            className="checkout-success-heart"
            style={{
              background: "#fae3e1",
              color: "#c75450",
              fontSize: 32,
              fontWeight: "bold",
            }}
          >
            !
          </div>
          <span>PAYMENT NOTICE</span>
          <h1>
            Payment <em>Status</em>
          </h1>
          <p>{error}</p>
          <div className="checkout-success-actions">
            <Link to="/checkout" className="checkout-primary-button">
              Return to Checkout
            </Link>
            <Link to="/contact" className="checkout-secondary-button">
              Contact Support
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const orderNumber =
    order?._id?.toString()?.slice(-8).toUpperCase() ||
    referenceId?.slice(-8).toUpperCase() ||
    "CONFIRMED";

  const totalAmount = order?.totalPrice
    ? Number(order.totalPrice).toFixed(2)
    : "0.00";

  const orderDateStr = new Date(
    order?.paidAt || order?.createdAt || Date.now()
  ).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const fullDestination = [
    order?.shippingInfo?.address,
    order?.shippingInfo?.state,
    order?.shippingInfo?.city,
  ]
    .filter(Boolean)
    .join(", ") || (order?.shippingInfo?.city || "Ho Chi Minh City");

  const itemsList =
    Array.isArray(order?.orderItems) && order.orderItems.length > 0
      ? order.orderItems
      : [];

  return (
    <main className="checkout-page">
      <section className="checkout-success checkout-success-wide">
        <div
          className="checkout-success-heart"
          style={{
            background: "#e8f5e9",
            color: "#2e7d32",
            boxShadow: "0 8px 24px rgba(46, 125, 50, 0.15)",
          }}
        >
          <CheckIcon />
        </div>

        <span>PAYMENT SUCCESSFUL</span>

        <h1>
          Thank You, <em>Baking Underway!</em>
        </h1>

        <p>
          Your card payment has been securely processed by Stripe. Your order is
          now confirmed and our bakers are preparing your sweet delicacies with love.
        </p>

        <div className="luxury-bill-card">
          <div className="luxury-bill-header">
            <div className="luxury-bill-order-info">
              <span className="luxury-bill-label">Official Receipt</span>
              <h3 className="luxury-bill-order-number">#{orderNumber}</h3>
              <small style={{ color: "#9a7b74", fontSize: "12px", marginTop: "2px" }}>
                {orderDateStr}
              </small>
            </div>

            <div className="luxury-bill-badge">
              <span style={{ fontSize: "14px" }}>✓</span>
              <span>PAID VIA STRIPE</span>
            </div>
          </div>

          <div className="luxury-bill-grid">
            <div className="luxury-bill-grid-cell">
              <span className="cell-title">Total Paid</span>
              <span className="cell-value highlight">${totalAmount}</span>
            </div>

            <div className="luxury-bill-grid-cell">
              <span className="cell-title">Payment Method</span>
              <span className="cell-value">Credit / Debit Card (Stripe)</span>
            </div>

            <div className="luxury-bill-grid-cell">
              <span className="cell-title">Delivery Destination</span>
              <span className="cell-value" title={fullDestination}>
                {order?.shippingInfo?.city || fullDestination}
              </span>
            </div>
          </div>

          {itemsList.length > 0 && (
            <div className="luxury-bill-items-section">
              <div className="luxury-bill-items-header">
                <span>Items Ordered ({itemsList.length})</span>
                <span>Line Total</span>
              </div>

              {itemsList.map((item, idx) => {
                const itemImg =
                  item.image || "/images/products/strawberry-cake.jpg";
                const itemQty = Number(item.quantity) || 1;
                const itemPrice = Number(item.price) || 0;
                const lineTotal = (itemQty * itemPrice).toFixed(2);

                return (
                  <div key={idx} className="luxury-bill-item-row">
                    <div className="luxury-bill-item-left">
                      <div className="luxury-bill-item-img">
                        <img
                          src={itemImg}
                          alt={item.name}
                          onError={(e) => {
                            e.target.src = "/images/products/strawberry-cake.jpg";
                          }}
                        />
                      </div>
                      <div className="luxury-bill-item-meta">
                        <span className="item-name">{item.name}</span>
                        <span className="item-sub">
                          Qty: {itemQty} × ${itemPrice.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <strong className="luxury-bill-item-price">
                      ${lineTotal}
                    </strong>
                  </div>
                );
              })}
            </div>
          )}

          <div className="luxury-bill-breakdown">
            <div className="luxury-bill-breakdown-row">
              <span>Items Subtotal</span>
              <strong>
                $
                {order?.itemPrice
                  ? Number(order.itemPrice).toFixed(2)
                  : totalAmount}
              </strong>
            </div>

            <div className="luxury-bill-breakdown-row">
              <span>Delivery Fee</span>
              <span>
                {order?.shippingPrice && Number(order.shippingPrice) > 0
                  ? `$${Number(order.shippingPrice).toFixed(2)}`
                  : "Free Delivery"}
              </span>
            </div>

            <div className="luxury-bill-breakdown-row total-row">
              <span>Grand Total</span>
              <strong>${totalAmount}</strong>
            </div>
          </div>
        </div>

        <div className="checkout-success-actions">
          <Link to="/products" className="checkout-primary-button">
            <span>Continue Shopping</span>
            <ArrowIcon />
          </Link>

          <Link to="/account" className="checkout-secondary-button">
            View in My Orders
          </Link>
        </div>
      </section>
    </main>
  );
};

export default PaymentSuccess;
