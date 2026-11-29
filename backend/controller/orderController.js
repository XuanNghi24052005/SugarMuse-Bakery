    import mongoose from "mongoose";
    import Order from "../models/orderModel.js";
    import OrderDetail from "../models/orderDetailModel.js";
    import Product from "../models/productModel.js";
    import User from "../models/userModel.js";
    import ErrorHandler from "../utils/handleError.js"
    import handleAsyncError from "../middleware/handleAsyncError.js"
    import { createNotification } from "./notificationController.js"
    import stripe from "../utils/stripe.js"
    // Create new order
    export const createNewOrder = handleAsyncError(async (req, res, next) => {
        const {
            shippingInfo,
            orderItems,
            paymentInfo,
            itemPrice,
            taxPrice,
            shippingPrice,
            totalPrice,
        } = req.body;

        const order = await Order.create({
            shippingInfo,
            itemPrice,
            taxPrice,
            shippingPrice,
            totalPrice,
            paymentInfo,
            paidAt: paymentInfo?.status === "succeeded" ? Date.now() : null,
            user: req.user._id,
        });

        if (orderItems && orderItems.length > 0) {
            const orderDetailsData = orderItems.map((item) => ({
                order: order._id,
                product: item.product || item._id || item.id,
                name: item.name,
                price: Number(item.price) || 0,
                quantity: Math.max(1, Number(item.quantity) || 1),
                image: typeof item.image === "string" ? item.image : (item.image?.[0]?.url || "/images/products/strawberry-cake.jpg"),
                stock: item.stock !== undefined ? Number(item.stock) : 25
            }));
            await OrderDetail.insertMany(orderDetailsData);

            for (const item of orderItems) {
                const prodId = item.product || item._id || item.id;
                await updateQuantity(prodId, item.quantity);
            }
        }

        // Send order confirmation notification
        await createNotification({
            userId: req.user._id,
            title: "Order Placed Successfully.",
            message: `Your order #${order._id.toString().slice(-6)} of $${totalPrice ? totalPrice.toFixed(2) : 0} has been placed.`,
            type: "order"
        })

        res.status(201).json({
            success: true,
            order,
        });
    });

    // admin - get single order
    export const getOrder = handleAsyncError(async (req, res, next) => {
        const order = await Order.findById(req.params.id).populate("user", "name email")
        if (!order) {
            return next(new ErrorHandler("Order not found.", 404))
        }

        const orderItems = await OrderDetail.find({ order: order._id })

        res.status(200).json({
            success: true,
            order: {
                ...order.toObject(),
                orderItems
            }
        })
    })

    // Get all user orders
    export const getUserOrder = handleAsyncError(async (req, res, next) => {
        const orders = await Order.find({ user: req.user._id }).lean()

        const ordersWithItems = await Promise.all(
            orders.map(async (order) => {
                const orderItems = await OrderDetail.find({ order: order._id })
                return { ...order, orderItems }
            })
        )

        res.status(200).json({
            success: true,
            orders: ordersWithItems
        })
    })


    // admin - get all order
    export const getAllOrder = handleAsyncError(async (req, res, next) => {
        const orders = await Order.find().lean()

        const ordersWithItems = await Promise.all(
            orders.map(async (order) => {
                const orderItems = await OrderDetail.find({ order: order._id })
                return { ...order, orderItems }
            })
        )

        let totalAmount = 0
        ordersWithItems.forEach(order => {
            totalAmount += order.totalPrice
        })
        
        res.status(200).json({
            success: true,
            orders: ordersWithItems,
            totalAmount
        })
    })

    // Order Status
    export const updateOrderStatus = handleAsyncError(async (req, res, next) => {
        const order = await Order.findById(req.params.id)
        if (!order) {
            return next(new ErrorHandler("Order not found.", 404))
        }
        if (order.orderStatus === 'Delivered') {
            return next(new ErrorHandler("This order is already been delivered.", 400))
        }
        if (order.orderStatus === 'Cancelled') {
            return next(new ErrorHandler("This order is already cancelled.", 400))
        }

        const orderItems = await OrderDetail.find({ order: order._id })

        if (req.body.status === 'Cancelled' && (order.paymentInfo?.status === "succeeded" || order.paidAt)) {
            for (const item of orderItems) {
                const product = await Product.findById(item.product)
                if (product) {
                    product.stock += item.quantity
                    await product.save({ validateBeforeSave: false })
                }
            }
        }

        order.orderStatus = req.body.status
        if (order.orderStatus === 'Delivered') {
            order.deliveredAt = Date.now()
        }
        await order.save({ validateBeforeSave: false })

        // Send order status update notification
        await createNotification({
            userId: order.user,
            title: `Order Status: ${req.body.status}`,
            message: `Your order #${order._id.toString().slice(-6)} status has been updated to "${req.body.status}".`,
            type: "order"
        })

        res.status(200).json({
            success: true,
            order: {
                ...order.toObject(),
                orderItems
            }
        })
    })

    // Cancel Order (User or Admin)
    export const cancelOrder = handleAsyncError(async (req, res, next) => {
        const order = await Order.findById(req.params.id)
        if (!order) {
            return next(new ErrorHandler("Order not found.", 404))
        }

        if (order.user.toString() !== req.user._id.toString() && req.user.role !== "admin") {
            return next(new ErrorHandler("You are not authorized to cancel this order.", 403))
        }

        if (order.orderStatus === 'Delivered') {
            return next(new ErrorHandler("Delivered orders cannot be cancelled.", 400))
        }

        if (order.orderStatus === 'Cancelled') {
            return next(new ErrorHandler("This order is already cancelled.", 400))
        }

        const orderItems = await OrderDetail.find({ order: order._id })

        if (order.paymentInfo?.status === "succeeded" || order.paidAt) {
            for (const item of orderItems) {
                const product = await Product.findById(item.product)
                if (product) {
                    product.stock += item.quantity
                    await product.save({ validateBeforeSave: false })
                }
            }
        }

        order.orderStatus = "Cancelled"
        await order.save({ validateBeforeSave: false })

        await createNotification({
            userId: order.user,
            title: "Order Cancelled Successfully.",
            message: `Your order #${order._id.toString().slice(-6)} has been cancelled.`,
            type: "order"
        })

        res.status(200).json({
            success: true,
            message: "Order cancelled successfully",
            order: {
                ...order.toObject(),
                orderItems
            }
        })
    })

    // Helper
    async function updateQuantity(productId, quantity) {
        if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
            return;
        }
        const product = await Product.findById(productId);
        if (!product) {
            return;
        }

        product.stock = Math.max(0, product.stock - quantity);
        await product.save({ validateBeforeSave: false });
    }

    // Delete order
    export const deleteOrder = handleAsyncError(async (req, res, next) => {
        const order = await Order.findById(req.params.id)
        if (!order) {
            return next(new ErrorHandler("Order not found.", 404))
        }
        if (order.orderStatus !== 'Delivered' && order.orderStatus !== 'Cancelled')
            return next(new ErrorHandler("This order cannot be deleted yet.", 400))

        await OrderDetail.deleteMany({ order: order._id })
        await Order.deleteOne({ _id: req.params.id })

        res.status(200).json({
            success: true,
            message: "Order deleted successfully",
            order
        })
    })

