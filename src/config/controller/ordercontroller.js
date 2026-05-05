const Order = require("../models/Order");
const Product = require("../models/Product");
const calculateTotal = require("../utils/calculateTotal");
const { orderSchema } = require("../utils/validators");

exports.placeOrder = async (req, res) => {
  try {
    const { error } = orderSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.details[0].message });

    const { products } = req.body;

    // Check stock
    for (let item of products) {
      const product = await Product.findById(item.productId);

      if (!product) return res.status(404).json({ message: "Product not found" });

      if (product.stock < item.quantity) {
        return res.status(400).json({
          message: `Not enough stock for product: ${product.name}`
        });
      }
    }

    // Deduct stock
    for (let item of products) {
      const product = await Product.findById(item.productId);
      product.stock -= item.quantity;
      await product.save();
    }

    // Create order
    const order = await Order.create({
      userId: req.user.id,
      products
    });

    // Calculate total dynamically
    order.totalAmount = await calculateTotal(order._id);
    await order.save();

    res.status(201).json({ message: "Order placed successfully", order });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getUserOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user.id }).populate("products.productId");
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};