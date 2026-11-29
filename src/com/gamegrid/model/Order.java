package com.gamegrid.model;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Represents a confirmed transaction receipt.
 * Retains historical item prices at the time of purchase.
 */
public class Order {
    public static class OrderItem {
        private final String gameId;
        private final String title;
        private final double priceAtPurchase;

        public OrderItem(String gameId, String title, double priceAtPurchase) {
            this.gameId = gameId != null ? gameId : "";
            this.title = title != null ? title : "";
            this.priceAtPurchase = Math.max(0.0, priceAtPurchase);
        }

        public String getGameId() {
            return gameId;
        }

        public String getTitle() {
            return title;
        }

        public double getPriceAtPurchase() {
            return priceAtPurchase;
        }
    }

    private String orderId;
    private String customerId;
    private String customerUsername;
    private List<String> gameTitles;
    private List<OrderItem> items;
    private double subtotal;
    private String couponCode;
    private double discountAmount;
    private double finalTotal;
    private String paymentMethod;
    private String orderStatus;
    private String timestamp;

    public Order(String orderId, String customerId, String customerUsername,
                 List<String> gameTitles, double subtotal, double discountAmount,
                 double finalTotal, String paymentMethod) {
        this(orderId, customerId, customerUsername, gameTitles, Collections.emptyList(),
                subtotal, "", discountAmount, finalTotal, paymentMethod, "COMPLETED",
                LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")));
    }

    public Order(String orderId, String customerId, String customerUsername,
                 List<String> gameTitles, double subtotal, double discountAmount,
                 double finalTotal, String paymentMethod, String timestamp) {
        this(orderId, customerId, customerUsername, gameTitles, Collections.emptyList(),
                subtotal, "", discountAmount, finalTotal, paymentMethod, "COMPLETED", timestamp);
    }

    public Order(String orderId, String customerId, String customerUsername,
                 List<String> gameTitles, List<OrderItem> items, double subtotal,
                 String couponCode, double discountAmount, double finalTotal,
                 String paymentMethod, String orderStatus, String timestamp) {
        this.orderId = orderId;
        this.customerId = customerId;
        this.customerUsername = customerUsername;
        this.gameTitles = new ArrayList<>(gameTitles != null ? gameTitles : Collections.emptyList());
        this.items = new ArrayList<>(items != null ? items : Collections.emptyList());
        this.subtotal = subtotal;
        this.couponCode = couponCode != null ? couponCode.trim().toUpperCase() : "";
        this.discountAmount = discountAmount;
        this.finalTotal = finalTotal;
        this.paymentMethod = paymentMethod;
        this.orderStatus = (orderStatus != null && !orderStatus.isEmpty()) ? orderStatus : "COMPLETED";
        this.timestamp = timestamp != null ? timestamp : LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
    }

    public String getOrderId() {
        return orderId;
    }

    public String getCustomerId() {
        return customerId;
    }

    public String getCustomerUsername() {
        return customerUsername;
    }

    public List<String> getGameTitles() {
        return gameTitles;
    }

    public List<OrderItem> getItems() {
        return Collections.unmodifiableList(items);
    }

    public double getSubtotal() {
        return subtotal;
    }

    public String getCouponCode() {
        return couponCode;
    }

    public double getDiscountAmount() {
        return discountAmount;
    }

    public double getFinalTotal() {
        return finalTotal;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public String getOrderStatus() {
        return orderStatus;
    }

    public String getTimestamp() {
        return timestamp;
    }
}
