import React from "react";
import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import Navbar from "./components/Navbar";
import RecentlyViewed from "./pages/RecentlyViewed";
import Home from "./pages/Home";
import Products from "./pages/Products";
import ProductDetails from "./pages/ProductDetails";
import Contact from "./pages/Contact";
import CustomCakes from "./pages/CustomCakes";
import NewCollection from "./pages/NewCollection";
import Cart from "./pages/Cart";
import Wishlist from "./pages/Wishlist";
import Account from "./pages/Account";
import Auth from "./pages/Auth";
import Checkout from "./pages/Checkout";
import PaymentSuccess from "./pages/PaymentSuccess";
import ForgotPassword from "./pages/ForgotPassword";

import AdminLayout from "./Admin/AdminLayout";
import AdminLogin from "./Admin/AdminLogin";
import AdminDashboard from "./Admin/AdminDashboard";
import ProductList from "./Admin/ProductList";
import CreateProduct from "./Admin/CreateProduct";
import UpdateProduct from "./Admin/UpdateProduct";
import OrdersList from "./Admin/OrdersList";
import UpdateOrderStatus from "./Admin/UpdateOrderStatus";
import UsersList from "./Admin/UsersList";
import UpdateRole from "./Admin/UpdateRole";
import ReviewList from "./Admin/ReviewList";
import VoucherList from "./Admin/VoucherList";
import CreateVoucher from "./Admin/CreateVoucher";
function App() {
  return (
    <>
      <Navbar />
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />

      <Routes>
        <Route
          path="/"
          element={<Home />}
        />

        <Route
          path="/products"
          element={<Products />}
        />

        <Route
          path="/product/:id"
          element={<ProductDetails />}
        />

        <Route
          path="/contact"
          element={<Contact />}
        />

        <Route
          path="/recently-viewed"
          element={<RecentlyViewed />}
        />  

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/custom-cakes"
          element={<CustomCakes />}
        />

        <Route
          path="/new-collection"
          element={<NewCollection />}
        />

        <Route
          path="/cart"
          element={<Cart />}
        />

        <Route
          path="/wishlist"
          element={<Wishlist />}
        />

        <Route
          path="/login"
          element={<Auth />}
        />

        <Route
          path="/account"
          element={<Account />}
        />

        <Route
          path="/checkout"
          element={<Checkout />}
        />

        <Route
          path="/paymentSuccess"
          element={<PaymentSuccess />}
        />

        <Route
          path="/payment/success"
          element={<PaymentSuccess />}
        />

        {/* Admin Portal Authentication - unified under /login */}
        <Route
          path="/admin-login"
          element={<Navigate to="/login" replace />}
        />
        <Route
          path="/admin/login"
          element={<Navigate to="/login" replace />}
        />

        <Route path="/admin">
          {/* Direct any legacy /admin/login to /login */}
          <Route
            path="login"
            element={<Navigate to="/login" replace />}
          />

          {/* Protected Admin Pages (Wrapped with AdminLayout Shell) */}
          <Route element={<AdminLayout />}>
            <Route
              index
              element={
                <Navigate
                  to="/admin/dashboard"
                  replace
                />
              }
            />

            <Route
              path="dashboard"
              element={
                <AdminDashboard />
              }
            />

            <Route
              path="products"
              element={
                <ProductList />
              }
            />

            <Route
              path="product/create"
              element={
                <CreateProduct />
              }
            />

            <Route
              path="product/:id"
              element={
                <UpdateProduct />
              }
            />

            <Route
              path="orders"
              element={
                <OrdersList />
              }
            />

            <Route
              path="order/:id"
              element={
                <UpdateOrderStatus />
              }
            />

            <Route
              path="users"
              element={
                <UsersList />
              }
            />

            <Route
              path="user/:id"
              element={
                <UpdateRole />
              }
            />

            <Route
              path="reviews"
              element={
                <ReviewList />
              }
            />

            <Route
              path="vouchers"
              element={
                <VoucherList />
              }
            />

            <Route
              path="voucher/create"
              element={
                <CreateVoucher />
              }
            />
          </Route>
        </Route>
      </Routes>
    </>
  );
}

export default App;