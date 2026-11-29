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

  return (
    <main className="checkout-page">
      <section className="checkout-success" style={{ maxWidth: 760 }}>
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

        <div
          className="checkout-success-order"
          style={{
            background: "#fffaf9",
            border: "1px solid #f1ded9",
            borderRadius: 20,
            padding: "24px 30px",
            width: "100%",
            maxWidth: 620,
            margin: "0 auto 28px",
            textAlign: "left",
            boxShadow: "0 6px 18px rgba(199, 84, 80, 0.05)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderBottom: "1px solid #f2ded9",
              paddingBottom: 14,
              marginBottom: 16,
            }}
          >
            <div>
              <span
                style={{
                  fontSize: 10,
                  letterSpacing: 2,
                  fontWeight: 900,
                  color: "#a47972",
                }}
              >
                ORDER NUMBER
              </span>
              <h3
                style={{
                  fontFamily: "DM Serif Display, serif",
                  fontSize: 22,
                  color: "#57231c",
                  margin: "2px 0 0",
                }}
              >
                #{orderNumber}
              </h3>
            </div>

            <div
              style={{
                background: "#e8f5e9",
                color: "#2e7d32",
                padding: "4px 12px",
                borderRadius: 999,
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: 0.5,
              }}
            >
              PAID VIA STRIPE
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: 12,
              marginBottom: 16,
              fontSize: 12,
              color: "#6b4e47",
            }}
          >
            <div>
              <span style={{ fontSize: 10, color: "#9a7b74", display: "block" }}>
                Total Paid
              </span>
              <strong style={{ fontSize: 17, color: "#c75450" }}>
                ${totalAmount}
              </strong>
            </div>

            <div>
              <span style={{ fontSize: 10, color: "#9a7b74", display: "block" }}>
                Payment Method
              </span>
              <strong style={{ color: "#57231c" }}>Credit / Debit Card</strong>
            </div>

            {order?.shippingInfo?.city && (
              <div>
                <span style={{ fontSize: 10, color: "#9a7b74", display: "block" }}>
                  Delivery Destination
                </span>
                <strong style={{ color: "#57231c" }}>
                  {order.shippingInfo.city}
                </strong>
              </div>
            )}
          </div>

          {Array.isArray(order?.orderItems) && order.orderItems.length > 0 && (
            <div
              style={{
                borderTop: "1px dashed #f2ded9",
                paddingTop: 14,
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <span
                style={{
                  fontSize: 10,
                  letterSpacing: 1.5,
                  fontWeight: 800,
                  color: "#a47972",
                }}
              >
                ITEMS ORDERED ({order.orderItems.length})
              </span>
              {order.orderItems.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: 12.5,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        background: "#f8dfda",
                        overflow: "hidden",
                        flexShrink: 0,
                      }}
                    >
                      <img
                        src={item.image || "/images/products/strawberry-cake.jpg"}
                        alt={item.name}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        onError={(e) => {
                          e.target.src = "/images/products/strawberry-cake.jpg";
                        }}
                      />
                    </div>
                    <div>
                      <span style={{ fontWeight: 700, color: "#57231c" }}>
                        {item.name}
                      </span>
                      <small style={{ color: "#9a7b74", display: "block" }}>
                        Qty: {item.quantity} × ${Number(item.price).toFixed(2)}
                      </small>
                    </div>
                  </div>
                  <strong style={{ color: "#57231c" }}>
                    ${(Number(item.price) * Number(item.quantity)).toFixed(2)}
                  </strong>
                </div>
              ))}
            </div>
          )}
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
